import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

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

describe("Intl.DateTimeFormat en-US, a weekday with a month and no day or year, checked against Node", () => {
  test("a narrow month with a weekday is written as Node writes it", async () => {
    expect(await value(fmt(`weekday: "short", month: "narrow"`))).toBe("Fri (month: J)");
    expect(await value(fmt(`weekday: "long", month: "narrow"`))).toBe("Friday (month: J)");
    expect(await value(fmt(`weekday: "narrow", month: "narrow"`))).toBe("J F");
    expect(await value(fmt(`weekday: "short", month: "narrow", hour: "numeric", hour12: false`))).toBe("Fri (month: J), 13");
  });

  test("a narrow or two-digit weekday with a month puts the month first, or in a parenthetical as Node does", async () => {
    expect(await value(fmt(`weekday: "narrow", month: "long"`))).toBe("January F");
    expect(await value(fmt(`weekday: "narrow", month: "2-digit"`))).toBe("01 F");
    expect(await value(fmt(`weekday: "short", month: "long", hour: "numeric", hour12: false`))).toBe("Fri (month: January) at 13");
    expect(await value(fmt(`weekday: "long", month: "2-digit"`))).toBe("01 Friday");
  });
});

describe("Intl.DateTimeFormat en-US, a weekday with an hour and no minute, checked against Node", () => {
  test("a 24-hour hour follows the weekday after a comma, a 12-hour hour after a space", async () => {
    expect(await value(fmt(`weekday: "short", hour: "numeric", hour12: false`))).toBe("Fri, 13");
    expect(await value(fmt(`weekday: "long", hour: "2-digit", hour12: false`))).toBe("Friday, 13");
    expect(await value(fmt(`weekday: "short", hour: "numeric", hour12: true`))).toBe("Fri 1 PM");
    expect(await value(fmt(`weekday: "short", hour: "numeric", hour12: false, minute: "numeric"`))).toBe("Fri 13:07");
  });
});

describe("Intl.DateTimeFormat formatToParts, adjacent literals joined as Node joins them", () => {
  test("a parenthetical and the glue after it are one literal part", async () => {
    expect(await value(`return JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric", day: "numeric", minute: "numeric" }).formatToParts(${AT}))`)).toBe(
      `[{"type":"year","value":"2024"},{"type":"literal","value":" (day: "},{"type":"day","value":"5"},{"type":"literal","value":"), "},{"type":"minute","value":"7"}]`,
    );
  });
});
