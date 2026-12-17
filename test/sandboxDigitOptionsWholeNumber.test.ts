import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13 gives: a digit option with a fraction is read as its whole number, and resolvedOptions reports that.
test("resolvedOptions of NumberFormat and PluralRules report digit options as the whole numbers they are read as", async () => {
  const result = await sandbox.execute(`
    const out = [];
    for (const o of [
      { minimumFractionDigits: 2.9 }, { maximumFractionDigits: 2.9 }, { minimumIntegerDigits: 2.5 },
      { maximumSignificantDigits: 3.7 }, { minimumSignificantDigits: 1.5, maximumSignificantDigits: 4.2 },
      { maximumFractionDigits: "3.5" }, { minimumFractionDigits: { valueOf() { return 2.2; } } },
    ]) {
      for (const C of [Intl.NumberFormat, Intl.PluralRules]) {
        const r = new C("en", o).resolvedOptions();
        out.push([r.minimumIntegerDigits, r.minimumFractionDigits, r.maximumFractionDigits, r.minimumSignificantDigits, r.maximumSignificantDigits].join("/"));
      }
    }
    out.push(new Intl.NumberFormat("en", { maximumFractionDigits: 2.9 }).format(1.23999), (1.23999).toLocaleString("en", { maximumFractionDigits: 2.9 }));
    return out.join(" ");
  `);
  expect(result.ok ? result.result : result.error).toBe(
    "1/2/3// 1/2/3// 1/0/2// 1/0/2// 2/0/3// 2/0/3// 1///1/3 1///1/3 1///1/4 1///1/4 1/0/3// 1/0/3// 1/2/3// 1/2/3// 1.24 1.24",
  );
});
