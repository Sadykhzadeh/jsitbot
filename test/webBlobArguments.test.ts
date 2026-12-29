import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The errors Node 26.13.0 gives for what Blob and File are given.
test("Blob and File refuse symbols, bigints and bad options in Node's words", async () => {
  const result = await sandbox.execute(`
    const b = new Blob(["hello"]);
    const tries = [() => new Blob([Symbol("x")]), () => new Blob([], "s"), () => new Blob([], Symbol("x")), () => new Blob([], 5n), () => new Blob([], { type: Symbol("t") }),
      () => new Blob([], { endings: Symbol("e") }), () => new File([], Symbol("n")), () => b.slice(1n), () => b.slice(0, 1n), () => b.slice(Symbol("s")), () => b.slice(0, 1, Symbol("t"))];
    for (const f of tries) { try { f(); console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) } }
    console.log(new File([], "n", { lastModified: NaN }).lastModified, new File([], "n", { lastModified: "abc" }).lastModified, b.slice.length);
  `);
  expect(result.logs).toEqual([
    "TypeError ERR_INVALID_ARG_TYPE Value[0] is a Symbol and cannot be converted to a string.",
    "TypeError ERR_INVALID_ARG_TYPE The \"options\" argument must be a dictionary. Received type string ('s')",
    'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be a dictionary. Received type symbol (Symbol(x))',
    'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be a dictionary. Received type bigint (5n)',
    "TypeError undefined Cannot convert a Symbol value to a string",
    "TypeError undefined Cannot convert a Symbol value to a string",
    "TypeError undefined Cannot convert a Symbol value to a string",
    "TypeError ERR_INVALID_ARG_TYPE start is a BigInt and cannot be converted to a number.",
    "TypeError ERR_INVALID_ARG_TYPE end is a BigInt and cannot be converted to a number.",
    "TypeError ERR_INVALID_ARG_TYPE start is a Symbol and cannot be converted to a number.",
    "TypeError undefined Cannot convert a Symbol value to a string",
    "0 0 0",
  ]);
}, 30_000);

// Blob.slice takes its ends the way Web IDL clamps a number: to the nearest whole one, and to the even one from halfway.
test("Blob.slice rounds a fractional start and end as Node does", async () => {
  const result = await sandbox.execute(`
    const b = new Blob(["abcdefg"]);
    for (const at of [0.5, 1.5, 2.5, 3.5, 2.7, -1.5, -2.5]) console.log(at, await b.slice(at).text(), await b.slice(0, at).text());
    console.log(new File([], "a\\ud800").name === "a\\ufffd");
  `);
  expect(result.logs).toEqual([
    "0.5 abcdefg ",
    "1.5 cdefg ab",
    "2.5 cdefg ab",
    "3.5 efg abcd",
    "2.7 defg abc",
    "-1.5 fg abcde",
    "-2.5 fg abcde",
    "true",
  ]);
}, 30_000);
