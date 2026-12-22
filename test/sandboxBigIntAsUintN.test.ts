import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// The engine gives a negative number for BigInt.asUintN when the width is more than 32
// bits and the value is negative or has more bits than that. The lines are Node 26.13.0's.
describe("BigInt.asUintN", () => {
  test("gives a value that is not negative, as Node does", async () => {
    const out = await logged(
      `console.log(BigInt.asUintN(64, -1n), BigInt.asUintN(64, -5n), BigInt.asUintN(8, -1n), BigInt.asIntN(64, 2n**63n), BigInt.asIntN(64, 2n**64n - 1n), BigInt.asUintN(64, 2n**64n), BigInt.asUintN(2**53 - 1, 5n))`,
    );
    expect(out).toBe("18446744073709551615n 18446744073709551611n 255n -9223372036854775808n -1n 0n 5n");
  });

  test("wraps a large value to the width", async () => {
    const out = await logged(
      `console.log(BigInt.asUintN(64, 123456789012345678901234567890n), BigInt.asUintN(33, -1n), BigInt.asUintN(64, 2n**63n), BigInt.asUintN(100, -(2n**64n)) === 2n**100n - 2n**64n, BigInt.asUintN(200, -1n) === 2n**200n - 1n)`,
    );
    expect(out).toBe("14083847773837265618n 8589934591n 9223372036854775808n true true");
  });

  test("keeps the hash loops that need a signed step working", async () => {
    const out = await logged(`
      let h = 14695981039346656037n;
      for (const c of "negative") { h = BigInt.asUintN(64, (h - BigInt(c.charCodeAt(0))) * 1099511628211n); }
      console.log(h, h >= 0n);
    `);
    expect(out).toBe("16432088426318256226n true");
  });

  test("is still a built-in", async () => {
    expect(await logged(`console.log(BigInt.asUintN.name, BigInt.asUintN.length, String(BigInt.asUintN))`)).toBe("asUintN 2 function asUintN() { [native code] }");
  });
});
