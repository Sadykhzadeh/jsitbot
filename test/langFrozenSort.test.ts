import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function run(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Node 26.13 writes the elements back even when they are already in order, so a frozen array of two or more throws.
describe("sort of a frozen array", () => {
  test("throws for an array that is already in order, as it does for one that is not", async () => {
    expect(await run("Object.freeze([1, 2, 3]).sort()")).toStartWith("TypeError:");
    expect(await run("Object.freeze([1, 2, 3]).sort((a, b) => a - b)")).toStartWith("TypeError:");
  }, 30_000);

  test("leaves arrays that cannot change order, and arrays that are not frozen, alone", async () => {
    expect(await run("Object.freeze([1]).sort()")).toBe("ok: [ 1 ]");
    expect(await run("Object.freeze([]).sort()")).toBe("ok: []");
    expect(await run("Object.seal([2, 1]).sort()")).toBe("ok: [ 1, 2 ]");
    expect(await run("[3, 1, 2].sort()")).toBe("ok: [ 1, 2, 3 ]");
  }, 30_000);
});

// The characters of a string cannot be written back either.
describe("sort borrowed for a string", () => {
  test("throws for a string that is already in order, as it does for one that is not", async () => {
    expect(await run(`Array.prototype.sort.call("abc")`)).toStartWith("TypeError:");
    expect(await run(`Array.prototype.sort.call("ab", () => 0)`)).toStartWith("TypeError:");
    expect(await run(`Array.prototype.sort.call("a")`)).toStartWith("ok:");
  }, 30_000);
});
