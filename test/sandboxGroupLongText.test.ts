import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 5_000 });

test("long texts logged inside a group are indented only as far as they are shown", async () => {
  const code = `const text = "a\\n".repeat(500_000); console.group(); for (let i = 0; i < 30; i++) console.log(text);`;
  const result = await sandbox.execute(code);

  expect(result).toMatchObject({ ok: true, truncated: true });
  expect(result.logs).toHaveLength(30);
  expect(result.logs[0]).toBe(`${"  a\n".repeat(500).slice(0, 1997)}...`);
}, 30_000);
