import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Each line is what Node 26.13 gives for the options, or "refused" where the sandbox does not write them in that language.
describe("a weekday with a year and a time in en-GB and en-DE, checked against Node 26.13", () => {
  test("writes the year and the weekday before the 24-hour time", async () => {
    const result = await sandbox.execute("const o=[];\nfor (const l of [\"en-GB\",\"en-DE\"]) for (const w of [\"short\",\"long\"]) for (const t of [{hour:\"numeric\"},{hour:\"2-digit\",minute:\"2-digit\"},{hour:\"numeric\",minute:\"numeric\",second:\"numeric\"},{minute:\"2-digit\",second:\"2-digit\"},{hour:\"numeric\",hourCycle:\"h23\"},{hour:\"numeric\",hour12:false,minute:\"numeric\"}]) for (const y of [\"numeric\"]) { const s={...t,weekday:w,year:y}; let r; try{ const f=new Intl.DateTimeFormat(l,{...s,timeZone:\"UTC\"}); r=[0,4,8,11].map(m=>f.format(Date.UTC(2024,m,5,15,4,7))).join(\"|\")+\" \"+JSON.stringify(f.formatToParts(Date.UTC(2024,8,5,9,4,7)).map(p=>p.type[0]+p.value))}catch(e){r=e.name+\": \"+e.message} o.push(l+\" \"+JSON.stringify(s)+\" \"+r)}\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "en-GB {\"hour\":\"numeric\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15|2024 Sun, 15|2024 Thu, 15|2024 Thu, 15 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\"]",
      "en-GB {\"hour\":\"2-digit\",\"minute\":\"2-digit\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15:04|2024 Sun, 15:04|2024 Thu, 15:04|2024 Thu, 15:04 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-GB {\"hour\":\"numeric\",\"minute\":\"numeric\",\"second\":\"numeric\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15:04:07|2024 Sun, 15:04:07|2024 Thu, 15:04:07|2024 Thu, 15:04:07 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\",\"l:\",\"m04\",\"l:\",\"s07\"]",
      "en-GB {\"minute\":\"2-digit\",\"second\":\"2-digit\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 04:07|2024 Sun, 04:07|2024 Thu, 04:07|2024 Thu, 04:07 [\"y2024\",\"l \",\"wThu\",\"l, \",\"m04\",\"l:\",\"s07\"]",
      "en-GB {\"hour\":\"numeric\",\"hourCycle\":\"h23\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15|2024 Sun, 15|2024 Thu, 15|2024 Thu, 15 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\"]",
      "en-GB {\"hour\":\"numeric\",\"hour12\":false,\"minute\":\"numeric\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15:04|2024 Sun, 15:04|2024 Thu, 15:04|2024 Thu, 15:04 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-GB {\"hour\":\"numeric\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15|2024 Sunday, 15|2024 Thursday, 15|2024 Thursday, 15 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\"]",
      "en-GB {\"hour\":\"2-digit\",\"minute\":\"2-digit\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15:04|2024 Sunday, 15:04|2024 Thursday, 15:04|2024 Thursday, 15:04 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-GB {\"hour\":\"numeric\",\"minute\":\"numeric\",\"second\":\"numeric\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15:04:07|2024 Sunday, 15:04:07|2024 Thursday, 15:04:07|2024 Thursday, 15:04:07 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\",\"l:\",\"m04\",\"l:\",\"s07\"]",
      "en-GB {\"minute\":\"2-digit\",\"second\":\"2-digit\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 04:07|2024 Sunday, 04:07|2024 Thursday, 04:07|2024 Thursday, 04:07 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"m04\",\"l:\",\"s07\"]",
      "en-GB {\"hour\":\"numeric\",\"hourCycle\":\"h23\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15|2024 Sunday, 15|2024 Thursday, 15|2024 Thursday, 15 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\"]",
      "en-GB {\"hour\":\"numeric\",\"hour12\":false,\"minute\":\"numeric\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15:04|2024 Sunday, 15:04|2024 Thursday, 15:04|2024 Thursday, 15:04 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-DE {\"hour\":\"numeric\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15|2024 Sun, 15|2024 Thu, 15|2024 Thu, 15 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\"]",
      "en-DE {\"hour\":\"2-digit\",\"minute\":\"2-digit\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15:04|2024 Sun, 15:04|2024 Thu, 15:04|2024 Thu, 15:04 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-DE {\"hour\":\"numeric\",\"minute\":\"numeric\",\"second\":\"numeric\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15:04:07|2024 Sun, 15:04:07|2024 Thu, 15:04:07|2024 Thu, 15:04:07 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\",\"l:\",\"m04\",\"l:\",\"s07\"]",
      "en-DE {\"minute\":\"2-digit\",\"second\":\"2-digit\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 04:07|2024 Sun, 04:07|2024 Thu, 04:07|2024 Thu, 04:07 [\"y2024\",\"l \",\"wThu\",\"l, \",\"m04\",\"l:\",\"s07\"]",
      "en-DE {\"hour\":\"numeric\",\"hourCycle\":\"h23\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15|2024 Sun, 15|2024 Thu, 15|2024 Thu, 15 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\"]",
      "en-DE {\"hour\":\"numeric\",\"hour12\":false,\"minute\":\"numeric\",\"weekday\":\"short\",\"year\":\"numeric\"} 2024 Fri, 15:04|2024 Sun, 15:04|2024 Thu, 15:04|2024 Thu, 15:04 [\"y2024\",\"l \",\"wThu\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-DE {\"hour\":\"numeric\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15|2024 Sunday, 15|2024 Thursday, 15|2024 Thursday, 15 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\"]",
      "en-DE {\"hour\":\"2-digit\",\"minute\":\"2-digit\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15:04|2024 Sunday, 15:04|2024 Thursday, 15:04|2024 Thursday, 15:04 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\",\"l:\",\"m04\"]",
      "en-DE {\"hour\":\"numeric\",\"minute\":\"numeric\",\"second\":\"numeric\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15:04:07|2024 Sunday, 15:04:07|2024 Thursday, 15:04:07|2024 Thursday, 15:04:07 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\",\"l:\",\"m04\",\"l:\",\"s07\"]",
      "en-DE {\"minute\":\"2-digit\",\"second\":\"2-digit\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 04:07|2024 Sunday, 04:07|2024 Thursday, 04:07|2024 Thursday, 04:07 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"m04\",\"l:\",\"s07\"]",
      "en-DE {\"hour\":\"numeric\",\"hourCycle\":\"h23\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15|2024 Sunday, 15|2024 Thursday, 15|2024 Thursday, 15 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\"]",
      "en-DE {\"hour\":\"numeric\",\"hour12\":false,\"minute\":\"numeric\",\"weekday\":\"long\",\"year\":\"numeric\"} 2024 Friday, 15:04|2024 Sunday, 15:04|2024 Thursday, 15:04|2024 Thursday, 15:04 [\"y2024\",\"l \",\"wThursday\",\"l, \",\"h09\",\"l:\",\"m04\"]"
    ]);
  });
});
