import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("Intl.NumberFormat", () => {
  test("formats with the options of toLocaleString", async () => {
    expect(
      await value(`return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(1234.5)`),
    ).toBe("$1,234.50");
    expect(await value(`return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(2.5)`)).toBe("3");
  });

  test("has a format that works detached, as map needs", async () => {
    expect(await value(`return [1, 22222, 333.333].map(new Intl.NumberFormat().format).join(" ")`)).toBe("1 22,222 333.333");
  });

  test("formats a numeric string and a big integer", async () => {
    expect(await value(`return Intl.NumberFormat("en-US").format("1234567.5")`)).toBe("1,234,567.5");
    expect(await value(`return new Intl.NumberFormat().format(12345678901234567890n)`)).toBe("12,345,678,901,234,567,890");
  });

  test("checks its arguments when it is made", async () => {
    expect(await value(`new Intl.NumberFormat("en", { style: "currency" })`)).toContain("Currency code is required");
  });

  test("can be called without new, and is an instance of itself", async () => {
    expect(await value(`return Intl.NumberFormat() instanceof Intl.NumberFormat`)).toBe("true");
    expect(await value(`return Intl.NumberFormat.name`)).toBe("NumberFormat");
  });

  test("reads each option once, when it is made, as a getter is not called again by each format", async () => {
    expect(
      await value(`
        let reads = 0;
        const format = new Intl.NumberFormat("en", { get maximumFractionDigits() { reads++; return 2; } });
        return [format.format(1.234), format.format(1.234), reads].join("|");
      `),
    ).toBe("1.23|1.23|1");
    expect(
      await value(`
        let reads = 0;
        return (5).toLocaleString("en", { get style() { return reads++ ? "unit" : "decimal"; }, unit: "acre" });
      `),
    ).toBe("5");
  });
});

describe("Intl.Collator", () => {
  test("reads each option once, when it is made", async () => {
    expect(
      await value(`
        let reads = 0;
        const collator = new Intl.Collator("en", { get numeric() { reads++; return true; } });
        return [collator.compare("a10", "a9"), collator.compare("a10", "a9"), reads].join("|");
      `),
    ).toBe("1|1|1");
  });

  test("compares as localeCompare does, and sorts when its compare is handed to sort", async () => {
    expect(await value(`return ["b", "a", "C"].sort(new Intl.Collator().compare).join("")`)).toBe("abC");
    expect(
      await value(`return ["a10", "a2"].sort(new Intl.Collator(undefined, { numeric: true }).compare).join()`),
    ).toBe("a2,a10");
    expect(await value(`return new Intl.Collator("en", { sensitivity: "base" }).compare("a", "A")`)).toBe("0");
  });

  test("reports the language of the sorting it follows for Azerbaijani, Turkish and the Scandinavian languages, as Node does", async () => {
    expect(await value(`return ["tr-TR", "az-AZ", "sv-SE", "no", "fi", "tr-tr", ["tr", "en"]].map((t) => new Intl.Collator(t).resolvedOptions().locale).join()`)).toBe(
      "tr,az,sv,no,fi,tr,tr",
    );
  });
});

describe("Intl", () => {
  test("is there, and has only the classes it has", async () => {
    expect(await value(`return [typeof Intl, Object.prototype.toString.call(Intl)].join()`)).toBe("object,[object Intl]");
    expect(await value(`return Object.getOwnPropertyNames(Intl).join()`)).toBe(
      "NumberFormat,Collator,DateTimeFormat,PluralRules,ListFormat,RelativeTimeFormat,Segmenter,DurationFormat,DisplayNames,Locale,supportedValuesOf,getCanonicalLocales",
    );
  });

  test("can be replaced by the program, and is not carried into the next run", async () => {
    expect(await value(`Intl = 5; return Intl`)).toBe("5");
    expect(await value(`return typeof Intl`)).toBe("object");
  });
});

