import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node runs the listeners of a signal that is aborted before it aborts the signals made from it with any().
test("a signal made by AbortSignal.any aborts after the listeners of its source have run", async () => {
  const result = await sandbox.execute(`
    const c = new AbortController();
    const d = new AbortController();
    const any = AbortSignal.any([c.signal, d.signal]);
    const outer = AbortSignal.any([any]);
    outer.addEventListener("abort", () => console.log("outer", outer.reason));
    any.addEventListener("abort", () => console.log("any", any.reason));
    c.signal.addEventListener("abort", () => console.log("source second"));
    c.signal.onabort = () => console.log("source onabort");
    c.abort("why");
    d.abort("again");
    console.log(any.aborted, outer.aborted, any.reason);
  `);
  expect(result.logs).toEqual(["source second", "source onabort", "any why", "outer why", "true true why"]);
}, 30_000);
