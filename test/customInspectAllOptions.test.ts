import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

const SHOW = `const custom = Symbol.for("nodejs.util.inspect.custom");
  const x = { [custom](depth, o) { return [Object.keys(o).join(), o.customInspect, o.showProxy, o.maxArrayLength, o.maxStringLength, o.getters, o.numericSeparator].join(" ") } };`;
const KEYS = "stylize,showHidden,depth,colors,customInspect,showProxy,maxArrayLength,maxStringLength,breakLength,compact,sorted,getters,numericSeparator";

// The lines are what Node 26.13 prints.
test("a custom inspector is given every option Node gives it, with the values in use", async () => {
  const result = await sandbox.execute(`${SHOW}
    console.log(x);
    console.log("%o", [x]);
    console.dir(x, { customInspect: true, maxArrayLength: 2, maxStringLength: 3, getters: true, numericSeparator: true });
    console.dir(x, { customInspect: true, maxArrayLength: null, maxStringLength: null, getters: "get" });
  `);

  expect(result.logs).toEqual([
    `${KEYS} true false 100 10000 false false`,
    `[\n  ${KEYS} true true 100 10000 false false,\n  [length]: 1\n]`,
    `${KEYS} true false 2 3 true true`,
    `${KEYS} true false Infinity Infinity get false`,
  ]);
});

test("a long string is whole where Node shows it whole", async () => {
  const result = await sandbox.execute(`
    const custom = Symbol.for("nodejs.util.inspect.custom");
    const long = "z".repeat(1500);
    console.log({ [custom](depth, o, inspect) { return String(inspect(long, o).length) } });
    console.dir(long, { maxStringLength: null });
  `);

  expect(result.logs).toEqual(["1502", `'${"z".repeat(1500)}'`]);
});
