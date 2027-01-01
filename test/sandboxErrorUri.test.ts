import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Programs that throw from the URI functions, and the error Node 26.13.0 printed for each.
// Node words every URIError the same way, whichever function and whatever the text.
const CASES: Array<[string, string]> = [
  ['decodeURIComponent("%")', "URIError: URI malformed"],
  ['decodeURI("%E0%A4%A")', "URIError: URI malformed"],
  ['encodeURIComponent("\uD800")', "URIError: URI malformed"],
];

describe("the URI functions, as Node words their errors", () => {
  test("prints URI malformed for a bad escape and a lone surrogate", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      expect(result.ok ? "OK" : result.error, code).toBe(expected);
    }
  });
});

describe("a caught URI error", () => {
  test("has Node's message for each of the four functions", async () => {
    const result = await sandbox.execute(`
      for (const [run, text] of [[decodeURI, "%"], [decodeURIComponent, "%E0%A4%A"], [encodeURI, "\\udc00"], [encodeURIComponent, "\\ud800"]]) {
        try { run(text) } catch ({ name, message }) { console.log(name, message) }
      }
    `);
    expect(result.ok ? result.logs : result.error).toEqual(Array(4).fill("URIError URI malformed"));
  });

  test("leaves the functions working as before", async () => {
    const result = await sandbox.execute(`
      console.log(encodeURIComponent("a b&é"), encodeURI("a b?q=é"), decodeURIComponent("%C3%A9"), decodeURI("%20"), encodeURIComponent());
      console.log(decodeURIComponent.name, decodeURIComponent.length, ["a b"].map(encodeURIComponent));
      console.log(decodeURIComponent);
      try { encodeURIComponent(Symbol()) } catch (e) { console.log(e.name) }
      try { encodeURIComponent({ toString() { throw new URIError("own") } }) } catch (e) { console.log(e.message) }
    `);
    expect(result.ok ? result.logs : result.error).toEqual([
      "a%20b%26%C3%A9 a%20b?q=%C3%A9 é   undefined",
      "decodeURIComponent 1 [ 'a%20b' ]",
      "[Function: decodeURIComponent]",
      "TypeError",
      "own",
    ]);
  });
});

describe("a URI error in a program that replaced the global URIError", () => {
  test("is still the URIError the function throws", async () => {
    const result = await sandbox.execute(`
      const Original = URIError;
      globalThis.URIError = null;
      try { decodeURI("%") } catch (e) { console.log(e instanceof Original, e.message) }
    `);
    expect(result.ok ? result.logs : result.error).toEqual(["true URI malformed"]);
  });
});
