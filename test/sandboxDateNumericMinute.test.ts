import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// The expected text is what Node 26 prints for the same program.
const program = "const d = new Date(Date.UTC(2024, 2, 5, 5, 7, 9));\nfor (const l of [\"ru\", \"uk\", \"az\", \"tr\", \"de\", \"fr\", \"es\"]) {\n  const show = (o) => { const f = new Intl.DateTimeFormat(l, { timeZone: \"UTC\", ...o }); const r = f.resolvedOptions(); return f.format(d) + \" [\" + [r.hour, r.minute, r.second].join() + \"]\"; };\n  console.log(show({ hour: \"numeric\", minute: \"numeric\" }), \"|\", show({ hour: \"numeric\", minute: \"2-digit\", second: \"numeric\" }), \"|\", show({ hour: \"numeric\", minute: \"2-digit\" }));\n  console.log(d.toLocaleString(l, { timeZone: \"UTC\", month: \"long\", day: \"numeric\", hour: \"numeric\", minute: \"numeric\", second: \"numeric\" }));\n}\n";
const expected = "05:07 [2-digit,2-digit,] | 05:07:09 [2-digit,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5 марта в 05:07:09\n05:07 [2-digit,2-digit,] | 05:07:09 [2-digit,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5 березня о 05:07:09\n05:07 [2-digit,2-digit,] | 05:07:09 [2-digit,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5 mart/05:07:09\n05:07 [2-digit,2-digit,] | 05:07:09 [2-digit,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5 Mart 05:07:09\n05:07 [2-digit,2-digit,] | 05:07:09 [2-digit,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5. März um 05:07:09\n05:07 [2-digit,2-digit,] | 05:07:09 [2-digit,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5 mars à 05:07:09\n5:07 [numeric,2-digit,] | 5:07:09 [numeric,2-digit,2-digit] | 5:07 [numeric,2-digit,]\n5 de marzo a las 5:07:09";

test("a time with a numeric minute or second is written in the other languages, as Node writes it", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(program + "\nreturn 1");

  expect(result.ok ? "" : result.error).toBe("");
  expect(result.logs.join("\n")).toBe(expected);
}, 30_000);
