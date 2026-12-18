import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.logs.join("\n") : `error: ${result.error}`;
}

// The lines are Node 26.13.0's.
describe("printing a detached ArrayBuffer", () => {
  test("shows (detached) and a zero length", async () => {
    expect(await logged("const b = new ArrayBuffer(8); b.transfer(); console.log(b, [b])")).toBe(
      "ArrayBuffer { (detached), [byteLength]: 0 } [ ArrayBuffer { (detached), [byteLength]: 0 } ]",
    );
  });

  test("a DataView over one reports a zero length and no offset", async () => {
    expect(await logged("const b = new ArrayBuffer(8); const d = new DataView(b); b.transfer(); console.log(d)")).toBe(
      "DataView {\n  [byteLength]: 0,\n  [byteOffset]: undefined,\n  [buffer]: ArrayBuffer { (detached), [byteLength]: 0 }\n}",
    );
  });

  test("a live buffer and a view over a shared buffer print as before", async () => {
    expect(await logged("console.log(new ArrayBuffer(2), new DataView(new SharedArrayBuffer(2)))")).toBe(
      "ArrayBuffer { [Uint8Contents]: <00 00>, [byteLength]: 2 } DataView {\n  [byteLength]: 2,\n  [byteOffset]: 0,\n  [buffer]: SharedArrayBuffer { [Uint8Contents]: <00 00>, [byteLength]: 2 }\n}",
    );
  });
});
