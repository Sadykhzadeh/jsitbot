import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const PRIVATE: Array<[string, string]> = [
  [`class A { #x = 1; t(o) { o.#x = "s"; } }\nnew A().t({})`, "Cannot write private member #x to an object whose class did not declare it"],
  [`class A { #x = 1; t(o, n) { o.#x = n; } }\nnew A().t({}, 2)`, "Cannot write private member #x to an object whose class did not declare it"],
  [`class A { #x = 1; t(o, n) { o.#x = n * 2 + 1; } }\nnew A().t({}, 2)`, "Cannot write private member #x to an object whose class did not declare it"],
  [`class A { #x = 1; t(o) { o.#x += 'a'; } }\nnew A().t({})`, "Cannot read private member #x from an object whose class did not declare it"],
  [`class A {\n  #x = 1;\n  t(o, p) { return p.#x + o.#x; }\n}\nconst a = new A();\na.t({}, a)`, "Cannot read private member #x from an object whose class did not declare it"],
  [`class A { #m() { return "x" } t(o) { return "s" + o.#m() } }\nnew A().t({})`, "Receiver must be an instance of class A"],
  [`class A { #m() {} t(o) { return o.#m() } }\nclass B { #m() {} t(o) { return o.#m() } }\nnew B().t({})`, "Receiver must be an instance of class B"],
  [`class A { static async #m() {} static t(o) { return [1].map(() => o.#m()) } }\nA.t({})`, "Receiver must be class A"],
];

describe("a private name used on an object without it, whatever else the line and the program have", () => {
  for (const [code, message] of PRIVATE) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});
