import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 does with a size, an offset or a byte length that is not a whole number.
test("Buffer.alloc fills a buffer of a fractional size", async () => {
  const result = await sandbox.execute(`
    for (const size of [0.5, 1.5, 2.7]) console.log(Buffer.alloc(size, "a"));
  `);
  expect(result.logs).toEqual(["<Buffer >", "<Buffer 61>", "<Buffer 61 61>"]);
}, 30_000);

test("the range errors of write and of the reads by byte length name the same rule as Node", async () => {
  const result = await sandbox.execute(`
    const b = Buffer.alloc(8);
    for (const f of [() => b.write("a", Infinity), () => b.write("a", 0, Infinity), () => b.readUIntBE(0, Infinity), () => b.readUIntBE(0, -(2 ** 47) - 1), () => b.writeUIntLE(1, 0, 1.5)]) {
      try { f() } catch (e) { console.log(e.code, e.message) }
    }
  `);
  expect(result.logs).toEqual([
    'ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be an integer. Received Infinity',
    'ERR_OUT_OF_RANGE The value of "length" is out of range. It must be an integer. Received Infinity',
    'ERR_OUT_OF_RANGE The value of "byteLength" is out of range. It must be >= 1 and <= 6. Received Infinity',
    'ERR_OUT_OF_RANGE The value of "byteLength" is out of range. It must be >= 1 and <= 6. Received -140_737_488_355_329',
    'ERR_OUT_OF_RANGE The value of "byteLength" is out of range. It must be an integer. Received 1.5',
  ]);
}, 30_000);
