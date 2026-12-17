import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("indexes set on Object.prototype are not read as the locales or options of localeCompare", async () => {
  const result = await sandbox.execute(`
    Object.defineProperty(Object.prototype, "1", { value: "7", configurable: true, writable: true });
    Object.defineProperty(Object.prototype, "2", { value: { numeric: true }, configurable: true, writable: true });
    return ["a".localeCompare("b"), "10".localeCompare("9"), ["10", "9"].sort((x, y) => x.localeCompare(y)).join()].join(" | ");
  `);
  expect(result.ok ? result.result : result.error).toBe("-1 | -1 | 10,9");
});
