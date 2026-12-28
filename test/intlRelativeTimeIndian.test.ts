import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is what Node 26.13 writes.
describe("relative times in en-IN, checked against Node 26.13", () => {
  test("group the digits in lakhs and crores", async () => {
    const result = await sandbox.execute("const o=[]; for (const l of [\"en-IN\",\"en-US\"]) { const f=new Intl.RelativeTimeFormat(l); o.push([1234567,-123456.5,100000,99999,1000,-0.5].map(v=>f.format(v,\"day\")).join(\" | \")); o.push(f.formatToParts(-12345678,\"year\").map(p=>p.type+\":\"+p.value).join(\" \")); } return o.join(\"\\n\");");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "in 12,34,567 days | 1,23,456.5 days ago | in 1,00,000 days | in 99,999 days | in 1,000 days | 0.5 days ago",
      "integer:1 group:, integer:23 group:, integer:45 group:, integer:678 literal: years ago",
      "in 1,234,567 days | 123,456.5 days ago | in 100,000 days | in 99,999 days | in 1,000 days | 0.5 days ago",
      "integer:12 group:, integer:345 group:, integer:678 literal: years ago",
    ]);
  }, 30_000);
});
