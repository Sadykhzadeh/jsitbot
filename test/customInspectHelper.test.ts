import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

const CUSTOM = `const custom = Symbol.for("nodejs.util.inspect.custom");`;

// The lines are what Node 26 prints.
test("the inspect function a custom inspector is given shows the items of an array", async () => {
  const result = await sandbox.execute(`${CUSTOM}
    console.log({ [custom](depth, options, inspect) { return "Box " + inspect([1, 2, 3]) } });
    console.log([{ [custom](depth, options, inspect) { return inspect(new Set([1, 2]), options) } }]);
  `);

  expect(result.logs).toEqual(["Box [ 1, 2, 3 ]", "[ Set(2) { 1, 2 } ]"]);
});

test("that function takes the depth, the width and the layout it is given", async () => {
  const result = await sandbox.execute(`${CUSTOM}
    const deep = { a: { b: { c: {} , d: 1 } } };
    console.log({ [custom](depth, options, inspect) { return inspect(deep, { ...options, depth: 0 }) } });
    console.log({ [custom](depth, options, inspect) { return inspect([1, 2], { breakLength: 3 }) } });
    console.log({ [custom](depth, options, inspect) { return inspect({ a: 1 }, { compact: false }) } });
    console.log([1], { x: deep });
  `);

  expect(result.logs).toEqual(["{ a: [Object] }", "[\n  1,\n  2\n]", "{\n  a: 1\n}", "[ 1 ] {\n  x: { a: { b: { c: {}, d: 1 } } }\n}"]);
});

test("the options of a custom inspector name the depth asked for, not the depth left", async () => {
  const result = await sandbox.execute(`${CUSTOM}
    console.log({ a: { b: { [custom](depth, options) { return depth + " " + options.depth } } } });
  `);

  expect(result.logs).toEqual(["{ a: { b: 1 3 } }"]);
});

test("that function takes the other options console.dir takes", async () => {
  const result = await sandbox.execute(`${CUSTOM}
    console.log({ [custom](depth, options, inspect) {
      return [
        inspect([1], { showHidden: true }),
        inspect({ b: 2, a: 1 }, { sorted: true }),
        inspect("x".repeat(9), { maxStringLength: 2 }),
        inspect([1, 2, 3], { ...options, maxArrayLength: 1 }),
      ].join(" ");
    } });
    console.log([1, 2, 3], "xxxxx");
  `);

  expect(result.logs).toEqual(["[ 1, [length]: 1 ] { a: 1, b: 2 } 'xx'... 7 more characters [ 1, ... 2 more items ]", "[ 1, 2, 3 ] xxxxx"]);
});
