import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("indexes set on Array.prototype do not give Intl.Locale a script or region it was not given", async () => {
  const result = await sandbox.execute(`
    Array.prototype[1] = "latn";
    Array.prototype[2] = "us";
    const l = new Intl.Locale("en");
    return [l.script, l.region, l.toString(), new Intl.Locale("de-AT").toString()].map(String).join(" | ");
  `);
  expect(result.ok ? result.result : result.error).toBe("undefined | undefined | en | de-AT");
});
