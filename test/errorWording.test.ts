import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

async function logged(code: string): Promise<string[]> {
  const result = await sandbox.execute(code);

  return result.logs;
}

describe("errors the engine throws are worded the way Node words them", () => {
  const cases: Array<[string, string, string]> = [
    ["reading a property of undefined", `const user = undefined; user.name`, "TypeError: Cannot read properties of undefined (reading 'name')"],
    ["reading a property of null", `null.length`, "TypeError: Cannot read properties of null (reading 'length')"],
    ["reading a property that is not there of a property that is", `const o = {}; o.a.b.c`, "TypeError: Cannot read properties of undefined (reading 'b')"],
    ["writing a property of undefined", `let o; o.x = 1`, "TypeError: Cannot set properties of undefined (setting 'x')"],
    ["writing a property of null", `null.x = 1`, "TypeError: Cannot set properties of null (setting 'x')"],
    ["a name that is not defined", `total + 1`, "ReferenceError: total is not defined"],
    ["a name used before its let", `x; let x = 1`, "ReferenceError: Cannot access 'x' before initialization"],
    ["a symbol in a template", `const s = Symbol("s"); \`\${s}\``, "TypeError: Cannot convert a Symbol value to a string"],
    ["a symbol added to a string", `Symbol("s") + ""`, "TypeError: Cannot convert a Symbol value to a string"],
    ["a symbol turned into a number", `+Symbol("s")`, "TypeError: Cannot convert a Symbol value to a number"],
    ["reduce of an empty array", `[].reduce((a, b) => a + b)`, "TypeError: Reduce of empty array with no initial value"],
    ["reduceRight of an empty array", `[].reduceRight((a, b) => a + b)`, "TypeError: Reduce of empty array with no initial value"],
    ["an array of a length that cannot be", `new Array(-1)`, "RangeError: Invalid array length"],
    ["toString of a symbol method on something that is not a symbol", `Symbol.prototype.toString.call(1)`, "TypeError: Symbol.prototype.toString requires that 'this' be a Symbol"],
    ["valueOf of a symbol method on something that is not a symbol", `Symbol.prototype.valueOf.call("s")`, "TypeError: Symbol.prototype.valueOf requires that 'this' be a Symbol"],
    ["the description of something that is not a symbol", `Object.getOwnPropertyDescriptor(Symbol.prototype, "description").get.call(1)`, "TypeError: Symbol.prototype.description requires that 'this' be a Symbol"],
    ["an index that with is given out of range", `[1].with(3, 1)`, "RangeError: Invalid index : 3"],
    ["Object.groupBy of null", `Object.groupBy(null, (x) => x);`, "TypeError: Object.groupBy called on null or undefined"],
    ["Map.groupBy of undefined", `Map.groupBy(undefined, (x) => x);`, "TypeError: Map.groupBy called on null or undefined"],
    ["Promise.withResolvers of a value that is not an object", `Promise.withResolvers.call(1);`, "TypeError: Promise.withResolvers called on non-object"],
    ["reduce of an iterator that is done", `[].values().reduce((a) => a);`, "TypeError: Reduce of a done iterator with no initial value"],
    ["normalize with a form that is not one", `"a".normalize("bogus");`, "RangeError: The normalization form should be one of NFC, NFD, NFKC, NFKD."],
    ["a property of a frozen object written in strict code", `"use strict";\nconst o = Object.freeze({ a: 1 });\no.a = 2;`, "TypeError: Cannot assign to read only property 'a' of object '#<Object>'"],
    ["an increment of a read-only property of a frozen object", `"use strict";\nconst o = Object.freeze({ a: 1 });\no.a++;`, "TypeError: Cannot assign to read only property 'a' of object '#<Object>'"],
    ["a read-only property of an instance of a class", `"use strict";\nclass Foo { constructor() { Object.defineProperty(this, "k", { value: 1 }); } }\nconst f = new Foo();\nf.k = 2;`, "TypeError: Cannot assign to read only property 'k' of object '#<Foo>'"],
    ["a read-only property of an object that the program does not show", `"use strict";\nfunction set(o) {\n  o.a = 2;\n}\nset([Object.freeze({ a: 1 })].at(0));`, "TypeError: 'a' is read-only"],
    ["a WeakRef of a value that is not an object", `new WeakRef(1);`, "TypeError: WeakRef: invalid target"],
    ["a FinalizationRegistry without a cleanup function", `new FinalizationRegistry();`, "TypeError: FinalizationRegistry: cleanup must be callable"],
    ["a FinalizationRegistry holding its own target", `const t = {};\nnew FinalizationRegistry(() => {}).register(t, t);`, "TypeError: FinalizationRegistry.prototype.register: target and holdings must not be same"],
    ["a write to a getter-only property of a class instance in strict code", `"use strict";\nclass G { get only() { return 1; } }\nconst g = new G();\ng.only = 5;`, "TypeError: Cannot set property only of #<G> which has only a getter"],
    ["a write to a getter-only property of a literal in strict code", `"use strict";\nconst o = { get only() { return 1; } };\no.only = 5;`, "TypeError: Cannot set property only of #<Object> which has only a getter"],
    ["a private method of an object of another class", `class A { #m() { return 1; } static t(o) { return o.#m(); } }\nA.t({});`, "TypeError: Receiver must be an instance of class A"],
    ["a private getter of an object of another class, on its own line", `class Counter {\n  get #g() { return 1; }\n  static r(o) {\n    return o.#g;\n  }\n}\nCounter.r({});`, "TypeError: Receiver must be an instance of class Counter"],
    ["a private method of an anonymous class", `const A = class { #m() { return 1; } static t(o) { return o.#m(); } };\nA.t({});`, "TypeError: Receiver must be an instance of class anonymous"],
    ["a static private method of another class", `class A { static #s() { return 1; } static t(o) { return o.#s(); } }\nA.t({});`, "TypeError: Receiver must be class A"],
    ["a call of a parenthesised or", `let a = 1, b = 0;\n(a || b)();`, "TypeError: (a || b) is not a function"],
    ["a call of a parenthesised member", `const obj = {};\n(obj.f)();`, "TypeError: obj.f is not a function"],
    ["a call of a comma expression", `const obj = {};\n(0, obj.f)();`, "TypeError: (0 , obj.f) is not a function"],
    ["a call of void 0", `(void 0)();`, "TypeError: (void 0) is not a function"],
    ["a property defined on a frozen object", `Object.defineProperty(Object.freeze({}), "x", { value: 1 });`, "TypeError: Cannot define property x, object is not extensible"],
    ["a property added to a frozen object in strict code", `"use strict";\nconst o = Object.freeze({});\no.x = 1;`, "TypeError: Cannot add property x, object is not extensible"],
    ["union of a set with a value that is not a set", `new Set().union(1);`, "TypeError: Set.prototype.union argument must be an object"],
    ["isSubsetOf of a set with a value that is not a set", `new Set().isSubsetOf("ab");`, "TypeError: Set.prototype.isSubsetOf argument must be an object"],
    ["a for-of loop over an object", `const obj = { a: 1 }; for (const x of obj) {}`, "TypeError: obj is not iterable"],
    ["a spread of an object", `const obj = {}; const all = [...obj]`, "TypeError: obj is not iterable"],
    ["an array pattern of a name that is not iterable", `let u; const [q] = u`, "TypeError: u is not iterable"],
    ["a spread of undefined", `[...undefined]`, "TypeError: undefined is not iterable"],
    ["an array pattern of null", `const [q] = null`, "TypeError: null is not iterable"],
    ["an array pattern of undefined", `const [q] = undefined`, "TypeError: undefined is not iterable"],
    ["a key list of null", `Object.keys(null)`, "TypeError: Cannot convert undefined or null to object"],
    ["an entry list of undefined on a line of its own", `const found = Object.entries(undefined);`, "TypeError: Cannot convert undefined or null to object"],
    ["a for-of loop over a method that is not called", `const m = new Map(); for (const e of m.entries) {}`, "TypeError: m.entries is not iterable"],
    ["a date that is not a date", `new Date("nope").toISOString()`, "RangeError: Invalid time value"],
    ["a bad escape in a URI", `decodeURIComponent("%")`, "URIError: URI malformed"],
    ["a bad byte in a URI", `decodeURI("%C0%80")`, "URIError: URI malformed"],
    ["this used before super", `class A {} class B extends A { constructor() { this.x = 1 } } new B()`, "ReferenceError: Must call super constructor in derived class before accessing 'this' or returning from derived constructor"],
    ["a method that is not there", `const o = {}; o.method()`, "TypeError: o.method is not a function"],
    ["a name that is not a function", `let n = 5; n()`, "TypeError: n is not a function"],
    ["a chain of names that is not a function", `const obj = { inner: {} }; obj.inner.run(1, 2)`, "TypeError: obj.inner.run is not a function"],
    ["a new of a chain that is not a constructor", `const o = {}; new o.K()`, "TypeError: o.K is not a constructor"],
    ["a call of the result of a call", `const f = () => 1; f()()`, "TypeError: f(...) is not a function"],
    ["a method of the result of a call", `const f = () => ({}); f().go()`, "TypeError: f(...).go is not a function"],
    ["a method of a new instance", `class Sq {}\nnew Sq(1).nope()`, "TypeError: (intermediate value).nope is not a function"],
    ["a chain on a new instance", `class Sq { a = {} }\nconst r = new Sq().a.b(2)`, "TypeError: (intermediate value).a.b is not a function"],
    ["a method of a new instance of a built-in", `new Date().foo()`, "TypeError: (intermediate value).foo is not a function"],
    ["a method of a new instance of a name in a chain", `const ns = { Sq: class {} }; console.log(new ns.Sq(1).nope())`, "TypeError: (intermediate value).nope is not a function"],
    ["a call of a new instance", `class Sq {}\nnew Sq(1)()`, "TypeError: (intermediate value) is not a function"],
    ["a method of the result of a call that is not a new", `function f() { return {} } f().go()`, "TypeError: f(...).go is not a function"],
    ["a new of an expression that is not a constructor", `new (() => 1)()`, "TypeError: (intermediate value) is not a constructor"],
    ["a method of this", `class K { m() { this.zz() } } new K().m()`, "TypeError: this.zz is not a function"],
    ["a method awaited at the top", `const q = {}; await q.later()`, "TypeError: q.later is not a function"],
    ["a method on a later line", `const ok = 1;\nconst o = {};\n  o.run()`, "TypeError: o.run is not a function"],
    ["an assignment to a const", `const c = 1; c = 2`, "TypeError: Assignment to constant variable."],
    ["an update of a const", `const n = 1; n++`, "TypeError: Assignment to constant variable."],
    ["a compound assignment to a const on a later line", `const total = 0;\nfor (const v of [1]) total += v`, "TypeError: Assignment to constant variable."],
    ["a method in a type-annotated snippet", `const o: any = {}; o.method(1 as number)`, "TypeError: o.method is not a function"],
  ];

  for (const [name, code, expected] of cases) {
    test(name, async () => {
      expect(await failure(code)).toBe(expected);
    });
  }

  test("when it is printed, not only when it ends the run", async () => {
    expect(await logged(`try { null.x } catch (e) { console.log(e); console.log([e]) }`)).toEqual([
      "TypeError: Cannot read properties of null (reading 'x')",
      "[ [TypeError: Cannot read properties of null (reading 'x')] ]",
    ]);
    expect(await logged(`queueMicrotask(() => nope); console.log("after")`)).toEqual(["after", "Uncaught ReferenceError: nope is not defined"]);
  });

  test("names a call that is not a function where the call is, and keeps the engine's message", async () => {
    expect(await logged(`try { const o = {}; o.go() } catch (e) { console.log(e, "|", e.message) }`)).toEqual([
      "TypeError: o.go is not a function | not a function",
    ]);
    expect(await logged(`queueMicrotask(() => { const q = {}; q.run() }); console.log("after")`)).toEqual([
      "after",
      "Uncaught TypeError: q.run is not a function",
    ]);
  });

  test("keeps the message of an error that the program makes, where the engine has the same words", async () => {
    expect(await failure(`const callback = 5;\nif (typeof callback !== "function") throw new TypeError("not a function");`)).toBe("TypeError: not a function");
    expect(await failure(`String(new TypeError("value is not iterable"))`)).toBe("ok: TypeError: value is not iterable");
    expect(await failure(`function check(n) {\n  if (n < 1) throw RangeError("must be positive");\n}\ncheck(0);`)).toBe("RangeError: must be positive");
    expect(await failure(`class Refused extends TypeError {}\nthrow new Refused("not a function")`)).toBe("Refused [TypeError]: not a function");
    expect(await failure(`class Refused extends TypeError { constructor(m) { super(m); } }\nthrow new Refused("not a function")`)).toBe("Refused [TypeError]: not a function");
    expect(await failure(`(() => { class Refused extends TypeError {}\nthrow new Refused("not a function"); })()`)).toBe("Refused [TypeError]: not a function");
    expect(await failure(`(() => { const kinds = { type: TypeError };\nthrow new kinds.type("not a function"); })()`)).toBe("TypeError: not a function");
    expect(await failure(`throw Reflect.construct(TypeError, ["not a function"])`)).toBe("TypeError: not a function");
    // The engine's own error at the same place.
    expect(await failure(`const TypeProblem = 5;\nthrow new TypeProblem("x");`)).toBe("TypeError: TypeProblem is not a constructor");
    // The same, where what the program would have said is what the engine says.
    expect(await failure(`TypeError = 5;\nthrow new TypeError("not a function");`)).toBe("TypeError: TypeError is not a constructor");
    expect(await failure(`const kinds = { type: 5 };\nthrow new kinds.type("not a function");`)).toBe("TypeError: kinds.type is not a constructor");
  });

  test("leaves other errors alone", async () => {
    expect(await failure(`throw new Error("x is not defined")`)).toBe("Error: x is not defined");
    expect(await failure(`throw new URIError("custom")`)).toBe("URIError: custom");
    expect(await failure(`throw new TypeError("cannot read property of the moon")`)).toBe("TypeError: cannot read property of the moon");
  });

  test("leaves the messages it cannot improve as they are", async () => {
    expect(await failure(`throw new RangeError("out of range")`)).toBe("RangeError: out of range");
  });
});

describe("code that stops before its end", () => {
  test("is reported as the end of the input, not as a bracket the user did not write", async () => {
    for (const code of ["1 +", "[1, 2, 3].map(x => {", "function f() {\n  return 1 +", "const a = 1;\nlet b = 2 +", "x => "]) {
      expect(await failure(code)).toBe("SyntaxError: Unexpected end of input");
    }
  });

  test("words a token the user did write as Node does", async () => {
    expect(await failure("let b = ;")).toBe("SyntaxError: Unexpected token ';'");
    expect(await failure("'abc")).toBe("SyntaxError: Invalid or unexpected token");
  });
});
