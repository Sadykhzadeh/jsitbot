import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The options an object with getters is asked for, in order, as Node 26.13 asks for them.
const DATE_ORDER =
  "localeMatcher,calendar,numberingSystem,hour12,hourCycle,timeZone,weekday,era,year,month,day,dayPeriod,hour,minute,second,fractionalSecondDigits,timeZoneName,formatMatcher,dateStyle,timeStyle";

describe("the order in which date options are read, checked against Node 26.13", () => {
  test("Intl.DateTimeFormat and the date methods read each option once, in Node's order, in every language", async () => {
    const result = await sandbox.execute(`
      const spy = () => { const seen = []; return [new Proxy({}, { get(t, k) { if (typeof k === "string") seen.push(k); return undefined; } }), seen]; };
      const out = [];
      for (const locale of ["en", "en-GB", "de", "ru"]) {
        let [p, seen] = spy();
        new Intl.DateTimeFormat(locale, p);
        out.push(seen.join());
        for (const method of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]) {
          [p, seen] = spy();
          new Date(0)[method](locale, p);
          out.push(seen.join());
        }
      }
      return JSON.stringify([...new Set(out)]);
    `);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([DATE_ORDER]);
  });
});
