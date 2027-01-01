import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("a Symbol.toStringTag of its own is shown on a class and on a boxed primitive", async () => {
  const result = await sandbox.execute(`
    class Stack extends Array { static get [Symbol.toStringTag]() { return "Tg" } }
    console.log(Stack);
    class N extends Number { get [Symbol.toStringTag]() { return "Tg" } }
    console.log([new N(3)]);
    for (const value of [new String("ab"), new Boolean(true), Object(10n)]) {
      Object.defineProperty(value, Symbol.toStringTag, { value: "Tg" });
      console.log(value);
    }
    console.log(new Number(1));
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "[class Stack [Tg] extends Array]",
    "[ [Number (N): 3] [Tg] ]",
    "[String: 'ab'] [Tg]",
    "[Boolean: true] [Tg]",
    "[BigInt: 10n] [Tg]",
    "[Number: 1]",
  ]);
});
