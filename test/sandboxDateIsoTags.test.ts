import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Every expected value is what Node 26.13 gives for the same call.
describe("the year-month-day dates of en-CA and Swedish", () => {
  test("toLocaleDateString writes the date as 2024-03-05, the usual way to get an ISO date", async () => {
    const result = await sandbox.execute(`
      const d = new Date(Date.UTC(2024, 2, 5, 15, 7, 9));
      const o = { timeZone: "UTC" };
      JSON.stringify([d.toLocaleDateString("sv-SE", o), d.toLocaleDateString("sv", o), d.toLocaleDateString("en-CA", o), d.toLocaleDateString(["sv-SE"], o), d.toLocaleDateString("SV-se", o),
        d.toLocaleDateString("en-CA", { ...o, year: "numeric", month: "2-digit", day: "2-digit" }), d.toLocaleDateString("sv-SE", { ...o, year: "numeric", month: "numeric", day: "numeric" })]);
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(Array(7).fill("2024-03-05")));
  });

  test("the date follows the time zone, and a year before 1000 has no padding", async () => {
    const result = await sandbox.execute(`
      const y5 = new Date(0);
      y5.setUTCFullYear(5, 2, 5);
      JSON.stringify([new Date(Date.UTC(2024, 2, 5, 23, 7, 9)).toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" }), y5.toLocaleDateString("sv-SE", { timeZone: "UTC" }), new Date(NaN).toLocaleDateString("sv-SE")]);
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["2024-03-06", "5-03-05", "Invalid Date"]));
  });

  test("Swedish toLocaleString and toLocaleTimeString write a 24-hour clock", async () => {
    const result = await sandbox.execute(`
      const d = new Date(Date.UTC(2024, 2, 5, 15, 7, 9));
      JSON.stringify([d.toLocaleString("sv-SE", { timeZone: "UTC" }), d.toLocaleString("sv", { timeZone: "UTC" }), d.toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" }),
        new Date(Date.UTC(2024, 2, 5, 0, 7, 9)).toLocaleTimeString("sv-SE", { timeZone: "UTC" })]);
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["2024-03-05 15:07:09", "2024-03-05 15:07:09", "2024-03-06 00:07:09", "00:07:09"]));
  });

  test("Intl.DateTimeFormat writes the same, with the parts", async () => {
    const result = await sandbox.execute(`
      const d = new Date(Date.UTC(2024, 2, 5, 15, 7, 9));
      JSON.stringify([new Intl.DateTimeFormat("sv-SE", { timeZone: "UTC" }).format(d), new Intl.DateTimeFormat("en-CA", { timeZone: "UTC" }).format(d),
        new Intl.DateTimeFormat("sv-SE", { timeZone: "UTC" }).formatToParts(d).map((p) => p.type + ":" + p.value).join("|")]);
    `);
    expect(result.ok ? result.result : result.error).toBe(JSON.stringify(["2024-03-05", "2024-03-05", "year:2024|literal:-|month:03|literal:-|day:05"]));
  });
});
