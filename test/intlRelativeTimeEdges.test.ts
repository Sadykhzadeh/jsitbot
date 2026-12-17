import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

// Each expected text is what node 24 gives for the same call.
describe("Intl.RelativeTimeFormat values that are not numbers, checked against Node", () => {
  test("a BigInt value is refused, as ToNumber refuses it", async () => {
    expect(await value(`return new Intl.RelativeTimeFormat("en").format(3n, "day")`)).toBe(
      "error: TypeError: Cannot convert a BigInt value to a number",
    );
    expect(await value(`return new Intl.RelativeTimeFormat("ru").formatToParts(3n, "day").length`)).toBe(
      "error: TypeError: Cannot convert a BigInt value to a number",
    );
  });

  test("a Symbol value is refused with Node's wording", async () => {
    expect(await value(`return new Intl.RelativeTimeFormat("ru").format(Symbol(), "day")`)).toBe(
      "error: TypeError: Cannot convert a Symbol value to a number",
    );
    expect(await value(`return new Intl.RelativeTimeFormat("ru").format(Symbol())`)).toBe(
      "error: TypeError: Cannot convert a Symbol value to a number",
    );
  });

  test("a value that is not finite is refused before the unit is read", async () => {
    expect(await value(`return new Intl.RelativeTimeFormat("en").format(NaN, "foo")`)).toBe(
      "error: RangeError: Value need to be finite number for Intl.RelativeTimeFormat.prototype.format()",
    );
    expect(await value(`return new Intl.RelativeTimeFormat("en").format(Infinity, "days")`)).toBe(
      "error: RangeError: Value need to be finite number for Intl.RelativeTimeFormat.prototype.format()",
    );
    expect(await value(`return new Intl.RelativeTimeFormat("en").format()`)).toBe(
      "error: RangeError: Value need to be finite number for Intl.RelativeTimeFormat.prototype.format()",
    );
    expect(await value(`return new Intl.RelativeTimeFormat("en").format(1, "foo")`)).toBe(
      "error: RangeError: Invalid unit argument for Intl.RelativeTimeFormat.prototype.format() 'foo'",
    );
  });
});
