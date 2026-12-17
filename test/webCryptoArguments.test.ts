import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The errors Node 26.13.0 gives for crypto.getRandomValues and crypto.subtle.digest called wrongly.
test("getRandomValues and digest refuse missing and wrong arguments with Node's error", async () => {
  const result = await sandbox.execute(`
    const say = (e) => console.log(e.name, e.code, e.message);
    try { crypto.getRandomValues() } catch (e) { say(e) }
    await crypto.subtle.digest("SHA-256", "text").catch(say);
    await crypto.subtle.digest("SHA-256", [1]).catch(say);
    await crypto.subtle.digest("SHA-256", null).catch(say);
    await crypto.subtle.digest("SHA-256").catch(say);
    await crypto.subtle.digest().catch(say);
    await crypto.subtle.digest("md5", "text").catch(say);
    await crypto.subtle.digest("md5", new Uint8Array(1)).catch(say);
    console.log((await crypto.subtle.digest("SHA-1", new DataView(new ArrayBuffer(3)))).byteLength);
  `);
  expect(result.logs).toEqual([
    "TypeError ERR_MISSING_ARGS Failed to execute 'getRandomValues' on 'Crypto': 1 argument required, but only 0 present.",
    "TypeError ERR_INVALID_ARG_TYPE Failed to execute 'digest' on 'SubtleCrypto': 2nd argument is not instance of ArrayBuffer, Buffer, TypedArray, or DataView.",
    "TypeError ERR_INVALID_ARG_TYPE Failed to execute 'digest' on 'SubtleCrypto': 2nd argument is not instance of ArrayBuffer, Buffer, TypedArray, or DataView.",
    "TypeError ERR_INVALID_ARG_TYPE Failed to execute 'digest' on 'SubtleCrypto': 2nd argument is not instance of ArrayBuffer, Buffer, TypedArray, or DataView.",
    "TypeError ERR_MISSING_ARGS Failed to execute 'digest' on 'SubtleCrypto': 2 arguments required, but only 1 present.",
    "TypeError ERR_MISSING_ARGS Failed to execute 'digest' on 'SubtleCrypto': 2 arguments required, but only 0 present.",
    "TypeError ERR_INVALID_ARG_TYPE Failed to execute 'digest' on 'SubtleCrypto': 2nd argument is not instance of ArrayBuffer, Buffer, TypedArray, or DataView.",
    "NotSupportedError 9 Unrecognized algorithm name",
    "20",
  ]);
}, 30_000);
