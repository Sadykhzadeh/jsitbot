import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The "more items" line stands below the columns, as it does for a long array in Node.
test("a long array cut for want of room keeps its columns", async () => {
  const result = await sandbox.execute(`
    console.log({ a: Array.from({ length: 70 }, (_, i) => "abcdefghijklmnopq" + i), b: Array.from({ length: 100 }, (_, i) => i) });
  `);

  expect(result.logs[0]).toContain("\n     0,  1,  2,  3,");
});
