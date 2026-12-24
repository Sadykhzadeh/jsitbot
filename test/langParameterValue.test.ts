import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const GIVEN: Array<[string, string]> = [
  // What is read in a function, taken from the call of it.
  [`function f(user) {\n  const { name } = user;\n}\nf()`, "Cannot destructure property 'name' of 'user' as it is undefined."],
  [`const f = (user) => {\n  const { name } = user.profile;\n};\nf({ profile: null })`, "Cannot destructure property 'name' of 'user.profile' as it is null."],
  [`const f = user => { const { name } = user; };\nconst g = (u) => f(u);\ng(null)`, "Cannot destructure property 'name' of 'user' as it is null."],
  [`class Repo {\n  save(item) {\n    const { id } = item;\n  }\n}\nnew Repo().save()`, "Cannot destructure property 'id' of 'item' as it is undefined."],
  [`const f = (o) => { const { a } = o; };\nf.call(null, null)`, "Cannot destructure property 'a' of 'o' as it is null."],
  [`(function (o) { const { x } = o; })(null)`, "Cannot destructure property 'x' of 'o' as it is null."],
  [`const user = { address: null };\nconst show = (user) => { const { city } = user.address; };\nshow(user)`, "Cannot destructure property 'city' of 'user.address' as it is null."],
  [`function outer(cfg) {\n  function inner() { const { a } = cfg; }\n  inner();\n}\nouter()`, "Cannot destructure property 'a' of 'cfg' as it is undefined."],
  [`class A { constructor(o) { const { name } = o; } }\nclass B extends A {}\nclass C extends B { constructor(o) { super(o); } }\nnew C(null)`, "Cannot destructure property 'name' of 'o' as it is null."],
  // What a function writes to.
  [`"use strict"; const change = (c, v) => { c.port = v; };\nconst config = Object.freeze({ port: 80 });\nchange(config, 1)`, "Cannot assign to read only property 'port' of object '#<Object>'"],
  [`"use strict"; const set = (o, k, v) => { o[k] = v; };\nset(Object.freeze({}), "a", 1)`, "Cannot add property a, object is not extensible"],
  [`"use strict"; const push = (list, v) => { list.push(v); };\npush(Object.freeze([1, 2]), 1)`, "Cannot add property 2, object is not extensible"],
  [`const f = (s) => { "use strict"; s.x = 1; };\nf("abc")`, "Cannot create property 'x' on string 'abc'"],
  // What it hands to an operator or a built-in.
  [`const at = (grid, x, y) => grid[y][x];\nat([[1]], 0, 5)`, "Cannot read properties of undefined (reading '0')"],
  [`const at = (grid, x = 3, y = 5) => grid[y][x];\nat([[1]])`, "Cannot read properties of undefined (reading '3')"],
  [`const f = (n, k) => n === 0 ? null[k] : f(n - 1, k);\nf(5, "key")`, "Cannot read properties of null (reading 'key')"],
  [`const has = (o, k) => k in o;\nhas("text", "a")`, "Cannot use 'in' operator to search for 'a' in text"],
  [`const is = (o, C) => o instanceof C;\nis({}, { a: 1 })`, "Right-hand side of 'instanceof' is not callable"],
  [`const each = (list, f) => list.map(f);\neach([1])`, "undefined is not a function"],
  [`const make = (entries) => new Map(entries);\nmake([1, 2])`, "Iterator value 1 is not an entry object"],
  [`const uniq = (list) => new Set(list);\nuniq(5)`, "number 5 is not iterable (cannot read property Symbol(Symbol.iterator))"],
  [`const f = (it) => { const [a] = it.b; };\nf({ b: 1 })`, "number 1 is not iterable (cannot read property Symbol(Symbol.iterator))"],
];

describe("a parameter is worth what the call on the stack gave it", () => {
  for (const [code, message] of GIVEN) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("a parameter that the call does not show keeps the engine's wording", async () => {
  // One that is given another value, one declared again, one that a getter or a call gave, and one of a function that has returned.
  expect(await failure(`const f = (a, k) => { k = "z"; return a[k][k]; };\nf({}, "q")`)).toBe("TypeError: Cannot read properties of undefined");
  expect(await failure(`const f = (a, k) => { { let k = Date(); return a[k][k]; } };\nf({}, "q")`)).toBe("TypeError: Cannot read properties of undefined");
  expect(await failure(`const o = { get k() { return "q" } };\nconst f = (k) => null[k];\nf(o.k)`)).toBe("TypeError: Cannot read properties of null");
  expect(await failure(`const f = (k) => () => null[k];\nf("q")()`)).toBe("TypeError: Cannot read properties of null");
  expect(await failure(`function f(callback) { arguments[0] = 9; return [1].map(callback); }\nf(1)`)).toBe("TypeError: not a function");
  expect(await failure(`const o = { set k(v) { null[v] } };\no.k = String("q")`)).toBe("TypeError: Cannot read properties of null");
});

test("an object that the function can have changed is not read from the call", async () => {
  expect(await failure(`const f = (o) => { o.a = undefined; const { b } = o.a; };\nf({ a: null })`)).toBe("TypeError: cannot convert to object");
});
