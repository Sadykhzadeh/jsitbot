import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logs(code: string): Promise<string[] | string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.logs : result.error;
}

// The expected lines are what Node 26.13 prints.
describe("the HTML methods of strings", () => {
  test("write an argument that was left out as undefined and escape quotes", async () => {
    expect(
      await logs(`
        console.log("x".anchor() + "x".link() + "x".fontcolor(undefined) + "x".fontsize(null));
        console.log('a"b'.link('q"u"o'), "x".anchor(5));
        console.log(["big", "blink", "bold", "fixed", "italics", "small", "strike", "sub", "sup"].map((name) => "x"[name]("y")).join(""));
        console.log(String.prototype.link.call(123), String.prototype.bold.call([1, 2]));
      `),
    ).toEqual([
      '<a name="undefined">x</a><a href="undefined">x</a><font color="undefined">x</font><font size="null">x</font>',
      '<a href="q&quot;u&quot;o">a"b</a> <a name="5">x</a>',
      "<big>x</big><blink>x</blink><b>x</b><tt>x</tt><i>x</i><small>x</small><strike>x</strike><sub>x</sub><sup>x</sup>",
      '<a href="undefined">123</a> <b>1,2</b>',
    ]);
  });

  test("refuse null and undefined by name and keep Node's names and lengths", async () => {
    expect(
      await logs(`
        for (const name of ["anchor", "sup"]) {
          try { String.prototype[name].call(null) } catch (error) { console.log(error.message) }
          console.log(String.prototype[name].name, String.prototype[name].length, String(String.prototype[name]));
        }
      `),
    ).toEqual([
      "String.prototype.anchor called on null or undefined",
      "anchor 1 function anchor() { [native code] }",
      "String.prototype.sup called on null or undefined",
      "sup 0 function sup() { [native code] }",
    ]);
  });

  test("word an uncaught Symbol argument as Node does", async () => {
    const result = await sandbox.execute('"x".link(Symbol("s"))');

    expect(result.ok ? result.result : result.error).toBe("TypeError: Cannot convert a Symbol value to a string");
  });
});
