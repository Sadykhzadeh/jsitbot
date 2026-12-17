import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Members of URLSearchParams, URL and File called on something else, as Node 26.13.0 refuses them.
test("URLSearchParams members refuse another receiver before their arguments", async () => {
  const result = await sandbox.execute(`
    const P = URLSearchParams.prototype;
    const get = Object.getOwnPropertyDescriptor(P, "size").get;
    const calls = [() => P.append.call({}), () => P.get.call({}), () => P.forEach.call({}, "a"), () => P.toString.call({}), () => P.entries.call(1), () => P.sort.call(undefined), () => get.call({})];
    for (const f of calls) { try { f(); console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) } }
    console.log(new URLSearchParams("a=1").get("a"));
  `);
  const line = 'TypeError ERR_INVALID_THIS Value of "this" must be of type URLSearchParams';
  expect(result.logs).toEqual([line, line, line, line, line, line, line, "1"]);
}, 30_000);

test("URL toString and toJSON refuse another receiver, and File getters name File", async () => {
  const result = await sandbox.execute(`
    for (const f of [() => URL.prototype.toString.call({}), () => URL.prototype.toJSON.call({}),
      () => Object.getOwnPropertyDescriptor(File.prototype, "name").get.call(new Blob([])), () => Object.getOwnPropertyDescriptor(File.prototype, "lastModified").get.call({})]) {
      try { f(); console.log("no error") } catch (e) { console.log(e.name, e.code, e.message) }
    }
    console.log(String(new URL("http://a.test/")), JSON.stringify(new URL("http://a.test/")));
  `);
  expect(result.logs).toEqual([
    "TypeError undefined Receiver must be an instance of class URL",
    "TypeError undefined Receiver must be an instance of class URL",
    'TypeError ERR_INVALID_THIS Value of "this" must be of type File',
    'TypeError ERR_INVALID_THIS Value of "this" must be of type File',
    'http://a.test/ "http://a.test/"',
  ]);
}, 30_000);
