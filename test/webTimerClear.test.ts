import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// In Node, clearTimeout takes a Timeout or the number or numeric string it turns into, and
// clearImmediate only an Immediate; neither cancels the other kind, or a Number object.
test("clearTimeout and clearImmediate cancel what Node lets them cancel", async () => {
  const result = await sandbox.execute(`
    const t = setTimeout(() => console.log("A cancelled"), 5); clearTimeout(String(+t));
    const t2 = setTimeout(() => console.log("B cancelled"), 5); clearInterval(+t2);
    const t3 = setInterval(() => console.log("C cancelled"), 5); clearTimeout(t3);
    const t4 = setTimeout(() => console.log("D runs"), 5); clearImmediate(t4);
    const i = setImmediate(() => console.log("E runs")); clearTimeout(i);
    const t5 = setTimeout(() => console.log("F runs"), 5); clearTimeout("0" + +t5);
    const t6 = setTimeout(() => console.log("G runs"), 5); clearTimeout(new Number(+t6));
    const i2 = setImmediate(() => console.log("H cancelled")); clearImmediate(i2);
    console.log("done");
  `);
  expect(result.logs).toEqual(["done", "E runs", "D runs", "F runs", "G runs"]);
}, 30_000);
