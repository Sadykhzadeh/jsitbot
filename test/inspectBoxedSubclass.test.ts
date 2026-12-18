import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.logs.join("\n") : `error: ${result.error}`;
}

// The lines are Node 26.13.0's.
describe("a boxed primitive of a subclass", () => {
  test("names the class after the kind", async () => {
    expect(
      await logged(
        'class FN extends Number {} class FS extends String {} class FB extends Boolean {} console.log(new FN(2), new FS("ab"), new FB(true), Object.assign(new FN(1), { a: 1 }), [new Number(3)])',
      ),
    ).toBe("[Number (FN): 2] [String (FS): 'ab'] [Boolean (FB): true] [Number (FN): 1] { a: 1 } [ [Number: 3] ]");
  });

  test("says when the prototype is gone", async () => {
    expect(await logged('console.log(Object.setPrototypeOf(new Number(3), null), Object.setPrototypeOf(new String("s"), null))')).toBe(
      "[Number (null prototype): 3] [String (null prototype): 's']",
    );
  });
});

describe("an object whose prototype chain names no constructor", () => {
  test("shows what the chain holds", async () => {
    expect(
      await logged(
        "const p = Object.create(null); p.x = 1; const o = Object.create(p); o.a = 2; console.log(Object.create(Object.create(null)), o, [o], Object.create(Object.create(Object.create(null))))",
      ),
    ).toBe(
      "Object <[Object: null prototype] {}> {} Object <[Object: null prototype]> { a: 2 } [ Object <[Object: null prototype]> { a: 2 } ] Object <Object <[Object: null prototype] {}>> {}",
    );
  });
});

describe("an error that carries a Symbol.toStringTag", () => {
  test("is still printed as an error, with its message", async () => {
    expect(await logged('const e = new Error("x"); e[Symbol.toStringTag] = "Tag"; console.log(e)')).toBe("Error: x { Symbol(Symbol.toStringTag): 'Tag' }");
  });
});
