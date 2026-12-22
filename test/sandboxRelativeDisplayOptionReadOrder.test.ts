import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("the order in which RelativeTimeFormat and DisplayNames options are read, checked against Node 26.13", () => {
  test("RelativeTimeFormat reads localeMatcher, numberingSystem, style and numeric", async () => {
    const result = await sandbox.execute(`
      const out = [];
      for (const locale of ["en", "de"]) {
        const seen = [];
        new Intl.RelativeTimeFormat(locale, new Proxy({}, { get(t, k) { if (typeof k === "string") seen.push(k); return undefined; } }));
        out.push(seen.join());
      }
      return JSON.stringify([...new Set(out)]);
    `);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["localeMatcher,numberingSystem,style,numeric"]);
  });

  test("DisplayNames reads localeMatcher, style and then type", async () => {
    const result = await sandbox.execute(`
      const seen = [];
      try { new Intl.DisplayNames("en", new Proxy({}, { get(t, k) { if (typeof k === "string") seen.push(k); return undefined; } })); } catch (e) { seen.push(e.name); }
      return seen.join();
    `);
    expect(result.ok ? result.result : result.error).toBe("localeMatcher,style,type,TypeError");
  });
});
