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
