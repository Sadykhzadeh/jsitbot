import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node 26.13 prints the same.
test("an option of its own that console.dir or inspect is given reaches the custom inspector", async () => {
  const result = await sandbox.execute(`
    const custom = Symbol.for("nodejs.util.inspect.custom");
    const x = { [custom](depth, options) { return options.label + " " + options.maxArrayLength } };
    console.dir(x, { customInspect: true, label: "a" });
    console.dir([x], { customInspect: true, label: "b", maxArrayLength: null });
    console.dir(x, { customInspect: true, maxArrayLength: null });
    console.log(x);
    console.log({ [custom](depth, options, inspect) { return inspect(x, { ...options, label: "c" }) + ", " + inspect(x) } });
  `);

  expect(result.logs).toEqual(["a 100", "[ b null ]", "undefined Infinity", "undefined 100", "c 100, undefined 100"]);
});
