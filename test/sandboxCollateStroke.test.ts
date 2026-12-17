import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// The stroked letters sort after the letters they stand for and their accents, as node 24 sorts them.
describe("English collation of stroked letters, checked against node 24", () => {
  test("sorts ø, đ, ł and ħ among the accented forms of their letters as node does", async () => {
    const result = await sandbox.execute(`const list = ["o","ó","ô","ö","ȱ","ø","Ø","ǿ","ǫ","ō","d","ď","đ","Đ","ḓ","ð","l","ļ","ł","Ł","ḷ","ľ","h","ȟ","ħ","Ħ","ḥ","ĥ"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, "en")));`);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["d","ď","đ","Đ","ḓ","ð","h","ĥ","ȟ","ħ","Ħ","ḥ","l","ľ","ļ","ł","Ł","ḷ","o","ó","ô","ö","ȱ","ø","Ø","ǿ","ǫ","ō"]);
  });
});

describe("English collation of stroked letters by sensitivity, checked against node 24", () => {
  test("compares ø, đ, ł and ħ with their letters at base, accent and variant levels as node does", async () => {
    const result = await sandbox.execute(
      `const pairs = [["ø","o"],["ø","Ø"],["ø","ö"],["ł","l"],["ł","ľ"],["đ","d"],["đ","ď"],["ħ","h"],["ħ","ȟ"],["ø","ǿ"],["ł","Ł"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...["base", "accent", "variant"].map((sensitivity) => new Intl.Collator("en", { sensitivity }).compare(a, b))]));`,
    );
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ø","o",0,1,1],["ø","Ø",0,0,-1],["ø","ö",0,1,1],["ł","l",0,1,1],["ł","ľ",0,1,1],["đ","d",0,1,1],["đ","ď",0,1,1],["ħ","h",0,1,1],["ħ","ȟ",0,1,1],["ø","ǿ",0,-1,-1],["ł","Ł",0,0,-1]]);
  });
});
