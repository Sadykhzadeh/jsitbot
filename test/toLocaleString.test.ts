import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("Number.prototype.toLocaleString", () => {
  test("groups thousands and keeps up to three decimals", async () => {
    expect(await value(`return (1234567.891).toLocaleString()`)).toBe("1,234,567.891");
    expect(await value(`return (1234.56789).toLocaleString("en-US")`)).toBe("1,234.568");
    expect(await value(`return (999).toLocaleString()`)).toBe("999");
    expect(await value(`return (-1234.5).toLocaleString()`)).toBe("-1,234.5");
    expect(await value(`return (1e21).toLocaleString()`)).toBe("1,000,000,000,000,000,000,000");
  });

  test("groups thousands in English when the tag has a Unicode extension", async () => {
    expect(await value(`return (1234.5).toLocaleString("en-u-kn-false")`)).toBe("1,234.5");
    expect(await value(`return (1234.5).toLocaleString("en-US-u-nu-latn")`)).toBe("1,234.5");
    expect(await value(`return new Intl.NumberFormat("en-u-ca-buddhist").format(1234.5)`)).toBe("1,234.5");
  });

  test("refuses a numbering system other than Latin digits, as NumberFormat does", async () => {
    expect(await value(`return (5).toLocaleString("en", { numberingSystem: "arab" })`)).toBe("error: RangeError: Unsupported numberingSystem: arab");
    expect(await value(`return (5).toLocaleString("en-u-nu-arab")`)).toBe("error: RangeError: Unsupported numberingSystem: arab");
    expect(await value(`return (5n).toLocaleString("en-u-nu-hanidec")`)).toBe("error: RangeError: Unsupported numberingSystem: hanidec");
    expect(await value(`return (5).toLocaleString("en", { numberingSystem: "latn" })`)).toBe("5");
  });

  test("rounds on the digits the number is written with, half away from zero", async () => {
    expect(await value(`return (1.005).toLocaleString("en-US", { maximumFractionDigits: 2 })`)).toBe("1.01");
    expect(await value(`return (2.5).toLocaleString("en-US", { maximumFractionDigits: 0 })`)).toBe("3");
    expect(await value(`return (999999.9995).toLocaleString()`)).toBe("1,000,000");
    expect(await value(`return (0.0004).toLocaleString()`)).toBe("0");
    expect(await value(`return (-0.0004).toLocaleString()`)).toBe("-0");
  });

  test("honours the digit options", async () => {
    expect(await value(`return (5).toLocaleString("en-US", { minimumFractionDigits: 2 })`)).toBe("5.00");
    expect(await value(`return (1234.5).toLocaleString("en-US", { minimumFractionDigits: 5 })`)).toBe("1,234.50000");
    expect(await value(`return (7).toLocaleString("en-US", { minimumIntegerDigits: 3 })`)).toBe("007");
    expect(await value(`return (1234567).toLocaleString("en-US", { useGrouping: false })`)).toBe("1234567");
    expect(
      await value(`return (3).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 1 })`),
    ).toBe("error: RangeError: maximumFractionDigits value is out of range.");
  });

  test("drops the fraction zeros of a whole number when trailingZeroDisplay asks for it", async () => {
    expect(await value(`return (1).toLocaleString("en-US", { minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" })`)).toBe("1");
    expect(await value(`return (1.25).toLocaleString("en-US", { minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" })`)).toBe("1.25");
    expect(await value(`return (1.001).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" })`)).toBe("1");
    expect(await value(`return (1e21).toLocaleString("en-US", { minimumSignificantDigits: 3, trailingZeroDisplay: "stripIfInteger" })`)).toBe("1,000,000,000,000,000,000,000");
    expect(await value(`return (-2).toLocaleString("en-US", { style: "currency", currency: "USD", currencySign: "accounting", minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" })`)).toBe("($2)");
    expect(await value(`return (1000).toLocaleString("en-US", { notation: "compact", minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" })`)).toBe("1K");
  });

  test("rounds on the digits that keep the finer or the coarser precision when roundingPriority asks", async () => {
    expect(await value(`return (-88214).toLocaleString("en-US", { minimumFractionDigits: 4, roundingPriority: "morePrecision" })`)).toBe("-88,214");
    expect(await value(`return (-55081).toLocaleString("en-US", { minimumSignificantDigits: 1, maximumSignificantDigits: 3, roundingPriority: "morePrecision" })`)).toBe("-55,081");
    expect(await value(`return (-55081).toLocaleString("en-US", { minimumSignificantDigits: 1, maximumSignificantDigits: 3, roundingPriority: "lessPrecision" })`)).toBe("-55,100");
    expect(await value(`return (8452.2099886090).toLocaleString("en-US", { minimumFractionDigits: 5, maximumSignificantDigits: 15, roundingPriority: "lessPrecision" })`)).toBe("8,452.20999");
    expect(await value(`return (-0.8).toLocaleString("en-US", { minimumFractionDigits: 3, roundingPriority: "morePrecision" })`)).toBe("-0.8");
    expect(await value(`return (1234.5).toLocaleString("en-US", { maximumFractionDigits: 0, maximumSignificantDigits: 2, roundingPriority: "morePrecision" })`)).toBe("1,235");
    expect(await value(`return (1234.5).toLocaleString("en-US", { maximumFractionDigits: 0, maximumSignificantDigits: 2, roundingPriority: "lessPrecision" })`)).toBe("1,200");
  });

  test("writes a compact currency with no fraction digits unless it is asked for them", async () => {
    expect(await value(`return (1000).toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 })`)).toBe("$1K");
    expect(await value(`return (4.7).toLocaleString("en-US", { style: "currency", currency: "CAD", notation: "compact", maximumFractionDigits: 4 })`)).toBe("CA$4.7");
    expect(await value(`return (1000).toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact", minimumFractionDigits: 1 })`)).toBe("$1.0K");
  });

  test("formats percentages and currencies", async () => {
    expect(await value(`return (0.256).toLocaleString("en-US", { style: "percent" })`)).toBe("26%");
    expect(await value(`return (0.07).toLocaleString("en-US", { style: "percent", minimumFractionDigits: 1 })`)).toBe("7.0%");
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "USD" })`)).toBe("$1,234.50");
    expect(await value(`return (-5).toLocaleString("en-US", { style: "currency", currency: "eur" })`)).toBe("-\u20ac5.00");
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "JPY" })`)).toBe("\u00a51,235");
    expect(await value(`return (5).toLocaleString("en-US", { style: "currency", currency: "CHF" })`)).toBe("CHF\u00a05.00");
    expect(await value(`return (5).toLocaleString("en-US", { style: "currency" })`)).toContain("Currency code is required");
  });

  test("shows the minor units of a currency as Node does", async () => {
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "CLP" })`)).toBe("CLP\u00a01,235");
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "KWD" })`)).toBe("KWD\u00a01,234.500");
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "bhd", maximumFractionDigits: 1 })`)).toBe("BHD\u00a01,234.5");
  });

  test("writes the symbol of a currency that has one in English, and its code otherwise", async () => {
    expect(await value(`return (-2500.5).toLocaleString("en-US", { style: "currency", currency: "BRL" })`)).toBe("-R$2,500.50");
    expect(await value(`return (3).toLocaleString("en-US", { style: "currency", currency: "XOF", currencySign: "accounting" })`)).toBe("F\u202fCFA\u00a03");
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "XCG" })`)).toBe("Cg.\u00a01,234.50");
    expect(await value(`return (NaN).toLocaleString("en-US", { style: "currency", currency: "PHP" })`)).toBe("₱NaN");
    expect(await value(`return (1234.5).toLocaleString("en-US", { style: "currency", currency: "CHF" })`)).toBe("CHF\u00a01,234.50");
  });

  test("writes the code of a currency when currencyDisplay asks for it", async () => {
    const coded = (n: string, options: string) =>
      value(`return (${n}).toLocaleString("en-US", { style: "currency", ${options} })`);

    expect(await coded("1234.5", `currency: "USD", currencyDisplay: "code"`)).toBe("USD\u00a01,234.50");
    expect(await coded("-5", `currency: "eur", currencyDisplay: "code"`)).toBe("-EUR\u00a05.00");
    expect(await coded("1234.5", `currency: "JPY", currencyDisplay: "code"`)).toBe("JPY\u00a01,235");
    expect(await coded("5", `currency: "USD", currencyDisplay: "code", signDisplay: "always"`)).toBe("+USD\u00a05.00");
    expect(await coded("1500", `currency: "USD", currencyDisplay: "code", notation: "compact"`)).toBe("USD\u00a01.5K");
    expect(await coded("NaN", `currency: "USD", currencyDisplay: "code"`)).toBe("USDNaN");
    expect(await coded("1234.5", `currency: "USD", currencyDisplay: "symbol"`)).toBe("$1,234.50");
  });

  test("writes the name of a currency, and its narrow symbol, when currencyDisplay asks for them", async () => {
    const shown = (n: string, options: string) =>
      value(`return (${n}).toLocaleString("en-US", { style: "currency", ${options} })`);

    expect(await shown("1234.5", `currency: "USD", currencyDisplay: "name"`)).toBe("1,234.50 US dollars");
    expect(await shown("1", `currency: "USD", currencyDisplay: "name"`)).toBe("1.00 US dollars");
    expect(await shown("0.5", `currency: "USD", currencyDisplay: "name", maximumFractionDigits: 0`)).toBe("1 US dollar");
    expect(await shown("1", `currency: "EUR", currencyDisplay: "name", maximumFractionDigits: 0`)).toBe("1 euro");
    expect(await shown("-2", `currency: "JPY", currencyDisplay: "name"`)).toBe("-2 Japanese yen");
    expect(await shown("NaN", `currency: "USD", currencyDisplay: "name"`)).toBe("NaN US dollars");
    expect(await shown("1500", `currency: "USD", currencyDisplay: "name", notation: "compact"`)).toBe("1.5K US dollars");
    expect(await shown("1.5", `currency: "BTC", currencyDisplay: "name"`)).toBe("1.50 BTC");
    expect(await shown("NaN", `currency: "BTC", currencyDisplay: "name"`)).toBe("NaN BTC");
    expect(await shown("549758", `currency: "XYZ", currencyDisplay: "name", maximumFractionDigits: 2`)).toBe("549,758.00 XYZ");
    expect(await shown("1234.5", `currency: "USD", currencyDisplay: "narrowSymbol"`)).toBe("$1,234.50");
    expect(await shown("3", `currency: "CAD", currencyDisplay: "narrowSymbol"`)).toBe("$3.00");
    expect(await shown("-2", `currency: "CNY", currencyDisplay: "narrowSymbol"`)).toBe("-\u00a52.00");
    expect(await shown("1.5", `currency: "ILS", currencyDisplay: "narrowSymbol"`)).toBe("₪1.50");
    expect(await shown("1.5", `currency: "AOA", currencyDisplay: "narrowSymbol"`)).toBe("Kz\u00a01.50");
    expect(await shown("1.5", `currency: "XOF", currencyDisplay: "narrowSymbol"`)).toBe("F\u202fCFA\u00a02");
    expect(await shown("1.5", `currency: "AED", currencyDisplay: "narrowSymbol"`)).toBe("AED\u00a01.50");
    expect(await value(`return (-3).toLocaleString("en-US", { style: "currency", currency: "USD", currencySign: "accounting", currencyDisplay: "name" })`)).toBe("-3.00 US dollars");
    expect(await value(`return (1234.5).toLocaleString("en-US", { currencyDisplay: "name" })`)).toBe("1,234.5");
  });

  test("puts a negative currency amount in brackets when currencySign is accounting", async () => {
    const accounting = (n: string, options = "") =>
      value(`return (${n}).toLocaleString("en-US", { style: "currency", currency: "USD", currencySign: "accounting"${options} })`);

    expect(await accounting("-1234.5")).toBe("($1,234.50)");
    expect(await accounting("1234.5")).toBe("$1,234.50");
    expect(await accounting("-0")).toBe("($0.00)");
    expect(await accounting("-5", `, signDisplay: "always"`)).toBe("($5.00)");
    expect(await accounting("5", `, signDisplay: "always"`)).toBe("+$5.00");
    expect(await accounting("-5", `, signDisplay: "never"`)).toBe("$5.00");
    expect(await accounting("-5", `, currencyDisplay: "code"`)).toBe("(USD\u00a05.00)");
    expect(await accounting("-1500", `, notation: "compact"`)).toBe("-$1.5K");
    expect(await value(`return (-5).toLocaleString("en-US", { currencySign: "accounting" })`)).toBe("-5");
  });

  test("writes NaN and the infinities", async () => {
    expect(await value(`return [NaN, Infinity, -Infinity].map((n) => n.toLocaleString()).join(" ")`)).toBe("NaN \u221e -\u221e");
    expect(await value(`return NaN.toLocaleString("en-US", { style: "percent" })`)).toBe("NaN%");
  });

  test("is used for the numbers of an array", async () => {
    expect(await value(`return [1234.5, 1e6].toLocaleString()`)).toBe("1,234.5,1,000,000");
  });

  test("gives the locales and the options to every number of a typed array", async () => {
    expect(await value(`return new Uint8Array([200, 255]).toLocaleString("en-US", { style: "percent" })`)).toBe("20,000%,25,500%");
    expect(await value(`return new Int16Array([1234]).toLocaleString("en-US", { notation: "compact" })`)).toBe("1.2K");
  });

  test("gives the locales and the options to every number of an array", async () => {
    expect(await value(`return [1234.5, -2, 0.125].toLocaleString("en-US", { style: "currency", currency: "USD" })`)).toBe(
      "$1,234.50,-$2.00,$0.13",
    );
    expect(await value(`return [1234.5678, [2.5]].toLocaleString("en-US", { maximumFractionDigits: 0 })`)).toBe("1,235,3");
    expect(await value(`return [1234.5678, 2.5].toLocaleString("en-US", { notation: "compact" })`)).toBe("1.2K,2.5");
  });

  test("writes a unit after the number, in its short, narrow and long forms", async () => {
    expect(
      await value(`
        const unit = (n, options) => n.toLocaleString("en-US", { style: "unit", ...options });
        return [
          unit(1, { unit: "kilometer" }),
          unit(2, { unit: "kilometer" }),
          unit(1.5, { unit: "kilometer", unitDisplay: "long" }),
          unit(-1234.5, { unit: "liter", unitDisplay: "long" }),
          unit(20, { unit: "celsius" }),
          unit(3, { unit: "kilometer-per-hour", unitDisplay: "narrow" }),
          unit(12000, { unit: "liter", notation: "compact" }),
          unit(0, { unit: "day" }),
          unit(0.5, { unit: "percent" }),
          unit(2, { unit: "week" }),
        ].join(" | ");
      `),
    ).toBe("1 km | 2 km | 1.5 kilometers | -1,234.5 liters | 20°C | 3km/h | 12K L | 0 days | 0.5% | 2 wks");
  });

  test("takes the singular for a number of one that shows no fraction digits, however it is padded or written", async () => {
    expect(
      await value(`
        const unit = (n, options) => n.toLocaleString("en-US", { style: "unit", unit: "kilometer", unitDisplay: "long", ...options });
        return [
          unit(1, { minimumIntegerDigits: 3 }),
          unit(-1, { minimumIntegerDigits: 3 }),
          unit(1, { notation: "scientific" }),
          unit(2, { notation: "scientific" }),
          unit(1, { minimumFractionDigits: 1 }),
          unit(0.9999, { maximumFractionDigits: 0 }),
        ].join(" | ");
      `),
    ).toBe("001 kilometer | -001 kilometer | 1E0 kilometer | 2E0 kilometers | 1.0 kilometers | 1 kilometer");
  });

  test("refuses a unit that is not a unit, whatever the style", async () => {
    expect(await value(`return (3).toLocaleString("en-US", { style: "unit", unit: "bogus" })`)).toBe(
      "error: RangeError: Invalid unit argument for Number.prototype.toLocaleString() 'bogus'",
    );
    expect(await value(`return (3).toLocaleString("en-US", { unit: "furlong" })`)).toBe(
      "error: RangeError: Invalid unit argument for Number.prototype.toLocaleString() 'furlong'",
    );
  });

  test("writes German numbers with German separators, as Node does", async () => {
    expect(await value(`return (1234.5).toLocaleString("de-DE")`)).toBe("1.234,5");
  });

  test("rounds by the rounding mode the options name, as Node does", async () => {
    const rounded = (n: string, options: string) => value(`return (${n}).toLocaleString("en-US", { ${options} })`);

    expect(await rounded("-0.4", `roundingMode: "ceil", maximumFractionDigits: 0`)).toBe("-0");
    expect(await rounded("2.1", `roundingMode: "ceil", maximumFractionDigits: 0`)).toBe("3");
    expect(await rounded("-2.11", `roundingMode: "floor", maximumFractionDigits: 1`)).toBe("-2.2");
    expect(await rounded("2.5", `roundingMode: "halfEven", maximumFractionDigits: 0`)).toBe("2");
    expect(await rounded("3.5", `roundingMode: "halfEven", maximumFractionDigits: 0`)).toBe("4");
    expect(await rounded("2.5", `roundingMode: "halfTrunc", maximumFractionDigits: 0`)).toBe("2");
    expect(await rounded("-2.5", `roundingMode: "halfCeil", maximumFractionDigits: 0`)).toBe("-2");
    expect(await rounded("-2.5", `roundingMode: "halfFloor", maximumFractionDigits: 0`)).toBe("-3");
    expect(await rounded("1.21", `roundingMode: "expand", maximumSignificantDigits: 2`)).toBe("1.3");
    expect(await rounded("19.9", `roundingMode: "trunc", maximumSignificantDigits: 2`)).toBe("19");
    expect(await rounded("1.005", `roundingMode: "halfEven", maximumFractionDigits: 2`)).toBe("1");
    expect(await rounded("1.015", `roundingMode: "halfEven", maximumFractionDigits: 2`)).toBe("1.02");
    expect(await rounded("1234", `roundingMode: "ceil", notation: "compact"`)).toBe("1.3K");
    expect(await rounded("1999", `roundingMode: "floor", notation: "compact"`)).toBe("1.9K");
    expect(await rounded("123456", `roundingMode: "trunc", notation: "scientific", maximumFractionDigits: 1`)).toBe("1.2E5");
    expect(await rounded("1.001", `roundingMode: "ceil", style: "currency", currency: "USD"`)).toBe("$1.01");
    expect(await rounded("1.5", `roundingMode: "ceil", style: "currency", currency: "JPY"`)).toBe("¥2");
  });

  test("rounds to a multiple of roundingIncrement, as Node does", async () => {
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5, maximumFractionDigits: 0 })`)).toBe("1,235");
    expect(await value(`return (-12.5).toLocaleString("en-US", { roundingIncrement: 5, maximumFractionDigits: 0 })`)).toBe("-15");
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5, maximumFractionDigits: 0, roundingMode: "floor" })`)).toBe("1,230");
    expect(await value(`return (-12.5).toLocaleString("en-US", { roundingIncrement: 5, maximumFractionDigits: 0, roundingMode: "ceil" })`)).toBe("-10");
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 25, maximumFractionDigits: 2, minimumFractionDigits: 2 })`)).toBe("1,234.50");
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5, style: "currency", currency: "USD" })`)).toBe("$1,234.55");
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5, maximumFractionDigits: 0, style: "percent" })`)).toBe("123,455%");
  });

  test("refuses a roundingIncrement it cannot round by, with the message Node gives", async () => {
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 3, maximumFractionDigits: 0 })`)).toBe(
      "error: RangeError: roundingIncrement value is out of range.",
    );
    expect(await value(`return (NaN).toLocaleString("en-US", { roundingIncrement: 3 })`)).toBe(
      "error: RangeError: roundingIncrement value is out of range.",
    );
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5 })`)).toBe(
      "error: RangeError: maximumFractionDigits value is out of range.",
    );
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5, maximumSignificantDigits: 3, maximumFractionDigits: 0 })`)).toBe(
      "error: TypeError: RoundingType is not fractionDigits",
    );
    expect(await value(`return (1234.5678).toLocaleString("en-US", { roundingIncrement: 5, maximumFractionDigits: 0, notation: "compact" })`)).toBe(
      "error: RangeError: roundingIncrement is not supported with compact notation",
    );
  });

  test("groups a number from five digits under useGrouping min2, and refuses a value it does not know", async () => {
    expect(await value(`return (1234).toLocaleString("en-US", { useGrouping: "min2" })`)).toBe("1234");
    expect(await value(`return (12345).toLocaleString("en-US", { useGrouping: "min2" })`)).toBe("12,345");
    expect(await value(`return (1234567.5).toLocaleString("en-US", { useGrouping: "min2" })`)).toBe("1,234,567.5");
    expect(await value(`return (1234).toLocaleString("en-US", { useGrouping: 0 })`)).toBe("1234");
    expect(await value(`return (1234).toLocaleString("en-US", { useGrouping: "bogus" })`)).toBe(
      "error: RangeError: Value bogus out of range for Number.prototype.toLocaleString options property useGrouping",
    );
  });

  test("writes scientific and engineering notation", async () => {
    const exponent = (n: string, notation: string, options = "") =>
      value(`return (${n}).toLocaleString("en-US", { notation: "${notation}"${options} })`);

    expect(await exponent("12345", "scientific")).toBe("1.235E4");
    expect(await exponent("-12345", "scientific")).toBe("-1.235E4");
    expect(await exponent("0.00012", "scientific")).toBe("1.2E-4");
    expect(await exponent("0", "scientific")).toBe("0E0");
    expect(await exponent("1", "scientific", ", minimumFractionDigits: 2")).toBe("1.00E0");
    expect(await exponent("999999", "scientific")).toBe("1E6");
    expect(await exponent("9.9996", "scientific")).toBe("1E1");
    expect(await exponent("12345", "scientific", ", maximumFractionDigits: 0")).toBe("1E4");
    expect(await exponent("12345", "scientific", ", minimumSignificantDigits: 6")).toBe("1.23450E4");
    expect(await exponent("12345", "engineering")).toBe("12.345E3");
    expect(await exponent("0.00012", "engineering")).toBe("120E-6");
    expect(await exponent("999999", "engineering")).toBe("999.999E3");
    expect(await exponent("999.9996", "engineering")).toBe("1E3");
    expect(await exponent("9.9996", "engineering")).toBe("10E0");
    expect(await exponent("123456789012", "engineering", ", maximumSignificantDigits: 2")).toBe("120E9");
    expect(await exponent("1e21", "scientific")).toBe("1E21");
    expect(await exponent("5e-324", "scientific")).toBe("5E-324");
    expect(await exponent("12345", "scientific", ", signDisplay: 'always'")).toBe("+1.235E4");
    expect(await exponent("0.5", "scientific", ", style: 'percent'")).toBe("5E1%");
    expect(await exponent("1234.5678", "engineering", ", style: 'percent'")).toBe("123E3%");
    expect(await exponent("1234", "scientific", ", style: 'currency', currency: 'USD'")).toBe("$1.234E3");
    expect(await exponent("5", "scientific", ", style: 'currency', currency: 'USD'")).toBe("$5E0");
    expect(await exponent("NaN", "scientific")).toBe("NaN");
    expect(await exponent("-Infinity", "engineering")).toBe("-\u221e");
    expect(await value(`return (12345n).toLocaleString("en-US", { notation: "scientific" })`)).toBe("1.235E4");
  });

  test("writes a compact number as a smaller one and a letter", async () => {
    const compact = (n: string, options = "") => value(`return (${n}).toLocaleString("en-US", { notation: "compact"${options} })`);

    expect(await compact("999")).toBe("999");
    expect(await compact("1000")).toBe("1K");
    expect(await compact("1234")).toBe("1.2K");
    expect(await compact("12345")).toBe("12K");
    expect(await compact("999499")).toBe("999K");
    expect(await compact("999500")).toBe("1M");
    expect(await compact("1234567")).toBe("1.2M");
    expect(await compact("-1500000000")).toBe("-1.5B");
    expect(await compact("2.5e12")).toBe("2.5T");
    expect(await compact("2.5e15")).toBe("2500T");
    expect(await compact("1e19")).toBe("10,000,000T");
    expect(await compact("0.1234")).toBe("0.12");
    expect(await compact("999.7")).toBe("1K");
    expect(await compact("1234", ', style: "currency", currency: "USD"')).toBe("$1.2K");
    expect(await compact("1234567", ', compactDisplay: "long"')).toBe("1.2 million");
    expect(await compact("1234567", ', style: "currency", currency: "USD", compactDisplay: "long"')).toBe("$1.2M");
    expect(await compact("1234", ", maximumFractionDigits: 2")).toBe("1.23K");
    expect(await compact("1000", ", minimumFractionDigits: 1")).toBe("1.0K");
    expect(await compact("123456", ", maximumSignificantDigits: 2")).toBe("120K");
    expect(await compact("1234567890123456789012", ", useGrouping: true")).toBe("1,234,567,890T");
    expect(await value(`return (1234567n).toLocaleString("en-US", { notation: "compact" })`)).toBe("1.2M");
  });

  test("rounds to a number of significant digits", async () => {
    const significant = (n: string, options: string) => value(`return (${n}).toLocaleString("en-US", { ${options} })`);

    expect(await significant("123456", "maximumSignificantDigits: 3")).toBe("123,000");
    expect(await significant("1.2345", "maximumSignificantDigits: 3")).toBe("1.23");
    expect(await significant("0.0012345", "maximumSignificantDigits: 2")).toBe("0.0012");
    expect(await significant("9.99", "maximumSignificantDigits: 2")).toBe("10");
    expect(await significant("0.999", "maximumSignificantDigits: 2")).toBe("1");
    expect(await significant("5", "minimumSignificantDigits: 3")).toBe("5.00");
    expect(await significant("0", "minimumSignificantDigits: 3")).toBe("0.00");
    expect(await significant("1234.5", "minimumSignificantDigits: 2, maximumSignificantDigits: 4")).toBe("1,235");
    expect(await significant("0.5", "style: 'percent', maximumSignificantDigits: 1")).toBe("50%");
    expect(await significant("1234.5", "minimumSignificantDigits: 5, maximumFractionDigits: 1")).toBe("1,234.5");
    expect(await significant("5", "minimumSignificantDigits: 4, maximumSignificantDigits: 2")).toBe(
      "error: RangeError: maximumSignificantDigits value is out of range.",
    );
    expect(await significant("5", "maximumSignificantDigits: 0")).toBe("error: RangeError: maximumSignificantDigits value is out of range.");
  });

  test("writes the sign the way signDisplay asks", async () => {
    const row = (mode: string) =>
      value(
        `return [5, -5, 0, -0, 0.0004, -0.0004, NaN, Infinity, -Infinity, 1234.5]` +
          `.map((n) => n.toLocaleString("en-US", { signDisplay: "${mode}" })).join(" ")`,
      );

    expect(await row("auto")).toBe("5 -5 0 -0 0 -0 NaN \u221e -\u221e 1,234.5");
    expect(await row("always")).toBe("+5 -5 +0 -0 +0 -0 +NaN +\u221e -\u221e +1,234.5");
    expect(await row("exceptZero")).toBe("+5 -5 0 0 0 0 NaN +\u221e -\u221e +1,234.5");
    expect(await row("negative")).toBe("5 -5 0 0 0 0 NaN \u221e -\u221e 1,234.5");
    expect(await row("never")).toBe("5 5 0 0 0 0 NaN \u221e \u221e 1,234.5");
  });

  test("puts the sign before a currency symbol, and judges zero by what is written", async () => {
    const sign = (n: string, options: string) => value(`return (${n}).toLocaleString("en-US", { ${options} })`);

    expect(await sign("5", "signDisplay: 'always', style: 'percent'")).toBe("+500%");
    expect(await sign("5", "signDisplay: 'always', style: 'currency', currency: 'USD'")).toBe("+$5.00");
    expect(await sign("1234567", "signDisplay: 'always', notation: 'compact'")).toBe("+1.2M");
    expect(await sign("0.001", "signDisplay: 'exceptZero', maximumFractionDigits: 0")).toBe("0");
    expect(await sign("-0.4", "signDisplay: 'negative', maximumFractionDigits: 0")).toBe("0");
    expect(await sign("-0.4", "signDisplay: 'auto', maximumFractionDigits: 0")).toBe("-0");
    expect(await value(`return (5n).toLocaleString("en-US", { signDisplay: "always" })`)).toBe("+5");
    expect(await sign("1", "signDisplay: 'bogus'")).toBe(
      "error: RangeError: Value bogus out of range for Number.prototype.toLocaleString options property signDisplay",
    );
  });

  test("throws for a value that is not a number", async () => {
    expect(await value(`return Number.prototype.toLocaleString.call("x")`)).toContain("TypeError");
  });

  test("keeps the name and length of the built-in", async () => {
    expect(await value(`return [Number.prototype.toLocaleString.name, Number.prototype.toLocaleString.length].join()`)).toBe(
      "toLocaleString,0",
    );
  });
});