describe("resolvedOptions", () => {
  const hostZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  test("of a date format names the time zone of the sandbox", async () => {
    expect(await value(`return Intl.DateTimeFormat().resolvedOptions().timeZone`)).toBe(hostZone);
    expect(await value(`return new Intl.DateTimeFormat("en-US", { timeZone: "UTC" }).resolvedOptions().timeZone`)).toBe("UTC");
  });

  test("of a date format names a zone the way Intl spells it", async () => {
    expect(await value(`return new Intl.DateTimeFormat("en-US", { timeZone: "europe/berlin" }).resolvedOptions().timeZone`)).toBe("Europe/Berlin");
    expect(await value(`return new Intl.DateTimeFormat("en-US", { timeZone: "etc/gmt+5" }).resolvedOptions().timeZone`)).toBe("Etc/GMT+5");
    expect(await value(`return new Intl.DateTimeFormat("en-US", { timeZone: "+05:00" }).resolvedOptions().timeZone`)).toBe("+05:00");
  });

  test("of a date format has the locale, the calendar and what was asked for", async () => {
    expect(
      await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", hour: "numeric" }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"UTC","hourCycle":"h12","hour12":true,"weekday":"long","hour":"numeric"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC" }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"UTC","year":"numeric","month":"numeric","day":"numeric"}`,
    );
  });

  test("of a date format lets hour12 decide the hour cycle, and pads a 24-hour hour", async () => {
    expect(
      await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", hour12: true, hourCycle: "h23" }).resolvedOptions())`),
    ).toBe(`{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"UTC","hourCycle":"h12","hour12":true,"hour":"numeric"}`);
    expect(
      await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", hour12: false, hourCycle: "h12" }).resolvedOptions())`),
    ).toBe(`{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"UTC","hourCycle":"h23","hour12":false,"hour":"2-digit"}`);
    expect(
      await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", hourCycle: "h23" }).resolvedOptions())`),
    ).toBe(`{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"UTC","hourCycle":"h23","hour12":false,"hour":"2-digit"}`);
  });

  test("of a number format reports the significant digits that its rounding priority uses", async () => {
    expect(await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { notation: "compact" }).resolvedOptions())`)).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"decimal","minimumIntegerDigits":1,"minimumFractionDigits":0,"maximumFractionDigits":0,"minimumSignificantDigits":1,"maximumSignificantDigits":2,"useGrouping":"min2","notation":"compact","compactDisplay":"short","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"morePrecision","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { notation: "compact", trailingZeroDisplay: "stripIfInteger" }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"decimal","minimumIntegerDigits":1,"minimumFractionDigits":0,"maximumFractionDigits":0,"minimumSignificantDigits":1,"maximumSignificantDigits":2,"useGrouping":"min2","notation":"compact","compactDisplay":"short","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"stripIfInteger"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { roundingPriority: "morePrecision", maximumFractionDigits: 2 }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"decimal","minimumIntegerDigits":1,"minimumFractionDigits":0,"maximumFractionDigits":2,"minimumSignificantDigits":1,"maximumSignificantDigits":21,"useGrouping":"auto","notation":"standard","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"morePrecision","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", roundingPriority: "morePrecision", minimumSignificantDigits: 4 }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"currency","currency":"USD","currencyDisplay":"symbol","currencySign":"standard","minimumIntegerDigits":1,"minimumFractionDigits":2,"maximumFractionDigits":2,"minimumSignificantDigits":4,"maximumSignificantDigits":21,"useGrouping":"auto","notation":"standard","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"morePrecision","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"decimal","minimumIntegerDigits":1,"minimumSignificantDigits":1,"maximumSignificantDigits":3,"useGrouping":"auto","notation":"standard","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, minimumSignificantDigits: 3 }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"decimal","minimumIntegerDigits":1,"minimumSignificantDigits":3,"maximumSignificantDigits":21,"useGrouping":"auto","notation":"standard","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}`,
    );
  });

  test("of a number format fills in the defaults of its style", async () => {
    expect(await value(`return JSON.stringify(new Intl.NumberFormat("en-US").resolvedOptions())`)).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"decimal","minimumIntegerDigits":1,"minimumFractionDigits":0,"maximumFractionDigits":3,"useGrouping":"auto","notation":"standard","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`return JSON.stringify(new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).resolvedOptions())`),
    ).toBe(
      `{"locale":"en-US","numberingSystem":"latn","style":"currency","currency":"USD","currencyDisplay":"symbol","currencySign":"standard","minimumIntegerDigits":1,"minimumFractionDigits":2,"maximumFractionDigits":2,"useGrouping":"auto","notation":"standard","signDisplay":"auto","roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`const o = new Intl.NumberFormat("en-US", { style: "percent" }).resolvedOptions(); return [o.minimumFractionDigits, o.maximumFractionDigits].join()`),
    ).toBe("0,0");
    expect(
      await value(`return ["JPY", "KWD", "usd"].map((currency) => { const o = new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions(); return [o.minimumFractionDigits, o.maximumFractionDigits].join("-") }).join(" ")`),
    ).toBe("0-0 3-3 2-2");
    expect(
      await value(`const o = new Intl.NumberFormat("en-US", { style: "currency", currency: "KWD", maximumFractionDigits: 1 }).resolvedOptions(); return [o.minimumFractionDigits, o.maximumFractionDigits].join()`),
    ).toBe("1,1");
    expect(
      await value(`const o = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2 }).resolvedOptions(); return [o.minimumFractionDigits, o.maximumFractionDigits].join()`),
    ).toBe("2,3");
    expect(await value(`return new Intl.NumberFormat("en-US", { roundingIncrement: 25, maximumFractionDigits: 2, minimumFractionDigits: 2 }).resolvedOptions().roundingIncrement`)).toBe("25");
    expect(
      await value(`return [{ roundingMode: "floor", roundingPriority: "lessPrecision", maximumFractionDigits: 1 }, { trailingZeroDisplay: "stripIfInteger", roundingPriority: "morePrecision", maximumFractionDigits: 1 }, { notation: "compact" }].map((options) => { const o = new Intl.NumberFormat("en-US", options).resolvedOptions(); return [o.roundingIncrement, o.roundingMode, o.roundingPriority, o.trailingZeroDisplay].join() }).join(" ")`),
    ).toBe("1,floor,lessPrecision,auto 1,halfExpand,auto,stripIfInteger 1,halfExpand,morePrecision,auto");
    expect(await value(`return new Intl.NumberFormat("en-US", { useGrouping: false }).resolvedOptions().useGrouping`)).toBe("false");
    expect(await value(`return new Intl.NumberFormat("en-US", { useGrouping: "min2" }).resolvedOptions().useGrouping`)).toBe("min2");
    expect(await value(`return new Intl.NumberFormat("en-US", { notation: "compact" }).resolvedOptions().useGrouping`)).toBe("min2");
    expect(await value(`return new Intl.NumberFormat("en-US", { notation: "compact", useGrouping: "true" }).resolvedOptions().useGrouping`)).toBe("min2");
    expect(await value(`return new Intl.NumberFormat("en-US", { useGrouping: "true" }).resolvedOptions().useGrouping`)).toBe("auto");
  });

  test("of a collator has the comparison options", async () => {
    expect(await value(`return JSON.stringify(new Intl.Collator("en-US", { numeric: true, sensitivity: "base" }).resolvedOptions())`)).toBe(
      `{"locale":"en-US","usage":"sort","sensitivity":"base","ignorePunctuation":false,"collation":"default","numeric":true,"caseFirst":"false"}`,
    );
    expect(await value(`return new Intl.Collator().resolvedOptions().sensitivity`)).toBe("variant");
  });
});

describe("language tags, checked as Node 26.13 checks them", () => {
  test("a tag that is not well formed is refused by every method that takes one", async () => {
    const tags = ["xx-invalid-!!", "en_US", "en--US", "root", "e", "en-u", "en-x", "en-u-ca-gregory-u-nu-latn", "x-foo", ""];
    const probes = [
      "new Intl.NumberFormat(t)",
      "new Intl.DateTimeFormat(t)",
      "new Intl.Collator(t)",
      "new Intl.Segmenter(t)",
      "new Intl.PluralRules(t)",
      "new Intl.ListFormat(t)",
      "new Intl.RelativeTimeFormat(t)",
      "(1).toLocaleString(t)",
      "new Date(0).toLocaleString(t)",
      `"a".localeCompare("b", t)`,
    ];
    const code = `
      const out = [];
      for (const t of ${JSON.stringify(tags)}) {
        ${probes.map((probe) => `try { ${probe}; out.push("ok"); } catch (e) { out.push(e.name + " " + e.message); }`).join("\n        ")}
      }
      return out.join("\\n");
    `;

    const result = await new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 }).execute(code);
    expect(result.ok && result.result.split("\n")).toEqual(
      tags.flatMap((tag) => probes.map(() => `RangeError Invalid language tag: ${tag}`)),
    );
  });

  test("a tag that is well formed is accepted, whatever its case and extensions", async () => {
    expect(
      await value(`
        const tags = ["EN-gb", "zh-Hant-TW", "sr-Latn-RS", "pt-BR", "en-US-posix", "en-a-bbb-x-a-ccc", "ja-u-co-phonebk-co-phonebk", "ja-1901"];
        const out = [];
        for (const t of tags) {
          new Intl.NumberFormat(t); new Intl.DateTimeFormat(t); new Intl.Collator(t); new Intl.Segmenter(t);
          (1).toLocaleString(t); "a".localeCompare("b", t);
          out.push(t);
        }
        return out.join(",");
      `),
    ).toBe("EN-gb,zh-Hant-TW,sr-Latn-RS,pt-BR,en-US-posix,en-a-bbb-x-a-ccc,ja-u-co-phonebk-co-phonebk,ja-1901");
  });
});

describe("Intl.NumberFormat options, checked against Node 26.13", () => {
  test("refuses a value Node refuses, and names the constructor", async () => {
    const cases: Array<[string, string]> = [
      [`{ style: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property style"],
      [`{ currencyDisplay: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property currencyDisplay"],
      [`{ notation: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property notation"],
      [`{ notation: "compact", compactDisplay: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property compactDisplay"],
      [`{ unitDisplay: "bogus", style: "unit", unit: "meter" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property unitDisplay"],
      [`{ signDisplay: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property signDisplay"],
      [`{ roundingMode: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property roundingMode"],
      [`{ useGrouping: "bogus" }`, "RangeError: Value bogus out of range for Intl.NumberFormat options property useGrouping"],
      [`{ style: "currency", currency: "us" }`, "RangeError: Invalid currency code : us"],
      [`{ style: "currency", currency: "USDX" }`, "RangeError: Invalid currency code : USDX"],
      [`{ style: "currency", currency: 123 }`, "RangeError: Invalid currency code : 123"],
      [`{ style: "unit" }`, "TypeError: Invalid unit argument for Intl.NumberFormat() ''"],
      [`{ style: "unit", unit: "furlong" }`, "RangeError: Invalid unit argument for Intl.NumberFormat() 'furlong'"],
    ];

    for (const [options, expected] of cases) {
      expect(await value(`try { new Intl.NumberFormat("en", ${options}); return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });

  test("still takes the values Node takes, and a currency code in either case", async () => {
    expect(await value(`return [new Intl.NumberFormat("en", { style: "currency", currency: "usd" }).format(1), new Intl.NumberFormat("en", { style: "currency", currency: "XYZ" }).format(1)].join(" ")`)).toBe(
      "$1.00 XYZ\u00a01.00",
    );
  });
});

describe("Intl.Collator options, checked against Node 26.13", () => {
  test("refuses a value Node refuses, in the constructor and in localeCompare", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.Collator("en", { sensitivity: "bogus" })`, "RangeError: Value bogus out of range for Intl.Collator options property sensitivity"],
      [`new Intl.Collator("en", { usage: "bogus" })`, "RangeError: Value bogus out of range for Intl.Collator options property usage"],
      [`new Intl.Collator("en", { caseFirst: "bogus" })`, "RangeError: Value bogus out of range for Intl.Collator options property caseFirst"],
      [`new Intl.Collator("en", null)`, "TypeError: Intl.Collator called on null or undefined"],
      [`new Intl.Collator("en", { collation: "phonebook" })`, "RangeError: Invalid collation : phonebook"],
      [`new Intl.Collator("en", { collation: "a-b" })`, "RangeError: Invalid collation : a-b"],
      [`new Intl.Collator("en", { collation: "ab" })`, "RangeError: Invalid collation : ab"],
      [`"a".localeCompare("b", "en", { collation: "phonebook" })`, "RangeError: Invalid collation : phonebook"],
      [`"a".localeCompare("b", "en", { sensitivity: "bogus" })`, "RangeError: Value bogus out of range for String.prototype.localeCompare options property sensitivity"],
      [`"a".localeCompare("b", "en", null)`, "TypeError: String.prototype.localeCompare called on null or undefined"],
    ];

    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });

  test("reports caseFirst false as the string Node reports it as", async () => {
    expect(await value(`return JSON.stringify(new Intl.Collator("en", { caseFirst: false }).resolvedOptions().caseFirst)`)).toBe('"false"');
  });
});

describe("Intl.DateTimeFormat and toLocale* options, checked against Node 26.13", () => {
  test("reads each option once, when it is made, so a format does not call the getters again", async () => {
    expect(
      await value(`
        let reads = 0;
        const format = new Intl.DateTimeFormat("en", { timeZone: "UTC", get hour() { reads++; return "numeric"; } });
        return [format.format(0), format.format(0), reads].join("|");
      `),
    ).toBe("12 AM|12 AM|1");
  });

  test("refuses an era, day period or matcher value Node refuses, and names the method", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.DateTimeFormat("en", { era: "bogus" })`, "RangeError: Value bogus out of range for Intl.DateTimeFormat options property era"],
      [`new Intl.DateTimeFormat("en", { dayPeriod: "bogus" })`, "RangeError: Value bogus out of range for Intl.DateTimeFormat options property dayPeriod"],
      [`new Intl.DateTimeFormat("en", { formatMatcher: "bogus" })`, "RangeError: Value bogus out of range for Intl.DateTimeFormat options property formatMatcher"],
      [`new Intl.DateTimeFormat("en", { localeMatcher: "bogus" })`, "RangeError: Value bogus out of range for Intl.DateTimeFormat options property localeMatcher"],
      [`new Date(0).toLocaleString("en", { era: "bogus" })`, "RangeError: Value bogus out of range for Date.prototype.toLocaleString options property era"],
      [`new Date(0).toLocaleDateString("en", { dayPeriod: "bogus" })`, "RangeError: Value bogus out of range for Date.prototype.toLocaleDateString options property dayPeriod"],
      [`new Date(0).toLocaleTimeString("en", { formatMatcher: "bogus" })`, "RangeError: Value bogus out of range for Date.prototype.toLocaleTimeString options property formatMatcher"],
      [`new Date(0).toLocaleTimeString("en", { localeMatcher: "bogus" })`, "RangeError: Value bogus out of range for Date.prototype.toLocaleTimeString options property localeMatcher"],
    ];

    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });

  test("takes the values Node takes for them, and leaves the matchers out of resolvedOptions", async () => {
    expect(
      await value(`return new Intl.DateTimeFormat("en-US", { formatMatcher: "basic", localeMatcher: "lookup", year: "numeric" }).format(new Date(0))`),
    ).toBe("1970");
    expect(
      await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", era: "narrow", dayPeriod: "long", formatMatcher: "best fit", localeMatcher: "best fit", year: "numeric" }).resolvedOptions())`),
    ).toBe('{"locale":"en-US","calendar":"gregory","numberingSystem":"latn","timeZone":"UTC","era":"narrow","year":"numeric","dayPeriod":"long"}');
  });
});

