import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws and the line Node 26.13.0 printed for it.
const CASES: Array<[string, string]> = [
  ["new WeakMap().set(1, 1)", "TypeError: Invalid value used as weak map key"],
  ["new WeakMap().set('key', {})", "TypeError: Invalid value used as weak map key"],
  ["new WeakMap([[1, 2]])", "TypeError: Invalid value used as weak map key"],
  ["new WeakSet().add(1)", "TypeError: Invalid value used in weak set"],
  ["new WeakSet([null])", "TypeError: Invalid value used in weak set"],
];

describe("weak collections given a key that is not an object", () => {
  test("end the run with the line Node prints", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });

  test("accept objects and symbols that are not registered", async () => {
    const result = await sandbox.execute("const k = {}; const w = new WeakMap([[k, 1], [Symbol('s'), 2]]); const s = new WeakSet([k]); console.log(w.get(k), s.has(k))");
    expect(result.logs).toEqual(["1 true"]);
  });
});
