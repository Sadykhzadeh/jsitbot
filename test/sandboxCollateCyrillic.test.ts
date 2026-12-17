import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Russian and Ukrainian collation of Cyrillic and Latin letters, checked against node 24", () => {
  test("sorts the Cyrillic letters of Russian, with ё and the Ukrainian letters, as node does", async () => {
    const result = await sandbox.execute("const list = [\"я\",\"а\",\"ё\",\"е\",\"Ж\",\"ж\",\"з\",\"й\",\"и\",\"і\",\"ї\",\"ґ\",\"г\",\"є\",\"ь\",\"ъ\",\"ы\",\"щ\",\"ш\",\"ц\",\"Ё\",\"Ґ\",\"А\",\"Я\",\"a\",\"z\",\"Z\",\"ї\",\"ъ\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["а","А","г","ґ","Ґ","е","ё","Ё","є","ж","Ж","з","и","і","ї","ї","й","ц","ш","щ","ъ","ъ","ы","ь","я","Я","a","z","Z"]);
  });

  test("sorts the Cyrillic letters of Ukrainian, with ё and the Ukrainian letters, as node does", async () => {
    const result = await sandbox.execute("const list = [\"я\",\"а\",\"ё\",\"е\",\"Ж\",\"ж\",\"з\",\"й\",\"и\",\"і\",\"ї\",\"ґ\",\"г\",\"є\",\"ь\",\"ъ\",\"ы\",\"щ\",\"ш\",\"ц\",\"Ё\",\"Ґ\",\"А\",\"Я\",\"a\",\"z\",\"Z\",\"ї\",\"ъ\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["а","А","г","ґ","Ґ","е","ё","Ё","є","ж","Ж","з","и","і","ї","ї","й","ц","ш","щ","ъ","ъ","ы","ь","я","Я","a","z","Z"]);
  });

  test("compares the Cyrillic letters of Russian at each sensitivity as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"е\",\"ё\"],[\"и\",\"і\"],[\"г\",\"ґ\"],[\"е\",\"є\"],[\"и\",\"й\"],[\"і\",\"ї\"],[\"Е\",\"е\"],[\"я\",\"a\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"ru\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["е","ё",0,-1,-1],["и","і",-1,-1,-1],["г","ґ",0,-1,-1],["е","є",-1,-1,-1],["и","й",-1,-1,-1],["і","ї",0,-1,-1],["Е","е",0,0,1],["я","a",-1,-1,-1]]);
  });

  test("compares the Cyrillic letters of Ukrainian at each sensitivity as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"е\",\"ё\"],[\"и\",\"і\"],[\"г\",\"ґ\"],[\"е\",\"є\"],[\"и\",\"й\"],[\"і\",\"ї\"],[\"Е\",\"е\"],[\"я\",\"a\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"uk\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["е","ё",0,-1,-1],["и","і",-1,-1,-1],["г","ґ",-1,-1,-1],["е","є",-1,-1,-1],["и","й",-1,-1,-1],["і","ї",-1,-1,-1],["Е","е",0,0,1],["я","a",-1,-1,-1]]);
  });
});
