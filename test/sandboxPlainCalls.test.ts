import { expect, spyOn, test } from "bun:test";

import * as wrapper from "../src/services/sandbox/executionWrapper";
import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("calls that cannot fail do not pay for the wording of their errors", async () => {
  const loaded = spyOn(wrapper, "guestExtra");
  try {
    const code = `console.log((2.5).toFixed(1), (255).toString(16), (5).toString(), (0.5).toString(10), (12).toPrecision(3), (12).toExponential(), "ab".repeat(2), encodeURIComponent("a b"), decodeURI("%41"), JSON.parse('{"a":[1]}'))`;
    expect(await sandbox.execute(code)).toMatchObject({
      ok: true,
      logs: ["2.5 ff 5 0.5 12.0 1.2e+1 abab a%20b A { a: [ 1 ] }"],
    });
    const names = loaded.mock.calls.map(([name]) => name);
    expect(names).not.toContain("ranges");
    expect(names).not.toContain("jsonparse");
  } finally {
    loaded.mockRestore();
  }
}, 10_000);
