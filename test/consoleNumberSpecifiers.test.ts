import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node 26 converts the argument of %d, %i and %f and lets the failure out of console.log.
test("%d, %i and %f throw for an argument that cannot be turned into a number", async () => {
  const result = await sandbox.execute(`
    const boom = { toString() { throw new RangeError("boom") } };
    for (const format of ["%d", "%i", "%f"]) {
      for (const argument of [[Symbol()], Object.create(null), Object(Symbol()), boom]) {
        try { console.log(format, argument) } catch (e) { console.log(e.name) }
      }
    }
    console.log("%d %i %f", Symbol(), {}, []);
  `);

  expect(result.ok ? result.logs : result.error).toEqual([...Array(3).fill(["TypeError", "TypeError", "TypeError", "RangeError"]).flat(), "NaN NaN NaN"]);
});

// Node 26 formats the arguments of console.trace as console.log does, then writes "Trace: " before them.
test("console.trace fills the specifiers of its first argument", async () => {
  const result = await sandbox.execute(`
    console.trace("%s has %d", "list", "3");
    console.trace("50%", 1);
    try { console.trace("%d", Object.create(null)) } catch (e) { console.log(e.name) }
  `);

  expect(result.ok ? result.logs : result.error).toEqual(["Trace: list has 3", "Trace: 50% 1", "TypeError"]);
});
