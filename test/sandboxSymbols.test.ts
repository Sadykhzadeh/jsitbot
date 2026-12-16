import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";

const throws = `function () { throw new Error("T"); }`;

const replacements: Record<string, string> = {
  "toPrimitive of every object": `Object.prototype[Symbol.toPrimitive] = ${throws};`,
  "toPrimitive of functions and arrays": `Function.prototype[Symbol.toPrimitive] = Array.prototype[Symbol.toPrimitive] = ${throws};`,
};

describe("replacing the well-known symbols", () => {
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
