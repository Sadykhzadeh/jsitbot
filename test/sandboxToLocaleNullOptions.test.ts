import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

const attempt = (call: string) => `try { return String(${call}); } catch (error) { return error.name + ": " + error.message; }`;

describe("null options to the toLocale methods, checked against Node", () => {
  const cases: [string, string][] = [
    ['(1).toLocaleString("en", null)', "TypeError: Number.prototype.toLocaleString called on null or undefined"],
    ["(1).toLocaleString(undefined, null)", "TypeError: Number.prototype.toLocaleString called on null or undefined"],
    ['(1n).toLocaleString("en", null)', "TypeError: BigInt.prototype.toLocaleString called on null or undefined"],
    ['[1, 2].toLocaleString("en", null)', "TypeError: Number.prototype.toLocaleString called on null or undefined"],
    ['new Date(0).toLocaleString("en", null)', "TypeError: Date.prototype.toLocaleString called on null or undefined"],
    ['new Date(0).toLocaleDateString("en", null)', "TypeError: Date.prototype.toLocaleDateString called on null or undefined"],
    ['new Date(0).toLocaleTimeString("de", null)', "TypeError: Date.prototype.toLocaleTimeString called on null or undefined"],
    ['new Date(NaN).toLocaleString("en", null)', "Invalid Date"],
  ];

  for (const [call, expected] of cases) {
    test(call, async () => {
      expect(await value(attempt(call))).toBe(expected);
    });
  }
});
