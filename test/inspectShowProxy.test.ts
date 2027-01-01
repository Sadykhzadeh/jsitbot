import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("%o and showProxy show a proxy as its target and its handler", async () => {
  const result = await sandbox.execute(`
    const proxy = new Proxy({ b: 1 }, {});
    console.log("%o", proxy);
    console.log("%o", { p: new Proxy(proxy, {}) });
    console.dir(Proxy.revocable([1], { deleteProperty() { return true } }).proxy, { showProxy: true });
    console.dir([[[proxy]]], { showProxy: true });
    console.log("%O", proxy);
    console.log(proxy);
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "Proxy [ { b: 1 }, {} ]",
    "{\n  p: Proxy [ Proxy [ { b: 1 }, {} ], {} ]\n}",
    "Proxy [ [ 1 ], { deleteProperty: [Function: deleteProperty] } ]",
    "[ [ [ Proxy [ [Object], {} ] ] ] ]",
    "Proxy({ b: 1 })",
    "Proxy({ b: 1 })",
  ]);
});

test("showing the handler of a proxy runs no trap", async () => {
  const result = await sandbox.execute(`
    const handler = { get() { console.log("trap") }, ownKeys() { console.log("trap"); return [] } };
    console.dir(new Proxy({ a: 1 }, handler), { showProxy: true });
  `);

  expect(result.ok ? result.logs : result.error).toEqual(["Proxy [\n  { a: 1 },\n  { get: [Function: get], ownKeys: [Function: ownKeys] }\n]"]);
});
