import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("errors of built-ins that are worded as Node words them", () => {
  test("Object.getPrototypeOf of null or undefined", async () => {
    expect(await failure("Object.getPrototypeOf(null)")).toBe("TypeError: Cannot convert undefined or null to object");
    expect(await failure("Object.getPrototypeOf(undefined)")).toBe("TypeError: Cannot convert undefined or null to object");
  }, 30_000);

  test("Reflect methods given a value that is not an object", async () => {
    expect(await failure("Reflect.getPrototypeOf(1)")).toBe("TypeError: Reflect.getPrototypeOf called on non-object");
    expect(await failure("Reflect.has(1, 'a')")).toBe("TypeError: Reflect.has called on non-object");
    expect(await failure("Reflect.ownKeys('s')")).toBe("TypeError: Reflect.ownKeys called on non-object");
    expect(await failure("Reflect.get(1, 'a')")).toBe("TypeError: Reflect.get called on non-object");
    expect(await failure("Reflect.deleteProperty(1, 'a')")).toBe("TypeError: Reflect.deleteProperty called on non-object");
  }, 30_000);

  test("freezing a typed array that has elements", async () => {
    expect(await failure("Object.freeze(new Uint8Array(2))")).toBe("TypeError: Cannot freeze array buffer views with elements");
  }, 30_000);

  test("the abstract constructors", async () => {
    expect(await failure("new Iterator()")).toBe("TypeError: Abstract class Iterator not directly constructable");
    expect(await failure("Iterator()")).toBe("TypeError: Constructor Iterator requires 'new'");
    expect(await failure("new (Object.getPrototypeOf(Uint8Array))()")).toBe("TypeError: Abstract class TypedArray not directly constructable");
  }, 30_000);
});

// Each row is a program and the message Node 26.15 has for it.
const ARGUMENTS: Array<[string, string]> = [
  [`"abc".startsWith(/a/)`, "First argument to String.prototype.startsWith must not be a regular expression"],
  [`"abc".endsWith(/a/)`, "First argument to String.prototype.endsWith must not be a regular expression"],
  [`const has = (text, part) => text.includes(part);\nhas("abc", /a/)`, "First argument to String.prototype.includes must not be a regular expression"],
  [`new DataView(5)`, "First argument to DataView constructor must be an ArrayBuffer"],
];

describe("a first argument of the wrong kind is said by the built-in it was given to", () => {
  for (const [code, message] of ARGUMENTS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

// Each row is a program and the message Node 26.15 has for it.
const CALLS: Array<[string, string]> = [
  [`Reflect.has(\n  1,\n  "a",\n)`, "Reflect.has called on non-object"],
  [`const m = 1; Reflect.ownKeys(m); // Reflect.ownKeys(m)`, "Reflect.ownKeys called on non-object"],
  [`const a = Reflect.get({}, "a"), b = Reflect.get(a, "b")`, "Reflect.get called on non-object"],
  [`const by = (x) => x;\nObject.groupBy([], by); Object.groupBy(null, by)`, "Object.groupBy called on null or undefined"],
];

describe("the method is named when the line has two calls of it, or the call has more than one line", () => {
  for (const [code, message] of CALLS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});
