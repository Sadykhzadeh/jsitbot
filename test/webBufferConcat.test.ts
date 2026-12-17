import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Buffer.concat checks the length it is given before it looks at the items of the list, as Node 26.13.0 does.
test("Buffer.concat refuses a bad length before a bad item", async () => {
  const result = await sandbox.execute(`
    for (const args of [[["a"], -1], [["a"], 1.5], [["a"], "2"], [[1], NaN], [[null], 100], [["a"], 2], [[], -1], [[Buffer.from("ab")], 1]]) {
      try { console.log(JSON.stringify(Buffer.concat(...args))) } catch (e) { console.log(e.code, e.message) }
    }
  `);
  expect(result.logs).toEqual([
    'ERR_OUT_OF_RANGE The value of "length" is out of range. It must be >= 0 && <= 9007199254740991. Received -1',
    'ERR_OUT_OF_RANGE The value of "length" is out of range. It must be an integer. Received 1.5',
    'ERR_INVALID_ARG_TYPE The "length" argument must be of type number. Received type string (\'2\')',
    'ERR_OUT_OF_RANGE The value of "length" is out of range. It must be an integer. Received NaN',
    'ERR_INVALID_ARG_TYPE The "list[0]" argument must be an instance of Buffer or Uint8Array. Received null',
    'ERR_INVALID_ARG_TYPE The "list[0]" argument must be an instance of Buffer or Uint8Array. Received type string (\'a\')',
    '{"type":"Buffer","data":[]}',
    '{"type":"Buffer","data":[97]}',
  ]);
}, 30_000);
