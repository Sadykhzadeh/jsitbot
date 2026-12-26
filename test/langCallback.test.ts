import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says is not a function in it.
const CALLBACKS: Array<[string, string]> = [
  [`[1].map(3)`, "number 3"],
  [`[1].forEach("x")`, `string "x"`],
  [`[1].filter({})`, "object"],
  [`[1].find(null)`, "object null"],
  [`[1].every()`, "undefined"],
  [`[1].some(true)`, "boolean true"],
  [`[].reduce(5)`, "number 5"],
  [`[1].reduceRight([1, 2])`, "object"],
  [`[1].flatMap(5n)`, "bigint"],
  [`[1].findLast(-1.50)`, "number -1.5"],
  [`[1].findIndex(/a/)`, "object"],
  [`Array.from([1], 5)`, "number 5"],
  [`new Set([1]).forEach(5)`, "number 5"],
  [`new Map([[1, 1]]).forEach()`, "undefined"],
  [`[1].values().map("x")`, `string "x"`],
  [`Array.prototype.map.call([1], 5)`, "number 5"],
  [`[1].map(new Map())`, "object"],
  // A name of the top of the program, a property of one, and a constant of a function.
  [`let callback;\n[1].map(callback)`, "undefined"],
  [`const utils = { double: (x) => x * 2 };\n[1].map(utils.dubble)`, "undefined"],
  [`const names = ["a", "b"];\nnames.forEach(names[1])`, `string "b"`],
  [`const run = (list) => {\n  const limit = 5;\n  const kept = list.filter(limit);\n};\nrun([1])`, "number 5"],
  // The call of a function that returns nothing, in place of the function.
  [`const log = (x) => { console.log(x); };\n[1].forEach(log("x"))`, "undefined"],
  [`function log(x) {\n  if (!x) return;\n  [x].map((y) => { return y; });\n}\n[1].forEach(log("x"))`, "undefined"],
];

describe("a built-in given something else than a function says what it was given", () => {
  for (const [code, given] of CALLBACKS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${given} is not a function`);
    });
  }

  test("keeps the engine's wording for a value the program does not show", async () => {
    // The result of a call, a parameter, and the arguments that one built-in gives to another.
    expect(await failure(`const log = () => ({});\n[1].forEach(log("x"))`)).toBe("TypeError: not a function");
    expect(await failure(`const log = async () => {};\n[1].forEach(log("x"))`)).toBe("TypeError: not a function");
    expect(await failure(`const f = (cb) => [1].map(cb);\nf([5].at(0))`)).toBe("TypeError: not a function");
    expect(await failure(`const cb = 1; const f = (cb) => [1].map(cb);\nf(["x"].at(0))`)).toBe("TypeError: not a function");
    expect(await failure(`[[1]].map(Array.prototype.map.call, Array.prototype.map)`)).toBe("TypeError: not a function");
  });

  test("does not name a value that has become a function since", async () => {
    const result = await sandbox.execute(`let cb;\ntry { [1].map(cb) } catch (e) { cb = () => 1; console.log(e) }`);
    expect(result.logs).toEqual(["TypeError: not a function"]);
  });
});

const COMPARATORS: Array<[string, string]> = [
  [`[3, 1].sort("a")`, "a"],
  [`[3, 1].sort(null)`, "null"],
  [`[3, 1].sort({})`, "#<Object>"],
  [`[3, 1].sort([])`, "[object Array]"],
  [`[3, 1].toSorted(5)`, "5"],
  [`new Uint8Array(2).sort(5)`, "5"],
  [`class Order {}\nconst order = new Order();\n[3, 1].sort(order)`, "#<Order>"],
];

describe("a sort given something else than a function says what it was given", () => {
  for (const [code, given] of COMPARATORS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: The comparison function must be either a function or undefined: ${given}`);
    });
  }

  test("keeps the engine's wording for a comparator the program does not show", async () => {
    expect(await failure(`const by = () => "name";\n[3, 1].sort(by())`)).toBe("TypeError: not a function");
  });
});

const EXECUTORS: Array<[string, string]> = [
  [`new Promise()`, "undefined"],
  [`new Promise`, "undefined"],
  [`new Promise(5)`, "5"],
  [`new Promise({})`, "#<Object>"],
  [`const run = () => {};\nnew Promise(run())`, "undefined"],
  [`let start;\nconst p = new Promise(start);`, "undefined"],
];

describe("a promise made without a function says what it was given", () => {
  for (const [code, given] of EXECUTORS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Promise resolver ${given} is not a function`);
    });
  }

  test("keeps the engine's wording for a value the program does not show", async () => {
    expect(await failure(`const f = () => "name";\nnew Promise(f())`)).toBe("TypeError: not a function");
  });
});

// Each row is a program and the message Node 26.15 has for it.
const RETURNED: Array<[string, string]> = [
  [`const keep = (list) => {\n  const limit = 5;\n  return list.filter(limit);\n};\nkeep([1])`, "number 5 is not a function"],
  [`const keep = () => [1].filter(5);\nkeep()`, "number 5 is not a function"],
  [`function start() {\n  return new Promise(5);\n}\nstart()`, "Promise resolver 5 is not a function"],
  [`const pick = (list) => {\n  return list.length > 5 ? list.map(5) : list.map('x');\n};\npick([1])`, `string "x" is not a function`],
];

describe("a call that a function returns says what the built-in was given", () => {
  for (const [code, message] of RETURNED) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});
