import { readFileSync } from "node:fs";

import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

// Every expected value is what node 24 answers. The fixture has, for each language, style,
// numeric option and unit, the text of nine values (in the order of VALUES) and the parts of 2.
const fixture = JSON.parse(readFileSync(new URL("./fixtures/intlRelativeTimeNode24.json", import.meta.url), "utf8")) as Record<string, { texts: string[]; parts: string[][] }>;
const VALUES = ["-2", "-1", "-0", "0", "1", "2", "5", "21", "1.5"];

async function mismatches(language: string): Promise<string> {
  const cases = Object.entries(fixture).filter(([key]) => key.startsWith(`${language}|`));
  const code = `
const cases = ${JSON.stringify(cases)};
const values = ${JSON.stringify(VALUES)}.map((text) => (text === "-0" ? -0 : Number(text)));
const found = [];
for (const [key, row] of cases) {
  const [lang, style, numeric, unit] = key.split("|");
  const rtf = new Intl.RelativeTimeFormat(lang, { style, numeric });
  const texts = values.map((value) => rtf.format(value, unit));
  if (JSON.stringify(texts) !== JSON.stringify(row.texts)) found.push(key + " " + JSON.stringify(texts));
  const parts = rtf.formatToParts(2, unit).map((part) => (part.unit === undefined ? [part.type, part.value] : [part.type, part.value, part.unit]));
  if (JSON.stringify(parts) !== JSON.stringify(row.parts)) found.push(key + " parts " + JSON.stringify(parts));
}
JSON.stringify(found);
`;
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

describe("Intl.RelativeTimeFormat in the other supported languages", () => {
  for (const language of ["ru", "uk", "az", "tr", "de", "fr", "es"]) {
    test(`${language} matches node 24 for every unit, style and numeric option, and formatToParts`, async () => {
      expect(await mismatches(language)).toBe("[]");
    });
  }

  test("reports the locale as it was asked for, with the script and region written as node writes them", async () => {
    const code = `JSON.stringify(["es", "es-MX", "ru-RU", "az-Cyrl-AZ", "az-latn", "fr-u-ca-buddhist"].map((tag) => new Intl.RelativeTimeFormat(tag).resolvedOptions().locale))`;
    const result = await sandbox.execute(code);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["es", "es-MX", "ru-RU", "az-Cyrl-AZ", "az-Latn", "fr"]));
  });

  test("still refuses a language it has no phrases for", async () => {
    const result = await sandbox.execute(`new Intl.RelativeTimeFormat("ja")`);
    expect(result.ok ? "answered" : result.error).toContain("RangeError");
  });
});
