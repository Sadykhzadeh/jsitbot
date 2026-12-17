import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

const UNDEFINED = "TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))";
const NULL = "TypeError: object null is not iterable (cannot read property Symbol(Symbol.iterator))";

// The wording is the one Node 26.13 gives for the same script. V8 names what is iterated only when
// the line is a name in a declaration, a spread or a for-of loop; any other place says the value.
describe("undefined or null where something iterable is wanted", () => {
  test("a built-in that takes an iterable says the value", async () => {
    expect(await failure("Array.from(undefined)")).toBe(UNDEFINED);
    expect(await failure("Array.from(null)")).toBe(NULL);
    expect(await failure("Object.fromEntries(null)")).toBe("TypeError: undefined is not iterable");
  }, 30_000);

  test("an array pattern over a property, in an assignment or in a parameter says the value", async () => {
    expect(await failure("const o = {};\nconst [x] = o.missing;")).toBe(UNDEFINED);
    expect(await failure("const o = { a: null };\nconst [x] = o.a;")).toBe(NULL);
    expect(await failure("let u;\nlet x;\n[x] = u;")).toBe(UNDEFINED);
    expect(await failure("function f([a]) {}\nf();")).toBe(UNDEFINED);
    expect(await failure("function f([a]) {}\nf(null);")).toBe(NULL);
  }, 30_000);

  test("a name in a declaration, a spread or a loop is still named", async () => {
    expect(await failure("let u; const [q] = u;")).toBe("TypeError: u is not iterable");
    expect(await failure("let u; [...u];")).toBe("TypeError: u is not iterable");
    expect(await failure("const o = {}; for (const a of o.m) {}")).toBe("TypeError: o.m is not iterable");
  }, 30_000);
});
