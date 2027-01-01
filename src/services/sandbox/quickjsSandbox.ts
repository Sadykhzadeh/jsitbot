import type {
  QuickJSContext,
  QuickJSHandle,
  QuickJSRuntime,
  QuickJSWASMModule,
} from "quickjs-emscripten";

import {
  GUEST_FILE,
  awaitsAtTopLevel,
  guestExtra,
  guestRuntimeSource,
  opensWithDeclarationAndMore,
  wrapAsExpression,
  wrapAsStatements,
  wrapAsStatementsWithValue,
} from "./executionWrapper";
import {
  resolveSandboxOptions,
  type SandboxExecution,
  type SandboxOptions,
  type SandboxService,
} from "./types";
import { truncateText } from "../../utils/markdownV2";
import { type RuntimeImage, findRandomState, pagesInUse, reseed, restoreImage, takeImage } from "./runtimeImage";
import { misplacedStatement, unexpectedToken } from "./syntaxToken";
import { zoneInfo } from "./timeZone";
import { blankEmptyExports, sourceLine, stripTypes } from "./typescript";
import { createCappedModule, isHeapExhausted, isHeapGrown, isHeapNearlyFull } from "./wasmHeap";

const MEMORY_LIMIT_MESSAGE = "Sandbox exceeded its memory limit.";
const TIMEOUT_MESSAGE = "Sandbox execution timed out.";
const NEVER_SETTLES_MESSAGE = "The code is waiting on a promise that can never settle.";
const UNREADABLE_MESSAGE = "The sandbox returned a result it could not read.";
// What QuickJS says when a string or a heap runs out: the length of a string is
// capped as well as its memory, and a doubled string reaches the cap first.
const OUT_OF_MEMORY = "InternalError: out of memory";
const MEMORY_ERRORS = new Set([OUT_OF_MEMORY, "InternalError: string too long"]);
// What the guest reports for a thrown null, which is also all that is left of an out-of-memory error.
const NULL_THROWN = "Uncaught null";

// Jobs are run in batches so the deadline is checked between them as well as
// by the interrupt handler inside them.
const JOB_BATCH_SIZE = 1_000;

const WARM_UP_PROGRAMS = [
  "0",
  `const rows = [1, 2, 3].map((n) => ({ n, label: "row " + n })); console.log(rows); rows`,
  `return { ok: true, items: new Map([["a", [1, 2]]]) }`,
  `const total: number = 1; null.missing`,
];

// A run that left this much more of the process resident than it found is
// followed by a garbage collection.
const HEAVY_RUN_BYTES = 8 * 1024 * 1024;

const FLAG_RESULT_CUT = 1;
const FLAG_LOGS_CUT = 2;

/** What the guest runtime hands back: a status, some flags and the text to show. */
interface Packed {
  ok: boolean;
  text: string;
  /** Line of the user's code an error came from. */
  line?: number;
  /** Column, counted in code points from 1, of a syntax error on that line. */
  column?: number;
  /** Column, counted in code points from 1, that a runtime error was thrown from on its line. */
  throwColumn?: number;
  truncated: boolean;
}

