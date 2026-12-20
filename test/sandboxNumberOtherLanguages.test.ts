import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

type Case = [string, Record<string, unknown>, number, string];

// Every expected value is what Node 26.13 gives for the same call.
const CASES: Case[] = [
  ["it-IT", {}, 1234567.891, "1.234.567,891"],
  ["it", {}, 1234, "1234"],
  ["it", { style: "currency", currency: "EUR" }, 1234.5, "1234,50\u00a0€"],
  ["pt-BR", { style: "currency", currency: "BRL" }, -1234.5, "-R$\u00a01.234,50"],
  ["ja-JP", { style: "currency", currency: "JPY" }, 1234567, "￥1,234,567"],
  ["zh-CN", { style: "currency", currency: "CNY" }, 1234.5, "¥1,234.50"],
  ["nl-NL", { style: "currency", currency: "EUR" }, -1234.5, "€\u00a0-1.234,50"],
  ["nl-NL", { style: "currency", currency: "EUR", currencySign: "accounting" }, -5, "(€\u00a05,00)"],
  ["sv-SE", {}, -1234567.5, "\u22121\u00a0234\u00a0567,5"],
  ["sv-SE", { style: "percent" }, 0.256, "26\u00a0%"],
  ["pl-PL", {}, 1234, "1234"],
  ["pl-PL", {}, 12345, "12\u00a0345"],
  ["hi-IN", {}, 12345678.5, "1,23,45,678.5"],
  ["fi-FI", {}, Number.NaN, "epäluku"],
  ["ko-KR", { style: "currency", currency: "KRW" }, 1500000, "₩1,500,000"],
  ["nb-NO", { style: "currency", currency: "NOK" }, 1234.5, "1\u00a0234,50\u00a0kr"],
];

describe("numbers in the languages Node writes with their own separators", () => {
  test("write the separators, signs, symbols and gaps of each language", async () => {
    const calls = CASES.map(([tag, options, value]) => `new Intl.NumberFormat(${JSON.stringify(tag)}, ${JSON.stringify(options)}).format(${Number.isNaN(value) ? "NaN" : value})`);
    const result = await sandbox.execute(`JSON.stringify([${calls.join(", ")}])`);

    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(CASES.map((row) => row[3])));
  }, 30_000);

  test("split a currency amount into the parts Node reports", async () => {
    const result = await sandbox.execute(`JSON.stringify(new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).formatToParts(-1234.5).map((p) => p.type + ":" + p.value))`);

    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify(["minusSign:-", "currency:R$", "literal:\u00a0", "integer:1", "group:.", "integer:234", "decimal:,", "fraction:50"]),
    );
  }, 30_000);

  test("report the locale as Node does", async () => {
    const result = await sandbox.execute(`JSON.stringify([new Intl.NumberFormat("it-IT").resolvedOptions().locale])`);

    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["it-IT"]));
  }, 30_000);
});

describe("Norwegian", () => {
  test("report nb for nb-NO, as Node does", async () => {
    const result = await sandbox.execute(`JSON.stringify(["nb-NO", "NB-no", "nb"].map((t) => new Intl.NumberFormat(t).resolvedOptions().locale))`);

    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["nb", "nb", "nb"]));
  }, 30_000);

  test("write an accounting amount with the currency first and a negative one in brackets", async () => {
    const accounting = (extra: string) => `new Intl.NumberFormat("nb-NO", { style: "currency", currency: "NOK", currencySign: "accounting"${extra} })`;
    const result = await sandbox.execute(
      `JSON.stringify([${accounting("")}.format(1234.5), ${accounting("")}.format(-1234.5), ${accounting(', signDisplay: "always"')}.format(1234.5), ${accounting(', currencyDisplay: "code"')}.format(0), ${accounting("")}.formatToParts(-5).map((p) => p.type + ":" + p.value)])`,
    );

    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify(["kr\u00a01\u00a0234,50", "(kr\u00a01\u00a0234,50)", "+kr\u00a01\u00a0234,50", "NOK\u00a00,00", ["literal:(", "currency:kr", "literal:\u00a0", "integer:5", "decimal:,", "fraction:00", "literal:)"]]),
    );
  }, 30_000);
});
