import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const NUMBERS: Array<[string, string]> = [
  [`String.fromCodePoint(-1)`, "Invalid code point -1"],
  [`String.fromCodePoint(65, 1.5)`, "Invalid code point 1.5"],
  [`String.fromCodePoint(0x110000)`, "Invalid code point 1114112"],
  [`String.fromCodePoint("abc")`, "Invalid code point NaN"],
  [`const codes = [72, -5];\nString.fromCodePoint(codes[0], codes[1])`, "Invalid code point -5"],
  [`[1].values().take(-1)`, "-1 must be positive"],
  [`[1].values().take(NaN)`, "NaN must be positive"],
  [`[1].values().drop("x")`, "x must be positive"],
  [`const limit = -2;\n[1].values().take(limit)`, "-2 must be positive"],
];

describe("a number that a built-in does not take is said", () => {
  for (const [code, message] of NUMBERS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`RangeError: ${message}`);
    });
  }
});

test("keeps the engine's wording for a number the program does not show", async () => {
  expect(await failure(`const f = (n) => String.fromCodePoint(n);\nf([-1].at(0))`)).toBe("RangeError: invalid code point");
  expect(await failure(`const f = (n) => [1].values().take(n);\nf([-1].at(0))`)).toBe("RangeError: must be positive");
});
