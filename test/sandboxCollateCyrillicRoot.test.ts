import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Root collation of Cyrillic letters in languages without a Cyrillic alphabet, checked against node 24", () => {
  test("sorts Cyrillic with Latin in de in the root order as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts Cyrillic with Latin in fr in the root order as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts Cyrillic with Latin in es in the root order as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts Cyrillic with Latin in tr in the root order as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts Cyrillic with Latin in az in the root order as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","x10","x2","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });
});
