import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 does with the objects of the Web classes: most are ordinary objects to it,
// whose own properties are copied, and URL and URLSearchParams have their own refusal.
test("structuredClone copies Event, EventTarget, AbortSignal, TextEncoder and TextDecoder as plain objects", async () => {
  const result = await sandbox.execute(`
    const ev = Object.assign(new Event("a"), { p: 1 });
    const et = Object.assign(new EventTarget(), { q: 2 });
    for (const [name, value] of Object.entries({ ev, et, ce: new CustomEvent("x"), signal: new AbortController().signal, aborted: AbortSignal.abort(), encoder: new TextEncoder(), decoder: new TextDecoder() })) {
      const copy = structuredClone(value);
      console.log(name, Object.prototype.toString.call(copy), JSON.stringify(Object.keys(copy)), Object.getPrototypeOf(copy) === Object.prototype);
    }
  `);
  expect(result.logs).toEqual([
    'ev [object Object] ["p"] true',
    'et [object Object] ["q"] true',
    "ce [object Object] [] true",
    "signal [object Object] [] true",
    "aborted [object Object] [] true",
    "encoder [object Object] [] true",
    "decoder [object Object] [] true",
  ]);
}, 30_000);

test("structuredClone refuses a URL and URLSearchParams with the text Node uses", async () => {
  const result = await sandbox.execute(`
    for (const value of [new URL("http://a"), new URLSearchParams("a=1"), new URL("http://a").searchParams]) {
      try { structuredClone(value) } catch (e) { console.log(e.name, e.code, e.message) }
    }
  `);
  expect(result.logs).toEqual([
    "DataCloneError 25 Cannot clone object of unsupported type.",
    "DataCloneError 25 Cannot clone object of unsupported type.",
    "DataCloneError 25 Cannot clone object of unsupported type.",
  ]);
}, 30_000);
