import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : result.error;
}

// The digits are the ones Node 26.13 writes: a whole number from 2 to the power of 53 up
// has its low digits worked out by dividing it, and written as zeros.
describe("Number toString in a radix for a whole number from 2 to the power of 53", () => {
  test("writes the digits V8 writes", async () => {
    expect(await value("(2 ** 53).toString(3)")).toBe("1121202011211211122211100012101112");
    expect(await value("(1e21).toString(36)")).toBe("5v1j4f4ds7c000");
    expect(await value("(2 ** 100).toString(6)")).toBe("322522321352014003514000000000000000000");
    expect(await value("(-(2 ** 63)).toString(9)")).toBe("-67404283172107811000");
  }, 30_000);

  test("leaves the radixes that divide it exactly as they were", async () => {
    expect(await value("(2 ** 53).toString(16)")).toBe("20000000000000");
    expect(await value("(2 ** 80).toString(32)")).toBe("10000000000000000");
    expect(await value("Number.MAX_SAFE_INTEGER.toString(36)")).toBe("2gosa7pa2gv");
  }, 30_000);
});
