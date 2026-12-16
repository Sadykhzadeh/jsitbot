import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Each line is what Node 26.13 gives for the options, or "refused" where the sandbox does not write them in that language.
describe("the display of hours, minutes and seconds in the digital style, checked against Node 26.13", () => {
  test("shows each unit that is always shown or not zero, and the minutes between hours and seconds", async () => {
    const result = await sandbox.execute("const o=[];const D=[\"auto\",\"always\"];\nfor (const h of D) for (const m of D) for (const s of D) {\n  const f=new Intl.DurationFormat(\"en\",{style:\"digital\",hoursDisplay:h,minutesDisplay:m,secondsDisplay:s});\n  const row=[];\n  for (const hv of [0,1]) for (const mv of [0,2]) for (const sv of [0,3]) row.push(f.format({hours:hv,minutes:mv,seconds:sv})||\"<empty>\");\n  o.push(h+\" \"+m+\" \"+s+\": \"+row.join(\" | \"));\n}\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "auto auto auto: <empty> | 03 | 02 | 02:03 | 1 | 1:00:03 | 1:02 | 1:02:03",
      "auto auto always: 00 | 03 | 02:00 | 02:03 | 1:00:00 | 1:00:03 | 1:02:00 | 1:02:03",
      "auto always auto: 00 | 00:03 | 02 | 02:03 | 1:00 | 1:00:03 | 1:02 | 1:02:03",
      "auto always always: 00:00 | 00:03 | 02:00 | 02:03 | 1:00:00 | 1:00:03 | 1:02:00 | 1:02:03",
      "always auto auto: 0 | 0:00:03 | 0:02 | 0:02:03 | 1 | 1:00:03 | 1:02 | 1:02:03",
      "always auto always: 0:00:00 | 0:00:03 | 0:02:00 | 0:02:03 | 1:00:00 | 1:00:03 | 1:02:00 | 1:02:03",
      "always always auto: 0:00 | 0:00:03 | 0:02 | 0:02:03 | 1:00 | 1:00:03 | 1:02 | 1:02:03",
      "always always always: 0:00:00 | 0:00:03 | 0:02:00 | 0:02:03 | 1:00:00 | 1:00:03 | 1:02:00 | 1:02:03"
    ]);
  });
});
