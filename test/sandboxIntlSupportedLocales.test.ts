import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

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
});
