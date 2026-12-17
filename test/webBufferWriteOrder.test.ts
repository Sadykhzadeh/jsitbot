import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

test("Buffer write checks the offset, the length and the encoding before it looks at the type of the text", async () => {
  const result = await sandbox.execute(`
    for (const args of [[undefined, -1], [undefined, 100], [undefined, NaN], [5, "bad"], [undefined, 0, "bad"], [{}, 0, 2, "utf8"], [undefined]]) {
      try { Buffer.alloc(8).write(...args); console.log("no error") } catch (e) { console.log(e.code, e.message) }
    }
  `);
  expect(result.logs).toEqual([
    'ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 && <= 8. Received -1',
    'ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 && <= 8. Received 100',
    'ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be an integer. Received NaN',
    "ERR_UNKNOWN_ENCODING Unknown encoding: bad",
    "ERR_UNKNOWN_ENCODING Unknown encoding: bad",
    "ERR_INVALID_ARG_TYPE argument must be a string",
    "ERR_INVALID_ARG_TYPE argument must be a string",
  ]);
}, 30_000);
