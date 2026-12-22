import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

const HEAD = "Converting circular structure to JSON\n    --> starting at object with constructor ";
const OBJ = "object with constructor 'Object'";

// Each row is a program and the message Node 26.13.0 gave for it.
const CASES: Array<[string, string, string]> = [
  ["an object that holds itself", `const a = {}; a.a = a; JSON.stringify(a)`, `${HEAD}'Object'\n    --- property 'a' closes the circle`],
  [
    "two objects that hold each other",
    `const a = { name: "a" }; const b = { name: "b", a }; a.b = b; JSON.stringify(a)`,
    `${HEAD}'Object'\n    |     property 'b' -> ${OBJ}\n    --- property 'a' closes the circle`,
  ],
  [
    "the same two, started from the other",
    `const a = {}; const b = { a }; a.b = b; JSON.stringify(b)`,
    `${HEAD}'Object'\n    |     property 'a' -> ${OBJ}\n    --- property 'b' closes the circle`,
  ],
  ["an array that holds itself", `const a = []; a.push(a); JSON.stringify(a)`, `${HEAD}'Array'\n    --- index 0 closes the circle`],
  [
    "an array that holds its owner",
    `const a = { list: [1, 2] }; a.list.push(a); JSON.stringify(a)`,
    `${HEAD}'Object'\n    |     property 'list' -> object with constructor 'Array'\n    --- index 2 closes the circle`,
  ],
  [
    "a circle that starts below the top",
    `const a = { b: {} }; a.b.c = a.b; JSON.stringify(a)`,
    `${HEAD}'Object'\n    --- property 'c' closes the circle`,
  ],
  [
    "three objects in between",
    `const a = { x: { y: { z: {} } } }; a.x.y.z.back = a; JSON.stringify(a)`,
    `${HEAD}'Object'\n    |     property 'x' -> ${OBJ}\n    |     property 'y' -> ${OBJ}\n    |     property 'z' -> ${OBJ}\n    --- property 'back' closes the circle`,
  ],
  [
    "five objects in between, of which the middle ones are left out",
    `const a = { p: { q: { r: { s: { t: {} } } } } }; a.p.q.r.s.t.u = a; JSON.stringify(a)`,
    `${HEAD}'Object'\n    |     property 'p' -> ${OBJ}\n    |     property 'q' -> ${OBJ}\n    |     ...\n    |     property 't' -> ${OBJ}\n    --- property 'u' closes the circle`,
  ],
  [
    "the name of a class",
    `class Node1 { constructor() { this.next = null } } const n = new Node1(); n.next = new Node1(); n.next.next = n; JSON.stringify(n)`,
    `${HEAD}'Node1'\n    |     property 'next' -> object with constructor 'Node1'\n    --- property 'next' closes the circle`,
  ],
  ["the name of a constructor function", `function Person() { this.me = this } JSON.stringify(new Person())`, `${HEAD}'Person'\n    --- property 'me' closes the circle`],
  ["a key with a space in it", `const a = {}; a["my key"] = a; JSON.stringify(a)`, `${HEAD}'Object'\n    --- property 'my key' closes the circle`],
  ["an object without a prototype", `const a = Object.create(null); a.a = a; JSON.stringify(a)`, `${HEAD}'Object'\n    --- property 'a' closes the circle`],
  ["an object inside an array", `const a = {}; a.a = a; JSON.stringify([a])`, `${HEAD}'Object'\n    --- property 'a' closes the circle`],
  ["the indent argument", `const a = {}; a.a = a; JSON.stringify(a, null, 2)`, `${HEAD}'Object'\n    --- property 'a' closes the circle`],
];

describe("JSON.stringify of a value that holds itself", () => {
  for (const [name, code, expected] of CASES) {
    test(`ends a run with Node's message for ${name}`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error).toBe(`TypeError: ${expected}`);
    });
  }

  test("gives the same message to the program that catches the error", async () => {
    const result = await sandbox.execute(`const a = {}; a.a = a; try { JSON.stringify(a) } catch (e) { console.log(e.name, e.message) }`);
    expect(result.logs).toEqual([`TypeError ${HEAD}'Object'\n    --- property 'a' closes the circle`]);
  });

  test("leaves a value that holds the same object twice alone", async () => {
    const result = await sandbox.execute(`const s = { v: 1 }; console.log(JSON.stringify({ a: s, b: s, c: [s, s] }))`);
    expect(result.logs).toEqual([`{"a":{"v":1},"b":{"v":1},"c":[{"v":1},{"v":1}]}`]);
  });

  test("lets toJSON, a replacer and the other errors through", async () => {
    const result = await sandbox.execute(
      `const a = { toJSON() { return a } };
       console.log(JSON.stringify(a), JSON.stringify({ k: 1, d: 2 }, ["k"]), JSON.stringify({ x: 1 }, (k, v) => (k === "x" ? 2 : v)));
       try { JSON.stringify(1n) } catch (e) { console.log(e.name) }`,
    );
    expect(result.logs).toEqual(["{} {\"k\":1} {\"x\":2}", "TypeError"]);
  });

  test("still looks like a built-in and keeps its length", async () => {
    const result = await sandbox.execute(`console.log(JSON.stringify.length, JSON.stringify.name, String(JSON.stringify))`);
    expect(result.logs).toEqual(["3 stringify function stringify() { [native code] }"]);
  });
});
