import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("syntax errors about declarations and jumps", () => {
  test("a name declared twice is named, wherever the code ends", async () => {
    expect(await failure("let a; let a")).toBe("SyntaxError: Identifier 'a' has already been declared");
    expect(await failure("let abc = 1;\nlet abc = 2;")).toBe("SyntaxError: Identifier 'abc' has already been declared");
    expect(await failure("const x = 1; var x")).toBe("SyntaxError: Identifier 'x' has already been declared");
    expect(await failure("var x; let x")).toBe("SyntaxError: Identifier 'x' has already been declared");
    expect(await failure("const [a, b, a] = []")).toBe("SyntaxError: Identifier 'a' has already been declared");
    expect(await failure("function f(p) { let p }")).toBe("SyntaxError: Identifier 'p' has already been declared");
  }, 30_000);

  test("a break or a continue outside a loop is illegal", async () => {
    expect(await failure("break")).toBe("SyntaxError: Illegal break statement");
    expect(await failure("function f() { break }")).toBe("SyntaxError: Illegal break statement");
    expect(await failure("continue")).toBe("SyntaxError: Illegal continue statement: no surrounding iteration statement");
    expect(await failure("if (1) continue")).toBe("SyntaxError: Illegal continue statement: no surrounding iteration statement");
  }, 30_000);
});

/**
 * One test a row: the program, the message Node 26.15 has for it without its types, and
 * the line and the column of the caret, which is where the engine stopped or nearer to
 * the mistake, and not always where Node puts its own.
 */
function rows(title: string, table: Array<[code: string, message: string, at: string]>): void {
  describe(title, () => {
    for (const [code, message, at] of table) {
      test(code, async () => {
        const result = await sandbox.execute(code);
        expect(result.ok ? "ok" : result.error).toBe(`SyntaxError: ${message}`);
        if (!result.ok) expect(`${result.line}:${result.column}`).toBe(at);
      });
    }
  });
}

rows("a name in another alphabet is named whole", [
  ["привет мир", "Unexpected identifier 'мир'", "1:8"],
  ["let имя = 5 let b = 1", "Unexpected identifier 'let'", "1:13"],
  ["let имя = 1; let имя = 2", "Identifier 'имя' has already been declared", "1:18"],
]);

rows("a call of more than a name whose arguments go wrong", [
  ["a[0](c d)", "missing ) after argument list", "1:8"],
  ["`${a(b c)}`", "missing ) after argument list", "1:8"],
  ["const o = { a: 1 };\no.a(b c)", "missing ) after argument list", "2:7"],
  ["class A extends B { constructor() { super(a b) } }", "missing ) after argument list", "1:45"],
]);

rows("a call that is not closed", [
  ["f(1, 2", "missing ) after argument list", "1:7"],
  ["console.log(\"hi\"\n", "missing ) after argument list", "1:17"],
  ["foo(bar(1)", "missing ) after argument list", "1:11"],
  ["[1, 2].map(x => { return x * 2 }", "missing ) after argument list", "1:33"],
  ["const n: number = Math.max(1, 2", "missing ) after argument list", "1:32"],
  // More than the parenthesis is missing here.
  ["f(1,", "Unexpected end of input", "1:5"],
  ["f([1, 2", "Unexpected end of input", "1:8"],
  ["f(a ? b", "Unexpected end of input", "1:8"],
  ["const n: number = f(a ? 1", "Unexpected end of input", "1:26"],
  ["function f(a", "Unexpected end of input", "1:13"],
]);

