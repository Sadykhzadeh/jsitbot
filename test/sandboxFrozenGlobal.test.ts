import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// A program that locks the global object is still given URL, Buffer, Intl and the other web globals, as in Node.
for (const lock of ["freeze", "seal", "preventExtensions"]) {
  test(`the web globals load after Object.${lock}(globalThis)`, async () => {
    const result = await sandbox.execute(`
      Object.${lock}(globalThis);
      return [
        new URL("http://a.b/c").pathname,
        Buffer.from("hi").toString("hex"),
        structuredClone({ a: 1 }).a,
        new TextEncoder().encode("é").length,
        new Intl.NumberFormat("de").format(1234.5),
        typeof AbortController,
        new Blob(["ab"]).size,
        typeof crypto.randomUUID(),
      ].join();
    `);

    expect(result.ok ? result.result : result.error).toBe("/c,6869,1,2,1.234,5,function,2,string");
  }, 30_000);
}

// The methods that load on first use stay callable on built-ins that were frozen.
test("JSON.rawJSON and the Uint8Array hex and base64 methods work on frozen built-ins", async () => {
  const result = await sandbox.execute(`
    Object.freeze(JSON); Object.freeze(Uint8Array); Object.freeze(Uint8Array.prototype);
    return [
      JSON.stringify({ a: JSON.rawJSON("1e1000") }),
      JSON.isRawJSON(JSON.rawJSON("1")),
      new Uint8Array([1, 255]).toHex(),
      Uint8Array.fromBase64("aGk=").join(),
      Buffer.from("hi").toString("hex"),
    ].join("|");
  `);

  expect(result.ok ? result.result : result.error).toBe('{"a":1e1000}|true|01ff|104,105|6869');
}, 30_000);
