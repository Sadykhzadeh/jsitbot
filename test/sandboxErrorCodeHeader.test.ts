import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The first line Node 26.13 writes for an error it makes itself puts the code in
// brackets after the name, and the code is also a property that is printed after it.
describe("the first line of an error that has a code of Node's", () => {
  const cases: Array<[string, string, string]> = [
    ["a callback", `setTimeout("x")`, `TypeError [ERR_INVALID_ARG_TYPE]: The "callback" argument must be of type function. Received type string ('x')`],
    ["a missing argument", `new URLSearchParams().get()`, `TypeError [ERR_MISSING_ARGS]: The "name" argument must be specified`],
    ["a bad encoding", `Buffer.from("a").toString("bogus")`, "TypeError [ERR_UNKNOWN_ENCODING]: Unknown encoding: bogus"],
    ["an unsupported label", `new TextDecoder("bogus")`, `RangeError [ERR_ENCODING_NOT_SUPPORTED]: The "bogus" encoding is not supported`],
    ["an offset out of range", `Buffer.alloc(2).readUInt8(5)`, `RangeError [ERR_OUT_OF_RANGE]: The value of "offset" is out of range. It must be >= 0 and <= 1. Received 5`],
  ];

  for (const [name, code, header] of cases) {
    test(`${name} is printed with its code`, async () => {
      const result = await sandbox.execute(`try { ${code} } catch (e) { console.log(e) }`);
      expect(result.logs[0]).toStartWith(`${header} {`);
      expect(result.logs[0]).toContain("code: 'ERR_");
    });

    test(`${name} is the error of a program that does not catch it`, async () => {
      const result = await sandbox.execute(code);
      expect(result.ok ? "" : result.error).toBe(header);
    });
  }

  test("the code of a fatal TextDecoder, of an invalid URL and of getRandomValues stay out of the first line", async () => {
    const result = await sandbox.execute(`for (const f of [() => new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array([255])), () => new URL("nope"), () => crypto.getRandomValues([1])]) { try { f() } catch (e) { console.log(e) } }`);
    expect(result.logs[0]).toStartWith("TypeError: The encoded data was not valid for encoding utf-8 {");
    expect(result.logs[0]).toContain("code: 'ERR_ENCODING_INVALID_ENCODED_DATA'");
    expect(result.logs[1]).toStartWith("TypeError: Invalid URL {");
    expect(result.logs[1]).toContain("code: 'ERR_INVALID_URL'");
    expect(result.logs[2]).toStartWith("TypeError: Failed to execute 'getRandomValues' on 'Crypto': 1st argument is not an ArrayBufferView. {");
  });

  test("an error of a program with a code of its own has no code in its first line", async () => {
    const result = await sandbox.execute(`const e = new Error("mine"); e.code = "ERR_DB"; console.log(e)`);
    expect(result.logs[0]).toBe("Error: mine { code: 'ERR_DB' }");
  });

  test("String() of the error keeps the name alone, as in Node", async () => {
    const result = await sandbox.execute(`try { setTimeout("x") } catch (e) { console.log(String(e)) }`);
    expect(result.logs[0]).toBe(`TypeError: The "callback" argument must be of type function. Received type string ('x')`);
  });
});
