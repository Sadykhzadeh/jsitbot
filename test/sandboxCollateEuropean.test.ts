import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("German, French and Spanish collation of accents and ñ, checked against node 24", () => {
  test("sorts the umlauts and ß in German as node does", async () => {
    const result = await sandbox.execute("const list = [\"a\",\"ä\",\"ae\",\"b\",\"o\",\"ö\",\"oe\",\"õ\",\"u\",\"ü\",\"ue\",\"s\",\"ß\",\"ss\",\"z\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","ä","ae","b","o","ö","õ","oe","s","ss","ß","u","ü","ue","z"]);
  });

  test("compares ä, ö, ü and ç with their letters at each sensitivity in German as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ä\",\"a\"],[\"ä\",\"ae\"],[\"ö\",\"o\"],[\"ö\",\"oe\"],[\"ü\",\"u\"],[\"ü\",\"ue\"],[\"ç\",\"c\"],[\"œ\",\"oe\"],[\"é\",\"e\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"de\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ä","a",0,1,1],["ä","ae",-1,-1,-1],["ö","o",0,1,1],["ö","oe",-1,-1,-1],["ü","u",0,1,1],["ü","ue",-1,-1,-1],["ç","c",0,1,1],["œ","oe",0,1,1],["é","e",0,1,1]]);
  });

  test("sorts French accents in forward order as node does", async () => {
    const result = await sandbox.execute("const list = [\"cote\",\"côte\",\"coté\",\"côté\",\"cotes\",\"côtes\",\"é\",\"e\",\"è\",\"ê\",\"ë\",\"f\",\"ç\",\"c\",\"œ\",\"oe\",\"ÿ\",\"y\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["c","ç","cote","coté","côte","côté","cotes","côtes","e","é","è","ê","ë","f","oe","œ","y","ÿ"]);
  });

  test("compares French accented letters with their letters at each sensitivity as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"côte\",\"coté\"],[\"côté\",\"coté\"],[\"é\",\"e\"],[\"œ\",\"oe\"],[\"ç\",\"c\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"fr\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["côte","coté",0,1,1],["côté","coté",0,1,1],["é","e",0,1,1],["œ","oe",0,1,1],["ç","c",0,1,1]]);
  });

  test("sorts ñ after n and before o in Spanish as node does", async () => {
    const result = await sandbox.execute("const list = [\"n\",\"ñ\",\"nz\",\"o\",\"ó\",\"p\",\"l\",\"c\",\"z\",\"á\",\"a\",\"ü\",\"u\",\"s\",\"ñ\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","á","c","l","n","nz","ñ","ñ","o","ó","p","s","u","ü","z"]);
  });

  test("compares ñ with n, nz and o at each sensitivity in Spanish as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ñ\",\"n\"],[\"ñ\",\"nz\"],[\"ñ\",\"o\"],[\"ñ\",\"Ñ\"],[\"ü\",\"u\"],[\"á\",\"a\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"es\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ñ","n",1,1,1],["ñ","nz",1,1,1],["ñ","o",-1,-1,-1],["ñ","Ñ",0,0,-1],["ü","u",0,1,1],["á","a",0,1,1]]);
  });
});
