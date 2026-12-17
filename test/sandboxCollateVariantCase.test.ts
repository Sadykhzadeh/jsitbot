import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

// The orders are the ones Node gives, which sorts a small letter and its fullwidth and circled forms
// before the capital, and the superscript and the like after them all.
describe("localeCompare of capitals against fullwidth and circled small letters, checked against Node", () => {
  const cases: [string, string, string][] = [
    ['["a","A","ａ","Ａ","ⓐ","Ⓐ","ᵃ"]', "undefined", "a ａ ⓐ A Ａ Ⓐ ᵃ"],
    ['["x","X","ｘ","Ｘ"]', "undefined", "x ｘ X Ｘ"],
    ['["ab","Ab","ａb","Ａb","aB","ａB"]', "undefined", "ab aB ａb ａB Ab Ａb"],
    ['["fi","Fi","ﬁ","FI","ﬁx","Fix"]', "undefined", "fi ﬁ Fi FI ﬁx Fix"],
    ['["a","A","ａ","Ａ","ⓐ","Ⓐ"]', '{ caseFirst: "upper" }', "A Ａ Ⓐ a ａ ⓐ"],
    ['["a","A","ａ","Ａ","ⓐ","Ⓐ"]', '{ locale: "tr" }', "a ａ ⓐ A Ａ Ⓐ"],
  ];

  for (const [list, options, expected] of cases) {
    test(`${list} ${options}`, async () => {
      const code = `const o = ${options}; const locale = o && o.locale; const rest = o && o.locale ? undefined : o; return ${list}.sort((x, y) => x.localeCompare(y, locale, rest)).join(" ")`;
      expect(await value(code)).toBe(expected);
    });
  }
});
