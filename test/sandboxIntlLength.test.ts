import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 printed for the same line.
describe("the length of the Intl constructors", () => {
  test("is what Node reports", async () => {
    const code = `console.log(["Collator", "DateTimeFormat", "DisplayNames", "ListFormat", "Locale", "NumberFormat", "PluralRules", "RelativeTimeFormat", "Segmenter"].map((n) => Intl[n].length).join(), Object.getOwnPropertyNames(Intl.Segmenter).join(), Object.getOwnPropertyDescriptor(Intl.Locale, "length").writable)`;
    const result = await sandbox.execute(code);
    expect(result.ok ? result.logs.join("\n") : result.error).toBe("0,0,2,0,1,0,0,0,0 length,name,prototype,supportedLocalesOf false");
  });
});
