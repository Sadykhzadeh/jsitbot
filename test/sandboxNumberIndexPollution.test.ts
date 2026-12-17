import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("indexes set on Array.prototype do not add digits to a formatted number or BigInt", async () => {
  const result = await sandbox.execute(`
    Array.prototype[0] = "X";
    Array.prototype[1] = "5";
    Array.prototype[2] = "Z";
    return [(12345n).toLocaleString("en"), (12345).toLocaleString("en"), (1234.5).toLocaleString("de"),
      (12345).toLocaleString("en", { maximumFractionDigits: 1 }), (0.5).toLocaleString("en", { style: "percent" }),
      (12345).toLocaleString("en", { notation: "compact" }), (1e21).toLocaleString("en")].join(" | ");
  `);
  expect(result.ok ? result.result : result.error).toBe(`12,345 | 12,345 | 1.234,5 | 12,345 | 50% | 12K | 1,000,000,000,000,000,000,000`);
});
