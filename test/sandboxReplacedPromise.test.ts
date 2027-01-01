import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

// A program may give the name Promise to anything; async functions and await still work, as in Node.
describe("a program that replaces the Promise global", () => {
  const cases: Array<[string, string]> = [
    [`await (async () => 1)(); return "done"`, "done"],
    [`const double = async (n) => n * 2; return await double(2)`, "4"],
    [`return await new Blob(["ab"]).text()`, "ab"],
    [`return (await crypto.subtle.digest("SHA-256", new Uint8Array(1))).byteLength`, "32"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(`globalThis.Promise = 5;\n${code}`)).toBe(expected);
    }, 30_000);
  }
});
