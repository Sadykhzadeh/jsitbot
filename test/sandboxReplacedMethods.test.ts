import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.result : `error: ${result.error}`;
}

const broken = (...paths: string[]) => paths.map((path) => `${path} = function () { throw new Error("replaced"); };`).join("\n");

// Node answers these the same whatever the program did to the built-in methods first.
describe("the web and Intl globals after a program replaced built-in methods", () => {
  const cases: Array<[string, string, string]> = [
    [broken("Array.prototype.indexOf"), `return crypto.getRandomValues(new Uint32Array(3)).length`, "3"],
    [broken("Array.prototype.sort"), `performance.mark("b", { startTime: 2 }); performance.mark("a", { startTime: 1 }); const e = performance.getEntries(); return e[0].name + e[1].name`, "ab"],
    [broken("String.prototype.slice"), `return new Intl.DurationFormat("en", { style: "digital" }).format({ hours: 1, seconds: 1, nanoseconds: 5 })`, "1:00:01.000000005"],
    [broken("String.prototype.indexOf"), `return JSON.parse('{"a":[1,2]}', (k, v) => v).a.length`, "2"],
    [broken("String.prototype.indexOf", "String.prototype.slice"), `try { JSON.parse('{"a":[1,2,3,4,5,6,7,8,}') } catch (e) { return e.message }`, `Unexpected token '}', ..."4,5,6,7,8,}" is not valid JSON`],
    [
      broken("Array.prototype.push", "Array.prototype.slice", "Array.prototype.reduce", "String.prototype.indexOf", "String.prototype.toLowerCase"),
      `return Uint8Array.fromBase64("aGk=").join() + " " + Uint8Array.fromHex("0A1f").join()`,
      "104,105 10,31",
    ],
    [
      broken("Array.prototype.push", "String.prototype.indexOf", "String.prototype.toLowerCase"),
      `const a = new Uint8Array(4); const r = a.setFromBase64("aGk="); const b = new Uint8Array(2); try { b.setFromHex("0Azz") } catch (e) {} return [r.read, r.written, a.join(), b.join()].join(" ")`,
      "4 2 104,105,0,0 10,0",
    ],
    [
      broken("Array.prototype.indexOf", "Array.isArray", "Object.keys"),
      `const a = { b: [] }; a.b[0] = a; try { JSON.stringify(a) } catch (e) { return e.message.split("\\n")[0] }`,
      "Converting circular structure to JSON",
    ],
  ];

  for (const [tamper, code, expected] of cases) {
    test(code, async () => {
      expect(await value(`${tamper}\n${code}`)).toBe(expected);
    }, 30_000);
  }
});

// Node's relative times do not read the options of a number format from Object.prototype.
test("an inherited signDisplay or minimumIntegerDigits is not put into a relative time", async () => {
  expect(
    await value(`Object.prototype.signDisplay = "always"; Object.prototype.minimumIntegerDigits = 3;
      return ["ru", "es", "de"].map((tag) => new Intl.RelativeTimeFormat(tag).format(5, "hour")).join(" | ")`),
  ).toBe("через 5 часов | dentro de 5 horas | in 5 Stunden");
}, 30_000);
