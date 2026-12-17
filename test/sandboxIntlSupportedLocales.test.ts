import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("supportedLocalesOf", () => {
  test("is on each Intl service and lists the English tags in canonical form", async () => {
    const result = await sandbox.execute(`
      const names = ["NumberFormat", "Collator", "DateTimeFormat", "PluralRules", "ListFormat", "RelativeTimeFormat", "Segmenter", "DisplayNames"];
      console.log(names.map((name) => Intl[name].supportedLocalesOf(["en-us", "en"]).join("+")).join(" "));
      console.log(Intl.PluralRules.supportedLocalesOf.name, Intl.PluralRules.supportedLocalesOf.length, Intl.NumberFormat.supportedLocalesOf("en-US"), Intl.DateTimeFormat.supportedLocalesOf());
    `);

    expect(result.logs).toEqual([
      Array(8).fill("en-US+en").join(" "),
      "supportedLocalesOf 1 [ 'en-US' ] []",
    ]);
  });

  test("keeps the tags the service answers and leaves out the languages it does not write, as Node filters", async () => {
    const tags = `["en-us", "en", "xx", "ru-RU", "ja", "de-AT", "es-419", "uk", "zh-Hant", "az-Cyrl"]`;
    const result = await sandbox.execute(`JSON.stringify([${["NumberFormat", "Collator", "DisplayNames"].map((name) => `Intl.${name}.supportedLocalesOf(${tags})`).join(", ")}])`);
    // Each list is a subset of what node 24 answers for the same tags. NumberFormat answers only the tags
    // it formats in their own language, and DisplayNames answers only in English.
    expect(result.ok ? result.result : result.error).toBe(
      JSON.stringify([["en-US", "en", "ru-RU", "uk"], ["en-US", "en", "ru-RU", "de-AT", "es-419", "uk", "az-Cyrl"], ["en-US", "en"]]),
    );
  });

  test("an empty or missing list gives an empty answer", async () => {
    const result = await sandbox.execute(`JSON.stringify([Intl.NumberFormat.supportedLocalesOf(), Intl.PluralRules.supportedLocalesOf([]), Intl.Segmenter.supportedLocalesOf(5)])`);
    expect(result.ok ? result.result : result.error).toBe("[[],[],[]]");
  });
});
