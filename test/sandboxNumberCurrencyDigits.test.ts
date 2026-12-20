import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Every expected value is what Node 26.13 gives for the same call.
describe("the minor units of the less common currencies", () => {
  test("a historical currency without a minor unit is written in whole numbers", async () => {
    const result = await sandbox.execute(`JSON.stringify(["ADP", "ITL", "ZWD", "TRL"].map((c) => (1234.5).toLocaleString("en-US", { style: "currency", currency: c })))`);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["ADP\u00a01,235", "ITL\u00a01,235", "ZWD\u00a01,235", "TRL\u00a01,235"]));
  });

  test("CLF and UYW have four decimals, in the format and in resolvedOptions", async () => {
    const result = await sandbox.execute(`
      const o = new Intl.NumberFormat("en-US", { style: "currency", currency: "CLF" }).resolvedOptions();
      JSON.stringify([(1234.5).toLocaleString("en-US", { style: "currency", currency: "CLF" }), (1234.5).toLocaleString("en-US", { style: "currency", currency: "UYW" }), o.minimumFractionDigits, o.maximumFractionDigits])
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["CLF\u00a01,234.5000", "UYW\u00a01,234.5000", 4, 4]));
  });
});
