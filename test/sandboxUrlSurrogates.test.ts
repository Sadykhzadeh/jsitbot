import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

// A lone surrogate given to a URL setter becomes U+FFFD, as Node 26.13 does it, instead of
// throwing a URIError or being punycoded into a host.
describe("URL setters given a lone surrogate", () => {
  const cases: Array<[string, string]> = [
    ['u.search = "a\\udc00b"', "http://a.com/?a%EF%BF%BDb"],
    ['u.hash = "\\ud800"', "http://a.com/#%EF%BF%BD"],
    ['u.username = "a\\udc00b"', "http://a%EF%BF%BDb@a.com/"],
    ['u.password = "\\ud800"', "http://:%EF%BF%BD@a.com/"],
    ['u.pathname = "\\ud800"', "http://a.com/%EF%BF%BD"],
    ['u.host = "a\\udc00b"', "http://a.com/"],
    ['u.hostname = "a\\udc00b"', "http://a.com/"],
  ];

  for (const [statement, expected] of cases) {
    test(statement, async () => {
      expect(await value(`const u = new URL("http://a.com"); ${statement}; u.href`)).toBe(expected);
    }, 30_000);
  }
});
