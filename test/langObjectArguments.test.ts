import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const REFUSED: Array<[string, string]> = [
  [`Object.create(5)`, "Object prototype may only be an Object or null: 5"],
  [`Object.create()`, "Object prototype may only be an Object or null: undefined"],
  [`const base = undefined;\nconst o = Object.create(base)`, "Object prototype may only be an Object or null: undefined"],
  [`Object.create({}, { a: 1 })`, "Property description must be an object: 1"],
  [`Object.setPrototypeOf({}, 5)`, "Object prototype may only be an Object or null: 5"],
  [`Object.setPrototypeOf({})`, "Object prototype may only be an Object or null: undefined"],
  [`Object.setPrototypeOf(null, {})`, "Object.setPrototypeOf called on null or undefined"],
  [`Reflect.setPrototypeOf(5, {})`, "Reflect.setPrototypeOf called on non-object"],
  [`const a = {}; const b = Object.create(a);\nObject.setPrototypeOf(a, b)`, "Cyclic __proto__ value"],
  [`Object.defineProperty(1, "a", {})`, "Object.defineProperty called on non-object"],
  [`const o = {};\nObject.defineProperty(o.a, "b", { value: 1 })`, "Object.defineProperty called on non-object"],
  [`Reflect.defineProperty(5, "a", {})`, "Reflect.defineProperty called on non-object"],
  [`Object.defineProperty({}, "a", 5)`, "Property description must be an object: 5"],
  [`Object.defineProperty({}, "a")`, "Property description must be an object: undefined"],
  [`Object.defineProperties({}, { a: "x" })`, "Property description must be an object: x"],
  [`Object.defineProperties(5, {})`, "Object.defineProperties called on non-object"],
  [`Object.defineProperty({}, "a", { get: 5 })`, "Getter must be a function: 5"],
  [`Object.defineProperty({}, "a", { set: {} })`, "Setter must be a function: #<Object>"],
  [`Object.defineProperty({}, "a", { get() {}, value: 1 })`, "Invalid property descriptor. Cannot both specify accessors and a value or writable attribute, #<Object>"],
];

describe("the functions of Object say what they were given", () => {
  for (const [code, message] of REFUSED) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }

  test("keeps the engine's wording where either argument could be the wrong one", async () => {
    expect(await failure(`const f = (o, d) => Object.defineProperty(o, "a", d);\nf([1].at(0), [{}].at(0))`)).toBe("TypeError: not an object");
    expect(await failure(`const f = (o) => Object.create(o);\nf([1].at(0))`)).toBe("TypeError: not a prototype");
  });
});
