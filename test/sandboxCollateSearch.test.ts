import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Search usage of localeCompare in the seven languages, checked against node 24", () => {
  test("sorts with the search usage in de as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","Äpfel","apfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in de as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","Äpfel","apfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the search usage in fr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in fr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the search usage in es as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in es as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the search usage in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","i","İ","item2","item10","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the search usage in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","x10","x2","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","x2","x10","ı","Item1","i","İ","item2","item10","ñu","ss","ß","ünter","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the search usage in ru as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in ru as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the search usage in uk as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with the searchNumeric usage in uk as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });
});
