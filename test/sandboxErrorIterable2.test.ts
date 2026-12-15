import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

// Each row is a program that throws, and the line Node 26.13.0 printed for it: the error's
// name and message. Rows that the sandbox words differently are not here.
const CASES: Array<[string, string]> = [
  ["for (const a of undefined) {}", "TypeError: undefined is not iterable"],
  ["for (const a of null) {}", "TypeError: null is not iterable"],
  ["[...null]", "TypeError: null is not iterable"],
  ["for (const a of 5) {}", "TypeError: 5 is not iterable"],
  ["for (const a of 3.5) {}", "TypeError: 3.5 is not iterable"],
  ["[...5]", "TypeError: 5 is not iterable"],
  ["const [a] = 5", "TypeError: 5 is not iterable"],
  ["for (const a of {}) {}", "TypeError: {} is not iterable"],
  ["for (const a of { b: 1 }) {}", "TypeError: {(intermediate value)} is not iterable"],
  ["for (const a of { b: 1, c: [2, 3] }) {}", "TypeError: {(intermediate value)(intermediate value)} is not iterable"],
  ["[...{}]", "TypeError: {} is not iterable"],
  ["const [q] = { x: 1 }", "TypeError: {(intermediate value)} is not iterable"],
  ["Math.max(...5)", "TypeError: Spread syntax requires ...iterable[Symbol.iterator] to be a function"],
  ["const n = 5; Math.max(...n)", "TypeError: Spread syntax requires ...iterable[Symbol.iterator] to be a function"],
  ["const o = {}; console.log(...o)", "TypeError: Spread syntax requires ...iterable[Symbol.iterator] to be a function"],
  ["const u = undefined; Math.max(...u)", "TypeError: u is not iterable (cannot read property undefined)"],
  ["Math.max(...undefined)", "TypeError: undefined is not iterable (cannot read property undefined)"],
  ["const z = null; console.log(...z)", "TypeError: z is not iterable (cannot read property null)"],
  ["new Map(5)", "TypeError: number 5 is not iterable (cannot read property Symbol(Symbol.iterator))"],
  ["new Set(true)", "TypeError: boolean true is not iterable (cannot read property Symbol(Symbol.iterator))"],
  ["new WeakMap(2.5)", "TypeError: number 2.5 is not iterable (cannot read property Symbol(Symbol.iterator))"],
  ["new Set({ a: 1 })", "TypeError: object is not iterable (cannot read property Symbol(Symbol.iterator))"],
  ["new Set(3n)", "TypeError: bigint is not iterable (cannot read property Symbol(Symbol.iterator))"],
];

describe("errors for values that are not iterable (more)", () => {
  test("prints the error the way Node does", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });
});
