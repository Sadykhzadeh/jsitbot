import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(`try { ${code} } catch (e) { e.name + " " + (e.code ?? "") }`);
  return result.ok ? result.result : `error: ${result.error}`;
}

// What Node 26.13 gives for arguments that are not of the kind the method takes.
describe("TextEncoder.encodeInto with a source that is not a string", () => {
  const cases: Array<[string, string]> = [
    ["new TextEncoder().encodeInto(5, new Uint8Array(2))", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextEncoder().encodeInto(null, new Uint8Array(2))", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextEncoder().encodeInto(undefined, new Uint8Array(2))", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextEncoder().encodeInto({ toString() { return 'a'; } }, new Uint8Array(2))", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextEncoder().encodeInto(5, [])", "TypeError ERR_INVALID_ARG_TYPE"],
    ["JSON.stringify(new TextEncoder().encodeInto('ab', new Uint8Array(2)))", '{"read":2,"written":2}'],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});
