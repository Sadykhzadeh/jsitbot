import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import { DEFAULT_SANDBOX_OPTIONS } from "../src/services/sandbox/types";
import { measure } from "./helpers/measure";

// These cases check what the globals give, not how quickly; a busy machine
// gets the same answers from a longer clock.
const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("globals that are evaluated when first used", () => {
  test("are there to be found, and look like any other global", async () => {
    expect(await value(`return typeof structuredClone`)).toBe("function");
    expect(await value(`return "structuredClone" in globalThis`)).toBe("true");
    expect(await value(`return Object.keys(globalThis).includes("structuredClone")`)).toBe("false");
  });

  test("can be replaced by the program", async () => {
    expect(await value(`structuredClone = 5; return structuredClone`)).toBe("5");
    expect(await value(`globalThis.structuredClone = () => "mine"; return structuredClone()`)).toBe("mine");
  });

  test("do not give the program a way to ask the host for anything", async () => {
    expect(await value(`return [typeof loadExtra, typeof guestExtras, typeof indirectEval].join()`)).toBe(
      "undefined,undefined,undefined",
    );
  });

  test("keep working when the program has replaced the built-ins they rely on", async () => {
    expect(
      await value(`
        const define = Object.defineProperty;
        Object.defineProperty = () => { throw new Error("tampered") };
        globalThis.eval = () => { throw new Error("tampered eval") };
        return typeof structuredClone;
      `),
    ).toBe("function");
  });

  test("are not carried into the next run", async () => {
    await sandbox.execute(`structuredClone = "gone"; structuredClone`);

    expect(await value(`return typeof structuredClone`)).toBe("function");
  });
});

describe("structuredClone", () => {
  test("copies plain data, containers and typed arrays", async () => {
    expect(
      await value(`
        const original = {
          list: [1, { nested: new Date(0) }],
          map: new Map([[1, new Set([2])]]),
          pattern: /x/gi,
          big: 10n,
          bytes: new Uint8Array([1, 2, 3]),
        };
        const copy = structuredClone(original);
        return [
          copy !== original, copy.list !== original.list, copy.list[1].nested instanceof Date,
          copy.list[1].nested.getTime() === 0, copy.map.get(1).has(2), copy.pattern.flags,
          copy.big === 10n, copy.bytes.join(""), copy.bytes.buffer !== original.bytes.buffer,
        ].join();
      `),
    ).toBe("true,true,true,true,true,gi,true,123,true");
  });

  test("keeps cycles and shared references", async () => {
    expect(
      await value(`
        const shared = { n: 1 };
        const original = { a: shared, b: shared, items: [] };
        original.self = original;
        original.items.push(original);
        const copy = structuredClone(original);
        return [copy.self === copy, copy.items[0] === copy, copy.a === copy.b, copy.a !== shared].join();
      `),
    ).toBe("true,true,true,true");
  });

  test("does not keep prototypes or functions on the way", async () => {
    expect(await value(`class P { x = 1 }; return structuredClone(new P()).constructor === Object`)).toBe("true");
    expect(await value(`return structuredClone(new Date(5)) instanceof Date`)).toBe("true");
  });

  test("copies a property named __proto__ as a property, not as a prototype", async () => {
    const code = `
      const copy = structuredClone(JSON.parse('{"__proto__": {"polluted": true}, "n": 1}'));
      return JSON.stringify([copy.polluted, Object.keys(copy), Object.getPrototypeOf(copy) === Object.prototype]);
    `;
    expect(await value(code)).toBe('[null,["__proto__","n"],true]');
  });

  test("copies errors with their type, message and cause", async () => {
    expect(
      await value(`
        const copy = structuredClone(new RangeError("r", { cause: { n: 1 } }));
        return [copy instanceof RangeError, copy.message, copy.cause.n].join();
      `),
    ).toBe("true,r,1");
  });

  test("copies a DOMException with its name, message and code", async () => {
    expect(
      await value(`
        const copy = structuredClone(new DOMException("stop", "AbortError"));
        return [copy instanceof DOMException, copy.name, copy.message, copy.code].join();
      `),
    ).toBe("true,AbortError,stop,20");
  });

  test("refuses with a DOMException named DataCloneError, as a browser does", async () => {
    expect(
      await value(`
        try { structuredClone(() => 1) } catch (e) {
          return [e instanceof DOMException, e instanceof Error, e.name, e.code, e.constructor === DOMException].join();
        }
      `),
    ).toBe("true,true,DataCloneError,25,true");
  });

  test("still refuses when the program has replaced DOMException", async () => {
    expect(await value(`DOMException = 5; structuredClone(() => 1)`)).toContain("DataCloneError");
  });

  test("refuses what cannot be copied, with the error name a browser uses", async () => {
    expect(await value(`structuredClone(() => 1)`)).toBe("error: DOMException [DataCloneError]: () => 1 could not be cloned.");
    expect(await value(`structuredClone({ f() {} })`)).toContain("DataCloneError");
    expect(await value(`structuredClone(Symbol("s"))`)).toBe("error: DOMException [DataCloneError]: Symbol(s) could not be cloned.");
    expect(await value(`structuredClone(new WeakMap())`)).toContain("DataCloneError");
    expect(await value(`structuredClone()`)).toBe(
      'error: TypeError [ERR_MISSING_ARGS]: The "The value argument must be specified" argument must be specified',
    );
  });

  test("a structure nested too deep is the run's own stack overflow", async () => {
    const result = await sandbox.execute(`
      let deep = []; for (let i = 0; i < 100000; i++) deep = [deep];
      structuredClone(deep);
    `);

    expect(result.ok).toBe(false);
    expect((await sandbox.execute("1 + 1")).ok).toBe(true);
  });
});

