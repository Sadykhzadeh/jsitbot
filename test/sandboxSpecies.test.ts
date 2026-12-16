import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";

const throws = `function () { throw new Error("T"); }`;

const replacements: Record<string, string> = {
  "the species of Array": `Object.defineProperty(Array, Symbol.species, { get: ${throws}, configurable: true });`,
  "isConcatSpreadable of arrays": `Array.prototype[Symbol.isConcatSpreadable] = false;`,
  "isConcatSpreadable of objects": `Object.prototype[Symbol.isConcatSpreadable] = true;`,
  "the species of typed arrays": `Object.defineProperty(Object.getPrototypeOf(Uint8Array), Symbol.species, { get: ${throws}, configurable: true });`,
  "the species of ArrayBuffer": `Object.defineProperty(ArrayBuffer, Symbol.species, { get: ${throws}, configurable: true });`,
  "the species of Promise": `Object.defineProperty(Promise, Symbol.species, { get: ${throws}, configurable: true });`,
  "then of promises": `Promise.prototype.then = ${throws};`,
  "catch and finally of promises": `Promise.prototype.catch = ${throws}; Promise.prototype.finally = ${throws};`,
  "Promise.resolve, all and race": `Promise.resolve = Promise.all = Promise.race = Promise.allSettled = Promise.any = ${throws};`,
};

describe("replacing the species, the concat flag and the promise methods", () => {
  for (const [name, replacement] of Object.entries(replacements)) {
    test(`replacing ${name} changes nothing the runtime writes`, async () => {
      const differing: string[] = [];

      for (const [feature, code] of Object.entries(features)) {
        // Array methods that read the species are the program's own calls, whatever the runtime does.
        if (feature === "arraysMore") continue;

        const clean = await run(code);
        const tampered = await run(`${replacement}\n${code}`);

        if (clean !== tampered) differing.push(feature);
      }

      expect(differing).toEqual([]);
    }, 30_000);
  }
});
