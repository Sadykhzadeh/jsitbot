import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node reads a locales argument that is not a string, an array or an Intl.Locale as an array-like and finds no tags in it.
describe("a locales argument that holds no tags", () => {
  test("is ignored by every service and method, as Node ignores it", async () => {
    const result = await sandbox.execute(`
      const out = [];
      for (const v of [/x/, {}, 5, true, new Date(0), () => 1]) {
        out.push([
          "a".localeCompare("B", v),
          (1234.5).toLocaleString(v),
          new Intl.NumberFormat(v).format(1234.5),
          new Intl.Collator(v).compare("a", "b"),
          new Date(0).toLocaleDateString(v, { timeZone: "UTC" }),
          new Intl.DateTimeFormat(v, { timeZone: "UTC" }).format(0),
          Intl.NumberFormat.supportedLocalesOf(v).length,
        ].join("|"));
      }
      return out.join(",");
    `);

    expect(result.ok ? result.result : result.error).toBe(Array(6).fill("-1|1,234.5|1,234.5|-1|1/1/1970|1/1/1970|0").join(","));
  }, 30_000);

  test("still refuses a bad tag, and null with a TypeError", async () => {
    const result = await sandbox.execute(`
      const name = (f) => { try { f(); return "ok" } catch (e) { return e.name } };
      return [name(() => "a".localeCompare("b", "x_y")), name(() => "a".localeCompare("b", null)), name(() => new Intl.NumberFormat(null)), name(() => new Intl.NumberFormat(new Intl.Locale("de")))].join();
    `);

    expect(result.ok ? result.result : result.error).toBe("RangeError,TypeError,TypeError,ok");
  }, 30_000);
});