describe("TextEncoder and TextDecoder", () => {
  test("encode text as UTF-8", async () => {
    expect(await value(`return new TextEncoder().encode("aé€😀").join()`)).toBe("97,195,169,226,130,172,240,159,152,128");
    expect(await value(`return new TextEncoder().encode().length`)).toBe("0");
    expect(await value(`return new TextEncoder().encoding`)).toBe("utf-8");
    expect(await value(`return new TextEncoder().encode("a") instanceof Uint8Array`)).toBe("true");
  });

  test("encode a lone surrogate as U+FFFD", async () => {
    expect(await value(String.raw`return new TextEncoder().encode("\ud800a").join()`)).toBe("239,191,189,97");
  });

  test("encodeInto stops before a character that does not fit", async () => {
    expect(
      await value(`
        const target = new Uint8Array(4);
        const result = new TextEncoder().encodeInto("a€€", target);
        return [result.read, result.written, target.join()].join(" ");
      `),
    ).toBe("2 4 97,226,130,172");
  });

  test("decode UTF-8 from buffers and views", async () => {
    expect(await value(`return new TextDecoder().decode(new Uint8Array([97, 195, 169, 226, 130, 172, 240, 159, 152, 128]))`)).toBe("aé€😀");
    expect(await value(`return new TextDecoder().decode(new Uint8Array([104, 105]).buffer)`)).toBe("hi");
    expect(await value(`return new TextDecoder().decode(new Uint8Array([0, 104, 105, 0]).subarray(1, 3))`)).toBe("hi");
    expect(await value(`return new TextDecoder().decode()`)).toBe("");
  });

  test("decoding replaces what is not valid, once for each broken sequence", async () => {
    expect(await value(`return new TextDecoder().decode(new Uint8Array([97, 0xff, 98, 0xc3, 99, 0xe2, 0x82, 100]))`)).toBe("a\ufffdb\ufffdc\ufffdd");
    expect(await value(`return new TextDecoder().decode(new Uint8Array([0xed, 0xa0, 0x80]))`)).toBe("\ufffd\ufffd\ufffd");
  });

  test("a leading byte order mark is dropped unless asked to keep it", async () => {
    expect(await value(`return new TextDecoder().decode(new Uint8Array([0xef, 0xbb, 0xbf, 97])).length`)).toBe("1");
    expect(await value(`return new TextDecoder("utf-8", { ignoreBOM: true }).decode(new Uint8Array([0xef, 0xbb, 0xbf, 97])).length`)).toBe("2");
  });

  test("stream keeps the start of a character for the next chunk", async () => {
    const split = `
      const decoder = new TextDecoder();
      const euro = [0xe2, 0x82, 0xac];
      return JSON.stringify([
        decoder.decode(new Uint8Array([97, ...euro.slice(0, 2)]), { stream: true }),
        decoder.decode(new Uint8Array([euro[2], 98]), { stream: true }),
        decoder.decode(),
      ]);
    `;
    expect(await value(split)).toBe('["a","€b",""]');

    const bytewise = `
      const decoder = new TextDecoder();
      const bytes = new TextEncoder().encode("a😀€");
      let out = "";
      for (const byte of bytes) out += decoder.decode(new Uint8Array([byte]), { stream: true });
      return out + decoder.decode();
    `;
    expect(await value(bytewise)).toBe("a😀€");
  });

  test("a sequence that is still open at the end of the stream is replaced, and the decoder starts afresh", async () => {
    const code = `
      const decoder = new TextDecoder();
      const first = decoder.decode(new Uint8Array([0xe2, 0x82]), { stream: true });
      const last = decoder.decode();
      return JSON.stringify([first, last, decoder.decode(new Uint8Array([0xac]))]);
    `;
    expect(await value(code)).toBe('["","�","�"]');
  });

  test("a byte order mark split over chunks is dropped once, at the start only", async () => {
    const code = `
      const decoder = new TextDecoder();
      let out = decoder.decode(new Uint8Array([0xef, 0xbb]), { stream: true });
      out += decoder.decode(new Uint8Array([0xbf, 97, 0xef, 0xbb, 0xbf]), { stream: true });
      out += decoder.decode();
      return JSON.stringify(out);
    `;
    expect(await value(code)).toBe('"a﻿"');
  });

  test("fatal turns invalid input into an error", async () => {
    expect(await value(`return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array([0xff]))`)).toBe(
      "error: TypeError: The encoded data was not valid for encoding utf-8",
    );
    expect(await value(`return new TextDecoder("utf8", { fatal: true }).fatal`)).toBe("true");
  });

  test("an encoding that is not there is refused, and a wrong input says so", async () => {
    expect(await value(`return new TextDecoder("shift_jis")`)).toBe('error: RangeError [ERR_ENCODING_NOT_SUPPORTED]: The "shift_jis" encoding is not supported');
    expect(await value(`return new TextDecoder().decode("text")`)).toContain("TypeError");
  });

  test("round trip text of any size", async () => {
    expect(
      await value(`
        const text = "añ€😀 ".repeat(20000);
        return new TextDecoder().decode(new TextEncoder().encode(text)) === text;
      `),
    ).toBe("true");
  });
});

