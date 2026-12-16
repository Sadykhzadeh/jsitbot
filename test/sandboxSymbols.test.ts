import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";

const throws = `function () { throw new Error("T"); }`;
const hasInstance = (names: string[]) => names.map((name) => `Object.defineProperty(${name}, Symbol.hasInstance, { value: ${throws}, configurable: true });`).join(" ");

const replacements: Record<string, string> = {
  "toPrimitive of every object": `Object.prototype[Symbol.toPrimitive] = ${throws};`,
  "toPrimitive of functions, arrays and dates": `Function.prototype[Symbol.toPrimitive] = Array.prototype[Symbol.toPrimitive] = ${throws}; Object.defineProperty(Date.prototype, Symbol.toPrimitive, { value: ${throws}, configurable: true });`,
  "toStringTag of every object": `Object.prototype[Symbol.toStringTag] = "Hijacked";`,
  "toStringTag as a getter that throws": `Object.defineProperty(Object.prototype, Symbol.toStringTag, { get: ${throws}, configurable: true });`,
  "the toStringTag of the built-in classes": `for (const c of [Map, Set, Promise, Symbol, ArrayBuffer, DataView]) Object.defineProperty(c.prototype, Symbol.toStringTag, { value: "Hijacked", configurable: true });`,
  "the toStringTag of typed arrays": `Object.defineProperty(Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag, { get: ${throws}, configurable: true });`,
  "hasInstance of the error classes": hasInstance(["Error", "TypeError", "RangeError", "SyntaxError"]),
  "hasInstance of the byte and collection classes": hasInstance(["Uint8Array", "ArrayBuffer", "Date", "Map", "Set", "RegExp", "Array", "Object", "Function"]),
  "Symbol.for and Symbol.keyFor": `Symbol.for = Symbol.keyFor = ${throws};`,
  "toJSON and toString of Object.prototype": `Object.prototype.toJSON = ${throws}; Object.prototype.toLocaleString = ${throws};`,
  "constructor of Object.prototype": `Object.prototype.constructor = ${throws};`,
  "__proto__ of Object.prototype": `Object.defineProperty(Object.prototype, "__proto__", { get: ${throws}, set: ${throws}, configurable: true });`,
};

describe("replacing the well-known symbols and the class checks", () => {
  for (const [name, replacement] of Object.entries(replacements)) {
    test(`replacing ${name} changes nothing the runtime writes`, async () => {
      const differing: string[] = [];

      for (const [feature, code] of Object.entries(features)) {
        const clean = await run(code);
        const tampered = await run(`${replacement}\n${code}`);

        if (clean !== tampered) differing.push(feature);
      }

      expect(differing).toEqual([]);
    }, 30_000);
  }
});
