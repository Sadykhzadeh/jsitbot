import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function uncaught(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `no error: ${result.result}` : result.error;
}

// Node prints an uncaught error with what console.log would show of it.
test("an uncaught error is printed with its properties, its cause and the errors it holds", async () => {
  expect(await uncaught(`throw Object.assign(new Error("x"), { code: "E1", data: { a: [1] } })`)).toBe("Error: x { code: 'E1', data: { a: [ 1 ] } }");
  expect(await uncaught(`throw new Error("m", { cause: new TypeError("c") })`)).toBe("Error: m { [cause]: [TypeError: c] }");
  expect(await uncaught(`throw new AggregateError([new Error("a"), 2], "agg")`)).toBe("AggregateError: agg { [errors]: [ [Error: a], 2 ] }");
  expect(await uncaught(`await Promise.any([Promise.reject(1)])`)).toBe("AggregateError: All promises were rejected { [errors]: [ 1 ] }");
  expect(await uncaught(`const e = new Error("x"); e.self = e; throw e`)).toBe("<ref *1> Error: x { self: [Circular *1] }");
  expect(await uncaught(`setTimeout(() => { throw Object.assign(new Error("later"), { n: 1 }) }, 0)`)).toBe("Error: later { n: 1 }");
});

test("an error without properties of its own is printed as before", async () => {
  expect(await uncaught(`class V extends Error {} throw new V("bad")`)).toBe("V [Error]: bad");
  expect(await uncaught(`throw Object.create(Error.prototype, { message: { value: "made" } })`)).toBe("Error: made");
  expect(await uncaught(`null.x`)).toBe("TypeError: Cannot read properties of null (reading 'x')");
});

test("an error a microtask throws is printed with its properties", async () => {
  const result = await sandbox.execute(`queueMicrotask(() => { throw Object.assign(new Error("micro"), { n: 1 }) })`);

  expect(result.logs).toEqual(["Uncaught Error: micro { n: 1 }"]);
});

test("a code of the program's own that starts with ERR_ is shown like any other property", async () => {
  expect(await uncaught(`throw Object.assign(new Error("x"), { code: "ERR_MY_APP" })`)).toBe("Error: x { code: 'ERR_MY_APP' }");
  expect(await uncaught(`new URL("nope")`)).toBe("TypeError: Invalid URL");
});

test("an array that an error from a microtask holds is printed with its items", async () => {
  const result = await sandbox.execute(`queueMicrotask(() => { throw Object.assign(new Error("micro"), { list: [1, 2, 3] }) })`);

  expect(result.logs).toEqual(["Uncaught Error: micro { list: [ 1, 2, 3 ] }"]);
});
