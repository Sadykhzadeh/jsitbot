import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Collator options numeric, caseFirst and ignorePunctuation in the seven languages, checked against node 24", () => {
  test("sorts with numeric in de as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with upper in de as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","Zebra","zebra","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко"]);
  });

  test("sorts with lower in de as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with ignore in de as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","_x","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with numeric in fr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with upper in fr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","Zebra","zebra","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко"]);
  });

  test("sorts with lower in fr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with ignore in fr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","_x","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with numeric in es as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with upper in es as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","Zebra","zebra","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко"]);
  });

  test("sorts with lower in es as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with ignore in es as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","_x","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with numeric in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","i","İ","item2","item10","ñu","ss","ß","ünter","x2","x10","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with upper in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","İ","i","item10","item2","ñu","ss","ß","ünter","x10","x2","Zebra","zebra","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко"]);
  });

  test("sorts with lower in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with ignore in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","_x","x10","x2","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with numeric in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","x2","x10","ı","Item1","i","İ","item2","item10","ñu","ss","ß","ünter","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with upper in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","x10","x2","ı","Item1","İ","i","item10","item2","ñu","ss","ß","ünter","Zebra","zebra","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко"]);
  });

  test("sorts with lower in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","x10","x2","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with ignore in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","_x","x10","x2","ı","Item1","i","İ","item10","item2","ñu","ss","ß","ünter","zebra","Zebra","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко"]);
  });

  test("sorts with numeric in ru as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra"]);
  });

  test("sorts with upper in ru as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","Zebra","zebra"]);
  });

  test("sorts with lower in ru as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra"]);
  });

  test("sorts with ignore in ru as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"ru\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","_x","x10","x2","zebra","Zebra"]);
  });

  test("sorts with numeric in uk as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","1,5","015","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item2","item10","ı","ñu","ss","ß","ünter","x2","x10","zebra","Zebra"]);
  });

  test("sorts with upper in uk as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","ґанок","Ёж","ёж","Ёжик","ёжик","їжак","Щука","щука","яблоко","a b","a!b","Ab","aB","ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","Zebra","zebra"]);
  });

  test("sorts with lower in uk as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["_x","015","1,5","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","x10","x2","zebra","Zebra"]);
  });

  test("sorts with ignore in uk as node does", async () => {
    const result = await sandbox.execute("const list = [\"item10\",\"item2\",\"Item1\",\"ab-c\",\"abc\",\"a b\",\"_x\",\"Äpfel\",\"apfel\",\"Zebra\",\"zebra\",\"ñu\",\"ünter\",\"Ça\",\"çelik\",\"ß\",\"ss\",\"ı\",\"i\",\"İ\",\"щука\",\"Щука\",\"яблоко\",\"їжак\",\"ґанок\",\"ёж\",\"Ёж\",\"Ёжик\",\"ёжик\",\"a!b\",\"ab\",\"1,5\",\"015\",\"x2\",\"x10\",\"Ab\",\"aB\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"uk\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["015","1,5","ґанок","ёж","Ёж","ёжик","Ёжик","їжак","щука","Щука","яблоко","a b","a!b","ab","aB","Ab","ab-c","abc","apfel","Äpfel","Ça","çelik","i","İ","Item1","item10","item2","ı","ñu","ss","ß","ünter","_x","x10","x2","zebra","Zebra"]);
  });
});
