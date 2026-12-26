import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const READ_ONLY: Array<[string, string]> = [
  [`"use strict"; const o = Object.freeze({ x: 1 }); o.x = 2; const x = 1`, "Cannot assign to read only property 'x' of object '#<Object>'"],
  [`"use strict"; const o = Object.freeze({ x: 1 }); o.x = 2 // x = 3`, "Cannot assign to read only property 'x' of object '#<Object>'"],
  [`"use strict"; const o = Object.freeze({ a: 'x' }); o['a'] = 'y'`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; const list = Object.freeze([1]);\nlist[0] = 5`, "Cannot assign to read only property '0' of object '[object Array]'"],
  [`"use strict"; const list = Object.freeze([1, 2]);\nfor (let i = 0; i < 2; i++) list[i] = 5`, "Cannot assign to read only property '0' of object '[object Array]'"],
  [`"use strict"; const list = Object.freeze([1]);\nlist.length = 0`, "Cannot assign to read only property 'length' of object '[object Array]'"],
  [`"use strict"; const o = Object.freeze({ a: 1 });\n--o.a`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; const o = Object.freeze({ a: 1 }), p = { q: { a: 2 } };\no.a = p.q.b || 5`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; const o = Object.freeze({ a: 1 }), p = { a: 2 };\no.a = p.a`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; const o = Object.freeze({ a: 1 });\n[o.a] = [5]`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; const o = { in: Object.freeze({ b: 1 }) };\no.in.b = 5`, "Cannot assign to read only property 'b' of object '#<Object>'"],
  [`"use strict"; const run = () => {\n  const o = Object.freeze({ a: 1 });\n  o.a = 2;\n};\nrun()`, "Cannot assign to read only property 'a' of object '#<Object>'"],
  [`"use strict"; Math.PI = 3`, "Cannot assign to read only property 'PI' of object '#<Object>'"],
  [`"use strict"; undefined = 3`, "Cannot assign to read only property 'undefined' of object '#<Object>'"],
  [`"use strict"; class K {}\nK.name = 'x'`, "Cannot assign to read only property 'name' of function 'class K {}'"],
  [`"use strict"; 'abc'.length = 1`, "Cannot assign to read only property 'length' of string 'abc'"],
  // Constants.
  [`const c = 1; const s = 'c'; c = 2`, "Assignment to constant variable."],
  [`const c = 1;\nfor (c of [1]) {}`, "Assignment to constant variable."],
  [`const c = 1;\n[c] = [2]`, "Assignment to constant variable."],
  [`const c = 1; const o = { c: 2 }; o.c = 3; c = o.c`, "Assignment to constant variable."],
  [`"use strict"; const f = function g() { g = 1 };\nf()`, "Assignment to constant variable."],
  [`class A { static { A = 1 } }`, "Assignment to constant variable."],
];

describe("a write to what cannot be written is worded as Node words it", () => {
  for (const [code, message] of READ_ONLY) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("a built-in is named the way the program sees it, without the body it is written with", async () => {
  const head = "TypeError: Cannot assign to read only property 'name' of function ";
  expect(await failure(`"use strict"; Math.max.name = "x"`)).toBe(`${head}'function max() { [native code] }'`);
  expect(await failure(`"use strict"; JSON.parse.name = "x"`)).toBe(`${head}'function parse() { [native code] }'`);
  expect(await failure(`"use strict"; console.log.name = "x"`)).toBe(`${head}'function () { [native code] }'`);
  expect(await failure(`"use strict"; const own = (a) => a + 1;\nown.name = "x"`)).toBe(`${head}'(a) => a + 1'`);
});

test("keeps the engine's wording where the program does not show the object", async () => {
  expect(await failure(`"use strict"; const f = (o) => { o.a = 2 };\nf([Object.freeze({ a: 1 })].at(0))`)).toBe("TypeError: 'a' is read-only");
  expect(await failure(`"use strict"; const f = (o) => { o.a = 2 };\nconst o = [];\nf([Object.freeze({ a: 1 })].at(0))`)).toBe("TypeError: 'a' is read-only");
});

test("Object.assign and setPrototypeOf name the object that they could not change", async () => {
  expect(await failure(`const defaults = Object.freeze({ a: 1 });\nObject.assign(defaults, { a: 2 })`)).toBe("TypeError: Cannot assign to read only property 'a' of object '#<Object>'");
  expect(await failure(`const o = Object.freeze({});\nObject.setPrototypeOf(o, {})`)).toBe("TypeError: #<Object> is not extensible");
  expect(await failure(`Object.setPrototypeOf(Object.preventExtensions([]), null)`)).toBe("TypeError: [object Array] is not extensible");
});
