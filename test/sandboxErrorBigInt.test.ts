import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws and the line Node 26.13.0 printed for it.
const CASES: Array<[string, string]> = [
  ["1n + 1", "TypeError: Cannot mix BigInt and other types, use explicit conversions"],
  ["1 + 1n", "TypeError: Cannot mix BigInt and other types, use explicit conversions"],
  ["2n * 1.5", "TypeError: Cannot mix BigInt and other types, use explicit conversions"],
  ["const a = 10n; const b = 3; a / b", "TypeError: Cannot mix BigInt and other types, use explicit conversions"],
  ["[1, 2].map((x) => x + 1n)", "TypeError: Cannot mix BigInt and other types, use explicit conversions"],
  ["Math.max(1n)", "TypeError: Cannot convert a BigInt value to a number"],
  ["Math.sqrt(4n)", "TypeError: Cannot convert a BigInt value to a number"],
  ["isFinite(1n)", "TypeError: Cannot convert a BigInt value to a number"],
  ["+1n", "TypeError: Cannot convert a BigInt value to a number"],
  ["1n / 0n", "RangeError: Division by zero"],
  ["5n % 0n", "RangeError: Division by zero"],
  ["10n ** -1n", "RangeError: Exponent must be positive"],
  ["1n >>> 1n", "TypeError: BigInts have no unsigned right shift, use >> instead"],
];

describe("errors of BigInt arithmetic", () => {
  for (const [code, expected] of CASES) {
    test(`end the run with the line Node prints: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error).toBe(expected);
    });
  }

  test("leave what works alone", async () => {
    const result = await sandbox.execute("console.log(1n + 2n, 2n ** 3n, 7n / 2n, -(3n), 1n < 2, 2n == 2, Number(5n) + 1, BigInt(3) * 2n)");
    expect(result.logs).toEqual(["3n 8n 3n -3n true true 6 6n"]);
  });
});