describe("Intl.supportedValuesOf, checked against Node 26.13", () => {
  test("lists each key with the count, first and last value Node gives", async () => {
    const cases: Array<[string, string]> = [
      ["calendar", "18,buddhist,roc"],
      ["collation", "12,compat,zhuyin"],
      ["currency", "162,AED,ZWL"],
      ["numberingSystem", "78,adlm,wcho"],
      ["timeZone", "418,Africa/Abidjan,Pacific/Wallis"],
      ["unit", "45,acre,year"],
    ];

    for (const [key, expected] of cases) {
      expect(
        await value(`const v = Intl.supportedValuesOf("${key}"); return [v.length, v[0], v[v.length - 1]].join()`),
      ).toBe(expected);
    }
  });

  test("lists the units without the compound ones the number format also takes, and the zones by Node's names", async () => {
    expect(await value(`return [Intl.supportedValuesOf("unit").includes("kilometer"), Intl.supportedValuesOf("unit").includes("kilometer-per-hour")].join()`)).toBe("true,false");
    expect(await value(`return [Intl.supportedValuesOf("timeZone").includes("Asia/Calcutta"), Intl.supportedValuesOf("timeZone").includes("Asia/Kolkata")].join()`)).toBe("true,false");
  });

  test("returns a new array each time", async () => {
    expect(await value(`Intl.supportedValuesOf("unit").length = 0; return Intl.supportedValuesOf("unit").length`)).toBe("45");
  });

  test("refuses a key Node refuses", async () => {
    expect(await value(`try { Intl.supportedValuesOf("bogus"); return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "RangeError: Invalid key : bogus",
    );
    expect(await value(`try { Intl.supportedValuesOf(); return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "RangeError: Invalid key : undefined",
    );
    expect(await value(`return [Intl.supportedValuesOf.name, Intl.supportedValuesOf.length].join()`)).toBe("supportedValuesOf,1");
  });
});

describe("Intl.DisplayNames, checked against Node 26.13", () => {
  test("names regions, currencies and base languages in English", async () => {
    expect(
      await value(`const r = new Intl.DisplayNames("en", { type: "region" }); return [r.of("US"), r.of("GB"), r.of("419"), r.of("ZZ"), r.of("XX"), r.of("001")].join("|")`),
    ).toBe("United States|United Kingdom|Latin America|Unknown Region|XX|world");
    expect(
      await value(`const c = new Intl.DisplayNames("en", { type: "currency" }); return [c.of("USD"), c.of("EUR"), c.of("JPY"), c.of("usd"), c.of("XXX"), c.of("xyz")].join("|")`),
    ).toBe("US Dollar|Euro|Japanese Yen|US Dollar|Unknown Currency|xyz");
    expect(
      await value(`const l = new Intl.DisplayNames("en", { type: "language" }); return [l.of("en"), l.of("fr"), l.of("zh"), l.of("EN")].join("|")`),
    ).toBe("English|French|Chinese|English");
  });

  test("names the undetermined and the no-linguistic-content languages, as Node does", async () => {
    expect(await value(`const l = new Intl.DisplayNames("en", { type: "language" }); return [l.of("und"), l.of("UND"), l.of("zxx")].join("|")`)).toBe(
      "root|root|No linguistic content",
    );
    expect(await value(`return String(new Intl.DisplayNames("en", { type: "language", fallback: "none" }).of("und"))`)).toBe("undefined");
    expect(await value(`return new Intl.DisplayNames("en", { type: "language", fallback: "none" }).of("zxx")`)).toBe("No linguistic content");
  });

  test("names a language with one known variant subtag, as Node does", async () => {
    const tags = `["en-GB-oxendict", "de-1996", "sl-rozaj", "ca-valencia", "de-CH-1901", "sr-Latn-oxendict"]`;
    expect(await value(`const d = new Intl.DisplayNames("en", { type: "language" }); return ${tags}.map((t) => d.of(t)).join("|")`)).toBe(
      "British English (Oxford English Dictionary spelling)|German (German orthography of 1996)|Slovenian (Resian)|Catalan (Valencian)|Swiss High German (Traditional German orthography)|Serbian (Latin, Oxford English Dictionary spelling)",
    );
  });

  test("names a region or script with a variant the way Node does in the standard display", async () => {
    const tags = `["ja-JP-hepburn", "sr-Latn-ekavsk", "de-CH-1901"]`;
    expect(await value(`const d = new Intl.DisplayNames("en", { type: "language", languageDisplay: "standard" }); return ${tags}.map((t) => d.of(t)).join("|")`)).toBe(
      "Japanese (Japan, Hepburn romanization)|Serbian (Latin, Serbian with Ekavian pronunciation)|German (Switzerland, Traditional German orthography)",
    );
  });

  test("names a language with a region or script in both displays, as Node does", async () => {
    const tags = `["en-US", "en-IN", "pt-BR", "zh-Hant", "sr-Latn", "az-Cyrl", "es-419", "de-CH"]`;
    expect(await value(`const d = new Intl.DisplayNames("en", { type: "language" }); return ${tags}.map((t) => d.of(t)).join("|")`)).toBe(
      "American English|English (India)|Brazilian Portuguese|Traditional Chinese|Serbian (Latin)|Azerbaijani (Cyrillic)|Latin American Spanish|Swiss High German",
    );
    expect(
      await value(
        `const d = new Intl.DisplayNames("en", { type: "language", languageDisplay: "standard" }); return ${tags}.map((t) => d.of(t)).join("|")`,
      ),
    ).toBe(
      "English (United States)|English (India)|Portuguese (Brazil)|Chinese (Traditional)|Serbian (Latin)|Azerbaijani (Cyrillic)|Spanish (Latin America)|German (Switzerland)",
    );
    expect(await value(`return String(new Intl.DisplayNames("en", { type: "language", fallback: "none" }).of("az-Cyrl"))`)).toBe(
      "Azerbaijani (Cyrillic)",
    );
  });

  test("writes an unknown language code in lower case, and keeps the case of other unknown codes", async () => {
    expect(await value(`const l = new Intl.DisplayNames("en", { type: "language" }); return [l.of("MIS"), l.of("ZZZ"), l.of("Abcdefgh"), l.of("Fr")].join("|")`)).toBe(
      "mis|zzz|abcdefgh|French",
    );
    expect(await value(`const r = new Intl.DisplayNames("en", { type: "region" }); return [r.of("XX"), r.of("Zz")].join("|")`)).toBe("XX|Zz");
    expect(await value(`const s = new Intl.DisplayNames("en", { type: "script" }); return [s.of("zzzz"), s.of("LATN")].join("|")`)).toBe("zzzz|LATN");
    expect(await value(`const c = new Intl.DisplayNames("en", { type: "currency" }); return [c.of("XyZ"), c.of("xyz")].join("|")`)).toBe("XyZ|xyz");
  });

  test("refuses a language tag with an extension or private-use subtag, as Node does", async () => {
    const tags = [`zxx-x-private`, `en-x-private`, `en-u-ca`, `en-US-u-ca-buddhist`, `en-t-en`, `x`, `root`];
    for (const tag of tags) {
      expect(await value(`try { new Intl.DisplayNames("en", { type: "language" }).of(${JSON.stringify(tag)}); return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(
        "RangeError: invalid_argument",
      );
    }
  });

  test("names any language with a script and a region as Node does, from the script and region names", async () => {
    expect(
      await value(
        `const d = new Intl.DisplayNames("en", { type: "language" }); return ["zh-Hans-TW", "en-Latn-US", "hi-Deva-IN", "und-Latn", "und-Latn-TW", "mis-TW", "en-tw", "en-latn-us", "en-Qaaa-US", "en-Latn-XX", "en-Latn-XK", "pt-TW", "en-ZZ", "en-Arab-TW"].map((t) => d.of(t)).join("|")`,
      ),
    ).toBe(
      "Chinese (Simplified, Taiwan)|English (Latin, United States)|Hindi (Devanagari, India)|root (Latin)|root (Latin, Taiwan)|mis (Taiwan)|English (Taiwan)|English (Latin, United States)|English (Qaaa, United States)|English (Latin, XX)|English (Latin, Kosovo)|Portuguese (Taiwan)|English (Unknown Region)|English (Arabic, Taiwan)",
    );
    expect(
      await value(
        `const d = new Intl.DisplayNames("en", { type: "language", languageDisplay: "standard" }); return ["zh-Hans-TW", "en-Latn-US", "pt-TW", "und-Latn"].map((t) => d.of(t)).join("|")`,
      ),
    ).toBe("Chinese (Simplified, Taiwan)|English (Latin, United States)|Portuguese (Taiwan)|root (Latin)");
    expect(
      await value(
        `const d = new Intl.DisplayNames("en", { type: "language", fallback: "none" }); return [d.of("en-QQ"), d.of("mis-TW"), d.of("en-Latn-XX"), d.of("zh-Hans-TW")].map(String).join("|")`,
      ),
    ).toBe("undefined|undefined|undefined|Chinese (Simplified, Taiwan)");
  });

  test("gives the short region names for the ten regions that have one", async () => {
    expect(
      await value(`const s = new Intl.DisplayNames("en", { type: "region", style: "short" }); return [s.of("US"), s.of("GB"), s.of("HK"), s.of("CA")].join("|")`),
    ).toBe("US|UK|Hong Kong|Canada");
    expect(
      await value(`const n = new Intl.DisplayNames("en", { type: "region", style: "narrow" }); return [n.of("GB"), n.of("US")].join("|")`),
    ).toBe("UK|US");
  });

  test("answers an unknown code with the code, or with nothing for fallback none", async () => {
    expect(await value(`return new Intl.DisplayNames("en", { type: "region" }).of("XX")`)).toBe("XX");
    expect(await value(`return String(new Intl.DisplayNames("en", { type: "region", fallback: "none" }).of("XX"))`)).toBe("undefined");
    expect(await value(`return String(new Intl.DisplayNames("en", { type: "currency", fallback: "none" }).of("xyz"))`)).toBe("undefined");
  });

  test("reports its options as Node does", async () => {
    expect(await value(`return JSON.stringify(new Intl.DisplayNames("en", { type: "region" }).resolvedOptions())`)).toBe(
      '{"locale":"en","style":"long","type":"region","fallback":"code"}',
    );
    expect(await value(`return JSON.stringify(new Intl.DisplayNames("en", { type: "language" }).resolvedOptions())`)).toBe(
      '{"locale":"en","style":"long","type":"language","fallback":"code","languageDisplay":"dialect"}',
    );
    expect(await value(`return new Intl.DisplayNames(undefined, { type: "region" }).resolvedOptions().locale`)).toBe("en-US");
    expect(await value(`return Object.prototype.toString.call(new Intl.DisplayNames("en", { type: "region" }))`)).toBe("[object Intl.DisplayNames]");
  });

  test("refuses another language rather than answer it in English", async () => {
    expect(await value(`try { new Intl.DisplayNames("de", { type: "region" }); return "ok" } catch (e) { return e.name }`)).toBe("RangeError");
  });

  test("refuses what Node refuses, with its messages", async () => {
    const cases: Array<[string, string]> = [
      [`Intl.DisplayNames("en", { type: "region" })`, "TypeError: Constructor Intl.DisplayNames requires 'new'"],
      [`new Intl.DisplayNames("en")`, "TypeError: invalid_argument"],
      [`new Intl.DisplayNames("en", null)`, "TypeError: invalid_argument"],
      [`new Intl.DisplayNames("en", { type: "bogus" })`, "RangeError: Value bogus out of range for Intl.DisplayNames options property type"],
      [`new Intl.DisplayNames("en", { type: "region", style: "bogus" })`, "RangeError: Value bogus out of range for Intl.DisplayNames options property style"],
      [`new Intl.DisplayNames("en", { type: "region", fallback: "bogus" })`, "RangeError: Value bogus out of range for Intl.DisplayNames options property fallback"],
      [`new Intl.DisplayNames("en", { type: "region", languageDisplay: "bogus" })`, "RangeError: Value bogus out of range for Intl.DisplayNames options property languageDisplay"],
      [`new Intl.DisplayNames("en", { type: "region" }).of("USA")`, "RangeError: invalid_argument"],
      [`new Intl.DisplayNames("en", { type: "region" }).of()`, "RangeError: invalid_argument"],
      [`new Intl.DisplayNames("en", { type: "currency" }).of("US")`, "RangeError: invalid_argument"],
      [`new Intl.DisplayNames("en", { type: "language" }).of("en_US")`, "RangeError: invalid_argument"],
    ];

    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl.Locale, checked against Node 26.13", () => {
  test("parses a tag into its language, script and region, in Node's case", async () => {
    expect(await value(`const l = new Intl.Locale("EN-us"); return [l.language, l.script, l.region, l.baseName, l.toString()].join("|")`)).toBe(
      "en||US|en-US|en-US",
    );
    expect(await value(`const l = new Intl.Locale("zh-hant-tw"); return [l.language, l.script, l.region, l.baseName, String(l)].join("|")`)).toBe(
      "zh|Hant|TW|zh-Hant-TW|zh-Hant-TW",
    );
    expect(await value(`return String(new Intl.Locale("en-latn-us"))`)).toBe("en-Latn-US");
    expect(await value(`return [new Intl.Locale("en").region, new Intl.Locale("en").script, String(new Intl.Locale("en").region)].join("|")`)).toBe(
      "||undefined",
    );
  });

  test("keeps the extensions in toString and leaves them out of baseName", async () => {
    expect(await value(`const l = new Intl.Locale("EN-US-U-CA-BUDDHIST"); return [l.toString(), l.baseName, l.language, l.region].join("|")`)).toBe(
      "en-US-u-ca-buddhist|en-US|en|US",
    );
    expect(await value(`return [new Intl.Locale("en-x-private").toString(), new Intl.Locale("en-x-private").baseName].join("|")`)).toBe("en-x-private|en");
    expect(await value(`return new Intl.Locale("en-u-ca-buddhist").region`)).toBe("undefined");
  });

  test("sorts the variants as Node does", async () => {
    expect(await value(`return new Intl.Locale("sl-rozaj-biske").toString()`)).toBe("sl-biske-rozaj");
    expect(await value(`return new Intl.Locale("de-1996").toString()`)).toBe("de-1996");
    expect(await value(`return [new Intl.Locale("und").language, new Intl.Locale("und-Latn").toString()].join("|")`)).toBe("und|und-Latn");
  });

  test("sorts the keywords of the Unicode extension as Node does", async () => {
    expect(await value(`return new Intl.Locale("en-u-nu-latn-ca-buddhist").toString()`)).toBe("en-u-ca-buddhist-nu-latn");
    expect(await value(`return new Intl.Locale("en-US-u-ca-gregory-nu-latn-ca-buddhist").toString()`)).toBe("en-US-u-ca-gregory-nu-latn");
    expect(await value(`return new Intl.Locale("en-u-kn-false-kf-upper").toString()`)).toBe("en-u-kf-upper-kn-false");
    expect(await value(`return new Intl.Locale("en-u-kb-true-kn-true-ca-gregory").toString()`)).toBe("en-u-ca-gregory-kb-kn");
    expect(await value(`return new Intl.Locale("en-u-ca-true").toString()`)).toBe("en-u-ca");
    expect(await value(`return new Intl.Locale("en-u-co-pinyin-co-phonebk-x-a-b-c").toString()`)).toBe("en-u-co-pinyin-x-a-b-c");
  });

  test("takes the language, script and region options over the tag", async () => {
    expect(await value(`return new Intl.Locale("en", { region: "gb" }).toString()`)).toBe("en-GB");
    expect(await value(`return new Intl.Locale("en-US", { region: "GB" }).toString()`)).toBe("en-GB");
    expect(await value(`return new Intl.Locale("en", { script: "latn" }).toString()`)).toBe("en-Latn");
    expect(await value(`return new Intl.Locale("en", { language: "fr" }).toString()`)).toBe("fr");
  });

  test("refuses what Node refuses, with its messages", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.Locale("en_US")`, "RangeError: Incorrect locale information provided"],
      [`new Intl.Locale("en--US")`, "RangeError: Incorrect locale information provided"],
      [`new Intl.Locale("e")`, "RangeError: Incorrect locale information provided"],
      [`new Intl.Locale("123")`, "RangeError: Incorrect locale information provided"],
      [`new Intl.Locale("")`, "RangeError: First argument to Intl.Locale constructor can't be empty or missing"],
      [`new Intl.Locale()`, "TypeError: First argument to Intl.Locale constructor can't be empty or missing"],
      [`Intl.Locale("en")`, "TypeError: Constructor Intl.Locale requires 'new'"],
      [`new Intl.Locale("en", { region: "U" })`, "RangeError: Incorrect locale information provided"],
      [`new Intl.Locale("en", { script: "lat" })`, "RangeError: Incorrect locale information provided"],
      [`new Intl.Locale("en", null)`, "TypeError: Intl.Locale called on null or undefined"],
    ];

    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl.getCanonicalLocales, checked against Node 26.13", () => {
  test("writes each tag in the form Intl.Locale gives, once", async () => {
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales("EN-us"))`)).toBe(`["en-US"]`);
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales(["en-us", "EN-US", "fr"]))`)).toBe(`["en-US","fr"]`);
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales("zh-hant-tw"))`)).toBe(`["zh-Hant-TW"]`);
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales("sl-rozaj-biske"))`)).toBe(`["sl-biske-rozaj"]`);
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales("en-u-nu-latn-ca-buddhist"))`)).toBe(
      `["en-u-ca-buddhist-nu-latn"]`,
    );
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales([new Intl.Locale("de-at")]))`)).toBe(`["de-AT"]`);
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales(["en", , "fr"]))`)).toBe(`["en","fr"]`);
  });

  test("gives an empty list for nothing, and for a value that is not a list", async () => {
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales())`)).toBe("[]");
    expect(await value(`return JSON.stringify(Intl.getCanonicalLocales([]))`)).toBe("[]");
    expect(await value(`return JSON.stringify([5, true, {}].map((v) => Intl.getCanonicalLocales(v)))`)).toBe("[[],[],[]]");
  });

  test("refuses what Node refuses, with its messages", async () => {
    const cases: Array<[string, string]> = [
      [`Intl.getCanonicalLocales("en_US")`, "RangeError: Invalid language tag: en_US"],
      [`Intl.getCanonicalLocales("")`, "RangeError: Invalid language tag: "],
      [`Intl.getCanonicalLocales(["en", "root"])`, "RangeError: Invalid language tag: root"],
      [`Intl.getCanonicalLocales("zh-cmn-hans-cn")`, "RangeError: Invalid language tag: zh-cmn-hans-cn"],
      [`Intl.getCanonicalLocales(["en", 1])`, "TypeError: Language ID should be string or object."],
      [`Intl.getCanonicalLocales([null])`, "TypeError: Language ID should be string or object."],
      [`Intl.getCanonicalLocales(null)`, "TypeError: Cannot convert undefined or null to object"],
    ];

    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl objects, checked against Node 26.13", () => {
  test("have the tag Node gives them", async () => {
    expect(await value(`return Object.prototype.toString.call(new Intl.NumberFormat("en"))`)).toBe("[object Intl.NumberFormat]");
    expect(await value(`return Object.prototype.toString.call(new Intl.DateTimeFormat("en"))`)).toBe("[object Intl.DateTimeFormat]");
    expect(await value(`return String(new Intl.Collator())`)).toBe("[object Intl.Collator]");
  });
});

