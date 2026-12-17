import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("defineProperty of a property that cannot be redefined", () => {
  test("names the key the line gives", async () => {
    expect(await failure(`const o = {};\nObject.defineProperty(o, "a", { value: 1 });\nObject.defineProperty(o, "a", { value: 2 });`)).toBe("TypeError: Cannot redefine property: a");
    expect(await failure(`const o = Object.freeze({ b: 1 });\nObject.defineProperty(o, 'b', { get() {} });`)).toBe("TypeError: Cannot redefine property: b");
    expect(await failure(`Object.defineProperty(Math, "PI", { value: 3 });`)).toBe("TypeError: Cannot redefine property: PI");
  }, 30_000);

  test("keeps the engine's text where the line does not name the key once", async () => {
    expect(await failure(`const o = {};\nconst k = "a";\nObject.defineProperty(o, k, { value: 1 });\nObject.defineProperty(o, k, { value: 2 });`)).toBe("TypeError: property is not configurable");
    expect(await failure(`const o = {};\nObject.defineProperty(o, "a", { value: 1 });\nObject.defineProperty(o, ["a"][0], { value: 2 });`)).toBe("TypeError: property is not configurable");
  }, 30_000);
});
