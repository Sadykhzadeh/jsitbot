import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is what Node 26.13 gives for a weekday with a month and no day or year, which it writes with the month in
// parentheses: the hour, the minute, the second and the hour cycle it resolves, and the text for 13:07:09 on the fifth of
// January 2024. It resolves an hour and a minute whether they were asked for or not.
test("resolves an hour and a minute for a weekday with a month and no day or year in English, as Node does", async () => {
  const result = await sandbox.execute(`
    const out = [];
    const R = (f) => { try { return f(); } catch (e) { return e.name; } };
    for (const w of ["short", "long"]) for (const m of ["2-digit", "narrow", "long", "numeric", "short"]) for (const t of [{hour:"numeric"}, {minute:"numeric"}, {hour:"numeric",minute:"2-digit"}, {second:"numeric"}, {hour:"2-digit"}, {hour:"numeric",second:"numeric"}, {}]) for (const extra of [{}, {hour12:false}]) {
      const o = { timeZone: "UTC", weekday: w, month: m, ...t, ...extra };
      if (!(w === "short" ? m === "2-digit" || m === "long" || m === "narrow" : m === "narrow")) continue;
      out.push(JSON.stringify(o) + " => " + R(() => { const f = new Intl.DateTimeFormat("en-US", o); const r = f.resolvedOptions(); return [r.hour, r.minute, r.second, r.hourCycle, f.format(new Date(Date.UTC(2024,0,5,13,7,9))), Object.keys(r).join(",")].join("|"); }));
    }
    return out.join("\\n");
  `);
  expect(result.ok ? result.result.split("\n") : result.error).toEqual([
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"numeric\"} => numeric|numeric||h12|Fri (month: 01), 1 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"numeric\",\"hour12\":false} => 2-digit|numeric||h23|Fri (month: 01), 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"minute\":\"numeric\"} => numeric|numeric|||Fri (month: 01), 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"minute\":\"numeric\",\"hour12\":false} => numeric|numeric|||Fri (month: 01), 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"numeric\",\"minute\":\"2-digit\"} => numeric|2-digit||h12|Fri (month: 01), 1:07 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"numeric\",\"minute\":\"2-digit\",\"hour12\":false} => 2-digit|2-digit||h23|Fri (month: 01), 13:07|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"second\":\"numeric\"} => numeric|numeric|numeric||Fri (month: 01), 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"second\":\"numeric\",\"hour12\":false} => numeric|numeric|numeric||Fri (month: 01), 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"2-digit\"} => 2-digit|numeric||h12|Fri (month: 01), 01 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"2-digit\",\"hour12\":false} => 2-digit|numeric||h23|Fri (month: 01), 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"numeric\",\"second\":\"numeric\"} => numeric|numeric|numeric|h12|Fri (month: 01), 1 PM (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour\":\"numeric\",\"second\":\"numeric\",\"hour12\":false} => 2-digit|numeric|numeric|h23|Fri (month: 01), 13 (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\"} => numeric|numeric|||Fri (month: 01)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"2-digit\",\"hour12\":false} => numeric|numeric|||Fri (month: 01)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"numeric\"} => numeric|numeric||h12|Fri (month: J), 1 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"numeric\",\"hour12\":false} => 2-digit|numeric||h23|Fri (month: J), 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"minute\":\"numeric\"} => numeric|numeric|||Fri (month: J), 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"minute\":\"numeric\",\"hour12\":false} => numeric|numeric|||Fri (month: J), 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"numeric\",\"minute\":\"2-digit\"} => numeric|2-digit||h12|Fri (month: J), 1:07 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"numeric\",\"minute\":\"2-digit\",\"hour12\":false} => 2-digit|2-digit||h23|Fri (month: J), 13:07|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"second\":\"numeric\"} => numeric|numeric|numeric||Fri (month: J), 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"second\":\"numeric\",\"hour12\":false} => numeric|numeric|numeric||Fri (month: J), 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"2-digit\"} => 2-digit|numeric||h12|Fri (month: J), 01 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"2-digit\",\"hour12\":false} => 2-digit|numeric||h23|Fri (month: J), 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"numeric\",\"second\":\"numeric\"} => numeric|numeric|numeric|h12|Fri (month: J), 1 PM (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour\":\"numeric\",\"second\":\"numeric\",\"hour12\":false} => 2-digit|numeric|numeric|h23|Fri (month: J), 13 (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\"} => numeric|numeric|||Fri (month: J)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"narrow\",\"hour12\":false} => numeric|numeric|||Fri (month: J)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"numeric\"} => numeric|numeric||h12|Fri (month: January) at 1 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"numeric\",\"hour12\":false} => 2-digit|numeric||h23|Fri (month: January) at 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"minute\":\"numeric\"} => numeric|numeric|||Fri (month: January) at 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"minute\":\"numeric\",\"hour12\":false} => numeric|numeric|||Fri (month: January) at 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"numeric\",\"minute\":\"2-digit\"} => numeric|2-digit||h12|Fri (month: January) at 1:07 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"numeric\",\"minute\":\"2-digit\",\"hour12\":false} => 2-digit|2-digit||h23|Fri (month: January) at 13:07|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"second\":\"numeric\"} => numeric|numeric|numeric||Fri (month: January) at 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"second\":\"numeric\",\"hour12\":false} => numeric|numeric|numeric||Fri (month: January) at 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"2-digit\"} => 2-digit|numeric||h12|Fri (month: January) at 01 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"2-digit\",\"hour12\":false} => 2-digit|numeric||h23|Fri (month: January) at 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"numeric\",\"second\":\"numeric\"} => numeric|numeric|numeric|h12|Fri (month: January) at 1 PM (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour\":\"numeric\",\"second\":\"numeric\",\"hour12\":false} => 2-digit|numeric|numeric|h23|Fri (month: January) at 13 (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\"} => numeric|numeric|||Fri (month: January)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"short\",\"month\":\"long\",\"hour12\":false} => numeric|numeric|||Fri (month: January)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"numeric\"} => numeric|numeric||h12|Friday (month: J), 1 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"numeric\",\"hour12\":false} => 2-digit|numeric||h23|Friday (month: J), 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"minute\":\"numeric\"} => numeric|numeric|||Friday (month: J), 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"minute\":\"numeric\",\"hour12\":false} => numeric|numeric|||Friday (month: J), 7|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"numeric\",\"minute\":\"2-digit\"} => numeric|2-digit||h12|Friday (month: J), 1:07 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"numeric\",\"minute\":\"2-digit\",\"hour12\":false} => 2-digit|2-digit||h23|Friday (month: J), 13:07|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"second\":\"numeric\"} => numeric|numeric|numeric||Friday (month: J), 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"second\":\"numeric\",\"hour12\":false} => numeric|numeric|numeric||Friday (month: J), 9|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"2-digit\"} => 2-digit|numeric||h12|Friday (month: J), 01 PM|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"2-digit\",\"hour12\":false} => 2-digit|numeric||h23|Friday (month: J), 13|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"numeric\",\"second\":\"numeric\"} => numeric|numeric|numeric|h12|Friday (month: J), 1 PM (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour\":\"numeric\",\"second\":\"numeric\",\"hour12\":false} => 2-digit|numeric|numeric|h23|Friday (month: J), 13 (second: 9)|locale,calendar,numberingSystem,timeZone,hourCycle,hour12,weekday,month,day,hour,minute,second",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\"} => numeric|numeric|||Friday (month: J)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
    "{\"timeZone\":\"UTC\",\"weekday\":\"long\",\"month\":\"narrow\",\"hour12\":false} => numeric|numeric|||Friday (month: J)|locale,calendar,numberingSystem,timeZone,weekday,month,hour,minute",
  ]);
});
