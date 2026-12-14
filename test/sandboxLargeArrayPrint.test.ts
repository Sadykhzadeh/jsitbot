import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

describe("printing a long array", () => {
  test("does not walk every element of a million-item array before the time limit", async () => {
    const result = await sandbox.execute("console.log(new Array(1e6).fill(1)); 1");

    expect(result.ok).toBe(true);
    expect(result.logs[0]).toMatch(/\n {2}\.\.\. 999900 more items\n\]$/);
  });
});
