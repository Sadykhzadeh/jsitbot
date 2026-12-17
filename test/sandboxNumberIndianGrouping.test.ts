import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Every expected value is what Node 26.13 gives for the same call.
describe("en-IN numbers", () => {
  test("group the last three digits, then pairs", async () => {
    const result = await sandbox.execute(`
      JSON.stringify([[0, 999, 1000, 12345, 123456, 1234567, 12345678, 123456789, 1234567890123].map((v) => v.toLocaleString("en-IN")), (1234567.891).toLocaleString("en-IN"), (-1234567.5).toLocaleString("en-IN"),
        123456789012345678901234567890n.toLocaleString("en-IN"), (1e21).toLocaleString("en-IN")]);
    `);
    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify([["0", "999", "1,000", "12,345", "1,23,456", "12,34,567", "1,23,45,678", "12,34,56,789", "12,34,56,78,90,123"], "12,34,567.891", "-12,34,567.5", "1,23,45,67,89,01,23,45,67,89,01,23,45,67,890", "1,00,00,00,00,00,00,00,00,00,000"]),
    );
  });

  test("group a currency amount, a percent and the other digit options the same way", async () => {
    const result = await sandbox.execute(`
      const n = (v, o) => new Intl.NumberFormat("en-IN", o).format(v);
      JSON.stringify([n(1234567.5, { style: "currency", currency: "INR" }), n(1234567.5, { style: "currency", currency: "USD" }), n(1234567, { style: "currency", currency: "JPY" }),
        n(1234567.5, { style: "currency", currency: "INR", currencyDisplay: "name" }), n(1234567.5, { style: "currency", currency: "INR", currencyDisplay: "code" }),
        n(12345678, { style: "percent" }), n(1234567, { useGrouping: false }), n(1234567, { useGrouping: "min2" }), n(1234, { useGrouping: "min2" }), n(12345678, { minimumFractionDigits: 2 }),
        n(1234567, { notation: "scientific" }), n(1234567, { signDisplay: "always" }), n(5, { minimumIntegerDigits: 8 }), n(123456789.123456, { maximumSignificantDigits: 3 }), n(Infinity)]);
    `);
    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify([
        "₹12,34,567.50", "$12,34,567.50", "JP¥12,34,567", "12,34,567.50 Indian rupees", "INR 12,34,567.50", "1,23,45,67,800%", "1234567", "12,34,567", "1234", "1,23,45,678.00", "1.235E6", "+12,34,567", "0,00,00,005", "12,30,00,000", "∞",
      ]),
    );
  });

  test("report the locale and write the parts", async () => {
    const result = await sandbox.execute(`
      const f = new Intl.NumberFormat("en-IN");
      JSON.stringify([f.resolvedOptions().locale, f.formatToParts(1234567.5).map((p) => p.type + ":" + p.value).join("|")]);
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["en-IN", "integer:12|group:,|integer:34|group:,|integer:567|decimal:.|fraction:5"]));
  });
});
