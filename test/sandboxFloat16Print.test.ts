import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

describe("Float16Array output", () => {
  test("prints as a typed array, as Node 26.13.0 does", async () => {
    const result = await sandbox.execute(`console.log(new Float16Array([1.5, 0.1, 70000]), new Float16Array(0), Object.prototype.toString.call(new Float16Array(1)))`);

    expect(result.logs).toEqual(["Float16Array(3) [ 1.5, 0.0999755859375, Infinity ] Float16Array(0) [] [object Float16Array]"]);
  });
});
