import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("what Iterator.concat returns is an Iterator Helper", async () => {
  const result = await sandbox.execute(`
    const both = Iterator.concat([1], [2]);
    console.log(both, String(both), both.toArray());
  `);

  expect(result.ok ? result.logs : result.error).toEqual(["Object [Iterator Helper] {} [object Iterator Helper] [ 1, 2 ]"]);
});
