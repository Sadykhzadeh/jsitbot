import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node prints a URL through its own inspect method, so the depth starts over inside it.
test("the searchParams of a URL are shown however deep the URL sits within the depth shown", async () => {
  const result = await sandbox.execute(`
    console.log({ a: { b: { u: new URL("http://a.com/?q=1") } } });
    console.log({ a: { b: { c: new URL("http://a.com/?q=1") } } });
  `);

  expect(result.logs[0]).toContain("searchParams: URLSearchParams { 'q' => '1' },");
  expect(result.logs[1]).toContain("searchParams: URLSearchParams { 'q' => '1' },");
});
