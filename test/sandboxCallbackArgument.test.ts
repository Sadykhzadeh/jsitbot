import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// What a timer or a microtask is given when it is not a function, as Node 26.13.0
// reports it: the name, the code and the message.
describe("a callback that is not a function, as Node reports it", () => {
  const received: Array<[string, string]> = [
    ["", "undefined"],
    ["'x'", "type string ('x')"],
    ["1", "type number (1)"],
    ["null", "null"],
    ["{}", "an instance of Object"],
    ["[]", "an instance of Array"],
    ["new Map", "an instance of Map"],
    ["Symbol('s')", "type symbol (Symbol(s))"],
    ["1n", "type bigint (1n)"],
    ["true", "type boolean (true)"],
    ["'a'.repeat(40)", "type string ('aaaaaaaaaaaaaaaaaaaaaaaaa...')"],
  ];

  for (const name of ["setTimeout", "setInterval", "setImmediate", "queueMicrotask"]) {
    for (const [argument, text] of received) {
      test(`${name}(${argument})`, async () => {
        const code = `try { ${name}(${argument}) } catch (e) { console.log(e.name, e.code, e.message, e instanceof TypeError) }`;
        expect(await logged(code)).toBe(`TypeError ERR_INVALID_ARG_TYPE The "callback" argument must be of type function. Received ${text} true`);
      });
    }
  }

  test("a timer given a function still runs", async () => {
    expect(await logged("setTimeout((a) => console.log('ran', a), 1, 'x'); queueMicrotask(() => console.log('micro'))")).toBe("micro\nran x");
  });
});
