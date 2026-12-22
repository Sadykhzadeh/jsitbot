import { closeSync, constants, fstatSync, openSync, readSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { SandboxExecution, SandboxOptions } from "../types";

// The bot and the sandbox share two directories and nothing else. The bot
// writes `requests`, which the sandbox has read-only, and the sandbox writes
// `responses`, which the bot has read-only. Files rather than a socket: a
// socket would need gVisor to be started with a flag for the whole server.
export const SANDBOX_DIRECTORY = "/sandbox";
export const REQUESTS = "requests";
export const RESPONSES = "responses";
export const STATUS_FILE = "status.json";

/** How often the sandbox renews its status, and how old one may be before the sandbox counts as gone. */
export const HEARTBEAT_MS = 1_000;
export const STATUS_STALE_MS = 5_000;

/** How long past its timeout a run may take before its process is killed: from its start, and from when it was handed over. */
export const STARTED_GRACE_MS = 150;
export const HARD_KILL_GRACE_MS = 400;

export const MAX_REQUEST_BYTES = 64 * 1024;
/** Fifty lines of 2000 characters and a result of 4000, three bytes each, take a little over 300 KB. */
export const MAX_ANSWER_BYTES = 512 * 1024;
const MAX_STATUS_BYTES = 4 * 1024;

export const TIMEOUT_MESSAGE = "Sandbox execution timed out.";
export const CRASH_MESSAGE = "The sandbox crashed while running this code.";

const REQUEST_NAME = /^[0-9a-f]{32}\.json$/;
const INSTANCE = /^[0-9a-f]{32}$/;
const MAX_POSITION = 10_000_000;

export interface SandboxRequest {
  /** The sandbox this was written for: one that was started since leaves it alone. */
  instance: string;
  /** Stands for the user, without saying who it is. Runs of different owners never share a process. */
  owner: string;
  code: string;
}

export interface SandboxStatus {
  /** Different at every start of the sandbox. */
  instance: string;
  /** Milliseconds since the epoch at the last heartbeat. */
  at: number;
  /** The kernel the sandbox sees, which must not be the bot's. */
  bootId: string;
  /** Why the sandbox runs nothing, or null when it does. */
  refusal: string | null;
}

export function isRequestName(name: string): boolean {
  return REQUEST_NAME.test(name);
}

/** 128 random bits as hexadecimal digits. */
export function randomId(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("hex");
}

/**
 * Reads a file the other side wrote. It has to be a plain file: a link would be
 * resolved on this side, and a pipe would block. Gives undefined when there is
 * no file, and throws when there is one that is not acceptable.
 */
export function readPlainFile(path: string, maxBytes: number, refuseUid?: number): Uint8Array | undefined {
  let descriptor: number;
  try {
    descriptor = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return undefined;
    }
    throw error;
  }

  try {
    const stat = fstatSync(descriptor);
    if (!stat.isFile()) {
      throw new Error("it is not a plain file");
    }
    if (stat.uid === refuseUid) {
      throw new Error("it was written by the bot's own user");
    }
    if (stat.size > maxBytes) {
      throw new Error(`it has more than ${maxBytes} bytes`);
    }

    const bytes = new Uint8Array(stat.size);
    let length = 0;
    while (length < bytes.length) {
      const read = readSync(descriptor, bytes, length, bytes.length - length, length);
      if (read === 0) {
        break;
      }
      length += read;
    }
    return bytes.subarray(0, length);
  } finally {
    closeSync(descriptor);
  }
}

/** Puts a file in place whole, so the other side never reads half of one. */
export function writeWhole(directory: string, name: string, content: string | Uint8Array): void {
  const partial = join(directory, `${name}.partial`);
  writeFileSync(partial, content, { mode: 0o644 });
  renameSync(partial, join(directory, name));
}

function parseObject(bytes: Uint8Array): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    // The message of the parser quotes the text, which is not ours to log.
    throw new Error("it is not JSON");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("it is not an object");
  }
  return value as Record<string, unknown>;
}

