import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node 26.13: the default locale is en-US, and a language given is reported as the language alone.
test("PluralRules without a language reports the default locale en-US, not en", async () => {
  const result = await sandbox.execute(`
    return [
      new Intl.PluralRules().resolvedOptions().locale,
      new Intl.PluralRules(undefined, { type: "ordinal" }).resolvedOptions().locale,
      new Intl.PluralRules([]).resolvedOptions().locale,
      new Intl.PluralRules("en").resolvedOptions().locale,
      new Intl.PluralRules("en-US").resolvedOptions().locale,
      new Intl.PluralRules("de-DE").resolvedOptions().locale,
    ].join(",");
  `);
  expect(result.ok ? result.result : result.error).toBe("en-US,en-US,en-US,en,en,de");
});
