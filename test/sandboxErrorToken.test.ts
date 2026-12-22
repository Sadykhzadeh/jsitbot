import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that does not parse, and the first line Node 26.13.0 printed for it:
// it names the token that the parser met where it did not expect one.
const CASES: Array<[string, string]> = [
  ["console.log(\"a\"))", "SyntaxError: Unexpected token ')'"],
  ["console.log(\"x\");;; }", "SyntaxError: Unexpected token '}'"],
  ["}", "SyntaxError: Unexpected token '}'"],
  ["if x > 1 {}", "SyntaxError: Unexpected identifier 'x'"],
  ["if (x {}", "SyntaxError: Unexpected token '{'"],
  ["for (let i = 0; i < 3 i++) {}", "SyntaxError: Unexpected identifier 'i'"],
  ["for (let i = 0; i < 3; i++ {}", "SyntaxError: Unexpected token '{'"],
  ["let class = 1", "SyntaxError: Unexpected token 'class'"],
  ["var if = 1", "SyntaxError: Unexpected token 'if'"],
  ["{ a: 1, b: }", "SyntaxError: Unexpected token ':'"],
  ["[1, 2,, 3]]", "SyntaxError: Unexpected token ']'"],
  ["({a: 1,, b: 2})", "SyntaxError: Unexpected token ','"],
  ["a b", "SyntaxError: Unexpected identifier 'b'"],
  ["let a = 1 let b = 2", "SyntaxError: Unexpected identifier 'let'"],
  ["1.2.3", "SyntaxError: Unexpected number"],
  ["a ?? b || c", "SyntaxError: Unexpected token '||'"],
  ["do x while (0)", "SyntaxError: Unexpected token 'while'"],
  ["try {} catch (a, b) {}", "SyntaxError: Unexpected token ','"],
  ["switch (1) { case 1 }", "SyntaxError: Unexpected token '}'"],
  ["var a = {a: 1 b: 2}", "SyntaxError: Unexpected identifier 'b'"],
  ["var a = [1 2]", "SyntaxError: Unexpected number"],
  ["import(\"a\" \"b\")", "SyntaxError: Unexpected string"],
  ["let obj = {\n  a: 1,\n  b: 2\n  c: 3\n}", "SyntaxError: Unexpected identifier 'c'"],
  ["const a = 1\nconst b = 2 3", "SyntaxError: Unexpected number"],
  ["foo(1 2)", "SyntaxError: missing ) after argument list"],
  ["console.log(\"a\" \"b\")", "SyntaxError: missing ) after argument list"],
  ["const x = Math.max(1 2)", "SyntaxError: missing ) after argument list"],
  ["import fs from \"fs\"", "SyntaxError: Cannot use import statement outside a module"],
  ["import { a } from \"./a.js\"", "SyntaxError: Cannot use import statement outside a module"],
];

describe("a syntax error that names the token", () => {
  for (const [code, expected] of CASES) {
    test(`is worded as Node words it: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error.split("\n")[0]).toBe(expected);
    });
  }

  test("keeps the line and the column of the error", async () => {
    const result = await sandbox.execute("const a = 1;\nconsole.log(a b)");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.line).toBe(2);
      expect(result.column).toBe(15);
    }
  });

  test("keeps the engine's words where the place is not known to be right", async () => {
    // The engine stops at the top-level await before the error that is further on.
    const result = await sandbox.execute("const a = await 1;\nconsole.log(a b)");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).not.toContain("Unexpected number");
    }
  });
});
