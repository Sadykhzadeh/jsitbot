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

// The characters the host-name mapping of Node 26.13 drops, and the host a name made only of them gives.
describe("URL host names with ignored characters", () => {
  const cases: Array<[string, string]> = [
    ["http://a\\u00ADb/", "http://ab/"],
    ["http://a\\uFEFF.com/", "http://a.com/"],
    ["http://a\\u200Bb.c/", "http://ab.c/"],
    ["http://a\\u2060b/", "http://ab/"],
    ["http://a\\ufe0fb/", "http://ab/"],
    ["http://a\\u3164b/", "http://ab/"],
    ["http://\\u00AD.com/", "http://.com/"],
    ["http://\\u00AD/", "ERR_INVALID_URL"],
    ["http://\\uFEFF/", "ERR_INVALID_URL"],
    ["http://\\u200B/", "ERR_INVALID_URL"],
  ];

  for (const [input, expected] of cases) {
    test(input, async () => {
      expect(await value(`try { new URL("${input}").href } catch (e) { e.code }`)).toBe(expected);
    }, 30_000);
  }

  test("a host setter given only ignored characters leaves the host as it was", async () => {
    expect(await value('const u = new URL("http://a.com"); u.host = "\\uFEFF"; u.hostname = "\\u00AD"; u.href')).toBe("http://a.com/");
  }, 30_000);
});

// Node 26.13: a pathname set to nothing on a URL that has no host is still "/".
describe("URL pathname set to an empty string without a host", () => {
  const cases: Array<[string, string]> = [
    ['const u = new URL("foo:/bar"); u.pathname = ""; u.href', "foo:/"],
    ['const u = new URL("foo:/bar"); u.pathname = "\\t"; u.href', "foo:/"],
    ['const u = new URL("foo://h/bar"); u.pathname = ""; u.href', "foo://h"],
    ['const u = new URL("foo:/bar?q#f"); u.pathname = ""; u.href', "foo:/?q#f"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});

// Node 26.13: the last space of an opaque path is written %20 when a query or fragment follows.
describe("URL opaque path with a space before the query or fragment", () => {
  const cases: Array<[string, string]> = [
    ["new URL('data:a ?q').href", "data:a%20?q"],
    ["new URL('data:a #f').href", "data:a%20#f"],
    ["new URL('data:a  ?q').href", "data:a %20?q"],
    ["new URL('data:a b?q').href", "data:a b?q"],
    ["new URL('data:a b').href", "data:a b"],
    ["new URL('data: ?q').href", "data:%20?q"],
    ["new URL('data:a\\t ?q#f').href", "data:a%20?q#f"],
    ["new URL('javascript:alert(1) ?x').pathname", "alert(1)%20"],
    ["const u = new URL('data:a ?q'); u.search = ''; u.href", "data:a%20"],
  ];

  for (const [code, expected] of cases) {
    test(code, async () => {
      expect(await value(code)).toBe(expected);
    }, 30_000);
  }
});

// Node 26.13: the pathname setter of a file URL writes a drive letter with a colon and does not
// let a dot segment take it off.
describe("file URL pathname with a drive letter", () => {
  const cases: Array<[string, string]> = [
    ["c|", "file:///c:"],
    ["/c|/x", "file:///c:/x"],
    ["\\\\c|\\\\x", "file:///c:/x"],
    ["/./c|/x", "file:///c:/x"],
    ["/a/c|", "file:///a/c|"],
    ["C:/..", "file:///C:/"],
    ["/C|/../..", "file:///C:/"],
  ];

  for (const [pathname, expected] of cases) {
    test(pathname, async () => {
      expect(await value(`const u = new URL("file:///d/e"); u.pathname = "${pathname}"; u.href`)).toBe(expected);
    }, 30_000);
  }
});
