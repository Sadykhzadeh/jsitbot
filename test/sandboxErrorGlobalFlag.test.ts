import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws and the line Node 26.13.0 printed for it.
const CASES: Array<[string, string]> = [
  [`"a-b".replaceAll(/-/, "+")`, "TypeError: String.prototype.replaceAll called with a non-global RegExp argument"],
  [`[..."a-b".matchAll(/-/)]`, "TypeError: String.prototype.matchAll called with a non-global RegExp argument"],
  [`"a-b".matchAll(new RegExp("-", "i"))`, "TypeError: String.prototype.matchAll called with a non-global RegExp argument"],
];

describe("replaceAll and matchAll given a regular expression without the g flag", () => {
  test("end the run with the line Node prints", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });

  test("print the same line when the error is shown by console.log", async () => {
    const result = await sandbox.execute(`try { "a".replaceAll(/a/, "b") } catch (e) { console.log([e]) }`);
    expect(result.logs).toEqual(["[\n  [TypeError: String.prototype.replaceAll called with a non-global RegExp argument]\n]"]);
  });

  test("leave a global expression and a string alone", async () => {
    const result = await sandbox.execute(`console.log("a-b-c".replaceAll(/-/g, "+"), "a-b-c".replaceAll("-", "+"), [..."a1b2".matchAll(/\\d/g)].length)`);
    expect(result.logs).toEqual(["a+b+c a+b+c 2"]);
  });
});
