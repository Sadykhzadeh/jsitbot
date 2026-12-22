import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is the locale Node 26.13 reports for an Intl.Segmenter of each granularity.
describe("the locale of Intl.Segmenter in the sandbox languages, checked against Node 26.13", () => {
  test("reports the language, the script of Azerbaijani and the regions that have data, as Node does", async () => {
    const result = await sandbox.execute("const o=[];\nfor (const l of [\"ru\",\"ru-RU\",\"ru-UA\",\"uk-UA\",\"az-AZ\",\"az-Latn\",\"az-Latn-AZ\",\"az-Cyrl\",\"az-Cyrl-AZ\",\"az-Arab\",\"az-Arab-IR\",\"tr-CY\",\"tr-TR\",\"tr-DE\",\"de-AT\",\"de-CH\",\"de-XX\",\"de-1996\",\"de-IT\",\"fr-CA\",\"fr-SN\",\"fr-US\",\"es-419\",\"es-MX\",\"es-US\",\"es-001\",\"es-ZZ\",\"DE-de\",\"de-u-kn\",\"de-x-foo\",\"ru-Cyrl\",\"ru-Latn\",\"ru-Cyrl-RU\",\"ru-Latn-RU\",\"fr-Latn-FR\",\"tr-Latn\",\"uk-Cyrl-UA\",\"es-Latn-MX\",\"en-GB\",\"en-US\",\"en-AU\",\"en\"]) {\n let r; try{ r=[\"grapheme\",\"word\",\"sentence\"].map(g=>new Intl.Segmenter(l,{granularity:g}).resolvedOptions().locale).join(\" \")}catch(e){r=e.name+\": \"+e.message}\n o.push(l+\" => \"+r);\n}\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "ru => ru ru ru",
      "ru-RU => ru-RU ru-RU ru-RU",
      "ru-UA => ru-UA ru-UA ru-UA",
      "uk-UA => uk-UA uk-UA uk-UA",
      "az-AZ => az-AZ az-AZ az-AZ",
      "az-Latn => az-Latn az-Latn az-Latn",
      "az-Latn-AZ => az-Latn-AZ az-Latn-AZ az-Latn-AZ",
      "az-Cyrl => az-Cyrl az-Cyrl az-Cyrl",
      "az-Cyrl-AZ => az-Cyrl-AZ az-Cyrl-AZ az-Cyrl-AZ",
      "az-Arab => az az az",
      "az-Arab-IR => az az az",
      "tr-CY => tr-CY tr-CY tr-CY",
      "tr-TR => tr-TR tr-TR tr-TR",
      "tr-DE => tr tr tr",
      "de-AT => de-AT de-AT de-AT",
      "de-CH => de-CH de-CH de-CH",
      "de-XX => de de de",
      "de-1996 => de de de",
      "de-IT => de-IT de-IT de-IT",
      "fr-CA => fr-CA fr-CA fr-CA",
      "fr-SN => fr-SN fr-SN fr-SN",
      "fr-US => fr fr fr",
      "es-419 => es-419 es-419 es-419",
      "es-MX => es-MX es-MX es-MX",
      "es-US => es-US es-US es-US",
      "es-001 => es es es",
      "es-ZZ => es es es",
      "DE-de => de-DE de-DE de-DE",
      "de-u-kn => de de de",
      "de-x-foo => de de de",
      "ru-Cyrl => ru ru ru",
      "ru-Latn => ru ru ru",
      "ru-Cyrl-RU => ru ru ru",
      "ru-Latn-RU => ru ru ru",
      "fr-Latn-FR => fr fr fr",
      "tr-Latn => tr tr tr",
      "uk-Cyrl-UA => uk uk uk",
      "es-Latn-MX => es es es",
      "en-GB => en-GB en-GB en-GB",
      "en-US => en-US en-US en-US",
      "en-AU => en-AU en-AU en-AU",
      "en => en en en"
    ]);
  });
});
