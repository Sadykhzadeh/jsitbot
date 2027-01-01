import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("the properties a program added to a WeakMap or a WeakSet are shown", async () => {
  const result = await sandbox.execute(`
    const map = new WeakMap();
    map.extra = true;
    map[Symbol("z")] = { a: 1 };
    console.log(map);
    class Seen extends WeakSet { count = 1 }
    console.log([new Seen()]);
    const set = new WeakSet();
    set.self = set;
    console.log(set);
    console.log("%s", map);
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "WeakMap { <items unknown>, extra: true, Symbol(z): { a: 1 } }",
    "[ Seen [WeakSet] { <items unknown>, count: 1 } ]",
    "<ref *1> WeakSet { <items unknown>, self: [Circular *1] }",
    "WeakMap { <items unknown>, extra: true, Symbol(z): [Object] }",
  ]);
});
