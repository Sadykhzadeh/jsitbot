import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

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
  for (const [code, expected] of CASES) {
    test(`print what Node prints: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.logs).toEqual(expected);
    });
  }

  test("apply to one call only", async () => {
    const result = await sandbox.execute(`console.dir([1, 2, 3], { maxArrayLength: 1, breakLength: 5, compact: false, maxStringLength: 1 }); console.log([1, 2, 3], { s: "abc" }, { a: { b: 1 } })`);
    expect(result.logs[1]).toBe("[ 1, 2, 3 ] { s: 'abc' } { a: { b: 1 } }");
  });
});

// What Node 24.22 printed for each program. Node 26 was not available to run them on.
const SORTED_CASES: Array<[string, string[]]> = [
  [`console.dir({ b: 1, a: { d: 1, c: 2 } }, { sorted: true })`, ["{ a: { c: 2, d: 1 }, b: 1 }"]],
  [`console.dir(new Map([["b", 1], ["a", 2]]), { sorted: true })`, ["Map(2) { 'a' => 2, 'b' => 1 }"]],
  [`console.dir(new Set([3, 1, 2]), { sorted: true })`, ["Set(3) { 1, 2, 3 }"]],
  [`console.dir(Object.assign([3, 1], { z: 1, a: 2 }), { sorted: true })`, ["[ 3, 1, a: 2, z: 1 ]"]],
  [`console.dir(Object.assign([3, 1], { z: 1, a: 2 }))`, ["[ 3, 1, z: 1, a: 2 ]"]],
  [`console.dir({ b: 1, a: 2, [Symbol("s")]: 0, 10: 1, 9: 2 }, { sorted: true })`, ["{ '10': 1, '9': 2, Symbol(s): 0, a: 2, b: 1 }"]],
  [`console.dir(new Map([[2, 1], [1, 2]]), { sorted: true, maxArrayLength: 1 })`, ["Map(2) { ... 1 more item, 2 => 1 }"]],
  [`console.dir(new Set(["b", "a", "c"]), { sorted: true, maxArrayLength: 2 })`, ["Set(3) { 'a', 'b', ... 1 more item }"]],
  [`console.dir(Object.assign(() => {}, { z: 1, a: 2 }), { sorted: true })`, ["[Function (anonymous)] { a: 2, z: 1 }"]],
  [`console.dir({ z: { y: 1, x: 2 }, a: [{ q: 1, p: 2 }] }, { sorted: true })`, ["{ a: [ { p: 2, q: 1 } ], z: { x: 2, y: 1 } }"]],
  [`console.dir({ b: 1, a: 2 }, { sorted: false })`, ["{ b: 1, a: 2 }"]],
  [`console.dir({ b: 1, a: 2 }, { sorted: (x, y) => (x < y ? 1 : -1) })`, ["{ b: 1, a: 2 }"]],
  [`console.dir({ b: 1, a: 2 }, { sorted: true }); console.log({ b: 1, a: 2 })`, ["{ a: 2, b: 1 }", "{ b: 1, a: 2 }"]],
];

describe("the sorted option of console.dir", () => {
  test("sorts the entries of objects, maps and sets as Node does, and the keys of an array after its items", async () => {
    for (const [code, expected] of SORTED_CASES) {
      const result = await sandbox.execute(code);
      expect(result.logs, code).toEqual(expected);
    }
  });
});

describe("the sorted option of console.dir with a value that is not a flag or a function", () => {
  test("throws the TypeError Node throws, once something is sorted, and leaves the next call unsorted", async () => {
    const result = await sandbox.execute(`
      const show = (f) => { try { console.dir(...f()); } catch (e) { console.log(e.name + " " + e.message); } };
      show(() => [{ b: 1, a: 2 }, { sorted: 1 }]);
      show(() => [{ b: 1, a: 2 }, { sorted: "Z" }]);
      show(() => [{ b: 1, a: 2 }, { sorted: {} }]);
      show(() => [{ b: 1, a: 2 }, { sorted: [1] }]);
      show(() => [{ b: 1, a: 2 }, { sorted: Symbol("q") }]);
      show(() => [[], { sorted: 1 }]);
      show(() => [{}, { sorted: 1 }]);
      show(() => ["s", { sorted: 1 }]);
      show(() => [{ a: 1 }, { sorted: 0 }]);
      show(() => [{ a: 1 }, { sorted: null }]);
      show(() => [Object.assign([1], { k: 1 }), { sorted: 1 }]);
      show(() => [Object.assign([1], { k: 1, j: 2 }), { sorted: 1 }]);
      console.log({ b: 1, a: 2 });
    `);
    expect(result.logs).toEqual([
      "TypeError The comparison function must be either a function or undefined: 1",
      "TypeError The comparison function must be either a function or undefined: Z",
      "TypeError The comparison function must be either a function or undefined: #<Object>",
      "TypeError The comparison function must be either a function or undefined: [object Array]",
      "TypeError The comparison function must be either a function or undefined: Symbol(q)",
      "[]",
      "{}",
      "'s'",
      "{ a: 1 }",
      "{ a: 1 }",
      "[ 1, k: 1 ]",
      "TypeError The comparison function must be either a function or undefined: 1",
      "{ b: 1, a: 2 }",
    ]);
  });
});

// What Node 24.22 printed for each call, with the depth set to 3 as the sandbox shows it. Node 26 was not available to run them on.
describe("the compact option of console.dir", () => {
  const Y = "y".repeat(50);
  const X = "x".repeat(20);
  // A value of 78 characters is 80 with its quotes, which fits the line; 79 is wider and goes on the next line after its key.
  const Q78 = "q".repeat(78);
  const Q79 = "q".repeat(79);
  const Q90 = "q".repeat(90);
  const X40 = "x".repeat(40);
  const Y40 = "y".repeat(40);
  const CASES: Array<[string, string]> = [
    [`console.dir({ a: 1, b: 2 }, { compact: true })`, `{ a: 1, b: 2 }`],
    [`console.dir({ a: { b: { c: { d: 1 } } } }, { compact: true })`, `{ a: { b: { c: { d: 1 } } } }`],
    [`console.dir({ alpha: "${X}", beta: [1, 2, 3], gamma: { delta: 1, epsilon: "yy" }, zeta: null }, { compact: true })`,
      `{ alpha: '${X}',\n  beta: [ 1, 2, 3 ],\n  gamma: { delta: 1, epsilon: 'yy' },\n  zeta: null }`],
    [`console.dir(Array.from({ length: 30 }, (_, i) => i), { compact: true })`, `[ ${Array.from({ length: 30 }, (_, i) => i).join(", ")} ]`],
    [`console.dir(Array.from({ length: 10 }, (_, i) => "s" + i), { compact: true })`, `[ 's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9' ]`],
    [`console.dir([1, [2, [3, [4]]]], { compact: true })`, `[ 1, [ 2, [ 3, [ 4 ] ] ] ]`],
    [`console.dir(new Map([["a", "${Y}"], ["b", "${Y}"]]), { compact: true })`, `Map(2) {\n  'a' => '${Y}',\n  'b' => '${Y}' }`],
    [`console.dir(Object.assign(() => {}, { b: "${Y}", c: "${Y}" }), { compact: true })`, `{ [Function (anonymous)]\n  b: '${Y}',\n  c: '${Y}' }`],
    [`console.dir({ a: "${Q90}" }, { compact: true })`, `{ a:\n   '${Q90}' }`],
    [`console.dir({ a: "${Q90}", b: 1 }, { compact: true })`, `{ a:\n   '${Q90}',\n  b: 1 }`],
    [`console.dir({ a: { deep: "${Q90}" } }, { compact: true })`, `{ a:\n   { deep:\n      '${Q90}' } }`],
    [`console.dir({ a: "${Q78}" }, { compact: true })`, `{ a: '${Q78}' }`],
    [`console.dir({ a: "${Q79}" }, { compact: true })`, `{ a:\n   '${Q79}' }`],
    [`console.dir([{ a: "${Q90}" }], { compact: true })`, `[ { a:\n     '${Q90}' } ]`],
    [`console.dir({ a: [{ b: "${Q90}" }] }, { compact: true, depth: 4 })`, `{ a:\n   [ { b:\n        '${Q90}' } ] }`],
    [`console.dir([[{ b: "${Q90}" }]], { compact: true, depth: 4 })`, `[ [ { b:\n       '${Q90}' } ] ]`],
    [`console.dir({ a: { b: 1, c: "${X40}", d: "${Y40}" } }, { compact: true, depth: 4 })`, `{ a:\n   { b: 1,\n     c: '${X40}',\n     d: '${Y40}' } }`],
    [`console.dir([{ b: 1, c: "${X40}", d: "${Y40}" }], { compact: true })`, `[ { b: 1,\n    c: '${X40}',\n    d: '${Y40}' } ]`],
    [`console.dir([[1, "${X40}", "${Y40}"]], { compact: true })`, `[ [ 1,\n    '${X40}',\n    '${Y40}' ] ]`],
    [`console.dir({ list: [{ b: "${Q90}", c: 1 }] }, { compact: true, depth: 4 })`, `{ list:\n   [ { b:\n        '${Q90}',\n       c: 1 } ] }`],
    [`console.dir(new Map([["k", { a: "${Q90}" }]]), { compact: true })`, `Map(1) {\n  'k' => { a:\n     '${Q90}' } }`],
    [`console.dir(Object.assign(() => {}, { b: 1 }), { compact: true })`, `{ [Function (anonymous)] b: 1 }`],
    [`console.dir(new (class Foo { constructor() { this.a = "${Y}"; this.b = "${Y}" } })(), { compact: true })`, `Foo {\n  a: '${Y}',\n  b: '${Y}' }`],
    [`console.dir(Array.from({ length: 3 }, () => ({ x: "${Y}" })), { compact: true })`,
      `[ { x: '${Y}' },\n  { x: '${Y}' },\n  { x: '${Y}' } ]`],
    [`console.dir([["${Y}", "${Y}"]], { compact: true })`, `[ [ '${Y}',\n    '${Y}' ] ]`],
    [`console.dir(new Set([1, { a: 2 }]), { compact: true })`, `Set(2) { 1, { a: 2 } }`],
    [`console.dir({ alpha: "${"x".repeat(70)}", b: 1 }, { compact: true })`, `{ alpha: '${"x".repeat(70)}',\n  b: 1 }`],
    [`console.dir({ a: { b: { c: { d: 1 } } } }, { compact: 2 })`, `{\n  a: {\n    b: { c: { d: 1 } }\n  }\n}`],
    [`console.dir({ a: { b: { c: { d: 1 } } } }, { compact: 4 })`, `{ a: { b: { c: { d: 1 } } } }`],
    [`console.dir(Array.from({ length: 10 }, (_, i) => i), { compact: 1 })`, `[\n  0, 1, 2, 3,\n  4, 5, 6, 7,\n  8, 9\n]`],
    [`console.dir(Array.from({ length: 10 }, (_, i) => i), { compact: 3 })`, `[\n  0, 1, 2, 3, 4,\n  5, 6, 7, 8, 9\n]`],
    [`console.dir({ a: 1, b: { c: 2 } }, { compact: 0 })`, `{\n  a: 1,\n  b: {\n    c: 2\n  }\n}`],
  ];

  test("lays out the entries as Node does for compact: true and for the numeric levels", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.logs, code).toEqual([expected]);
    }
  });
});
