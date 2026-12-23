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
    expect(await failure("let x = null;\nx = undefined;\nconst {a} = x;")).toBe("TypeError: cannot convert to object");
  }, 30_000);
});

// Each row is a program and the message Node 26.15 has for it.
const PATTERNS: Array<[string, string]> = [
  [`const o = {};\nconst { a } = o.b;`, "Cannot destructure property 'a' of 'o.b' as it is undefined."],
  [`const user = { address: null };\nconst name = 'x';\nconst { city } = user.address;`, "Cannot destructure property 'city' of 'user.address' as it is null."],
  [`const o = { a: 1 };\nconst { a } = o;\nconst { b } = null;`, "Cannot destructure property 'b' of 'null' as it is null."],
  [`let a;\n({ a } = null);`, "Cannot destructure property 'a' of 'null' as it is null."],
  [`const { "a b": a } = null;`, "Cannot destructure property 'a b' of 'null' as it is null."],
  [`const { [1 + 1]: a } = null;`, "Cannot destructure 'null' as it is null."],
  // The program starts with a function, which is where the engine puts what fails before the first call.
  [`function f() {}\nconst { a } = null;`, "Cannot destructure property 'a' of 'null' as it is null."],
  [`function f() { const { b } = null; }\nconst o = {};\nconst { a } = o.b;`, "Cannot destructure property 'a' of 'o.b' as it is undefined."],
  // A default, or a pattern in the pattern.
  [`const { a = 1 } = null;`, "Cannot read properties of null (reading 'a')"],
  [`const { x: { y } } = null;`, "Cannot destructure property 'x' of 'null' as it is null."],
  [`const f = ({ x: { y } }) => y;\nf()`, "Cannot destructure property 'x' of 'undefined' as it is undefined."],
  [`const { x: { y } } = { x: null };`, "Cannot read properties of null (reading 'y')"],
  [`const { x: { y: { z } } } = { x: {} };`, "Cannot read properties of undefined (reading 'z')"],
  // Parameters.
  [`(({ a }) => a)()`, "Cannot destructure property 'a' of 'undefined' as it is undefined."],
  [`const f = (b, { a }) => a;\nf(1);\nf(1, null);`, "Cannot destructure property 'a' of 'undefined' as it is undefined."],
  [`const o = { m({ a }) {} };\no.m(null)`, "Cannot destructure property 'a' of 'object null' as it is null."],
  [`class C {\n  constructor({ a }) {}\n}\nnew C()`, "Cannot destructure property 'a' of 'undefined' as it is undefined."],
  [`const f = ({ a: { b } }) => b;\nf({})`, "Cannot read properties of undefined (reading 'b')"],
  [`const users = [{ name: 'Ann' }, null];\nusers.map(({ name }) => name)`, "Cannot destructure property 'name' of 'object null' as it is null."],
  // A loop.
  [`const users = [{ name: 'Ann' }, undefined];\nfor (const { name } of users) {}`, "Cannot destructure property 'name' of '.for' as it is undefined."],
];

describe("null or undefined taken apart anywhere in a program", () => {
  for (const [code, message] of PATTERNS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("a value the program does not show keeps the engine's text", async () => {
  expect(await failure(`const { a } = JSON.parse('null');`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const f = (v) => {\n  const { a } = v;\n};\nf([null].at(0))`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const f = (v, w) => {\n  const { a } = v;\n  const { b } = null;\n};\nf([null].at(0))`)).toBe("TypeError: cannot convert to object");
});
