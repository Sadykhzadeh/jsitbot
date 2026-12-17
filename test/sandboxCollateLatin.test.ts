import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// The order node 24 gives for these characters under the English collator. Each
// group is one kind of difference the sandbox used to get wrong: accents inside a
// letter, letters that do not decompose, ligatures, and punctuation that ends a word.
describe("English collation of Latin letters, checked against node 24", () => {
  test("sorts the accents, dotless i, eng, kra, eth, thorn, long s and ligatures as node does", async () => {
    const result = await sandbox.execute(`const list = ["a","á","à","ă","â","ǎ","å","ä","ã","ȧ","ą","ā","æ","ǽ","e","é","è","ê","ë","ė","ȩ","ę","ē","i","í","ì","î","ï","ĩ","İ","į","ī","ĳ","ı","f","ﬀ","ﬁ","ﬂ","ﬃ","ﬄ","ƒ","g","n","ñ","ŋ","o","ö","ó","ô","ō","ǫ","d","ð","ď","q","ĸ","r","y","ÿ","ý","ß","ſ","ś","ss","st","ﬆ","þ","z","x","x!","x?","ẞ"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, "en")));`);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","á","à","ă","â","ǎ","å","ä","ã","ȧ","ą","ā","æ","ǽ","d","ď","ð","e","é","è","ê","ë","ė","ȩ","ę","ē","f","ﬀ","ﬃ","ﬄ","ﬁ","ﬂ","ƒ","g","i","í","ì","î","ï","ĩ","İ","į","ī","ĳ","ı","n","ñ","ŋ","o","ó","ô","ö","ǫ","ō","q","ĸ","r","ś","ſ","ss","ß","ẞ","st","ﬆ","x","x!","x?","y","ý","ÿ","z","þ"]);
  });
});

// The ligatures and expansions differ from their letters at the accent level or only below it, as node does.
describe("English collation of expansions by sensitivity, checked against node 24", () => {
  test("ß, æ and ſ differ from their letters at the accent level, and the ligatures only in the variant", async () => {
    const result = await sandbox.execute(
      `const pairs = [["ß", "ss"], ["ﬁ", "fi"], ["æ", "ae"], ["ſ", "s"], ["ĳ", "ij"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...["base", "accent", "variant"].map((sensitivity) => new Intl.Collator("en", { sensitivity }).compare(a, b))]));`,
    );
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([
      ["ß", "ss", 0, 1, 1],
      ["ﬁ", "fi", 0, 0, 1],
      ["æ", "ae", 0, 1, 1],
      ["ſ", "s", 0, 1, 1],
      ["ĳ", "ij", 0, 0, 1],
    ]);
  });
});
