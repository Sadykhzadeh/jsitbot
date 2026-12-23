import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says after "Cannot use 'in' operator to search for".
const IN: Array<[string, string]> = [
  [`'a' in 'b'`, "'a' in b"],
  [`5 in 'abc'`, "'5' in abc"],
  [`'a' in null`, "'a' in null"],
  [`'a' in undefined`, "'a' in undefined"],
  [`'a' in true`, "'a' in true"],
  [`Symbol.iterator in 'abc'`, "'Symbol(Symbol.iterator)' in abc"],
  [`const key = 'id', text = '{}';\nkey in text`, "'id' in {}"],
  [`const o = { a: 'x' };\nif ('b' in o.a) console.log(1)`, "'b' in x"],
  [`const o = {};\nconst has = 'b' in o.a && true`, "'b' in undefined"],
];

describe("in on something that is no object says the key and what it was looked for in", () => {
  for (const [code, message] of IN) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Cannot use 'in' operator to search for ${message}`);
    });
  }
});

test("keeps the engine's wording for in where an operand is not known", async () => {
  expect(await failure(`const f = () => 'text';\n'a' in f()`)).toBe("TypeError: invalid 'in' operand");
  expect(await failure(`const s = 'text';\n'a' + s in s`)).toBe("TypeError: invalid 'in' operand");
  expect(await failure(`const has = (o, k) => k in o;\nhas('text', 'a')`)).toBe("TypeError: invalid 'in' operand");
});