describe("atob and btoa", () => {
  test("encode and decode base64", async () => {
    expect(await value(`return btoa("Hello, World!")`)).toBe("SGVsbG8sIFdvcmxkIQ==");
    expect(await value(`return atob("SGVsbG8sIFdvcmxkIQ==")`)).toBe("Hello, World!");
    expect(await value(`return [btoa(""), btoa("a"), btoa("ab"), btoa("abc")].join()`)).toBe(",YQ==,YWI=,YWJj");
    expect(await value(`return btoa(String.fromCharCode(0, 255, 128))`)).toBe("AP+A");
  });

  test("decode without padding and ignore whitespace", async () => {
    expect(await value(`return atob("YQ")`)).toBe("a");
    expect(await value(String.raw`return atob(" YW Jj\n")`)).toBe("abc");
  });

  test("round trip every byte", async () => {
    expect(
      await value(`
        let all = "";
        for (let i = 0; i < 256; i++) all += String.fromCharCode(i);
        return atob(btoa(all)) === all;
      `),
    ).toBe("true");
  });

  test("refuse what is not Latin-1 or not base64, with the error name a browser uses", async () => {
    expect(await value(`btoa("€")`)).toBe("error: DOMException [InvalidCharacterError]: Invalid character");
    expect(await value(`atob("a")`)).toContain("InvalidCharacterError");
    expect(await value(`atob("ab$d")`)).toContain("InvalidCharacterError");
    expect(await value(`atob("YQ=")`)).toContain("InvalidCharacterError");
    expect(await value(`btoa()`)).toContain("TypeError");
  });

  test("carry UTF-8 text through the usual trick", async () => {
    expect(
      await value(`
        const bytes = new TextEncoder().encode("héllo 😀");
        const encoded = btoa(String.fromCharCode(...bytes));
        return new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
      `),
    ).toBe("héllo 😀");
  });
});

