import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node 26 also lists [stack] and [message], which the sandbox leaves to the first line.
test("an error printed with its hidden properties lists its cause and held errors once", async () => {
  const result = await sandbox.execute(`
    console.log("%o", new Error("x", { cause: { a: 1 } }));
    console.dir(new AggregateError([1, 2], "agg"), { showHidden: true });
    console.dir(new SuppressedError(1, 2, "s"), { showHidden: true });
  `);

  expect(result.logs).toEqual([
    "Error: x { [cause]: { a: 1 } }",
    "AggregateError: agg { [errors]: [ 1, 2, [length]: 2 ] }",
    "SuppressedError: s { [error]: 1, [suppressed]: 2 }",
  ]);
});
