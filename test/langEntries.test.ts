import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says is not an entry in it.
const ENTRIES: Array<[string, string]> = [
  [`new Map([1])`, "1"],
  [`new Map(["a"])`, "a"],
  [`new Map([[1, 2], 3])`, "3"],
  [`new Map("ab")`, "a"],
  [`new WeakMap([null])`, "null"],
  [`Object.fromEntries(["ab"])`, "ab"],
  [`const words = ["one", "two"];\nnew Map(words)`, "one"],
  [`const pairs = [["a", 1], undefined];\nconst o = Object.fromEntries(pairs)`, "undefined"],
];

describe("a value that is not a pair, where pairs are wanted", () => {
  for (const [code, value] of ENTRIES) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Iterator value ${value} is not an entry object`);
    });
  }

  test("keeps the engine's wording when an entry before it is not known", async () => {
    expect(await failure(`const f = () => [1, 2];\nnew Map([f(), 3])`)).toBe("TypeError: not an object");
  });
});
