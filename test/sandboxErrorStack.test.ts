import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import type { SandboxExecution } from "../src/services/sandbox/types";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

function lineOf(result: SandboxExecution): number {
  return result.ok ? 0 : (result.line ?? 0);
}

const APP_ERROR = `class AppError extends Error {
  constructor(message) {
    super(message);
    this.name = "AppError";
    Error.captureStackTrace(this, AppError);
  }
}
`;

describe("an error whose class calls Error.captureStackTrace", () => {
  test("still says which line it came from", async () => {
    const plain = await sandbox.execute(`${APP_ERROR.replace(/    Error.capture.*\n/, "\n")}\nthrow new AppError("bad");`);
    const captured = await sandbox.execute(`${APP_ERROR}\nthrow new AppError("bad");`);

    expect(captured.ok ? "ok" : captured.error).toBe("AppError: bad");
    expect(lineOf(captured)).toBeGreaterThan(0);
    expect(lineOf(captured)).toBe(lineOf(plain));
  });

  test("has its name and message, and then where it was made, in its stack", async () => {
    const result = await sandbox.execute(`${APP_ERROR}const lines = new AppError("bad").stack.split("\\n");
      [lines[0], lines.length > 1, lines.slice(1).every((line) => line.startsWith("    at "))].join()`);

    expect(result.ok ? result.result : result.error).toBe("AppError: bad,true,true");
  });

  test("is not located by what its message says", async () => {
    const result = await sandbox.execute(`${APP_ERROR}\n\nthrow new AppError("see input.js:77:1");`);

    expect(lineOf(result)).toBeLessThan(12);
    expect(lineOf(result)).toBeGreaterThan(0);
  });
});

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : result.error;
}

describe("the stack of an error that a program makes", () => {
  test("opens with the name and the message, as in Node", async () => {
    const first = (make: string) => value(`(${make}).stack.split("\\n")[0]`);

    expect(await first(`new Error("bad input")`)).toBe("Error: bad input");
    expect(await first(`Error("bad input")`)).toBe("Error: bad input");
    expect(await first(`new Error()`)).toBe("Error");
    expect(await first(`new TypeError("x", { cause: 1 })`)).toBe("TypeError: x");
    expect(await first(`new AggregateError([1], "several")`)).toBe("AggregateError: several");
    expect(await first(`new (class HttpError extends Error { get name() { return "HttpError"; } })("404")`)).toBe("HttpError: 404");
    expect(await first(`new (class HttpError extends RangeError {})("404")`)).toBe("RangeError: 404");
    expect(await first(`new (class HttpError extends Error { #status = 404; get name() { return "HTTP " + this.#status; } })("no")`)).toBe("Error");
  });

  test("goes on with the frames of the program only", async () => {
    const lines = await value(`function make() {\n  return new Error("bad");\n}\nfunction run() {\n  const error = make();\n  return error;\n}\nrun().stack`);

    expect(lines).toStartWith("Error: bad\n    at make (input.js:2:");
    expect(lines).toContain("\n    at run (input.js:5:");
    expect(lines).not.toContain("guest.js");
    expect(lines).not.toContain("(native)");
    expect(lines).not.toEndWith("\n");
  });

  test("does not change what the classes are", async () => {
    expect(await value(`[Error.name, Error.length, TypeError.name, AggregateError.length].join()`)).toBe("Error,1,TypeError,2");
    expect(await value(`String(TypeError)`)).toBe("function TypeError() { [native code] }");
    expect(await value(`RangeError`)).toBe("[Function: RangeError]");
    expect(await value(`const e = new TypeError("x"); [e instanceof TypeError, e instanceof Error, e.constructor === TypeError, Object.getPrototypeOf(TypeError) === Error, Object.keys(e).length].join()`)).toBe("true,true,true,true,0");
    expect(await value(`try { null.x } catch (e) { [e instanceof TypeError, e.constructor === TypeError].join() }`)).toBe("true,true");
    expect(await value(`class A extends TypeError { constructor() { super("x"); this.own = new.target === A; } }\nconst a = new A(); [a instanceof A, a instanceof TypeError, a.own, a.message].join()`)).toBe("true,true,true,x");
    expect(await value(`const e = new Error("x", { cause: "why" }); [e.cause, "cause" in new Error("x"), Object.hasOwn(new Error(), "message")].join()`)).toBe("why,false,false");
    expect(await value(`new Error("x")`)).toBe("Error: x");
  });

  test("leaves the line and the text of an error that ends the run as they are", async () => {
    const result = await sandbox.execute(`const text = "at x (input.js:9:9)";\nfunction f() {\n  throw new RangeError(text);\n}\nf()`);

    expect(result.ok ? "ok" : result.error).toBe("RangeError: at x (input.js:9:9)");
    expect(lineOf(result)).toBe(3);
  });
});

test("an error that a program makes keeps its message where the engine has the same words", async () => {
  expect(await value(`const callback = 5;\nif (typeof callback !== "function") throw new TypeError("not a function");`)).toBe("TypeError: not a function");
  expect(await value(`String(new TypeError("value is not iterable"))`)).toBe("TypeError: value is not iterable");
  expect(await value(`throw new RangeError("invalid array length")`)).toBe("RangeError: invalid array length");
  expect(await value(`class Refused extends TypeError {}\nthrow new Refused("empty array")`)).toBe("Refused [TypeError]: empty array");
});
