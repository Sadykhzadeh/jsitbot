import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("fields a program puts on Object.prototype do not change how a web object is printed", async () => {
  const result = await sandbox.execute(`
    Object.assign(Object.prototype, { text: "t", name: "n", list: true, map: true, restart: true });
    console.log(new EventTarget(), new AbortController(), new URLSearchParams("a=1"), new Blob());
  `);

  expect(result.logs).toEqual(["EventTarget {} AbortController { signal: AbortSignal { aborted: false } } URLSearchParams { 'a' => '1' } Blob { size: 0, type: '' }"]);
});
