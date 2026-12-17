import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is what Node 26.13 gives for a call with the Gregorian calendar asked for by name.
describe("the calendar option of dates, checked against Node 26.13", () => {
  test("writes the Gregorian calendar as the default and checks it against styles and fields as Node does", async () => {
    const result = await sandbox.execute("const out = [];\nconst d = new Date(1700000000000);\nconst calls = [\n [\"en-US\", {calendar:\"gregory\", dateStyle:\"short\"}], [\"en-US\", {calendar:\"gregory\", hour:\"numeric\"}], [\"en-GB\", {calendar:\"gregory\", numberingSystem:\"latn\"}], [\"en\", {calendar:\"gregory\", month:\"numeric\"}],\n [\"en-US\", {timeStyle:\"full\", weekday:\"short\", calendar:\"gregory\"}], [\"en-US\", {dateStyle:\"short\", hour:\"numeric\", numberingSystem:\"latn\"}], [\"en\", {calendar:\"gregory\", timeStyle:\"short\", year:\"numeric\"}],\n [\"en\", {calendar:\"foo123\", dateStyle:\"medium\"}], [\"en\", {calendar:\"x\"}], [\"en-GB\", {calendar:\"gregory\", hour:\"2-digit\", minute:\"2-digit\"}],\n];\nfor (const [l,o] of calls) {\n  const base = {timeZone:\"UTC\", ...o};\n  for (const f of [() => new Intl.DateTimeFormat(l, base).format(d), () => d.toLocaleString(l, base), () => d.toLocaleDateString(l, base), () => d.toLocaleTimeString(l, base)]) { let r; try { r = f(); } catch (e) { r = e.name + \": \" + e.message; } out.push(l + \" \" + JSON.stringify(o) + \" => \" + r); }\n}\nreturn out.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "en-US {\"calendar\":\"gregory\",\"dateStyle\":\"short\"} => 11/14/23",
      "en-US {\"calendar\":\"gregory\",\"dateStyle\":\"short\"} => 11/14/23",
      "en-US {\"calendar\":\"gregory\",\"dateStyle\":\"short\"} => 11/14/23",
      "en-US {\"calendar\":\"gregory\",\"dateStyle\":\"short\"} => TypeError: Invalid option : dateStyle",
      "en-US {\"calendar\":\"gregory\",\"hour\":\"numeric\"} => 10 PM",
      "en-US {\"calendar\":\"gregory\",\"hour\":\"numeric\"} => 10 PM",
      "en-US {\"calendar\":\"gregory\",\"hour\":\"numeric\"} => 11/14/2023, 10 PM",
      "en-US {\"calendar\":\"gregory\",\"hour\":\"numeric\"} => 10 PM",
      "en-GB {\"calendar\":\"gregory\",\"numberingSystem\":\"latn\"} => 14/11/2023",
      "en-GB {\"calendar\":\"gregory\",\"numberingSystem\":\"latn\"} => 14/11/2023, 22:13:20",
      "en-GB {\"calendar\":\"gregory\",\"numberingSystem\":\"latn\"} => 14/11/2023",
      "en-GB {\"calendar\":\"gregory\",\"numberingSystem\":\"latn\"} => 22:13:20",
      "en {\"calendar\":\"gregory\",\"month\":\"numeric\"} => 11",
      "en {\"calendar\":\"gregory\",\"month\":\"numeric\"} => 11",
      "en {\"calendar\":\"gregory\",\"month\":\"numeric\"} => 11",
      "en {\"calendar\":\"gregory\",\"month\":\"numeric\"} => 11, 10:13:20 PM",
      "en-US {\"timeStyle\":\"full\",\"weekday\":\"short\",\"calendar\":\"gregory\"} => TypeError: Invalid option : option",
      "en-US {\"timeStyle\":\"full\",\"weekday\":\"short\",\"calendar\":\"gregory\"} => TypeError: Invalid option : option",
      "en-US {\"timeStyle\":\"full\",\"weekday\":\"short\",\"calendar\":\"gregory\"} => TypeError: Invalid option : option",
      "en-US {\"timeStyle\":\"full\",\"weekday\":\"short\",\"calendar\":\"gregory\"} => TypeError: Invalid option : option",
      "en-US {\"dateStyle\":\"short\",\"hour\":\"numeric\",\"numberingSystem\":\"latn\"} => TypeError: Invalid option : option",
      "en-US {\"dateStyle\":\"short\",\"hour\":\"numeric\",\"numberingSystem\":\"latn\"} => TypeError: Invalid option : option",
      "en-US {\"dateStyle\":\"short\",\"hour\":\"numeric\",\"numberingSystem\":\"latn\"} => TypeError: Invalid option : option",
      "en-US {\"dateStyle\":\"short\",\"hour\":\"numeric\",\"numberingSystem\":\"latn\"} => TypeError: Invalid option : option",
      "en {\"calendar\":\"gregory\",\"timeStyle\":\"short\",\"year\":\"numeric\"} => TypeError: Invalid option : option",
      "en {\"calendar\":\"gregory\",\"timeStyle\":\"short\",\"year\":\"numeric\"} => TypeError: Invalid option : option",
      "en {\"calendar\":\"gregory\",\"timeStyle\":\"short\",\"year\":\"numeric\"} => TypeError: Invalid option : option",
      "en {\"calendar\":\"gregory\",\"timeStyle\":\"short\",\"year\":\"numeric\"} => TypeError: Invalid option : option",
      "en {\"calendar\":\"foo123\",\"dateStyle\":\"medium\"} => Nov 14, 2023",
      "en {\"calendar\":\"foo123\",\"dateStyle\":\"medium\"} => Nov 14, 2023",
      "en {\"calendar\":\"foo123\",\"dateStyle\":\"medium\"} => Nov 14, 2023",
      "en {\"calendar\":\"foo123\",\"dateStyle\":\"medium\"} => TypeError: Invalid option : dateStyle",
      "en {\"calendar\":\"x\"} => RangeError: Invalid calendar : x",
      "en {\"calendar\":\"x\"} => RangeError: Invalid calendar : x",
      "en {\"calendar\":\"x\"} => RangeError: Invalid calendar : x",
      "en {\"calendar\":\"x\"} => RangeError: Invalid calendar : x",
      "en-GB {\"calendar\":\"gregory\",\"hour\":\"2-digit\",\"minute\":\"2-digit\"} => 22:13",
      "en-GB {\"calendar\":\"gregory\",\"hour\":\"2-digit\",\"minute\":\"2-digit\"} => 22:13",
      "en-GB {\"calendar\":\"gregory\",\"hour\":\"2-digit\",\"minute\":\"2-digit\"} => 14/11/2023, 22:13",
      "en-GB {\"calendar\":\"gregory\",\"hour\":\"2-digit\",\"minute\":\"2-digit\"} => 22:13"
    ]);
  });

  test("refuses the calendars Node writes but the sandbox does not, in the option and in the locale", async () => {
    const result = await sandbox.execute(`
      const out = [];
      const d = new Date(1700000000000);
      for (const make of [
        () => new Intl.DateTimeFormat("en", { calendar: "buddhist" }),
        () => d.toLocaleDateString("en", { calendar: "japanese" }),
        () => d.toLocaleString("en-GB", { calendar: "Islamicc" }),
        () => new Intl.DateTimeFormat("en-u-ca-hebrew"),
        () => d.toLocaleTimeString("de-u-ca-persian"),
        () => new Intl.DateTimeFormat("en", { calendar: "x" }),
        () => new Intl.DateTimeFormat("en", { calendar: "foo123" }).format(d),
        () => new Intl.DateTimeFormat("en-u-ca-foo123").resolvedOptions().calendar,
      ]) {
        try { out.push(String(make())); } catch (e) { out.push(e.name + ": " + e.message); }
      }
      return out.join("|");
    `);
    expect(result.ok ? result.result : result.error).toBe(
      "RangeError: Unsupported calendar: buddhist|RangeError: Unsupported calendar: japanese|RangeError: Unsupported calendar: islamicc|RangeError: Unsupported calendar: hebrew|RangeError: Unsupported calendar: persian|RangeError: Invalid calendar : x|11/14/2023|gregory",
    );
  });
});
