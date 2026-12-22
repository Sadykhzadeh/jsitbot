import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("replacing RegExp.prototype.test or exec does not move the position JSON.parse reports for a bad unicode escape", async () => {
  const result = await sandbox.execute(`
    RegExp.prototype.test = () => false;
    RegExp.prototype.exec = () => null;
    try { JSON.parse('{"a":"\\\\u12G4"}'); } catch (e) { return e.message; }
  `);
  expect(result.ok ? result.result : result.error).toBe("Bad Unicode escape in JSON at position 10 (line 1 column 11)");
});
