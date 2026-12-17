import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("push, unshift and pop on a frozen array written on the line", () => {
  test("push names the index after the last element", async () => {
    expect(await failure("Object.freeze([1, 2]).push(3)")).toBe("TypeError: Cannot add property 2, object is not extensible");
    expect(await failure("Object.freeze([]).push(1, 2)")).toBe("TypeError: Cannot add property 0, object is not extensible");
  }, 30_000);

  test("unshift names the index its one value would end up at", async () => {
    expect(await failure("Object.freeze([1, 2]).unshift(0)")).toBe("TypeError: Cannot add property 2, object is not extensible");
    expect(await failure("Object.freeze([]).unshift(0)")).toBe("TypeError: Cannot add property 0, object is not extensible");
  }, 30_000);

  test("pop names the last index, or the length of an empty array", async () => {
    expect(await failure("Object.freeze([1, 2, 3]).pop()")).toBe("TypeError: Cannot delete property '2' of [object Array]");
    expect(await failure("Object.freeze([]).pop()")).toBe("TypeError: Cannot assign to read only property 'length' of object '[object Array]'");
  }, 30_000);

  test("keeps the engine's text where the length is not on the line", async () => {
    expect(await failure("const a = Object.freeze([1, 2]);\na.push(3)")).toBe("TypeError: object is not extensible");
    expect(await failure("Object.freeze([1, ...[2]]).push(3)")).toBe("TypeError: object is not extensible");
  }, 30_000);
});
