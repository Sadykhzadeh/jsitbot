import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

// What Node 26.13 writes for English in regions whose numbers are those of the United States.
describe("numbers of other regions of English", () => {
  for (const tag of ["en-SG", "en-HK", "en-NG", "en-PK", "en-JP", "en-MX", "en-PH", "en-AE", "en-001", "en-419", "en-sg-u-nu-latn"]) {
    test(tag, async () => {
      expect(
        await value(`const t = ${JSON.stringify(tag)};
          [(1234567.891).toLocaleString(t), 1234567n.toLocaleString(t), new Intl.NumberFormat(t, { style: "percent" }).format(12.5), (1500000).toLocaleString(t, { notation: "compact" })].join(" ")`),
      ).toBe("1,234,567.891 1,234,567 1,250% 1.5M");
    }, 30_000);
  }

  test("units and currencies where the region writes them as the United States does", async () => {
    expect(
      await value(`["en-JP", "en-MX", "en-PH"].map((t) => (1234.5).toLocaleString(t, { style: "currency", currency: "EUR" }) + " " + (1234.5).toLocaleString(t, { style: "unit", unit: "kilometer" })).join(", ")`),
    ).toBe("€1,234.50 1,234.5 km, €1,234.50 1,234.5 km, €1,234.50 1,234.5 km");
  }, 30_000);
});

// Every two-letter region and the numbered ones, sorted by what is written for them. The two lists are
// where Node 26.13 writes English otherwise than in the United States: its plain numbers, or only its
// units and currencies. What is not written here is left as bare digits rather than written as en-US.
const OWN_SEPARATORS = "AT BE CH CZ DD DE DK EE ES FI FR FX GE HU ID IT LT LV NL NO PL PT RO SE SI SK UA UK ZA";
const OWN_UNITS =
  "001 150 AG AI BB BI BM BS BW BZ CC CK CM CT CX CY DG DM ER FJ FK FM GD GG GH GI GM GS GY HK IL IM IO JE JM KE KI KN KY LC LR LS MG MO MS MT MU MV MW MY NA NF NG NH NR NU PC PG PK PN PW RH RW SB SC SD SG SH SL SS SX SZ TC TK TO TT TV TZ UG VC VG VU WS ZM ZW";

test("every region of English", async () => {
  const got = await value(`const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const regions = ["001", "150", "419", "999"];
    for (const a of letters) for (const b of letters) regions.push(a + b);
    const plain = (t) => [(-1234567.891).toLocaleString(t), (1500000).toLocaleString(t, { notation: "compact" }), new Intl.NumberFormat(t, { style: "percent" }).format(12.5)].join(" ");
    const marked = (t) => [(1234.5).toLocaleString(t, { style: "currency", currency: "USD" }), (1234.5).toLocaleString(t, { style: "unit", unit: "liter", unitDisplay: "long" })].join(" ");
    const us = [plain("en-US"), marked("en-US")];
    const bare = [], unmarked = [];
    for (const region of regions) {
      // The regions with rules of their own here have tests of their own.
      if (["AU", "CA", "GB", "IE", "IN", "NZ"].includes(region)) continue;
      const tag = "en-" + region;
      if (plain(tag) !== us[0]) bare.push(region);
      else if (marked(tag) !== us[1]) unmarked.push(region);
    }
    bare.join(" ") + "|" + unmarked.join(" ")`);
  expect(got).toBe(`${OWN_SEPARATORS}|${OWN_UNITS}`);
}, 30_000);

// The parts of a unit follow the text where the number is left to the engine.
test("parts of a unit number in a region with units of its own", async () => {
  expect(
    await value(`new Intl.NumberFormat("en-SG", { style: "unit", unit: "kilometer" }).formatToParts(1234.5).map((p) => p.type + ":" + p.value).join(" ")`),
  ).toBe("integer:1234 decimal:. fraction:5");
}, 30_000);
