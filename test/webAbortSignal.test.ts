import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The errors Node 26.13.0 throws for what AbortSignal.timeout and AbortSignal.any are given.
describe("AbortSignal.timeout and AbortSignal.any arguments, as Node words them", () => {
  const cases: Array<[string, string]> = [
    ["AbortSignal.timeout()", "TypeError ERR_INVALID_ARG_TYPE The \"delay\" argument must be of type number. Received undefined"],
    ["AbortSignal.timeout('5')", "TypeError ERR_INVALID_ARG_TYPE The \"delay\" argument must be of type number. Received type string ('5')"],
    ["AbortSignal.timeout(null)", "TypeError ERR_INVALID_ARG_TYPE The \"delay\" argument must be of type number. Received null"],
    ["AbortSignal.timeout(1.5)", "RangeError ERR_OUT_OF_RANGE The value of \"delay\" is out of range. It must be an integer. Received 1.5"],
    ["AbortSignal.timeout(NaN)", "RangeError ERR_OUT_OF_RANGE The value of \"delay\" is out of range. It must be an integer. Received NaN"],
    ["AbortSignal.timeout(Infinity)", "RangeError ERR_OUT_OF_RANGE The value of \"delay\" is out of range. It must be an integer. Received Infinity"],
    ["AbortSignal.timeout(-1)", "RangeError ERR_OUT_OF_RANGE The value of \"delay\" is out of range. It must be >= 0 && <= 4294967295. Received -1"],
    ["AbortSignal.timeout(2 ** 32)", "RangeError ERR_OUT_OF_RANGE The value of \"delay\" is out of range. It must be >= 0 && <= 4294967295. Received 4294967296"],
    ["AbortSignal.timeout(2 ** 33)", "RangeError ERR_OUT_OF_RANGE The value of \"delay\" is out of range. It must be >= 0 && <= 4294967295. Received 8_589_934_592"],
    ["AbortSignal.any()", "TypeError ERR_INVALID_ARG_TYPE signals cannot be converted to sequence."],
    ["AbortSignal.any(null)", "TypeError ERR_INVALID_ARG_TYPE signals cannot be converted to sequence."],
    ["AbortSignal.any('a')", "TypeError ERR_INVALID_ARG_TYPE signals cannot be converted to sequence."],
    ["AbortSignal.any({})", "TypeError ERR_INVALID_ARG_TYPE signals cannot be converted to sequence."],
    ["AbortSignal.any([1])", "TypeError ERR_INVALID_ARG_TYPE signals[0] is not of type AbortSignal."],
    ["AbortSignal.any([AbortSignal.abort(), new EventTarget()])", "TypeError ERR_INVALID_ARG_TYPE signals[1] is not of type AbortSignal."],
    ["AbortSignal.any(new Set([AbortSignal.abort()]))", "no error"],
  ];

  test("every case gives the error name, code and message of Node", async () => {
    const program = cases.map(([expression]) => `try { ${expression}; console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) }`).join("\n");
    const result = await sandbox.execute(program);
    expect(result.logs).toEqual(cases.map(([, expected]) => expected));
  }, 30_000);
});