describe("BigInt.prototype.toLocaleString", () => {
  test("groups the digits, however many there are", async () => {
    expect(await value(`return (12345678901234567890n).toLocaleString()`)).toBe("12,345,678,901,234,567,890");
    expect(await value(`return (-1000n).toLocaleString("en-US")`)).toBe("-1,000");
    expect(await value(`return (5n).toLocaleString("en-US", { minimumFractionDigits: 2 })`)).toBe("5.00");
  });
});

describe("toLocaleString options, checked against Node 26.13", () => {
  test("refuses a value Node refuses, and names the method it was given to", async () => {
    const cases: Array<[string, string]> = [
      [`(1).toLocaleString("en", { style: "bogus" })`, "RangeError: Value bogus out of range for Number.prototype.toLocaleString options property style"],
      [`(1).toLocaleString("en", { currency: "us" })`, "RangeError: Invalid currency code : us"],
      [`(1).toLocaleString("en", { notation: "bogus" })`, "RangeError: Value bogus out of range for Number.prototype.toLocaleString options property notation"],
      [`(1).toLocaleString("en", { trailingZeroDisplay: "bogus" })`, "RangeError: Value bogus out of range for Number.prototype.toLocaleString options property trailingZeroDisplay"],
      [`(1).toLocaleString("en", { roundingPriority: "bogus" })`, "RangeError: Value bogus out of range for Number.prototype.toLocaleString options property roundingPriority"],
      [`(1).toLocaleString("en", { style: "unit" })`, "TypeError: Invalid unit argument for Number.prototype.toLocaleString() ''"],
      [`(1).toLocaleString("en", { style: "unit", unit: "furlong" })`, "RangeError: Invalid unit argument for Number.prototype.toLocaleString() 'furlong'"],
      [`(1).toLocaleString("en", { unit: "per-second" })`, "RangeError: Invalid unit argument for Number.prototype.toLocaleString() 'per-second'"],
      [`(1n).toLocaleString("en", { currency: "us" })`, "RangeError: Invalid currency code : us"],
      [`(1n).toLocaleString("en", { style: "currency", currency: "USD", currencyDisplay: "bogus" })`, "RangeError: Value bogus out of range for BigInt.prototype.toLocaleString options property currencyDisplay"],
    ];

    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});
