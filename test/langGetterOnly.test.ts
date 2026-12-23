import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says has only a getter.
const GETTERS: Array<[string, string]> = [
  [`"use strict"; class P { get v() { return 1 } } const p = new P(); p.v = 5; const v = 1`, "v of #<P>"],
  [`"use strict"; const o = { get a() { return 1 } };\no['a'] = 5`, "a of #<Object>"],
  [`"use strict"; const seen = new Set([1]);\nseen.size = 0`, "size of #<Set>"],
  [`"use strict"; const o = { in: { get a() { return 1 } } };\no.in.a = o.in`, "a of #<Object>"],
  [`"use strict"; class P { static get v() { return 1 } }\nP.v = 5`, "v of class P { static get v() { return 1 } }"],
  [`"use strict"; class P { get v() { return 1 } }\nconst run = () => {\n  const p = new P();\n  p.v++;\n};\nrun()`, "v of #<P>"],
  // The object that has the getter is named, and not the one written to.
  [`"use strict"; class P { get v() { return 1 } }\nclass Q extends P {}\nconst q = new Q();\nq.v = 5`, "v of #<P>"],
  [`"use strict"; const o = { get a() { return 1 } };\nconst p = Object.create(o);\np.a = 5`, "a of #<Object>"],
];

describe("a write to a property with only a getter names it and the object", () => {
  for (const [code, message] of GETTERS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Cannot set property ${message} which has only a getter`);
    });
  }
});

test("keeps the engine's wording for an object the program does not show", async () => {
  expect(await failure(`"use strict"; const f = (o) => { o.a = 1 };\nf([{ get a() { return 1 } }].at(0))`)).toBe("TypeError: no setter for property");
});
