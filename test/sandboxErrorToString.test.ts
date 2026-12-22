import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// Each program catches an error the engine threw and turns it into text in one
// of the ways programs do. The expected lines are what Node 26.13.0 printed.
describe("an error the engine threw, turned into text, is worded the way Node words it", () => {
  const cases: Array<[string, string, string]> = [
    ["String()", `try { null.x } catch (e) { console.log(String(e)) }`, "TypeError: Cannot read properties of null (reading 'x')"],
    ["a template", `try { undefined.foo() } catch (e) { console.log(\`Failed: \${e}\`) }`, "Failed: TypeError: Cannot read properties of undefined (reading 'foo')"],
    ["a concatenation", `try { missing + 1 } catch (e) { console.log("Error: " + e) }`, "Error: ReferenceError: missing is not defined"],
    ["toString()", `try { [].reduce((a, b) => a) } catch (e) { console.log(e.toString()) }`, "TypeError: Reduce of empty array with no initial value"],
    ["a stack overflow", `try { (function f() { f() })() } catch (e) { console.log(String(e)) }`, "RangeError: Maximum call stack size exceeded"],
    ["a bad URI", `try { decodeURIComponent("%") } catch (e) { console.log(String(e)) }`, "URIError: URI malformed"],
    ["an object with no way to become a primitive", `try { Object.create(null) + "" } catch (e) { console.log(String(e)) }`, "TypeError: Cannot convert object to primitive value"],
    ["a template of such an object", `try { \`\${Object.create(null)}\` } catch (e) { console.log(String(e)) }`, "TypeError: Cannot convert object to primitive value"],
    ["an array of a bad length", `try { new Array(-1) } catch (e) { console.log(String(e)) }`, "RangeError: Invalid array length"],
  ];

  for (const [name, code, expected] of cases) {
    test(name, async () => {
      expect(await logged(code)).toBe(expected);
    });
  }

  test("an error the program made keeps the words it gave", async () => {
    const out = await logged(`
      console.log(String(new TypeError("bad input")));
      console.log(String(new Error("")), String(new Error("m")), String(Object.assign(new Error("m"), { name: "" })));
      class AppError extends Error {}
      console.log(String(new AppError("failed")));
    `);
    expect(out).toBe(
      ["TypeError: bad input", "Error Error: m m", "Error: failed"].join("\n"),
    );
  });

  test("a call on something that is not an error is still refused", async () => {
    const out = await logged(`try { Error.prototype.toString.call(5) } catch (e) { console.log(e.name) }`);
    expect(out).toBe("TypeError");
  });

  test("the function is still a built-in", async () => {
    const out = await logged(`console.log(Error.prototype.toString.name, Error.prototype.toString.length, String(Error.prototype.toString), Object.getOwnPropertyDescriptor(Error.prototype, "toString").enumerable)`);
    expect(out).toBe("toString 0 function toString() { [native code] } false");
  });
});
