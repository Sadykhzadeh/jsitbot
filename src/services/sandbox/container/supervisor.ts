import { readdirSync, rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { SandboxOptions } from "../types";
import {
  CRASH_MESSAGE,
  HARD_KILL_GRACE_MS,
  HEARTBEAT_MS,
  MAX_ANSWER_BYTES,
  MAX_REQUEST_BYTES,
  REQUESTS,
  RESPONSES,
  STARTED_GRACE_MS,
  STATUS_FILE,
  TIMEOUT_MESSAGE,
  failedExecution,
  isRequestName,
  parseRequest,
  randomId,
  readPlainFile,
  writeWhole,
  type SandboxRequest,
  type SandboxStatus,
} from "./protocol";

const WORKER_ENTRY = fileURLToPath(new URL("./worker.ts", import.meta.url));

const START_TIMEOUT_MS = 10_000;
/** Workers that fail to start this many times in a row are a fault of the sandbox, not of the moment. */
const FAILED_STARTS_TO_REFUSE = 3;
const MAX_RESTART_DELAY_MS = 5_000;
/** A worker is kept this long for the next run of the user it belongs to, and never longer than the second of these. */
const KEEP_MS = 15_000;
const MAX_KEPT_MS = 60_000;
/** Requests looked at together. The bot never has this many waiting. */
const MAX_REQUESTS = 64;
const MAX_STDERR_CHARS = 2_000;

// gVisor does not pass on a change another container makes in a shared
// directory, so the requests have to be looked for: often while there is
// something going on, less often when nobody has written for a while.
const BUSY_POLL_MS = 3;
const IDLE_POLL_MS = 20;
const STAY_BUSY_MS = 3_000;

interface Run {
  name: string;
  request: SandboxRequest;
}

interface Worker {
  process: Bun.Subprocess<"pipe", "pipe", "pipe">;
  state: "starting" | "idle" | "running" | "gone";
  /** Whose runs it has seen. A worker without an owner has seen none. */
  owner?: string;
  run?: Run;
  /** When it got its owner, and when its last run started or ended. */
  ownedAt: number;
  usedAt: number;
  timer?: ReturnType<typeof setTimeout>;
  stderr: string;
}

export interface SupervisorSettings {
  /** The directory that holds the two shared ones. */
  directory: string;
  options: SandboxOptions;
  bootId: string;
  /** Why this sandbox must not run anything, when there is a reason. */
  refusal?: string;
  workers?: number;
  keepMs?: number;
  log?: (line: string) => void;
}

/**
 * Takes requests from the bot and hands each to a process of its own user.
 * Every worker is confined (see confine.ts): it cannot start a process or leave
 * a file, so once it is killed nothing of its runs is left, and nothing in it
 * can reach the workers of other users or this process. The supervisor never
 * looks into what a worker says beyond where a line ends.
 *
 * A worker serves one user. A spare one that nobody has used is kept ready, and
 * the worker of a user who has just run something is kept for a short while,
 * since an engine that has run before is faster.
 */
export class Supervisor {
  private readonly instance = randomId();
  private readonly requests: string;
  private readonly responses: string;
  private readonly size: number;
  private readonly keepMs: number;
  private readonly log: (line: string) => void;
  /** Runs that have said that their clock started: they can say it once. */
  private readonly startSeen = new WeakSet<Run>();

  private readonly workers = new Set<Worker>();
  private readonly known = new Set<string>();
  private queue: Run[] = [];
  private failedStarts = 0;
  private restartAt = 0;
  private startFailure: string | undefined;
  private busyUntil = 0;
  private beatAt = 0;
  private stopped = false;

  constructor(private readonly settings: SupervisorSettings) {
    this.requests = join(settings.directory, REQUESTS);
    this.responses = join(settings.directory, RESPONSES);
    this.size = settings.workers ?? 3;
    this.keepMs = settings.keepMs ?? KEEP_MS;
    this.log = settings.log ?? ((line) => console.error(line));
  }

  /** Serves until `stop`. Throws when the shared directories cannot be used. */
  async serve(): Promise<void> {
    for (const name of readdirSync(this.responses)) {
      rmSync(join(this.responses, name), { recursive: true, force: true });
    }
    readdirSync(this.requests);

    while (!this.stopped) {
      const now = performance.now();
      if (now >= this.beatAt) {
        this.beat();
      }
      if (this.settings.refusal === undefined) {
        this.lookForRequests();
        this.keepWorkers();
      }
      await Bun.sleep(now < this.busyUntil || this.queue.length > 0 ? BUSY_POLL_MS : IDLE_POLL_MS);
    }
  }

  async stop(): Promise<void> {
    this.stopped = true;
    const workers = [...this.workers];
    workers.forEach((worker) => this.discard(worker));
    await Promise.all(workers.map((worker) => worker.process.exited));
  }

  private beat(): void {
    const status: SandboxStatus = {
      instance: this.instance,
      at: Date.now(),
      bootId: this.settings.bootId,
      refusal: this.settings.refusal ?? this.startFailure ?? null,
    };
    this.beatAt = performance.now() + HEARTBEAT_MS;
    this.write(STATUS_FILE, JSON.stringify(status));
  }

  private write(name: string, content: string | Uint8Array): void {
    try {
      writeWhole(this.responses, name, content);
    } catch (error) {
      this.log(`Could not write ${name === STATUS_FILE ? "the status" : "an answer"}: ${(error as Error).message}`);
    }
  }

  private lookForRequests(): void {
    let names: string[];
    try {
      names = readdirSync(this.requests).filter(isRequestName);
    } catch (error) {
      this.log(`Could not look for requests: ${(error as Error).message}`);
      return;
    }

    // The bot removes a request once it has its answer or has given up on it.
    const present = new Set(names);
    for (const name of this.known) {
      if (!present.has(name)) {
        this.forget(name);
      }
    }

    for (const name of names) {
      if (this.known.size >= MAX_REQUESTS) {
        break;
      }
      if (!this.known.has(name)) {
        this.take(name);
      }
    }
  }

  private take(name: string): void {
    let request: SandboxRequest;
    try {
      const bytes = readPlainFile(join(this.requests, name), MAX_REQUEST_BYTES);
      if (!bytes) {
        return;
      }
      request = parseRequest(bytes);
    } catch (error) {
      this.known.add(name);
      this.log(`Left a request alone: ${(error as Error).message}`);
      return;
    }

    this.known.add(name);
    if (request.instance === this.instance) {
      this.busyUntil = performance.now() + STAY_BUSY_MS;
      this.queue.push({ name, request });
      this.dispatch();
    }
  }

  private forget(name: string): void {
    this.known.delete(name);
    this.queue = this.queue.filter((run) => run.name !== name);
    for (const worker of this.workers) {
      if (worker.run?.name === name) {
        this.discard(worker);
      }
    }
    try {
      unlinkSync(join(this.responses, name));
    } catch {
      // It was never answered.
    }
  }

  private answer(run: Run, content: string | Uint8Array): void {
    if (this.known.has(run.name)) {
      this.write(run.name, content);
      this.busyUntil = performance.now() + STAY_BUSY_MS;
    }
  }

  /** Hands out the runs that wait, oldest first, to workers that may take them. */
  private dispatch(): void {
    this.queue = this.queue.filter((run) => {
      const idle = [...this.workers].filter((worker) => worker.state === "idle");
      const worker =
        idle.find((candidate) => candidate.owner === run.request.owner) ??
        idle.find((candidate) => candidate.owner === undefined);
      if (!worker) {
        return true;
      }
      this.run(worker, run);
      return false;
    });
  }

  private run(worker: Worker, run: Run): void {
    worker.state = "running";
    if (worker.owner === undefined) {
      worker.owner = run.request.owner;
      worker.ownedAt = performance.now();
    }
    worker.run = run;
    this.killAfter(worker, this.settings.options.timeoutMs + HARD_KILL_GRACE_MS);
    this.send(worker, run.request.code);
  }

  private killAfter(worker: Worker, ms: number): void {
    clearTimeout(worker.timer);
    worker.timer = setTimeout(() => {
      const run = worker.run;
      this.discard(worker);
      if (run) {
        this.answer(run, JSON.stringify(failedExecution(TIMEOUT_MESSAGE, performance.now() - worker.usedAt, true)));
      }
    }, ms);
    worker.usedAt = performance.now();
  }

  private send(worker: Worker, value: unknown): void {
    try {
      worker.process.stdin.write(`${JSON.stringify(value)}\n`);
      void Promise.resolve(worker.process.stdin.flush()).catch(() => undefined);
    } catch {
      // It has gone away, which its exit takes care of.
    }
  }

  /** Keeps the number of workers, and one among them that nobody has used. */
  private keepWorkers(): void {
    const now = performance.now();
    const kept = [...this.workers]
      .filter((worker) => worker.state === "idle" && worker.owner !== undefined)
      .sort((a, b) => a.usedAt - b.usedAt);
    for (const worker of kept) {
      if (now - worker.usedAt >= this.keepMs || now - worker.ownedAt >= MAX_KEPT_MS) {
        this.discard(worker);
      }
    }

    // Room for a spare, or for one per run that waits: the workers that were
    // used longest ago make it.
    const alive = [...this.workers].filter((worker) => worker.state !== "gone");
    const fresh = alive.filter((worker) => worker.owner === undefined).length;
    const room = this.size - alive.length;
    const missing = Math.max(this.size > 1 ? 1 : 0, this.queue.length) - fresh - room;
    for (const worker of kept.filter((candidate) => candidate.state === "idle").slice(0, Math.max(0, missing))) {
      this.discard(worker);
    }

    // A start takes most of a processor for half a second, which the run of
    // another user would lose from its time. So one at a time, and none next to
    // a run unless somebody waits for it.
    const states = [...this.workers].map((worker) => worker.state);
    const mayStart = !states.includes("starting") && (this.queue.length > 0 || !states.includes("running"));
    if (now >= this.restartAt && mayStart && this.workers.size < this.size) {
      this.startWorker();
    }
  }

  private startWorker(): void {
    let worker: Worker;
    try {
      const process_ = Bun.spawn([process.execPath, "run", "--no-env-file", WORKER_ENTRY], {
        // Nothing to read a configuration file from, and nothing in the environment.
        cwd: "/",
        env: process.env.TZ === undefined ? {} : { TZ: process.env.TZ },
        stdin: "pipe",
        stdout: "pipe",
        stderr: "pipe",
      });
      worker = { process: process_, state: "starting", ownedAt: 0, usedAt: 0, stderr: "" };
    } catch (error) {
      this.startFailed((error as Error).message);
      return;
    }

    this.workers.add(worker);
    worker.timer = setTimeout(() => {
      worker.stderr ||= "it was not ready in time";
      worker.process.kill("SIGKILL");
    }, START_TIMEOUT_MS);
    void this.listen(worker);
    void this.collectErrors(worker);
    void worker.process.exited.then(() => this.gone(worker));
    this.send(worker, this.settings.options);
  }

  /** Kills a worker. Its run, if it has one, is the caller's to answer. */
  private discard(worker: Worker): void {
    clearTimeout(worker.timer);
    worker.state = "gone";
    worker.run = undefined;
    worker.process.kill("SIGKILL");
  }

  private gone(worker: Worker): void {
    clearTimeout(worker.timer);
    this.workers.delete(worker);
    const { state, run } = worker;
    worker.state = "gone";
    if (this.stopped) {
      return;
    }

    if (state === "starting") {
      this.startFailed(worker.stderr.trim() || `it ended with ${worker.process.signalCode ?? worker.process.exitCode}`);
    }
    if (run) {
      this.log(`A worker died while running code: ${worker.process.signalCode ?? worker.process.exitCode}`);
      this.answer(run, JSON.stringify(failedExecution(CRASH_MESSAGE, performance.now() - worker.usedAt, false)));
    }
    this.keepWorkers();
  }

  private startFailed(reason: string): void {
    this.failedStarts++;
    this.restartAt = performance.now() + Math.min(100 * 2 ** this.failedStarts, MAX_RESTART_DELAY_MS);
    this.log(`A worker did not start: ${reason}`);
    if (this.failedStarts >= FAILED_STARTS_TO_REFUSE && this.startFailure === undefined) {
      this.startFailure = "its workers do not start";
      this.beat();
    }
  }

  private async collectErrors(worker: Worker): Promise<void> {
    const decoder = new TextDecoder();
    try {
      for await (const chunk of worker.process.stderr) {
        // Read to the end whatever it is, so a worker that writes a lot does not
        // hang; kept only up to the point where it was given a stranger's code.
        if (worker.state === "starting" && worker.stderr.length < MAX_STDERR_CHARS) {
          worker.stderr += decoder.decode(chunk).slice(0, MAX_STDERR_CHARS);
        }
      }
    } catch {
      // The pipe closed.
    }
  }

  /** Splits what a worker says into lines, none longer than an answer may be. */
  private async listen(worker: Worker): Promise<void> {
    let parts: Uint8Array[] = [];
    let length = 0;

    try {
      for await (const chunk of worker.process.stdout) {
        let rest: Uint8Array = chunk;
        while (rest.length > 0) {
          const end = rest.indexOf(0x0a);
          const part = end < 0 ? rest : rest.subarray(0, end);
          parts.push(part);
          length += part.length;
          if (length > MAX_ANSWER_BYTES) {
            this.misbehaved(worker);
            return;
          }
          if (end < 0) {
            break;
          }
          this.heard(worker, Buffer.concat(parts, length));
          parts = [];
          length = 0;
          rest = rest.subarray(end + 1);
        }
      }
    } catch {
      // The pipe closed; the exit of the process says the rest.
    }
  }

  private heard(worker: Worker, line: Buffer): void {
    if (worker.state === "gone") {
      return;
    }

    if (worker.state === "starting" && line.equals(Buffer.from("ready"))) {
      clearTimeout(worker.timer);
      worker.state = "idle";
      this.failedStarts = 0;
      if (this.startFailure !== undefined) {
        this.startFailure = undefined;
        this.beat();
      }
      this.dispatch();
      return;
    }

    if (worker.state !== "running" || !worker.run) {
      this.misbehaved(worker);
      return;
    }

    if (line.equals(Buffer.from("started"))) {
      // The clock of the program has started: from here it has its timeout.
      if (!this.startSeen.has(worker.run)) {
        this.startSeen.add(worker.run);
        this.killAfter(worker, this.settings.options.timeoutMs + STARTED_GRACE_MS);
      }
      return;
    }

    clearTimeout(worker.timer);
    const run = worker.run;
    worker.run = undefined;
    worker.state = "idle";
    worker.usedAt = performance.now();
    this.answer(run, line);
    this.dispatch();
  }

  /** A worker that says something no worker says is not running our code any more. */
  private misbehaved(worker: Worker): void {
    const run = worker.run;
    this.log("Killed a worker that said something unexpected");
    this.discard(worker);
    if (run) {
      this.answer(run, JSON.stringify(failedExecution(CRASH_MESSAGE, performance.now() - worker.usedAt, false)));
    }
  }
}
