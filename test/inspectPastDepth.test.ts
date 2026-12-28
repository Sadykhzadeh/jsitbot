import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node prints for a value one level below the depth it shows.
async function deep(values: string[]): Promise<string[]> {
  const result = await sandbox.execute(`
    for (const value of [${values.join(", ")}]) console.log({ a: { b: { c: { value } } } });
  `);

  return result.logs.map((line) => /value:\s+([\s\S]*?)\s+\}\s*\}\s*\}\s*\}$/.exec(line)?.[1] ?? line);
}

test("an error or a boxed primitive with properties is only named past the depth shown", async () => {
  expect(
    await deep([
      `Object.assign(new TypeError("t"), { code: 1 })`,
      `new (class MyError extends Error {})("m", { cause: 1 })`,
      `new AggregateError([1], "several")`,
      `Object.assign(new Number(1), { p: 1 })`,
      `Object.assign(new String("ab"), { p: 1 })`,
      `Object.assign(Object(Symbol("s")), { p: 1 })`,
      `new String("ab")`,
      `new Error("plain")`,
    ]),
  ).toEqual(["[TypeError]", "[MyError]", "[AggregateError]", "[Number]", "[String]", "[Symbol]", "[String: 'ab']", "[Error: plain]"]);
});

test("a web object is not opened past the depth shown", async () => {
  expect(
    await deep([
      `new URL("http://a/")`,
      `new URLSearchParams("a=1")`,
      `new URLSearchParams("a=1").entries()`,
      `new AbortController()`,
      `new AbortController().signal`,
      `new Event("x")`,
      `new CustomEvent("y")`,
      `new (class Ping extends Event {})("z")`,
      `new Blob([])`,
      `new File([], "f")`,
      `new TextEncoder()`,
      `new TextDecoder()`,
      `new Map([[1, 2]]).entries()`,
      `new Set().values()`,
    ]),
  ).toEqual([
    "URL {}",
    "[Object]",
    "[Object]",
    "AbortController {}",
    "[AbortSignal]",
    "Event",
    "CustomEvent",
    "Ping",
    "[Blob]",
    "[File]",
    "TextEncoder {}",
    "[TextDecoder]",
    "[Object [Map Iterator]]",
    "[Object [Set Iterator]]",
  ]);
});

test("an error whose message has two lines keeps its properties on lines of their own", async () => {
  const result = await sandbox.execute(`console.log([Object.assign(new Error("two\\nlines"), { code: 1 })])`);

  expect(result.logs).toEqual(["[\n  [Error: two\n  lines] {\n    code: 1\n  }\n]"]);
});
