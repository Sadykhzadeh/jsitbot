import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The message is the one Node 26 throws.
test("Function.prototype.toString on a value that is not a function says what it needs", async () => {
  const result = await sandbox.execute(`
    for (const run of [() => String(Object.getPrototypeOf(function* () {})), () => Function.prototype.toString.call({}), () => Function.prototype.toString.call(1)]) {
      try { run() } catch (e) { console.log(e.name + ": " + e.message) }
    }
    console.log(String(Math.max), String(function f() { return 1 }));
  `);

  const refused = "TypeError: Function.prototype.toString requires that 'this' be a Function";
  expect(result.ok ? result.logs : result.error).toEqual([refused, refused, refused, "function max() { [native code] } function f() { return 1 }"]);
});