const AWAIT = "await is only valid in async functions and the top level bodies of modules";
rows("an await in a function that is not async is pointed at", [
  ["function h() { const r = await fetch('x'); return r }", AWAIT, "1:26"],
  ["const h = () => { await 1 }", AWAIT, "1:19"],
  ["[1].forEach(x => { await x })", AWAIT, "1:20"],
  ["const h = () => await 1", AWAIT, "1:17"],
  ["async function f() {\n  [1].map(x => { await g(x) })\n}", AWAIT, "2:18"],
  ["class A { m() { return await 1 } }", AWAIT, "1:24"],
  ["const o = { m() { if (1) { await 1 } } }", AWAIT, "1:28"],
  ["const f = (n: number): void => { await g(n) }", AWAIT, "1:34"],
  ["function f(n: number): Promise<void> { await g(n) }", AWAIT, "1:40"],
  ["await 1;\n[1].map(x => { await g(x) })", AWAIT, "2:16"],
  // Node names the token after the await in these, which does not say what is wrong.
  ["function f() { `${await g()}` }", AWAIT, "1:19"],
  ["[1].map(x => await g(x))", AWAIT, "1:14"],
  ["function f() { for await (const x of y) {} }", AWAIT, "1:20"],
]);
test("an await at the top level is not blamed for a mistake after it", async () => {
  for (const code of ["const a = await 1;\nconst f = x => x\nawait a b", "if (1) { await 1 2 }", "const o = { a: 1 };\nawait o p"]) {
    expect(await failure(code), code).not.toContain("await is only valid");
  }
});

rows("a mistake in code that awaits is worded like any other", [
  ["async function f() { await 1; a b }", "Unexpected identifier 'b'", "1:33"],
  ["async function f() { await 1 }\nif x > 1 {}", "Unexpected identifier 'x'", "2:4"],
  ["async function f() { await 1 }\nlet class = 1", "Unexpected token 'class'", "2:5"],
  ["async function f() { await 1 }\nlet xs = [1 2]", "Unexpected number", "2:13"],
  ["async function f() { await 1 }\nconsole.log(a b)", "missing ) after argument list", "2:15"],
  ["// await\na b", "Unexpected identifier 'b'", "2:3"],
]);

rows("a const without a value is said to be one when the code ends there", [
  ["let a = 1;; let b; const c", "Missing initializer in const declaration", "1:26"],
  ["const a = 1, b", "Missing initializer in const declaration", "1:14"],
]);

rows("a pattern without a value", [
  ["let { a };", "Missing initializer in destructuring declaration", "1:5"],
  ["const {a, b: [c]}\nf()", "Missing initializer in destructuring declaration", "1:7"],
  ["let {a}, b = 1", "Missing initializer in destructuring declaration", "1:5"],
  ["const { a, b = require(\"a\")", "Unexpected end of input", "1:28"],
  ["const [1] = c", "Invalid destructuring assignment target", "1:8"],
]);

rows("a power of a negated value", [
  ["-1 ** 2", "Unary operator used immediately before exponentiation expression. Parenthesis must be used to disambiguate operator precedence", "1:4"],
  ["x ** ** 2", "Unexpected token '**'", "1:6"],
]);

rows("a value that cannot be counted up or down", [
  ["1++", "Invalid left-hand side expression in postfix operation", "1:2"],
  ["(a + b)--", "Invalid left-hand side expression in postfix operation", "1:8"],
  ["++1", "Invalid left-hand side expression in prefix operation", "1:1"],
  ["let i = 0;\n++i++;\ni", "Invalid left-hand side expression in prefix operation", "2:1"],
]);

rows("a label that is not there", [
  ["x: for (;;) { break y }", "Undefined label 'y'", "1:21"],
  ["for (;;) { continue y }", "Undefined label 'y'", "1:21"],
  ["x: { continue x }", "Illegal continue statement: 'x' does not denote an iteration statement", "1:15"],
  ["x: { x: 1 }", "Label 'x' has already been declared", "1:6"],
]);

rows("a reserved word", [
  ["const enum = 1", "Unexpected reserved word", "1:7"],
  ["x = enum", "Unexpected reserved word", "1:5"],
  ["enum = 1", "Unexpected reserved word", "1:1"],
  ["async function f() { let await = 1 }", "Unexpected reserved word", "1:26"],
  ["\"use strict\"; let public = 1", "Unexpected strict mode reserved word", "1:19"],
  ["class A { m() { let static = 1 } }", "Unexpected strict mode reserved word", "1:21"],
]);
test("a word that only strict code reserves is a name elsewhere", async () => {
  expect(await failure("let public = 1; public")).toBe("ok: 1");
  expect(await failure("let a public = 1")).toBe("SyntaxError: Unexpected identifier 'public'");
});

