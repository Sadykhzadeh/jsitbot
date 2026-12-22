import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws and the line Node 26.13.0 printed for it.
const CASES: Array<[string, string]> = [
  [`new Math.max()`, "TypeError: Math.max is not a constructor"],
  [`const o = { a: { b() {} } }; new o.a.b()`, "TypeError: o.a.b is not a constructor"],
  [`const x = {}; new x()`, "TypeError: x is not a constructor"],
  [`const f = () => 1; new f()`, "TypeError: f is not a constructor"],
  [`new Symbol()`, "TypeError: Symbol is not a constructor"],
  [`(class {})()`, "TypeError: Class constructors cannot be invoked without 'new'"],
  [`const A = class {}; A()`, "TypeError: Class constructor A cannot be invoked without 'new'"],
];

describe("new on something that is no constructor, and a class called without new", () => {
  test("end the run with the line Node prints", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });

  test("print the same line when the error is shown by console.log", async () => {
    const result = await sandbox.execute(`try { new Math.min() } catch (e) { console.log([e]) }`);
    expect(result.logs).toEqual(["[ [TypeError: Math.min is not a constructor] ]"]);
  });

  test("leave real constructors and a built-in that reports the same message alone", async () => {
    const result = await sandbox.execute(`const o = { K: class { v = 1 } }; console.log(new o.K().v, new Map().size, new Date(0).getTime())`);
    expect(result.logs).toEqual(["1 0 0"]);
  });
});
