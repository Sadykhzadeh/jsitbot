import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Collation of the t-stroke letter in the seven languages, checked against node 24", () => {
  test("sorts ŧ among the t letters in German as node does", async () => {
    const result = await sandbox.execute("const list = [\"u\",\"t\",\"ŧ\",\"ť\",\"Ŧ\",\"ţ\",\"T\",\"ū\",\"ţ\",\"s\",\"ŧ\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["s","t","T","ť","ţ","ţ","ŧ","ŧ","Ŧ","u","ū"]);
  });

  test("sorts ŧ among the t letters in French as node does", async () => {
    const result = await sandbox.execute("const list = [\"u\",\"t\",\"ŧ\",\"ť\",\"Ŧ\",\"ţ\",\"T\",\"ū\",\"s\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"fr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["s","t","T","ť","ţ","ŧ","Ŧ","u","ū"]);
  });

  test("sorts ŧ among the t letters in Spanish as node does", async () => {
    const result = await sandbox.execute("const list = [\"u\",\"t\",\"ŧ\",\"ť\",\"Ŧ\",\"ţ\",\"T\",\"ū\",\"s\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"es\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["s","t","T","ť","ţ","ŧ","Ŧ","u","ū"]);
  });

  test("compares ŧ with t, ţ and Ŧ at each sensitivity in German as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ŧ\",\"t\"],[\"ŧ\",\"ţ\"],[\"ŧ\",\"Ŧ\"],[\"ŧ\",\"ť\"],[\"Ŧ\",\"T\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"de\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ŧ","t",1,1,1],["ŧ","ţ",1,1,1],["ŧ","Ŧ",0,0,-1],["ŧ","ť",1,1,1],["Ŧ","T",1,1,1]]);
  });
});
