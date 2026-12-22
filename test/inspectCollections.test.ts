import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const execution = await sandbox.execute(code);

  return execution.logs.join("\n");
}

// Only the entries that are shown are read; the rest are counted in the
// "more items" line, which uses the size the collection had when it was asked.
describe("a large map or set", () => {
  test("shows the first hundred entries and counts the rest", async () => {
    const out = await logged(`const m = new Map(); for (let i = 0; i < 150; i++) m.set(i, "v" + i); console.log(m)`);
    expect(out.startsWith("Map(150) {\n  0 => 'v0',\n  1 => 'v1',")).toBe(true);
    expect(out.endsWith("  99 => 'v99',\n  ... 50 more items\n}")).toBe(true);
  });

  test("shows the first hundred items of a set and counts the rest", async () => {
    const out = await logged(`const s = new Set(); for (let i = 0; i < 150; i++) s.add(i); console.log(s)`);
    expect(out.startsWith("Set(150) {\n  0,\n  1,\n  2,")).toBe(true);
    expect(out.endsWith("  99,\n  ... 50 more items\n}")).toBe(true);
  });
});
