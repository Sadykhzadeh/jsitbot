import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says it extends.
const PARENTS: Array<[string, string]> = [
  [`class A extends 5 {}`, "5"],
  [`class A extends undefined {}`, "undefined"],
  [`class A extends {} {}`, "#<Object>"],
  [`class A extends "x" {}`, "x"],
  [`class A extends (() => {}) {}`, "() => {}"],
  [`const base = {};\nclass A extends base {}`, "#<Object>"],
  [`const lib = {};\nclass A extends lib.Base {}`, "undefined"],
  [`const Base = () => 1;\nclass A extends Base {\n  run() {}\n}`, "() => 1"],
  [`class A {}\nclass B extends A {}\nconst lib = { C: 1 };\nclass D extends lib.C {}`, "1"],
  [`const mix = (Base) => class extends Base {};\nmix(5)`, "5"],
  [`const mix = (Base) => class extends Base { run() {} };\nmix()`, "undefined"],
];

describe("a class that extends no constructor says what it extends", () => {
  for (const [code, message] of PARENTS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Class extends value ${message} is not a constructor or null`);
    });
  }
});

test("keeps the engine's wording for a parent the program does not show", async () => {
  expect(await failure(`const mixin = () => 5;\nclass A extends mixin() {}`)).toBe("TypeError: parent class must be constructor");
});

test("a class that extends a function with a prototype that is no object says what the prototype is", async () => {
  expect(await failure(`function Base() {}\nBase.prototype = 5;\nclass A extends Base {}`)).toBe("TypeError: Class extends value does not have valid prototype property 5");
  expect(await failure(`const lib = { Base: function () {} };\nlib.Base.prototype = undefined;\nclass A extends lib.Base {}`)).toBe("TypeError: Class extends value does not have valid prototype property undefined");
});
