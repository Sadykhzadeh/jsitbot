import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What a program logged, and the error that ended it, one to a line.
async function output(code: string): Promise<string[]> {
  const execution = await sandbox.execute(code);

  return execution.ok ? execution.logs : [...execution.logs, `error: ${execution.error}`];
}

// Node has no decorators. Each list of lines is what Node 26.15.1 prints for the
// output of tsc 7.0.2 for the same program, with two exceptions, which are
// marked: the metadata of a decoration, where tsc gives nothing because V8 has
// no Symbol.metadata and Bun gives the object the proposal asks for, and a
// decorator that is not a function, where tsc names a piece of its own helper.
describe("decorators", () => {
  const rows: Array<[string, string, string[]]> = [
    ["access get set has", "const seen = [];\nfunction d(value, ctx) { seen.push([typeof ctx.access.get, typeof ctx.access.set, typeof ctx.access.has].join(',')); return value; }\nclass A { @d x = 1; @d accessor y = 2; @d m() {} @d get g() { return 1; } @d set s(v) {} }\nconsole.log(seen.join('|'));", ["function,function,function|function,undefined,function|function,undefined,function|undefined,function,function|function,function,function"]],
    ["access reads instance", "let read;\nfunction d(value, ctx) { read = ctx.access; return value; }\nclass A { @d x = 7; }\nconst a = new A();\nconsole.log(read.get(a), read.has(a), read.has({}));\nread.set(a, 9);\nconsole.log(a.x);", ["7 true false", "9"]],
    ["accessor in a loop", "function d(value, ctx) { return value; }\nconst made = [];\nfor (let i = 0; i < 2; i++) {\n  class A { @d accessor x = i; }\n  made.push(new A());\n}\nconsole.log(made.map((each) => each.x).join('|'));", ["0|1"]],
    ["accessor non object", "function d() { return 5; }\nclass A { @d accessor x = 1; }", ["error: TypeError: Object expected"]],
    ["accessor result", "function d(value, ctx) {\n  return { get() { return value.get.call(this) + 1; }, set(v) { value.set.call(this, v * 2); }, init(initial) { return initial + 100; } };\n}\nclass A { @d accessor x = 1; }\nconst a = new A();\nconsole.log(a.x);\na.x = 5;\nconsole.log(a.x);", ["102", "11"]],
    ["add initializer order", "const seen = [];\nfunction d(tag) { return (v, c) => { c.addInitializer(function () { seen.push(tag + ':' + (typeof this)); }); }; }\n@d('class')\nclass A {\n  @d('m') m() {}\n  @d('sm') static sm() {}\n}\nseen.push('--');\nnew A();\nconsole.log(seen.join('|'));", ["sm:function|class:function|--|m:object"]],
    ["class name", "function d(value, ctx) { console.log(ctx.name, value.name); return value; }\nconst C = @d class {};\nconsole.log(C.name);", ["C C", "C"]],
    ["class replacement", "function rename(value, ctx) { return class extends value { static tag = 'wrapped'; }; }\n@rename\nclass A { static base = 1; }\nconsole.log(A.tag, A.base, A.name);", ["wrapped 1 "]],
    ["classes in a loop", "function d(value, ctx) { return value; }\nconst made = [];\nfor (let i = 0; i < 2; i++) {\n  class A { @d #x = i; get v() { return this.#x; } }\n  made.push(new A());\n}\nconsole.log(made.map((each) => each.v).join('|'));", ["0|1"]],
    ["computed name", "const key = 'q' + 1;\nfunction d(value, ctx) { console.log(ctx.kind, String(ctx.name)); return value; }\nclass A { @d [key]() { return 1; } }\nconsole.log(new A().q1());", ["method q1", "1"]],
    ["decorator sees undefined for field", "function d(value, ctx) { console.log(value === undefined, ctx.kind); return value; }\nclass A { @d x = 1; }\nnew A();", ["true field"]],
    ["descriptor shape", "function d(value, ctx) { return value; }\nclass A { @d m() {} @d accessor a = 1; @d get g() { return 1; } }\nconst md = Object.getOwnPropertyDescriptor(A.prototype, 'm');\nconst ad = Object.getOwnPropertyDescriptor(A.prototype, 'a');\nconsole.log(md.enumerable, md.writable, md.configurable, ad.enumerable, ad.configurable, typeof ad.get, typeof ad.set);", ["false true true false true function function"]],
    ["expression order", "const seen = [];\nfunction mk(tag) { seen.push('eval ' + tag); return () => { seen.push('run ' + tag); }; }\nclass A {\n  @mk('first') @mk('second') m() {}\n}\nconsole.log(seen.join('|'));", ["eval first|eval second|run second|run first"]],
    ["field initializer chain", "function add(n) { return (value, ctx) => (initial) => initial + n; }\nclass A { @add(1) @add(2) x = 10; }\nconsole.log(new A().x);", ["13"]],
    ["field initializer this", "function d(value, ctx) { return function (initial) { return initial + this.base; }; }\nclass A { base = 5; @d x = 1; }\nconsole.log(new A().x);", ["6"]],
    ["field is own", "function d(value, ctx) { return value; }\nclass A { @d x = 1; @d accessor y = 2; }\nconsole.log(Object.keys(new A()).join('|'));", ["x"]],
    ["function names", "const names = [];\nfunction d(value, ctx) { names.push(value === undefined ? 'undefined' : value.name); return value; }\nclass A { @d m() {} @d get g() { return 1; } @d set g(v) {} @d #p() {} @d accessor a = 1; }\nconsole.log(names.join('|'));", ["m|get g|set g|#p|"]],
    ["getter setter", "const seen = [];\nfunction d(value, ctx) { seen.push(ctx.kind); return function () { return value.call(this) + 1; }; }\nclass A { #v = 1; @d get g() { return this.#v; } }\nconsole.log(seen.join('|'), new A().g);", ["getter 2"]],
    ["inheritance super", "function d(value, ctx) { return function () { return value.call(this) + 1; }; }\nclass A { m() { return 1; } }\nclass B extends A { @d m() { return super.m() + 10; } }\nconsole.log(new B().m());", ["12"]],
    ["late initializer", "let keep;\nfunction d(value, ctx) { keep = ctx.addInitializer; return value; }\nclass A { @d m() {} }\nkeep(function () {});", ["error: TypeError: Cannot add initializers after decoration has completed"]],
    ["metadata", "function d(value, ctx) { console.log('metadata ' + (ctx.metadata === undefined)); return value; }\n@d\nclass A { @d m() {} }\nconsole.log('symbol ' + typeof Symbol.metadata);", ["metadata false", "metadata false", "symbol undefined"]],
    ["method replacement", "function twice(value, ctx) { return function (...a) { return value.apply(this, a) * 2; }; }\nclass A { @twice m() { return 21; } }\nconsole.log(new A().m());", ["42"]],
    ["not a function", "const bad = 1;\nclass B { @bad m() {} }", ["error: TypeError: The decorator of m is not a function"]],
    ["order of application", "const seen = [];\nfunction d(tag) { return (v, c) => { seen.push(tag + ':' + c.kind + ':' + String(c.name)); }; }\n@d('C')\nclass A {\n  @d('m') m() {}\n  @d('sm') static sm() {}\n  @d('f') f = 1;\n  @d('sf') static sf = 2;\n  @d('g') get g() { return 1; }\n  @d('a') accessor a = 1;\n  @d('sa') static accessor sa = 1;\n}\nnew A();\nconsole.log(seen.join('|'));", ["sm:method:sm|sa:accessor:sa|m:method:m|g:getter:g|a:accessor:a|sf:field:sf|f:field:f|C:class:A"]],
    ["private accessor", "function d(value, ctx) { return { get() { return value.get.call(this) + 1; } }; }\nclass A { @d accessor #x = 1; get v() { return this.#x; } }\nconsole.log(new A().v);", ["2"]],
    ["private field", "function d(value, ctx) { return (initial) => initial * 3; }\nclass A { @d #x = 2; get v() { return this.#x; } }\nconsole.log(new A().v);", ["6"]],
    ["private in", "function d(value, ctx) { return value; }\nclass A { @d #x = 1; static has(o) { return #x in o; } }\nconsole.log(A.has(new A()), A.has({}));", ["true false"]],
    ["private increment", "function d(value, ctx) { return value; }\nclass A { @d accessor #x = 1; bump() { this.#x++; this.#x += 10; return this.#x; } }\nconsole.log(new A().bump());", ["12"]],
    ["private method", "function d(value, ctx) { return function (...a) { return value.apply(this, a) + '!'; }; }\nclass A { @d #m() { return 'hi'; } run() { return this.#m(); } }\nconsole.log(new A().run());", ["hi!"]],
    ["returns non function", "function d() { return 5; }\nclass A { @d m() {} }", ["error: TypeError: Function expected"]],
    ["setter only", "const seen = [];\nfunction d(value, ctx) { seen.push(ctx.kind); return function (v) { value.call(this, v * 10); }; }\nclass A { v = 0; @d set s(x) { this.v = x; } }\nconst a = new A(); a.s = 4;\nconsole.log(seen.join('|'), a.v);", ["setter 40"]],
    ["static field value", "function d(value, ctx) { return (initial) => initial + 1; }\nclass A { @d static n = 1; }\nconsole.log(A.n);", ["2"]],
    ["static private method", "function d(value, ctx) { return function () { return value.call(this) + 1; }; }\nclass A { @d static #m() { return 1; } static run() { return A.#m(); } }\nconsole.log(A.run());", ["2"]],
    ["symbol name", "const s = Symbol('tag');\nfunction d(value, ctx) { console.log(ctx.kind, typeof ctx.name, String(ctx.name)); return value; }\nclass A { @d [s]() { return 1; } }\nconsole.log(new A()[s]());", ["method symbol Symbol(tag)", "1"]],
    ["throwing decorator", "function d() { throw new Error('nope'); }\nclass A { @d m() {} }", ["error: Error: nope"]],
  ];

  for (const [name, code, expected] of rows) {
    test(name, async () => {
      expect(await output(code)).toEqual(expected);
    });
  }
});
