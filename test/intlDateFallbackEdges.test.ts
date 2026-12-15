import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

const AT = `Date.UTC(2024, 0, 5, 13, 7, 9)`;
const fmt = (options: string) => `return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ${options} }).format(${AT})`;

// Each expected text is what node 24 gives for the same call.
describe("Intl.DateTimeFormat en-US, a 24-hour two-digit hour with seconds, checked against Node", () => {
  test("the seconds come first and the hour follows in a parenthetical", async () => {
    expect(await value(fmt(`hour: "2-digit", second: "numeric", hour12: false`))).toBe("9 (hour: 13)");
    expect(await value(fmt(`hour: "2-digit", second: "numeric", hourCycle: "h23"`))).toBe("9 (hour: 13)");
    expect(await value(fmt(`weekday: "short", hour: "2-digit", second: "numeric", hour12: false`))).toBe("Fri, 9 (hour: 13)");
    expect(await value(fmt(`year: "numeric", day: "numeric", hour: "2-digit", second: "numeric", hour12: false`))).toBe(
      "2024 (day: 5), 9 (hour: 13)",
    );
    expect(await value(fmt(`month: "numeric", day: "numeric", hour: "2-digit", second: "numeric", hour12: false`))).toBe(
      "1/5, 9 (hour: 13)",
    );
  });

  test("the other widths keep the hour first", async () => {
    expect(await value(fmt(`hour: "2-digit", second: "2-digit", hour12: false`))).toBe("13 (second: 9)");
    expect(await value(fmt(`hour: "numeric", second: "numeric", hour12: false`))).toBe("13 (second: 9)");
    expect(await value(fmt(`hour: "2-digit", second: "numeric", hour12: true`))).toBe("01 PM (second: 9)");
  });
});