describe("Intl.DateTimeFormat.formatToParts, checked against Node 26.13", () => {
  test("gives the parts a date is written with, as Node does", async () => {
    expect(await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", {}).formatToParts(new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45))))`)).toBe(
      "[{\"type\":\"month\",\"value\":\"1\"},{\"type\":\"literal\",\"value\":\"/\"},{\"type\":\"day\",\"value\":\"5\"},{\"type\":\"literal\",\"value\":\"/\"},{\"type\":\"year\",\"value\":\"2024\"}]",
    );
    expect(await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", {"dateStyle":"full","timeStyle":"long","timeZone":"America/New_York"}).formatToParts(new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45))))`)).toBe(
      "[{\"type\":\"weekday\",\"value\":\"Friday\"},{\"type\":\"literal\",\"value\":\", \"},{\"type\":\"month\",\"value\":\"January\"},{\"type\":\"literal\",\"value\":\" \"},{\"type\":\"day\",\"value\":\"5\"},{\"type\":\"literal\",\"value\":\", \"},{\"type\":\"year\",\"value\":\"2024\"},{\"type\":\"literal\",\"value\":\" at \"},{\"type\":\"hour\",\"value\":\"8\"},{\"type\":\"literal\",\"value\":\":\"},{\"type\":\"minute\",\"value\":\"07\"},{\"type\":\"literal\",\"value\":\":\"},{\"type\":\"second\",\"value\":\"09\"},{\"type\":\"literal\",\"value\":\" \"},{\"type\":\"dayPeriod\",\"value\":\"AM\"},{\"type\":\"literal\",\"value\":\" \"},{\"type\":\"timeZoneName\",\"value\":\"EST\"}]",
    );
    expect(await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", {"hour":"numeric","minute":"2-digit","second":"2-digit","fractionalSecondDigits":3,"hour12":false,"timeZone":"America/New_York"}).formatToParts(new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45))))`)).toBe(
      "[{\"type\":\"hour\",\"value\":\"08\"},{\"type\":\"literal\",\"value\":\":\"},{\"type\":\"minute\",\"value\":\"07\"},{\"type\":\"literal\",\"value\":\":\"},{\"type\":\"second\",\"value\":\"09\"},{\"type\":\"literal\",\"value\":\".\"},{\"type\":\"fractionalSecond\",\"value\":\"045\"}]",
    );
    expect(await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", {"timeZoneName":"long","timeZone":"America/New_York"}).formatToParts(new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45))))`)).toBe(
      "[{\"type\":\"month\",\"value\":\"1\"},{\"type\":\"literal\",\"value\":\"/\"},{\"type\":\"day\",\"value\":\"5\"},{\"type\":\"literal\",\"value\":\"/\"},{\"type\":\"year\",\"value\":\"2024\"},{\"type\":\"literal\",\"value\":\", \"},{\"type\":\"timeZoneName\",\"value\":\"Eastern Standard Time\"}]",
    );
    expect(await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", {"dateStyle":"medium","timeStyle":"short","timeZone":"UTC"}).formatToParts(new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45))))`)).toBe(
      "[{\"type\":\"month\",\"value\":\"Jan\"},{\"type\":\"literal\",\"value\":\" \"},{\"type\":\"day\",\"value\":\"5\"},{\"type\":\"literal\",\"value\":\", \"},{\"type\":\"year\",\"value\":\"2024\"},{\"type\":\"literal\",\"value\":\", \"},{\"type\":\"hour\",\"value\":\"1\"},{\"type\":\"literal\",\"value\":\":\"},{\"type\":\"minute\",\"value\":\"07\"},{\"type\":\"literal\",\"value\":\" \"},{\"type\":\"dayPeriod\",\"value\":\"PM\"}]",
    );
  });

  test("joins its parts into what format writes, also where the engine writes the date", async () => {
    expect(
      await value(`const d = new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45)); return [
        { year: "2-digit", month: "narrow", weekday: "short", timeZone: "UTC" },
        { era: "short", timeZone: "UTC" },
        { dayPeriod: "short", hour: "numeric", timeZone: "UTC" },
        { timeStyle: "medium", timeZone: "Asia/Kolkata" },
        { month: "long", day: "numeric", timeZone: "America/New_York", timeZoneName: "short" },
      ].map((o) => { const f = new Intl.DateTimeFormat("en-US", o); return f.formatToParts(d).map((p) => p.value).join("") === f.format(d) }).join()`),
    ).toBe("true,true,true,true,true");
  });
});

