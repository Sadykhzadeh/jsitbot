import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What structuredClone keeps of an error in Node 26.13.0: the message and the cause only as own data properties.
test("structuredClone reads the message and the cause of an error from own data properties only", async () => {
  const result = await sandbox.execute(`
    const show = (e) => {
      try {
        const c = structuredClone(e);
        const own = Object.getOwnPropertyNames(c).join();
        console.log(own, JSON.stringify(c.message), "cause" in c ? String(c.cause) : "-", Object.getOwnPropertyDescriptor(c, "message")?.enumerable, typeof c.stack);
      } catch (x) { console.log(x.name, x.message) }
    };
    show(new Error());
    show(new Error("m", { cause: undefined }));
    const numeric = new Error("m"); numeric.message = 5; show(numeric);
    const zero = new Error("m"); zero.message = -0; show(zero);
    const nul = new Error("m"); nul.message = null; show(nul);
    const undef = new Error("m"); undef.message = undefined; show(undef);
    const accessorMessage = new Error("m"); Object.defineProperty(accessorMessage, "message", { get() { return "g" } }); show(accessorMessage);
    const accessorCause = new Error("m"); Object.defineProperty(accessorCause, "cause", { get() { return "gc" }, enumerable: true }); show(accessorCause);
    const hiddenCause = new Error("m"); Object.defineProperty(hiddenCause, "cause", { value: 7, enumerable: false }); show(hiddenCause);
    const symbolMessage = new Error("m"); symbolMessage.message = Symbol("s"); show(symbolMessage);
    const noStack = new Error("m"); noStack.stack = 5; show(noStack);
    class A extends Error {}; A.prototype.message = "inherited"; show(new A());
  `);
  expect(result.logs).toEqual([
    'stack "" - undefined string',
    'stack,message,cause "m" undefined false string',
    'stack,message "5" - false string',
    'stack,message "0" - false string',
    'stack,message "null" - false string',
    'stack,message "undefined" - false string',
    'stack "" - undefined string',
    'stack,message "m" - false string',
    'stack,message,cause "m" 7 false string',
    "TypeError Cannot convert a Symbol value to a string",
    'stack,message "m" - false undefined',
    'stack "" - undefined string',
  ]);
}, 30_000);
