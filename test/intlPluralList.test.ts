import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("Intl.PluralRules", () => {
  test("picks the cardinal category of English", async () => {
    // from the browser engine: [0, 1, 1.5, 2, -1, "1", 1e21, NaN, Infinity, 0.5]
    expect(
      await value(`
        const rules = new Intl.PluralRules("en-US");
        return [0, 1, 1.5, 2, -1, "1", 1e21, NaN, Infinity, 0.5].map((n) => rules.select(n)).join();
      `),
    ).toBe("other,one,other,other,one,one,other,other,other,other");
  });

  test("picks the ordinal category of English", async () => {
    // from the browser engine
    expect(
      await value(`
        const rules = new Intl.PluralRules("en-US", { type: "ordinal" });
        return [1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111, 112, 0, -1, -2, 1.5, 1e21].map((n) => rules.select(n)).join();
      `),
    ).toBe("one,two,few,other,other,other,other,one,two,few,one,other,other,other,one,two,other,other");
  });

  test("counts the digits that are shown, as the fraction options say", async () => {
    // from the browser engine: other one other other
    expect(
      await value(`
        return [
          new Intl.PluralRules("en", { minimumFractionDigits: 1 }).select(1),
          new Intl.PluralRules("en", { maximumFractionDigits: 0 }).select(1.2),
          new Intl.PluralRules("en", { maximumFractionDigits: 0 }).select(1.5),
          new Intl.PluralRules("en", { minimumFractionDigits: 2 }).select(1),
        ].join(" ");
      `),
    ).toBe("other one other other");
  });

  test("reads the whole number of an ordinal, so shown zeros do not change it but a fraction does", async () => {
    expect(
      await value(`
        const ordinal = (n, options) => new Intl.PluralRules("en", { type: "ordinal", ...options }).select(n);
        return [
          ordinal(2, { minimumFractionDigits: 1 }),
          ordinal(1, { minimumFractionDigits: 1 }),
          ordinal(2.5, { maximumFractionDigits: 2 }),
          ordinal(1.5, { maximumFractionDigits: 0 }),
          ordinal(1.996, { maximumFractionDigits: 2 }),
          ordinal(2.999, { maximumFractionDigits: 2 }),
        ].join(" ");
      `),
    ).toBe("two one other two two few");
  });

  test("gives every range of numbers the category other, and refuses an end that is not a number", async () => {
    expect(await value(`const pr = new Intl.PluralRules("en"); return [pr.selectRange(1, 1), pr.selectRange(0, 1), pr.selectRange(-1, 2.5), pr.selectRange("3", "4")].join()`)).toBe(
      "other,other,other,other",
    );
    expect(await value(`try { new Intl.PluralRules("en").selectRange(NaN, 1) } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "RangeError: Invalid startRange : NaN",
    );
    expect(await value(`try { new Intl.PluralRules("en").selectRange(1, undefined) } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "TypeError: Invalid endRange : undefined",
    );
    expect(await value(`try { Intl.PluralRules.prototype.selectRange.call({}, 1, 2) } catch (e) { return e.name }`)).toBe("TypeError");
  });

  test("works detached from its object, as a helper is passed around", async () => {
    expect(await value(`const { select } = new Intl.PluralRules("en"); return select(1)`)).toMatch(/^error: TypeError/);
  });

  test("reports what it was made with", async () => {
    expect(
      await value(`
        const r = new Intl.PluralRules("en-US", { type: "ordinal" }).resolvedOptions();
        return [r.locale, r.type, r.pluralCategories.join("/")].join();
      `),
    ).toBe("en,ordinal,one/two/few/other");
    expect(await value(`return new Intl.PluralRules("en").resolvedOptions().pluralCategories.join("/")`)).toBe("one/other");
  });

  test("refuses what a browser refuses", async () => {
    expect(await value(`new Intl.PluralRules("en", { type: "x" })`)).toBe(
      "error: RangeError: Value x out of range for Intl.PluralRules options property type",
    );
    expect(await value(`new Intl.PluralRules("en").select(1n)`)).toMatch(/^error: TypeError/);
    expect(await value(`Intl.PluralRules("en")`)).toMatch(/^error: TypeError/);
    expect(await value(`new Intl.PluralRules("ja")`)).toMatch(/^error: RangeError/);
  });

  test("looks like the built-ins", async () => {
    expect(
      await value(`
        const r = new Intl.PluralRules();
        return [Object.prototype.toString.call(r), r instanceof Intl.PluralRules, Intl.PluralRules.name, Object.keys(Intl).join()].join();
      `),
    ).toBe("[object Intl.PluralRules],true,PluralRules,");
  });

  test("makes readable plurals", async () => {
    expect(
      await value(`
        const rules = new Intl.PluralRules("en");
        const forms = { one: "file", other: "files" };
        return [0, 1, 2].map((n) => n + " " + forms[rules.select(n)]).join(", ");
      `),
    ).toBe("0 files, 1 file, 2 files");
  });

  test("reads a whole number of 10^18 or more as zero in the languages whose rules read the integer part, as Node does", async () => {
    // from node 24: fr one,one,many,many,one,one,many,many; es other,other,many,many,other,other,many,many;
    // az ordinal many,many,other,other,many,many,other,other (1e18, 2e18, 1.5e18, 1.23e19, 1.5e20, 1e21, 1e6, 1e9)
    expect(
      await value(`
        const numbers = [1e18, 2e18, 1.5e18, 1.23e19, 1.5e20, 1e21, 1000000, 1e9];
        return [
          numbers.map((n) => new Intl.PluralRules("fr").select(n)).join(),
          numbers.map((n) => new Intl.PluralRules("es").select(n)).join(),
          numbers.map((n) => new Intl.PluralRules("az", { type: "ordinal" }).select(n)).join(),
        ].join(" | ");
      `),
    ).toBe(
      "one,one,many,many,one,one,many,many | other,other,many,many,other,other,many,many | many,many,other,other,many,many,other,other",
    );
  });

  test("gives Russian the categories of large numbers that Node gives", async () => {
    // from node 24: ru many,many,many,many,many,many,many,many (the same numbers)
    expect(
      await value(`
        const numbers = [1e18, 2e18, 1.5e18, 1.23e19, 1.5e20, 1e21, 1000000, 1e9];
        return numbers.map((n) => new Intl.PluralRules("ru").select(n)).join();
      `),
    ).toBe("many,many,many,many,many,many,many,many");
  });

  test("reads a whole number above 2^53 as its exact value, not the digits shown, as Node does", async () => {
    // from node 24: 857610686664673000 is 857610686664673024 in binary, so ru few; 892405851742826800 is 892405851742826752, az ordinal one
    expect(
      await value(`
        return [
          new Intl.PluralRules("ru").select(857610686664673000),
          new Intl.PluralRules("ru").select(892405851742826800),
          new Intl.PluralRules("az", { type: "ordinal" }).select(892405851742826800),
        ].join();
      `),
    ).toBe("few,few,one");
  });
});

describe("Intl.PluralRules in the languages it knows besides English", () => {
  // The whole numbers -5 to 250, then the larger and fractional values that the rules tell apart.
  const WHOLE: (number | string)[] = [
    ...Array.from({ length: 256 }, (_, i) => i - 5),
    1000000, 1000001, 2000000, 1.5, 0.5, 2.5, 1, 0, 21, 1000,
  ];
  const DECIMALS = ["0", "0.0", "1", "1.0", "1.5", "2.10", "0.5", "0.01", "1.00", "11.10", "2.0", "5.0", "10.5", "12.5", "100.5", "1000000.0"];

  // The category of each value, as one letter: 1 one, 2 two, f few, m many, o other.
  async function letters(locale: string, type: string, values: (number | string)[], minimumFractionDigits?: number): Promise<string> {
    const options = `{ type: ${JSON.stringify(type)}, minimumFractionDigits: ${minimumFractionDigits ?? "undefined"} }`;
    return value(`
      const rules = new Intl.PluralRules(${JSON.stringify(locale)}, ${options});
      const code = { one: "1", two: "2", few: "f", many: "m", other: "o" };
      return ${JSON.stringify(values)}.map((n) => code[rules.select(n)]).join("");
    `);
  }


  test("gives the Russian plural categories as Node does", async () => {
    expect(await letters("ru", "cardinal", WHOLE)).toBe("mfff1m1fffmmmmmmmmmmmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmmmmmmmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmmmmmmmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmmm1mooo1m1m");
    expect(await letters("ru", "cardinal", DECIMALS, undefined)).toBe("mm11oooo1ofmooom");
    expect(await letters("ru", "cardinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("ru", "cardinal", DECIMALS, 2)).toBe("oooooooooooooooo");
    expect(await letters("ru", "ordinal", WHOLE)).toBe("oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo");
    expect(await letters("ru", "ordinal", DECIMALS, undefined)).toBe("oooooooooooooooo");
    expect(await letters("ru", "ordinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("ru", "ordinal", DECIMALS, 2)).toBe("oooooooooooooooo");
  });

  test("gives the Ukrainian plural categories as Node does", async () => {
    expect(await letters("uk", "cardinal", WHOLE)).toBe("mfff1m1fffmmmmmmmmmmmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmmmmmmmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmmmmmmmmmmmm1fffmmmmmm1fffmmmmmm1fffmmmmmmm1mooo1m1m");
    expect(await letters("uk", "cardinal", DECIMALS, undefined)).toBe("mm11oooo1ofmooom");
    expect(await letters("uk", "cardinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("uk", "cardinal", DECIMALS, 2)).toBe("oooooooooooooooo");
    expect(await letters("uk", "ordinal", WHOLE)).toBe("oofooooofooooooooooooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooooooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooofooooooooooooooooooofooooooooofooooooooofooooooooooooooooo");
    expect(await letters("uk", "ordinal", DECIMALS, undefined)).toBe("oooooooooooooooo");
    expect(await letters("uk", "ordinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("uk", "ordinal", DECIMALS, 2)).toBe("oooooooooooooooo");
  });

  test("gives the Azerbaijani plural categories as Node does", async () => {
    expect(await letters("az", "cardinal", WHOLE)).toBe("oooo1o1ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo1ooo");
    expect(await letters("az", "cardinal", DECIMALS, undefined)).toBe("oo11oooo1ooooooo");
    expect(await letters("az", "cardinal", DECIMALS, 1)).toBe("oo11oooo1ooooooo");
    expect(await letters("az", "cardinal", DECIMALS, 2)).toBe("oo11oooo1ooooooo");
    expect(await letters("az", "ordinal", WHOLE)).toBe("1ff11m11ff1m11oo11ff1m11o111ff1m11oo11ff1m11om11ff1m11o111ff1m11om11ff1m11o111ff1m11o111ff1m11om11ff1m11of11ff1m11oo11ff1m11o111ff1m11oo11ff1m11om11ff1m11o111ff1m11om11ff1m11o111ff1m11o111ff1m11om11ff1m11of11ff1m11oo11ff1m11o111ff1m11oo11ff1m11om11ff1m11o1o1o1m11m1o");
    expect(await letters("az", "ordinal", DECIMALS, undefined)).toBe("mm1111mm1111o1fo");
    expect(await letters("az", "ordinal", DECIMALS, 1)).toBe("mm1111mm1111o1fo");
    expect(await letters("az", "ordinal", DECIMALS, 2)).toBe("mm1111mm1111o1fo");
  });

  test("gives the Turkish plural categories as Node does", async () => {
    expect(await letters("tr", "cardinal", WHOLE)).toBe("oooo1o1ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo1ooo");
    expect(await letters("tr", "cardinal", DECIMALS, undefined)).toBe("oo11oooo1ooooooo");
    expect(await letters("tr", "cardinal", DECIMALS, 1)).toBe("oo11oooo1ooooooo");
    expect(await letters("tr", "cardinal", DECIMALS, 2)).toBe("oo11oooo1ooooooo");
    expect(await letters("tr", "ordinal", WHOLE)).toBe("oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo");
    expect(await letters("tr", "ordinal", DECIMALS, undefined)).toBe("oooooooooooooooo");
    expect(await letters("tr", "ordinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("tr", "ordinal", DECIMALS, 2)).toBe("oooooooooooooooo");
  });

  test("gives the German plural categories as Node does", async () => {
    expect(await letters("de", "cardinal", WHOLE)).toBe("oooo1o1ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo1ooo");
    expect(await letters("de", "cardinal", DECIMALS, undefined)).toBe("oo11oooo1ooooooo");
    expect(await letters("de", "cardinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("de", "cardinal", DECIMALS, 2)).toBe("oooooooooooooooo");
    expect(await letters("de", "ordinal", WHOLE)).toBe("oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo");
    expect(await letters("de", "ordinal", DECIMALS, undefined)).toBe("oooooooooooooooo");
    expect(await letters("de", "ordinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("de", "ordinal", DECIMALS, 2)).toBe("oooooooooooooooo");
  });

  test("gives the French plural categories as Node does", async () => {
    expect(await letters("fr", "cardinal", WHOLE)).toBe("oooo111ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooomom11o11oo");
    expect(await letters("fr", "cardinal", DECIMALS, undefined)).toBe("11111o111oooooom");
    expect(await letters("fr", "cardinal", DECIMALS, 1)).toBe("11111o111ooooooo");
    expect(await letters("fr", "cardinal", DECIMALS, 2)).toBe("11111o111ooooooo");
    expect(await letters("fr", "ordinal", WHOLE)).toBe("oooo1o1ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo1ooo");
    expect(await letters("fr", "ordinal", DECIMALS, undefined)).toBe("oo11oooo1ooooooo");
    expect(await letters("fr", "ordinal", DECIMALS, 1)).toBe("oo11oooo1ooooooo");
    expect(await letters("fr", "ordinal", DECIMALS, 2)).toBe("oo11oooo1ooooooo");
  });

  test("gives the Spanish plural categories as Node does", async () => {
    expect(await letters("es", "cardinal", WHOLE)).toBe("oooo1o1ooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooomomooo1ooo");
    expect(await letters("es", "cardinal", DECIMALS, undefined)).toBe("oo11oooo1oooooom");
    expect(await letters("es", "cardinal", DECIMALS, 1)).toBe("oo11oooo1ooooooo");
    expect(await letters("es", "cardinal", DECIMALS, 2)).toBe("oo11oooo1ooooooo");
    expect(await letters("es", "ordinal", WHOLE)).toBe("oooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooooo");
    expect(await letters("es", "ordinal", DECIMALS, undefined)).toBe("oooooooooooooooo");
    expect(await letters("es", "ordinal", DECIMALS, 1)).toBe("oooooooooooooooo");
    expect(await letters("es", "ordinal", DECIMALS, 2)).toBe("oooooooooooooooo");
  });

  test("reports the language alone, and the categories it has, for each language", async () => {
    expect(
      await value(`
        const r = [["ru-RU", "cardinal"], ["DE-ch", "ordinal"], ["az-Cyrl", "cardinal"], ["fr-u-nu-latn", "ordinal"]].map(([tag, type]) => {
          const o = new Intl.PluralRules(tag, { type }).resolvedOptions();
          return o.locale + " " + o.type + " " + o.pluralCategories.join("/");
        });
        return r.join("; ");
      `),
    ).toBe("ru cardinal one/few/many/other; de ordinal other; az cardinal one/other; fr ordinal one/other");
  });

  test("refuses the languages it does not know, and any range in a language but English", async () => {
    expect(await value(`new Intl.PluralRules("ja")`)).toMatch(/^error: RangeError/);
    expect(await value(`new Intl.PluralRules("pt-BR")`)).toMatch(/^error: RangeError/);
    expect(await value(`new Intl.PluralRules("ru").selectRange(1, 2)`)).toBe("few");
    expect(await value(`new Intl.PluralRules("ru").selectRange(NaN, 2)`)).toBe("error: RangeError: Invalid startRange : NaN");
  });
});

describe("Intl.ListFormat", () => {
  // every row is what the browser engine gives for [], [a], [a b], [a b c], [a b c d]
  const rows: Array<[string, string, string[]]> = [
    ["conjunction", "long", ["", "a", "a and b", "a, b, and c", "a, b, c, and d"]],
    ["conjunction", "short", ["", "a", "a & b", "a, b, & c", "a, b, c, & d"]],
    ["conjunction", "narrow", ["", "a", "a, b", "a, b, c", "a, b, c, d"]],
    ["disjunction", "long", ["", "a", "a or b", "a, b, or c", "a, b, c, or d"]],
    ["disjunction", "short", ["", "a", "a or b", "a, b, or c", "a, b, c, or d"]],
    ["disjunction", "narrow", ["", "a", "a or b", "a, b, or c", "a, b, c, or d"]],
    ["unit", "long", ["", "a", "a, b", "a, b, c", "a, b, c, d"]],
    ["unit", "short", ["", "a", "a, b", "a, b, c", "a, b, c, d"]],
    ["unit", "narrow", ["", "a", "a b", "a b c", "a b c d"]],
  ];

  for (const [type, style, expected] of rows) {
    test(`joins a ${type} list in the ${style} style`, async () => {
      const got = await value(`
        const f = new Intl.ListFormat("en-US", { type: "${type}", style: "${style}" });
        return JSON.stringify([[], ["a"], ["a", "b"], ["a", "b", "c"], ["a", "b", "c", "d"]].map((list) => f.format(list)));
      `);

      expect(JSON.parse(got)).toEqual(expected);
    });
  }

  test("defaults to a long conjunction", async () => {
    expect(await value(`return new Intl.ListFormat("en").format(["x", "y", "z"])`)).toBe("x, y, and z");
    expect(await value(`return new Intl.ListFormat().format(["x", "y"])`)).toBe("x and y");
  });

  test("takes any iterable of strings, and nothing at all", async () => {
    expect(await value(`return new Intl.ListFormat("en").format(new Set(["x", "y"]))`)).toBe("x and y");
    expect(await value(`return new Intl.ListFormat("en").format("abc")`)).toBe("a, b, and c");
    expect(await value(`return new Intl.ListFormat("en").format()`)).toBe("");
  });

  test("refuses what a browser refuses", async () => {
    expect(await value(`new Intl.ListFormat("en").format([1, 2])`)).toBe("error: TypeError: Iterable yielded 1 which is not a string");
    expect(await value(`new Intl.ListFormat("en").format(5)`)).toMatch(/^error: TypeError/);
    expect(
      await value(
        `let called = false; try { new Intl.ListFormat("en").format([{ toString() { called = true; throw new Error("boom") } }]) } catch (e) { return e.name + " " + called }`,
      ),
    ).toBe("TypeError false");
    expect(await value(`new Intl.ListFormat("en", { type: "x" })`)).toBe(
      "error: RangeError: Value x out of range for Intl.ListFormat options property type",
    );
    expect(await value(`new Intl.ListFormat("en", { style: "x" })`)).toMatch(/^error: RangeError/);
    expect(await value(`Intl.ListFormat("en")`)).toMatch(/^error: TypeError/);
    expect(await value(`new Intl.ListFormat("ja")`)).toMatch(/^error: RangeError/);
  });

  test("reports what it was made with, and looks like the built-ins", async () => {
    expect(
      await value(`
        const f = new Intl.ListFormat("en-US", { type: "unit", style: "narrow" });
        const r = f.resolvedOptions();
        return [r.locale, r.type, r.style, Object.prototype.toString.call(f), f instanceof Intl.ListFormat].join();
      `),
    ).toBe("en-US,unit,narrow,[object Intl.ListFormat],true");
  });
});

describe("Intl.ListFormat.formatToParts, checked against Node 26.13", () => {
  test("gives each item as an element and the words between them as literals", async () => {
    expect(await value(`return JSON.stringify(new Intl.ListFormat("en").formatToParts(["a", "b", "c"]))`)).toBe(
      `[{"type":"element","value":"a"},{"type":"literal","value":", "},{"type":"element","value":"b"},{"type":"literal","value":", and "},{"type":"element","value":"c"}]`,
    );
    expect(await value(`return JSON.stringify(new Intl.ListFormat("en", { type: "disjunction", style: "short" }).formatToParts(["a", "b"]))`)).toBe(
      `[{"type":"element","value":"a"},{"type":"literal","value":" or "},{"type":"element","value":"b"}]`,
    );
    expect(await value(`return JSON.stringify(new Intl.ListFormat("en", { type: "unit", style: "narrow" }).formatToParts(["a", "b", "c", "d"]))`)).toBe(
      `[{"type":"element","value":"a"},{"type":"literal","value":" "},{"type":"element","value":"b"},{"type":"literal","value":" "},{"type":"element","value":"c"},{"type":"literal","value":" "},{"type":"element","value":"d"}]`,
    );
  });

  test("gives parts for an empty list and a single item", async () => {
    expect(await value(`return JSON.stringify(new Intl.ListFormat("en").formatToParts([]))`)).toBe("[]");
    expect(await value(`return JSON.stringify(new Intl.ListFormat("en").formatToParts(["x"]))`)).toBe(`[{"type":"element","value":"x"}]`);
  });

  test("refuses a non-string item in the same way as format", async () => {
    expect(await value(`try { new Intl.ListFormat("en").formatToParts([1]) } catch (e) { return e.name + ": " + e.message }`)).toBe(
      "TypeError: Iterable yielded 1 which is not a string",
    );
  });
});

describe("Intl.ListFormat in the languages it knows besides English", () => {
  test("formats lists in Russian as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("ru", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A и B | A, B и C | A, B, C и D | A | ",
        "A и B | A, B и C | A, B, C и D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A или B | A, B или C | A, B, C или D | A | ",
        "A или B | A, B или C | A, B, C или D | A | ",
        "A или B | A, B или C | A, B, C или D | A | ",
        "A B | A B C | A B C D | A | ",
        "A B | A B C | A B C D | A | ",
        "A B | A B C | A B C D | A | ",
      ].join("\n"),
    );
  });

  test("formats lists in Ukrainian as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("uk", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A і B | A, B і C | A, B, C і D | A | ",
        "A і B | A, B і C | A, B, C і D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A або B | A, B або C | A, B, C або D | A | ",
        "A або B | A, B або C | A, B, C або D | A | ",
        "A або B | A, B або C | A, B, C або D | A | ",
        "A і B | A, B і C | A, B, C і D | A | ",
        "A і B | A, B і C | A, B, C і D | A | ",
        "A і B | A, B і C | A, B, C і D | A | ",
      ].join("\n"),
    );
  });

  test("formats lists in Azerbaijani as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("az", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A və B | A, B və C | A, B, C və D | A | ",
        "A və B | A, B və C | A, B, C və D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A yaxud B | A, B, yaxud C | A, B, C, yaxud D | A | ",
        "A, yaxud B | A, B, yaxud C | A, B, C, yaxud D | A | ",
        "A, yaxud B | A, B, yaxud C | A, B, C, yaxud D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
      ].join("\n"),
    );
  });

  test("formats lists in Turkish as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("tr", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A ve B | A, B ve C | A, B, C ve D | A | ",
        "A ve B | A, B ve C | A, B, C ve D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A veya B | A, B veya C | A, B, C veya D | A | ",
        "A veya B | A, B veya C | A, B, C veya D | A | ",
        "A veya B | A, B veya C | A, B, C veya D | A | ",
        "A B | A B C | A B C D | A | ",
        "A B | A B C | A B C D | A | ",
        "A B | A B C | A B C D | A | ",
      ].join("\n"),
    );
  });

  test("formats lists in German as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("de", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A und B | A, B und C | A, B, C und D | A | ",
        "A und B | A, B und C | A, B, C und D | A | ",
        "A und B | A, B und C | A, B, C und D | A | ",
        "A oder B | A, B oder C | A, B, C oder D | A | ",
        "A oder B | A, B oder C | A, B, C oder D | A | ",
        "A oder B | A, B oder C | A, B, C oder D | A | ",
        "A, B | A, B und C | A, B, C und D | A | ",
        "A, B | A, B und C | A, B, C und D | A | ",
        "A, B | A, B und C | A, B, C und D | A | ",
      ].join("\n"),
    );
  });

  test("formats lists in French as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("fr", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A et B | A, B et C | A, B, C et D | A | ",
        "A et B | A, B et C | A, B, C et D | A | ",
        "A, B | A, B, C | A, B, C, D | A | ",
        "A ou B | A, B ou C | A, B, C ou D | A | ",
        "A ou B | A, B ou C | A, B, C ou D | A | ",
        "A ou B | A, B ou C | A, B, C ou D | A | ",
        "A et B | A, B et C | A, B, C et D | A | ",
        "A et B | A, B et C | A, B, C et D | A | ",
        "A B | A B C | A B C D | A | ",
      ].join("\n"),
    );
  });

  test("formats lists in Spanish as Node does", async () => {
    expect(
      await value(`
        const lines = [];
        for (const type of ["conjunction", "disjunction", "unit"]) {
          for (const style of ["long", "short", "narrow"]) {
            const f = new Intl.ListFormat("es", { type, style });
            lines.push([f.format(["A", "B"]), f.format(["A", "B", "C"]), f.format(["A", "B", "C", "D"]), f.format(["A"]), f.format([])].join(" | "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "A y B | A, B y C | A, B, C y D | A | ",
        "A y B | A, B y C | A, B, C y D | A | ",
        "A y B | A, B y C | A, B, C y D | A | ",
        "A o B | A, B o C | A, B, C o D | A | ",
        "A o B | A, B o C | A, B, C o D | A | ",
        "A o B | A, B o C | A, B, C o D | A | ",
        "A y B | A, B y C | A, B, C y D | A | ",
        "A y B | A, B, C | A, B, C, D | A | ",
        "A B | A B C | A B C D | A | ",
      ].join("\n"),
    );
  });
});

describe("Intl.PluralRules.resolvedOptions, checked against Node 26.13", () => {
  test("lists the digits, rounding and plural categories in Node's order", async () => {
    expect(await value(`return JSON.stringify(new Intl.PluralRules("en").resolvedOptions())`)).toBe(
      `{"locale":"en","type":"cardinal","notation":"standard","minimumIntegerDigits":1,"minimumFractionDigits":0,"maximumFractionDigits":3,"pluralCategories":["one","other"],"roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}`,
    );
  });

  test("lists significant digits instead of fraction digits when they are asked for", async () => {
    expect(await value(`return JSON.stringify(new Intl.PluralRules("en", { minimumSignificantDigits: 2 }).resolvedOptions())`)).toBe(
      `{"locale":"en","type":"cardinal","notation":"standard","minimumIntegerDigits":1,"minimumSignificantDigits":2,"maximumSignificantDigits":21,"pluralCategories":["one","other"],"roundingIncrement":1,"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}`,
    );
    expect(
      await value(`
        const a = new Intl.PluralRules("en", { maximumSignificantDigits: 2 });
        const b = new Intl.PluralRules("en", { minimumSignificantDigits: 2 });
        return [1.04, 1.5, 1].map((n) => a.select(n)).join() + " " + [1].map((n) => b.select(n)).join();
      `),
    ).toBe("one,other,one other");
  });
});

