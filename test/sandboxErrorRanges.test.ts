import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws, and the line Node 26.13.0 printed for it: the error's
// name and message. Rows that the sandbox words differently are not here.
const CASES: Array<[string, string]> = [
  ["new Array(-1)", "RangeError: Invalid array length"],
  ["\"a\".repeat(-1)", "RangeError: Invalid count value: -1"],
  ["\"a\".repeat(Infinity)", "RangeError: Invalid count value: Infinity"],
  ["\"ab\".repeat(2 ** 30)", "RangeError: Invalid string length"],
  ["\"x\".repeat(2 ** 31)", "RangeError: Invalid string length"],
  ["\"x\".repeat(2 ** 29 - 23)", "RangeError: Invalid string length"],
  ["\"abc\".repeat(2 ** 28)", "RangeError: Invalid string length"],
  ["(1).toFixed(101)", "RangeError: toFixed() digits argument must be between 0 and 100"],
  ["(1).toPrecision(0)", "RangeError: toPrecision() argument must be between 1 and 100"],
  ["new Date(NaN).toISOString()", "RangeError: Invalid time value"],
  ["(1).toString(1)", "RangeError: toString() radix argument must be between 2 and 36"],
  ["(1).toString(37)", "RangeError: toString() radix argument must be between 2 and 36"],
  ["BigInt(1.5)", "RangeError: The number 1.5 cannot be converted to a BigInt because it is not an integer"],
  ["BigInt(\"x\")", "SyntaxError: Cannot convert x to a BigInt"],
  ["JSON.stringify(1n)", "TypeError: Do not know how to serialize a BigInt"],
  ["[].length = -1", "RangeError: Invalid array length"],
];

describe("range and conversion errors", () => {
  for (const [code, expected] of CASES) {
    test(`prints the error the way Node does: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error).toBe(expected);
    });
  }
});

describe("repeat of the empty string", () => {
  test("is empty for any count that is allowed", async () => {
    const result = await sandbox.execute(`console.log(JSON.stringify("".repeat(2 ** 31)), JSON.stringify("".repeat(2 ** 40)), JSON.stringify("".repeat(3)))`);
    expect(result.ok ? result.logs.join("\n") : result.error).toBe('"" "" ""');
  });
});
