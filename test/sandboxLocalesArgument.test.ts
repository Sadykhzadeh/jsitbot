import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

async function run(code: string) {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(code);

  return result.ok ? JSON.parse(result.result) : result.error;
}

// The expected values are what Node 26.13 returns for the same program.
test("a list of locales that holds something other than a tag or an object is a TypeError, and an array-like is read", async () => {
  const result = await run("const out = [];\nconst bad = [[5], [null], [undefined], [undefined, \"sv\"], [\"sv\", 5], [true], { length: 1, 0: 5 }, [\"sv\", \"x_y\"], [\"\"]];\nconst good = [5, {}, true, { length: 1, 0: \"sv\" }, [, \"sv\"], new Intl.Locale(\"sv\"), []];\nfor (const l of bad.concat(good)) {\n  const r = [];\n  for (const f of [() => \"\u00e5\".localeCompare(\"z\", l), () => new Intl.Collator(l).compare(\"\u00e5\", \"z\"), () => new Intl.NumberFormat(l).format(1.5), ...(bad.indexOf(l) === -1 ? [] : [() => new Date(0).toLocaleDateString(l)])]) {\n    try { r.push(f()); } catch (e) { r.push(e.name + \": \" + e.message); }\n  }\n  out.push(r.join(\" | \"));\n}\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object. | TypeError: Language ID should be string or object.","RangeError: Invalid language tag: x_y | RangeError: Invalid language tag: x_y | RangeError: Invalid language tag: x_y | RangeError: Invalid language tag: x_y","RangeError: Invalid language tag:  | RangeError: Invalid language tag:  | RangeError: Invalid language tag:  | RangeError: Invalid language tag: ","-1 | -1 | 1.5","-1 | -1 | 1.5","-1 | -1 | 1.5","1 | 1 | 1,5","1 | 1 | 1,5","1 | 1 | 1,5","-1 | -1 | 1.5"]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("the length of an array-like list is cut to a whole number, and a BigInt one is a TypeError", async () => {
  const result = await run("const out = [];\nfor (const l of [{ length: 1.5, 0: \"sv\", 1: \"x_y\" }, { length: 0.5, 0: \"sv\" }, { length: 1n, 0: \"sv\" }]) {\n  for (const f of [() => \"\\u00e5\".localeCompare(\"z\", l), () => new Intl.Collator(l).compare(\"\\u00e5\", \"z\"), () => new Intl.NumberFormat(l).format(1.5), () => new Date(0).toLocaleDateString(l, { timeZone: \"UTC\" }), () => Intl.getCanonicalLocales(l).join()]) {\n    try { out.push(f()); } catch (e) { out.push(e.name); }\n  }\n}\nreturn JSON.stringify(out);\n");

  expect(result).toEqual([1, 1, "1,5", "1970-01-01", "sv", -1, -1, "1.5", "1/1/1970", "", "TypeError", "TypeError", "TypeError", "TypeError", "TypeError"]);
}, 30_000);
