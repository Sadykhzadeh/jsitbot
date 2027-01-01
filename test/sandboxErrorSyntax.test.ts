import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that does not parse and the first line Node 26.13.0 printed for it.
// Only the messages that do not depend on where the error is are here.
const CASES: Array<[string, string]> = [
  ["let x = ;", "SyntaxError: Unexpected token ';'"],
  ["foo(,)", "SyntaxError: Unexpected token ','"],
  ["foo(1,,2)", "SyntaxError: Unexpected token ','"],
  ["x => { return }; => 1", "SyntaxError: Unexpected token '=>'"],
  ["function* g() { yield = 1 }", "SyntaxError: Unexpected token '='"],
  ["x = `${}`", "SyntaxError: Unexpected token '}'"],
  ["const x;", "SyntaxError: Missing initializer in const declaration"],
  ["1 = 2", "SyntaxError: Invalid left-hand side in assignment"],
  ["a++ = 1", "SyntaxError: Invalid left-hand side in assignment"],
  ["function f(a, a) { \"use strict\" }", "SyntaxError: Duplicate parameter name not allowed in this context"],
  ["class A { constructor() {} constructor() {} }", "SyntaxError: A class may only have one constructor"],
  ["switch (1) { default: default: }", "SyntaxError: More than one default clause in switch statement"],
  ["new.target", "SyntaxError: new.target expression is not allowed here"],
  ["super()", "SyntaxError: 'super' keyword unexpected here"],
  ["super.x", "SyntaxError: 'super' keyword unexpected here"],
  ["let let = 1", "SyntaxError: let is disallowed as a lexically bound name"],
  ["var 1a = 1", "SyntaxError: Invalid or unexpected token"],
  ["0b12", "SyntaxError: Invalid or unexpected token"],
  ["/unterminated", "SyntaxError: Invalid regular expression: missing /"],
  ["export default 1", "SyntaxError: Unexpected token 'export'"],
];

describe("syntax errors that do not depend on where they are", () => {
  for (const [code, expected] of CASES) {
    test(`are worded as Node words them: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error.split("\n")[0]).toBe(expected);
    });
  }

  test("keep the place of the error", async () => {
    const result = await sandbox.execute("const a = 1;\nlet x = ;");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.line).toBe(2);
      expect(result.column).toBe(9);
    }
  });

  test("are worded for code that the program evaluates itself", async () => {
    const rows: Array<[string, string]> = [
      ["let x = ;", "SyntaxError: Unexpected token ';'"],
      ["const y;", "SyntaxError: Missing initializer in const declaration"],
      ["1 = 2", "SyntaxError: Invalid left-hand side in assignment"],
    ];
    for (const [code, expected] of rows) {
      const result = await sandbox.execute(`eval(${JSON.stringify(code)})`);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });
});

// A script compile stops at a top-level await or return, so the error after it
// has to be found in the body of a function. The lines are Node 26.13's.
describe("a syntax error after a top-level await or return", () => {
  const cases: Array<[string, string, string, number]> = [
    ["a bad regular expression", "await 1;\n\nconst r = /(/;", "SyntaxError: Invalid regular expression: /(/: Unterminated group", 3],
    ["a label used twice", "const a = await 1;\nlabel: label: a;", "SyntaxError: Label 'label' has already been declared", 2],
    ["a variable declared twice after a return", "if (!Math) return;\nlet x;\nlabel: label: x;", "SyntaxError: Label 'label' has already been declared", 3],
    ["an export", "const a = await 1;\nexport default a;", "SyntaxError: Unexpected token 'export'", 2],
  ];

  for (const [name, code, error, line] of cases) {
    test(name, async () => {
      const execution = await sandbox.execute(code);

      expect(execution.ok ? [] : [execution.error, execution.line]).toEqual([error, line]);
    });
  }
});
