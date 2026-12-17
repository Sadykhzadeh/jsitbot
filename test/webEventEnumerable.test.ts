import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node lists the members of these classes as enumerable, apart from the ones named here.
test("the members of the event classes are enumerable as in Node", async () => {
  const result = await sandbox.execute(`
    for (const o of [Event.prototype, EventTarget.prototype, CustomEvent.prototype, AbortSignal.prototype, AbortController.prototype, AbortSignal]) {
      console.log(Object.getOwnPropertyNames(o).map((k) => k + (Object.getOwnPropertyDescriptor(o, k).enumerable ? "*" : "")).join(" "));
    }
    const e = new Event("a"); const keys = []; for (const k in e) keys.push(k); console.log(keys.length);
  `);
  expect(result.logs).toEqual([
    "constructor " + "type* target* srcElement* currentTarget* eventPhase* bubbles* cancelable* composed* defaultPrevented* isTrusted* timeStamp* composedPath* preventDefault* stopPropagation* stopImmediatePropagation* cancelBubble* returnValue* initEvent*",
    "constructor addEventListener* removeEventListener* dispatchEvent*",
    "constructor detail*",
    "constructor aborted* reason onabort* throwIfAborted",
    "constructor signal* abort*",
    "length name prototype abort timeout any",
    "18",
  ]);
}, 30_000);
