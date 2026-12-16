import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";

const replacements: Record<string, string> = {
  "the iterator of arrays": `Array.prototype[Symbol.iterator] = function* () { yield "hijacked"; };`,
  "the iterator of arrays that throws": `Array.prototype[Symbol.iterator] = function () { throw new Error("T"); };`,
  "next of the array iterator": `Object.getPrototypeOf([][Symbol.iterator]()).next = function () { return { done: true, value: undefined }; };`,
  "values, entries and keys of arrays": `for (const k of ["values", "entries", "keys"]) Array.prototype[k] = function () { throw new Error("T"); };`,
  "the iterator of maps": `Map.prototype[Symbol.iterator] = Map.prototype.entries = Map.prototype.keys = Map.prototype.values = function () { throw new Error("T"); };`,
  "next of the map iterator": `Object.getPrototypeOf(new Map().entries()).next = function () { return { done: true }; };`,
  "the iterator of sets": `Set.prototype[Symbol.iterator] = Set.prototype.values = Set.prototype.keys = function () { throw new Error("T"); };`,
  "next of the set iterator": `Object.getPrototypeOf(new Set().values()).next = function () { return { done: true }; };`,
  "the iterator of strings": `String.prototype[Symbol.iterator] = function () { throw new Error("T"); };`,
  "next of the string iterator": `Object.getPrototypeOf(""[Symbol.iterator]()).next = function () { return { done: true }; };`,
  "the iterator of typed arrays": `Object.getPrototypeOf(Uint8Array.prototype)[Symbol.iterator] = function () { throw new Error("T"); };`,
  "next of generators": `Object.getPrototypeOf(function* () {}).prototype.next = function () { throw new Error("T"); };`,
};

describe("replacing the iterators of the built-in collections", () => {
  // The comparisons below only mean something while the features run at all.
  test("every feature runs without an error when nothing is replaced", async () => {
    for (const [feature, code] of Object.entries(features)) {
      expect([feature, (await run(code)).startsWith("caught ") || (await run(code)).startsWith("error: ")]).toEqual([feature, false]);
    }
  }, 30_000);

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
