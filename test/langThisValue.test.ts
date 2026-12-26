import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const WRITES: Array<[string, string]> = [
  [`"use strict"; class P { get v() { return 1 } constructor() { this.v = 2 } }\nnew P()`, "Cannot set property v of #<P> which has only a getter"],
  [`class P { get v() { return 1 } constructor(v) { this.v = v } }\nclass Q extends P { constructor() { super(1) } }\nnew Q()`, "Cannot set property v of #<P> which has only a getter"],
  [`class P { constructor(n) { this.n = n; Object.freeze(this); } inc() { this.n++; } }\nconst p = new P(1);\np.inc()`, "Cannot assign to read only property 'n' of object '#<P>'"],
  [`class P { constructor(n) { this.n = n; Object.freeze(this); } inc() { this.n++; } }\nnew P(1).inc()`, "Cannot assign to read only property 'n' of object '#<P>'"],
  [`"use strict"; const o = Object.freeze({ a: 1, set() { this.a = 2; } });\no.set()`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; const o = Object.freeze({ a: 1, set() { [1].forEach(() => { this.a = 2; }); } });\no.set()`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`class P { static n = 1; static inc() { this.n = 5; } }\nObject.freeze(P);\nP.inc()`, "Cannot assign to read only property 'n' of function 'class P { static n = 1; static inc() { this.n = 5; } }'"],
];

describe("a write to this names the object that the method was called on", () => {
  for (const [code, message] of WRITES) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("keeps the engine's wording when the call does not show the object", async () => {
  expect(await failure(`class P { constructor() { this.n = 1; Object.freeze(this); } inc() { this.n = 2; } }\nconst make = () => new P();\nmake().inc()`)).toBe("TypeError: 'n' is read-only");
});
