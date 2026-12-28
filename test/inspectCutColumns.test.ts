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

// Node 26 takes it for an item like any other, whatever its text starts with.
test("an item that prints as text starting with dots stays in the columns", async () => {
  const result = await sandbox.execute(`
    const last = { [Symbol.for("nodejs.util.inspect.custom")]: () => "... rest" };
    console.log([...Array.from({ length: 27 }, (_, i) => i + 1), last]);
  `);

  expect(result.logs).toEqual([
    "[\n  1,  2,  3,  4,\n  5,  6,  7,  8,\n  9,  10, 11, 12,\n  13, 14, 15, 16,\n  17, 18, 19, 20,\n  21, 22, 23, 24,\n  25, 26, 27, ... rest\n]",
  ]);
});
