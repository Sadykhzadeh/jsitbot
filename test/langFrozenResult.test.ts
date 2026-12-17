import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function show(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : result.error;
}

// A value that cannot take a property is still a result, and prints as the same value does when it can.
const SHAPES: Array<[string, string, string]> = [
  ["frozen object", "Object.freeze({ a: 1 })", "{ a: 1 }"],
  ["frozen array", "Object.freeze([1, 2])", "[ 1, 2 ]"],
  ["sealed object", "Object.seal({ a: 1 })", "{ a: 1 }"],
  ["non-extensible object", "Object.preventExtensions({ a: 1 })", "{ a: 1 }"],
  ["frozen class instance", "Object.freeze(new (class A { x = 1 })())", "A { x: 1 }"],
  ["frozen Map", "Object.freeze(new Map([[1, 2]]))", "Map(1) { 1 => 2 }"],
  ["frozen Set", "Object.freeze(new Set([1]))", "Set(1) { 1 }"],
  ["frozen function", "Object.freeze(function f() {})", "[Function: f]"],
  ["proxy of a frozen object", "new Proxy(Object.freeze({ a: 1 }), {})", "Proxy({ a: 1 })"],
  ["frozen object inside a plain one", "({ inner: Object.freeze({ b: 2 }) })", "{ inner: { b: 2 } }"],
  ["object with a fixed constructor", "Object.defineProperty({}, \"constructor\", { value: 1 })", "{}"],
];

describe("a program whose last expression cannot take a property", () => {
  for (const [name, expression, printed] of SHAPES) {
    test(name, async () => {
      expect(await show(`const o = ${expression};\no;`)).toBe(printed);
    }, 30_000);
  }
});
