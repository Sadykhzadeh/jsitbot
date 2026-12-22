import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program that throws and the line Node 26.13.0 printed for it.
const CASES: Array<[string, string]> = [
  [`new ArrayBuffer(-1)`, "RangeError: Invalid array buffer length"],
  [`new ArrayBuffer(2 ** 53)`, "RangeError: Invalid array buffer length"],
  [`new DataView(new ArrayBuffer(2)).getInt32(0)`, "RangeError: Offset is outside the bounds of the DataView"],
  [`new DataView(new ArrayBuffer(2)).getUint8(2)`, "RangeError: Offset is outside the bounds of the DataView"],
  [`new DataView(new ArrayBuffer(2)).setFloat64(0, 1)`, "RangeError: Offset is outside the bounds of the DataView"],
  [`new DataView(new ArrayBuffer(2)).getInt8(-1)`, "RangeError: Offset is outside the bounds of the DataView"],
];

describe("a view or buffer used outside its range", () => {
  test("ends the run with the line Node prints", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });

  test("prints the same line when the error is shown by console.log", async () => {
    const result = await sandbox.execute(`try { new DataView(new ArrayBuffer(1)).getInt16(0) } catch (e) { console.log([e]) }`);
    expect(result.logs).toEqual(["[ [RangeError: Offset is outside the bounds of the DataView] ]"]);
  });

  test("leaves the reads inside the range alone", async () => {
    const result = await sandbox.execute(`const v = new DataView(new ArrayBuffer(4)); v.setInt16(2, -2); console.log(v.getInt16(2), new ArrayBuffer(8).byteLength)`);
    expect(result.logs).toEqual(["-2 8"]);
  });
});