describe("crypto", () => {
  test("randomUUID gives version 4 identifiers that do not repeat", async () => {
    expect(
      await value(`
        const seen = new Set();
        for (let i = 0; i < 2000; i++) seen.add(crypto.randomUUID());
        const all = [...seen];
        return [seen.size, all.every((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id))].join();
      `),
    ).toBe("2000,true");
  });

  test("every run starts from somewhere else", async () => {
    const first = await value(`return crypto.randomUUID() + crypto.getRandomValues(new Uint32Array(2)).join()`);
    const second = await value(`return crypto.randomUUID() + crypto.getRandomValues(new Uint32Array(2)).join()`);

    expect(first).not.toBe(second);
  });

  test("getRandomValues fills the array it is given and hands it back", async () => {
    expect(
      await value(`
        const array = new Uint32Array(8);
        const same = crypto.getRandomValues(array) === array;
        return [same, array.some((n) => n !== 0), new Set(array).size].join();
      `),
    ).toBe("true,true,8");
  });

  test("getRandomValues works on every integer type and leaves bytes outside a view alone", async () => {
    expect(
      await value(`
        const types = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, BigInt64Array, BigUint64Array];
        const filled = types.every((Type) => crypto.getRandomValues(new Type(16)).some((n) => n != 0));
        const buffer = new Uint8Array(32);
        crypto.getRandomValues(buffer.subarray(8, 24));
        const edges = [...buffer.subarray(0, 8), ...buffer.subarray(24)].every((n) => n === 0);
        const middle = buffer.subarray(8, 24).some((n) => n !== 0);
        return [filled, edges, middle].join();
      `),
    ).toBe("true,true,true");
  });

  test("the bytes are spread evenly", async () => {
    expect(
      await value(`
        const bytes = crypto.getRandomValues(new Uint8Array(65536));
        const counts = new Array(256).fill(0);
        let ones = 0;
        for (const byte of bytes) {
          counts[byte]++;
          for (let bit = 0; bit < 8; bit++) ones += (byte >> bit) & 1;
        }
        const mean = bytes.reduce((sum, n) => sum + n, 0) / bytes.length;
        return [
          counts.every((n) => n > 150 && n < 370),
          Math.abs(mean - 127.5) < 2,
          Math.abs(ones / (bytes.length * 8) - 0.5) < 0.01,
        ].join();
      `),
    ).toBe("true,true,true");
  });

  test("refuses what a browser refuses", async () => {
    expect(await value(`crypto.getRandomValues(new Float64Array(2))`)).toBe(
      "error: DOMException [TypeMismatchError]: The data argument must be an integer-type TypedArray",
    );
    expect(await value(`crypto.getRandomValues([1, 2])`)).toBe(
      "error: TypeError: Failed to execute 'getRandomValues' on 'Crypto': 1st argument is not an ArrayBufferView.",
    );
    expect(await value(`crypto.getRandomValues(new Uint8Array(65537))`)).toBe(
      "error: DOMException [QuotaExceededError]: The requested length exceeds 65,536 bytes",
    );
    expect(await value(`return crypto.getRandomValues(new Uint8Array(65536)).length`)).toBe("65536");
  });

  test("has only digest on its subtle", async () => {
    expect(
      await value(`return [typeof crypto.subtle, Object.prototype.toString.call(crypto), Object.prototype.toString.call(crypto.subtle), Object.getOwnPropertyNames(Object.getPrototypeOf(crypto.subtle)).join()].join()`),
    ).toBe("object,[object Crypto],[object SubtleCrypto],constructor,digest");
  });
});

