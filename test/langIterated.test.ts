import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

const NO_ITERATOR = "is not iterable (cannot read property Symbol(Symbol.iterator))";

// Each row is a program and the message Node 26.15 has for it.
const ITERATED: Array<[string, string]> = [
  // A call says that it could be the function that is wrong.
  [`const o = { a() { return {} } };\nfor (const x of o.a()) {}`, "o.a is not a function or its return value is not iterable"],
  [`const o = { a() {} };\n[...o.a()]`, "o.a is not a function or its return value is not iterable"],
  [`const f = () => 5;\nfor (const x of f(1)) {}`, "f is not a function or its return value is not iterable"],
  // An index, a key and an operator.
  [`const list = [5];\nfor (const x of list[0]) {}`, "list[0] is not iterable"],
  [`const o = { a: 5 };\nconst all = [1, ...o["a"], 2]`, "o.a is not iterable"],
  [`const o = {};\nfor (const x of o || []) {}`, "(o || []) is not iterable"],
  [`for (const x of () => 1) {}`, "(intermediate value) is not iterable"],
  [`const o = {};\nfor (const x of true) {}`, "true is not iterable"],
  [`const list = [1];\nconst all = [...list, ...{}]`, "{} is not iterable"],
  [`const o = {};\nfor (const x of { a() {} }) {}`, `object ${NO_ITERATOR}`],
  // Strings, comments and other spreads on the line.
  [`const o = {}; const p = {}; [...p, ...o]`, "p is not iterable"],
  [`const s = "a"; const o = {}; const all = [...s, "b", ...o] // both`, "o is not iterable"],
  [`const o = {}; const f = (...a) => a; const r = f("x", ...o)`, "Spread syntax requires ...iterable[Symbol.iterator] to be a function"],
  [`const o = {}; const f = (...a) => a; const r = f("x", ...[1], ...o)`, `object ${NO_ITERATOR}`],
  // An array pattern.
  [`const o = {};\nconst [a] = [1];\nconst [b, c] = o;`, "o is not iterable"],
  [`const o = {};\nconst f = () => {\n  const [a] = o;\n};\nf()`, "o is not iterable"],
  [`const o = {};\nconst f = () => {\n  const [a] = 5;\n};\nconst [b] = o;`, "o is not iterable"],
  [`const o = { a: { b: 1 } };\nconst [x] = o.a;`, `object ${NO_ITERATOR}`],
  [`const list = [5];\nconst [x] = list[0];`, `number 5 ${NO_ITERATOR}`],
  [`let x;\n[x] = 5;`, `number 5 ${NO_ITERATOR}`],
  [`function f() {}\nconst [a] = 5;`, "5 is not iterable"],
  // An array pattern given what a call returned.
  [`const f = () => 5;\nconst [a] = f();`, "f is not a function or its return value is not iterable"],
  [`const useState = () => {};\nconst [value, setValue] = useState(0);\nconst [other] = useState(1);`, "useState is not a function or its return value is not iterable"],
  [`const f = () => 5;\nconst [a] = await f();`, "(intermediate value) is not iterable"],
  // A loop that takes each value apart: it is not the list that is wrong.
  [`const list = [{ a: 1 }];\nfor (const [k, v] of list) {}`, ".for is not iterable"],
  [`const o = { a: 1 };\nfor (const [k, v] of o) {}`, "o is not iterable"],
];

describe("what a program goes through is named as Node names it", () => {
  for (const [code, message] of ITERATED) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }

  test("keeps the engine's wording where the program does not say which value it was", async () => {
    expect(await failure(`const rows = () => [5];\nfor (const [a] of rows()) {}`)).toBe("TypeError: value is not iterable");
    expect(await failure(`const o = { a: () => 5 };\nconst [a] = o.a();`)).toBe("TypeError: value is not iterable");
    expect(await failure(`const f = (a, b) => {\n  const [x] = a;\n  const [y] = b;\n};\nf([{}].at(0), [[1]].at(0))`)).toBe("TypeError: value is not iterable");
  });
});

// Each row is a program and what Node 26.15 says the pattern was given.
const PARAMETERS: Array<[string, string]> = [
  [`const first = ([a]) => a;\nfirst(5)`, "number 5"],
  [`function first(list, [a]) {}\nfirst([], { a: 1 })`, "object"],
  [`(([a]) => a)(null)`, "object null"],
  [`const pairs = [[1, 2], 3];\npairs.map(([a, b]) => a + b)`, "number 3"],
  [`const o = { a: 1 };\nObject.keys(o).map((key) => o[key]).length;\n[o].forEach(([k, v]) => {})`, "object"],
];

describe("an array pattern in the parameters of a function says what it was given", () => {
  for (const [code, message] of PARAMETERS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message} ${NO_ITERATOR}`);
    });
  }
});
