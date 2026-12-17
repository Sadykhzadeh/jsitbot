import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("Intl.PluralRules locale", () => {
  test("resolves to en for every English tag, as Node 26.13.0 does", async () => {
    const result = await sandbox.execute(`console.log(["en-US", "en-GB", "en"].map((tag) => new Intl.PluralRules(tag).resolvedOptions().locale).join(" "))`);

    expect(result.logs).toEqual(["en en en"]);
  });
});
