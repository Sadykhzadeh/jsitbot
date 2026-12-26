import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says is not a function, or not a constructor, in it.
const FUNCTIONS: Array<[string, string]> = [
  // A line that starts with a bracket goes on with the statement before it.
  [`const a = 5\n(1)`, "5"],
  [`const a = "abc"\n(function () {})()`, `"abc"`],
  [`const a = { b: 1 }\n(function () {})()`, "{(intermediate value)}"],
  [`const a = [1, 2]\n(1 + 2)`, "[1,2]"],
  [`const a = 5 // note\n(1)`, "5"],
  [`const o = {}\no\n  .a\n  ()`, "o.a"],
  [`const o = { a: {} }\no.a // note (\n  .b()`, "o.a.b"],
  // A method of a literal.
  [`"abc".foo()`, `"abc".foo`],
  [`'it\\'s'.foo()`, `"it's".foo`],
  ["`a`.foo()", `"a".foo`],
  ["const a = {}; `t${a}${a.b}`.foo()", "aa.b.foo"],
  [`(1).foo()`, "1.foo"],
  [`(-1).foo()`, "-1.foo"],
  [`(0x10).foo()`, "16.foo"],
  [`(5n).foo()`, "(intermediate value).foo"],
  [`[1, "x", [2], { a: 1 }, (b) => 1].foo()`, `[1,"x",[2],{(intermediate value)},(intermediate value)].foo`],
  [`({ a: 1, b() {} }).foo()`, "{(intermediate value)(intermediate value)}.foo"],
  [`/a[/]b/gi.foo()`, "/a[/]b/gi.foo"],
  [`[1, 2, 3].map((x) => x * 2).foo()`, "[1,2,3].map(...).foo"],
  // A call by index or by key.
  [`const a = []; a[0]()`, "a[0]"],
  [`const a = [[]]; const i = 0; a[i][1]()`, "a[i][1]"],
  [`const o = {}; o["x y"]()`, "o.x y"],
  [`const o = {}; o["a"]()`, "o.a"],
  [`const o = {}; o[Symbol.iterator]()`, "o[Symbol.iterator]"],
  [`const o = {}; o[o.a + 1]()`, "o[(o.a + 1)]"],
  // An optional call.
  [`const o = {}; o?.foo()`, "o?.foo"],
  [`const o = { a: 5 }; o.a?.()`, "o.a"],
  [`const o = { b: 1 }; o?.["b"]()`, "o?.b"],
  // An expression in parentheses.
  [`const o = {}; (o.a || o.b || o.c)()`, "(o.a || o.b || o.c)"],
  [`const o = {}; (o.a || o.b && o.c)()`, "(o.a || (o.b && o.c))"],
  [`const o = {}; (o ? o.a : 1)()`, "(intermediate value)(intermediate value)(intermediate value)"],
  [`const o = {}; (typeof o)()`, "(typeof o)"],
  [`const o = {}; (o.a = 5)()`, "o.a"],
  [`const o = {}; if (o) (o.a)()`, "o.a"],
  // A function called where it is written.
  [`(function () {})()()`, "(intermediate value)(...)"],
  [`(() => 5)()()`, "(intermediate value)(...)"],
  [`(async function () {})().foo()`, "(intermediate value)(...).foo"],
  [`(class {}).foo()`, "(intermediate value).foo"],
  [`new (class {})().foo()`, "(intermediate value).foo"],
  [`class A { m() { super.x() } }\nnew A().m()`, "(intermediate value).x"],
  [`class A { #p = 5; m() { this.#p() } }\nnew A().m()`, "this[#p]"],
  // A template after a value that is not a function.
  ["const o = {}; o.m`x`", "o.m"],
  ["const n = 5; n`x`", "n"],
  // A call that a function returns, of a method named in brackets.
  [`const f = (a) => { return a["y"](); };\nf({})`, "a.y"],
  [`class A { m() { return super["x"](); } }\nnew A().m()`, "(intermediate value).x"],
  // Names in other alphabets.
  [`const имя = 5; имя()`, "имя"],
  [`const o = {}; o.привет()`, "o.привет"],
  // A call inside the text of a template, and after a character of two code units.
  ["const o = {}; `a ${`b ${o.x()}`}`", "o.x"],
  [`const o = {}; const s = "😀"; o.x()`, "o.x"],
];

describe("a call of a value that is not a function names it as Node does", () => {
  for (const [code, callee] of FUNCTIONS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${callee} is not a function`);
    });
  }
});

const CONSTRUCTORS: Array<[string, string]> = [
  [`const n = 5; new n`, "n"],
  [`const n = 5;\nnew n\nconsole.log(1)`, "n"],
  [`const o = {}; new o`, "o"],
  [`new 5`, "5"],
  [`new "a"()`, `"a"`],
  [`const o = {}; new o["A"]()`, "o.A"],
  [`const a = [1]; new a[0]`, "a[0]"],
  [`new (() => {})()`, "(intermediate value)"],
  [`new (function () {}.x)()`, "(intermediate value).x"],
  [`new Set.foo()`, "Set.foo"],
];

test("the result of a tagged template is not named after the template", async () => {
  for (const code of ["const tag = () => 5; tag`a``b`", "const tag = () => 5; tag`a`()", "const tag = () => 5; tag`a${1}`()"]) {
    expect(await failure(code)).toBe("TypeError: not a function");
  }
});

describe("a new of a value that is not a constructor names it as Node does", () => {
  for (const [code, callee] of CONSTRUCTORS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${callee} is not a constructor`);
    });
  }
});
