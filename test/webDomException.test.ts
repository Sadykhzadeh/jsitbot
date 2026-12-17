import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 does with the members of DOMException.
test("name, message and code are getters on the prototype, as in Node", async () => {
  const result = await sandbox.execute(`
    const e = new DOMException("m", "AbortError");
    const D = Object.getOwnPropertyDescriptor(DOMException.prototype, "name");
    console.log(typeof D.get, D.set, D.enumerable, D.configurable);
    console.log(Object.getOwnPropertyNames(e).join(), Object.keys(e).join(), JSON.stringify(e));
    e.name = "Changed"; e.message = "M2"; e.code = 5;
    console.log(e.name, e.message, e.code, String(e));
    console.log(Object.getOwnPropertyNames(DOMException.prototype).sort().join());
    for (const f of [() => D.get.call({}), () => Object.getOwnPropertyDescriptor(DOMException.prototype, "code").get.call(1)]) {
      try { f() } catch (x) { console.log(x.name, x.code, x.message) }
    }
    console.log(structuredClone(e).name, new DOMException("a", { name: "X", cause: 1 }).cause, e instanceof Error);
  `);
  expect(result.logs).toEqual([
    "function undefined true true",
    "stack  {}",
    "AbortError m 20 AbortError: m",
    "ABORT_ERR,DATA_CLONE_ERR,DOMSTRING_SIZE_ERR,HIERARCHY_REQUEST_ERR,INDEX_SIZE_ERR,INUSE_ATTRIBUTE_ERR,INVALID_ACCESS_ERR,INVALID_CHARACTER_ERR,INVALID_MODIFICATION_ERR,INVALID_NODE_TYPE_ERR,INVALID_STATE_ERR,NAMESPACE_ERR,NETWORK_ERR,NOT_FOUND_ERR,NOT_SUPPORTED_ERR,NO_DATA_ALLOWED_ERR,NO_MODIFICATION_ALLOWED_ERR,QUOTA_EXCEEDED_ERR,SECURITY_ERR,SYNTAX_ERR,TIMEOUT_ERR,TYPE_MISMATCH_ERR,URL_MISMATCH_ERR,VALIDATION_ERR,WRONG_DOCUMENT_ERR,code,constructor,message,name",
    'TypeError ERR_INVALID_THIS Value of "this" must be of DOMException',
    'TypeError ERR_INVALID_THIS Value of "this" must be of DOMException',
    "AbortError 1 true",
  ]);
}, 30_000);

test("an options object without a name gives the name undefined, and the legacy constants are all there", async () => {
  const result = await sandbox.execute(`
    for (const o of [{}, { name: undefined }, { name: 1 }, { cause: 1 }, null, undefined, [], ()=>1]) {
      const e = new DOMException("m", o);
      console.log(typeof e.name, String(e.name), e.code, "cause" in e);
    }
    console.log(DOMException.DOMSTRING_SIZE_ERR, DOMException.NO_DATA_ALLOWED_ERR, DOMException.VALIDATION_ERR, DOMException.prototype.VALIDATION_ERR, new DOMException("m", "Nope").code);
    console.log(Object.keys(DOMException).length);
  `);
  expect(result.logs).toEqual([
    "string undefined 0 false",
    "string undefined 0 false",
    "string 1 0 false",
    "string undefined 0 true",
    "string null 0 false",
    "string Error 0 false",
    "string undefined 0 false",
    "string ()=>1 0 false",
    "2 6 16 16 0",
    "25",
  ]);
}, 30_000);