rows("what strict code does not allow", [
  ["\"use strict\"; let arguments", "Unexpected eval or arguments in strict mode", "1:19"],
  ["\"use strict\"; eval = 1", "Unexpected eval or arguments in strict mode", "1:15"],
  ["class A { m(eval) {} }", "Unexpected eval or arguments in strict mode", "1:13"],
  ["class A { m() { delete x } }", "Delete of an unqualified identifier in strict mode.", "1:26"],
  ["class A { m() { with (a) {} } }", "Strict mode code may not include a with statement", "1:17"],
]);

rows("an escape that is wrong is pointed at", [
  ["\"\\u{zz}\"", "Invalid Unicode escape sequence", "1:2"],
  ["const path = \"C:\\users\\foo\"", "Invalid Unicode escape sequence", "1:17"],
  ["const path = \"C:\\temp\\xampp\"", "Invalid hexadecimal escape sequence", "1:22"],
  ["'😀 \\x1'", "Invalid hexadecimal escape sequence", "1:4"],
  ["`a${1}\\u12`", "Invalid Unicode escape sequence", "1:7"],
  ["`\\01`", "Octal escape sequences are not allowed in template strings.", "1:2"],
  ["\"use strict\"; \"a\\01\"", "Octal escape sequences are not allowed in strict mode.", "1:17"],
]);

rows("a separator of digits that is out of its place", [
  ["1_", "Numeric separators are not allowed at the end of numeric literals", "1:1"],
  ["x = 1_000_.5", "Numeric separators are not allowed at the end of numeric literals", "1:5"],
  ["1__0", "Only one underscore is allowed as numeric separator", "1:1"],
  ["0_1", "Numeric separator can not be used after leading 0.", "1:1"],
  ["3px", "Invalid or unexpected token", "1:1"],
]);

rows("a private name and a character that begins nothing", [
  ["#x", "Private field '#x' must be declared in an enclosing class", "1:1"],
  ["class A { m() { return this.#y } }", "Private field '#y' must be declared in an enclosing class", "1:29"],
  ["const a = {};\na.#x", "Private field '#x' must be declared in an enclosing class", "2:3"],
  ["class A { #x; #x }", "Identifier '#x' has already been declared", "1:15"],
  ["class A { #a; m() { delete this.#a } }", "Private fields can not be deleted", "1:36"],
  ["@", "Invalid or unexpected token", "1:1"],
  ["a @ b", "Invalid or unexpected token", "1:3"],
  ["a \\ b", "Invalid or unexpected token", "1:3"],
  ["# a comment\n1", "Invalid or unexpected token", "1:1"],
]);

