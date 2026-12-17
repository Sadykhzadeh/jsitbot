import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node 26.13 sorts the schwa as its own letter just after e in every language but Azerbaijani and
// Turkish, which have it in their alphabets; the sandbox put it after z.
describe("collation of the schwa outside Azerbaijani and Turkish, checked against Node 26.13", () => {
  test("sorts the schwa after e and before f in English, German, Spanish, Russian and French", async () => {
    const result = await sandbox.execute(
      `const list = ["ə","Ə","e","E","f","ez","ea","é","ee","eə","əe","d"]; return JSON.stringify(["en","de","es","ru","fr"].map((l) => list.slice().sort((a, b) => a.localeCompare(b, l)).join(" ")));`,
    );
    const expected = "d e E é ea ee eə ez ə Ə əe f";
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([expected, expected, expected, expected, expected]);
  });

  test("keeps the schwa among the letters of the Azerbaijani and Turkish alphabets", async () => {
    const result = await sandbox.execute(`return JSON.stringify(["az","tr"].map((l) => ["f","ə","e","z"].sort((a, b) => a.localeCompare(b, l)).join("")));`);
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["eəfz", "eəfz"]);
  });
});
