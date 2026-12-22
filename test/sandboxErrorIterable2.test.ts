import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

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
  ["for (const a of 1.50) {}", "TypeError: 1.5 is not iterable"],
  ["for (const a of 1e3) {}", "TypeError: 1000 is not iterable"],
  ["for (const a of 0x10) {}", "TypeError: 16 is not iterable"],
  ["for (const a of .5) {}", "TypeError: 0.5 is not iterable"],
  ["[...-1]", "TypeError: -1 is not iterable"],
  ["[...-0]", "TypeError: 0 is not iterable"],
  ["for (const a of -1) {}", "TypeError: -1 is not iterable"],
  ["for (const a of 0xFF_FF) {}", "TypeError: 65535 is not iterable"],
  ["const [z] = 1_000;", "TypeError: 1000 is not iterable"],
  ["[...1e21]", "TypeError: 1e+21 is not iterable"],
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
  for (const [code, expected] of CASES) {
    test(`prints the error the way Node does: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error).toBe(expected);
    });
  }
});
