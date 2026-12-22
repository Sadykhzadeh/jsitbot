import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// NaN and the infinities are written as they are before the digits argument is looked at,
// by toPrecision and toExponential but not by toFixed. The lines are Node 26.13.0's.
describe("toPrecision, toExponential and toFixed of a number that is not finite", () => {
  test("toPrecision and toExponential give the text and ignore digits out of range", async () => {
    const out = await logged(`console.log(Infinity.toPrecision(0), NaN.toPrecision(101), (-Infinity).toPrecision(0), Infinity.toExponential(101), NaN.toExponential(-1), (-Infinity).toExponential(500))`);
    expect(out).toBe("Infinity NaN -Infinity Infinity NaN -Infinity");
  });

  test("a number that is finite still gets its range checked", async () => {
    const out = await logged(`for (const f of [() => (1).toPrecision(0), () => (1).toExponential(101), () => (1).toFixed(101), () => Infinity.toFixed(101)]) { try { f() } catch (e) { console.log(e.name, e.message) } }`);
    expect(out).toBe(
      [
        "RangeError toPrecision() argument must be between 1 and 100",
        "RangeError toExponential() argument must be between 0 and 100",
        "RangeError toFixed() digits argument must be between 0 and 100",
        "RangeError toFixed() digits argument must be between 0 and 100",
      ].join("\n"),
    );
  });

  test("the digits are still used for a finite number and left alone when they are not given", async () => {
    const out = await logged(`console.log((123.456).toPrecision(4), (123.456).toExponential(2), Infinity.toPrecision(), NaN.toExponential(), (0).toPrecision(3))`);
    expect(out).toBe("123.5 1.23e+2 Infinity NaN 0.00");
  });
});
