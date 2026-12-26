import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const VIEWS: Array<[string, string]> = [
  [`new Uint8Array(-1)`, "Invalid typed array length: -1"],
  [`const size = 2 - 5, count = -3;\nnew Uint16Array(count)`, "Invalid typed array length: -3"],
  [`new Uint32Array(new ArrayBuffer(5))`, "byte length of Uint32Array should be a multiple of 4"],
  [`new Uint32Array(new ArrayBuffer(8), 3)`, "start offset of Uint32Array should be a multiple of 4"],
  [`new Uint32Array(new ArrayBuffer(8), 16)`, "Start offset 16 is outside the bounds of the buffer"],
  [`new Uint32Array(new ArrayBuffer(8), 4, 5)`, "Invalid typed array length: 5"],
  [`new DataView(new ArrayBuffer(1), 5)`, "Start offset 5 is outside the bounds of the buffer"],
];

describe("a typed array of a length or at an offset it cannot have", () => {
  for (const [code, message] of VIEWS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`RangeError: ${message}`);
    });
  }
});

test("keeps the engine's wording for a length the program does not show", async () => {
  expect(await failure(`const make = (length) => new Uint8Array(length);\nmake([-1].at(0))`)).toBe("RangeError: invalid array index");
});
