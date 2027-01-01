import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

// What Node 26.13 writes for 1 January 2024 with, in turn, 8 January, 9 February and 1 April 2025.
describe("date ranges that cross a month or a year the dates do not show", () => {
  const cases: Array<[string, string]> = [
    ['{ month: "numeric", day: "numeric" }', "1/1\u2009–\u20091/8 | 1/1\u2009–\u20092/9 | 1/1/2024\u2009–\u20094/1/2025"],
    ['{ day: "numeric" }', "1\u2009–\u20098 | 1/1\u2009–\u20092/9 | 1/1/2024\u2009–\u20094/1/2025"],
    ['{ month: "numeric" }', "1 | 1\u2009–\u20092 | 1\u2009–\u20094"],
    ['{ year: "numeric" }', "2024 | 2024 | 2024\u2009–\u20092025"],
    ['{ weekday: "short" }', "Mon\u2009–\u2009Mon | Mon\u2009–\u2009Fri | Mon\u2009–\u2009Tue"],
    ['{ year: "numeric", month: "numeric" }', "1/2024 | 1/2024\u2009–\u20092/2024 | 1/2024\u2009–\u20094/2025"],
  ];

  for (const [options, expected] of cases) {
    test(options, async () => {
      expect(
        await value(`const f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...${options} });
          [Date.UTC(2024, 0, 8), Date.UTC(2024, 1, 9), Date.UTC(2025, 3, 1)].map((end) => f.formatRange(Date.UTC(2024, 0, 1), end)).join(" | ")`),
      ).toBe(expected);
    }, 30_000);
  }

  test("the year and the month are counted in the time zone of the format", async () => {
    expect(
      await value(`new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" }).formatRange(Date.UTC(2024, 11, 31, 1), Date.UTC(2024, 11, 31, 20))`),
    ).toBe("12/31/2024\u2009–\u20091/1/2025");
  }, 30_000);
});
