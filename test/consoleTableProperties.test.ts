import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are Node 26.13.0's.
describe("console.table properties argument", () => {
  test("refuses a value that is not an array, as Node does", async () => {
    const result = await sandbox.execute(
      `for (const p of ["a", 1, null, {}, true, 5n, () => {}, new Map(), "x".repeat(40), new (class Foo {})()]) { try { console.table([{ a: 1 }], p) } catch (e) { console.log(e.name, e.code, e.message) } }; try { console.table("str", 1) } catch (e) { console.log(e.message) }`,
    );
    const head = 'TypeError ERR_INVALID_ARG_TYPE The "properties" argument must be an instance of Array. Received ';
    expect(result.logs).toEqual([
      head + "type string ('a')",
      head + "type number (1)",
      head + "null",
      head + "an instance of Object",
      head + "type boolean (true)",
      head + "type bigint (5n)",
      head + "function ",
      head + "an instance of Map",
      head + "type string ('xxxxxxxxxxxxxxxxxxxxxxxxx...')",
      head + "an instance of Foo",
      'The "properties" argument must be an instance of Array. Received type number (1)',
    ]);
  });

  test("still takes an array, and undefined", async () => {
    const result = await sandbox.execute(`console.table([{ a: 1, b: 2 }], ["b"]); console.table([{ a: 1 }], undefined)`);
    expect(result.logs.length).toBe(2);
  });
});
