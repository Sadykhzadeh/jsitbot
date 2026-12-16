import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(`try { ${code} } catch (e) { e.name + " " + e.code }`);
  return result.ok ? result.result : `error: ${result.error}`;
}

// What Node 26.13 gives: an offset that is not a number counts as 0.
describe("Buffer.from with an array buffer and an offset that is not a number", () => {
  const cases: Array<[string, string]> = [
    ["Buffer.from(new ArrayBuffer(3), 'utf8').length", "3"],
    ["Buffer.from(new ArrayBuffer(8), NaN, 2).length", "2"],
    ["Buffer.from(new ArrayBuffer(8), '2').length", "6"],
    ["Buffer.from(new ArrayBuffer(8), 9).length", "RangeError ERR_BUFFER_OUT_OF_BOUNDS"],
    ["Buffer.from(new ArrayBuffer(8), -1).length", "RangeError undefined"],
    ["Buffer.from(new ArrayBuffer(8), 1.5).length", "7"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});

// What Node 26.13 gives: an object whose length is not a number, and a DataView, make an empty buffer.
describe("Buffer.from with an object that has no usable length", () => {
  const cases: Array<[string, string]> = [
    ["Buffer.from({ length: '2', 0: 1 }).length", "0"],
    ["Buffer.from({ length: null, 0: 1 }).length", "0"],
    ["Buffer.from({ length: -1 }).length", "0"],
    ["Buffer.from({ length: 2, 0: 1, 1: 2 }).length", "2"],
    ["Buffer.from(new DataView(new ArrayBuffer(2))).length", "0"],
    ["Buffer.from({}).length", "TypeError ERR_INVALID_ARG_TYPE"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});
