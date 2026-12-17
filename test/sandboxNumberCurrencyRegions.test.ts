import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

const CURRENCIES = `["AUD", "CAD", "NZD", "USD", "EUR", "GBP", "JPY", "INR"]`;

// Every expected value is what Node 26.13 gives for the same call.
describe("the currency symbols of the English regions", () => {
  test("en-AU keeps the dollar sign for its own dollar and writes the code for the others", async () => {
    const result = await sandbox.execute(`JSON.stringify(${CURRENCIES}.map((c) => (1234.5).toLocaleString("en-AU", { style: "currency", currency: c })))`);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["$1,234.50", "CAD\u00a01,234.50", "NZD\u00a01,234.50", "USD\u00a01,234.50", "EUR\u00a01,234.50", "GBP\u00a01,234.50", "JPY\u00a01,235", "INR\u00a01,234.50"]));
  });

  test("en-CA, en-NZ and en-IE write the dollar sign for their own dollar and US$ for the American one", async () => {
    const result = await sandbox.execute(`JSON.stringify(["en-CA", "en-NZ", "en-IE"].map((l) => ${CURRENCIES}.map((c) => new Intl.NumberFormat(l, { style: "currency", currency: c }).format(1234.5))))`);
    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify([
        ["A$1,234.50", "$1,234.50", "NZ$1,234.50", "US$1,234.50", "€1,234.50", "£1,234.50", "JP¥1,235", "₹1,234.50"],
        ["A$1,234.50", "CA$1,234.50", "$1,234.50", "US$1,234.50", "€1,234.50", "£1,234.50", "JP¥1,235", "₹1,234.50"],
        ["A$1,234.50", "CA$1,234.50", "NZ$1,234.50", "US$1,234.50", "€1,234.50", "£1,234.50", "JP¥1,235", "₹1,234.50"],
      ]),
    );
  });

  test("the parts, the accounting sign and the compact form follow the same symbol", async () => {
    const result = await sandbox.execute(`
      const parts = (l, c) => new Intl.NumberFormat(l, { style: "currency", currency: c }).formatToParts(5).map((p) => p.type + ":" + p.value).join("|");
      JSON.stringify([(-5).toLocaleString("en-AU", { style: "currency", currency: "AUD", currencySign: "accounting" }), (-5).toLocaleString("en-CA", { style: "currency", currency: "CAD", currencySign: "accounting" }),
        parts("en-NZ", "NZD"), parts("en-AU", "USD"), new Intl.NumberFormat("en-AU", { style: "currency", currency: "USD", notation: "compact" }).format(5000),
        new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", notation: "compact" }).format(5000)]);
    `);
    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify(["($5.00)", "($5.00)", "currency:$|integer:5|decimal:.|fraction:00", "currency:USD|literal:\u00a0|integer:5|decimal:.|fraction:00", "USD\u00a05K", "$5K"]),
    );
  });

  test("the narrow symbol, the code and the name are the same in every region", async () => {
    const result = await sandbox.execute(`
      const at = (l, o) => new Intl.NumberFormat(l, { style: "currency", currency: "CAD", ...o }).format(-5);
      JSON.stringify(["en-AU", "en-CA", "en-NZ", "en-IE"].map((l) => [at(l, { currencyDisplay: "narrowSymbol" }), at(l, { currencyDisplay: "code" }), at(l, { currencyDisplay: "name" })]));
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(Array(4).fill(["-$5.00", "-CAD\u00a05.00", "-5.00 Canadian dollars"])));
  });
});
