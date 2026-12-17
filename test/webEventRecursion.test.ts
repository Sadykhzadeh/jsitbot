import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("an event dispatched while it is being dispatched is an Error with ERR_EVENT_RECURSION, as in Node", async () => {
  const result = await sandbox.execute(`
    const t = new EventTarget();
    const e = new Event("a");
    t.addEventListener("a", () => { try { t.dispatchEvent(e) } catch (x) { console.log(x.name, x.code, x.message, x instanceof DOMException) } });
    t.dispatchEvent(e);
  `);
  expect(result.logs).toEqual(['Error ERR_EVENT_RECURSION The event "a" is already being dispatched false']);
}, 30_000);
