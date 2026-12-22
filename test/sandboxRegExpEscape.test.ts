import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is the argument and what RegExp.escape gave in Node 26.13.0.
const CASES: Array<[string, string]> = [
  [`"a.b*c"`, "\\x61\\.b\\*c"],
  [`"1 + 1 = 2?"`, "\\x31\\x20\\+\\x201\\x20\\x3d\\x202\\?"],
  [`"é😀"`, "é😀"],
  [`"日本語"`, "日本語"],
  [`"a\\u00a0b"`, "\\x61\\xa0b"],
  [`"ab\\u3000cd"`, "\\x61b\\u3000cd"],
  [`"\\u2028x"`, "\\u2028x"],
  [`"\\ud800"`, "\\ud800"],
  [`"x\\udc00y"`, "\\x78\\udc00y"],
  [`"\\ud83d\\ude00"`, "😀"],
  [`"/path"`, "\\/path"],
  [`"<a>#b&"`, "\\x3ca\\x3e\\x23b\\x26"],
];

describe("RegExp.escape", () => {
  for (const [argument, expected] of CASES) {
    test(`escapes what the specification says and leaves other characters alone: ${argument}`, async () => {
      const result = await sandbox.execute(`console.log(RegExp.escape(${argument}))`);
      expect(result.logs).toEqual([expected]);
    });
  }

  test("throws the TypeError Node throws for anything but a string", async () => {
    const result = await sandbox.execute(`try { RegExp.escape(5) } catch (e) { console.log(e.name + ": " + e.message) }`);
    expect(result.logs).toEqual(["TypeError: input argument must be a string"]);
  });

  test("keeps the name, the length and the native text", async () => {
    const result = await sandbox.execute(`console.log(RegExp.escape.name, RegExp.escape.length, String(RegExp.escape).includes("native code"))`);
    expect(result.logs).toEqual(["escape 1 true"]);
  });
});
