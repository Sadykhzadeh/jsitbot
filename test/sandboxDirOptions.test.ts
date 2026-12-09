import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

// Each row is a program and what Node 26.13.0 printed for it.
const CASES: Array<[string, string[]]> = [
  [`console.dir({ a: [1, 2, 3, 4, 5] }, { maxArrayLength: 2 })`, ["{ a: [ 1, 2, ... 3 more items ] }"]],
  [`console.dir(new Set([1, 2, 3]), { maxArrayLength: 2 })`, ["Set(3) { 1, 2, ... 1 more item }"]],
  [`console.dir(new Uint8Array(10), { maxArrayLength: 3 })`, ["Uint8Array(10) [ 0, 0, 0, ... 7 more items ]"]],
  [`console.dir([1, 2, 3], { maxArrayLength: 0 })`, ["[ ... 3 more items ]"]],
  [`console.dir({ s: "abcdefghij" }, { maxStringLength: 4 })`, ["{ s: 'abcd'... 6 more characters }"]],
  [`console.dir("abcdefghij", { maxStringLength: 3 })`, ["'abc'... 7 more characters"]],
  [`console.dir({ a: 1, b: 2, c: 3 }, { compact: false })`, ["{\n  a: 1,\n  b: 2,\n  c: 3\n}"]],
  [`console.dir({ a: { b: { c: {} } } }, { compact: 1 })`, ["{\n  a: {\n    b: { c: {} }\n  }\n}"]],
  [`console.dir({ a: [1, 2, 3], b: { c: 1 } }, { breakLength: 10 })`, ["{\n  a: [\n    1,\n    2,\n    3\n  ],\n  b: {\n    c: 1\n  }\n}"]],
];

describe("the options of console.dir that set a limit", () => {
  test("print what Node prints", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.logs, code).toEqual(expected);
    }
  });

  test("apply to one call only", async () => {
    const result = await sandbox.execute(`console.dir([1, 2, 3], { maxArrayLength: 1, breakLength: 5, compact: false, maxStringLength: 1 }); console.log([1, 2, 3], { s: "abc" }, { a: { b: 1 } })`);
    expect(result.logs[1]).toBe("[ 1, 2, 3 ] { s: 'abc' } { a: { b: 1 } }");
  });
});
