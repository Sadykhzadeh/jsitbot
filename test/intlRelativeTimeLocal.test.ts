import { readFileSync } from "node:fs";

import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Every expected value is what node 24 answers for the same call. The fixture has, for each language, style,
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

// The locale each tag reports, as node 24 reports it for the same call.
const LOCALES: Array<[string, string]> = [["ru","ru"],["ru-RU","ru-RU"],["ru-ru","ru-RU"],["RU","ru"],["ru-Cyrl","ru"],["ru-Latn","ru"],["ru-Cyrl-RU","ru"],["ru-RU-u-nu-latn","ru-RU-u-nu-latn"],["ru-Cyrl-BY","ru"],["ru-AZ","ru"],["tr-DE","tr"],["ru-RU","ru-RU"],["de-LU","de-LU"],["fr-MC","fr-MC"],["uk","uk"],["uk-UA","uk-UA"],["uk-Cyrl","uk"],["uk-Cyrl-UA","uk"],["uk-UA-u-nu-latn","uk-UA-u-nu-latn"],["uk-Cyrl-UA-u-nu-latn","uk-u-nu-latn"],["az","az"],["az-AZ","az-AZ"],["az-Latn","az-Latn"],["az-Latn-AZ","az-Latn-AZ"],["az-latn-az","az-Latn-AZ"],["az-Latn-TR","az-Latn"],["az-TR","az"],["az-Arab","az"],["az-Latn-AZ-u-nu-latn","az-Latn-AZ-u-nu-latn"],["az-Latn-u-nu-latn","az-Latn-u-nu-latn"],["az-u-nu-latn","az-u-nu-latn"],["tr","tr"],["tr-TR","tr-TR"],["tr-Latn","tr"],["tr-Latn-TR","tr"],["tr-Latn-TR-u-nu-latn","tr-u-nu-latn"],["tr-TR-u-nu-latn","tr-TR-u-nu-latn"],["tr-u-nu-latn","tr-u-nu-latn"],["de","de"],["de-DE","de-DE"],["de-Latn-DE","de"],["de-u-ca-gregory","de"],["de-u-nu-latn-x-y","de-u-nu-latn"],["fr","fr"],["fr-FR","fr-FR"],["fr-Latn-FR","fr"],["fr-Latn-CA","fr"],["fr-u-nu-latn","fr-u-nu-latn"],["fr-u-ca-buddhist-nu-latn","fr-u-nu-latn"],["fr-u-nu-latn-x-foo","fr-u-nu-latn"],["fr-u-kn-nu-latn","fr-u-nu-latn"],["fr-u-ca-gregory-kn","fr"],["es","es"],["es-ES","es-ES"],["es-Latn-MX-u-nu-latn","es-u-nu-latn"],["es-Latn-419","es"],["es-u-nu-latn-ca-gregory","es-u-nu-latn"]];

describe("Intl.RelativeTimeFormat in the other supported languages", () => {
  for (const language of ["ru", "uk", "az", "tr", "de", "fr", "es"]) {
    test(`${language} matches node 24 for every unit, style and numeric option, and formatToParts`, async () => {
      expect(await mismatches(language)).toBe("[]");
    });
  }

  test("reports the locale as node does, keeping or dropping the script, region and numbering extension as it does", async () => {
    const code = `JSON.stringify(${JSON.stringify(LOCALES.map(([tag]) => tag))}.map((tag) => new Intl.RelativeTimeFormat(tag).resolvedOptions().locale))`;
    const result = await sandbox.execute(code);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(LOCALES.map(([, locale]) => locale)));
  });

  test("refuses Azerbaijani in Cyrillic, which has phrases of its own in node", async () => {
    const result = await sandbox.execute(`new Intl.RelativeTimeFormat("az-Cyrl")`);
    expect(result.ok ? "answered" : result.error).toContain("RangeError");
  });

  // Regions whose phrases or number separators node writes differently from the language's own.
  test("refuses a region whose phrases or number separators differ from the language's in node", async () => {
    const tags = ["de-AT", "de-CH", "de-LI", "fr-CA", "fr-CH", "fr-LU", "es-MX", "es-419", "es-AR", "es-US", "ru-UA", "az-Cyrl-AZ"];
    for (const tag of tags) {
      const result = await sandbox.execute(`new Intl.RelativeTimeFormat("${tag}")`);
      expect(result.ok ? "answered " + tag : result.error, tag).toContain("RangeError");
    }
  });

  test("still refuses a language it has no phrases for", async () => {
    const result = await sandbox.execute(`new Intl.RelativeTimeFormat("ja")`);
    expect(result.ok ? "answered" : result.error).toContain("RangeError");
  });
});
