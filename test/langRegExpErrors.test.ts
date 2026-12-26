import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const PATTERNS: Array<[string, string]> = [
  [`new RegExp("(a")`, "Invalid regular expression: /(a/: Unterminated group"],
  [`new RegExp("a(b[c")`, "Invalid regular expression: /a(b[c/: Unterminated character class"],
  [`new RegExp("(a))")`, "Invalid regular expression: /(a))/: Unmatched ')'"],
  [`new RegExp("a\\\\")`, `Invalid regular expression: /a\\/: \\ at end of pattern`],
  [`new RegExp("(?b)")`, "Invalid regular expression: /(?b)/: Invalid group"],
  [`new RegExp("(?<1a>x)")`, "Invalid regular expression: /(?<1a>x)/: Invalid capture group name"],
  [`new RegExp("(?<a>x)(?<a>y)")`, "Invalid regular expression: /(?<a>x)(?<a>y)/: Duplicate capture group name"],
  [`new RegExp("a|*")`, "Invalid regular expression: /a|*/: Nothing to repeat"],
  [`new RegExp("a{3,2}")`, "Invalid regular expression: /a{3,2}/: numbers out of order in {} quantifier"],
  [`new RegExp("[z-a]")`, "Invalid regular expression: /[z-a]/: Range out of order in character class"],
  [`new RegExp("(", "ig")`, "Invalid regular expression: /(/gi: Unterminated group"],
  [`const source = "(", flags = "g";\nnew RegExp(source, flags)`, "Invalid regular expression: /(/g: Unterminated group"],
  [`"a.b".match("*")`, "Invalid regular expression: /*/: Nothing to repeat"],
  [`"abc".search("(")`, "Invalid regular expression: /(/: Unterminated group"],
  [`"abc".matchAll("(")`, "Invalid regular expression: /(/g: Unterminated group"],
  [`new RegExp("a", "zz")`, "Invalid flags supplied to RegExp constructor 'zz'"],
  [`RegExp("a", "q")`, "Invalid flags supplied to RegExp constructor 'q'"],
];

describe("a regular expression made while the program runs says what is wrong with it", () => {
  for (const [code, message] of PATTERNS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`SyntaxError: ${message}`);
    });
  }
});

test("keeps the engine's wording for a pattern the program does not show", async () => {
  expect(await failure(`const make = (source) => new RegExp(source);\nmake(["("].at(0))`)).toBe("SyntaxError: expecting ')'");
});
