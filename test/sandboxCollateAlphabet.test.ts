import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Turkish and Azerbaijani collation of letters outside the alphabet, checked against node 24", () => {
  test("sorts eth, thorn, eng, kra, long s and f-hook as node does in Turkish", async () => {
    const result = await sandbox.execute("const list = [\"z\",\"þ\",\"ð\",\"d\",\"ƒ\",\"f\",\"ŋ\",\"n\",\"ĸ\",\"q\",\"p\",\"r\",\"ſ\",\"s\",\"ŧ\",\"t\",\"ı\",\"i\",\"İ\",\"ş\",\"ğ\",\"g\",\"x\",\"w\",\"a\",\"c\",\"ö\",\"o\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","c","d","ð","f","ƒ","g","ğ","ı","i","İ","n","ŋ","o","ö","p","q","ĸ","r","s","ſ","ş","t","ŧ","w","x","z","þ"]);
  });

  test("sorts eth, thorn, eng, kra and f-hook as node does in Azerbaijani", async () => {
    const result = await sandbox.execute("const list = [\"z\",\"þ\",\"w\",\"ð\",\"d\",\"ƒ\",\"f\",\"ŋ\",\"n\",\"ĸ\",\"q\",\"p\",\"r\",\"ŧ\",\"t\",\"ı\",\"i\",\"İ\",\"x\",\"h\",\"ə\",\"a\",\"ö\",\"o\",\"ş\",\"s\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","d","ð","ə","f","ƒ","h","x","ı","i","İ","q","n","ŋ","o","ö","p","ĸ","r","s","ş","t","ŧ","z","w","þ"]);
  });

  test("compares the non-alphabet Latin letters in Turkish at each sensitivity as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ð\",\"d\"],[\"þ\",\"z\"],[\"ŋ\",\"n\"],[\"ĸ\",\"q\"],[\"ƒ\",\"f\"],[\"ı\",\"i\"],[\"ŧ\",\"t\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"tr\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ð","d",0,1,1],["þ","z",1,1,1],["ŋ","n",1,1,1],["ĸ","q",1,1,1],["ƒ","f",1,1,1],["ı","i",-1,-1,-1],["ŧ","t",1,1,1]]);
  });

  test("compares the non-alphabet Latin letters in Azerbaijani at each sensitivity as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ð\",\"d\"],[\"þ\",\"w\"],[\"ŋ\",\"n\"],[\"ĸ\",\"p\"],[\"ƒ\",\"f\"],[\"ı\",\"i\"],[\"ŧ\",\"t\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"az\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ð","d",0,1,1],["þ","w",1,1,1],["ŋ","n",1,1,1],["ĸ","p",1,1,1],["ƒ","f",1,1,1],["ı","i",-1,-1,-1],["ŧ","t",1,1,1]]);
  });
});
