import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// A getter or method of the event classes called on something that is not one is refused as Node 26.13.0 does.
test("event members taken off their object throw ERR_INVALID_THIS", async () => {
  const result = await sandbox.execute(`
    const d = (C, n) => Object.getOwnPropertyDescriptor(C.prototype, n);
    const list = [[Event, "type", "get"], [Event, "cancelBubble", "get"], [Event, "cancelBubble", "set"], [Event, "preventDefault", "v"], [Event, "composedPath", "v"],
      [CustomEvent, "detail", "get"], [EventTarget, "addEventListener", "v"], [EventTarget, "dispatchEvent", "v"], [AbortSignal, "aborted", "get"],
      [AbortSignal, "reason", "get"], [AbortSignal, "throwIfAborted", "v"], [AbortSignal, "onabort", "get"], [AbortSignal, "onabort", "set"]];
    for (const [C, n, kind] of list) {
      const desc = d(C, n);
      const f = kind === "get" ? desc.get : kind === "set" ? desc.set : desc.value;
      for (const self of [{}, 1, undefined]) {
        try { f.call(self, "a", () => 1); console.log("no error") } catch (e) { console.log(C.name, n, kind, e.code, e.message) }
      }
    }
    try { EventTarget.prototype.addEventListener.call(new Event("a"), "a", () => 1) } catch (e) { console.log(e.code, e.message) }
    console.log(Event.prototype.isTrusted === undefined ? "x" : "x", Object.getOwnPropertyDescriptor(Event.prototype, "isTrusted").get.call({}));
  `);
  const expected: string[] = [];
  const rows: Array<[string, string, string, string]> = [
    ["Event", "type", "get", "Event"], ["Event", "cancelBubble", "get", "Event"], ["Event", "cancelBubble", "set", "Event"], ["Event", "preventDefault", "v", "Event"], ["Event", "composedPath", "v", "Event"],
    ["CustomEvent", "detail", "get", "CustomEvent"], ["EventTarget", "addEventListener", "v", "EventTarget"], ["EventTarget", "dispatchEvent", "v", "EventTarget"], ["AbortSignal", "aborted", "get", "AbortSignal"],
    ["AbortSignal", "reason", "get", "AbortSignal"], ["AbortSignal", "throwIfAborted", "v", "AbortSignal"], ["AbortSignal", "onabort", "get", "EventTarget"], ["AbortSignal", "onabort", "set", "EventTarget"],
  ];
  for (const [c, n, k, type] of rows) for (let i = 0; i < 3; i++) expected.push(`${c} ${n} ${k} ERR_INVALID_THIS Value of "this" must be of type ${type}`);
  expected.push('ERR_INVALID_THIS Value of "this" must be of type EventTarget');
  expected.push("x false");
  expect(result.logs).toEqual(expected);
}, 30_000);

test("crypto members taken off their object throw ERR_INVALID_THIS for Crypto and reject for SubtleCrypto", async () => {
  const result = await sandbox.execute(`
    const P = Object.getPrototypeOf(crypto);
    for (const f of [() => P.getRandomValues.call({}, new Uint8Array(1)), () => P.randomUUID.call({}), () => Object.getOwnPropertyDescriptor(P, "subtle").get.call({}),
      () => { const g = crypto.getRandomValues; g(new Uint8Array(1)) }, () => { const g = crypto.randomUUID; g() }]) {
      try { f(); console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) }
    }
    await crypto.subtle.digest.call({}, "SHA-1", new Uint8Array(1)).catch((e) => console.log(e.name, e.code, e.message));
    console.log(crypto.randomUUID().length);
  `);
  const crypto = "TypeError ERR_INVALID_THIS Value of \"this\" must be of type Crypto";
  expect(result.logs).toEqual([crypto, crypto, crypto, crypto, crypto, "TypeError ERR_INVALID_THIS Value of \"this\" must be of type SubtleCrypto", "36"]);
}, 30_000);
