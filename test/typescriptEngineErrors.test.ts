import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The TypeScript reading accepts each snippet and the engine refuses what is
// left of it, so the error is the engine's and not that of the first annotation.
const CASES: Array<[string, string, string, number, number]> = [
  ["a default export", "const a: number = 1;\nexport default a", "SyntaxError: Unexpected token 'export'", 2, 1],
  ["an exported constant", "const a: number = 1;\nexport const b = a", "SyntaxError: Unexpected token 'export'", 2, 1],
  ["an exported function after a typed one", "function f(a: number) {}\nexport function g() {}", "SyntaxError: Unexpected token 'export'", 2, 1],
  ["a break outside a loop", "interface N {}\n\nbreak;", "SyntaxError: Illegal break statement", 3, 1],
  ["a regular expression with a group named twice", "const a: number = 1;\nconst r = /(?<n>a)(?<n>b)/;", "SyntaxError: Invalid regular expression: /(?<n>a)(?<n>b)/: Duplicate capture group name", 2, 11],
];

describe("an error the engine finds after the types are removed", () => {
  for (const [name, code, error, line, column] of CASES) {
    test(name, async () => {
      const execution = await sandbox.execute(code);

      expect(execution.ok ? [] : [execution.error, execution.line, execution.column]).toEqual([error, line, column]);
    });
  }
});
