import { describe, expect, test } from "bun:test";

import { features, run } from "./sandboxFeatures";
import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const throws = `function () { throw new Error("T"); }`;
const getter = (name: string) => `Object.defineProperty(RegExp.prototype, "${name}", { get: ${throws}, configurable: true });`;

const replacements: Record<string, string> = {
  "exec": `RegExp.prototype.exec = ${throws};`,
  "test": `RegExp.prototype.test = ${throws};`,
  "toString and compile": `RegExp.prototype.toString = ${throws}; RegExp.prototype.compile = ${throws};`,
  "the symbol methods": `for (const k of ["match", "matchAll", "replace", "search", "split"]) RegExp.prototype[Symbol[k]] = ${throws};`,
  "the flag getters": ["global", "ignoreCase", "multiline", "dotAll", "unicode", "unicodeSets", "sticky", "hasIndices", "flags", "source"].map(getter).join(" "),
  "the RegExp constructor": `RegExp = ${throws};`,
  "the species of RegExp": `Object.defineProperty(RegExp, Symbol.species, { get: ${throws}, configurable: true });`,
  "exec as an accessor of the lastIndex": `RegExp.prototype.exec = function (text) { this.lastIndex = 1e9; return null; };`,
  "the legacy statics": `for (const k of ["$1", "$2", "lastMatch", "input", "$_"]) Object.defineProperty(RegExp, k, { get: ${throws}, set: ${throws}, configurable: true });`,
};

describe("replacing what regular expressions are read and run through", () => {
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

test("a cloned regular expression keeps its source and flags whatever the getters of RegExp.prototype say", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(`
    const original = /a+(?<n>b)/dgimsuy;
    const source = Object.getOwnPropertyDescriptor(RegExp.prototype, "source").get;
    const flags = Object.getOwnPropertyDescriptor(RegExp.prototype, "flags").get;
    const read = (r) => source.call(r) + "/" + flags.call(r);
    const before = read(structuredClone(original));
    for (const k of ["flags", "source", "global", "unicode", "sticky", "hasIndices"]) Object.defineProperty(RegExp.prototype, k, { get() { return "x"; }, configurable: true });
    return before + "|" + read(structuredClone(original));
  `);

  expect(result.ok && result.result).toBe("a+(?<n>b)/dgimsuy|a+(?<n>b)/dgimsuy");
}, 30_000);
