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
  expect(await failure(`const has = (o, k) => k in o;\nhas(['text'].at(0), 'a')`)).toBe("TypeError: invalid 'in' operand");
});

// Each row is a program and the message Node 26.15 has for it.
const INSTANCEOF: Array<[string, string]> = [
  [`({}) instanceof 5`, "Right-hand side of 'instanceof' is not an object"],
  [`[] instanceof undefined`, "Right-hand side of 'instanceof' is not an object"],
  [`({}) instanceof {}`, "Right-hand side of 'instanceof' is not callable"],
  [`({}) instanceof []`, "Right-hand side of 'instanceof' is not callable"],
  [`new Date() instanceof Math`, "Right-hand side of 'instanceof' is not callable"],
  [`const errors = {};\nnew Error() instanceof errors.NotFound`, "Right-hand side of 'instanceof' is not an object"],
  [`const models = { User: {} };\nif (!({} instanceof models.User)) console.log(1)`, "Right-hand side of 'instanceof' is not callable"],
  [`({}) instanceof (() => {})`, "Function has non-object prototype 'undefined' in instanceof check"],
  [`const make = () => {};\n({}) instanceof make && 1`, "Function has non-object prototype 'undefined' in instanceof check"],
  [`function F() {}\nF.prototype = 5;\n({}) instanceof F`, "Function has non-object prototype '5' in instanceof check"],
];

describe("instanceof says what is wrong with its right side", () => {
  for (const [code, message] of INSTANCEOF) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("keeps the engine's wording for instanceof where the right side is not known", async () => {
  expect(await failure(`const is = (a, B) => a instanceof B;\nis({}, [5].at(0))`)).toBe("TypeError: invalid 'instanceof' right operand");
});
