import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13 answers to new Intl.NumberFormat(locale, options): the digit options are read in a
// fixed order, and fraction digits are not held to their range when significant digits decide.
const NODE: Record<string, string> = {
  '{"minimumIntegerDigits":22,"roundingIncrement":5}': "RangeError: minimumIntegerDigits value is out of range.",
  '{"minimumIntegerDigits":0,"roundingIncrement":7}': "RangeError: minimumIntegerDigits value is out of range.",
  '{"minimumIntegerDigits":22,"minimumFractionDigits":-1}': "RangeError: minimumIntegerDigits value is out of range.",
  '{"minimumFractionDigits":-1,"minimumSignificantDigits":0}': "RangeError: minimumSignificantDigits value is out of range.",
  '{"minimumFractionDigits":-1,"maximumSignificantDigits":3}': "ok",
  '{"maximumFractionDigits":101,"maximumSignificantDigits":2}': "ok",
  '{"maximumSignificantDigits":22,"roundingIncrement":5}': "RangeError: maximumSignificantDigits value is out of range.",
  '{"minimumSignificantDigits":0,"roundingIncrement":5}': "RangeError: minimumSignificantDigits value is out of range.",
  '{"minimumFractionDigits":-1,"maximumSignificantDigits":2,"roundingIncrement":5}': "TypeError: RoundingType is not fractionDigits",
  '{"roundingIncrement":5,"notation":"compact"}': "TypeError: RoundingType is not fractionDigits",
  '{"maximumFractionDigits":1,"roundingIncrement":5,"notation":"compact"}': "RangeError: maximumFractionDigits value is out of range.",
  '{"minimumFractionDigits":-1,"maximumSignificantDigits":2,"roundingPriority":"morePrecision"}': "RangeError: minimumFractionDigits value is out of range.",
  '{"maximumSignificantDigits":22,"minimumFractionDigits":-1,"roundingPriority":"lessPrecision"}': "RangeError: maximumSignificantDigits value is out of range.",
};

describe("the order of the digit option checks of Intl.NumberFormat, checked against Node 26.13", () => {
  for (const locale of ["en", "de"]) {
    test(`reads the integer digits, the step, the significant digits and the fraction digits in Node's order in ${locale}`, async () => {
      const result = await sandbox.execute(`
        const out = {};
        for (const text of ${JSON.stringify(Object.keys(NODE))}) {
          try { new Intl.NumberFormat(${JSON.stringify(locale)}, JSON.parse(text)); out[text] = "ok"; } catch (e) { out[text] = e.name + ": " + e.message; }
        }
        return JSON.stringify(out);
      `);
      expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(NODE);
    });
  }

  test("formats with the significant digits when the fraction digits beside them are out of range", async () => {
    const result = await sandbox.execute(`return new Intl.NumberFormat("en", { minimumFractionDigits: -1, maximumSignificantDigits: 3 }).format(1234.5678) + " " + (1234.5678).toLocaleString("de", { maximumFractionDigits: 101, maximumSignificantDigits: 2 })`);
    expect(result.ok ? result.result : result.error).toBe("1,230 1.200");
  });
});
