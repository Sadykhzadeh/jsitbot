import { expect, spyOn, test } from "bun:test";

import * as wrapper from "../src/services/sandbox/executionWrapper";
import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("a program of several statements does not pay for wording the errors of the readings it is not", async () => {
  const loaded = spyOn(wrapper, "guestExtra");
  try {
    for (const code of [`const a = 1; a + 2`, `for (const x of [1]) console.log(x);`, `const a = await 1;\na + 1`]) {
      expect((await sandbox.execute(code)).ok).toBe(true);
    }
    expect(loaded.mock.calls.map(([name]) => name)).not.toContain("nodewording");
  } finally {
    loaded.mockRestore();
  }
});

test("a syntax error in a program of several statements is still reported with its place", async () => {
  expect(await sandbox.execute(`const a = 1;\nconst b = (a +;\nb`)).toMatchObject({
    ok: false,
    error: "SyntaxError: Unexpected token ';'",
    line: 2,
    column: 15,
  });
}, 10_000);
