import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function caught(expression: string): Promise<string> {
  const result = await sandbox.execute(`try { ${expression}; console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) }`);
  return result.logs.join("\n");
}

// The errors Node 26.13.0 throws for the arguments that URL and URLSearchParams are
// not given or are given wrongly.
describe("URL and URLSearchParams arguments, as Node words them", () => {
  const cases: Array<[string, string]> = [
    ["new URL()", 'TypeError ERR_MISSING_ARGS The "url" argument must be specified'],
    ["URL.canParse()", 'TypeError ERR_MISSING_ARGS The "url" argument must be specified'],
    ["URL.parse()", 'TypeError ERR_MISSING_ARGS The "url" argument must be specified'],
    ["new URLSearchParams().get()", 'TypeError ERR_MISSING_ARGS The "name" argument must be specified'],
    ["new URLSearchParams().has()", 'TypeError ERR_MISSING_ARGS The "name" argument must be specified'],
    ["new URLSearchParams().getAll()", 'TypeError ERR_MISSING_ARGS The "name" argument must be specified'],
    ["new URLSearchParams().delete()", 'TypeError ERR_MISSING_ARGS The "name" argument must be specified'],
    ["new URLSearchParams().append('a')", 'TypeError ERR_MISSING_ARGS The "name" and "value" arguments must be specified'],
    ["new URLSearchParams().set('a')", 'TypeError ERR_MISSING_ARGS The "name" and "value" arguments must be specified'],
    ["new URLSearchParams().forEach()", 'TypeError ERR_INVALID_ARG_TYPE The "callback" argument must be of type function. Received undefined'],
    ["new URLSearchParams().forEach(1)", 'TypeError ERR_INVALID_ARG_TYPE The "callback" argument must be of type function. Received type number (1)'],
    ["new URLSearchParams([1])", "TypeError ERR_INVALID_TUPLE Each query pair must be an iterable [name, value] tuple"],
    ["new URLSearchParams([['a']])", "TypeError ERR_INVALID_TUPLE Each query pair must be an iterable [name, value] tuple"],
    ["new URLSearchParams(['ab'])", "TypeError ERR_INVALID_TUPLE Each query pair must be an iterable [name, value] tuple"],
    ["new URLSearchParams([null])", "TypeError ERR_INVALID_TUPLE Each query pair must be an iterable [name, value] tuple"],
    ["new URLSearchParams([{ 0: 1, 1: 2, length: 2 }])", "TypeError ERR_INVALID_TUPLE Each query pair must be an iterable [name, value] tuple"],
    ["new URLSearchParams([new String('ab')])", "no error"],
    ["URL.canParse(undefined)", "no error"],
    ["new URL(undefined)", "TypeError ERR_INVALID_URL Invalid URL"],
  ];

  for (const [expression, expected] of cases) {
    test(expression, async () => {
      expect(await caught(expression)).toBe(expected);
    });
  }
});

describe("Node 26.13 refusals", () => {
  test("a symbol key of the init object and globalThis in structuredClone", async () => {
    const out = await sandbox.execute(`const r = [];
for (const f of [() => new URLSearchParams({ [Symbol("s")]: 1, a: 2 }), () => structuredClone(globalThis), () => structuredClone({ a: globalThis })]) { try { f(); r.push("ok"); } catch (e) { r.push(e.name); } }
const o = { a: 1 }; Object.defineProperty(o, Symbol("h"), { value: 1 });
r.push(String(new URLSearchParams(o)));
r.join();`);
    expect(out.ok ? out.result : out.error).toBe("TypeError,DataCloneError,DataCloneError,a=1");
  }, 30_000);
});