describe("crypto.subtle.digest", () => {
  const ALGORITHMS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];
  // Around the edges of one and two blocks of 64 and 128 bytes, where the padding changes shape.
  const LENGTHS = [0, 1, 3, 55, 56, 57, 63, 64, 65, 111, 112, 113, 119, 120, 127, 128, 129, 200, 1000];

  function bytesOf(length: number): Uint8Array<ArrayBuffer> {
    return Uint8Array.from({ length }, (_, i) => (i * 31 + 7) & 255);
  }

  async function hostHex(algorithm: string, bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const hash = new Uint8Array(await crypto.subtle.digest(algorithm, bytes));
    return [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function guestHex(algorithm: string, length: number): Promise<string> {
    return value(`
      const bytes = Uint8Array.from({ length: ${length} }, (_, i) => (i * 31 + 7) & 255);
      const hash = await crypto.subtle.digest("${algorithm}", bytes);
      return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
    `);
  }

  test("gives the hash the platform gives, for every length around a block", async () => {
    for (const algorithm of ALGORITHMS) {
      for (const length of LENGTHS) {
        expect(await guestHex(algorithm, length)).toBe(await hostHex(algorithm, bytesOf(length)));
      }
    }
  }, 30_000);

  test("knows the usual examples", async () => {
    const hash = (algorithm: string, text: string) =>
      value(`
        const hash = await crypto.subtle.digest("${algorithm}", new TextEncoder().encode("${text}"));
        return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
      `);

    expect(await hash("SHA-1", "abc")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(await hash("SHA-256", "abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(await hash("SHA-256", "hello")).toBe("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
    expect(await hash("SHA-384", "abc")).toBe(
      "cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7",
    );
    expect(await hash("SHA-512", "abc")).toBe(
      "ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f",
    );
  });

  test("takes the algorithm in any case or as an object, and any buffer or view", async () => {
    expect(
      await value(`
        const text = new TextEncoder().encode("abc");
        const hex = async (hash) => [...new Uint8Array(await hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
        const wanted = await hex(crypto.subtle.digest("SHA-256", text));
        const padded = new Uint8Array([9, 9, ...text, 9]);
        return [
          wanted === await hex(crypto.subtle.digest("sha-256", text)),
          wanted === await hex(crypto.subtle.digest({ name: "Sha-256" }, text)),
          wanted === await hex(crypto.subtle.digest("SHA-256", text.buffer.slice(text.byteOffset, text.byteOffset + 3))),
          wanted === await hex(crypto.subtle.digest("SHA-256", padded.subarray(2, 5))),
          wanted === await hex(crypto.subtle.digest("SHA-256", new DataView(padded.buffer, 2, 3))),
        ].join();
      `),
    ).toBe("true,true,true,true,true");
  });

  test("gives a promise of an ArrayBuffer of the size of the hash", async () => {
    expect(
      await value(`
        const promise = crypto.subtle.digest("SHA-384", new Uint8Array(1));
        const hash = await promise;
        return [promise instanceof Promise, Object.prototype.toString.call(hash), hash.byteLength].join();
      `),
    ).toBe("true,[object ArrayBuffer],48");
  });

  test("refuses with a rejection what a browser refuses", async () => {
    expect(await value(`await crypto.subtle.digest("MD5", new Uint8Array(1)).catch((e) => e.name + ": " + e.message)`)).toBe(
      "NotSupportedError: Unrecognized algorithm name",
    );
    expect(await value(`await crypto.subtle.digest("SHA-256", "text").catch((e) => e.name)`)).toBe("TypeError");
    expect(await value(`await crypto.subtle.digest("SHA-256").catch((e) => e.name)`)).toBe("TypeError");
    expect(await value(`crypto.subtle.digest("MD5", new Uint8Array(1)).catch(() => {}); return "no throw"`)).toBe("no throw");
  });

  test("hashes a quarter of a megabyte within the time limit", async () => {
    // The limit is read off the CPU time, which a busy machine does not stretch the way it does the clock.
    const { value: result, cpuMs } = await measure(() =>
      sandbox.execute(`
        const hash = await crypto.subtle.digest("SHA-256", new Uint8Array(1 << 18));
        return new Uint8Array(hash)[0];
      `),
    );

    expect(result.ok).toBe(true);
    expect(cpuMs).toBeLessThan(DEFAULT_SANDBOX_OPTIONS.timeoutMs);
  });
});

describe("Error.captureStackTrace", () => {
  test("can be called from the constructor of an error class", async () => {
    expect(
      await value(`
        class ValidationError extends Error {
          constructor(message) {
            super(message);
            this.name = "ValidationError";
            Error.captureStackTrace(this, ValidationError);
          }
        }
        const error = new ValidationError("bad");
        return [error instanceof Error, error.name, error.message].join();
      `),
    ).toBe("true,ValidationError,bad");
  });

  test("gives the object a stack that opens with its name and message, out of sight", async () => {
    expect(await value(`const o = { name: "Oops", message: "it broke" }; Error.captureStackTrace(o); return o.stack`)).toBe(
      "Oops: it broke",
    );
    expect(await value(`const o = {}; Error.captureStackTrace(o); return Object.keys(o).length + o.stack`)).toBe("0Error");
  });

  test("refuses what is not an object", async () => {
    expect(await value(`Error.captureStackTrace(5)`)).toBe("error: TypeError: Invalid argument");
  });
});

describe("WeakRef", () => {
  test("keeps the target it was made with for the run, as Node does", async () => {
    expect(
      await value(`
        const o = {};
        const w = new WeakRef(o);
        const fresh = typeof new WeakRef({}).deref();
        class W extends WeakRef {}
        const sub = new W({ x: 1 }).deref().x;
        return [w.deref() === o, fresh, sub, Object.prototype.toString.call(w), w instanceof WeakRef, WeakRef.name, WeakRef.length].join("|");
      `),
    ).toBe("true|object|1|[object WeakRef]|true|WeakRef|1");
  });
});

describe("the source of a function, checked against Node 26.13", () => {
  test("a built-in is one line with no body, and a bound function is anonymous", async () => {
    const result = await sandbox.execute(`
      const out = [
        Math.max, Array.prototype.map, Symbol, JSON.parse, (function () {}).bind(null), (() => 1).bind(null),
        Object.prototype.toString, Promise, Map.prototype.get, Math.min, String.prototype.localeCompare, Number.prototype.toFixed, Uint8Array.fromHex,
      ];
      out.push(function named(a, b) { return a + b }, (x) => x * 2, class K { m() {} });
      return out.map(String).join("\\n");
    `);

    expect(result.ok && result.result.split("\n")).toEqual([
      "function max() { [native code] }",
      "function map() { [native code] }",
      "function Symbol() { [native code] }",
      "function parse() { [native code] }",
      "function () { [native code] }",
      "function () { [native code] }",
      "function toString() { [native code] }",
      "function Promise() { [native code] }",
      "function get() { [native code] }",
      "function min() { [native code] }",
      "function localeCompare() { [native code] }",
      "function toFixed() { [native code] }",
      "function fromHex() { [native code] }",
      "function named(a, b) { return a + b }",
      "(x) => x * 2",
      "class K { m() {} }",
    ]);
  });

  test("a bound function is anonymous whatever its target was called", async () => {
    const result = await sandbox.execute(`
      function named(a) { return a }
      return [named.bind(null, 1), (function () {}).bind(null).bind(null)].map(String).join("\\n");
    `);

    expect(result.ok && result.result.split("\n")).toEqual(["function () { [native code] }", "function () { [native code] }"]);
  });
});

describe("the console, timer and Buffer functions print as built-ins", () => {
  test("a console method prints as Node's bound function does, with no name", async () => {
    const result = await sandbox.execute(`
      return [console.log, console.error, console.table, console.group, console.dir].map(String).join("\\n");
    `);

    expect(result.ok && result.result.split("\n")).toEqual(Array(5).fill("function () { [native code] }"));
  });

  test("a timer and a Buffer function print under their names, with no body", async () => {
    const result = await sandbox.execute(`
      return [setTimeout, clearInterval, setImmediate, queueMicrotask, Buffer.from, Buffer.prototype.toString].map(String).join("\\n");
    `);

    expect(result.ok && result.result.split("\n")).toEqual([
      "function setTimeout() { [native code] }",
      "function clearInterval() { [native code] }",
      "function setImmediate() { [native code] }",
      "function queueMicrotask() { [native code] }",
      "function from() { [native code] }",
      "function toString() { [native code] }",
    ]);
  });

  test("a program's own function keeps its source", async () => {
    expect(await value(`function named(a) { return a } return String(named)`)).toBe("function named(a) { return a }");
  });
});
