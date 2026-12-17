import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("Intl.Collator resolvedOptions locale, checked against Node 26.13", () => {
  test("names the language of Russian, Ukrainian, German, French, Spanish and Norwegian Bokmal, keeping the region only of de-AT and fr-CA", async () => {
    const result = await sandbox.execute(
      `return JSON.stringify(["ru", "ru-RU", "uk-UA", "de", "de-DE", "de-CH", "de-AT", "DE-at", "fr", "fr-BE", "fr-CA", "es-MX", "es-ES", "nb", ["ru", "en"]].map((t) => new Intl.Collator(t).resolvedOptions().locale));`,
    );
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["ru", "ru", "uk", "de", "de", "de", "de-AT", "de-AT", "fr", "fr", "fr-CA", "es", "es", "nb", "ru"]);
  });
});
