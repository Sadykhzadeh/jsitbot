import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

// What Node 26.13 writes: a sign and a symbol that both ends share are written once.
describe("number ranges whose ends share a sign or a symbol", () => {
  const cases: Array<[string, string, string]> = [
    ["en-US", '{ style: "currency", currency: "USD" }', "-$2.00–1.00 | $1.00 – $2.00 | $1.00 – -$1.00"],
    ["en-GB", '{ style: "currency", currency: "USD" }', "-US$2.00–1.00 | US$1.00–2.00 | US$1.00 – -US$1.00"],
    ["en-US", '{ style: "currency", currency: "CHF" }', "-CHF\u00a02.00–1.00 | CHF\u00a01.00–2.00 | CHF\u00a01.00 – -CHF\u00a01.00"],
    ["en-US", '{ style: "percent" }', "-200–100% | 100% – 200% | 100% – -100%"],
    ["en-US", '{ style: "percent", signDisplay: "always" }', "-200–100% | +100–200% | +100% – -100%"],
    ["en-US", '{ notation: "compact" }', "-2 – -1 | 1–2 | 1–-1"],
    ["en-US", '{ style: "percent", notation: "compact" }', "-200 – -100% | 100–200% | 100–-100%"],
  ];

  for (const [tag, options, expected] of cases) {
    test(`${tag} ${options}`, async () => {
      const got = await value(`const f = new Intl.NumberFormat("${tag}", ${options}); [f.formatRange(-2, -1), f.formatRange(1, 2), f.formatRange(1, -1)].join(" | ")`);
      expect(got).toBe(expected);
    }, 30_000);
  }

  test("compact numbers below zero, and the parts", async () => {
    expect(await value(`new Intl.NumberFormat("en-US", { notation: "compact" }).formatRange(-2000, -1000)`)).toBe("-2–1K");
    expect(
      await value(`new Intl.NumberFormat("en-US", { style: "percent" }).formatRangeToParts(-2, -1).map((p) => p.type + ":" + p.value + ":" + p.source).join(" ")`),
    ).toBe("minusSign:-:shared integer:200:startRange literal:–:shared integer:100:endRange percentSign:%:shared");
  }, 30_000);
});

// Node 26.13 writes "~" only when both ends are on the same side of zero.
test("a range across zero with the sign left out", async () => {
  expect(
    await value(`const f = new Intl.NumberFormat("en-US", { signDisplay: "never", style: "percent" });
      [[-1, 1], [1, -1], [-0.0001, 0], [-1, -1], [0, -0], [-0, -0.0001]].map(([a, b]) => f.formatRange(a, b)).join(" | ")`),
  ).toBe("100% – 100% | 100% – 100% | 0% – 0% | ~100% | ~0% | ~0%");
}, 30_000);
