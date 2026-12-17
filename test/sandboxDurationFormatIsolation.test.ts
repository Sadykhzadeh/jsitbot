import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("replacing RegExp.prototype.test or exec does not change the locale Intl.DurationFormat reports", async () => {
  const result = await sandbox.execute(`
    RegExp.prototype.test = () => false;
    RegExp.prototype.exec = () => null;
    return ["RU", "uk", "TR", "az", "en-US"].map((tag) => new Intl.DurationFormat(tag).resolvedOptions().locale).join(",");
  `);
  expect(result.ok ? result.result : result.error).toBe("ru,uk,tr,az,en-US");
});
