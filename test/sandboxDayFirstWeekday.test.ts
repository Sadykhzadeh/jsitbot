import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("en-DE, a weekday with a day and no month, checked against Node", () => {
  const cases: [string, string, string][] = [
    ['{ weekday: "long", day: "numeric" }', "Tuesday 5", "Tuesday 5"],
    ['{ weekday: "short", day: "numeric" }', "Tue 5", "Tue 5"],
    ['{ weekday: "long", day: "numeric", year: "numeric" }', "Tuesday 5 2024", "Tuesday 5 2024"],
    ['{ weekday: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "numeric" }', "Tuesday 5 2024, 07:04", "Tuesday 5 2024, 07:04"],
  ];

  for (const [options, gb, de] of cases) {
    test(options, async () => {
      for (const [tag, expected] of [["en-GB", gb], ["en-DE", de]]) {
        expect(await value(`return new Date(Date.UTC(2024, 2, 5, 7, 4, 9)).toLocaleString("${tag}", { timeZone: "UTC", ...${options} })`)).toBe(expected);
      }
    });
  }
});
