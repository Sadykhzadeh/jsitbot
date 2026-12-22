import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

const outcome = (tag: string, style: string) =>
  `(() => { try { return new Intl.RelativeTimeFormat("${tag}", { style: "${style}" }).format(-3, "week"); } catch (e) { return e.name; } })()`;

// What Node 24 writes for -3 weeks, where the region writes it as en-US does, and which regions it does not.
describe("Intl.RelativeTimeFormat English regions, by the region that was asked for", () => {
  test("a region that writes the short and narrow styles as en-US does is answered", async () => {
    for (const [tag, short, narrow] of [
      ["en-PH", "3 wk. ago", "3w ago"],
      ["en-JP", "3 wk. ago", "3w ago"],
      ["en-419", "3 wk. ago", "3w ago"],
      ["en-MX", "3 wk. ago", "3w ago"],
    ]) {
      expect(await value(`return [${outcome(tag, "short")}, ${outcome(tag, "narrow")}].join("|")`)).toBe(`${short}|${narrow}`);
    }
  });

  test("a region whose short and narrow styles differ is refused, whichever English tag it is reported as", async () => {
    for (const tag of ["en-SG", "en-001", "en-150", "en-HK", "en-NG", "en-GB"]) {
      expect(await value(`return [${outcome(tag, "short")}, ${outcome(tag, "narrow")}].join("|")`)).toBe("RangeError|RangeError");
    }
  });

  test("a region that writes its numbers with a comma is refused in the long style", async () => {
    for (const tag of ["en-DE", "en-AT", "en-NL", "en-SE", "en-ZA"]) {
      expect(await value(`return ${outcome(tag, "long")}`)).toBe("RangeError");
    }
  });
});
