import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws and the line Node 26.13.0 printed for it.
const CASES: Array<[string, string]> = [
  ["Map()", "TypeError: Constructor Map requires 'new'"],
  ["Set([1])", "TypeError: Constructor Set requires 'new'"],
  ["WeakMap()", "TypeError: Constructor WeakMap requires 'new'"],
  ["WeakSet()", "TypeError: Constructor WeakSet requires 'new'"],
  ["ArrayBuffer(8)", "TypeError: Constructor ArrayBuffer requires 'new'"],
  ["Uint8Array(2)", "TypeError: Constructor Uint8Array requires 'new'"],
  ["DataView(new ArrayBuffer(1))", "TypeError: Constructor DataView requires 'new'"],
  ["Proxy({}, {})", "TypeError: Constructor Proxy requires 'new'"],
  ["Promise(() => {})", "TypeError: Promise constructor cannot be invoked without 'new'"],
  ["class A {} A()", "TypeError: Class constructor A cannot be invoked without 'new'"],
  ["class Point { constructor(x) { this.x = x } } const make = Point; make(1)", "TypeError: Class constructor Point cannot be invoked without 'new'"],
  ["class Base {} class Child extends Base {} Child()", "TypeError: Class constructor Child cannot be invoked without 'new'"],
  ["const Anon = class {}; Anon()", "TypeError: Class constructor Anon cannot be invoked without 'new'"],
  ["[1].map(class Z {})", "TypeError: Class constructor Z cannot be invoked without 'new'"],
];

describe("a constructor called without new", () => {
  for (const [code, expected] of CASES) {
    test(`ends the run with the line Node prints: ${code}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error).toBe(expected);
    });
  }

  test("keeps the words of a program that throws them from its own function", async () => {
    const result = await sandbox.execute(
      "function f() { throw new TypeError('must be called with new') }\nf()",
    );
    expect(result.ok ? "OK" : result.error).toBe("TypeError: must be called with new");
  });

  test("still lets Date, Number, String and Array be called as functions", async () => {
    const result = await sandbox.execute("console.log(typeof Date(), Number('5'), String(1), Array(2).length, Boolean(0), Object(1) instanceof Number)");
    expect(result.logs).toEqual(["string 5 1 2 false true"]);
  });
});
