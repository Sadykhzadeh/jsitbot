import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node walks the listeners of an event as they are while it runs: one added by a listener that is not
// the last one is run in the same dispatch, and one added by the last listener waits for the next.
test("listeners added during a dispatch are run when they come after the listener that is running", async () => {
  const result = await sandbox.execute(`
    const run = (setup) => { const t = new EventTarget(); const out = []; setup(t, out); t.dispatchEvent(new Event("a")); const first = out.join(); out.length = 0; t.dispatchEvent(new Event("a")); console.log(first + " | " + out.join()); };
    run((t, o) => { t.addEventListener("a", () => { o.push("l1"); t.addEventListener("a", () => o.push("late")) }); t.addEventListener("a", () => o.push("l2")) });
    run((t, o) => { t.addEventListener("a", () => o.push("l1")); t.addEventListener("a", () => { o.push("l2"); t.addEventListener("a", () => o.push("late")) }) });
    run((t, o) => { const l3 = () => o.push("l3"); t.addEventListener("a", () => { o.push("l1"); t.removeEventListener("a", l3) }); t.addEventListener("a", () => o.push("l2")); t.addEventListener("a", l3) });
    run((t, o) => { let n = 0; const h = () => { o.push("h" + ++n); if (n < 4) t.addEventListener("a", h, { once: true }) }; t.addEventListener("a", h, { once: true }); t.addEventListener("a", () => o.push("other")) });
    run((t, o) => { t.addEventListener("a", (e) => { o.push("s1"); e.stopImmediatePropagation(); t.addEventListener("a", () => o.push("late")) }); t.addEventListener("a", () => o.push("s2")) });
  `);
  expect(result.logs).toEqual([
    "l1,l2,late | l1,l2,late,late",
    "l1,l2 | l1,l2,late,late",
    "l1,l2 | l1,l2",
    "h1,other,h2 | other,h3",
    "s1 | s1",
  ]);
}, 30_000);
