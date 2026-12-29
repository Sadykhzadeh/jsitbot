import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Fullwidth, circled and superscript letters and digits, and fractions, sort as the plain characters
// they stand for, and differ from them only at the variant level; node 24 does the same.
describe("English collation of compatibility characters, checked against node 24", () => {
  test("sorts fullwidth letters, circled and superscript digits and fractions as node does", async () => {
    const result = await sandbox.execute(`const list = ["0","1","9","2","3","a","b","z","á","ª","º","ⓐ","ⓑ","ａ","Ａ","ｂ","Ｂ","ｚ","Ｚ","①","②","¹","²","³","½","¼","¾","⁄"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, "en")));`);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["⁄","0","1","①","¹","½","¼","2","②","²","3","³","¾","9","a","ａ","ⓐ","Ａ","ª","á","b","ｂ","ⓑ","Ｂ","º","z","ｚ","Ｚ"]);
  });

  test("compares them with the plain characters at base, accent and variant levels as node does", async () => {
    const result = await sandbox.execute(
      `const pairs = [["ａ","a"],["Ｂ","b"],["①","1"],["²","2"],["½","12"],["¼","1"],["ⓐ","a"],["ª","a"],["¾","3"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...["base", "accent", "variant"].map((sensitivity) => new Intl.Collator("en", { sensitivity }).compare(a, b))]));`,
    );
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ａ","a",0,0,1],["Ｂ","b",0,0,1],["①","1",0,0,1],["²","2",0,0,1],["½","12",-1,-1,-1],["¼","1",1,1,1],["ⓐ","a",0,0,1],["ª","a",0,0,1],["¾","3",1,1,1]]);
  });
});

// Node 26.13 gives these: the Arabic ligatures U+FDF0 to U+FDF2 are letters.
test("sorts the Arabic ligatures U+FDF0 to U+FDF2 as letters instead of dropping them", async () => {
  const result = await sandbox.execute(`return JSON.stringify([["\\ufdf2", ""], ["\\ufdf2", "a"], ["\\ufdf0a", "a"], ["\\ufdf1\\u0627", "\\u0627"], ["a\\ufdf2b", "ab"]].map(([a, b]) => a.localeCompare(b)));`);

  expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1, 1, 1, 1, 1]);
});
