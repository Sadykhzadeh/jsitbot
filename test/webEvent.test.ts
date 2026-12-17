import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 prints for the legacy members of Event and for an event dispatched twice at once.
describe("Event legacy members", () => {
  test("returnValue, cancelBubble and initEvent work as in Node", async () => {
    const result = await sandbox.execute(`
      const t = new EventTarget();
      let e = new Event("a", { cancelable: true });
      console.log(e.returnValue, e.cancelBubble);
      e.returnValue = true; console.log(e.defaultPrevented);
      e.returnValue = false; console.log(e.defaultPrevented, e.returnValue);
      e = new Event("a");
      e.cancelBubble = false; console.log(e.cancelBubble);
      e.cancelBubble = true; console.log(e.cancelBubble);
      e.cancelBubble = false; console.log(e.cancelBubble);
      e = new Event("a"); e.stopPropagation(); console.log(e.cancelBubble);
      e = new Event("a"); t.addEventListener("a", (x) => x.stopImmediatePropagation()); t.dispatchEvent(e); console.log(e.cancelBubble);
      e = new Event("a", { cancelable: true }); e.preventDefault();
      e.initEvent("b", true, false); console.log(e.type, e.bubbles, e.cancelable, e.defaultPrevented, e.returnValue);
      try { e.initEvent() } catch (x) { console.log(x.name, x.code, x.message) }
      const u = new EventTarget();
      u.addEventListener("a", (x) => { x.initEvent("z", true, true); console.log(x.type, x.bubbles) });
      u.dispatchEvent(new Event("a"));
      console.log(Event.prototype.initEvent.length);
    `);
    expect(result.logs).toEqual([
      "true false",
      "false",
      "true false",
      "false",
      "true",
      "true",
      "true",
      "true",
      "b true false false true",
      'TypeError ERR_MISSING_ARGS The "type" argument must be specified',
      "a false",
      "1",
    ]);
  }, 30_000);

  test("the phase constants are on the class and not on an instance", async () => {
    const result = await sandbox.execute(`console.log(Event.NONE, Event.CAPTURING_PHASE, Event.AT_TARGET, Event.BUBBLING_PHASE, new Event("a").NONE, "NONE" in Event.prototype)`);
    expect(result.logs).toEqual(["0 1 2 3 undefined false"]);
  }, 30_000);
});
