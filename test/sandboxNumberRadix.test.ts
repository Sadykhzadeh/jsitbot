import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// The engine ends the fraction of a number in a radix such as 3, 7 or 36 one digit off
// (and sometimes one digit longer). The expected lines are what Node 26.13.0 printed.
describe("Number.prototype.toString with a radix, for a number with a fraction", () => {
  test("gives the digits Node gives", async () => {
    const out = await logged(`console.log((0.3).toString(36), (0.2).toString(3), (0.1 + 0.2).toString(7), Math.E.toString(7), (255.5).toString(3), (0.5).toString(3), (0.25).toString(3), (0.2).toString(36))`);
    expect(out).toBe("0.asssssssssp 0.01210121012101210121012101210121021 0.2046204620462046206 2.501241065422650434 100110.11111111111111111111111111112 0.1111111111111111111111111111111112 0.0202020202020202020202020202020202 0.77777777778");
  });

  test("keeps the sign and works on a Number object", async () => {
    const out = await logged(`console.log((-0.3).toString(36), new Number(0.3).toString(36), (0.3).toString("36"))`);
    expect(out).toBe("-0.asssssssssp 0.asssssssssp 0.asssssssssp");
  });

  test("leaves the radixes the engine has right, and whole numbers, as they were", async () => {
    const out = await logged(`console.log((0.1).toString(2), (0.5).toString(16), (255).toString(16), (-255.5).toString(2), (0.75).toString(8), (1e21).toString(2), NaN.toString(3), (-Infinity).toString(36), (0).toString(3))`);
    expect(out).toBe("0.0001100110011001100110011001100110011001100110011001101 0.8 ff -11111111.1 0.6 1101100011010111001001101011011100010111011110101000000000000000000000 NaN -Infinity 0");
  });

  test("still refuses a radix out of range with Node's words", async () => {
    const out = await logged(`try { (0.5).toString(37) } catch (e) { console.log(e.name, e.message) }`);
    expect(out).toBe("RangeError toString() radix argument must be between 2 and 36");
  });
});
