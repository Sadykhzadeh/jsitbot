import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is what Node 26.13 writes.
describe("the exponent in en-AU, checked against Node 26.13", () => {
  test("is a small e", async () => {
    const result = await sandbox.execute("const o=[]; for (const notation of [\"scientific\",\"engineering\"]) for (const extra of [{},{style:\"percent\"},{style:\"currency\",currency:\"USD\"},{style:\"unit\",unit:\"byte\"},{style:\"unit\",unit:\"byte\",unitDisplay:\"long\"}]) { const f=new Intl.NumberFormat(\"en-AU\",{notation,...extra}); o.push([-123456.7,1,1.5e-7,0,Infinity].map(v=>f.format(v)).join(\" | \")); o.push(f.formatToParts(-1.5e-7).map(p=>p.type+\":\"+p.value).join(\" \")); } o.push((1234567).toLocaleString(\"en-AU\",{notation:\"scientific\"}), 12345n.toLocaleString(\"en-AU\",{notation:\"engineering\"}), (1234567).toLocaleString(\"en-NZ\",{notation:\"scientific\"})); return o.join(\"\\n\");");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "-1.235e5 | 1e0 | 1.5e-7 | 0e0 | ∞",
      "minusSign:- integer:1 decimal:. fraction:5 exponentSeparator:e exponentMinusSign:- exponentInteger:7",
      "-1e7% | 1e2% | 2e-5% | 0e0% | ∞%",
      "minusSign:- integer:2 exponentSeparator:e exponentMinusSign:- exponentInteger:5 percentSign:%",
      "-USD 1.235e5 | USD 1e0 | USD 1.5e-7 | USD 0e0 | USD∞",
      "minusSign:- currency:USD literal:  integer:1 decimal:. fraction:5 exponentSeparator:e exponentMinusSign:- exponentInteger:7",
      "-1.235e5 byte | 1e0 byte | 1.5e-7 byte | 0e0 byte | ∞ byte",
      "minusSign:- integer:1 decimal:. fraction:5 exponentSeparator:e exponentMinusSign:- exponentInteger:7 literal:  unit:byte",
      "-1.235e5 bytes | 1e0 byte | 1.5e-7 bytes | 0e0 bytes | ∞ bytes",
      "minusSign:- integer:1 decimal:. fraction:5 exponentSeparator:e exponentMinusSign:- exponentInteger:7 literal:  unit:bytes",
      "-123.457e3 | 1e0 | 150e-9 | 0e0 | ∞",
      "minusSign:- integer:150 exponentSeparator:e exponentMinusSign:- exponentInteger:9",
      "-12e6% | 100e0% | 15e-6% | 0e0% | ∞%",
      "minusSign:- integer:15 exponentSeparator:e exponentMinusSign:- exponentInteger:6 percentSign:%",
      "-USD 123.457e3 | USD 1e0 | USD 150e-9 | USD 0e0 | USD∞",
      "minusSign:- currency:USD literal:  integer:150 exponentSeparator:e exponentMinusSign:- exponentInteger:9",
      "-123.457e3 byte | 1e0 byte | 150e-9 byte | 0e0 byte | ∞ byte",
      "minusSign:- integer:150 exponentSeparator:e exponentMinusSign:- exponentInteger:9 literal:  unit:byte",
      "-123.457e3 bytes | 1e0 byte | 150e-9 bytes | 0e0 bytes | ∞ bytes",
      "minusSign:- integer:150 exponentSeparator:e exponentMinusSign:- exponentInteger:9 literal:  unit:bytes",
      "1.235e6",
      "12.345e3",
      "1.235E6",
    ]);
  }, 30_000);
});