rows("a regular expression is shown with what is wrong with it", [
  ["/(/", "Invalid regular expression: /(/: Unterminated group", "1:1"],
  ["const s = \"a1\";\ns.match(/(\\d+/g)", "Invalid regular expression: /(\\d+/g: Unterminated group", "2:9"],
  ["/a)/", "Invalid regular expression: /a)/: Unmatched ')'", "1:1"],
  ["/a**/", "Invalid regular expression: /a**/: Nothing to repeat", "1:1"],
  ["\"a\".replace(/+/ig, \"b\")", "Invalid regular expression: /+/ig: Nothing to repeat", "1:13"],
  ["/(?=a)+/u", "Invalid regular expression: /(?=a)+/u: Invalid quantifier", "1:1"],
  ["/[b-a]/", "Invalid regular expression: /[b-a]/: Range out of order in character class", "1:1"],
  ["/[\\d-z]/u", "Invalid regular expression: /[\\d-z]/u: Invalid character class", "1:1"],
  ["/a{2,1}/", "Invalid regular expression: /a{2,1}/: numbers out of order in {} quantifier", "1:1"],
  ["/a{/u", "Invalid regular expression: /a{/u: Incomplete quantifier", "1:1"],
  ["/(?a)/", "Invalid regular expression: /(?a)/: Invalid group", "1:1"],
  ["/(?<a>.)(?<a>.)/", "Invalid regular expression: /(?<a>.)(?<a>.)/: Duplicate capture group name", "1:1"],
  ["/\\k<x>/u", "Invalid regular expression: /\\k<x>/u: Invalid named capture referenced", "1:1"],
  ["/(?<1>a)/", "Invalid regular expression: /(?<1>a)/: Invalid capture group name", "1:1"],
  ["/\\u{110000}/u", "Invalid regular expression: /\\u{110000}/u: Invalid Unicode escape", "1:1"],
  ["/\\u{41}\\-/u", "Invalid regular expression: /\\u{41}\\-/u: Invalid escape", "1:1"],
  ["/\\p{Foo}/u", "Invalid regular expression: /\\p{Foo}/u: Invalid property name", "1:1"],
  ["/[(]/v", "Invalid regular expression: /[(]/v: Invalid character in character class", "1:1"],
  ["/[^\\p{RGI_Emoji}]/v", "Invalid regular expression: /[^\\p{RGI_Emoji}]/v: Negated character class may contain strings", "1:1"],
  ["/a}/u", "Invalid regular expression: /a}/u: Lone quantifier brackets", "1:1"],
]);
test("the flags of a regular expression", async () => {
  expect(await failure("/a/gig")).toBe("SyntaxError: Invalid regular expression flags");
  expect(await failure("/a/x")).toBe("SyntaxError: Invalid regular expression flags");
});

rows("a class that is declared twice, or with the name of something else", [
  ["class A {}\nclass A { m() { return 1 } }", "Identifier 'A' has already been declared", "2:7"],
  ["let a = 1;\nclass a extends Array {}", "Identifier 'a' has already been declared", "2:7"],
]);

rows("a token that does not belong is named wherever the engine stops", [
  ["function add(a, b) return a + b", "Unexpected token 'return'", "1:20"],
  ["function add(a, b)) { return a + b }", "Unexpected token ')'", "1:19"],
  ["function f() => 1", "Unexpected token '=>'", "1:14"],
  ["function f(a, , b) {}", "Unexpected token ','", "1:15"],
  ["function f(\"a\") {}", "Unexpected string", "1:12"],
  ["function 1f() {}", "Invalid or unexpected token", "1:10"],
  ["class A() {}", "Unexpected token '('", "1:8"],
  ["class A extends B, C {}", "Unexpected token ','", "1:18"],
  ["a. .b", "Unexpected token '.'", "1:4"],
  ["a && b ?? c", "Unexpected token '??'", "1:8"],
  ["try { } catch () { }", "Unexpected token ')'", "1:16"],
  ["switch (a) { foo }", "Unexpected identifier 'foo'", "1:14"],
  ["do { } until (1)", "Unexpected identifier 'until'", "1:8"],
  ["for (let x y) {}", "Unexpected identifier 'y'", "1:12"],
  ["function add(a b) {}", "Unexpected identifier 'b'", "1:16"],
  ["({ m(a b) {} })", "Unexpected identifier 'b'", "1:8"],
  ["class A { m(a b) {} }", "Unexpected identifier 'b'", "1:15"],
]);

rows("a declaration where only a statement may be", [
  ["if (1) let a = 1", "Lexical declaration cannot appear in a single-statement context", "1:8"],
  ["for (;;) const a = 1", "Unexpected token 'const'", "1:10"],
  ["if (1) class A {}", "Unexpected token 'class'", "1:8"],
  ["while (0) function f() {}", "In non-strict mode code, functions can only be declared at top level, inside a block, or as the body of an if statement.", "1:11"],
  ["if (1) async function f() {}", "Async functions can only be declared at the top level or inside a block.", "1:8"],
  ["if (1) function* f() {}", "Generators can only be declared at the top level or inside a block.", "1:8"],
]);

