import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("delete of a property that cannot be deleted, in strict code", () => {
  test("names the key and the object", async () => {
    expect(await failure(`"use strict";\nconst o = Object.freeze({ a: 1 });\ndelete o.a;`)).toBe("TypeError: Cannot delete property 'a' of #<Object>");
  }, 30_000);

  test("keeps the engine's text where the object is not named by the program", async () => {
    expect(await failure(`"use strict";\nfunction f(o) {\n  delete o.a;\n}\nf([Object.freeze({ a: 1 })].at(0));`)).toBe("TypeError: could not delete property");
  }, 30_000);
});

// Each row is a program and what Node 26.15 says it cannot delete.
const DELETED: Array<[string, string]> = [
  [`"use strict"; const o = Object.freeze({ a: 1 }); delete o['a']; const s = 'a'`, "'a' of #<Object>"],
  [`"use strict"; const list = Object.freeze([1]);\ndelete list[0]`, "'0' of [object Array]"],
  [`"use strict"; const o = { in: Object.freeze({ b: 1 }) };\ndelete o.in.b`, "'b' of #<Object>"],
  [`"use strict"; const o = Object.freeze({ a: 1 }), p = { a: 1 };\ndelete p.a;\nif (delete p.a) delete o.a`, "'a' of #<Object>"],
  [`"use strict"; class K {}\ndelete K.prototype`, "'prototype' of class K {}"],
];

describe("a delete that fails names the key and the object it is written with", () => {
  for (const [code, message] of DELETED) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Cannot delete property ${message}`);
    });
  }
});