describe("resolvedOptions locale, checked against Node 26.13", () => {
  test("NumberFormat names an English tag as Node does", async () => {
    expect(
      await value(
        `return ["en", "en-US", "EN-gb", "en-MX", "en-IN"].map((t) => new Intl.NumberFormat(t).resolvedOptions().locale).join()`,
      ),
    ).toBe("en,en-US,en-GB,en,en-IN");
  });
  test("DateTimeFormat names an English tag as Node does", async () => {
    expect(
      await value(`return ["en", "en-US", "EN-gb", "en-MX", "en-IN"].map((t) => new Intl.DateTimeFormat(t, { timeZone: "UTC" }).resolvedOptions().locale).join()`),
    ).toBe("en,en-US,en-GB,en,en-IN");
  });
});

describe("Collator locale, checked against Node 26.13", () => {
  test("names an English tag as Node does, keeping only en-US as a region", async () => {
    expect(await value(`return ["en", "en-US", "EN-gb", "en-MX", "en-IN"].map((t) => new Intl.Collator(t).resolvedOptions().locale).join()`)).toBe(
      "en,en-US,en,en,en",
    );
  });
});

describe("RelativeTimeFormat locale, checked against Node 26.13", () => {
  test("names an English tag as Node does", async () => {
    expect(
      await value(`return ["en", "en-US", "EN-gb", "en-MX", "en-IN"].map((t) => new Intl.RelativeTimeFormat(t).resolvedOptions().locale).join()`),
    ).toBe("en,en-US,en-GB,en,en-IN");
  });
});

describe("Segmenter locale, checked against Node 26.13", () => {
  test("names an English tag as Node does", async () => {
    expect(await value(`return ["en", "en-US", "EN-gb", "en-MX", "en-IN"].map((t) => new Intl.Segmenter(t).resolvedOptions().locale).join()`)).toBe(
      "en,en-US,en-GB,en,en-IN",
    );
  });
});

describe("DisplayNames locale, checked against Node 26.13", () => {
  test("names an English tag as Node does", async () => {
    expect(
      await value(`return ["en", "en-US", "EN-gb", "en-MX", "en-IN"].map((t) => new Intl.DisplayNames(t, { type: "region" }).resolvedOptions().locale).join()`),
    ).toBe("en,en-US,en-GB,en,en-IN");
  });
});

describe("ListFormat locale, checked against Node 26.13", () => {
  test("names English as Node does, with the region in capitals", async () => {
    expect(await value(`return ["en", "en-US", "EN-us"].map((t) => new Intl.ListFormat(t).resolvedOptions().locale).join()`)).toBe("en,en-US,en-US");
  });
});

describe("DisplayNames script, checked against Node 26.13", () => {
  test("names the scripts in English and gives back a code it does not know", async () => {
    expect(
      await value(`
        const names = new Intl.DisplayNames("en", { type: "script" });
        const none = new Intl.DisplayNames("en", { type: "script", fallback: "none" });
        return [names.of("Latn"), names.of("Hans"), names.of("Zzzz"), names.of("Zxxx"), names.of("Qaaa"), names.of("latn"), names.of(""), none.of("Qaaa"), none.of("Cyrl")].join("|");
      `),
    ).toBe("Latin|Simplified|Unknown Script|Unwritten|Qaaa|latn|||Cyrillic");
  });

  test("refuses a code that is not four letters, as Node does", async () => {
    expect(await value(`new Intl.DisplayNames("en", { type: "script" }).of("Latn-US")`)).toBe("error: RangeError: invalid_argument");
    expect(await value(`new Intl.DisplayNames("en", { type: "script" }).of("Lat")`)).toBe("error: RangeError: invalid_argument");
    expect(await value(`new Intl.DisplayNames("en", { type: "script" }).of()`)).toBe("error: RangeError: invalid_argument");
  });

  test("reports its options without a language display", async () => {
    expect(await value(`return JSON.stringify(new Intl.DisplayNames("en", { type: "script" }).resolvedOptions())`)).toBe(
      `{"locale":"en","style":"long","type":"script","fallback":"code"}`,
    );
  });
});

describe("Philippine English locale, checked against Node 26.13", () => {
  test("NumberFormat and DateTimeFormat keep en-PH", async () => {
    expect(await value(`return [new Intl.NumberFormat("en-PH").resolvedOptions().locale, new Intl.DateTimeFormat("en-PH", { timeZone: "UTC" }).resolvedOptions().locale].join()`)).toBe("en-PH,en-PH");
  });
});

describe("NumberFormat in the seven languages with their own separators, checked against Node 26.13", () => {
  test("writes decimal and percent numbers with the separators of each language", async () => {
    expect(
      await value(`
        const cases = [
          ["ru", undefined, 1234567.891], ["uk", undefined, 12345.6], ["az", undefined, 1234567.891],
          ["tr", undefined, 1000], ["de", { style: "percent" }, 0.5], ["fr", undefined, 1000], ["es", undefined, 1000],
          ["es", undefined, 12345.5], ["ru", { style: "percent" }, -0.5], ["tr", { style: "percent" }, -0.5],
          ["uk", { style: "percent" }, 0.5], ["ru", undefined, NaN], ["az", { style: "percent" }, NaN], ["fr", undefined, Infinity],
          ["de", { minimumFractionDigits: 2 }, 1], ["es", { useGrouping: "always" }, 1000], ["tr", { minimumIntegerDigits: 3 }, 1],
        ];
        return cases.map(([tag, options, v]) => new Intl.NumberFormat(tag, options).format(v)).join("|");
      `),
    ).toBe(
      "1\u00a0234\u00a0567,891|12\u00a0345,6|1.234.567,891|1.000|50\u00a0%|1\u202f000|1000|12.345,5|-50\u00a0%|-%50|50%|не\u00a0число|NaN%|∞|1,00|1.000|001",
    );
  });

  test("reports the locale and the resolved options as Node does", async () => {
    expect(
      await value(`
        const f = new Intl.NumberFormat("ru-RU", { style: "percent" });
        return [new Intl.NumberFormat("es").resolvedOptions().locale, new Intl.NumberFormat("DE-de").resolvedOptions().locale, f.resolvedOptions().useGrouping, f.resolvedOptions().maximumFractionDigits].join();
      `),
    ).toBe("es,de-DE,auto,0");
  });

  test("gives the parts of a number in the language", async () => {
    expect(
      await value(`
        return [new Intl.NumberFormat("ru").formatToParts(-1234.5).map((p) => p.type + "=" + p.value).join(" "),
                new Intl.NumberFormat("tr", { style: "percent" }).formatToParts(-0.5).map((p) => p.type).join(" "),
                new Intl.NumberFormat("ru", { style: "percent" }).formatToParts(0.5).map((p) => p.type).join(" ")].join(" / ");
      `),
    ).toBe(
      "minusSign=- integer=1 group=\u00a0 integer=234 decimal=, fraction=5 / minusSign percentSign integer / integer literal percentSign",
    );
  });

  test("refuses another region of these languages, and the styles and notations it does not write", async () => {
    expect(await value(`new Intl.NumberFormat("de-CH")`)).toMatch(/^error: RangeError/);
    expect(await value(`new Intl.NumberFormat("ru", { style: "currency", currency: "USD", currencyDisplay: "name" })`)).toMatch(/^error: RangeError/);
    expect(await value(`(1234).toLocaleString("fr", { notation: "compact" })`)).toMatch(/^error: RangeError/);
  });
});

