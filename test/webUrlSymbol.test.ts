import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// A symbol is not turned into text by URL and URLSearchParams, as in Node 26.13.0.
test("URL and URLSearchParams throw for a symbol where they take text", async () => {
  const expressions = [
    "new URL(Symbol())",
    "new URL('http://a', Symbol())",
    "URL.parse(Symbol())",
    "URL.canParse(Symbol())",
    "new URLSearchParams(Symbol())",
    "new URLSearchParams([[Symbol(), '1']])",
    "new URLSearchParams({ a: Symbol() })",
    "new URLSearchParams().append('a', Symbol())",
    "new URLSearchParams().append(Symbol(), 'a')",
    "new URLSearchParams().set('a', Symbol())",
    "new URLSearchParams().get(Symbol())",
    "new URLSearchParams().getAll(Symbol())",
    "new URLSearchParams().has('a', Symbol())",
    "new URLSearchParams().delete('a', Symbol())",
    "new URL('http://a').hash = Symbol()",
    "new URL('http://a').search = Symbol()",
    "new URL('http://a').pathname = Symbol()",
    "new URL('http://a').username = Symbol()",
    "new URL('http://a').password = Symbol()",
    "new URL('http://a').host = Symbol()",
    "new URL('http://a').href = Symbol()",
    "new URL('http://a').hostname = Symbol()",
    "new URL('http://a').port = Symbol()",
    "new URL('http://a').protocol = Symbol()",
  ];
  const program = expressions.map((x) => `try { ${x}; console.log("no error") } catch (e) { console.log(e.name, e.message) }`).join("\n");
  const result = await sandbox.execute(program);
  expect(result.logs).toEqual(expressions.map(() => "TypeError Cannot convert a Symbol value to a string"));
}, 30_000);
