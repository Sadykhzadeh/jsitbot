import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 does with a TextDecoder or TextEncoder member taken off its object, and with a string it refuses.
test("TextDecoder members called on something else throw ERR_INVALID_THIS and TextEncoder ones throw a TypeError", async () => {
  const result = await sandbox.execute(`
    const d = (C, n) => Object.getOwnPropertyDescriptor(C.prototype, n);
    const list = [[TextDecoder, "encoding", "get"], [TextDecoder, "fatal", "get"], [TextDecoder, "ignoreBOM", "get"], [TextDecoder, "decode", "v"],
      [TextEncoder, "encoding", "get"], [TextEncoder, "encode", "v"], [TextEncoder, "encodeInto", "v"]];
    for (const [C, n, kind] of list) {
      const desc = d(C, n);
      const f = kind === "get" ? desc.get : desc.value;
      for (const self of [{}, new (C === TextEncoder ? TextDecoder : TextEncoder)()]) {
        try { f.call(self, "a", new Uint8Array(1)); console.log("no error") } catch (e) { console.log(C.name, n, e.name, e.code, e.message) }
      }
    }
    console.log(new TextEncoder().encode("a").length, new TextDecoder().decode(new Uint8Array([97])));
  `);
  const decoder = 'TypeError ERR_INVALID_THIS Value of "this" must be of type TextDecoder';
  expect(result.logs).toEqual([
    `TextDecoder encoding ${decoder}`,
    `TextDecoder encoding ${decoder}`,
    `TextDecoder fatal ${decoder}`,
    `TextDecoder fatal ${decoder}`,
    `TextDecoder ignoreBOM ${decoder}`,
    `TextDecoder ignoreBOM ${decoder}`,
    `TextDecoder decode ${decoder}`,
    `TextDecoder decode ${decoder}`,
    "TextEncoder encoding TypeError undefined Cannot read private member #encoding from an object whose class did not declare it",
    "TextEncoder encoding TypeError undefined Cannot read private member #encoding from an object whose class did not declare it",
    "TextEncoder encode TypeError undefined Receiver must be an instance of class TextEncoder",
    "TextEncoder encode TypeError undefined Receiver must be an instance of class TextEncoder",
    "TextEncoder encodeInto TypeError undefined Receiver must be an instance of class TextEncoder",
    "TextEncoder encodeInto TypeError undefined Receiver must be an instance of class TextEncoder",
    "1 a",
  ]);
}, 30_000);

test("a string refused by TextEncoder or TextDecoder is shown in quotes and cut after 25 characters", async () => {
  const result = await sandbox.execute(`
    for (const f of [() => new TextEncoder().encodeInto("a", "x"), () => new TextDecoder("utf-8", "x"), () => new TextDecoder().decode(new Uint8Array(1), "long string long string long string")]) {
      try { f() } catch (e) { console.log(e.code, e.message) }
    }
  `);
  expect(result.logs).toEqual([
    "ERR_INVALID_ARG_TYPE The \"dest\" argument must be an instance of Uint8Array. Received type string ('x')",
    "ERR_INVALID_ARG_TYPE The \"options\" argument must be of type object. Received type string ('x')",
    "ERR_INVALID_ARG_TYPE The \"options\" argument must be of type object. Received type string ('long string long string l...')",
  ]);
}, 30_000);
