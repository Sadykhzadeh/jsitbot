import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 writes after "Received " for a value it refuses.
const cases: Array<[string, string]> = [
  ["1n", "type bigint (1n)"],
  ["-5n", "type bigint (-5n)"],
  ["-Infinity", "type number (-Infinity)"],
  ["true", "type boolean (true)"],
  ["Symbol('s')", "type symbol (Symbol(s))"],
  ["''", "type string ('')"],
  ["'x'.repeat(28)", `type string ('${"x".repeat(28)}')`],
  ["'x'.repeat(29)", `type string ('${"x".repeat(25)}...')`],
  [`"it's"`, `type string ("it's")`],
  ["function foo() {}", "function foo"],
  ["() => 1", "function "],
  ["{ a: 1 }", "an instance of Object"],
  ["[1, [2]]", "an instance of Array"],
  ["new (class Foo {})()", "an instance of Foo"],
  ["new (class {})()", "{}"],
  ["new (class extends Array {})()", "[]"],
  ["Object.create(null)", "[Object: null prototype] {}"],
  ["Object.assign(Object.create(null), { x: 1 })", "[Object: null prototype]"],
  ["{ constructor: 'str' }", "[Object]"],
  ["{ constructor: null }", "[Object]"],
];

// Each of these takes the value as an argument it refuses whatever the value of the cases is.
const refusals = [
  "Buffer.compare(V, Buffer.alloc(1))",
  "new TextEncoder().encodeInto('a', V)",
];

test("every API that describes a refused value writes what Node writes", async () => {
  const program = refusals
    .flatMap((api) => cases.map(([value]) => `try { ${api.replace("V", () => `(${value})`)} } catch (e) { console.log(e.message.split("Received ")[1]) }`))
    .join("\n");
  const result = await sandbox.execute(program);

  expect(result.logs).toEqual(refusals.flatMap(() => cases.map(([, expected]) => expected)));
}, 30_000);

test("the timer, event, Blob and URL helpers share it", async () => {
  const result = await sandbox.execute(`
    for (const refuse of [
      () => setTimeout(1n),
      () => new EventTarget().addEventListener("a", "x".repeat(29)),
      () => new Blob([], 1n),
      () => new URLSearchParams().forEach(Object.create(null)),
      () => URL.createObjectURL("it's"),
    ]) try { refuse() } catch (e) { console.log(e.message.split("Received ")[1]) }
  `);

  expect(result.logs).toEqual(["type bigint (1n)", `type string ('${"x".repeat(25)}...')`, "type bigint (1n)", "[Object: null prototype] {}", `type string ("it's")`]);
}, 30_000);