function requireKeys(object: Record<string, unknown>, required: string[], optional: string[] = []): void {
  const keys = Object.keys(object);
  const missing = required.find((key) => !keys.includes(key));
  if (missing !== undefined) {
    throw new Error(`it has no "${missing}"`);
  }
  if (keys.some((key) => !required.includes(key) && !optional.includes(key))) {
    throw new Error("it has a field that is not expected");
  }
}

function text(value: unknown, maxLength: number, name: string): string {
  if (typeof value !== "string" || value.length > maxLength) {
    throw new Error(`"${name}" is not a string of at most ${maxLength} characters`);
  }
  return value;
}

function flag(value: unknown, name: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`"${name}" is not true or false`);
  }
  return value;
}

function position(value: unknown, name: string): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > MAX_POSITION) {
    throw new Error(`"${name}" is not a place in the code`);
  }
  return value as number;
}

export function parseRequest(bytes: Uint8Array): SandboxRequest {
  const object = parseObject(bytes);
  requireKeys(object, ["instance", "owner", "code"]);

  return {
    instance: text(object.instance, 32, "instance"),
    owner: text(object.owner, 64, "owner"),
    code: text(object.code, MAX_REQUEST_BYTES, "code"),
  };
}

export function parseStatus(bytes: Uint8Array): SandboxStatus {
  const object = parseObject(bytes);
  requireKeys(object, ["instance", "at", "bootId", "refusal"]);
  const instance = text(object.instance, 32, "instance");
  if (!INSTANCE.test(instance)) {
    throw new Error('"instance" is not an identifier');
  }
  if (!Number.isFinite(object.at)) {
    throw new Error('"at" is not a time');
  }

  return {
    instance,
    at: object.at as number,
    bootId: text(object.bootId, 64, "bootId"),
    refusal: object.refusal === null ? null : text(object.refusal, 500, "refusal"),
  };
}

export function readStatus(responses: string, refuseUid?: number): SandboxStatus | undefined {
  const bytes = readPlainFile(join(responses, STATUS_FILE), MAX_STATUS_BYTES, refuseUid);
  return bytes && parseStatus(bytes);
}

/**
 * Reads what a run came to. The sandbox ran a stranger's program, so nothing
 * about its answer is taken on trust: it has to have exactly the fields and the
 * bounds a run has, and it is copied field by field. `elapsedMs` is how long the
 * bot waited, which no run can have outlasted.
 */
export function parseExecution(
  bytes: Uint8Array,
  bounds: Pick<SandboxOptions, "maxLogs" | "maxLogLength" | "maxResultLength">,
  elapsedMs: number,
): SandboxExecution {
  const object = parseObject(bytes);
  const ok = flag(object.ok, "ok");
  const common = ["ok", "logs", "durationMs", "timedOut", "truncated"];
  requireKeys(object, [...common, ok ? "result" : "error"], ok ? [] : ["line", "column"]);

  if (!Array.isArray(object.logs) || object.logs.length > bounds.maxLogs) {
    throw new Error(`"logs" is not a list of at most ${bounds.maxLogs} lines`);
  }
  const logs = object.logs.map((line) => text(line, bounds.maxLogLength, "logs"));
  if (!Number.isFinite(object.durationMs) || (object.durationMs as number) < 0) {
    throw new Error('"durationMs" is not a duration');
  }
  const durationMs = Math.min(object.durationMs as number, Math.ceil(elapsedMs));
  const timedOut = flag(object.timedOut, "timedOut");
  const truncated = flag(object.truncated, "truncated");

  if (ok) {
    if (timedOut) {
      throw new Error("it says that a run that timed out succeeded");
    }
    return { ok, logs, result: text(object.result, bounds.maxResultLength, "result"), durationMs, timedOut: false, truncated };
  }

  return {
    ok,
    logs,
    error: text(object.error, bounds.maxResultLength, "error"),
    ...(object.line === undefined ? {} : { line: position(object.line, "line") }),
    ...(object.column === undefined ? {} : { column: position(object.column, "column") }),
    durationMs,
    timedOut,
    truncated,
  };
}

export function failedExecution(error: string, durationMs: number, timedOut: boolean): SandboxExecution {
  return { ok: false, logs: [], error, durationMs: Math.round(durationMs), timedOut, truncated: false };
}
