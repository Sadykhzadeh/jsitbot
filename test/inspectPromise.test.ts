import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function printed(code: string): Promise<string> {
  const execution = await sandbox.execute(`console.log(${code})`);
  expect(execution.ok).toBe(true);

  return execution.logs.join("\n");
}

// The expected texts are what Node's util.inspect prints.
describe("a promise that is printed", () => {
  const cases: Array<[string, string, string]> = [
    ["shows the value it was fulfilled with", `Promise.resolve(42)`, "Promise { 42 }"],
    ["says when it is pending", `new Promise(() => {})`, "Promise { <pending> }"],
    ["shows an object value inside", `[Promise.resolve({ a: 1 }), new Promise(() => {})]`, "[ Promise { { a: 1 } }, Promise { <pending> } ]"],
    ["shows an array value", `Promise.resolve([1, 2])`, "Promise { [ 1, 2 ] }"],
    ["shows the reason it was rejected for", `(() => { const p = Promise.reject(1); p.catch(() => {}); return p })()`, "Promise { <rejected> 1 }"],
    ["shows a rejected promise inside an array", `(() => { const p = Promise.reject("x"); p.catch(() => {}); return [p] })()`, "[ Promise { <rejected> 'x' } ]"],
    ["names a subclass", `new (class Foo extends Promise {})(() => {})`, "Foo [Promise] { <pending> }"],
    ["shows the value of a promise that was resolved with a promise", `Promise.resolve(Promise.resolve(1))`, "Promise { 1 }"],
    ["shows a promise held by an object", `({ p: Promise.resolve(1) })`, "{ p: Promise { 1 } }"],
    ["shows properties the program added after the state", `Object.assign(Promise.resolve(1), { x: 1 })`, "Promise { 1, x: 1 }"],
    ["shows added properties of a pending promise, symbols too", `Object.assign(new Promise(() => {}), { a: { b: 1 }, [Symbol("s")]: 2 })`, "Promise { <pending>, a: { b: 1 }, Symbol(s): 2 }"],
  ];

  for (const [name, code, expected] of cases) {
    test(name, async () => {
      expect(await printed(code)).toBe(expected);
    });
  }

  test("is pending until the code has awaited something", async () => {
    const execution = await sandbox.execute(`
      const p = (async () => { await null; return "done" })();
      console.log(p);
      await p;
      console.log(p);
    `);

    expect(execution.logs).toEqual(["Promise { <pending> }", "Promise { 'done' }"]);
  });
});

// How many levels an object holds decides whether it fits on one line, and a promise or a weak
// collection counts as a level of its own, as in Node.
describe("the layout around a promise and a weak collection", () => {
  test("a pending promise after a deep argument stays on one line", async () => {
    const execution = await sandbox.execute(`console.log({ a: { b: { c: { d: 1 } } } }, new Promise(() => {}), { a: { b: { c: { d: 1 } } } }, Promise.resolve(2))`);

    expect(execution.logs).toEqual(["{\n  a: { b: { c: { d: 1 } } }\n} Promise { <pending> } {\n  a: { b: { c: { d: 1 } } }\n} Promise { 2 }"]);
  });

  test("a pending promise three levels down makes the outer object break", async () => {
    const execution = await sandbox.execute(`console.log({ a: { b: { c: new Promise(() => {}) } } }); console.log([[[new Promise(() => {})]]])`);

    expect(execution.logs).toEqual(["{\n  a: { b: { c: Promise { <pending> } } }\n}", "[\n  [ [ Promise { <pending> } ] ]\n]"]);
  });

  test("a weak collection three levels down does the same", async () => {
    const execution = await sandbox.execute(`console.log({ a: { b: { c: new WeakMap() } } }); console.log([[[new WeakSet()]]])`);

    expect(execution.logs).toEqual(["{\n  a: { b: { c: WeakMap { <items unknown> } } }\n}", "[\n  [ [ WeakSet { <items unknown> } ] ]\n]"]);
  });
});

// Node prints a URLSearchParams, a Blob and the like through their own inspect method, which does not
// count as a level of the object that holds them.
describe("the layout around objects that Node prints with their own inspect method", () => {
  test("a URLSearchParams or a Blob three levels down leaves the outer object on one line", async () => {
    const execution = await sandbox.execute(
      `console.log({ a: { b: { c: new URLSearchParams("a=1") } } }); console.log({ a: { b: { c: new Blob(["abc"]) } } }); console.log([[[new URLSearchParams("a=1")]]], { a: { b: { c: new TextEncoder() } } })`,
    );

    expect(execution.logs).toEqual([
      "{ a: { b: { c: URLSearchParams { 'a' => '1' } } } }",
      "{ a: { b: { c: Blob { size: 3, type: '' } } } }",
      "[ [ [ URLSearchParams { 'a' => '1' } ] ] ] { a: { b: { c: { encoding: 'utf-8' } } } }",
    ]);
  });
});
