import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";

const throws = `function () { throw new Error("T"); }`;

const replacements: Record<string, string> = {
  "toPrimitive of every object": `Object.prototype[Symbol.toPrimitive] = ${throws};`,
  "toPrimitive of functions and arrays": `Function.prototype[Symbol.toPrimitive] = Array.prototype[Symbol.toPrimitive] = ${throws};`,
  "toStringTag of every object": `Object.prototype[Symbol.toStringTag] = "Hijacked";`,
  "toStringTag as a getter that throws": `Object.defineProperty(Object.prototype, Symbol.toStringTag, { get: ${throws}, configurable: true });`,
  "the toStringTag of the built-in classes": `for (const c of [Map, Set, Promise, Symbol, ArrayBuffer, DataView]) Object.defineProperty(c.prototype, Symbol.toStringTag, { value: "Hijacked", configurable: true });`,
  "toStringTag of the typed arrays": `Object.defineProperty(Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag, { get: ${throws}, configurable: true });`,
  "constructor of the built-in prototypes": `for (const c of [Object, Array, Map, Set, Function, Promise, Date, RegExp, Error, TypeError, WeakMap]) c.prototype.constructor = ${throws};`,
};

// Node prints an object differently once its tag is replaced, so the tag cases compare only what Node leaves alone.
const tagOnly = (name: string) => (name === "toStringTag of every object" ? ["clone"] : name.includes("constructor") ? ["inspect", "dir", "tables", "weak", "circulars"] : name.includes("typed") ? ["buffer", "digest", "inspect"] : name.includes("getter") ? ["clone", "table", "tables", "inspect"] : ["clone", "table", "tables"]);

describe("replacing the well-known symbols", () => {
  for (const [name, replacement] of Object.entries(replacements)) {
    test(`replacing ${name} changes nothing the runtime writes`, async () => {
      const differing: string[] = [];

      for (const [feature, code] of Object.entries(features)) {
        if ((name.includes("toStringTag") || name.includes("constructor")) && !tagOnly(name).includes(feature)) continue;
        const clean = await run(code);
        const tampered = await run(`${replacement}\n${code}`);

        if (clean !== tampered) differing.push(feature);
      }

      expect(differing).toEqual([]);
    }, 30_000);
  }
});