describe("Intl.PluralRules.selectRange in the languages it knows besides English, checked against Node 26.13", () => {
  test("gives the category of each range as Node does", async () => {
    expect(
      await value(`
        const pairs = [[1, 1], [0, 1], [1, 2], [2, 5], [1, 5], [5, 21], [1, 21], [2, 3], [1, 3], [1, 4], [1, 6], [1, 11], [10, 20], [0, 0], [1, 1000000], [0, 2], [-1, 2], [-3, -21], [1.5, 2], [1, "2"], ["3", "4"], [0.5, 1.0], [2.10, 1], [-5, 250]];
        const lines = [];
        for (const l of ["ru", "uk", "az", "tr", "de", "fr", "es"]) {
          for (const type of ["cardinal", "ordinal"]) {
            const pr = new Intl.PluralRules(l, { type });
            lines.push(pairs.map(([a, b]) => pr.selectRange(a, b)).join(" "));
          }
        }
        return lines.join("\\n");
      `),
    ).toBe(
      [
        "one one few many many one one few few few many many many many many few few one few few few one one many",
        "other other other other other other other other other other other other other other other other other other other other other other other other",
        "one one few many many one one few few few many many many many many few few one few few few one one many",
        "other other other other other other other few few other other other other other other other other other other other other other other other",
        "other one other other other other other other other other other other other other other other other other other other other one one other",
        "other other other other other other other other other other other other one other other other other other other other other other other other",
        "other one other other other other other other other other other other other other other other other other other other other one one other",
        "other other other other other other other other other other other other other other other other other other other other other other other other",
        "other one other other other other other other other other other other other other other other other other other other other one one other",
        "other other other other other other other other other other other other other other other other other other other other other other other other",
        "one one other other other other other other other other other other other one other other other other other other other one other other",
        "one other other other other other other other other other other other other other other other other other other other other other other other",
        "other other other other other other other other other other other other other other other other other other other other other other other other",
        "other other other other other other other other other other other other other other other other other other other other other other other other",
      ].join("\n"),
    );
  });
});

describe("Intl.ListFormat in the English regions Node writes as plain English, checked against Node 26.13", () => {
  test("takes the regions whose lists are the same as English's, and names them as Node does", async () => {
    expect(
      await value(`
        const tags = ["en-JP", "en-PH", "en-MX", "en-419", "en-ZZ", "en-XX", "en-US", "en", "EN-jp"];
        return tags.map((t) => { const f = new Intl.ListFormat(t); return t + "=" + f.resolvedOptions().locale + ":" + f.format(["A", "B", "C"]); }).join(" ");
      `),
    ).toBe("en-JP=en-JP:A, B, and C en-PH=en-PH:A, B, and C en-MX=en:A, B, and C en-419=en:A, B, and C en-ZZ=en:A, B, and C en-XX=en:A, B, and C en-US=en-US:A, B, and C en=en:A, B, and C EN-jp=en-JP:A, B, and C");
  });

  test("refuses en-GB, whose lists differ from English's (no final comma and no ampersand as in Node)", async () => {
    expect(await value(`new Intl.ListFormat("en-GB")`)).toMatch(/^error: RangeError/);
  });
});
