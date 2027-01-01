import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The transpiler drops a decorator on a parameter, so the program would run
// without ever calling it.
const REFUSED: Array<[string, string, number]> = [
  ["on a method parameter", "function p() {}\nclass A { m(@p x: number) {} }", 2],
  ["on a constructor parameter", "function dec() {}\nclass A { constructor(@dec public x: number) {} }", 2],
  ["called with an argument", "const Inject = (t: string) => () => {};\nclass A {\n  constructor(@Inject('a(1)') private x: string) {}\n}", 3],
  ["on a second parameter", "function p() {}\nclass A { m(a: number, @p ...rest: number[]) {} }", 2],
];

const RUN: Array<[string, string, string]> = [
  ["a decorated class expression as an argument", "const d = (c: any) => c;\nconst f = (x: any) => x.name;\nf(@d class B {})", "B"],
  ["the same text in a string", "const s: string = 'm(@p x)';\ns", "m(@p x)"],
  ["the same text in a regular expression", "const r: RegExp = /(@p x)/;\nr.source", "(@p x)"],
];

describe("a decorator on a parameter", () => {
  for (const [name, code, line] of REFUSED) {
    test(`${name} is refused`, async () => {
      const execution = await sandbox.execute(code);

      expect(execution.ok ? execution.result : [execution.error, execution.line]).toEqual(["SyntaxError: decorators on parameters are not supported", line]);
    });
  }

  for (const [name, code, result] of RUN) {
    test(`${name} still runs`, async () => {
      const execution = await sandbox.execute(code);

      expect(execution.ok ? execution.result : execution.error).toBe(result);
    });
  }
});
