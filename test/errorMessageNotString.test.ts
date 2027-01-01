import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints, without the stack frames.
test("an error whose message is not a string shows it as text", async () => {
  const result = await sandbox.execute(`
    class ApiError extends Error {
      constructor(status) { super(); this.name = "ApiError"; this.message = status }
    }
    console.log(new ApiError(404));
    for (const message of [0, false, null, { a: 1 }, [1, 2], 10n, undefined]) {
      const e = new Error("x");
      e.message = message;
      console.log([e]);
    }
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "ApiError: 404",
    "[ [Error: 0] ]",
    "[ [Error: false] ]",
    "[ [Error: null] ]",
    "[ [Error: [object Object]] ]",
    "[ [Error: 1,2] ]",
    "[ [Error: 10] ]",
    "[ [Error] ]",
  ]);
});

test("an uncaught error whose message is a number is shown with it", async () => {
  const result = await sandbox.execute(`const e = new Error(); e.message = 500; throw e`);

  expect(result.ok ? "" : result.error).toBe("Error: 500");
});

test("a message that cannot be turned into text leaves the name alone", async () => {
  const result = await sandbox.execute(`const e = new TypeError("x"); e.message = Symbol("s"); console.log([e])`);

  expect(result.ok ? result.logs : result.error).toEqual(["[ [TypeError] ]"]);
});