rows("a member of a class that may not have its name", [
  ["class A { get constructor() {} }", "Class constructor may not be an accessor", "1:15"],
  ["class A { async constructor() {} }", "Class constructor may not be an async method", "1:17"],
  ["class A { *constructor() {} }", "Class constructor may not be a generator", "1:12"],
  ["class A { constructor = 1 }", "Classes may not have a field named 'constructor'", "1:11"],
  ["class A { static prototype() {} }", "Classes may not have a static property named 'prototype'", "1:18"],
  ["class A { static { return 1 } }", "Illegal return statement", "1:20"],
]);

rows("a mistake in an object literal or an accessor", [
  ["let o = { a = 1 }", "Invalid shorthand property initializer", "1:13"],
  ["let o = { __proto__: 1, __proto__: 2 }", "Duplicate __proto__ fields are not allowed in object literals", "1:38"],
  ["let o = { get a(x) { } }", "Getter must not have any formal parameters.", "1:18"],
  ["class A { get x() {} set x() {} }", "Setter must have exactly one formal parameter.", "1:28"],
]);

rows("a mistake in the head of a for", [
  ["for (let i, j of x) {}", "Invalid left-hand side in for-of loop: Must have a single binding.", "1:11"],
  ["for (var i = 0 of x) {}", "for-of loop variable declaration may not have an initializer.", "1:16"],
  ["for (let i = 0 in x) {}", "for-in loop variable declaration may not have an initializer.", "1:16"],
  ["for (1 of [1]) {}", "Invalid left-hand side in for-loop", "1:8"],
]);
test("a for with commas for its semicolons has its first comma named", async () => {
  // Node goes on to the second `i` and says that it has already been declared.
  expect(await failure("for (let i = 0, i < 3, i++) {}")).toBe("SyntaxError: Unexpected token ','");
});

rows("a statement or a template that is not finished", [
  ["try { }", "Missing catch or finally after try", "1:8"],
  ["try { } foo", "Missing catch or finally after try", "1:9"],
  ["throw\nnew Error()", "Illegal newline after throw", "2:1"],
  ["`abc ${a b}`", "Missing } in template expression", "1:10"],
]);

rows("something after a rest element", [
  ["function f(...a, b) {}", "Rest parameter must be last formal parameter", "1:16"],
  ["function f(...a = []) {}", "Rest parameter may not have a default initializer", "1:17"],
  ["let {...a, b} = c", "Rest element must be last element", "1:10"],
  ["let [...a, b] = c", "Rest element must be last element", "1:10"],
]);

// The engine stops at the await, so these are found by the transpiler.
rows("a mistake after an await at the top level", [
  ["const a = await 1;\nbreak", "Illegal break statement", "2:1"],
  ["const a = await 1;\ncontinue", "Illegal continue statement: no surrounding iteration statement", "2:1"],
  ["const a = await 1;\nx: for (;;) { break y }", "Undefined label 'y'", "2:21"],
  ["const a = await 1;\nconst c", "Missing initializer in const declaration", "2:7"],
  ["const a = await 1;\nconst {b};", "Missing initializer in destructuring declaration", "2:7"],
  ["const a = await 1;\n\"\\u{zz}\"", "Invalid Unicode escape sequence", "2:2"],
  ["const a = await 1;\nfunction g(a, a) { \"use strict\" }", "Duplicate parameter name not allowed in this context", "2:15"],
  ["const a = await 1;\nif (a) let b = 1", "Lexical declaration cannot appear in a single-statement context", "2:8"],
  ["const a = await 1;\nclass A { get constructor() {} }", "Class constructor may not be an accessor", "2:15"],
  ["const a = await 1;\nthrow\na", "Illegal newline after throw", "2:6"],
]);

rows("what a script has no use for", [
  ["import.meta.url", "Cannot use 'import.meta' outside a module", "1:8"],
  ["new a?.b()", "Invalid optional chain from new expression", "1:6"],
  ["async function f(a = await 1) {}", "Illegal await-expression in formal parameters of async function", "1:22"],
]);
