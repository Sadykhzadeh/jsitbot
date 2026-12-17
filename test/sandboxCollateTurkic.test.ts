import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Turkish and Azerbaijani collation of dotted and dotless i and the letters ç ğ ö ş ü ə, checked against node 24", () => {
  test("compares the Turkish-letter pairs in tr with sensitivity base and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"base\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity base and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"base\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity base and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"base\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity accent and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"accent\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity accent and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"accent\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity accent and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"accent\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity case and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"case\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,1,1,1,-1,1,1,1,1,1,-1,1,1,1,-1,-1,1,-1,-1,1]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity case and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"case\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity case and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"case\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity variant and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"variant\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,1,1,1,-1,1,1,1,1,1,-1,1,1,1,-1,-1,1,-1,-1,1]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity variant and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"variant\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("compares the Turkish-letter pairs in tr with sensitivity variant and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"sensitivity\":\"variant\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("sorts the Turkish-letter words in tr as node does", async () => {
    const result = await sandbox.execute("const list = [\"ığdır\",\"Igdır\",\"İğdir\",\"igdir\",\"çay\",\"cay\",\"Çay\",\"şəhər\",\"sehər\",\"Şəhər\",\"ölçü\",\"olcu\",\"üzüm\",\"uzum\",\"Ümid\",\"umid\",\"ə\",\"a\",\"e\",\"zəhmət\",\"zehmet\",\"Zəfər\",\"Zefer\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","cay","çay","Çay","e","ə","Igdır","ığdır","igdir","İğdir","olcu","ölçü","sehər","şəhər","Şəhər","umid","uzum","Ümid","üzüm","Zefer","zehmet","Zəfər","zəhmət"]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity base and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"base\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity base and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"base\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity base and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"base\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity accent and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"accent\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity accent and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"accent\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity accent and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"accent\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,0,0,1,0,0,0,1,1,1,1,1,-1,1,1,1,-1,-1,1,0,0,0]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity case and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"case\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,1,1,1,-1,1,1,1,1,1,-1,1,1,1,-1,-1,1,-1,-1,1]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity case and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"case\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity case and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"case\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity variant and caseFirst upper as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"variant\",\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,1,1,1,-1,1,1,1,1,1,-1,1,1,1,-1,-1,1,-1,-1,1]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity variant and caseFirst lower as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"variant\",\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("compares the Turkish-letter pairs in az with sensitivity variant and caseFirst false as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ı\",\"i\"],[\"I\",\"i\"],[\"I\",\"ı\"],[\"İ\",\"i\"],[\"İ\",\"I\"],[\"i\",\"İ\"],[\"ı\",\"I\"],[\"Iı\",\"ıI\"],[\"ç\",\"c\"],[\"Ç\",\"c\"],[\"ğ\",\"g\"],[\"ö\",\"o\"],[\"ş\",\"s\"],[\"ş\",\"t\"],[\"ü\",\"u\"],[\"ə\",\"e\"],[\"ə\",\"a\"],[\"ç\",\"d\"],[\"ı\",\"j\"],[\"İ\",\"ı\"],[\"Ö\",\"ö\"],[\"Ş\",\"ş\"],[\"ğ\",\"Ğ\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"sensitivity\":\"variant\",\"caseFirst\":\"false\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,1,1,1,-1,-1,1,1,1,1,1,1,-1,1,1,1,-1,-1,1,1,1,-1]);
  });

  test("sorts the Turkish-letter words in az as node does", async () => {
    const result = await sandbox.execute("const list = [\"ığdır\",\"Igdır\",\"İğdir\",\"igdir\",\"çay\",\"cay\",\"Çay\",\"şəhər\",\"sehər\",\"Şəhər\",\"ölçü\",\"olcu\",\"üzüm\",\"uzum\",\"Ümid\",\"umid\",\"ə\",\"a\",\"e\",\"zəhmət\",\"zehmet\",\"Zəfər\",\"Zefer\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"az\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","cay","çay","Çay","e","ə","Igdır","ığdır","igdir","İğdir","olcu","ölçü","sehər","şəhər","Şəhər","umid","uzum","Ümid","üzüm","Zefer","zehmet","Zəfər","zəhmət"]);
  });
});
