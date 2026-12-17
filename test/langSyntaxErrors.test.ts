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
