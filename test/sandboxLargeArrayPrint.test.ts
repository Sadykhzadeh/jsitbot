import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import { DEFAULT_SANDBOX_OPTIONS } from "../src/services/sandbox/types";
import { measure } from "./helpers/measure";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("printing a long array", () => {
  test("does not walk every element of a million-item array", async () => {
    const { value: result, cpuMs } = await measure(() => sandbox.execute("console.log(new Array(1e6).fill(1)); 1"));

    expect(result.ok).toBe(true);
    expect(result.logs[0]).toMatch(/\n {2}\.\.\. 999900 more items\n\]$/);
    expect(cpuMs).toBeLessThan(DEFAULT_SANDBOX_OPTIONS.timeoutMs);
  });
});
