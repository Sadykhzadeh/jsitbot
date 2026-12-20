import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

const TAGS = `["de", "de-DE", "fr", "es", "ru", "uk", "tr", "tr-TR", "az"]`;

async function json(code: string): Promise<string> {
  const result = await sandbox.execute(`JSON.stringify(${code})`);

  return result.ok ? result.result : result.error;
}

// Every expected value is what Node 26.13 gives for the same call.
describe("currency amounts in the seven languages with their own separators", () => {
  test("write the symbol of the language after the number, or before it in Turkish", async () => {
    expect(
      await json(`${TAGS}.map((l) => ["EUR", "USD", "RUB", "JPY", "TRY", "XOF"].map((c) => new Intl.NumberFormat(l, { style: "currency", currency: c }).format(1234.5)))`),
    ).toBe(
      JSON.stringify([
        ["1.234,50\u00a0€", "1.234,50\u00a0$", "1.234,50\u00a0RUB", "1.235\u00a0¥", "1.234,50\u00a0TRY", "1.235\u00a0F\u202fCFA"],
        ["1.234,50\u00a0€", "1.234,50\u00a0$", "1.234,50\u00a0RUB", "1.235\u00a0¥", "1.234,50\u00a0TRY", "1.235\u00a0F\u202fCFA"],
        ["1\u202f234,50\u00a0€", "1\u202f234,50\u00a0$US", "1\u202f234,50\u00a0RUB", "1\u202f235\u00a0JPY", "1\u202f234,50\u00a0TRY", "1\u202f235\u00a0F\u202fCFA"],
        ["1234,50\u00a0€", "1234,50\u00a0US$", "1234,50\u00a0RUB", "1235\u00a0JPY", "1234,50\u00a0TRY", "1235\u00a0XOF"],
        ["1\u00a0234,50\u00a0€", "1\u00a0234,50\u00a0$", "1\u00a0234,50\u00a0₽", "1\u00a0235\u00a0¥", "1\u00a0234,50\u00a0TRY", "1\u00a0235\u00a0F\u202fCFA"],
        ["1\u00a0234,50\u00a0EUR", "1\u00a0234,50\u00a0USD", "1\u00a0234,50\u00a0RUB", "1\u00a0235\u00a0¥", "1\u00a0234,50\u00a0TRY", "1\u00a0235\u00a0F\u202fCFA"],
        ["€1.234,50", "$1.234,50", "RUB\u00a01.234,50", "¥1.235", "₺1.234,50", "F\u202fCFA\u00a01.235"],
        ["€1.234,50", "$1.234,50", "RUB\u00a01.234,50", "¥1.235", "₺1.234,50", "F\u202fCFA\u00a01.235"],
        ["1.234,50\u00a0€", "1.234,50\u00a0US$", "1.234,50\u00a0RUB", "1.235\u00a0JP¥", "1.234,50\u00a0TRY", "1.235\u00a0F\u202fCFA"],
      ]),
    );
  });

  test("keep the accounting brackets of French and Turkish only, and take the code, the sign and the digit options", async () => {
    expect(
      await json(
        `${TAGS}.map((l) => [(-5).toLocaleString(l, { style: "currency", currency: "EUR", currencySign: "accounting" }), (-5).toLocaleString(l, { style: "currency", currency: "EUR", currencyDisplay: "code" }), (1234).toLocaleString(l, { style: "currency", currency: "EUR", signDisplay: "always", minimumFractionDigits: 0 }), 12345678n.toLocaleString(l, { style: "currency", currency: "EUR" })])`,
      ),
    ).toBe(
      JSON.stringify([
        ["-5,00\u00a0€", "-5,00\u00a0EUR", "+1.234\u00a0€", "12.345.678,00\u00a0€"],
        ["-5,00\u00a0€", "-5,00\u00a0EUR", "+1.234\u00a0€", "12.345.678,00\u00a0€"],
        ["(5,00\u00a0€)", "-5,00\u00a0EUR", "+1\u202f234\u00a0€", "12\u202f345\u202f678,00\u00a0€"],
        ["-5,00\u00a0€", "-5,00\u00a0EUR", "+1234\u00a0€", "12.345.678,00\u00a0€"],
        ["-5,00\u00a0€", "-5,00\u00a0EUR", "+1\u00a0234\u00a0€", "12\u00a0345\u00a0678,00\u00a0€"],
        ["-5,00\u00a0EUR", "-5,00\u00a0EUR", "+1\u00a0234\u00a0EUR", "12\u00a0345\u00a0678,00\u00a0EUR"],
        ["(€5,00)", "-EUR\u00a05,00", "+€1.234", "€12.345.678,00"],
        ["-€5,00", "-EUR\u00a05,00", "+€1.234", "€12.345.678,00"],
        ["-5,00\u00a0€", "-5,00\u00a0EUR", "+1.234\u00a0€", "12.345.678,00\u00a0€"],
      ]),
    );
  });

  test("tag the parts of the amount in the order the language writes them", async () => {
    expect(
      await json(`[["de", "EUR"], ["fr", "USD"], ["tr", "TRY"], ["ru", "RUB"], ["fr", "XOF"]].map(([l, c]) => new Intl.NumberFormat(l, { style: "currency", currency: c }).formatToParts(-1234.5).map((p) => [p.type, p.value]))`),
    ).toBe(
      JSON.stringify([
        [["minusSign", "-"], ["integer", "1"], ["group", "."], ["integer", "234"], ["decimal", ","], ["fraction", "50"], ["literal", "\u00a0"], ["currency", "€"]],
        [["minusSign", "-"], ["integer", "1"], ["group", "\u202f"], ["integer", "234"], ["decimal", ","], ["fraction", "50"], ["literal", "\u00a0"], ["currency", "$US"]],
        [["minusSign", "-"], ["currency", "₺"], ["integer", "1"], ["group", "."], ["integer", "234"], ["decimal", ","], ["fraction", "50"]],
        [["minusSign", "-"], ["integer", "1"], ["group", "\u00a0"], ["integer", "234"], ["decimal", ","], ["fraction", "50"], ["literal", "\u00a0"], ["currency", "₽"]],
        [["minusSign", "-"], ["integer", "1"], ["group", "\u202f"], ["integer", "235"], ["literal", "\u00a0"], ["currency", "F\u202fCFA"]],
      ]),
    );
    expect(await json(`new Intl.NumberFormat("fr", { style: "currency", currency: "EUR", currencySign: "accounting" }).formatToParts(-5).map((p) => [p.type, p.value])`)).toBe(
      JSON.stringify([["literal", "("], ["integer", "5"], ["decimal", ","], ["fraction", "00"], ["literal", "\u00a0"], ["currency", "€"], ["literal", ")"]]),
    );
  });

  test("still refuse the narrow symbol, the name and the compact form, which are not written here", async () => {
    for (const options of [`{ currencyDisplay: "narrowSymbol" }`, `{ currencyDisplay: "name" }`, `{ notation: "compact" }`]) {
      const result = await sandbox.execute(`(1234.5).toLocaleString("de-DE", { style: "currency", currency: "EUR", ...${options} })`);
      expect(result.ok ? result.result : result.error).toContain("RangeError");
    }
  });
});
