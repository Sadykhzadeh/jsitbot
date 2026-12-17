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
    expect(await failure(`"use strict";\nfunction f(o) {\n  delete o.a;\n}\nf(Object.freeze({ a: 1 }));`)).toBe("TypeError: could not delete property");
  }, 30_000);
});
