import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The name of an error picks its class in the copy only when it is one of the built-in names. Any other name, including the
// names every object inherits, gives a plain Error.
test("structuredClone copies an error named like an inherited property as an Error", async () => {
  const result = await sandbox.execute(`
    for (const name of ["constructor", "toString", "hasOwnProperty", "valueOf", "__proto__", "isPrototypeOf"]) {
      const e = new Error("m"); e.name = name;
      try {
        const c = structuredClone(e);
        console.log(name, Object.getPrototypeOf(c) === Error.prototype, c.message);
      } catch (x) { console.log(name, x.name, x.message) }
    }
    const t = new TypeError("t"); console.log(Object.getPrototypeOf(structuredClone(t)) === TypeError.prototype);
  `);
  expect(result.logs).toEqual([
    "constructor true m",
    "toString true m",
    "hasOwnProperty true m",
    "valueOf true m",
    "__proto__ true m",
    "isPrototypeOf true m",
    "true",
  ]);
}, 30_000);
