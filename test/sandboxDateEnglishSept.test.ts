import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Each line is what Node 26.13 gives for the options, or "refused" where the sandbox does not write them in that language.
describe("the short September of the day-first English dates, checked against Node 26.13", () => {
  test("writes Sept for a short September in en-GB and en-DE", async () => {
    const result = await sandbox.execute("const o=[];\nfor (const l of [\"en-GB\",\"en-DE\"]) for (const opt of [{month:\"short\"},{month:\"short\",day:\"numeric\",hour:\"numeric\"},{dateStyle:\"medium\",timeStyle:\"short\"},{dateStyle:\"medium\"},{weekday:\"long\",month:\"short\",year:\"numeric\",day:\"2-digit\"},{month:\"short\",year:\"numeric\"},{month:\"long\"},{dateStyle:\"long\"}]) { const f=new Intl.DateTimeFormat(l,{...opt,timeZone:\"UTC\"}); for (const m of [7,8,9]) o.push(l+\" \"+JSON.stringify(opt)+\" \"+f.format(Date.UTC(2024,m,5,13,4))+\" \"+JSON.stringify(f.formatToParts(Date.UTC(2024,m,5,13,4)).map(p=>p.value)));}\no.push(new Date(Date.UTC(2024,8,5)).toLocaleDateString(\"en-GB\",{month:\"short\",day:\"numeric\",timeZone:\"UTC\"}));\no.push(new Date(Date.UTC(2024,8,5)).toLocaleString(\"en-GB\",{dateStyle:\"medium\",timeZone:\"UTC\"}));\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "en-GB {\"month\":\"short\"} Aug [\"Aug\"]",
      "en-GB {\"month\":\"short\"} Sept [\"Sept\"]",
      "en-GB {\"month\":\"short\"} Oct [\"Oct\"]",
      "en-GB {\"month\":\"short\",\"day\":\"numeric\",\"hour\":\"numeric\"} 5 Aug, 13 [\"5\",\" \",\"Aug\",\", \",\"13\"]",
      "en-GB {\"month\":\"short\",\"day\":\"numeric\",\"hour\":\"numeric\"} 5 Sept, 13 [\"5\",\" \",\"Sept\",\", \",\"13\"]",
      "en-GB {\"month\":\"short\",\"day\":\"numeric\",\"hour\":\"numeric\"} 5 Oct, 13 [\"5\",\" \",\"Oct\",\", \",\"13\"]",
      "en-GB {\"dateStyle\":\"medium\",\"timeStyle\":\"short\"} 5 Aug 2024, 13:04 [\"5\",\" \",\"Aug\",\" \",\"2024\",\", \",\"13\",\":\",\"04\"]",
      "en-GB {\"dateStyle\":\"medium\",\"timeStyle\":\"short\"} 5 Sept 2024, 13:04 [\"5\",\" \",\"Sept\",\" \",\"2024\",\", \",\"13\",\":\",\"04\"]",
      "en-GB {\"dateStyle\":\"medium\",\"timeStyle\":\"short\"} 5 Oct 2024, 13:04 [\"5\",\" \",\"Oct\",\" \",\"2024\",\", \",\"13\",\":\",\"04\"]",
      "en-GB {\"dateStyle\":\"medium\"} 5 Aug 2024 [\"5\",\" \",\"Aug\",\" \",\"2024\"]",
      "en-GB {\"dateStyle\":\"medium\"} 5 Sept 2024 [\"5\",\" \",\"Sept\",\" \",\"2024\"]",
      "en-GB {\"dateStyle\":\"medium\"} 5 Oct 2024 [\"5\",\" \",\"Oct\",\" \",\"2024\"]",
      "en-GB {\"weekday\":\"long\",\"month\":\"short\",\"year\":\"numeric\",\"day\":\"2-digit\"} Monday, 05 Aug 2024 [\"Monday\",\", \",\"05\",\" \",\"Aug\",\" \",\"2024\"]",
      "en-GB {\"weekday\":\"long\",\"month\":\"short\",\"year\":\"numeric\",\"day\":\"2-digit\"} Thursday, 05 Sept 2024 [\"Thursday\",\", \",\"05\",\" \",\"Sept\",\" \",\"2024\"]",
      "en-GB {\"weekday\":\"long\",\"month\":\"short\",\"year\":\"numeric\",\"day\":\"2-digit\"} Saturday, 05 Oct 2024 [\"Saturday\",\", \",\"05\",\" \",\"Oct\",\" \",\"2024\"]",
      "en-GB {\"month\":\"short\",\"year\":\"numeric\"} Aug 2024 [\"Aug\",\" \",\"2024\"]",
      "en-GB {\"month\":\"short\",\"year\":\"numeric\"} Sept 2024 [\"Sept\",\" \",\"2024\"]",
      "en-GB {\"month\":\"short\",\"year\":\"numeric\"} Oct 2024 [\"Oct\",\" \",\"2024\"]",
      "en-GB {\"month\":\"long\"} August [\"August\"]",
      "en-GB {\"month\":\"long\"} September [\"September\"]",
      "en-GB {\"month\":\"long\"} October [\"October\"]",
      "en-GB {\"dateStyle\":\"long\"} 5 August 2024 [\"5\",\" \",\"August\",\" \",\"2024\"]",
      "en-GB {\"dateStyle\":\"long\"} 5 September 2024 [\"5\",\" \",\"September\",\" \",\"2024\"]",
      "en-GB {\"dateStyle\":\"long\"} 5 October 2024 [\"5\",\" \",\"October\",\" \",\"2024\"]",
      "en-DE {\"month\":\"short\"} Aug [\"Aug\"]",
      "en-DE {\"month\":\"short\"} Sept [\"Sept\"]",
      "en-DE {\"month\":\"short\"} Oct [\"Oct\"]",
      "en-DE {\"month\":\"short\",\"day\":\"numeric\",\"hour\":\"numeric\"} 5 Aug, 13 [\"5\",\" \",\"Aug\",\", \",\"13\"]",
      "en-DE {\"month\":\"short\",\"day\":\"numeric\",\"hour\":\"numeric\"} 5 Sept, 13 [\"5\",\" \",\"Sept\",\", \",\"13\"]",
      "en-DE {\"month\":\"short\",\"day\":\"numeric\",\"hour\":\"numeric\"} 5 Oct, 13 [\"5\",\" \",\"Oct\",\", \",\"13\"]",
      "en-DE {\"dateStyle\":\"medium\",\"timeStyle\":\"short\"} 5 Aug 2024, 13:04 [\"5\",\" \",\"Aug\",\" \",\"2024\",\", \",\"13\",\":\",\"04\"]",
      "en-DE {\"dateStyle\":\"medium\",\"timeStyle\":\"short\"} 5 Sept 2024, 13:04 [\"5\",\" \",\"Sept\",\" \",\"2024\",\", \",\"13\",\":\",\"04\"]",
      "en-DE {\"dateStyle\":\"medium\",\"timeStyle\":\"short\"} 5 Oct 2024, 13:04 [\"5\",\" \",\"Oct\",\" \",\"2024\",\", \",\"13\",\":\",\"04\"]",
      "en-DE {\"dateStyle\":\"medium\"} 5 Aug 2024 [\"5\",\" \",\"Aug\",\" \",\"2024\"]",
      "en-DE {\"dateStyle\":\"medium\"} 5 Sept 2024 [\"5\",\" \",\"Sept\",\" \",\"2024\"]",
      "en-DE {\"dateStyle\":\"medium\"} 5 Oct 2024 [\"5\",\" \",\"Oct\",\" \",\"2024\"]",
      "en-DE {\"weekday\":\"long\",\"month\":\"short\",\"year\":\"numeric\",\"day\":\"2-digit\"} Monday, 05 Aug 2024 [\"Monday\",\", \",\"05\",\" \",\"Aug\",\" \",\"2024\"]",
      "en-DE {\"weekday\":\"long\",\"month\":\"short\",\"year\":\"numeric\",\"day\":\"2-digit\"} Thursday, 05 Sept 2024 [\"Thursday\",\", \",\"05\",\" \",\"Sept\",\" \",\"2024\"]",
      "en-DE {\"weekday\":\"long\",\"month\":\"short\",\"year\":\"numeric\",\"day\":\"2-digit\"} Saturday, 05 Oct 2024 [\"Saturday\",\", \",\"05\",\" \",\"Oct\",\" \",\"2024\"]",
      "en-DE {\"month\":\"short\",\"year\":\"numeric\"} Aug 2024 [\"Aug\",\" \",\"2024\"]",
      "en-DE {\"month\":\"short\",\"year\":\"numeric\"} Sept 2024 [\"Sept\",\" \",\"2024\"]",
      "en-DE {\"month\":\"short\",\"year\":\"numeric\"} Oct 2024 [\"Oct\",\" \",\"2024\"]",
      "en-DE {\"month\":\"long\"} August [\"August\"]",
      "en-DE {\"month\":\"long\"} September [\"September\"]",
      "en-DE {\"month\":\"long\"} October [\"October\"]",
      "en-DE {\"dateStyle\":\"long\"} 5 August 2024 [\"5\",\" \",\"August\",\" \",\"2024\"]",
      "en-DE {\"dateStyle\":\"long\"} 5 September 2024 [\"5\",\" \",\"September\",\" \",\"2024\"]",
      "en-DE {\"dateStyle\":\"long\"} 5 October 2024 [\"5\",\" \",\"October\",\" \",\"2024\"]",
      "5 Sept",
      "5 Sept 2024"
    ]);
  });
});
