import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script. Only the shapes the program gives exactly are worded;
// the others keep the engine's text.
describe("an object pattern given null or undefined", () => {
  test("a literal", async () => {
    expect(await failure("const {a} = null")).toBe("TypeError: Cannot destructure property 'a' of 'null' as it is null.");
    expect(await failure("let {a: renamed, b} = undefined")).toBe("TypeError: Cannot destructure property 'a' of 'undefined' as it is undefined.");
    expect(await failure("const {} = null")).toBe("TypeError: Cannot destructure 'null' as it is null.");
    expect(await failure("const {...rest} = undefined")).toBe("TypeError: Cannot destructure 'undefined' as it is undefined.");
  }, 30_000);

  test("a name that holds the literal and is used nowhere else", async () => {
    expect(await failure("const x = null;\nconst {a, b} = x;")).toBe("TypeError: Cannot destructure property 'a' of 'x' as it is null.");
    expect(await failure("let user;\nconst {name} = user;")).toBe("TypeError: Cannot destructure property 'name' of 'user' as it is undefined.");
  }, 30_000);

  test("the first parameter of a function called with nothing, undefined or null", async () => {
    expect(await failure("function f({x}) {}\nf()")).toBe("TypeError: Cannot destructure property 'x' of 'undefined' as it is undefined.");
    expect(await failure("const f = ({x}) => x;\nf(null)")).toBe("TypeError: Cannot destructure property 'x' of 'object null' as it is null.");
  }, 30_000);

  test("anything the program does not give exactly keeps the engine's text", async () => {
    expect(await failure("const {a = 1} = null")).toBe("TypeError: cannot convert to object");
    expect(await failure("let x = null;\nx = undefined;\nconst {a} = x;")).toBe("TypeError: cannot convert to object");
    expect(await failure("const o = {};\nconst {a} = o.b;")).toBe("TypeError: cannot convert to object");
    expect(await failure("function f({x}) {}\nf()\nf()")).toBe("TypeError: cannot convert to object");
  }, 30_000);
});
