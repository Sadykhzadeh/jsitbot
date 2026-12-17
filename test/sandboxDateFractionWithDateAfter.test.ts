import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node 26.13 writes the fraction after the date fields that ICU places as a parenthetical or after the month.
test("fractionalSecondDigits is written after a year and day, a two-digit year with a weekday, or a weekday with a month", async () => {
  const result = await sandbox.execute(`
    const d = new Date(Date.UTC(2024, 0, 5, 13, 7, 9, 45));
    const sets = [{ year: "numeric", day: "numeric" }, { year: "2-digit", day: "numeric" }, { year: "2-digit", weekday: "long" }, { weekday: "long", month: "long" }, { weekday: "short", month: "2-digit" }];
    const out = [];
    for (const s of sets) for (const f of [1, 3]) {
      const o = { timeZone: "UTC", fractionalSecondDigits: f, ...s };
      out.push(d.toLocaleString("en-US", o) + " | " + new Intl.DateTimeFormat("en-US", o).format(d));
    }
    return out.join("\\n");
  `);
  expect(result.ok ? result.result.split("\n") : result.error).toEqual([
    "2024 (day: 5), 0 | 2024 (day: 5), 0",
    "2024 (day: 5), 045 | 2024 (day: 5), 045",
    "5 24, 0 | 5 24, 0",
    "5 24, 045 | 5 24, 045",
    "24 Friday, 0 | 24 Friday, 0",
    "24 Friday, 045 | 24 Friday, 045",
    "January Friday at 0 | January Friday at 0",
    "January Friday at 045 | January Friday at 045",
    "Fri (month: 01), 0 | Fri (month: 01), 0",
    "Fri (month: 01), 045 | Fri (month: 01), 045",
  ]);
});
