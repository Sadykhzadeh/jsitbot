import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";

const throws = `function () { throw new Error("T"); }`;
const hasInstance = (names: string[]) => names.map((name) => `Object.defineProperty(${name}, Symbol.hasInstance, { value: ${throws}, configurable: true });`).join(" ");

const replacements: Record<string, string> = {
  "hasInstance of the error classes": hasInstance(["Error", "TypeError", "RangeError", "SyntaxError", "AggregateError"]),
  "hasInstance of the byte and collection classes": hasInstance(["Uint8Array", "ArrayBuffer", "SharedArrayBuffer", "DataView", "Date", "Map", "Set", "RegExp", "Array", "Object", "Function"]),
};

describe("replacing how the built-in classes recognise their instances", () => {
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
