import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("a derived constructor that returns a value that is not an object", () => {
  test("says derived constructors may only return an object or undefined", async () => {
    expect(await failure("class B extends Object {\n  constructor() {\n    return 1;\n  }\n}\nnew B();")).toBe("TypeError: Derived constructors may only return object or undefined");
    expect(await failure("class B extends Object {\n  constructor() {\n    super();\n    return null;\n  }\n}\nnew B();")).toBe("TypeError: Derived constructors may only return object or undefined");
  }, 30_000);
});

describe("super called twice", () => {
  test("says the super constructor may only be called once", async () => {
    expect(await failure("class B extends Object {\n  constructor() {\n    super();\n    super();\n  }\n}\nnew B();")).toBe("ReferenceError: Super constructor may only be called once");
  }, 30_000);
});

describe("caller, callee and arguments of a strict function", () => {
  test("says they may not be accessed on strict mode functions", async () => {
    const message = "TypeError: 'caller', 'callee', and 'arguments' properties may not be accessed on strict mode functions or the arguments objects for calls to them";
    expect(await failure("\"use strict\";\n(function () {\n  return arguments.callee;\n})();")).toBe(message);
    expect(await failure("class A {}\nA.caller;")).toBe(message);
    expect(await failure("(() => {}).arguments;")).toBe(message);
  }, 30_000);
});
