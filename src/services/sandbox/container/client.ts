import { createHmac, randomBytes } from "node:crypto";
import { readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

import { resolveSandboxOptions, type SandboxExecution, type SandboxOptions, type SandboxService } from "../types";
import { readBootId } from "./isolation";
import {
  CRASH_MESSAGE,
  HARD_KILL_GRACE_MS,
  MAX_ANSWER_BYTES,
  MAX_REQUEST_BYTES,
  REQUESTS,
  RESPONSES,
  SANDBOX_DIRECTORY,
  STATUS_STALE_MS,
  failedExecution,
  parseExecution,
  randomId,
  readPlainFile,
  readStatus,
  writeWhole,
  type SandboxRequest,
} from "./protocol";

const UNAVAILABLE_MESSAGE = "The sandbox is unavailable, so the code was not run. Try again later.";
const BUSY_MESSAGE = "The sandbox is busy, so the code was not run. Try again in a moment.";
const NO_ANSWER_MESSAGE = "The sandbox did not answer in time.";
const UNREADABLE_MESSAGE = "The sandbox gave an answer that could not be read.";

/** A sandbox that has just gone away is waited for this long: a restart takes a second or two. */
const RESTART_GRACE_MS = 8_000;
/** How long a run may wait for its turn in the sandbox, on top of its own time. */
const TURN_MS = 6_000;
const MAX_WAITING = 32;

const FAST_POLL_MS = 1;
const SLOW_POLL_MS = 4;
const FAST_POLLS = 50;
const STATUS_EVERY_MS = 200;

type Availability = { instance: string } | { problem: string; passing: boolean };

export interface ContainerSandboxSettings {
  directory?: string;
  options?: Partial<SandboxOptions>;
  restartGraceMs?: number;
  turnMs?: number;
  /** Only for tests, where the bot and the sandbox may be the same user or on the same kernel. */
  allowSameUser?: boolean;
  allowSameKernel?: boolean;
}

/**
 * Has code run by the sandbox container, by way of the two directories shared
 * with it (see protocol.ts). The bot holds no handle on the container: it can
 * neither start nor stop it, and when the sandbox is not there, is not shut in
 * the way it should be or gives answers that make no sense, code is not run.
 */
export class ContainerSandboxService implements SandboxService {
  private readonly options: SandboxOptions;
  private readonly requests: string;
  private readonly responses: string;
  private readonly restartGraceMs: number;
  private readonly turnMs: number;
  private readonly allowSameKernel: boolean;
  /** The bot's own uid, which nothing the sandbox writes may have. */
  private readonly ownUid: number | undefined;
  private readonly ownerKey = randomBytes(32);

  private waiting = 0;
  private lastSeenAt = performance.now();
  private reported: string | undefined;

  constructor(settings: ContainerSandboxSettings = {}) {
    const directory = settings.directory ?? SANDBOX_DIRECTORY;
    this.options = resolveSandboxOptions(settings.options);
    this.requests = join(directory, REQUESTS);
    this.responses = join(directory, RESPONSES);
    this.restartGraceMs = settings.restartGraceMs ?? RESTART_GRACE_MS;
    this.turnMs = settings.turnMs ?? TURN_MS;
    this.allowSameKernel = settings.allowSameKernel ?? false;
    this.ownUid = settings.allowSameUser ? undefined : process.getuid?.();
    this.clearRequests();
  }

  /** Says in the log whether code can be run. A sandbox that comes later is used when it comes. */
  async warmUp(): Promise<void> {
    await this.findSandbox();
  }

  async execute(code: string, owner?: string): Promise<SandboxExecution> {
    if (this.waiting >= MAX_WAITING) {
      return failedExecution(BUSY_MESSAGE, 0, false);
    }

    this.waiting++;
    try {
      const instance = await this.findSandbox();
      return instance === undefined
        ? failedExecution(UNAVAILABLE_MESSAGE, 0, false)
        : await this.ask({ instance, owner: this.ownerTag(owner), code });
    } finally {
      this.waiting--;
    }
  }

  /** The same for every run of a user until the bot restarts, and of no use for finding out who it is. */
  private ownerTag(owner: string | undefined): string {
    return owner === undefined ? randomId() : createHmac("sha256", this.ownerKey).update(owner).digest("hex").slice(0, 32);
  }

  /** What an earlier bot left behind is nobody's any more. */
  private clearRequests(): void {
    try {
      for (const name of readdirSync(this.requests)) {
        unlinkSync(join(this.requests, name));
      }
    } catch {
      // Without the directory nothing can be run, which findSandbox reports.
    }
  }

  private look(): Availability {
    try {
      const status = readStatus(this.responses, this.ownUid);
      if (!status) {
        return { problem: "no sandbox is running", passing: true };
      }
      if (Math.abs(Date.now() - status.at) > STATUS_STALE_MS) {
        return { problem: "the sandbox has stopped responding", passing: true };
      }
      if (status.refusal !== null) {
        return { problem: `the sandbox refuses: ${JSON.stringify(status.refusal)}`, passing: false };
      }
      // A container without gVisor has the kernel of the host, as the bot does.
      if (!this.allowSameKernel && status.bootId === readBootId()) {
        return { problem: "the sandbox runs on the same kernel as the bot, so it is not under gVisor", passing: false };
      }
      return { instance: status.instance };
    } catch (error) {
      return { problem: `the status of the sandbox is not acceptable: ${(error as Error).message}`, passing: false };
    }
  }

  /** The sandbox to give a run to, after a short wait if it has just gone away. */
  private async findSandbox(): Promise<string | undefined> {
    for (;;) {
      const found = this.look();
      if ("instance" in found) {
        this.lastSeenAt = performance.now();
        this.report(undefined);
        return found.instance;
      }
      if (!found.passing || performance.now() - this.lastSeenAt >= this.restartGraceMs) {
        this.report(found.problem);
        return undefined;
      }
      await Bun.sleep(50);
    }
  }

  /** One line when the sandbox goes away and one when it is back, however many runs are asked for. */
  private report(problem: string | undefined): void {
    if (problem === this.reported) {
      return;
    }
    if (problem === undefined) {
      console.log("The sandbox is available again");
    } else {
      console.error(`Code is not being run: ${problem}`);
    }
    this.reported = problem;
  }

  private async ask(request: SandboxRequest): Promise<SandboxExecution> {
    const content = Buffer.from(JSON.stringify(request));
    if (content.length > MAX_REQUEST_BYTES) {
      return failedExecution("The code is too long for the sandbox.", 0, false);
    }

    const name = `${randomId()}.json`;
    try {
      writeWhole(this.requests, name, content);
    } catch (error) {
      this.report(`a request could not be written: ${(error as Error).message}`);
      return failedExecution(UNAVAILABLE_MESSAGE, 0, false);
    }

    try {
      return await this.awaitAnswer(request.instance, name);
    } finally {
      // Tells the sandbox that nobody waits for this run any more.
      try {
        unlinkSync(join(this.requests, name));
      } catch {
        // Nothing to take back.
      }
    }
  }

  private async awaitAnswer(instance: string, name: string): Promise<SandboxExecution> {
    const askedAt = performance.now();
    let statusAt = askedAt;

    for (let polls = 0; ; polls++) {
      const elapsedMs = performance.now() - askedAt;
      try {
        const bytes = readPlainFile(join(this.responses, name), MAX_ANSWER_BYTES, this.ownUid);
        if (bytes) {
          return parseExecution(bytes, this.options, elapsedMs);
        }
      } catch (error) {
        console.error(`An answer of the sandbox was thrown away: ${(error as Error).message}`);
        return failedExecution(UNREADABLE_MESSAGE, elapsedMs, false);
      }

      if (performance.now() - statusAt >= STATUS_EVERY_MS) {
        statusAt = performance.now();
        const now = this.look();
        if (!("instance" in now) || now.instance !== instance) {
          return failedExecution(CRASH_MESSAGE, elapsedMs, false);
        }
      }
      // The sandbox ends a run by itself long before this. One that does not is
      // charged like a run that used up its time.
      if (elapsedMs >= this.turnMs + this.options.timeoutMs + HARD_KILL_GRACE_MS) {
        console.error("The sandbox did not answer a request in time");
        return failedExecution(NO_ANSWER_MESSAGE, elapsedMs, true);
      }
      await Bun.sleep(polls < FAST_POLLS ? FAST_POLL_MS : SLOW_POLL_MS);
    }
  }
}