function normalizeUnknownError(error: unknown): string {
  // Deep recursion through a built-in, such as map or toString, can use up the
  // stack of the host before the engine's own check stops it.
  if (error instanceof RangeError && /call stack/i.test(error.message)) {
    return "RangeError: Maximum call stack size exceeded";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function unpack(raw: string): Packed | undefined {
  const firstBreak = raw.indexOf("\n");
  const secondBreak = raw.indexOf("\n", firstBreak + 1);
  const thirdBreak = raw.indexOf("\n", secondBreak + 1);
  if (firstBreak < 1 || secondBreak < 0 || thirdBreak < 0) {
    return undefined;
  }

  const status = raw.slice(0, firstBreak);
  // "line" or "line:column", where the column is the place the error was thrown from.
  const where = raw.slice(firstBreak + 1, secondBreak).split(":");
  const line = Number(where[0]);
  const column = where.length > 1 ? Number(where[1]) : 0;
  const flags = Number(raw.slice(secondBreak + 1, thirdBreak));
  if (
    (status !== "o" && status !== "e") ||
    !Number.isInteger(line) ||
    !Number.isInteger(column) ||
    !Number.isInteger(flags)
  ) {
    return undefined;
  }

  return {
    ok: status === "o",
    text: raw.slice(thirdBreak + 1),
    line: line > 0 ? line : undefined,
    throwColumn: line > 0 && column > 0 ? column : undefined,
    truncated: (flags & (FLAG_RESULT_CUT | FLAG_LOGS_CUT)) !== 0,
  };
}

type Attempt =
  | { settled: true; packed: Packed | undefined }
  | { settled: false; parseError: Packed };

interface Guest {
  begin: QuickJSHandle;
  finish: QuickJSHandle;
  advance: QuickJSHandle;
  fire: QuickJSHandle;
  fail: QuickJSHandle;
  uncaught: QuickJSHandle;
  source: QuickJSHandle;
}

/** Gives the guest the text the engine is about to run, so that a call error can name what was called. */
function giveSource(context: QuickJSContext, guest: Guest, source: string): void {
  const text = context.newString(source);
  context.callFunction(guest.source, context.undefined, text).dispose();
  text.dispose();
}

/**
 * A WebAssembly instance with a runtime and context in it that already carry
 * the guest runtime, and that no user code has touched yet. Building one takes
 * longer than running most programs, so one is made while the sandbox is idle.
 */
interface Prepared {
  module: QuickJSWASMModule;
  runtime: QuickJSRuntime;
  context: QuickJSContext;
  guest: Guest;
  /** Where the guest's console output goes; set once per run. */
  logs: string[];
}

/** An instance that is ready for the guest runtime but does not have it yet. */
interface Blank extends Omit<Prepared, "guest"> {
  /** The functions of the host that the guest runtime is given. */
  host: { log: QuickJSHandle; loadExtra: QuickJSHandle; promiseState: QuickJSHandle; zoneInfo: QuickJSHandle };
  /**
   * An object that keeps the entry points of the guest runtime. No code in the
   * guest has a way to it. It is made before the runtime goes in, so that it is
   * in the same place in a copy, where its handle finds them.
   */
  api: QuickJSHandle;
}

/** Whether a syntax error is later in the code than another, by line and then by column. */
function isFurtherOn(error: { line?: number; column?: number }, other: Packed): boolean {
  const line = error.line ?? 0;
  const otherLine = other.line ?? 0;

  return line > otherLine || (line === otherLine && (error.column ?? 0) > (other.column ?? 0));
}

/** A runtime error of the stripped code, moved to the line of the user's code it came from. */
function atSourceLine(packed: Packed, code: string): Packed {
  // The column is the engine's place in the code it ran. That is the transpiled
  // text unless the code awaits at its top level, which runs it inside a wrapper.
  const column = awaitsAtTopLevel(code) ? undefined : packed.throwColumn;
  const line = packed.line === undefined ? undefined : sourceLine(code, packed.line, column);

  return { ...packed, line, throwColumn: undefined };
}

/** Where compiling the code as a script fails, and what the engine says there. */
function compileError(context: QuickJSContext, code: string): { line: number; column: number; message: string } | undefined {
  const compiled = context.evalCode(code, GUEST_FILE, { compileOnly: true });
  if (!compiled.error) {
    return undefined;
  }

  const error = compiled.error;
  const described = context.dump(error) as { message?: unknown; stack?: unknown } | null;
  error.dispose();

  const stack = typeof described?.stack === "string" ? described.stack : "";
  const at = /input\.js:(\d+):(\d+)/.exec(stack);
  return at ? { line: Number(at[1]), column: Number(at[2]), message: typeof described?.message === "string" ? described.message : "" } : undefined;
}

/**
 * A syntax error of the transpiled text, put in the user's code. The column is
 * kept where the two lines are the same up to it.
 */
function atRefusedLine(packed: Packed, code: string, output: string): Packed {
  const { line: outputLine, column } = packed;
  const line = outputLine === undefined ? undefined : sourceLine(code, outputLine, column);
  const upTo = (text: string, at: number) => Array.from(text.split("\n")[at - 1] ?? "").slice(0, column).join("");
  const same = line !== undefined && column !== undefined && upTo(code, line) === upTo(output, outputLine!);

  return { ...packed, line, column: same ? column : undefined };
}

/** Code points before a line and column, both counted from 1, in the code as the user wrote it. */
function offsetOf(code: string, line: number, column: number): number {
  const lines = code.split("\n");
  let offset = 0;
  for (let index = 0; index < line - 1 && index < lines.length; index++) {
    offset += Array.from(lines[index]).length + 1;
  }
  return offset + column - 1;
}

/**
 * Input that simply stops too early, worded as Node words it. The position is
 * the engine's, in the code as the user wrote it; the message is the engine's
 * too, JavaScript or TypeScript. Whatever comes after the last character of the
 * code is whitespace, so an error there means the code ended. An unclosed
 * template ends the input; an unclosed string or comment is an invalid token,
 * at the place where the literal or comment opens. A token the engine did not
 * expect is named as Node names it (see syntaxToken.ts). Returns undefined for any
 * other error, which keeps the engine's wording.
 */
function unfinished(code: string, line: number, column: number, message: string): Packed | undefined {
  const trimmed = code.trimEnd();
  const trimmedLines = trimmed.split("\n");
  const end = { line: trimmedLines.length, column: Array.from(trimmedLines.at(-1) ?? "").length + 1 };
  const endOfInput = { ok: false, text: "SyntaxError: Unexpected end of input", line: end.line, column: end.column, truncated: false } as const;

  // The engine reports these after the statement, which can be the end of the code.
  const here = offsetOf(code, line, column);
  const misplaced = misplacedStatement(code, here, message);
  if (misplaced) {
    const before = Array.from(code).slice(0, misplaced.offset).join("").split("\n");
    return { ok: false, text: `SyntaxError: ${misplaced.text}`, line: before.length, column: Array.from(before.at(-1) ?? "").length + 1, truncated: false };
  }

  if (here >= Array.from(trimmed).length || /end of (?:file|input)|found end of/.test(message)) {
    return endOfInput;
  }

  // An odd number of unescaped backticks means a template is still open. The
  // engine does not always say which kind of literal it stopped in.
  const backticks = (code.match(/(?<!\\)`/g) ?? []).length;
  if (/unexpected end of string|unterminated string literal/i.test(message)) {
    return backticks % 2 === 1 ? endOfInput : invalidToken(code, line, column);
  }
  if (/unexpected end of comment|terminate multi-line comment/i.test(message)) {
    return invalidToken(code, ...commentStart(code, line, column));
  }

  const worded = unexpectedToken(code, offsetOf(code, line, column), message);
  return worded === undefined ? undefined : { ok: false, text: `SyntaxError: ${worded}`, line, column, truncated: false };
}

/** The wordings the engine does not give, which Node gives for input that stops early. */
const NODE_WORDED = new Set(["SyntaxError: Unexpected end of input", "SyntaxError: Invalid or unexpected token"]);

function invalidToken(code: string, line: number, column: number): Packed {
  return { ok: false, text: "SyntaxError: Invalid or unexpected token", line, column, truncated: false };
}

/** Where an unclosed comment opens, when the code has one; otherwise the position given. */
function commentStart(code: string, line: number, column: number): [number, number] {
  const opening = code.lastIndexOf("/*");
  if (opening < 0 || code.indexOf("*/", opening + 2) !== -1) {
    return [line, column];
  }

  const before = code.slice(0, opening).split("\n");
  return [before.length, Array.from(before.at(-1) ?? "").length + 1];
}

function isSyntaxError(packed: Packed): boolean {
  return !packed.ok && packed.text.startsWith("SyntaxError");
}

function readString(context: QuickJSContext, handle: QuickJSHandle): string | undefined {
  return context.typeof(handle) === "string" ? context.getString(handle) : undefined;
}

/** How much of the process is resident, or undefined when Bun cannot tell, which it reports by throwing. */
function residentBytes(): number | undefined {
  try {
    return process.memoryUsage.rss();
  } catch {
    return undefined;
  }
}

/**
 * A promise job turns what its callback throws into a rejection, so a job that
 * fails is the callback of a FinalizationRegistry, or one that was interrupted.
 * The first is not the run's result, in a browser either: the guest logs it,
 * and the host does not look at what was thrown.
 */
function drainPendingJobs(context: QuickJSContext, runtime: QuickJSRuntime, guest: Guest, expired: () => boolean): void {
  while (runtime.hasPendingJob()) {
    if (expired()) {
      throw new Error("InternalError: interrupted");
    }

    const result = runtime.executePendingJobs(JOB_BATCH_SIZE);
    if (result.error) {
      if (!expired()) {
        context.callFunction(guest.uncaught, context.undefined, result.error).dispose();
      }
      result.error.dispose();
    }
  }
}

export class QuickJsSandboxService implements SandboxService {
  private readonly options: SandboxOptions;
  private spare: Promise<Prepared> | undefined;
  /** The guest runtime as the first instance built it, for the ones after it. */
  private image: (RuntimeImage & { apiAt: number }) | undefined;

  constructor(options?: Partial<SandboxOptions>) {
    this.options = resolveSandboxOptions(options);
  }

  /**
   * Pays for the first instance and warms up the paths a real run takes (the
   * three readings of the code, objects, console output, errors) so that the
   * first message is not slower than the thousandth.
   */
  async warmUp(): Promise<void> {
    // The warm-up programs share one instance: they are ours, so nothing needs
    // a fresh one for each, and the spare is built only once for the first run.
    const shared = this.takePrepared();
    for (const code of WARM_UP_PROGRAMS) {
      await this.run(code, undefined, () => shared);
    }
    this.prepareSpare();
    await this.spare;
  }

  private takePrepared(): Promise<Prepared> {
    const prepared = this.spare ?? this.prepare();
    this.spare = undefined;

    // After the reply is on its way rather than before the next run starts.
    setTimeout(() => this.prepareSpare(), 0);

    return prepared;
  }

  private prepareSpare(): void {
    if (this.spare) {
      return;
    }

    const spare = this.prepare();
    this.spare = spare;
    spare.catch(() => {
      if (this.spare === spare) {
        this.spare = undefined;
      }
    });
  }

  /**
   * The first instance evaluates the guest runtime; the others get a copy of its
   * memory. A copy is only right for an instance whose allocations so far ended
   * up in the same places, which the address of the last one tells.
   */
  private async prepare(): Promise<Prepared> {
    const from = Date.now();
    const blank = await this.blank();
    const { module, runtime, context, logs, api } = blank;

    if (this.image && this.image.apiAt === api.value) {
      restoreImage(module, this.image);
      reseed(module, this.image.randomStateAt);
    } else {
      const randomStateAt = findRandomState(module, from, Date.now());
      const pagesBefore = pagesInUse(module);
      this.installGuest(blank);
      if (randomStateAt !== undefined && !isHeapGrown(module)) {
        this.image = { ...takeImage(module, randomStateAt, pagesBefore), apiAt: api.value };
        reseed(module, randomStateAt);
      }
    }

    const entry = (name: keyof Guest) => context.getProp(api, name);
    const guest: Guest = {
      begin: entry("begin"),
      finish: entry("finish"),
      advance: entry("advance"),
      fire: entry("fire"),
      fail: entry("fail"),
      uncaught: entry("uncaught"),
      source: entry("source"),
    };

    return { module, runtime, context, logs, guest };
  }

  /**
   * A new instance with everything the host puts in it. Each one has to make the
   * same calls to the engine, in the same order and with the same arguments, or
   * the image of another does not fit it.
   */
  private async blank(): Promise<Blank> {
    const { memoryLimitBytes, maxStackSizeBytes, maxLogs, maxLogLength } = this.options;

    const module = await createCappedModule(memoryLimitBytes);
    const runtime = module.newRuntime({ memoryLimitBytes, maxStackSizeBytes });
    const context = runtime.newContext();
    const logs: string[] = [];

    const log = context.newFunction("hostLog", (line) => {
      const text = readString(context, line);
      if (text !== undefined && logs.length < maxLogs) {
        logs.push(truncateText(text, maxLogLength).value);
      }
    });
    // Hands the guest the source of a part it asked for by name. Nothing else
    // crosses: the names are fixed in the guest runtime and the sources are ours.
    const loadExtra = context.newFunction("loadExtra", (name) => {
      const source = guestExtra(readString(context, name) ?? "");
      return context.newString(source ?? "");
    });
    // Says whether a promise is settled and with what: [state, value]. The guest
    // keeps it to itself and calls it only with promises it is about to print.
    const promiseState = context.newFunction("promiseState", (promise) => {
      const settled = context.getPromiseState(promise);
      const out = context.newArray();
      const type = context.newString(settled.type);
      context.setProp(out, 0, type);
      type.dispose();
      if (settled.type === "fulfilled") {
        context.setProp(out, 1, settled.value);
        settled.value.dispose();
      } else if (settled.type === "rejected") {
        context.setProp(out, 1, settled.error);
        settled.error.dispose();
      }
      return out;
    });
    // How far a time zone is from UTC at a moment, and what it is called there:
    // [zone, milliseconds, name style] in, a short string out.
    const zoneInfoFunction = context.newFunction("zoneInfo", (zone, moment, style) =>
      context.newString(zoneInfo(readString(context, zone) ?? "", context.getNumber(moment), readString(context, style) ?? "")),
    );
    const api = context.newObject();

    return { module, runtime, context, logs, api, host: { log, loadExtra, promiseState, zoneInfo: zoneInfoFunction } };
  }

  /** `onStart` is called when the guest's clock starts, just before its code does. */
  async execute(code: string, onStart?: () => void): Promise<SandboxExecution> {
    // A script saved to a file may begin with "#!". The engine takes that line only at the
    // very start, and the code is read inside a function, so it is left empty instead.
    const script = code.startsWith("#!") ? code.replace(/^#![^\n\r\u2028\u2029]*/, "") : code;
    return this.run(script, onStart, () => this.takePrepared());
  }

  private async run(code: string, onStart: (() => void) | undefined, take: () => Promise<Prepared>): Promise<SandboxExecution> {
    let startedAt = performance.now();
    let logs: string[] = [];
    let interrupted = false;
    let heapExhausted = () => false;
    let heapNearlyFull = () => false;
    let heavy = () => false;

    const failure = (
      error: string,
      details: { timedOut?: boolean; truncated?: boolean; line?: number; column?: number } = {},
    ): SandboxExecution => {
      const timedOut = details.timedOut ?? interrupted;
      // With the heap used up to the last page QuickJS cannot even allocate its
      // out-of-memory error, so the guest sees a bare null instead of a message.
      const outOfMemory =
        MEMORY_ERRORS.has(error) || ((heapExhausted() || (error === NULL_THROWN && heapNearlyFull())) && !timedOut);
      const message = timedOut ? TIMEOUT_MESSAGE : outOfMemory ? MEMORY_LIMIT_MESSAGE : error;
      const bounded = truncateText(message, this.options.maxResultLength);

      const ownError = !timedOut && !outOfMemory;

      return {
        ok: false,
        logs,
        error: bounded.value,
        ...(ownError && details.line ? { line: details.line } : {}),
        ...(ownError && details.line && details.column ? { column: details.column } : {}),
        durationMs: Math.round(performance.now() - startedAt),
        timedOut,
        truncated: bounded.truncated || Boolean(details.truncated),
      };
    };

    try {
      // A fresh instance with its own capped memory for every run, so a run that
      // exhausts or corrupts it cannot affect the next one. It is never torn
      // down: the whole instance is dropped, and freeing a runtime that died of
      // a stack overflow or an exhausted heap trips an assertion in QuickJS.
      const { module, runtime, context, guest, logs: sink } = await take();
      logs = sink;
      heapExhausted = () => isHeapExhausted(module, this.options.memoryLimitBytes);
      heapNearlyFull = () => isHeapNearlyFull(module, this.options.memoryLimitBytes);
      const residentBefore = residentBytes();
      heavy = () => {
        // A size that cannot be read counts as heavy: the read was seen to fail
        // when memory was short, and a collection too many costs a few
        // milliseconds after the reply, where one too few lets instances pile up.
        if (isHeapGrown(module) || residentBefore === undefined) {
          return true;
        }

        const residentAfter = residentBytes();
        return residentAfter === undefined || residentAfter - residentBefore > HEAVY_RUN_BYTES;
      };

      // The clock starts when the guest does: time spent waiting for an
      // instance or behind another run is not the guest's to pay for.
      // Its random numbers start from here too. They go in; nothing comes out.
      const seed = Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => context.newNumber(word));
      context.callFunction(guest.begin, context.undefined, ...seed).dispose();
      startedAt = performance.now();
      runtime.setInterruptHandler(() => {
        if (performance.now() - startedAt <= this.options.timeoutMs) {
          return false;
        }

        interrupted = true;
        return true;
      });

      onStart?.();
      const packed = this.evaluate(context, runtime, guest, code, () => interrupted);

      if (interrupted) {
        return failure(TIMEOUT_MESSAGE, { timedOut: true });
      }
      if (!packed) {
        return failure(UNREADABLE_MESSAGE);
      }
      // A promise job that runs out of memory is rejected inside the engine, where
      // nothing reports it, and the heap never shrinks, so a run that ended with
      // the heap at its cap ran out of memory whatever its result says.
      if (heapExhausted()) {
        return failure(OUT_OF_MEMORY);
      }
      if (!packed.ok) {
        return failure(packed.text, { truncated: packed.truncated, line: packed.line, column: packed.column });
      }

      const result = truncateText(packed.text, this.options.maxResultLength);

      return {
        ok: true,
        logs,
        result: result.value,
        durationMs: Math.round(performance.now() - startedAt),
        timedOut: false,
        truncated: packed.truncated || result.truncated,
      };
    } catch (error) {
      return failure(normalizeUnknownError(error));
    } finally {
      if (heavy()) {
        // A dropped instance is only freed when the collector gets to it, and
        // it counts as 16 MB however much of it was used, so the collector waits
        // for a dozen of them. Instances that each held tens of megabytes would
        // pile up to hundreds, and several such runs in a row could take the
        // machine's memory. Do it once the reply is on its way.
        setTimeout(() => Bun.gc(true), 0);
      }
    }
  }

  /**
   * Runs the code, as plain JavaScript if it parses as that and as TypeScript
   * with the types removed if it does not. A TypeScript run has no meaningful
   * line numbers, since the stripped code is laid out differently, and a
   * failure of both is reported as the JavaScript error the user would expect.
   */
  private evaluate(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    code: string,
    expired: () => boolean,
  ): Packed | undefined {
    const direct = this.readCode(context, runtime, guest, code, expired);
    if (direct.settled) {
      return direct.packed;
    }

    const stripped = stripTypes(code);
    let refused: Packed | undefined;
    if (stripped && "refusal" in stripped) {
      return {
        ok: false,
        text: stripped.refusal.message,
        line: stripped.refusal.line,
        column: stripped.refusal.column,
        truncated: false,
      };
    }
    if (stripped && "code" in stripped) {
      const typed = this.readCode(context, runtime, guest, stripped.code, expired);
      if (typed.settled) {
        return typed.packed && atSourceLine(typed.packed, blankEmptyExports(code));
      }
      refused = typed.parseError;
    }

    // Both failed. The JavaScript parser stops at the first type annotation, so
    // when the TypeScript parser got further, its error is the one that matters.
    // A mistake the transpiler found is worded and placed by what it says below.
    const javaScript = this.locateSyntaxError(context, code, direct.parseError, !(stripped && "error" in stripped));
    // Input that stops early is worded the same whichever parser saw it, and
    // the JavaScript reading has already decided that.
    const decided = NODE_WORDED.has(javaScript.text);
    // What is left without the types can still be refused by the engine. The
    // JavaScript reading then stops at a type and says something else.
    if (refused && stripped && "code" in stripped && !decided) {
      const left = this.locateSyntaxError(context, stripped.code, refused, true);
      if (left.text !== javaScript.text) {
        return atRefusedLine(left, blankEmptyExports(code), stripped.code);
      }
    }

    if (stripped && "error" in stripped && !decided && isFurtherOn(stripped.error, javaScript)) {
      const { message, line, column } = stripped.error;
      return unfinished(code, line ?? 1, column ?? 1, message) ?? {
        ok: false,
        text: `SyntaxError: ${message}`,
        line,
        column,
        truncated: false,
      };
    }

    return javaScript;
  }

  /**
   * Where the engine puts a syntax error in the code as the user wrote it. The
   * readings that were tried wrap the code, which moves its first line along, so
   * the code is compiled again as it is and the position is read off that.
   */
  private locateSyntaxError(context: QuickJSContext, code: string, packed: Packed, readAsBody: boolean): Packed {
    let at = compileError(context, code);
    if (!at) {
      return packed;
    }

    // A script stops at a top-level await or return, although the code may go
    // on to its real error as the body of a function.
    if (readAsBody && /\b(?:await|return)\b/.test(code)) {
      const inBody = compileError(context, wrapAsStatements(code));
      if (inBody) {
        const column = inBody.line === 1 ? inBody.column - wrapAsStatements("").indexOf("\n") : inBody.column;
        if (inBody.line > at.line || (inBody.line === at.line && column > at.column)) {
          at = { ...inBody, column };
        }
      }
    }

    const { line, column, message } = at;
    return unfinished(code, line, column, message) ?? { ...packed, line, column };
  }

  /**
   * Finds the reading of the code that parses, in this order: one expression
   * (`1 + 1`, `{ a: 1 }`; not for code that opens with a declaration and goes
   * on after it), a script whose last statement is the result
   * (`const a = 1; a + 1`), the body of a function (`return`, top-level `await`).
   * A script that awaits at its top level is read as the body of a function.
   *
   * The first and last are wrapped in an async function, so evaluating them can
   * only throw a parse error. A script can throw anything, so it is compiled
   * without running first: a SyntaxError from `JSON.parse` must not send the
   * code round again.
   */
  private readCode(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    code: string,
    expired: () => boolean,
  ): Attempt {
    const attempts: Array<() => Attempt> = [
      () => this.attemptWrapped(context, runtime, guest, wrapAsExpression(code), expired, true),
      () => this.attemptScript(context, runtime, guest, code, expired),
      () => this.attemptStatements(context, runtime, guest, code, expired),
    ];
    if (opensWithDeclarationAndMore(code)) {
      attempts.shift();
    }
    let outcome = attempts[0]();
    for (let next = 1; !outcome.settled && next < attempts.length; next++) {
      outcome = attempts[next]();
    }

    return outcome;
  }

  /** The code as a function body, with its last statement as the result when that is an expression. */
  private attemptStatements(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    code: string,
    expired: () => boolean,
  ): Attempt {
    const withValue = wrapAsStatementsWithValue(code);
    if (withValue !== undefined) {
      const attempt = this.attemptWrapped(context, runtime, guest, withValue, expired);
      if (attempt.settled) {
        return attempt;
      }
    }

    return this.attemptWrapped(context, runtime, guest, wrapAsStatements(code), expired);
  }

  private attemptWrapped(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    source: string,
    expired: () => boolean,
    followed = false,
  ): Attempt {
    giveSource(context, guest, source);
    const evaluated = context.evalCode(source, GUEST_FILE);

    if (evaluated.error) {
      return (followed && this.passedOver(context, evaluated.error)) || this.afterParseFailure(this.packFailure(context, guest.fail, evaluated.error));
    }

    return { settled: true, packed: this.settle(context, runtime, guest, evaluated.value, expired) };
  }

  private attemptScript(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    code: string,
    expired: () => boolean,
  ): Attempt {
    const compiled = context.evalCode(code, GUEST_FILE, { compileOnly: true });

    if (compiled.error) {
      // The function body is always read after the script.
      return this.passedOver(context, compiled.error) || this.afterParseFailure(this.packFailure(context, guest.fail, compiled.error));
    }
    compiled.value.dispose();

    // `x = await (y)` parses as a script too, as a call of something named
    // await. When the function body does not parse, the script is still there.
    if (awaitsAtTopLevel(code)) {
      const awaited = this.attemptStatements(context, runtime, guest, code, expired);
      if (awaited.settled) {
        return awaited;
      }
    }

    // It parses, so whatever happens from here on is the code's own doing.
    giveSource(context, guest, code);
    const evaluated = context.evalCode(code, GUEST_FILE);
    const packed = evaluated.error
      ? this.packFailure(context, guest.fail, evaluated.error)
      : this.settle(context, runtime, guest, evaluated.value, expired);

    return { settled: true, packed };
  }

  /** A parse error means "try the next reading"; anything else is the answer. */
  private afterParseFailure(packed: Packed | undefined): Attempt {
    return packed && isSyntaxError(packed)
      ? { settled: false, parseError: packed }
      : { settled: true, packed };
  }

  /** Evaluates the guest runtime in the instance and leaves its entry points on `api`. */
  private installGuest({ context, host, api }: Blank): void {
    const { maxLogs, maxLogLength, maxResultLength } = this.options;

    const setup = context.unwrapResult(context.evalCode(guestRuntimeSource(), "guest.js"));
    context
      .unwrapResult(
        context.callFunction(
          setup,
          context.undefined,
          api,
          host.log,
          host.loadExtra,
          context.newNumber(maxLogs),
          context.newNumber(maxLogLength),
          context.newNumber(maxResultLength),
          host.promiseState,
          host.zoneInfo,
        ),
      )
      .dispose();
    setup.dispose();
  }

  /**
   * For a reading that is followed by another one: when it did not parse, what
   * its error says is never shown, so only the name of the error is read.
   */
  private passedOver(context: QuickJSContext, error: QuickJSHandle): Attempt | undefined {
    const name = context.getProp(error, "name");
    const unparsed = readString(context, name) === "SyntaxError";
    name.dispose();
    if (!unparsed) {
      return undefined;
    }

    error.dispose();
    return { settled: false, parseError: { ok: false, text: "SyntaxError", truncated: false } };
  }

  private packFailure(
    context: QuickJSContext,
    fail: QuickJSHandle,
    error: QuickJSHandle,
  ): Packed | undefined {
    const called = context.callFunction(fail, context.undefined, error);
    error.dispose();

    if (called.error) {
      called.error.dispose();
      return undefined;
    }

    const raw = readString(context, called.value);
    called.value.dispose();

    return raw === undefined ? undefined : unpack(raw);
  }

  /**
   * Runs the promise jobs, then fires the guest's timers one at a time, earliest
   * first, running the jobs each one leaves behind, until no timer is left. A
   * timer whose callback throws ends the run with that error, and so does the
   * code itself: once its promise has failed, the timers still waiting are dropped.
   */
  private runTimers(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    expired: () => boolean,
    settled: QuickJSHandle,
  ): Packed | undefined {
    // Whether the code's promise has been seen to succeed, after which it need not be read again.
    let succeeded = false;
    // The engine reads the time from Date.now of this process, so the time the timers
    // have skipped is added to it for as long as they run. Nothing else runs in between,
    // and the real function is back before this returns.
    const realNow = Date.now;
    try {
      for (;;) {
        drainPendingJobs(context, runtime, guest, expired);
        if (expired()) {
          throw new Error("InternalError: interrupted");
        }

        if (!succeeded) {
          const state = context.getPromiseState(settled);
          if (state.type === "fulfilled") {
            const raw = readString(context, state.value);
            state.value.dispose();
            if (raw !== undefined && unpack(raw)?.ok === false) {
              return undefined;
            }
            succeeded = true;
          } else if (state.type === "rejected") {
            state.error.dispose();
            return undefined;
          }
        }

        const advanced = context.callFunction(guest.advance, context.undefined);
        if (advanced.error) {
          return this.packFailure(context, guest.fail, advanced.error) ?? { ok: false, text: UNREADABLE_MESSAGE, truncated: false };
        }

        const skipped = context.dump(advanced.value) as number;
        advanced.value.dispose();
        if (skipped < 0) {
          return undefined;
        }

        if (skipped > 0) {
          Date.now = () => realNow() + skipped;
        }
        const fired = context.callFunction(guest.fire, context.undefined);
        if (fired.error) {
          return this.packFailure(context, guest.fail, fired.error) ?? { ok: false, text: UNREADABLE_MESSAGE, truncated: false };
        }
        fired.value.dispose();
      }
    } finally {
      Date.now = realNow;
    }
  }

  /** Lets the code's promise run to completion, then reads what the guest packed. */
  private settle(
    context: QuickJSContext,
    runtime: QuickJSRuntime,
    guest: Guest,
    pending: QuickJSHandle,
    expired: () => boolean,
  ): Packed | undefined {
    const called = context.callFunction(guest.finish, context.undefined, pending);
    pending.dispose();

    if (called.error) {
      called.error.dispose();
      return undefined;
    }

    const settled = called.value;
    try {
      const timerFailure = this.runTimers(context, runtime, guest, expired, settled);
      if (timerFailure) {
        return timerFailure;
      }

      const state = context.getPromiseState(settled);
      if (state.type === "pending") {
        return { ok: false, text: NEVER_SETTLES_MESSAGE, truncated: false };
      }
      if (state.type === "rejected") {
        // Only the guest's own bounding of the result can fail here, which is
        // how a result too big to flatten shows up. It is reported as it is.
        return this.packFailure(context, guest.fail, state.error);
      }

      const raw = readString(context, state.value);
      state.value.dispose();

      return raw === undefined ? undefined : unpack(raw);
    } finally {
      settled.dispose();
    }
  }
}
