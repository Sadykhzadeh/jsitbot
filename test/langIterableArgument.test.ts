import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says is not iterable in it.
const GIVEN: Array<[string, string]> = [
  [`Object.fromEntries(5)`, "number 5"],
  [`Object.fromEntries({ a: 1 })`, "object"],
  [`await Promise.all(5)`, "number 5"],
  [`await Promise.race({})`, "object"],
  [`new Set(() => 1)`, "function"],
  [`new Set(Symbol.iterator)`, "symbol"],
  [`const o = { a: 1 };\nnew Map(o)`, "object"],
  [`const settings = { limit: 5 };\nnew Set(settings.limit)`, "number 5"],
  [`await Promise.all({ a: Promise.resolve(1) })`, "object"],
];

describe("a built-in given something that is not iterable says what it was given", () => {
  for (const [code, given] of GIVEN) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${given} is not iterable (cannot read property Symbol(Symbol.iterator))`);
    });
  }

  test("keeps the engine's wording for a value the program does not show, or one with an iterator that is no function", async () => {
    expect(await failure(`const f = () => 5;\nnew Set(f())`)).toBe("TypeError: value is not iterable");
    expect(await failure(`const o = { ...{}, [Symbol.iterator]: 5 };\nnew Set(o)`)).toBe("TypeError: value is not iterable");
  });
});
