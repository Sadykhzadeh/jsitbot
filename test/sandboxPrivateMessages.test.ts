import { describe, expect, setDefaultTimeout, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

const READ = "Cannot read private member #x from an object whose class did not declare it";
const WRITE = "Cannot write private member #x to an object whose class did not declare it";

// Each row is a program that reads or writes a private field of an object that does not have it, and the
// line Node 26.13.0 prints for the error when it is turned into text.
const CASES: Array<[string, string]> = [
  ["class A { #x = 1; static g(o) { return o.#x; } } try { A.g({}); } catch (e) { console.log(String(e)); }", `TypeError: ${READ}`],
  ["class A { #x = 1; static s(o) { o.#x = 5; } } try { A.s({}); } catch (e) { console.log(String(e)); }", `TypeError: ${WRITE}`],
  ["class A { #x = 1; static s(o) { o.#x += 5; } } try { A.s({}); } catch (e) { console.log(String(e)); }", `TypeError: ${READ}`],
  ["class A { #x = 1; static s(o) { o.#x++; } } try { A.s({}); } catch (e) { console.log(String(e)); }", `TypeError: ${READ}`],
  ["class A { static #p = 1; static q(o) { return o.#p; } } try { A.q(class B {}); } catch (e) { console.log(String(e)); }", "TypeError: Cannot read private member #p from an object whose class did not declare it"],
  ["class A { #x = 1; static g(o) { return o.#x; } } A.g({});", `TypeError: ${READ}`],
  ["class A { #x = 1; static s(o) { o.#x = 5; } } A.s(Object.freeze({}));", `TypeError: ${WRITE}`],
];

describe("errors of private fields of the wrong object", () => {
  test("say whether the access read or wrote the field, as Node does", async () => {
    for (const [code, expected] of CASES) {
      const result = await sandbox.execute(code);
      const printed = result.ok ? result.logs[0] : result.error;
      expect(printed, code).toBe(expected);
    }
  });

  test("leave working private fields alone", async () => {
    const result = await sandbox.execute("class A { #x = 1; static s(o) { o.#x = 5; return o.#x; } } console.log(A.s(new A()), new (class { #y = 2; get y() { return this.#y; } })().y);");
    expect(result.logs).toEqual(["5 2"]);
  });
});
