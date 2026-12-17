import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("the order in which collator options are read, checked against Node 26.13", () => {
  test("Intl.Collator and localeCompare read each option once, usage first, in every language", async () => {
    const result = await sandbox.execute(`
      const spy = () => { const seen = []; return [new Proxy({}, { get(t, k) { if (typeof k === "string") seen.push(k); return undefined; } }), seen]; };
      const out = [];
      for (const locale of ["en", "de", "tr"]) {
        let [p, seen] = spy();
        new Intl.Collator(locale, p);
        out.push(seen.join());
        [p, seen] = spy();
        "a".localeCompare("b", locale, p);
        out.push(seen.join());
      }
      return JSON.stringify([...new Set(out)]);
    `);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["usage,localeMatcher,collation,numeric,caseFirst,sensitivity,ignorePunctuation"]);
  });
});
