import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The errors Node 26.13.0 throws for the arguments that Event, EventTarget and
// AbortSignal are given wrongly or not at all.
describe("event arguments, as Node words them", () => {
  const cases: Array<[string, string]> = [
    ["new EventTarget().addEventListener('a', 1)", 'TypeError ERR_INVALID_ARG_TYPE The "listener" argument must be an instance of EventListener. Received type number (1)'],
    ["new EventTarget().addEventListener('a', 'x')", `TypeError ERR_INVALID_ARG_TYPE The "listener" argument must be an instance of EventListener. Received type string ('x')`],
    ["new EventTarget().removeEventListener('a', true)", 'TypeError ERR_INVALID_ARG_TYPE The "listener" argument must be an instance of EventListener. Received type boolean (true)'],
    ["new EventTarget().addEventListener('a')", 'TypeError ERR_MISSING_ARGS The "type" and "listener" arguments must be specified'],
    ["new EventTarget().removeEventListener()", 'TypeError ERR_MISSING_ARGS The "type" and "listener" arguments must be specified'],
    ["new EventTarget().dispatchEvent()", 'TypeError ERR_MISSING_ARGS The "event" argument must be specified'],
    ["new EventTarget().dispatchEvent({})", 'TypeError ERR_INVALID_ARG_TYPE The "event" argument must be an instance of Event. Received an instance of Object'],
    ["new EventTarget().dispatchEvent(null)", 'TypeError ERR_INVALID_ARG_TYPE The "event" argument must be an instance of Event. Received null'],
    ["new EventTarget().dispatchEvent('x')", `TypeError ERR_INVALID_ARG_TYPE The "event" argument must be an instance of Event. Received type string ('x')`],
    ["new Event()", 'TypeError ERR_MISSING_ARGS The "type" argument must be specified'],
    ["new Event('a', 1)", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type number (1)'],
    ["new Event('a', 'x')", `TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type string ('x')`],
    ["new Event('a', () => 1)", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received function '],
    ["new CustomEvent()", 'TypeError ERR_MISSING_ARGS The "type" argument must be specified'],
    ["new CustomEvent('a', 1)", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type number (1)'],
    ["new EventTarget().addEventListener('a', () => 1, { signal: {} })", 'TypeError ERR_INVALID_ARG_TYPE The "options.signal" property must be an instance of AbortSignal. Received an instance of Object'],
    ["new EventTarget().addEventListener('a', () => 1, { signal: null })", 'TypeError ERR_INVALID_ARG_TYPE The "options.signal" property must be an instance of AbortSignal. Received null'],
    ["new EventTarget().addEventListener('a', () => 1, { signal: 5 })", 'TypeError ERR_INVALID_ARG_TYPE The "options.signal" property must be an instance of AbortSignal. Received type number (5)'],
    ["new AbortSignal()", "TypeError ERR_ILLEGAL_CONSTRUCTOR Illegal constructor"],
    ["new EventTarget().addEventListener('a', null, 1)", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type number (1)'],
    ["new Event('a', [])", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received an instance of Array'],
    ["new CustomEvent('a', [])", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received an instance of Array'],
    ["new EventTarget().addEventListener('a', () => 1, 'once')", `TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type string ('once')`],
    ["new EventTarget().addEventListener('a', () => 1, 1)", 'TypeError ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type number (1)'],
    ["new Event(Symbol('a'))", "TypeError undefined Cannot convert a Symbol value to a string"],
    ["new DOMException(Symbol('a'))", "TypeError undefined Cannot convert a Symbol value to a string"],
    ["new DOMException('a', Symbol('b'))", "TypeError undefined Cannot convert a Symbol value to a string"],
  ];

  test("every case gives the error name, code and message of Node", async () => {
    const program = cases.map(([expression]) => `try { ${expression}; console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) }`).join("\n");
    const result = await sandbox.execute(program);
    expect(result.logs).toEqual(cases.map(([, expected]) => expected));
  }, 30_000);

  test("the first line of an uncaught one carries the code", async () => {
    const result = await sandbox.execute("new EventTarget().dispatchEvent()");
    expect(result.ok ? "" : result.error).toBe('TypeError [ERR_MISSING_ARGS]: The "event" argument must be specified');
  }, 30_000);

  test("a listener takes any object, a function or a boolean as its options", async () => {
    const result = await sandbox.execute("const t = new EventTarget(); for (const o of [true, false, null, undefined, {}, [], () => 1]) t.addEventListener('a', () => 1, o); t.removeEventListener('a', () => 1, 'x'); console.log('ok')");
    expect(result.logs).toEqual(["ok"]);
  }, 30_000);

  test("a null or missing options argument is fine", async () => {
    const result = await sandbox.execute("console.log(new Event('a', null).bubbles, new Event('a', undefined).type, new CustomEvent('a', null).detail)");
    expect(result.logs).toEqual(["false a null"]);
  }, 30_000);
});
