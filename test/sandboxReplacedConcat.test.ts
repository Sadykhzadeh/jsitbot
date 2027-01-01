import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The engine reads a template literal through String.prototype.concat, which a program can replace.
test("the URI functions and the HTML methods of strings do not go through a replaced concat", async () => {
  const result = await sandbox.execute(`
    String.prototype.concat = () => "replaced";
    console.log(encodeURIComponent("a b"), decodeURI("%41"), "x".anchor('a"b'), "x".bold());
    try { "".link(Symbol()) } catch (e) { console.log(e.message) }
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    'a%20b A <a name="a&quot;b">x</a> <b>x</b>',
    "Cannot convert a Symbol value to a string",
  ]);
});