describe("Intl.Locale keyword options, checked against Node", () => {
  test("writes the options as Unicode keywords, which win over the tag's own", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.Locale("en-US", { calendar: "buddhist" }).toString()`, "en-US-u-ca-buddhist"],
      [`new Intl.Locale("en-US", { hourCycle: "h23" }).toString()`, "en-US-u-hc-h23"],
      [`new Intl.Locale("en-US", { numeric: true }).toString()`, "en-US-u-kn"],
      [`new Intl.Locale("en-US", { numeric: false }).toString()`, "en-US-u-kn-false"],
      [`new Intl.Locale("en-US", { numberingSystem: "arab" }).toString()`, "en-US-u-nu-arab"],
      [`new Intl.Locale("en-US", { caseFirst: "upper" }).toString()`, "en-US-u-kf-upper"],
      [`new Intl.Locale("en-US", { collation: "phonebk" }).toString()`, "en-US-u-co-phonebk"],
      [`new Intl.Locale("en-US", { region: "GB", calendar: "islamic" }).toString()`, "en-GB-u-ca-islamic"],
      [`new Intl.Locale("en-US-u-ca-buddhist", { calendar: "japanese" }).toString()`, "en-US-u-ca-japanese"],
      [`new Intl.Locale("en-US", { numeric: true, hourCycle: "h12", calendar: "buddhist" }).toString()`, "en-US-u-ca-buddhist-hc-h12-kn"],
      [`new Intl.Locale("en-US", { calendar: "bogus" }).toString()`, "en-US-u-ca-bogus"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`return ${call}`)).toBe(expected);
    }
  });

  test("lowercases the keyword values, as the Unicode extension does", async () => {
    expect(await value(`return new Intl.Locale("en", { calendar: "Buddhist" }).toString()`)).toBe("en-u-ca-buddhist");
    expect(await value(`return new Intl.Locale("en", { numberingSystem: "Arab" }).toString()`)).toBe("en-u-nu-arab");
    expect(await value(`return new Intl.Locale("en", { collation: "PhoneBk" }).toString()`)).toBe("en-u-co-phonebk");
    expect(await value(`return new Intl.Locale("en", { numberingSystem: "Arab" }).numberingSystem`)).toBe("arab");
  });

  test("reads the keyword back from the option or the tag", async () => {
    expect(await value(`return new Intl.Locale("en-US", { calendar: "buddhist" }).calendar`)).toBe("buddhist");
    expect(await value(`return new Intl.Locale("en-US-u-ca-buddhist").calendar`)).toBe("buddhist");
    expect(await value(`return new Intl.Locale("en-US", { hourCycle: "h23" }).hourCycle`)).toBe("h23");
    expect(await value(`return String(new Intl.Locale("en-US").hourCycle)`)).toBe("undefined");
    expect(await value(`return new Intl.Locale("en-US", { numeric: true }).numeric`)).toBe("true");
    expect(await value(`return new Intl.Locale("en-US-u-kn-false").numeric`)).toBe("false");
    expect(await value(`return new Intl.Locale("en-US-u-kn").numeric`)).toBe("true");
    expect(await value(`return new Intl.Locale("en-US").numeric`)).toBe("false");
    expect(await value(`return new Intl.Locale("en-US", { numberingSystem: "arab" }).numberingSystem`)).toBe("arab");
    expect(await value(`return new Intl.Locale("en-US", { caseFirst: "upper" }).caseFirst`)).toBe("upper");
    expect(await value(`return new Intl.Locale("en-US", { collation: "phonebk" }).collation`)).toBe("phonebk");
  });

  test("refuses a value Node refuses", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.Locale("en-US", { hourCycle: "bogus" })`, "RangeError: Value bogus out of range for locale options property hourCycle"],
      [`new Intl.Locale("en-US", { calendar: "b-c" })`, "RangeError: Incorrect locale information provided"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl.NumberFormat formatRange, checked against Node", () => {
  test("joins the two ends with an en dash, with spaces where a sign, a symbol or a suffix stands in them", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.NumberFormat("en").formatRange(1, 5)`, "1–5"],
      [`new Intl.NumberFormat("en").formatRange(5, 1)`, "5–1"],
      [`new Intl.NumberFormat("en").formatRange(1000, 2000)`, "1,000–2,000"],
      [`new Intl.NumberFormat("en").formatRange(1.5, 2.5)`, "1.5–2.5"],
      [`new Intl.NumberFormat("en").formatRange(-5, 5)`, "-5 – 5"],
      [`new Intl.NumberFormat("en").formatRange(1, 1)`, "~1"],
      [`new Intl.NumberFormat("en", { style: "percent" }).formatRange(0.2, 0.5)`, "20% – 50%"],
      [`new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).formatRange(3, 5)`, "$3.00 – $5.00"],
      [`new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).formatRange(3, 3)`, "~$3.00"],
      [`new Intl.NumberFormat("en", { notation: "compact" }).formatRange(1000, 5000)`, "1K – 5K"],
      [`new Intl.NumberFormat("en", { notation: "compact" }).formatRange(1000, 1000)`, "~1K"],
      [`new Intl.NumberFormat("en", { notation: "scientific" }).formatRange(1000, 5000)`, "1E3 – 5E3"],
      [`new Intl.NumberFormat("en", { minimumFractionDigits: 2 }).formatRange(1, 2.5)`, "1.00–2.50"],
      [`new Intl.NumberFormat("en", { maximumSignificantDigits: 2 }).formatRange(1234, 5678)`, "1,200–5,700"],
      [`new Intl.NumberFormat("en").formatRange("1", 5n)`, "1–5"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`return ${call}`)).toBe(expected);
    }
  });

  test("gives the parts with the side each one belongs to", async () => {
    expect(
      await value(`return new Intl.NumberFormat("en").formatRangeToParts(1, 5).map((p) => p.type + ":" + p.value + ":" + p.source).join("|")`),
    ).toBe("integer:1:startRange|literal:–:shared|integer:5:endRange");
    expect(
      await value(`return new Intl.NumberFormat("en").formatRangeToParts(1, 1).map((p) => p.type + ":" + p.value + ":" + p.source).join("|")`),
    ).toBe("approximatelySign:~:shared|integer:1:shared");
  });

  test("refuses an end that is not a number as Node does, and a language it does not write", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.NumberFormat("en").formatRange(undefined, 5)`, "TypeError: Invalid start : undefined"],
      [`new Intl.NumberFormat("en").formatRange(1, "x")`, "RangeError: Invalid end : x"],
      [`new Intl.NumberFormat("en").formatRange(NaN, 5)`, "RangeError: Invalid start : NaN"],
      [`new Intl.NumberFormat("de").formatRange(1, 5)`, "RangeError: Intl.NumberFormat.prototype.formatRange is not written for this locale"],
      [`new Intl.NumberFormat("en", { style: "unit", unit: "kilometer" }).formatRange(3, 5)`, "RangeError: Intl.NumberFormat.prototype.formatRange is not written for these options"],
      [`new Intl.NumberFormat("en", { style: "currency", currency: "USD", currencySign: "accounting" }).formatRange(3, 5)`, "RangeError: Intl.NumberFormat.prototype.formatRange is not written for these options"],
      [`new Intl.NumberFormat("en", { notation: "compact", compactDisplay: "long" }).formatRange(1000, 5000)`, "RangeError: Intl.NumberFormat.prototype.formatRange is not written for these options"],

    ];
    for (const [call, expected] of cases) {
      expect(await value(`try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl.DateTimeFormat formatRange, checked against Node", () => {
  const dates = `const a = new Date(Date.UTC(1970, 0, 1)), b = new Date(Date.UTC(1970, 0, 4));`;

  test("writes a range of plain numeric dates and years, and one date where the two ends format the same", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC" }).formatRange(a, b)`, "1/1/1970\u2009–\u20091/4/1970"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC" }).formatRange(a, new Date(Date.UTC(1970, 0, 1, 5)))`, "1/1/1970"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", month: "numeric", day: "numeric" }).formatRange(a, b)`, "1/1\u2009–\u20091/4"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", year: "numeric", month: "numeric" }).formatRange(a, new Date(Date.UTC(1970, 3, 4)))`, "1/1970\u2009–\u20094/1970"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", day: "numeric" }).formatRange(a, b)`, "1\u2009–\u20094"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", year: "numeric" }).formatRange(a, new Date(Date.UTC(1972, 0, 4)))`, "1970\u2009–\u20091972"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`${dates} return ${call}`)).toBe(expected);
    }
  });

  test("gives the parts with the side each one belongs to", async () => {
    expect(
      await value(`${dates} return new Intl.DateTimeFormat("en", { timeZone: "UTC" }).formatRangeToParts(a, b).map((p) => p.type + ":" + p.value + ":" + p.source).join("|")`),
    ).toBe(
      "month:1:startRange|literal:/:startRange|day:1:startRange|literal:/:startRange|year:1970:startRange|literal:\u2009–\u2009:shared|month:1:endRange|literal:/:endRange|day:4:endRange|literal:/:endRange|year:1970:endRange",
    );
  });

  test("refuses the options and the languages whose ranges Node collapses or writes differently", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", dateStyle: "medium" }).formatRange(a, b)`, "RangeError: Intl.DateTimeFormat.prototype.formatRange is not written for these options"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", hour: "numeric" }).formatRange(a, b)`, "RangeError: Intl.DateTimeFormat.prototype.formatRange is not written for these options"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", month: "short", day: "numeric" }).formatRange(a, b)`, "RangeError: Intl.DateTimeFormat.prototype.formatRange is not written for these options"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).formatRange(a, b)`, "RangeError: Intl.DateTimeFormat.prototype.formatRange is not written for these options"],
      [`new Intl.DateTimeFormat("ru", { timeZone: "UTC" }).formatRange(a, b)`, "RangeError: Intl.DateTimeFormat.prototype.formatRange is not written for this locale"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC" }).formatRange(undefined, b)`, "TypeError: Invalid time value"],
      [`new Intl.DateTimeFormat("en", { timeZone: "UTC" }).formatRange(new Date(NaN), b)`, "RangeError: Invalid time value"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`${dates} try { ${call}; return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl.DateTimeFormat resolvedOptions().timeZone for link zones, checked against Node", () => {
  test("names a link zone by the zone Node names it by, and a canonical zone as it is", async () => {
    const cases: Array<[string, string]> = [
      ["US/Eastern", "America/New_York"],
      ["asia/kolkata", "Asia/Calcutta"],
      ["Asia/Ho_Chi_Minh", "Asia/Saigon"],
      ["Australia/ACT", "Australia/Sydney"],
      ["Japan", "Asia/Tokyo"],
      ["GMT", "UTC"],
      ["europe/berlin", "Europe/Berlin"],
      ["Etc/GMT+5", "Etc/GMT+5"],
    ];
    for (const [zone, expected] of cases) {
      expect(await value(`return new Intl.DateTimeFormat("en", { timeZone: ${JSON.stringify(zone)} }).resolvedOptions().timeZone`)).toBe(expected);
    }
  });
});

describe("Intl.DateTimeFormat for en-GB and en-DE, day first, checked against Node", () => {
  test("writes numeric, named and styled dates day first, with the 24-hour clock, as Node does", async () => {
    const cases: Array<[string, string]> = [
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01/2024"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",dateStyle: \"medium\",timeStyle: \"short\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "5 Jan 2024, 09:05"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",dateStyle: \"full\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday, 5 January 2024"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",dateStyle: \"long\",timeStyle: \"medium\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "5 January 2024 at 13:07:09"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",dateStyle: \"short\",timeStyle: \"short\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01/2024, 13:07"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",year: \"numeric\",month: \"numeric\",day: \"numeric\",hour: \"numeric\",minute: \"numeric\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "05/01/2024, 09:05"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",month: \"long\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "5 January"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",weekday: \"long\",year: \"numeric\",month: \"long\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday, 5 January 2024"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",hour: \"numeric\",minute: \"2-digit\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "9:05"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",hour: \"2-digit\",minute: \"2-digit\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "09:05"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",month: \"2-digit\",day: \"2-digit\",year: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01/2024"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",day: \"numeric\",month: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",weekday: \"long\",month: \"long\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday 5 January"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",weekday: \"short\",year: \"numeric\",month: \"short\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "Fri, 5 Jan 2024"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",hour: \"numeric\",minute: \"numeric\",second: \"numeric\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "09:05:03"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01/2024"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",dateStyle: \"medium\",timeStyle: \"short\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "5 Jan 2024, 09:05"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",dateStyle: \"full\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday, 5 January 2024"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",dateStyle: \"long\",timeStyle: \"medium\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "5 January 2024 at 13:07:09"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",dateStyle: \"short\",timeStyle: \"short\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01/2024, 13:07"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",year: \"numeric\",month: \"numeric\",day: \"numeric\",hour: \"numeric\",minute: \"numeric\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "05/01/2024, 09:05"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",month: \"long\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "5 January"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",weekday: \"long\",year: \"numeric\",month: \"long\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday, 5 January 2024"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",hour: \"numeric\",minute: \"2-digit\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "9:05"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",hour: \"2-digit\",minute: \"2-digit\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "09:05"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",month: \"2-digit\",day: \"2-digit\",year: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01/2024"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",day: \"numeric\",month: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "05/01"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",weekday: \"long\",month: \"long\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday, 5 January"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",weekday: \"short\",year: \"numeric\",month: \"short\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "Fri, 5 Jan 2024"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",hour: \"numeric\",minute: \"numeric\",second: \"numeric\"}).format(Date.UTC(2024, 0, 5, 9, 5, 3))", "09:05:03"],
    ];
    const weekdays: Array<[string, string]> = [
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",weekday: \"short\",month: \"numeric\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Fri 05/01"],
      ["return new Intl.DateTimeFormat(\"en-DE\", {timeZone: \"UTC\",weekday: \"long\",month: \"numeric\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Friday, 05/01"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",weekday: \"short\",month: \"2-digit\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Fri 05/01"],
      ["return new Intl.DateTimeFormat(\"en-GB\", {timeZone: \"UTC\",weekday: \"short\",year: \"numeric\",month: \"numeric\",day: \"numeric\"}).format(Date.UTC(2024, 0, 5, 13, 7, 9))", "Fri, 05/01/2024"],
    ];
    for (const [call, expected] of weekdays) {
      expect(await value(call)).toBe(expected);
    }
    for (const [call, expected] of cases) {
      expect(await value(call)).toBe(expected);
    }
  }, 30_000);

  test("names the locale and the 24-hour cycle as Node does", async () => {
    expect(
      await value(`const f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "numeric" }).resolvedOptions(); return [f.locale, f.hourCycle, new Intl.DateTimeFormat("en-DE", { timeZone: "UTC" }).resolvedOptions().locale].join()`),
    ).toBe("en-GB,h23,en-DE");
  });

  test("writes the Date methods for en-GB as Node does", async () => {
    expect(
      await value(`
        const when = new Date(Date.UTC(2024, 0, 5, 13, 7, 9));
        return [when.toLocaleString("en-GB", { timeZone: "UTC" }), when.toLocaleDateString("en-GB", { timeZone: "UTC" }), when.toLocaleTimeString("en-GB", { timeZone: "UTC" })].join(" | ");
      `),
    ).toBe("05/01/2024, 13:07:09 | 05/01/2024 | 13:07:09");
  });

  test("writes an option set it does not check as en-US and reports en-US, as before", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "numeric", hour12: true }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`, "1 PM"],
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", hour: "numeric", minute: "numeric", hour12: true }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`, "Friday 1:07 PM"],
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "full", timeStyle: "full" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`, "Friday, January 5, 2024 at 1:07:09 PM Coordinated Universal Time"],
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "numeric", hour12: true }).resolvedOptions().locale`, "en-US"],
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "numeric" }).resolvedOptions().hourCycle`, "h23"],
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).formatRange(Date.UTC(1970, 0, 1), Date.UTC(1970, 0, 4))`, "1/1/1970\u2009–\u20091/4/1970"],
      [`new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).resolvedOptions().locale`, "en-GB"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`return ${call}`)).toBe(expected);
    }
  });
});

