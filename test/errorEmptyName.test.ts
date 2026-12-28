import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("an error whose name is empty is shown by its message alone", async () => {
  const result = await sandbox.execute(`
    const e = new Error("x"); e.name = "";
    console.log(e);
    console.log([e, Object.assign(new TypeError("m"), { name: "", code: 1 })]);
    class Quiet extends Error { name = "" }
    console.log([new Quiet("q")]);
    const bare = new Error(); bare.name = "";
    console.log([bare], String(bare));
  `);

  expect(result.logs).toEqual(["x", "[ [x], [m] { code: 1 } ]", "[ [q] ]", "[ [] ] "]);
});

test("an uncaught error whose name is empty is its message", async () => {
  const result = await sandbox.execute(`const e = new Error("x"); e.name = ""; throw e`);

  expect(result.ok ? "" : result.error).toBe("x");
});
