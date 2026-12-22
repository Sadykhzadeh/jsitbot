import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

// Node lists a tag with a Unicode extension when it lists the tag without it.
describe("supportedLocalesOf with the extensions of a tag, checked against Node", () => {
  test("a tag keeps its extension where the service answers its language", async () => {
    const tags = `["en-US-u-nu-arab", "de-u-nu-arab", "en-GB-u-hc-h12", "ru-u-nu-latn", "en-u-ca-buddhist-nu-thai"]`;
    const all = "en-US-u-nu-arab de-u-nu-arab en-GB-u-hc-h12 ru-u-nu-latn en-u-ca-buddhist-nu-thai";
    const expected: Record<string, string> = {
      NumberFormat: all,
      DateTimeFormat: all,
      RelativeTimeFormat: all,
      // en-GB is refused by this service, and DisplayNames has English only, as the README says.
      ListFormat: "en-US-u-nu-arab de-u-nu-arab ru-u-nu-latn en-u-ca-buddhist-nu-thai",
      DisplayNames: "en-US-u-nu-arab en-GB-u-hc-h12 en-u-ca-buddhist-nu-thai",
    };
    for (const service of Object.keys(expected)) {
      expect(await value(`return Intl.${service}.supportedLocalesOf(${tags}).join(" ")`), service).toBe(expected[service]!);
    }
  });
});
