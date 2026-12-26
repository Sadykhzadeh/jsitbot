import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("push, unshift and pop on a frozen array written on the line", () => {
  test("push names the index after the last element", async () => {
    expect(await failure("Object.freeze([1, 2]).push(3)")).toBe("TypeError: Cannot add property 2, object is not extensible");
    expect(await failure("Object.freeze([]).push(1, 2)")).toBe("TypeError: Cannot add property 0, object is not extensible");
  }, 30_000);

  test("unshift names the index its one value would end up at", async () => {
    expect(await failure("Object.freeze([1, 2]).unshift(0)")).toBe("TypeError: Cannot add property 2, object is not extensible");
    expect(await failure("Object.freeze([]).unshift(0)")).toBe("TypeError: Cannot add property 0, object is not extensible");
  }, 30_000);

  test("pop names the last index, or the length of an empty array", async () => {
    expect(await failure("Object.freeze([1, 2, 3]).pop()")).toBe("TypeError: Cannot delete property '2' of [object Array]");
    expect(await failure("Object.freeze([]).pop()")).toBe("TypeError: Cannot assign to read only property 'length' of object '[object Array]'");
  }, 30_000);
});

// Each row is a program and the message Node 26.15 has for it.
const FROZEN: Array<[string, string]> = [
  [`const a = Object.freeze([1, 2]);\na.push(3)`, "Cannot add property 2, object is not extensible"],
  [`const a = Object.preventExtensions([[1], [2, 3]]);\na.push([4], [5])`, "Cannot add property 2, object is not extensible"],
  [`const a = Object.freeze([1, 2]);\na.unshift(3, 4)`, "Cannot add property 3, object is not extensible"],
  [`const o = { list: Object.freeze(['a']) };\nconst more = o.list.push('b')`, "Cannot add property 1, object is not extensible"],
  [`const add = () => {\n  const list = Object.freeze([1]);\n  list.push(2);\n};\nadd()`, "Cannot add property 1, object is not extensible"],
  [`const a = Object.freeze([1, 2]);\na.pop()`, "Cannot delete property '1' of [object Array]"],
  [`const a = Object.freeze([1, 2]);\na.push()`, "Cannot assign to read only property 'length' of object '[object Array]'"],
  [`const a = Object.freeze([1, 2]);\na.shift()`, "Cannot assign to read only property '0' of object '[object Array]'"],
  [`const a = Object.freeze([1, 2]);\na.splice(0, 1)`, "Cannot assign to read only property '0' of object '[object Array]'"],
  [`const a = Object.freeze([1, 2]);\na.reverse()`, "Cannot assign to read only property '0' of object '[object Array]'"],
  [`const a = Object.freeze([1, 2]);\na.fill(0)`, "Cannot assign to read only property '0' of object '[object Array]'"],
  [`const a = Object.freeze([2, 1]);\na.sort()`, "Cannot assign to read only property '0' of object '[object Array]'"],
];

describe("a method that changes an array that is frozen", () => {
  for (const [code, message] of FROZEN) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("keeps the engine's text for an array the program does not show", async () => {
  expect(await failure(`Object.freeze([1, ...[2]]).push(3)`)).toBe("TypeError: object is not extensible");
  expect(await failure(`const f = (list) => list.push(3);\nf([Object.freeze([1])].at(0))`)).toBe("TypeError: object is not extensible");
});
