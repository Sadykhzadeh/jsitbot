import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("defineProperty of a property that cannot be redefined", () => {
  test("names the key the line gives", async () => {
    expect(await failure(`const o = {};\nObject.defineProperty(o, "a", { value: 1 });\nObject.defineProperty(o, "a", { value: 2 });`)).toBe("TypeError: Cannot redefine property: a");
    expect(await failure(`const o = Object.freeze({ b: 1 });\nObject.defineProperty(o, 'b', { get() {} });`)).toBe("TypeError: Cannot redefine property: b");
    expect(await failure(`Object.defineProperty(Math, "PI", { value: 3 });`)).toBe("TypeError: Cannot redefine property: PI");
  }, 30_000);
});

// Each row is a program and the message Node 26.15 has for it.
const KEYS: Array<[string, string]> = [
  [`const o = {};\nconst key = 'a';\nObject.defineProperty(o, key, { value: 1 });\nObject.defineProperty(o, key, { value: 2 });`, "Cannot redefine property: a"],
  [`const o = {};\nconst key = 'a';\nObject.defineProperty(o, key, { value: 1 });\nObject.defineProperty(o, ['a'][0], { value: 2 });`, "Cannot redefine property: a"],
  [`const key = Symbol('q');\nconst o = Object.freeze({ [key]: 1 });\nObject.defineProperty(o, key, { value: 2 });`, "Cannot redefine property: Symbol(q)"],
  [`const key = 'b', o = Object.freeze({});\nObject.defineProperty(o, key, { value: 'x' });`, "Cannot define property b, object is not extensible"],
  [`Object.defineProperty(\n  Object.freeze({}),\n  'b',\n  { value: 1 },\n);`, "Cannot define property b, object is not extensible"],
  [`Object.defineProperty(Object.freeze([1]), 0, { value: 2 });`, "Cannot redefine property: 0"],
];

describe("the key of defineProperty is named however the program gives it", () => {
  for (const [code, message] of KEYS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("keeps the engine's text for a key the program does not show", async () => {
  expect(await failure(`const o = Object.freeze({ a: 1 });\nconst set = (key) => Object.defineProperty(o, key, { value: 2 });\nset(['a'].at(0))`)).toBe("TypeError: property is not configurable");
});
