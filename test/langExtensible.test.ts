import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the property Node 26.15 says it cannot add.
const ADDED: Array<[string, string]> = [
  [`"use strict"; const o = Object.freeze({}); o.x = 1; o.y = 2`, "x"],
  [`"use strict"; const o = Object.freeze({}); const s = 'a'; o.x = s`, "x"],
  [`"use strict"; const o = Object.freeze({});\no['b c'] = 2`, "b c"],
  [`"use strict"; const list = Object.freeze([1]);\nlist[1] = 5`, "1"],
  [`"use strict"; const key = 'id', o = Object.freeze({});\no[key] = 1`, "id"],
  [`"use strict"; const key = Symbol('q'), o = Object.freeze({});\no[key] = 1`, "Symbol(q)"],
  [`"use strict"; const o = { in: Object.freeze({}) }, p = { a: {} };\no.in.c = p.a.b`, "c"],
  [`"use strict"; const f = (o) => { o.a = 1 };\nf(Object.freeze({}))`, "a"],
];

describe("a property added to an object that takes no more is named", () => {
  for (const [code, message] of ADDED) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Cannot add property ${message}, object is not extensible`);
    });
  }
});

test("keeps the engine's wording for a key the program does not show", async () => {
  expect(await failure(`"use strict"; const f = (o, k) => { o[k] = 1 };\nf(Object.freeze({}), ['a'].at(0))`)).toBe("TypeError: object is not extensible");
});
