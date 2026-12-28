import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// A custom inspector usually passes the options it was given on to inspect; Node gives it the ones in use.
test("the options a custom inspector passes on keep the layout console.dir asked for", async () => {
  const result = await sandbox.execute(`
    const x = { [Symbol.for("nodejs.util.inspect.custom")](depth, options, inspect) { return "X " + inspect({ b: { c: 1 }, a: "z".repeat(50) }, options) } };
    console.dir(x, { customInspect: true, compact: false });
    console.dir(x, { customInspect: true, sorted: true });
    console.dir(x, { customInspect: true, breakLength: Infinity });
  `);
  const z = "z".repeat(50);

  expect(result.logs).toEqual([
    `X {\n  b: {\n    c: 1\n  },\n  a: '${z}'\n}`,
    `X {\n  a: '${z}',\n  b: { c: 1 }\n}`,
    `X { b: { c: 1 }, a: '${z}' }`,
  ]);
});
