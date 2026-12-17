import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Buffer.from turns an object with a Symbol.toPrimitive method into the bytes of the string it gives, as Node 26.13.0 does.
test("Buffer.from uses the string a Symbol.toPrimitive method returns", async () => {
  const result = await sandbox.execute(`
    const show = (x, ...rest) => { try { console.log(Buffer.from(x, ...rest).toString()) } catch (e) { console.log(e.code) } };
    show({ [Symbol.toPrimitive]() { return "prim" } });
    show({ [Symbol.toPrimitive](hint) { return hint } });
    show({ [Symbol.toPrimitive]() { return "6869" } }, "hex");
    show({ [Symbol.toPrimitive]() { return 5 } });
    show({ valueOf() { return "v" }, [Symbol.toPrimitive]() { return "p" } });
    show(new Date(0).toString().length > 0 ? new Date(0) : 1);
    show({});
  `);
  expect(result.logs.slice(0, 5)).toEqual(["prim", "string", "hi", "ERR_INVALID_ARG_TYPE", "v"]);
  expect(result.logs[5]).toContain("1970");
  expect(result.logs[6]).toBe("ERR_INVALID_ARG_TYPE");
}, 30_000);
