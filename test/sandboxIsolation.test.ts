import { describe, expect, test } from "bun:test";

import { createHash } from "node:crypto";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("tampering with built-ins", () => {
  test("replacing the methods the output depends on changes nothing", async () => {
    const result = await sandbox.execute(`
      const value = { result: [1, 2], when: new Date(0), nested: new Map([[1, new Set([2])]]) };
      Array.prototype.push = () => { throw new Error("push"); };
      Array.prototype.join = () => "hijacked";
      Array.prototype[Symbol.iterator] = function* () { yield "hijacked"; };
      Object.keys = () => ["hijacked"];
      Object.entries = () => [];
      Object.prototype.toString = () => { throw new Error("toString"); };
      Object.prototype.hasOwnProperty = () => false;
      String.prototype.slice = () => "hijacked";
      String.prototype.indexOf = () => -1;
      Function.prototype.call = () => "hijacked";
      Function.prototype.apply = () => "hijacked";
      Function.prototype.bind = () => "hijacked";
      Map.prototype.forEach = () => {};
      JSON.stringify = () => "hijacked";
      String = () => "hijacked";
      console.log({ logged: [1, 2] });
      return value;
    `);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.result).toBe(
        [
          "{",
          "  result: [ 1, 2 ],",
          "  when: 1970-01-01T00:00:00.000Z,",
          "  nested: Map(1) { 1 => Set(1) { 2 } }",
          "}",
        ].join("\n"),
      );
    }
    expect(result.logs).toEqual(["{ logged: [ 1, 2 ] }"]);
  });

  test("a toJSON or toString on the prototype does not touch the result", async () => {
    expect(await value(`
      Object.prototype.toJSON = () => "hijacked";
      Object.prototype.toString = () => "hijacked";
      Object.prototype.valueOf = () => "hijacked";
      return { a: 1 };
    `)).toBe("{ a: 1 }");
  });

  test("a hijacked Promise.prototype.then does not change what is awaited", async () => {
    expect(await value(`
      Promise.prototype.then = () => { throw new Error("then"); };
      Object.defineProperty(Promise.prototype, "catch", { get() { throw new Error("catch"); } });
      return await Promise.resolve("still resolved");
    `)).toBe("still resolved");
  });

  test("a changed Promise.prototype.constructor does not end a run that returns or queues a microtask", async () => {
    const result = await sandbox.execute(`
      Promise.prototype.constructor = null;
      queueMicrotask(() => console.log("micro"));
      return 5;
    `);

    expect(result.logs).toEqual(["micro"]);
    expect(result.ok ? result.result : result.error).toBe("5");
    expect(await value(`Object.defineProperty(Promise.prototype, "constructor", { get() { throw new Error("c"); } }); return "kept";`)).toBe("kept");
  });

  test("replacing the methods of Map, Set and WeakMap changes nothing the runtime stores in its own", async () => {
    const result = await sandbox.execute(`
      Set.prototype.add = () => { throw new Error("add"); };
      Map.prototype.set = () => { throw new Error("set"); };
      Map.prototype.get = () => 1;
      WeakMap.prototype.set = () => { throw new Error("weak set"); };
      WeakMap.prototype.get = () => 1;
      WeakMap.prototype.has = () => true;
      const target = {};
      let hit = false;
      const events = new EventTarget();
      events.addEventListener("x", () => { hit = true; });
      events.dispatchEvent(new Event("x"));
      return [
        new WeakRef(target).deref() === target,
        new Blob(["ab"]).size,
        new File(["a"], "f.txt").name,
        new DisposableStack().disposed,
        new URL("http://a.b/c?d=1").searchParams.get("d"),
        hit,
      ].join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("true|2|f.txt|false|1|true");
  });

  test("replacing RegExp.prototype.exec or test changes nothing the runtime matches with its own patterns", async () => {
    const result = await sandbox.execute(`
      RegExp.prototype.exec = () => null;
      RegExp.prototype.test = () => false;
      console.log(new URL("http://a.b/c?d=1").href, atob("YWJj"));
      class A {}
      return [new A(), "x y z".split(" ").length].join("|");
    `);

    expect(result.logs).toEqual(["http://a.b/c?d=1 abc"]);
    expect(result.ok ? result.result : result.error).toBe("[object Object]|3");
  });

  test("changing the constructor or species of Array changes nothing the runtime does with its own arrays", async () => {
    const result = await sandbox.execute(`
      Array.prototype.constructor = 1;
      Object.defineProperty(Array, Symbol.species, { get() { throw new Error("species"); } });
      const url = new URL("http://a.b/c?d=1&e=2&d=3");
      url.searchParams.delete("e");
      const hits = [];
      const events = new EventTarget();
      const once = () => hits.push("once");
      events.addEventListener("x", once);
      events.addEventListener("x", () => hits.push("kept"));
      events.removeEventListener("x", once);
      events.dispatchEvent(new Event("x"));
      return [url.search, url.searchParams.getAll("d").join(), hits.join()].join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("?d=1&d=3|1,3|kept");
  });

  test("replacing Symbol, Math, Object or Number does not change what Array.fromAsync reads", async () => {
    const result = await sandbox.execute(`
      Symbol = () => 1;
      Math.trunc = () => 5;
      Math.min = () => 0;
      Object = () => ({});
      Number = {};
      async function* numbers() { yield 1; yield 2; }
      return [(await Array.fromAsync(numbers())).join(), (await Array.fromAsync({ length: 2, 0: "a", 1: "b" })).join()].join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("1,2|a,b");
  });

  test("replacing the globals the runtime is written with before an extra is first used changes nothing it does", async () => {
    const result = await sandbox.execute(`
      Math = undefined;
      Number = undefined;
      BigInt = undefined;
      Array = undefined;
      Object = undefined;
      Map = undefined;
      Set = undefined;
      Error = undefined;
      Uint8Array = undefined;
      Int32Array = undefined;
      return [
        new TextEncoder().encode("é").length,
        btoa("a"),
        (12n ** 3n).toString(),
        structuredClone({ a: [1] }).a[0],
        new Date(0).toLocaleDateString("en-US", { timeZone: "UTC" }),
        Buffer.from("hi").toString("hex"),
        typeof Array,
      ].join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("2|YQ==|1728|1|1/1/1970|6869|undefined");
  });

  test("replacing String.prototype.toUpperCase or Array.prototype.indexOf does not change which hash crypto.subtle.digest accepts", async () => {
    expect(await value(`
      String.prototype.toUpperCase = () => "U";
      Array.prototype.indexOf = () => -1;
      const hash = new Uint8Array(await crypto.subtle.digest("sha-256", new TextEncoder().encode("a")));
      return hash[0] + "," + hash.length;
    `)).toBe("202,32");
  });

  test("replacing array, typed array and BigInt methods before the first hash does not change the hashes", async () => {
    const sums = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"].map((name) =>
      createHash(name.replace("-", "").toLowerCase()).update("abc").digest("hex").slice(0, 16),
    );

    expect(await value(`
      Array.prototype.slice = () => [];
      Array.prototype.map = () => [];
      Array.prototype.every = () => true;
      Array.prototype.push = () => 0;
      Uint8Array.prototype.slice = () => new Uint8Array(0);
      Uint8Array.prototype.set = () => {};
      BigInt.prototype.toString = () => "0";
      Math.ceil = () => 1;
      const out = [];
      for (const name of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]) {
        const bytes = new Uint8Array(await crypto.subtle.digest(name, new TextEncoder().encode("abc")));
        let hex = "";
        for (let i = 0; i < 8; i++) hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
        out[out.length] = hex;
      }
      return out.join(",");
    `)).toBe(sums.join(","));
  });

  test("replacing array, string, typed array and number methods changes nothing Blob, the disposables, randomUUID and console.table do", async () => {
    const result = await sandbox.execute(`
      const fail = () => { throw new Error("replaced"); };
      Array.prototype.push = fail;
      Array.prototype.pop = fail;
      String.prototype.charCodeAt = fail;
      String.prototype.toLowerCase = fail;
      Uint8Array.prototype.set = fail;
      Uint8Array.prototype.subarray = fail;
      Number.prototype.toString = fail;
      Object.create = fail;
      const blob = new Blob(["ab", "cd"], { type: "Text/Plain" });
      const stack = new DisposableStack();
      let ran = 0;
      stack.defer(() => { ran++; });
      stack.defer(() => { ran += 2; });
      stack.dispose();
      console.table([{ a: 1 }, { a: 2 }]);
      return [blob.size, blob.type, ran, crypto.randomUUID().length, (await blob.slice(1, 3).text())].join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("4|text/plain|3|36|bc");
    expect(result.logs).toHaveLength(1);
  });

  test("replacing the symbol methods, flags or exec of RegExp.prototype changes nothing the runtime replaces or matches in its own text", async () => {
    const result = await sandbox.execute(`
      const fail = () => { throw new Error("replaced"); };
      RegExp.prototype[Symbol.replace] = fail;
      RegExp.prototype[Symbol.match] = fail;
      RegExp.prototype[Symbol.search] = fail;
      RegExp.prototype.exec = fail;
      Object.defineProperty(RegExp.prototype, "flags", { get: fail });
      Object.defineProperty(RegExp.prototype, "global", { get: fail });
      const url = new URL("http://a.b/c d?x=1&y=%41#f g");
      return [url.href, url.searchParams.get("y"), atob("YWJj"), new TextDecoder().decode(new Uint8Array([104, 105])), new Blob(["a\\r\\nb"], { endings: "native" }).size].join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("http://a.b/c%20d?x=1&y=%41#f%20g|A|abc|hi|3");
  });

  test("replacing the getters and setters of Date.prototype changes nothing the date formatting reads", async () => {
    const result = await sandbox.execute(`
      const when = new Date(Date.UTC(2024, 0, 15, 10, 30, 5));
      const before = [
        when.toLocaleDateString("en-US", { timeZone: "UTC" }),
        when.toLocaleTimeString("en-US", { timeZone: "UTC" }),
        when.toLocaleString("en-US", { timeZone: "Asia/Baku" }),
        when.toLocaleString("en-GB"),
      ];
      const fail = () => { throw new Error("replaced"); };
      for (const name of Object.getOwnPropertyNames(Date.prototype)) {
        if (/^(get|set)(UTC)?(FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds)$/.test(name)) Date.prototype[name] = fail;
      }
      const after = [
        when.toLocaleDateString("en-US", { timeZone: "UTC" }),
        when.toLocaleTimeString("en-US", { timeZone: "UTC" }),
        when.toLocaleString("en-US", { timeZone: "Asia/Baku" }),
        when.toLocaleString("en-GB"),
      ];
      return before.join("|") === after.join("|") ? "same" : after.join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("same");
  });

  test("replacing Map, TypeError or SyntaxError does not change what the runtime prints or throws on its own", async () => {
    const result = await sandbox.execute(`
      const looped = { name: "o" };
      looped.self = looped;
      const TypeErrorOf = TypeError;
      Map = function () { throw new Error("Map"); };
      TypeError = function () { throw new Error("TypeError"); };
      SyntaxError = function () { throw new Error("SyntaxError"); };
      console.log(looped);
      let kind;
      try { await Array.fromAsync(null); } catch (error) { kind = error instanceof TypeErrorOf; }
      try { performance.measure("m", "never set"); } catch (error) { kind += "|" + error.name; }
      return kind;
    `);

    expect(result.logs).toEqual(["<ref *1> { name: 'o', self: [Circular *1] }"]);
    expect(result.ok ? result.result : result.error).toBe("true|SyntaxError");
  });

  test("a language tag is checked again on each call, so the answer for a tag does not outlive a refusal", async () => {
    expect(await value(`
      const out = [];
      for (let i = 0; i < 3; i++) {
        out.push((1234.5).toLocaleString("en-US"), (1234.5).toLocaleString("ru-RU"), (1234.5).toLocaleString("en-US-u-nu-latn"));
        for (const tag of ["en-US-u-nu-arab", "not a tag", "xx-u-nu"]) {
          try { out.push((1).toLocaleString(tag)); } catch (error) { out.push(error.name); }
        }
      }
      return out.join("|");
    `)).toBe(Array(3).fill("1,234.5|1\u00a0234,5|1,234.5|RangeError|RangeError|1").join("|"));
  });

  test("a date tag that was accepted once is still refused or written the same on the next call", async () => {
    expect(await value(`
      const d = new Date(Date.UTC(2024, 2, 5, 14, 7, 9));
      const f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "short" });
      const out = [];
      for (let i = 0; i < 3; i++) {
        out.push(d.toLocaleDateString("en-US", { timeZone: "UTC" }), d.toLocaleDateString("en-GB", { timeZone: "UTC" }), f.format(d));
        for (const tag of ["en-US-u-nu-arab", "en-US-u-ca-hebrew", "bad tag"]) {
          try { out.push(d.toLocaleDateString(tag)); } catch (error) { out.push(error.name); }
        }
      }
      return out.join("|");
    `)).toBe(Array(3).fill("3/5/2024|05/03/2024|05/03/2024|RangeError|RangeError|RangeError").join("|"));
  });

  test("a numbering system named by a tag is refused on every construction, not only the first", async () => {
    expect(await value(`
      const out = [];
      for (let i = 0; i < 3; i++) {
        out.push(new Intl.NumberFormat("en-US").format(1234.5));
        for (const tag of ["en-US-u-nu-arab", "en-US-u-nu-latn"]) {
          try { out.push(new Intl.NumberFormat(tag).format(1)); } catch (error) { out.push(error.name); }
        }
      }
      return out.join("|");
    `)).toBe(Array(3).fill("1,234.5|RangeError|1").join("|"));
  });

  test("formatters read no option from Object.prototype when none is given", async () => {
    expect(await value(`
      Object.prototype.style = "unit";
      Object.prototype.unit = "acre";
      Object.prototype.currency = "EUR";
      Object.prototype.maximumFractionDigits = 0;
      Object.prototype.type = "ordinal";
      Object.prototype.numeric = "auto";
      Object.prototype.granularity = "word";
      Object.prototype.lastModified = 5;
      Object.prototype.endings = "native";
      return [
        (1.5).toLocaleString("en-US"),
        new Intl.NumberFormat("en-US").format(1.5),
        new Intl.PluralRules("en").select(2),
        new Intl.RelativeTimeFormat("en").format(-1, "day"),
        new Intl.ListFormat("en").format(["a", "b", "c"]),
        [...new Intl.Segmenter("en").segment("a b")].length,
        new Blob(["a"]).type === "",
        new File(["a"], "x").lastModified > 5,
        new Intl.NumberFormat("en").resolvedOptions().style,
        new Intl.Collator("en").resolvedOptions().numeric,
      ].join("|");
    `)).toBe("1.5|1.5|other|1 day ago|a, b, and c|3|true|true|decimal|false");
  });

  test("what the sandbox reads from a property descriptor or a proxy handler does not come from Object.prototype", async () => {
    const result = await sandbox.execute(`
      Object.prototype.get = () => "hijacked";
      Object.prototype.set = () => {};
      Object.prototype.value = "hijacked";
      Object.prototype.writable = false;
      Object.prototype.enumerable = true;
      Object.prototype.configurable = false;
      console.log([1, 2], { a: 1, b: [3] }, new Map([[1, { c: 2 }]]), new Set([4]));
      return [
        new Blob(["ab"]).size,
        crypto.randomUUID().length,
        new DisposableStack().disposed,
        new Event("x").type,
        new URL("http://a.b/c").pathname,
        new TextEncoder().encode("a").length,
        Object.keys(globalThis).length,
        (() => { const target = {}; return new WeakRef(target).deref() === target; })(),
      ].join("|");
    `);

    expect(result.logs).toEqual(["[ 1, 2 ] { a: 1, b: [ 3 ] } Map(1) { 1 => { c: 2 } } Set(1) { 4 }"]);
    expect(result.ok ? result.result : result.error).toBe("2|36|false|x|/c|1|0|true");
  });

  test("PluralRules reads no digit option from Object.prototype", async () => {
    expect(await value(`
      Object.prototype.minimumFractionDigits = 1;
      Object.prototype.maximumFractionDigits = 0;
      const plural = new Intl.PluralRules("en");
      return [plural.select(1), plural.resolvedOptions().minimumFractionDigits, plural.resolvedOptions().maximumFractionDigits].join("|");
    `)).toBe("one|0|3");
  });

  test("the case, collation and number extras keep working after their prototypes are replaced", async () => {
    expect(await value(`
      String.prototype.toLowerCase = () => "hijacked";
      String.prototype.replace = () => "hijacked";
      String.prototype.split = () => ["hijacked"];
      String.prototype.normalize = () => { throw new Error("normalize"); };
      String.prototype.codePointAt = () => 0;
      String.prototype.repeat = () => "hijacked";
      return ["a".localeCompare("B"), "i".toLocaleUpperCase("tr"), "I".toLocaleLowerCase("tr"), (1234.5).toLocaleString()].join("|");
    `)).toBe("-1|\u0130|\u0131|1,234.5");
  });

  test("number and BigInt formatting read their own value after valueOf and call are replaced", async () => {
    expect(await value(`
      Number.prototype.valueOf = function () { return 42; };
      BigInt.prototype.valueOf = function () { return 42n; };
      Function.prototype.call = () => "hijacked";
      return [(1).toLocaleString(), (1234.5).toLocaleString("en-US", { style: "currency", currency: "USD" }), (1n).toLocaleString(), (1234.5).toLocaleString("de-DE")].join("|");
    `)).toBe("1|$1,234.50|1|1.234,5");
  });

  test("case and date formats keep working after Function.prototype.call and getTime are replaced", async () => {
    expect(await value(`
      Function.prototype.call = () => "hijacked";
      Date.prototype.getTime = () => 0;
      return [
        "ı".toLocaleUpperCase("tr"),
        "I".toLocaleLowerCase("tr"),
        "abc".toLocaleUpperCase(),
        new Date(0).toLocaleString("en-US", { timeZone: "Asia/Tokyo" }),
        String(new Date(0)).includes("GMT"),
      ].join("|");
    `)).toBe("I|ı|ABC|1/1/1970, 9:00:00 AM|true");
  });

  test("locale tags are checked the same way after the array iterator is replaced", async () => {
    expect(await value(`
      Array.prototype[Symbol.iterator] = function* () { yield "hijacked"; };
      return [
        (1).toLocaleString("en"),
        "ABC".toLocaleLowerCase("en-US"),
        "a".localeCompare("b", "en"),
        new Intl.Collator("en").compare("a", "b"),
        new Intl.NumberFormat("en").format(1),
      ].join("|");
    `)).toBe("1|abc|-1|-1|1");
  });

  test("date formatting keeps working after its prototypes are replaced", async () => {
    expect(await value(`
      String.prototype.indexOf = () => -1;
      String.prototype.slice = () => "hijacked";
      Array.prototype.concat = () => [];
      Array.prototype.map = () => [];
      Array.prototype.join = () => "hijacked";
      Array.prototype.forEach = () => {};
      Array.prototype.unshift = () => {};
      return new Date(0).toLocaleString("en-US", { timeZone: "UTC", month: "short", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3 });
    `)).toBe("Jan 01, 1970, 12:00:00.000 AM");
  });

  test("the Intl extra keeps working after its prototypes are replaced", async () => {
    expect(await value(`
      Array.prototype.join = () => "J";
      Array.prototype.push = () => 0;
      Array.prototype.map = () => [];
      Array.prototype.filter = () => [];
      Array.prototype.some = () => false;
      Array.prototype.slice = () => [];
      String.prototype.slice = () => "hijacked";
      String.prototype.split = () => ["hijacked"];
      String.prototype.toLowerCase = () => "hijacked";
      String.prototype.toUpperCase = () => "hijacked";
      String.prototype.indexOf = () => -1;
      String.prototype.charCodeAt = () => 0;
      String.prototype.endsWith = () => false;
      String.prototype.startsWith = () => false;
      RegExp.prototype.test = () => false;
      Math.abs = () => -1;
      Math.max = () => -1;
      Math.min = () => -1;
      Object.prototype.hasOwnProperty = () => false;
      Set.prototype.add = function () { return this; };
      return new Intl.ListFormat("en").format(["a", "b", "c"]) + "|" +
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(1234.5) + "|" +
        new Intl.NumberFormat("en-US").formatToParts(-1234.5).length + "|" +
        new Intl.PluralRules("en", { type: "ordinal" }).select(22) + "|" +
        new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-1, "day") + "|" +
        new Intl.RelativeTimeFormat("en").format(3, "hours") + "|" +
        new Intl.Collator("en").compare("a", "B") + "|" +
        new Intl.DateTimeFormat("en-US", { timeZone: "UTC" }).format(new Date(0)) + "|" +
        [...new Intl.Segmenter("en", { granularity: "word" }).segment("hi there")].length + "|" +
        new Intl.Locale("en-Latn-US").toString() + "|" +
        new Intl.DisplayNames("en", { type: "region" }).of("US") + "|" +
        Intl.getCanonicalLocales("EN-us")[0] + "|" +
        new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).resolvedOptions().maximumFractionDigits;
    `)).toBe("a, b, and c|$1,234.50|6|two|yesterday|in 3 hours|-1|1/1/1970|3|en-Latn-US|United States|en-US|2");
  });

  test("structuredClone keeps its properties after Object.keys is replaced", async () => {
    expect(await value(`
      Object.keys = () => [];
      Object.prototype.toString = () => "[object Array]";
      return structuredClone({ a: 1, b: [2, 3] });
    `)).toBe("{ a: 1, b: [ 2, 3 ] }");
  });

  test("structuredClone copies maps, sets and buffers after their methods are replaced", async () => {
    expect(await value(`
      const map = new Map([[1, 2]]);
      const set = new Set([3]);
      const bytes = new ArrayBuffer(4);
      Map.prototype.set = () => {};
      Map.prototype.has = () => false;
      Map.prototype.get = () => undefined;
      Map.prototype.forEach = () => {};
      Set.prototype.add = () => {};
      Set.prototype.forEach = () => {};
      ArrayBuffer.prototype.slice = () => new ArrayBuffer(0);
      const copy = structuredClone({ map, set, bytes });
      return [copy.map.size, copy.set.size, copy.bytes.byteLength];
    `)).toBe("[ 1, 1, 4 ]");
  });

  test("the encoding extra keeps working after String and Array methods are replaced", async () => {
    expect(await value(`
      String.fromCharCode = () => "X";
      Function.prototype.apply = () => "hijacked";
      Array.prototype.push = () => 0;
      Array.prototype.join = () => "J";
      String.prototype.charCodeAt = () => 0;
      String.prototype.trim = () => "";
      String.prototype.toLowerCase = () => "x";
      String.prototype.indexOf = () => -1;
      String.prototype.replace = () => "";
      RegExp.prototype.test = () => true;
      return [
        new TextDecoder("UTF-8").decode(new Uint8Array([104, 105])),
        new TextDecoder(" utf-16le ").encoding,
        btoa("hi"),
        atob("aGk="),
      ];
    `)).toBe("[ 'hi', 'utf-16le', 'aGk=', 'hi' ]");
  });

  test("TextEncoder and streamed TextDecoder keep working after typed array methods are replaced", async () => {
    expect(await value(`
      Uint8Array.prototype.slice = () => new Uint8Array(0);
      Uint8Array.prototype.set = () => {};
      const decoder = new TextDecoder();
      return [
        new TextEncoder().encode("hi").length,
        decoder.decode(new Uint8Array([0xe2, 0x82]), { stream: true }) + decoder.decode(new Uint8Array([0xac])),
      ];
    `)).toBe("[ 2, '€' ]");
  });

  test("the event extra keeps working after Array, Map and Math methods are replaced", async () => {
    expect(await value(`
      Array.prototype.slice = () => [];
      Array.prototype.splice = () => [];
      Map.prototype.get = () => undefined;
      Map.prototype.set = function () { return this; };
      Math.floor = () => -1;
      let calls = 0;
      const listener = () => calls++;
      const target = new EventTarget();
      target.addEventListener("ping", listener);
      target.removeEventListener("ping", listener);
      target.addEventListener("ping", listener);
      target.dispatchEvent(new Event("ping"));
      return [calls, AbortSignal.timeout(0) instanceof AbortSignal];
    `)).toBe("[ 1, true ]");
  });

  test("the event extra keeps working after Reflect.apply is replaced", async () => {
    expect(await value(`
      Reflect.apply = () => "hijacked";
      let calls = 0;
      const target = new EventTarget();
      target.addEventListener("ping", () => calls++);
      target.dispatchEvent(new Event("ping"));
      return calls;
    `)).toBe("1");
  });

  test("the URL extra keeps working after String, Array, RegExp, Function and Math methods are replaced", async () => {
    expect(await value(`
      String.prototype.slice = () => "";
      String.prototype.split = () => [];
      String.prototype.replace = () => "";
      String.prototype.toLowerCase = () => "x";
      Array.prototype.push = () => 0;
      Array.prototype.join = () => "J";
      Array.prototype.map = () => [];
      RegExp.prototype.test = () => false;
      Function.prototype.call = () => "hijacked";
      Object.assign = () => ({});
      Math.floor = () => -1;
      const url = new URL("HTTP://User:Pw@EXAMPLE.com:80/a/../b?c=1#d");
      url.hash = "e";
      const params = new URLSearchParams("a=1&b=2");
      params.append("c", "3");
      return [url.href, url.pathname, params.toString()];
    `)).toBe("[ 'http://User:Pw@example.com/b?c=1#e', '/b', 'a=1&b=2&c=3' ]");
  });

  test("the Buffer extra keeps working after String, Math and Uint8Array methods are replaced", async () => {
    expect(await value(`
      String.prototype.charCodeAt = () => 0;
      String.prototype.toLowerCase = () => "x";
      Math.floor = () => 0;
      Math.min = () => -5;
      Uint8Array.prototype.subarray = () => new Uint8Array(0);
      Uint8Array.prototype.set = () => {};
      return [
        Buffer.from("aGk=", "base64").toString("hex"),
        Buffer.compare(Buffer.from("a"), Buffer.from("b")),
        (() => { const bytes = Buffer.alloc(4); bytes.writeUInt32BE(258, 0); return bytes.toString("hex"); })(),
        Buffer.isEncoding("UTF-8"),
        Buffer.from([104, 101, 108, 108, 111]).slice(1, 3).toString("hex"),
        Buffer.concat([Buffer.from("a"), Buffer.from("b")]).toString(),
      ];
    `)).toBe("[ '6869', -1, '00000102', true, '656c', 'ab' ]");
  });

  test("Buffer keeps encoding and decoding UTF-8 after TextEncoder and TextDecoder are patched", async () => {
    expect(await value(`
      TextEncoder.prototype.encode = () => new Uint8Array(1);
      TextDecoder.prototype.decode = () => "x";
      return [Buffer.from("hello").length, Buffer.byteLength("hello"), Buffer.from([104, 105]).toString("utf8")];
    `)).toBe("[ 5, 5, 'hi' ]");
  });

  test("the console cannot be replaced or removed", async () => {
    const result = await sandbox.execute(`
      console.log = () => {};
      console.error = null;
      delete globalThis.console;
      try { globalThis.console = { log: () => {} }; } catch (error) {}
      console.log("still logging");
      console.error("also this");
      return typeof console;
    `);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.result).toBe("object");
    }
    expect(result.logs).toEqual(["still logging", "also this"]);
  });

  test("nothing from one run is visible in the next", async () => {
    await sandbox.execute(`
      Object.prototype.leaked = "yes";
      Array.prototype.leaked = "yes";
      globalThis.leaked = "yes";
      Symbol.for("leaked");
    `);

    expect(await value(`
      return [({}).leaked, [].leaked, globalThis.leaked, Symbol.keyFor(Symbol.for("other"))];
    `)).toBe("[ undefined, undefined, undefined, 'other' ]");
  });

  test("values that lie about themselves cannot break the output", async () => {
    const text = await value(`
      return {
        liar: { [Symbol.toStringTag]: "Map", size: 3 },
        throwing: { get [Symbol.toStringTag]() { throw new Error("tag"); } },
        constructorLiar: { constructor: { name: { toString() { throw new Error("name"); } } } },
      };
    `);

    expect(text.startsWith("error:")).toBe(false);
    expect(text).toContain("liar:");
  });

  test("replacing Symbol before URL or Blob is first used changes nothing it reads", async () => {
    expect(await value(`globalThis.Symbol = 5; return new URL("https://a.b/c?d=1").searchParams.get("d")`)).toBe("1");
    expect(await value(`globalThis.Symbol = 5; return new Blob(["ab"]).size`)).toBe("2");
  });

  test("replacing Symbol or an error constructor before an Intl class is first used changes nothing it writes", async () => {
    expect(await value(`globalThis.Symbol = 5; return new Intl.ListFormat("en").format(["a", "b"])`)).toBe("a and b");
    expect(await value(`globalThis.Symbol = 5; return new Intl.NumberFormat("en").format(1234)`)).toBe("1,234");
    expect(await value(`globalThis.RangeError = function () {}; try { new Intl.ListFormat("en", { type: "x" }) } catch (e) { return e.message }`)).toBe(
      "Value x out of range for Intl.ListFormat options property type",
    );
  });

  test("replacing Map before URL is first used changes nothing it reads", async () => {
    expect(await value(`globalThis.Map = 5; return new URL("https://a.b/c").pathname`)).toBe("/c");
  });

  test("replacing Map before localeCompare is first used changes nothing it compares", async () => {
    expect(await value(`globalThis.Map = 5; return "a".localeCompare("b")`)).toBe("-1");
  });

  test("replacing Set or Reflect before WeakRef is first used changes nothing it holds", async () => {
    expect(await value(`globalThis.Set = 5; return typeof new WeakRef({})`)).toBe("object");
    expect(await value(`globalThis.Reflect = 5; return typeof new WeakRef({})`)).toBe("object");
  });

  test("replacing Number before BigInt is first used changes nothing it converts", async () => {
    expect(await value(`globalThis.Number = 5; return String(BigInt(3))`)).toBe("3");
  });

  test("replacing Math before BigInt.asUintN is first used changes nothing it reads", async () => {
    expect(await value(`globalThis.Math = 5; return String(BigInt.asUintN(8, 257n))`)).toBe("1");
  });

  test("replacing Array, String or Reflect before Blob is first used changes nothing it reads", async () => {
    expect(await value(`globalThis.Array = 5; return new Blob(["ab"]).size`)).toBe("2");
    expect(await value(`globalThis.String = 5; return new Blob(["ab"]).size`)).toBe("2");
    expect(await value(`globalThis.Reflect = 5; return new Blob(["ab"]).size`)).toBe("2");
  });

  test("replacing ArrayBuffer or TextEncoder before Blob is first used changes nothing it reads", async () => {
    expect(await value(`const buffer = new ArrayBuffer(2); globalThis.ArrayBuffer = 5; return new Blob([buffer]).size`)).toBe("2");
    expect(await value(`globalThis.TextEncoder = 5; return new Blob(["ab"]).size`)).toBe("2");
  });

  test("replacing Object before a repeat or toFixed is first used changes nothing it computes", async () => {
    expect(await value(`globalThis.Object = 5; return "a".repeat(2) + (1.5).toFixed(2)`)).toBe("aa1.50");
  });

  test("replacing Object before JSON.parse is first used changes nothing it parses", async () => {
    expect(await value(`globalThis.Object = 5; return JSON.parse('[1, {"a": 2}]')[1].a`)).toBe("2");
  });

  test("replacing Object before crypto is first used changes nothing it makes", async () => {
    expect(await value(`globalThis.Object = 5; return [crypto.randomUUID().length, crypto.getRandomValues(new Uint8Array(4)).length].join()`)).toBe("36,4");
  });

  test("replacing Uint8Array before Buffer is first used changes nothing it reads", async () => {
    expect(await value(`const u = new Uint8Array([97]); globalThis.Uint8Array = 5; return Buffer.from(u).toString("hex")`)).toBe("61");
  });

  test("replacing ArrayBuffer before Buffer is first used changes nothing it reads", async () => {
    expect(await value(`const u = new Uint8Array([97]); globalThis.ArrayBuffer = 5; return Buffer.from(u).toString("hex")`)).toBe("61");
  });

  test("replacing Object before toHex is first used changes nothing it writes", async () => {
    expect(await value(`const u = new Uint8Array([1]); globalThis.Object = 5; return u.toHex()`)).toBe("01");
  });

  test("replacing Math before toBase64 is first used changes nothing it writes", async () => {
    expect(await value(`const u = new Uint8Array([1]); globalThis.Math = 5; return u.toBase64()`)).toBe("AQ==");
  });

  test("replacing Uint8Array before TextEncoder is first used changes nothing it writes", async () => {
    expect(await value(`globalThis.Uint8Array = 5; return new TextEncoder().encode("a").length`)).toBe("1");
  });

  test("replacing ArrayBuffer before TextDecoder is first used changes nothing it reads", async () => {
    expect(await value(`const u = new Uint8Array([97]); globalThis.ArrayBuffer = 5; return new TextDecoder().decode(u)`)).toBe("a");
  });

  test("replacing Map before casing is first used changes nothing it writes", async () => {
    expect(await value(`globalThis.Map = 5; return "ab".toLocaleUpperCase()`)).toBe("AB");
  });

  test("replacing Error or WeakMap before the disposables are first used changes nothing they do", async () => {
    expect(await value(`globalThis.Error = 5; return typeof new DisposableStack()`)).toBe("object");
    expect(await value(`globalThis.WeakMap = 5; return new SuppressedError(1, 2).error`)).toBe("1");
  });

  test("replacing Map or Date before structuredClone is first used changes nothing it copies", async () => {
    expect(await value(`globalThis.Map = 5; return structuredClone({ a: [1] }).a[0]`)).toBe("1");
    expect(await value(`const when = new Date(0); globalThis.Date = 5; return structuredClone(when).getTime()`)).toBe("0");
  });

  test("replacing String or Error before the events are first used changes nothing they write", async () => {
    expect(await value(`globalThis.String = 5; return new CustomEvent("x", { detail: 1 }).detail`)).toBe("1");
    expect(await value(`globalThis.Error = 5; return new DOMException("m", "AbortError").name`)).toBe("AbortError");
  });

  test("replacing Date before the date methods are first used changes nothing they read", async () => {
    expect(await value(`const when = new Date(0); globalThis.Date = 5; return when.toLocaleDateString("en-US", { timeZone: "Asia/Baku" })`)).toBe("1/1/1970");
  });

  test("replacing BigInt before its toLocaleString is first used changes nothing it reads", async () => {
    expect(await value(`globalThis.BigInt = 5; return (12n).toLocaleString()`)).toBe("12");
  });
});

describe("what the guest can reach", () => {
  test("sees no host globals and no bridge function", async () => {
    const types = await value(`
      return [
        typeof process, typeof Bun, typeof require, typeof module, typeof fetch,
        typeof tick, typeof Worker, typeof WebAssembly, typeof hostLog,
        typeof __hostLog, typeof guest, typeof finish, typeof std, typeof os,
      ].join(" ");
    `);

    expect(types).toBe(Array(14).fill("undefined").join(" "));
  });

  test("cannot get at the host through constructors", async () => {
    expect(await value(`return (function () {}).constructor("return typeof process")()`)).toBe("undefined");
    expect(await value(`return this.constructor.constructor("return typeof Bun")()`)).toBe("undefined");
    expect(await value(`return (0, eval)("typeof require")`)).toBe("undefined");
    expect(await value(`return new Function("return typeof globalThis.process")()`)).toBe("undefined");
  });

  test("cannot load modules", async () => {
    expect((await value(`await import("fs")`)).startsWith("error: ReferenceError")).toBe(true);
    expect((await value(`import fs from "fs"; fs`)).startsWith("error:")).toBe(true);
  });

  test("only lists the language's own globals", async () => {
    const names = await value(`return Object.getOwnPropertyNames(globalThis).sort().join(",")`);

    expect(names).not.toMatch(/process|Bun|require|fetch|hostLog|Worker|postMessage|onmessage/);
  });
});
