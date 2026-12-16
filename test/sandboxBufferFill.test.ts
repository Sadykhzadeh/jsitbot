import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(`try { ${code} } catch (e) { e.name + " " + e.code }`);
  return result.ok ? result.result : `error: ${result.error}`;
}

// What Node 26.13 gives for fill when the offset is left out: the end and the encoding
// that come after it are not read.
describe("Buffer fill with an undefined offset", () => {
  const cases: Array<[string, string]> = [
    ["Buffer.alloc(4, 7).fill(1, undefined, 100).toString('hex')", "01010101"],
    ["Buffer.alloc(4, 7).fill(1, undefined, 'x').toString('hex')", "01010101"],
    ["Buffer.alloc(4, 7).fill('00', undefined, 100).toString('hex')", "30303030"],
    ["Buffer.alloc(4, 7).fill('ab', undefined, 'hex').toString('hex')", "61626162"],
    ["Buffer.alloc(4, 7).fill('aGk=', undefined, 4, 'base64').toString('hex')", "61476b3d"],
    ["Buffer.alloc(4, 7).fill('aGk=', 0, 4, 'base64').toString('hex')", "68696869"],
    ["Buffer.alloc(4, 7).fill('aGk=', 'base64', 3).toString('hex')", "68696869"],
    ["Buffer.alloc(4, 7).fill('aGk=', 1, 'base64').toString('hex')", "07686968"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});

describe("Buffer fill with an empty view", () => {
  for (const view of ["new Uint8Array(0)", "new Uint16Array(0)", "Buffer.alloc(0)"]) {
    test(view, async () => {
      expect(await value(`Buffer.alloc(4, 7).fill(${view})`)).toBe("TypeError ERR_INVALID_ARG_VALUE");
    }, 30_000);
  }
});

// Node reads the encoding of a string value before it looks at the range.
describe("Buffer fill checks the encoding of a string first", () => {
  const cases: Array<[string, string]> = [
    ["Buffer.alloc(0).fill('x', 'bogus')", "TypeError ERR_UNKNOWN_ENCODING"],
    ["Buffer.alloc(4).fill('x', 3, 2, 'bogus')", "TypeError ERR_UNKNOWN_ENCODING"],
    ["Buffer.alloc(4).fill('x', 0, 4, 5)", "TypeError ERR_INVALID_ARG_TYPE"],
    ["Buffer.alloc(4).fill('x', 3, 2, 'hex').length", "4"],
    ["Buffer.alloc(4).fill(1, 0, 4, 'bogus').toString('hex')", "01010101"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});
