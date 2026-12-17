import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is what Node 26.13 gives for a weekday and a year in English.
describe("a weekday with a year and no day, checked against Node 26.13", () => {
  test("writes a weekday beside a year and no day, with toLocaleString, as Node does", async () => {
    const result = await sandbox.execute("const o=[]; const d=new Date(-5e12);\nfor (const y of [\"numeric\",\"2-digit\"]) for (const w of [\"short\",\"long\",\"narrow\"]) for (const extra of [{}, {timeZoneName:\"long\"}, {timeZoneName:\"short\"}, {hour:\"numeric\"}, {hour:\"numeric\",minute:\"numeric\"}, {day:\"numeric\"}, {month:\"numeric\"}]) { const op={weekday:w,year:y,timeZone:\"UTC\",...extra}; let r; try{r=d.toLocaleString(\"en\",op)}catch(e){r=e.name} o.push(JSON.stringify(op)+\" => \"+r); }\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\"} => 1811 Tue",
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 1811 Tue, Coordinated Universal Time",
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 1811 Tue, UTC",
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 1811 Tue, 3 PM",
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"hour\":\"numeric\",\"minute\":\"numeric\"} => 1811 Tue, 3:06 PM",
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"day\":\"numeric\"} => 23 Tue 1811",
      "{\"weekday\":\"short\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"month\":\"numeric\"} => 7/1811 Tue",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\"} => 1811 Tuesday",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 1811 Tuesday, Coordinated Universal Time",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 1811 Tuesday, UTC",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 1811 Tuesday, 3 PM",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"hour\":\"numeric\",\"minute\":\"numeric\"} => 1811 Tuesday, 3:06 PM",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"day\":\"numeric\"} => 23 Tuesday 1811",
      "{\"weekday\":\"long\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"month\":\"numeric\"} => 7/1811 Tuesday",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\"} => 1811 T",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 1811 T, Coordinated Universal Time",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 1811 T, UTC",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 1811 T, 3 PM",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"hour\":\"numeric\",\"minute\":\"numeric\"} => 1811 T, 3:06 PM",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"day\":\"numeric\"} => 23 T 1811",
      "{\"weekday\":\"narrow\",\"year\":\"numeric\",\"timeZone\":\"UTC\",\"month\":\"numeric\"} => 7/1811 T",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => Tue 11",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => Tue 11, Coordinated Universal Time",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => Tue 11, UTC",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => Tue 11, 3 PM",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\",\"minute\":\"numeric\"} => Tue 11, 3:06 PM",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"day\":\"numeric\"} => 23 Tue 11",
      "{\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"month\":\"numeric\"} => 7/11 Tue",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 Tuesday",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 Tuesday, Coordinated Universal Time",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 Tuesday, UTC",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 Tuesday, 3 PM",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\",\"minute\":\"numeric\"} => 11 Tuesday, 3:06 PM",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"day\":\"numeric\"} => 23 Tuesday 11",
      "{\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"month\":\"numeric\"} => 7/11 Tuesday",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 T",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 T, Coordinated Universal Time",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 T, UTC",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 T, 3 PM",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\",\"minute\":\"numeric\"} => 11 T, 3:06 PM",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"day\":\"numeric\"} => 23 T 11",
      "{\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"month\":\"numeric\"} => 7/11 T"
    ]);
  });

  test("writes a weekday beside a year and no day, with the three methods, as Node does", async () => {
    const result = await sandbox.execute("const o=[]; const d=new Date(-5e12);\nfor (const m of [\"toLocaleTimeString\",\"toLocaleString\",\"toLocaleDateString\"]) for (const w of [\"short\",\"long\",\"narrow\"]) for (const extra of [{}, {timeZoneName:\"long\"}, {timeZoneName:\"short\"}, {hour:\"numeric\"}, {second:\"numeric\"}]) { const op={weekday:w,year:\"2-digit\",timeZone:\"UTC\",...extra}; let r; try{r=d[m](\"en\",op)}catch(e){r=e.name} o.push(m+\" \"+JSON.stringify(op)+\" => \"+r); }\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "toLocaleTimeString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => Tue 11, 3:06:40 PM",
      "toLocaleTimeString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => Tue 11, 3:06:40 PM Coordinated Universal Time",
      "toLocaleTimeString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => Tue 11, 3:06:40 PM UTC",
      "toLocaleTimeString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => Tue 11, 3 PM",
      "toLocaleTimeString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => Tue 11, 40",
      "toLocaleTimeString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 Tuesday, 3:06:40 PM",
      "toLocaleTimeString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 Tuesday, 3:06:40 PM Coordinated Universal Time",
      "toLocaleTimeString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 Tuesday, 3:06:40 PM UTC",
      "toLocaleTimeString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 Tuesday, 3 PM",
      "toLocaleTimeString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => 11 Tuesday, 40",
      "toLocaleTimeString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 T, 3:06:40 PM",
      "toLocaleTimeString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 T, 3:06:40 PM Coordinated Universal Time",
      "toLocaleTimeString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 T, 3:06:40 PM UTC",
      "toLocaleTimeString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 T, 3 PM",
      "toLocaleTimeString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => 11 T, 40",
      "toLocaleString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => Tue 11",
      "toLocaleString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => Tue 11, Coordinated Universal Time",
      "toLocaleString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => Tue 11, UTC",
      "toLocaleString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => Tue 11, 3 PM",
      "toLocaleString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => Tue 11, 40",
      "toLocaleString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 Tuesday",
      "toLocaleString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 Tuesday, Coordinated Universal Time",
      "toLocaleString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 Tuesday, UTC",
      "toLocaleString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 Tuesday, 3 PM",
      "toLocaleString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => 11 Tuesday, 40",
      "toLocaleString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 T",
      "toLocaleString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 T, Coordinated Universal Time",
      "toLocaleString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 T, UTC",
      "toLocaleString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 T, 3 PM",
      "toLocaleString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => 11 T, 40",
      "toLocaleDateString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => Tue 11",
      "toLocaleDateString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => Tue 11, Coordinated Universal Time",
      "toLocaleDateString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => Tue 11, UTC",
      "toLocaleDateString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => Tue 11, 3 PM",
      "toLocaleDateString {\"weekday\":\"short\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => Tue 11, 40",
      "toLocaleDateString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 Tuesday",
      "toLocaleDateString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 Tuesday, Coordinated Universal Time",
      "toLocaleDateString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 Tuesday, UTC",
      "toLocaleDateString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 Tuesday, 3 PM",
      "toLocaleDateString {\"weekday\":\"long\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => 11 Tuesday, 40",
      "toLocaleDateString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\"} => 11 T",
      "toLocaleDateString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"long\"} => 11 T, Coordinated Universal Time",
      "toLocaleDateString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"timeZoneName\":\"short\"} => 11 T, UTC",
      "toLocaleDateString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"hour\":\"numeric\"} => 11 T, 3 PM",
      "toLocaleDateString {\"weekday\":\"narrow\",\"year\":\"2-digit\",\"timeZone\":\"UTC\",\"second\":\"numeric\"} => 11 T, 40"
    ]);
  });
});
