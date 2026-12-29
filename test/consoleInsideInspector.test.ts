import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

const CUSTOM = `const custom = Symbol.for("nodejs.util.inspect.custom");
  const talk = () => console.log("plain", [1, { a: 2 }]);
  const inspector = { [custom]() { talk(); return "I" } };`;

// Node 26.13, at the depth of the sandbox, writes a line logged while another is being written with the defaults, whatever the other asked for.
test("console.log inside a custom inspector or a getter does not take the options of console.dir or %o", async () => {
  const result = await sandbox.execute(`${CUSTOM}
    console.dir(inspector, { customInspect: true, depth: 0, compact: false, showHidden: true });
    console.log("%o", [inspector]);
    console.dir({ get g() { talk(); return 1 } }, { getters: true, depth: 0 });
    console.dir({ [custom]() { console.table([["x"]]); return "T" } }, { customInspect: true, compact: false });
  `);
  const line = "plain [ 1, { a: 2 } ]";

  expect(result.logs).toEqual([
    line,
    "I",
    line,
    "[ I, [length]: 1 ]",
    line,
    "{ g: [Getter: 1] }",
    "┌─────────┬─────┐\n│ (index) │ 0   │\n├─────────┼─────┤\n│ 0       │ 'x' │\n└─────────┴─────┘",
    "T",
  ]);
});

test("the value around it is laid out as if nothing had been logged, also after an inspector that threw", async () => {
  const result = await sandbox.execute(`${CUSTOM}
    const deep = () => ({ a: { b: { c: { d: {} } } } });
    console.log([[{ m: { [custom]() { console.log({ k: {} }); return "J" } }, n: "z".repeat(70) }]]);
    try { console.dir({ a: { [custom]() { talk(); throw 1 } } }, { customInspect: true, depth: 9, compact: false }) } catch {}
    console.log(deep());
  `);

  expect(result.logs).toEqual([
    "{ k: {} }",
    `[\n  [\n    {\n      m: J,\n      n: '${"z".repeat(70)}'\n    }\n  ]\n]`,
    "plain [ 1, { a: 2 } ]",
    "{\n  a: { b: { c: { d: {} } } }\n}",
  ]);
});

// Node 26.13 prints these two lines.
test("a line logged inside an inspector calls the inspectors of its own values", async () => {
  const result = await sandbox.execute(`
    const custom = Symbol.for("nodejs.util.inspect.custom");
    const inner = { [custom]() { return "INNER" } };
    console.log({ [custom]() { console.log({ inner }); return "OUTER" } });
  `);

  expect(result.logs).toEqual(["{ inner: INNER }", "OUTER"]);
}, 30_000);
