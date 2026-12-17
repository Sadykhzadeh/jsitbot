import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node writes a negative zero as -0 in "Received type number (-0)", and a bigint or -0 encoding as it is.
test("the Received text of an argument error shows -0, and an unknown encoding is written as Node writes it", async () => {
  const expressions = [
    "Buffer.concat(-0)",
    "Buffer.alloc(1).equals(-0)",
    "new URLSearchParams().forEach(-0)",
    "new TextEncoder().encodeInto(-0)",
    "new EventTarget().dispatchEvent(-0)",
    "setTimeout(-0)",
    "AbortSignal.timeout(-0n)",
    "Buffer.from('a').toString(5n)",
    "Buffer.from('a').toString(-0)",
  ];
  const program = expressions.map((x) => `try { ${x}; console.log("no error") } catch (e) { console.log(e.code, e.message) }`).join("\n");
  const result = await sandbox.execute(program);
  expect(result.logs).toEqual([
    'ERR_INVALID_ARG_TYPE The "list" argument must be an instance of Array. Received type number (-0)',
    'ERR_INVALID_ARG_TYPE The "otherBuffer" argument must be an instance of Buffer or Uint8Array. Received type number (-0)',
    'ERR_INVALID_ARG_TYPE The "callback" argument must be of type function. Received type number (-0)',
    'ERR_INVALID_ARG_TYPE The "src" argument must be of type string. Received type number (-0)',
    'ERR_INVALID_ARG_TYPE The "event" argument must be an instance of Event. Received type number (-0)',
    'ERR_INVALID_ARG_TYPE The "callback" argument must be of type function. Received type number (-0)',
    'ERR_INVALID_ARG_TYPE The "delay" argument must be of type number. Received type bigint (0n)',
    "ERR_UNKNOWN_ENCODING Unknown encoding: 5n",
    "ERR_UNKNOWN_ENCODING Unknown encoding: -0",
  ]);
}, 30_000);
