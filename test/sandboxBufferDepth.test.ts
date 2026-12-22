import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// A Buffer prints its bytes however deep it sits, because Node asks its inspect
// method before it looks at the depth. The expected lines are what Node 26.13.0
// printed with a depth of 3, which is what the sandbox shows.
describe("a Buffer below the depth limit", () => {
  test("is shown by its bytes in an object", async () => {
    expect(await logged(`console.log({ a: { b: { c: { d: Buffer.from("ab") } } } })`)).toBe("{\n  a: { b: { c: { d: <Buffer 61 62> } } }\n}");
  });

  test("is shown by its bytes in an array, next to values that are cut", async () => {
    expect(await logged(`console.log([[[[Buffer.from("ab"), [1], {}]]]])`)).toBe("[\n  [ [ [ <Buffer 61 62>, [Array], {} ] ] ]\n]");
  });

  test("is shown by its bytes in a map", async () => {
    expect(await logged(`console.log(new Map([[1, new Map([[2, new Map([[3, new Map([[4, Buffer.alloc(2)]])]])]])]]))`)).toBe(
      "Map(1) {\n  1 => Map(1) { 2 => Map(1) { 3 => Map(1) { 4 => <Buffer 00 00> } } }\n}",
    );
  });

  test("is cut to fifty bytes as it is above the limit", async () => {
    const out = await logged(`console.log([[[[Buffer.from("x".repeat(60))]]]])`);
    expect(out).toBe(`[\n  [\n    [\n      [\n        <Buffer ${"78 ".repeat(50).trim()} ... 10 more bytes>\n      ]\n    ]\n  ]\n]`);
  });

  test("keeps the cut for a typed array that is not a Buffer", async () => {
    expect(await logged(`console.log({ a: { b: { c: { d: new Uint8Array(2) } } } })`)).toBe("{\n  a: { b: { c: { d: [Uint8Array] } } }\n}");
  });
});
