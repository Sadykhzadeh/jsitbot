import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("refresh of a timer that was cleared, checked against Node", () => {
  test("a cleared timeout is not armed again by refresh", async () => {
    expect(
      await value(`const seen = []; const t = setTimeout(() => seen.push("fired"), 10); clearTimeout(t); t.refresh(); await new Promise((r) => setTimeout(r, 50)); return seen.join()`),
    ).toBe("");
  });

  test("an interval closed after its third run is not armed again by refresh", async () => {
    expect(
      await value(`const seen = []; const t = setInterval(() => { seen.push("i"); if (seen.length === 3) t.close(); }, 10); await new Promise((r) => setTimeout(r, 100)); t.refresh(); await new Promise((r) => setTimeout(r, 35)); return seen.join()`),
    ).toBe("i,i,i");
  });

  test("an interval that clears itself and then refreshes itself stays cleared", async () => {
    expect(
      await value(`let n = 0; const t = setInterval(() => { n++; clearInterval(t); t.refresh(); }, 5); await new Promise((r) => setTimeout(r, 50)); return n`),
    ).toBe("1");
  });

  test("a timeout that has fired is armed again by refresh", async () => {
    expect(
      await value(`const seen = []; const t = setTimeout(() => seen.push("f"), 10); await new Promise((r) => setTimeout(r, 30)); t.refresh(); await new Promise((r) => setTimeout(r, 50)); return seen.join()`),
    ).toBe("f,f");
  });
});
