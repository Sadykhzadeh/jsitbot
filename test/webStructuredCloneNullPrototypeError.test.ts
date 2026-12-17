import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// An error whose prototype was removed is still cloned as an Error, as in Node 26.13.0.
test("structuredClone copies an error with a null prototype as an Error", async () => {
  const result = await sandbox.execute(`
    const e = new Error("m"); Object.setPrototypeOf(e, null);
    const c = structuredClone(e);
    console.log(c instanceof Error, Object.prototype.toString.call(c), Object.getOwnPropertyNames(c).join(), c.message);
  `);
  expect(result.logs).toEqual(["true [object Error] stack,message m"]);
}, 30_000);
