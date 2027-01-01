import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("with hidden properties shown, a tag the object lists itself is not written in front of it too", async () => {
  const result = await sandbox.execute(`
    const own = Object.defineProperty({ a: 1 }, Symbol.toStringTag, { value: "Own" });
    console.dir(own, { showHidden: true });
    console.log(own);
    console.log("%o", JSON);
    console.dir(Object.create({ [Symbol.toStringTag]: "Inherited" }), { showHidden: true });
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "{ a: 1, [Symbol(Symbol.toStringTag)]: 'Own' }",
    "Object [Own] { a: 1 }",
    "{\n  [parse]: [Function: parse] { [length]: 2, [name]: 'parse' },\n  [stringify]: [Function: stringify] { [length]: 3, [name]: 'stringify' },\n  [rawJSON]: [Function: rawJSON] { [length]: 1, [name]: 'rawJSON' },\n  [isRawJSON]: [Function: isRawJSON] { [length]: 1, [name]: 'isRawJSON' },\n  [Symbol(Symbol.toStringTag)]: 'JSON'\n}",
    "Object [Inherited] { Symbol(Symbol.toStringTag): 'Inherited' }",
  ]);
});
