import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Collator option pairs in the seven languages, checked against node 24", () => {
  test("compares the pairs with numeric in de as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"de\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in de as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"de\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,1,1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in de as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"de\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in de as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"de\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,0,0,0,0,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in de as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"de\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,-1,1,1,1,-1,-1,1,1,1,1,-1,1]);
  });

  test("compares the pairs with searchNumeric in de as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"de\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,-1,1,1,1,-1,-1,1,1,-1,-1,-1,1]);
  });

  test("compares the pairs with numeric in fr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"fr\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in fr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"fr\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,1,1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in fr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"fr\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in fr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"fr\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,0,0,0,0,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in fr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"fr\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with searchNumeric in fr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"fr\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with numeric in es as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"es\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in es as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"es\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,1,1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in es as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"es\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in es as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"es\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,0,0,0,0,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in es as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"es\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with searchNumeric in es as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"es\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with numeric in tr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in tr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in tr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in tr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,0,0,0,0,-1,-1,1,1,1,-1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in tr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with searchNumeric in tr as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"tr\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with numeric in az as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in az as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in az as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in az as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,0,0,0,0,-1,-1,1,1,1,-1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in az as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with searchNumeric in az as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"az\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,-1,-1,-1,-1,-1,-1,-1,1,1,1,-1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with numeric in ru as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"ru\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in ru as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"ru\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,1,1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in ru as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"ru\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in ru as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"ru\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,0,0,0,0,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in ru as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"ru\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with searchNumeric in ru as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"ru\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with numeric in uk as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"uk\", {\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });

  test("compares the pairs with upper in uk as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"uk\", {\"caseFirst\":\"upper\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,-1,-1,-1,-1,-1,1,1,1,1,1,1,1,1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with lower in uk as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"uk\", {\"caseFirst\":\"lower\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with ignore in uk as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"uk\", {\"ignorePunctuation\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,0,0,0,0,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with search in uk as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"uk\", {\"usage\":\"search\"})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,1]);
  });

  test("compares the pairs with searchNumeric in uk as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"item2\",\"item10\"],[\"Item1\",\"item1\"],[\"a-b\",\"ab\"],[\"a b\",\"ab\"],[\"a!b\",\"ab\"],[\"_x\",\"x\"],[\"ab\",\"Ab\"],[\"aB\",\"Ab\"],[\"ñu\",\"nu\"],[\"ünter\",\"unter\"],[\"ß\",\"ss\"],[\"ı\",\"i\"],[\"İ\",\"i\"],[\"щука\",\"Щука\"],[\"ёж\",\"ёжик\"],[\"ґ\",\"г\"],[\"ї\",\"і\"],[\"x2\",\"x10\"],[\"1,5\",\"015\"],[\"Äpfel\",\"apfel\"],[\"Ärger\",\"Aerger\"]]; return JSON.stringify(pairs.map(([a, b]) => a.localeCompare(b, \"uk\", {\"usage\":\"search\",\"numeric\":true})));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([-1,1,-1,-1,-1,-1,-1,-1,1,1,1,1,1,-1,-1,1,1,-1,-1,1,1]);
  });
});