describe("Intl.Locale likely subtags and information, checked against Node", () => {
  test("maximizes and minimizes the seven languages and English as Node does", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.Locale("en").maximize().toString()`, "en-Latn-US"],
      [`new Intl.Locale("en-GB").maximize().toString()`, "en-Latn-GB"],
      [`new Intl.Locale("ru").maximize().toString()`, "ru-Cyrl-RU"],
      [`new Intl.Locale("uk-UA").maximize().toString()`, "uk-Cyrl-UA"],
      [`new Intl.Locale("az").maximize().toString()`, "az-Latn-AZ"],
      [`new Intl.Locale("az-Cyrl").maximize().toString()`, "az-Cyrl-AZ"],
      [`new Intl.Locale("tr").maximize().toString()`, "tr-Latn-TR"],
      [`new Intl.Locale("de-CH").maximize().toString()`, "de-Latn-CH"],
      [`new Intl.Locale("fr-CA").maximize().toString()`, "fr-Latn-CA"],
      [`new Intl.Locale("es-419").maximize().toString()`, "es-Latn-419"],
      [`new Intl.Locale("en-GB-u-ca-buddhist").maximize().toString()`, "en-Latn-GB-u-ca-buddhist"],
      [`new Intl.Locale("en-Latn-US").minimize().toString()`, "en"],
      [`new Intl.Locale("en-Latn-GB").minimize().toString()`, "en-GB"],
      [`new Intl.Locale("de-Latn-DE").minimize().toString()`, "de"],
      [`new Intl.Locale("az-Cyrl-AZ").minimize().toString()`, "az-Cyrl"],
      [`new Intl.Locale("es-419").minimize().toString()`, "es-419"],
      [`new Intl.Locale("fr-Latn-CA").minimize().toString()`, "fr-CA"],
      [`new Intl.Locale("ru-RU-u-nu-arab").minimize().toString()`, "ru-u-nu-arab"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`return ${call}`)).toBe(expected);
    }
  });

  test("refuses maximize and minimize for a language it has no likely subtags for", async () => {
    expect(await value(`try { new Intl.Locale("zh").maximize(); return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "RangeError: Intl.Locale is not written for this language",
    );
  });

  test("gives the week, the text direction and the calendars of the languages as Node does", async () => {
    const cases: Array<[string, string]> = [
      [`JSON.stringify(new Intl.Locale("en").getWeekInfo())`, '{"firstDay":7,"weekend":[6,7]}'],
      [`JSON.stringify(new Intl.Locale("en-GB").weekInfo)`, '{"firstDay":1,"weekend":[6,7]}'],
      [`JSON.stringify(new Intl.Locale("fr-CA").getWeekInfo())`, '{"firstDay":7,"weekend":[6,7]}'],
      [`JSON.stringify(new Intl.Locale("es-MX").getWeekInfo())`, '{"firstDay":7,"weekend":[6,7]}'],
      [`JSON.stringify(new Intl.Locale("en-ZZ").getWeekInfo())`, '{"firstDay":1,"weekend":[6,7]}'],
      [`JSON.stringify(new Intl.Locale("az-AZ").getWeekInfo())`, '{"firstDay":1,"weekend":[6,7]}'],
      [`JSON.stringify(new Intl.Locale("ru").textInfo)`, '{"direction":"ltr"}'],
      [`JSON.stringify(new Intl.Locale("de").getTextInfo())`, '{"direction":"ltr"}'],
      [`JSON.stringify(new Intl.Locale("en").getCalendars())`, '["gregory"]'],
      [`JSON.stringify(new Intl.Locale("az-AZ").getCalendars())`, '["gregory","islamic-civil","islamic-tbla"]'],
      [`JSON.stringify(new Intl.Locale("tr").getCalendars())`, '["gregory","islamic-civil","islamic-tbla"]'],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`return ${call}`)).toBe(expected);
    }
  });

  test("gives the time zones of a region with a short list, nothing without a region, and refuses a long list", async () => {
    expect(await value(`return JSON.stringify(new Intl.Locale("en-GB").getTimeZones())`)).toBe('["Europe/London"]');
    expect(await value(`return JSON.stringify(new Intl.Locale("es-ES").getTimeZones())`)).toBe(
      '["Africa/Ceuta","Atlantic/Canary","Europe/Madrid"]',
    );
    expect(await value(`return String(new Intl.Locale("en").getTimeZones())`)).toBe("undefined");
    expect(await value(`try { new Intl.Locale("en-US").getTimeZones(); return "ok" } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "RangeError: Intl.Locale.prototype.getTimeZones is not written for this region",
    );
  });
});

describe("Intl.PluralRules errors for a value that is not a number, checked against Node", () => {
  test("names a BigInt and a Symbol as Node does, in select and selectRange", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.PluralRules("en").select(1n)`, "TypeError: Cannot convert a BigInt value to a number"],
      [`new Intl.PluralRules("en", { type: "ordinal" }).select(2n)`, "TypeError: Cannot convert a BigInt value to a number"],
      [`new Intl.PluralRules("en").selectRange(1n, 2n)`, "TypeError: Cannot convert a BigInt value to a number"],
      [`new Intl.PluralRules("en").selectRange(1, 2n)`, "TypeError: Cannot convert a BigInt value to a number"],
      [`new Intl.PluralRules("en").select(Symbol())`, "TypeError: Cannot convert a Symbol value to a number"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`try { return String(${call}) } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
  });
});

describe("Intl numbering system, Latin digits only", () => {
  test("refuses another numbering system named by an option or by the tag, and accepts latn", async () => {
    const cases: Array<[string, string]> = [
      [`new Intl.NumberFormat("en", { numberingSystem: "arab" })`, "RangeError: Unsupported numberingSystem: arab"],
      [`new Intl.NumberFormat("en-u-nu-arab")`, "RangeError: Unsupported numberingSystem: arab"],
      [`new Intl.DateTimeFormat("en", { numberingSystem: "arab", timeZone: "UTC" })`, "RangeError: Unsupported numberingSystem: arab"],
      [`new Intl.DateTimeFormat("en-u-nu-arab", { timeZone: "UTC" })`, "RangeError: Unsupported numberingSystem: arab"],
      [`new Intl.RelativeTimeFormat("en", { numberingSystem: "arab" })`, "RangeError: Unsupported numberingSystem: arab"],
      [`new Date(0).toLocaleString("en", { numberingSystem: "arab", timeZone: "UTC" })`, "RangeError: Unsupported numberingSystem: arab"],
    ];
    for (const [call, expected] of cases) {
      expect(await value(`try { return String(${call}) } catch (e) { return e.name + ": " + e.message }`)).toBe(expected);
    }
    expect(
      await value(`return [new Intl.NumberFormat("en", { numberingSystem: "latn" }).format(12), new Intl.NumberFormat("en-u-nu-latn").resolvedOptions().numberingSystem, new Intl.RelativeTimeFormat("en").resolvedOptions().numberingSystem].join()`),
    ).toBe("12,latn,latn");
  });
});

describe("Intl.DateTimeFormat en-US, a field the pattern cannot place, checked against Node", () => {
  test("writes seconds after an hour with no minute as a parenthetical, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("1 PM (second: 9)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "2-digit", second: "2-digit" }).format(Date.UTC(2024, 0, 5, 9, 7, 3))`,
      ),
    ).toBe("09 AM (second: 3)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", second: "2-digit" }).format(Date.UTC(2024, 0, 5, 0, 0, 0))`,
      ),
    ).toBe("12 AM (second: 0)");
  });

  test("joins a weekday to the hour with a comma before the seconds, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", hour: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday, 1 PM (second: 9)");
  });

  test("writes a two-digit hour on the default en-GB and en-DE clock after the seconds, as Node does", async () => {
    expect(
      await value(
        `return [new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "2-digit", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9)), new Intl.DateTimeFormat("en-DE", { timeZone: "UTC", hour: "2-digit", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))].join(" | ")`,
      ),
    ).toBe("9 (hour: 13) | 9 (hour: 13)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("13 (second: 9)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday 05/01, 9 (hour: 13)");
  });

  test("writes the parts of seconds after an hour as Node does", async () => {
    expect(
      await value(
        `return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", second: "numeric" }).formatToParts(Date.UTC(2024, 0, 5, 13, 7, 9)))`,
      ),
    ).toBe(
      `[{"type":"hour","value":"1"},{"type":"literal","value":" "},{"type":"dayPeriod","value":"PM"},{"type":"literal","value":" (second: "},{"type":"second","value":"9"},{"type":"literal","value":")"}]`,
    );
  });
});

