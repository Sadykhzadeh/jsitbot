import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// structuredClone refuses generators, iterators and Intl objects in the words Node 26.13.0 uses.
test("structuredClone refuses generators, iterators and Intl objects", async () => {
  const result = await sandbox.execute(`
    function* g() { yield 1 }
    const things = [new Intl.DateTimeFormat(), new Intl.NumberFormat(), new Intl.Locale("en"), g(), (async function* () {})(), [1].values(), "a".matchAll(/a/g),
      new Map().keys(), new Set().values(), [1].values().map((x) => x), Object(Symbol("q")), new WeakMap(), Promise.resolve(1)];
    for (const thing of things) {
      try { structuredClone(thing); console.log("cloned") } catch (e) { console.log(e.name, e.code, e.message) }
    }
  `);
  const refused = (what: string) => `DataCloneError 25 ${what} could not be cloned.`;
  expect(result.logs).toEqual([
    refused("#<DateTimeFormat>"),
    refused("#<NumberFormat>"),
    refused("[object Intl.Locale]"),
    refused("[object Generator]"),
    refused("[object AsyncGenerator]"),
    refused("[object Array Iterator]"),
    refused("[object RegExp String Iterator]"),
    refused("[object Map Iterator]"),
    refused("[object Set Iterator]"),
    refused("[object Iterator Helper]"),
    refused("[object Symbol]"),
    refused("#<WeakMap>"),
    refused("#<Promise>"),
  ]);
}, 30_000);

test("structuredClone still copies the iterator prototypes, Intl and an object that only claims such a tag", async () => {
  const result = await sandbox.execute(`
    const fake = { a: 1, [Symbol.toStringTag]: "Array Iterator" };
    class Own { get [Symbol.toStringTag]() { return "Fake Iterator" } constructor() { this.x = 2 } }
    const defined = {}; Object.defineProperty(defined, Symbol.toStringTag, { value: "Intl.Fake" }); defined.y = 3;
    for (const v of [Object.getPrototypeOf([][Symbol.iterator]()), Intl, Math, fake, new Own(), defined]) console.log(JSON.stringify(structuredClone(v)));
  `);
  expect(result.logs).toEqual(["{}", "{}", "{}", '{"a":1}', '{"x":2}', '{"y":3}']);
}, 30_000);
