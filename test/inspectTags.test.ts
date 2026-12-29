import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// The expected text is what Node 26 prints for the same program.
const program = "const tag = (o, t) => Object.defineProperty(o, Symbol.toStringTag, { value: t, configurable: true });\nconst m = tag(new Map([[\"k\", 1]]), \"H\"), s = tag(new Set([1]), \"H\"), a = tag([1, 2], \"H\"), o = tag({ y: 1 }, \"H\");\nclass A { constructor() { this.x = 1; } }\nconsole.log(m); console.log(s); console.log(a); console.log(o); console.log(tag(new A(), \"H\")); console.log(tag(new Map(), \"H\"));\nconsole.log(tag(new Uint8Array(2), \"H\")); console.log(tag(new Date(0), \"H\")); console.log(tag(/x/g, \"H\")); console.log(tag(new Error(\"e\"), \"H\").message);\nconsole.log(tag(function f() {}, \"H\")); console.log(tag(Promise.resolve(1), \"H\"));\nconsole.log(tag(new Map([[\"k\", 1]]), \"Map\"), tag([1], \"Array\"));\nObject.defineProperty(Map.prototype, Symbol.toStringTag, { value: \"H2\", configurable: true }); console.log(new Map([[1, 2]]), new Map);\nObject.defineProperty(Array.prototype, Symbol.toStringTag, { value: \"H3\", configurable: true }); console.log([1], []);\n";
const expected = "Map(1) [H] { 'k' => 1 }\nSet(1) [H] { 1 }\nArray(2) [H] [ 1, 2 ]\nObject [H] { y: 1 }\nA [H] { x: 1 }\nMap(0) [H] {}\nUint8Array(2) [H] [ 0, 0 ]\nDate [H] 1970-01-01T00:00:00.000Z\nRegExp [H] /x/g\ne\n[Function: f] [H]\nPromise [H] { 1 }\nMap(1) { 'k' => 1 } Array(1) [ 1 ]\nMap(1) [H2] { 1 => 2 } Map(0) [H2] {}\nArray(1) [H3] [ 1 ] Array(0) [H3] []";

test("a value whose Symbol.toStringTag was replaced is printed with its items and its tag, as Node prints it", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(program + "\nreturn 1");

  expect(result.ok).toBe(true);
  expect(result.logs.join("\n")).toBe(expected);
}, 30_000);

const chained = "const N = () => Object.create(null), on = (p, props) => Object.assign(Object.create(p), props);\nconst tag = (o, t, enumerable = false) => Object.defineProperty(o, Symbol.toStringTag, { value: t, enumerable, configurable: true });\nconsole.log(tag(on(N()), \"T\", true));\nconsole.log(tag(on(N(), { a: 1 }), \"Q\"));\nconsole.log(on(tag(N(), \"P\")));\nconsole.log(on(tag(N(), \"P\", true)));\nconsole.log(on(on(tag(N(), \"R\")), { a: 1 }));\nconsole.log(Object.defineProperty(on(N()), Symbol.toStringTag, { get: () => \"G\" }));\nconsole.log([tag(on(N()), \"Object\"), tag(on(N()), 5)]);\nclass A {}\nconsole.log(tag(on(on(A.prototype)), \"T\"), on(Object.defineProperty(N(), \"h\", { value: 1 })));\nconst root = tag(N(), \"S\"); root.z = 1; console.log(on(on(root)));\n";
const chainedExpected = "T <[Object: null prototype] {}> { Symbol(Symbol.toStringTag): 'T' }\nQ <[Object: null prototype] {}> [Q] { a: 1 }\nP <[Object: null prototype] [P] {}> [P] {}\nP <[P: null prototype]> [P] {}\nR <R <[Object: null prototype] [R] {}>> [R] { a: 1 }\nObject <[Object: null prototype] {}> [G] {}\n[\n  Object <[Object: null prototype] {}> [Object] {},\n  Object <[Object: null prototype] {}> {}\n]\nA [T] {} Object <[Object: null prototype] {}> {}\nS <S <[Object: null prototype] [S]>> [S] {}";

test("an object whose prototype chain has no constructor is named by its Symbol.toStringTag, as Node names it", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(chained + "\nreturn 1");

  expect(result.ok).toBe(true);
  expect(result.logs.join("\n")).toBe(chainedExpected);
}, 30_000);

test("a built-in moved to a chain with no constructor keeps the chain in its name, as Node prints it", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(`
    const moved = (value) => Object.setPrototypeOf(value, Object.create(null));
    console.log(moved(new Map()), moved(new Set()), moved(new WeakMap()).constructor);
  `);

  expect(result.logs).toEqual(["Map <[Object: null prototype] {}> {} Set <[Object: null prototype] {}> {} undefined"]);
}, 30_000);
