import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("a SuppressedError shows the error and the one it suppressed", async () => {
  const result = await sandbox.execute(`
    console.log([new SuppressedError(1, 2, "m")]);
    const fail = (name) => ({ [Symbol.dispose]() { throw new Error(name) } });
    try { using a = fail("a"), b = fail("b") } catch (e) { console.log(e) }
  `);

  expect(result.logs).toEqual([
    "[ [SuppressedError: m] { [error]: 1, [suppressed]: 2 } ]",
    "SuppressedError: An error was suppressed during disposal {\n  [error]: [Error: a],\n  [suppressed]: [Error: b]\n}",
  ]);
});

test("an uncaught SuppressedError shows them too", async () => {
  const result = await sandbox.execute(`throw new SuppressedError(1, 2, "m")`);

  expect(result.ok ? "" : result.error).toBe("SuppressedError: m { [error]: 1, [suppressed]: 2 }");
});
