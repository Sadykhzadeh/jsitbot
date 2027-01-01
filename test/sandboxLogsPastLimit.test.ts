import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 6_000 });

test("console calls past the log limit cost little more than the call", async () => {
  const result = await sandbox.execute(`for (let i = 0; i < 4_000_000; i++) console.log(i); "done"`);

  expect(result).toMatchObject({ ok: true, result: "done", truncated: true });
  expect(result.logs).toHaveLength(50);
}, 30_000);
