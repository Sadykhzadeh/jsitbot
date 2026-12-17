import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("a Date method given something that is not a date", () => {
  test("a getter says this is not a Date object", async () => {
    expect(await failure("Date.prototype.getTime.call({})")).toBe("TypeError: this is not a Date object.");
    expect(await failure("new Proxy(new Date(0), {}).getFullYear()")).toBe("TypeError: this is not a Date object.");
    expect(await failure("Object.create(Date.prototype).valueOf()")).toBe("TypeError: this is not a Date object.");
  }, 30_000);

  test("toJSON on something without toISOString says it is not a function", async () => {
    expect(await failure("Date.prototype.toJSON.call({})")).toBe("TypeError: toISOString is not a function");
    expect(await failure("Date.prototype.toJSON.call(5)")).toBe("TypeError: toISOString is not a function");
  }, 30_000);

  test("keeps the engine's text for the methods Node words with the receiver", async () => {
    expect(await failure("Date.prototype.setTime.call({}, 1)")).toBe("TypeError: not a Date object");
  }, 30_000);
});
