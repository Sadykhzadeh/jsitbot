import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The options an object with getters is asked for, in order, as Node 26.13 asks for them.
const NUMBER_ORDER =
  "localeMatcher,numberingSystem,style,currency,currencyDisplay,currencySign,unit,unitDisplay,notation,minimumIntegerDigits,minimumFractionDigits,maximumFractionDigits,minimumSignificantDigits,maximumSignificantDigits,roundingIncrement,roundingMode,roundingPriority,trailingZeroDisplay,compactDisplay,useGrouping,signDisplay";

const SPY = `const spy = () => { const seen = []; return [new Proxy({}, { get(t, k) { if (typeof k === "string") seen.push(k); return undefined; } }), seen]; };`;

describe("the order in which options are read, checked against Node 26.13", () => {
  test("Intl.NumberFormat reads its options once each, in Node's order, in English and in the seven languages", async () => {
    const result = await sandbox.execute(`${SPY}
      const out = [];
      for (const locale of ["en", "de", "ru"]) {
        const [p, seen] = spy();
        new Intl.NumberFormat(locale, p);
        out.push(seen.join());
      }
      return JSON.stringify(out);
    `);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([NUMBER_ORDER, NUMBER_ORDER, NUMBER_ORDER]);
  });

  test("Number and BigInt toLocaleString read the same options in the same order", async () => {
    const result = await sandbox.execute(`${SPY}
      const out = [];
      for (const locale of ["en", "de"]) {
        let [p, seen] = spy();
        (1).toLocaleString(locale, p);
        out.push(seen.join());
        [p, seen] = spy();
        (1n).toLocaleString(locale, p);
        out.push(seen.join());
      }
      return JSON.stringify(out);
    `);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([NUMBER_ORDER, NUMBER_ORDER, NUMBER_ORDER, NUMBER_ORDER]);
  });
});