describe("Intl.DateTimeFormat en-US, a day with a year and no month, checked against Node", () => {
  test("writes the day after the year as a parenthetical, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "numeric", year: "numeric" }).format(Date.UTC(2024, 0, 5))`,
      ),
    ).toBe("2024 (day: 5)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "2-digit", year: "numeric" }).format(Date.UTC(2024, 0, 5))`,
      ),
    ).toBe("2024 (day: 05)");
  });
});

describe("Intl.DateTimeFormat en-US, a day with a numeric year and a weekday or a time, checked against Node", () => {
  test("writes the day and the time after a numeric year as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "numeric", year: "numeric", hour: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("2024 (day: 5), 1 PM (second: 9)");
  });

  test("writes a day, a weekday and a year, with the day kept at its width, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", day: "2-digit", year: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("05 Friday 2024");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("5 Fri 2024, 1:07 PM");
  });
});

describe("Intl.DateTimeFormat en-US, a two-digit year with a day or a weekday, checked against Node", () => {
  test("writes the day and the year, and the day in a parenthetical when it is two-digit, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "numeric", year: "2-digit" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("5 24");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "2-digit", year: "2-digit" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("24 (day: 05)");
  });

  test("writes a weekday with a two-digit year as Node does, the long weekday after the year", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", year: "2-digit" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("24 Friday");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", year: "2-digit", hour: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Fri 24, 1 PM");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", day: "numeric", year: "2-digit", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("5 Friday 24, 1:07 PM");
  });
});

describe("Intl.DateTimeFormat en-US, a month with a weekday and no day, checked against Node", () => {
  test("writes the weekday and the month in a parenthetical, and a long weekday after the month", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "2-digit" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Fri (month: 01)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "2-digit" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("01 Friday");
  });

  test("joins a long month to the time with at, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "long", hour: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Fri (month: January) at 1 PM");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "long", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Fri (month: January) at 9");
  });
});

describe("Intl.DateTimeFormat formatToParts en-US, adjacent literals written as one, checked against Node", () => {
  test("writes a parenthetical second after a 24-hour hour as one literal, as Node does", async () => {
    expect(
      await value(
        `return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", hour12: false, second: "numeric" }).formatToParts(Date.UTC(2024, 0, 5, 13, 7, 9)))`,
      ),
    ).toBe(
      `[{"type":"hour","value":"13"},{"type":"literal","value":" (second: "},{"type":"second","value":"9"},{"type":"literal","value":")"}]`,
    );
  });
});

describe("Intl.DateTimeFormat en-GB and en-DE, a weekday with a numeric date and a time, checked against Node", () => {
  test("writes the weekday, the numeric date day first and the 24-hour time, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday, 05/01/2024, 13:07");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-DE", { timeZone: "UTC", weekday: "long", day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday, 05/01/2024, 13:07");
  });
});

describe("Intl.DateTimeFormat en-GB, a minute or a second after a day-first date, checked against Node", () => {
  test("writes the minute or the second unpadded after the date, as Node does", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("05/01/2024, 7");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("05/01/2024, 9");
  });
});

describe("Intl.DateTimeFormat en-GB, a weekday with a day and a month and no year, checked against Node", () => {
  test("writes the weekday and the day-first date with a space, then the time after a comma", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday 05/01, 13:07");
  });
});

describe("Intl.DateTimeFormat en-GB and en-DE, a weekday with a long month and a time, checked against Node", () => {
  test("writes the weekday, the day and the long month, then the time after at", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday, 5 January 2024 at 13:07");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-DE", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday, 5 January 2024 at 13:07");
  });
});

describe("Intl.DateTimeFormat en-GB, a weekday with a year and no month, or a month and year, checked against Node", () => {
  test("writes the weekday, the day and the year, then the time", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday 5 2024, 13:07");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-DE", { timeZone: "UTC", weekday: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday 5 2024, 13:07:09");
  });

  test("writes a weekday with a day and no month or year, then a comma and the time, as Node does", async () => {
    expect(
      await value(
        `return [new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9)), new Intl.DateTimeFormat("en-DE", { timeZone: "UTC", weekday: "short", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))].join(" | ")`,
      ),
    ).toBe("Friday 5, 13:07:09 | Fri 5, 13:07:09");
  });

  test("writes a numeric month with a weekday and a time after the month, as Node does", async () => {
    expect(
      await value(
        `return [new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", month: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9)), new Intl.DateTimeFormat("en-DE", { timeZone: "UTC", weekday: "long", month: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9)), new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", month: "short", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))].join(" | ")`,
      ),
    ).toBe("1 Friday, 13:07:09 | 1 Friday, 13:07 | Jan Fri, 13:07");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", year: "numeric", hour: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday 5 2024, 13 (second: 9)");
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", year: "numeric", month: "short", hour: "numeric", minute: "numeric", second: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Jan 2024 Friday, 13:07:09");
  });

  test("writes the month and the year, then the weekday, then the time", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", month: "numeric", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("01/2024 Friday, 13:07");
  });

  test("writes a long month and the year, then the weekday, then the time after at", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", month: "long", year: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("January 2024 Friday at 13:07");
  });

  test("writes a short month with the weekday and the day and the year, then the time", async () => {
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }).format(Date.UTC(2024, 0, 5, 13, 7, 9))`,
      ),
    ).toBe("Friday, 5 Jan 2024, 13:07");
  });
});

describe("Intl.DateTimeFormat en-GB and en-DE, a weekday with a time and no date, checked against Node", () => {
  test("writes the weekday, then the time on a 24-hour clock", async () => {
    const cases: [string, string][] = [
      [`{ weekday: "short", hour: "numeric" }`, "Tue, 03"],
      [`{ weekday: "long", hour: "2-digit" }`, "Tuesday, 03"],
      [`{ weekday: "short", hour: "numeric", minute: "numeric" }`, "Tue 03:07"],
      [`{ weekday: "short", hour: "numeric", minute: "2-digit" }`, "Tue 03:07"],
      [`{ weekday: "long", hour: "numeric", minute: "2-digit", second: "numeric" }`, "Tuesday 03:07:09"],
      [`{ weekday: "short", minute: "numeric" }`, "Tue, 7"],
      [`{ weekday: "long", second: "numeric" }`, "Tuesday, 9"],
      [`{ weekday: "short", minute: "numeric", second: "numeric" }`, "Tue, 07:09"],
    ];
    for (const locale of ["en-GB", "en-DE"]) {
      for (const [options, expected] of cases) {
        expect(
          await value(
            `return new Date(Date.UTC(2024, 10, 5, 3, 7, 9)).toLocaleString("${locale}", Object.assign({ timeZone: "UTC" }, ${options}))`,
          ),
        ).toBe(expected);
      }
    }
  });

  test("leaves the United States clock as it is", async () => {
    expect(
      await value(
        `return new Date(Date.UTC(2024, 10, 5, 15, 7, 9)).toLocaleString("en-US", { timeZone: "UTC", weekday: "short", hour: "numeric", minute: "numeric" })`,
      ),
    ).toBe("Tue 3:07 PM");
  });
});

describe("Intl.DateTimeFormat en-GB and en-DE, a short weekday with a numeric month and an hour, checked against Node", () => {
  test("writes the month, the weekday and the hour on a 24-hour clock", async () => {
    for (const locale of ["en-GB", "en-DE"]) {
      expect(
        await value(
          `return new Date(Date.UTC(2024, 10, 5, 3, 7, 9)).toLocaleString("${locale}", { timeZone: "UTC", weekday: "short", month: "numeric", hour: "numeric" })`,
        ),
      ).toBe("11 Tue, 03");
    }
  });
});
