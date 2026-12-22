import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node reports the first mistake in a text however deep it is nested.
test("JSON.parse reports a mistake in a deeply nested text as a SyntaxError", async () => {
  const result = await sandbox.execute(`
    const show = (text) => {
      try { JSON.parse(text); console.log("parsed") } catch (e) { console.log(e.name, e.message.slice(0, 70)) }
    };
    for (const depth of [10, 1000, 1500, 5000, 20000]) {
      show("[".repeat(depth) + "x");
      show('{"a":'.repeat(depth) + "x");
      show("[".repeat(depth) + "1" + "]".repeat(depth - 1));
      show("[".repeat(depth) + "1" + "]".repeat(depth) + "]");
      show('{"a":'.repeat(depth) + "1" + "}".repeat(depth - 1) + ",");
    }
  `);
  const lines = result.logs;
  expect(lines).toHaveLength(25);
  for (let i = 0; i < 25; i++) expect(lines[i]).toStartWith("SyntaxError ");
  expect(lines[0]).toBe("SyntaxError Unexpected token 'x', \"[[[[[[[[[[x\" is not valid JSON");
  expect(lines[20]).toStartWith("SyntaxError Unexpected token 'x'");
  expect(lines[23]).toStartWith("SyntaxError Unexpected non-whitespace character after JSON at position 40001");
}, 60_000);
