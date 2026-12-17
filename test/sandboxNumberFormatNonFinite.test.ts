import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// The options of a number format are checked whatever number it is given, NaN and the
// infinities too. The lines are Node 26.13.0's.
describe("number format options with a number that is not finite", () => {
  test("a minimum above the maximum is refused", async () => {
    const out = await logged(`for (const x of [Infinity, -Infinity, NaN, 1]) { try { console.log(x.toLocaleString("en-US", { maximumFractionDigits: 0, minimumFractionDigits: 2 })) } catch (e) { console.log(e.name, e.message) } }`);
    expect(out).toBe(Array(4).fill("RangeError maximumFractionDigits value is out of range.").join("\n"));
  });

  test("significant digits out of range are refused", async () => {
    const out = await logged(`for (const x of [Infinity, NaN]) { try { console.log(x.toLocaleString("en-US", { maximumSignificantDigits: 0 })) } catch (e) { console.log(e.name, e.message) } }`);
    expect(out).toBe(Array(2).fill("RangeError maximumSignificantDigits value is out of range.").join("\n"));
  });

  test("options that are fine give the text of the number as before", async () => {
    const out = await logged(`console.log(Infinity.toLocaleString("en-US", { maximumFractionDigits: 2 }), (-Infinity).toLocaleString(), NaN.toLocaleString("en-US", { style: "percent" }), Infinity.toLocaleString("en-US", { style: "currency", currency: "USD" }))`);
    expect(out).toBe("∞ -∞ NaN% $∞");
  });
});
