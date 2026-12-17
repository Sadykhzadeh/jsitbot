import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

const PROGRAM = `
const ctors = ["NumberFormat", "Collator", "DateTimeFormat", "PluralRules", "ListFormat", "RelativeTimeFormat", "Segmenter", "DisplayNames"];
const out = {};
for (const c of ctors) for (const loc of ["en-US", "en", "de"]) {
  try { new Intl[c](loc, null); out[c + " " + loc] = "ok"; } catch (e) { out[c + " " + loc] = e.name + ": " + e.message; }
}
for (const c of ["NumberFormat","Collator","DateTimeFormat","PluralRules","ListFormat","RelativeTimeFormat","Segmenter","DisplayNames"]) {
  try { Intl[c].supportedLocalesOf(["en"], null); out["slo " + c] = "ok"; } catch (e) { out["slo " + c] = e.name + ": " + e.message; }
}
return JSON.stringify(out);
`;

// A null options argument is a TypeError in every constructor and in supportedLocalesOf, named as node 24 names it.
describe("null options, checked as node 24 checks them", () => {
  test("every constructor and supportedLocalesOf refuse null options with node's message", async () => {
    const result = await sandbox.execute(PROGRAM);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({
 "NumberFormat en-US": "TypeError: Intl.NumberFormat called on null or undefined",
 "NumberFormat en": "TypeError: Intl.NumberFormat called on null or undefined",
 "NumberFormat de": "TypeError: Intl.NumberFormat called on null or undefined",
 "Collator en-US": "TypeError: Intl.Collator called on null or undefined",
 "Collator en": "TypeError: Intl.Collator called on null or undefined",
 "Collator de": "TypeError: Intl.Collator called on null or undefined",
 "DateTimeFormat en-US": "TypeError: Intl.DateTimeFormat called on null or undefined",
 "DateTimeFormat en": "TypeError: Intl.DateTimeFormat called on null or undefined",
 "DateTimeFormat de": "TypeError: Intl.DateTimeFormat called on null or undefined",
 "PluralRules en-US": "TypeError: Intl.PluralRules called on null or undefined",
 "PluralRules en": "TypeError: Intl.PluralRules called on null or undefined",
 "PluralRules de": "TypeError: Intl.PluralRules called on null or undefined",
 "ListFormat en-US": "TypeError: invalid_argument",
 "ListFormat en": "TypeError: invalid_argument",
 "ListFormat de": "TypeError: invalid_argument",
 "RelativeTimeFormat en-US": "TypeError: Intl.RelativeTimeFormat called on null or undefined",
 "RelativeTimeFormat en": "TypeError: Intl.RelativeTimeFormat called on null or undefined",
 "RelativeTimeFormat de": "TypeError: Intl.RelativeTimeFormat called on null or undefined",
 "Segmenter en-US": "TypeError: invalid_argument",
 "Segmenter en": "TypeError: invalid_argument",
 "Segmenter de": "TypeError: invalid_argument",
 "DisplayNames en-US": "TypeError: invalid_argument",
 "DisplayNames en": "TypeError: invalid_argument",
 "DisplayNames de": "TypeError: invalid_argument",
 "slo NumberFormat": "TypeError: Intl.NumberFormat.supportedLocalesOf called on null or undefined",
 "slo Collator": "TypeError: Intl.Collator.supportedLocalesOf called on null or undefined",
 "slo DateTimeFormat": "TypeError: Intl.DateTimeFormat.supportedLocalesOf called on null or undefined",
 "slo PluralRules": "TypeError: Intl.PluralRules.supportedLocalesOf called on null or undefined",
 "slo ListFormat": "TypeError: Intl.ListFormat.supportedLocalesOf called on null or undefined",
 "slo RelativeTimeFormat": "TypeError: Intl.RelativeTimeFormat.supportedLocalesOf called on null or undefined",
 "slo Segmenter": "TypeError: Intl.Segmenter.supportedLocalesOf called on null or undefined",
 "slo DisplayNames": "TypeError: Intl.DisplayNames.supportedLocalesOf called on null or undefined"
});
  });
});
