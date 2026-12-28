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

// Node 26.13.0 prints a copy with the header its stack was given, so it still shows the name the
// original had, although the copy of anything but the built-in kinds is a plain Error.
test("a copy of an error prints under the name the original had, as in Node", async () => {
  const result = await sandbox.execute(`
    const all = structuredClone(new AggregateError([1], "agg"));
    console.log(all);
    console.log([all.name, all.constructor.name, "errors" in all].join());
    class ValidationError extends Error { constructor(m) { super(m); this.name = "ValidationError" } }
    console.log({ list: [structuredClone(new ValidationError("bad"))] });
    console.log(structuredClone(Object.assign(new TypeError("t"), { name: "HttpError" })));
    console.log(structuredClone(Object.assign(new Error("x"), { name: "" })));
    console.log(structuredClone(structuredClone(new ValidationError("twice"))));
    throw structuredClone(new ValidationError("thrown"));
  `);
  expect(result.logs).toEqual([
    "AggregateError: agg",
    "Error,Error,false",
    "{ list: [ [ValidationError: bad] ] }",
    "HttpError: t",
    "x",
    "ValidationError: twice",
  ]);
  expect(!result.ok && result.error).toBe("ValidationError: thrown");
}, 30_000);
