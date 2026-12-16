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

describe("TextDecoder.decode with options that are not an object", () => {
  const cases: Array<[string, string]> = [
    ["new TextDecoder().decode(new Uint8Array([97]), 5)", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextDecoder().decode(new Uint8Array([97]), 'x')", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextDecoder().decode(new Uint8Array([97]), true)", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextDecoder().decode(5, 5)", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextDecoder().decode(new Uint8Array([97]), null)", "a"],
    ["new TextDecoder().decode(new Uint8Array([97]), undefined)", "a"],
    ["new TextDecoder().decode(new Uint8Array([97]), [])", "a"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});

describe("TextDecoder constructor looks at the options before the label", () => {
  const cases: Array<[string, string]> = [
    ["new TextDecoder('bogus', 5)", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextDecoder('', 5)", "TypeError ERR_INVALID_ARG_TYPE"],
    ["new TextDecoder('bogus', {})", "RangeError ERR_ENCODING_NOT_SUPPORTED"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});

describe("TextEncoder.encode with a symbol", () => {
  test("throws the TypeError of a symbol turned into a string", async () => {
    expect(await value("new TextEncoder().encode(Symbol('x'))")).toBe("TypeError ");
    expect(await value("new TextEncoder().encode(null).length")).toBe("4");
  }, 30_000);
});
