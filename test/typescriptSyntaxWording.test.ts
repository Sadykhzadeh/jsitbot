import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a TypeScript program with a syntax error, the line Node 26.13.0 printed
// for the same program without its types, and where the error is.
const CASES: Array<[string, string, string, number, number]> = [
  ["a value missing", "const x: number = ;", "SyntaxError: Unexpected token ';'", 1, 19],
  ["an operand missing", "let a: number = 1;\nlet b: string = a +;", "SyntaxError: Unexpected token ';'", 2, 20],
  ["an operator that does not belong", "function f(a: number) {\n  return a +* 2;\n}", "SyntaxError: Unexpected token '*'", 2, 13],
  ["a bracket that is not closed", "const z: number[] = [1, 2;", "SyntaxError: Unexpected token ';'", 1, 26],
  ["a comma twice", "const o: object = { a: 1,, b: 2 };", "SyntaxError: Unexpected token ','", 1, 26],
  ["a number after a number", "let n: number = 5 5;", "SyntaxError: Unexpected number", 1, 19],
  ["a second =", "let x: number = 1;\nx = = 2;", "SyntaxError: Unexpected token '='", 2, 5],
  ["a } too many", "function h(): number { return 1 }}", "SyntaxError: Unexpected token '}'", 1, 34],
  ["a ? without its value", "const u: number = 1 ? : 2;", "SyntaxError: Unexpected token ':'", 1, 23],
  ["a field without its value", "class A { x: number = ; }", "SyntaxError: Unexpected token ';'", 1, 23],
  ["a name declared twice", "const a: number = 1;\nconst a: number = 2;", "SyntaxError: Identifier 'a' has already been declared", 2, 7],
];

describe("syntax errors in TypeScript programs are worded as Node words them", () => {
  for (const [name, code, expected, line, column] of CASES) {
    test(name, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toBe(expected);
        expect([result.line, result.column]).toEqual([line, column]);
      }
    });
  }

  test("an assignment to a const is the TypeError it is in Node", async () => {
    // It is thrown while the program runs, so it has the line and no column.
    const cases: Array<[string, number]> = [
      ["const limit: number = 1;\nlimit = 2;", 2],
      ["const limit: number = 1;\nfor (const step of [1, 2]) step++;", 2],
      ["const limit: number = 1;\n{\n  limit += 1;\n}", 3],
    ];
    for (const [code, line] of cases) {
      const result = await sandbox.execute(code);

      expect(result.ok ? undefined : [result.error, result.line, result.column]).toEqual(["TypeError: Assignment to constant variable.", line, undefined]);
    }
  });

  test("leaves the wording that is Node's already", async () => {
    for (const [code, expected] of [
      ["let y: number = 3 +\n", "SyntaxError: Unexpected end of input"],
      ["const s: string = 'abc", "SyntaxError: Invalid or unexpected token"],
      ["console.log('a' 'b');", "SyntaxError: missing ) after argument list"],
    ]) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });
});
