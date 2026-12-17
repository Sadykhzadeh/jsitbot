import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("a currency style without a currency, checked against Node 26.13", () => {
  test("is a TypeError in every language, not a refusal of the language's options", async () => {
    const result = await sandbox.execute(`
      const out = [];
      for (const locale of ["en", "de", "fr-FR", "ru", "tr", "az", "uk", "es"]) {
        for (const make of [() => new Intl.NumberFormat(locale, { style: "currency" }), () => (1).toLocaleString(locale, { style: "currency" }), () => (1n).toLocaleString(locale, { style: "currency" })]) {
          try { make(); out.push("ok"); } catch (e) { out.push(e.name + ": " + e.message); }
        }
      }
      return JSON.stringify([...new Set(out)]);
    `);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["TypeError: Currency code is required with currency style."]);
  });
});
