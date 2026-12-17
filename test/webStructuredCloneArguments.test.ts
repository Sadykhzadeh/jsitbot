import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("structuredClone refuses an arguments object, as Node does", async () => {
  const result = await sandbox.execute(`
    try { structuredClone((function () { return arguments })(1)) } catch (e) { console.log(e.name, e.code, e.message) }
  `);
  expect(result.logs).toEqual(["DataCloneError 25 #<Object> could not be cloned."]);
}, 30_000);
