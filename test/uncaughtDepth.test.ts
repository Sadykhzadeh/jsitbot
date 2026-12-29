import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.logs.join("\n") : result.error;
}

// Node 26.13 prints what nothing caught five levels deep, and calls no custom inspector for it.
test("an uncaught value is shown five levels deep, not the three of console.log", async () => {
  expect(await failure(`throw { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } }`)).toBe("Uncaught {\n  a: {\n    b: {\n      c: { d: { e: { f: [Object] } } }\n    }\n  }\n}");
  expect(await failure(`Promise.reject(Object.assign(new Error("m"), { data: { a: { b: { c: {} } } } }))`)).toBe("Error: m {\n  data: { a: { b: { c: {} } } }\n}");
  expect(await failure(`setTimeout(() => { throw { a: { b: { c: { d: {} } } } } })`)).toBe("Uncaught {\n  a: { b: { c: { d: {} } } }\n}");
}, 30_000);

test("a custom inspector is not called for an uncaught value, though console.log calls it", async () => {
  const custom = `const custom = Symbol.for("nodejs.util.inspect.custom"); const x = { [custom]() { return "CUSTOM" } };`;

  expect(await failure(`${custom} throw x`)).toStartWith("Uncaught {\n  Symbol(nodejs.util.inspect.custom): [Function");
  expect(await failure(`${custom} throw Object.assign(new Error("m"), { x })`)).toStartWith("Error: m {\n  x: {\n    Symbol(nodejs.util.inspect.custom): [Function");
  expect(await failure(`${custom} console.log(x); queueMicrotask(() => {})`)).toBe("CUSTOM");
}, 30_000);
