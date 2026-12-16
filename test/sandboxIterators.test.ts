import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

async function run(code: string): Promise<string> {
  const result = await sandbox.execute(`try { return await (async () => {\n${code}\n})() } catch (e) { return "caught " + e.message }`);

  return (result.ok ? result.result : `error: ${result.error}`) + "|" + (result.logs ?? []).join("/");
}

// None of these snippets iterates anything itself, so a replaced iterator can only change the answer
// through what the runtime does inside.
const features: Record<string, string> = {
  dir: `console.dir({ a: { b: { c: 1 } } }, { depth: 0 }); console.log([1, 2], { x: [3] }); return 1`,
  table: `console.table([{ a: 1, b: 2 }, { a: 3 }]); console.table([[1, 2], [3]]); return 1`,
  url: `const u = new URL("https://ü.example/a b/c?x=1&x=2&y=ä#frag"); u.searchParams.append("z", "3"); return u.href + u.searchParams.getAll("x").join() + u.searchParams.toString()`,
  params: `const p = new URLSearchParams({ a: "1", b: "2" }); p.append("a", "3"); p.sort(); return p.toString() + p.size + p.get("a")`,
  buffer: `const b = Buffer.from("héllo wörld"); return [b.toString("hex"), b.toString("base64"), Buffer.concat([b, Buffer.alloc(2)]).length, b.indexOf("w"), JSON.stringify(Buffer.from([1, 2, 3])), b.readUInt16BE(0)].join("|")`,
  events: `const e = new EventTarget(); const out = []; e.addEventListener("x", (ev) => out.push("1" + ev.type)); e.addEventListener("x", () => out.push("2"), { once: true }); e.dispatchEvent(new Event("x")); e.dispatchEvent(new Event("x")); const c = new AbortController(); c.signal.addEventListener("abort", () => out.push("ab")); c.abort(); return out.join()`,
  numbers: `return [(1234567.891).toLocaleString(), (0.256).toLocaleString("en-US", { style: "percent" }), (123456.789).toLocaleString("de-DE", { minimumFractionDigits: 2 }), (12345.6789).toLocaleString("en-US", { maximumSignificantDigits: 3 }), (1234n).toLocaleString("fr-FR"), [1.5, 2].toLocaleString()].join("|")`,
  dates: `const d = new Date(Date.UTC(2024, 2, 5, 14, 7, 9)); return [d.toLocaleString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }), d.toLocaleDateString("ru-RU", { timeZone: "UTC" }), d.toLocaleTimeString("de-DE", { timeZone: "UTC" }), d.toLocaleString("en-GB", { timeZone: "UTC" }), d.toLocaleString("es", { timeZone: "UTC", month: "long", year: "numeric" }), d.toLocaleString("en-GB", { timeZone: "UTC", weekday: "short", month: "long", year: "numeric" })].join("|")`,
  intlNumber: `return [new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(1234.5), JSON.stringify(new Intl.NumberFormat("en").formatToParts(1.5)), JSON.stringify(new Intl.NumberFormat("en", { notation: "compact" }).resolvedOptions()), new Intl.NumberFormat("en").formatRange(1, 5)].join("|")`,
  intlDate: `const d = new Date(Date.UTC(2024, 2, 5, 14, 7, 9)); return [new Intl.DateTimeFormat("en-US", { timeZone: "UTC", dateStyle: "full", timeStyle: "short" }).format(d), JSON.stringify(new Intl.DateTimeFormat("de", { timeZone: "UTC" }).formatToParts(d)), JSON.stringify(new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "numeric" }).resolvedOptions()), new Intl.DateTimeFormat("en", { timeZone: "UTC" }).formatRange(d, new Date(d.getTime() + 864e5 * 3))].join("|")`,
  intlOther: `return [new Intl.PluralRules("ru").select(3), new Intl.RelativeTimeFormat("en").format(-2, "day"), JSON.stringify(new Intl.RelativeTimeFormat("ru", { numeric: "auto" }).formatToParts(1, "day")), new Intl.DisplayNames("en", { type: "region" }).of("DE"), Intl.getCanonicalLocales(["EN-us", "ru"]).join(), new Intl.Locale("en-Latn-US-u-ca-gregory").maximize().toString(), new Intl.DurationFormat("en").format({ hours: 1, minutes: 2 })].join("|")`,
  collator: `const c = new Intl.Collator("de", { numeric: true, sensitivity: "base" }); return ["a10", "a2", "A1", "ä"].sort(c.compare).join() + JSON.stringify(c.resolvedOptions()) + "ä".localeCompare("z", "de") + "I".toLocaleLowerCase("tr")`,
  segmenter: `const out = []; const it = new Intl.Segmenter("en", { granularity: "word" }).segment("hi there"); out.push(it.containing(1).segment); return out.join()`,
  digest: `const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("abc"))); return b[0] + "" + b[31] + crypto.randomUUID().length`,
  encoding: `return new TextEncoder().encode("héllo").length + new TextDecoder().decode(Uint8Array.of(104, 105)) + btoa("abc") + atob("YWJj")`,
  clone: `const c = structuredClone({ a: [1, { b: 2 }], m: new Map().set(1, 2), s: new Set().add(1), d: new Date(0) }); return JSON.stringify(c.a) + c.m.get(1) + c.s.size + c.d.getTime()`,
  disposable: `const s = new DisposableStack(); const out = []; s.defer(() => out.push("b")); s.defer(() => out.push("a")); s.dispose(); return out.join()`,
  dateLayouts: `const d = new Date(Date.UTC(2024, 2, 5, 14, 7, 9, 123)); const o = []; const cases = [["en-US", { weekday: "short", year: "numeric", day: "numeric" }], ["en-US", { weekday: "short", month: "long" }], ["en-US", { weekday: "long", month: "narrow" }], ["en-US", { hour: "numeric", second: "numeric" }], ["en-GB", { hour: "2-digit", second: "numeric" }], ["en-GB", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "numeric" }], ["de-DE", { weekday: "long", year: "numeric", month: "long", day: "numeric" }], ["fr-FR", { dateStyle: "full", timeStyle: "short" }], ["ru-RU", { hour: "numeric", minute: "numeric", second: "numeric" }], ["en-US", { minute: "numeric", second: "numeric", fractionalSecondDigits: 2 }], ["en-US", { hour: "numeric", hour12: true, timeZoneName: "short" }]]; for (let i = 0; i < cases.length; i++) { try { o.push(d.toLocaleString(cases[i][0], { timeZone: "UTC", ...cases[i][1] })); } catch (e) { o.push(e.name); } } return o.join("|")`,
  dateParts: `const d = new Date(Date.UTC(2024, 2, 5, 14, 7, 9)); const f = (l, o) => JSON.stringify(new Intl.DateTimeFormat(l, { timeZone: "UTC", ...o }).formatToParts(d)); return [f("en-US", { dateStyle: "medium", timeStyle: "medium" }), f("ru", { month: "long", day: "numeric" }), f("en-GB", { hour: "numeric", minute: "numeric" }), JSON.stringify(new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "numeric", day: "numeric" }).formatRangeToParts(d, new Date(d.getTime() + 864e5 * 40)))].join("|")`,
  relative: `const r = (l, v, u, o) => new Intl.RelativeTimeFormat(l, o).format(v, u); return [r("en", 3, "hour"), r("ru", -5, "day"), r("uk", 2, "month", { style: "short" }), r("az", 1, "week"), r("tr", -1, "year", { numeric: "auto" }), r("de", 4, "minute"), JSON.stringify(new Intl.RelativeTimeFormat("en").formatToParts(-1.5, "second"))].join("|")`,
  errors: `const o = []; for (const f of [() => undefined.x, () => null[0], () => missing.y, () => (void 0)(), () => ({}).a.b.c, () => JSON.parse("{"), () => new Array(-1), () => "x".repeat(-1), () => BigInt(1.5), () => 1n + 1, () => (1).toFixed(101), () => new Intl.NumberFormat("en", { style: "currency" }), () => decodeURIComponent("%"), () => new URL("nope"), () => Buffer.alloc(-1), () => structuredClone(() => 1)]) { try { f(); } catch (e) { o.push(e.name + ":" + e.message); } } return o.join("\n")`,
  inspect: `class A { constructor() { this.x = 1; } } const m = new Map().set("k", { a: [1, 2, { b: new Set().add(1) }] }); console.log(m, new A(), [new A()], new Uint8Array(3), new Error("e").message, { d: new Date(0), r: /x/g, f() {}, s: Symbol("q"), n: 10n }); console.log([[1, [2, [3, [4, [5]]]]]], { a: { b: { c: { d: 1 } } } }, "a".repeat(120), Array.from({ length: 120 }, (_, i) => i)); console.log("%s %d %j %o", "a", 1, { x: 1 }, [1]); return 1`,
  tables: `console.table([{ a: 1, b: "中文" }, { a: 3 }]); console.table(new Map().set("x", { y: 1 })); console.table([[1, 2], [3]]); console.table({ r1: { c: 1 }, r2: { c: 2 } }); return 1`,
  json: `const o = []; for (const t of ["{", "[1,]", "{\"a\":}", "tru", "\"x", "01", "[1 2]"]) { try { JSON.parse(t); } catch (e) { o.push(e.message); } } return o.join("|") + JSON.stringify(JSON.parse("{\"a\":[1,2,{\"b\":null}]}"))`,
  datestrings: `return [Date.parse("2024-03-05"), Date.parse("Tue, 05 Mar 2024 10:00:00 GMT"), Date.parse("March 5, 2024 10:00:00 UTC"), Date.parse("2024-03-05T10:00:00+05:00"), Date.parse("5 Mar 2024"), Date.parse("nope"), new Date(2024, 0, 31).toString().length, new Date(0).toUTCString()].join("|")`,
  numbersMore: `return [(255).toString(16), (0.5).toString(2), (1e21).toFixed(2), (123.456).toPrecision(4), (12345).toExponential(2), 2n ** 70n + "", BigInt.asUintN(8, 257n) + "", (-7n).toString(2), (1234.5678).toFixed(1)].join("|")`,
  strings: `return ["straße".toUpperCase(), "İ".toLowerCase().length, "ǆ".toUpperCase(), "ß".localeCompare("ss"), "a".normalize("NFD"), "abc".padStart(6, "xy"), "a-b".split("-").length, "Abc".at(-1), "x".codePointAt(0)].join("|")`,
  weak: `const o = {}; const r = new WeakRef(o); const f = new FinalizationRegistry(() => {}); f.register(o, 1); const ws = new WeakSet().add(o); const wm = new WeakMap().set(o, 1); return [r.deref() === o, ws.has(o), wm.get(o), console.log(new Proxy({ a: 1 }, {}), new WeakRef(o)) === undefined].join()`,
  circulars: `const a = { name: "a" }; a.self = a; const b = [a, a]; console.log(a, b); return JSON.stringify(Object.keys(a)) + String(structuredClone(a).self !== undefined)`,
  arraysMore: `return [[3, 1, 2].toSorted().join(), [1, [2, [3]]].flat(Infinity).join(), [1, 2, 3].toReversed().join(), Array.from({ length: 3 }, (_, i) => i * 2).join(), [1, 2, 3].with(1, 9).join(), [1, 2, 3].findLast((x) => x < 3), [5, 1, 4].sort((a, b) => a - b).join()].join("|")`,
  timers: `let r = ""; await new Promise((res) => { setTimeout((a, b) => { r += a + b; res(); }, 1, "x", "y"); }); return r`,
};

const replacements: Record<string, string> = {
  "the iterator of arrays": `Array.prototype[Symbol.iterator] = function* () { yield "hijacked"; };`,
  "the iterator of arrays that throws": `Array.prototype[Symbol.iterator] = function () { throw new Error("T"); };`,
  "next of the array iterator": `Object.getPrototypeOf([][Symbol.iterator]()).next = function () { return { done: true, value: undefined }; };`,
  "values, entries and keys of arrays": `for (const k of ["values", "entries", "keys"]) Array.prototype[k] = function () { throw new Error("T"); };`,
  "the iterator of maps": `Map.prototype[Symbol.iterator] = Map.prototype.entries = Map.prototype.keys = Map.prototype.values = function () { throw new Error("T"); };`,
  "next of the map iterator": `Object.getPrototypeOf(new Map().entries()).next = function () { return { done: true }; };`,
  "the iterator of sets": `Set.prototype[Symbol.iterator] = Set.prototype.values = Set.prototype.keys = function () { throw new Error("T"); };`,
  "next of the set iterator": `Object.getPrototypeOf(new Set().values()).next = function () { return { done: true }; };`,
  "the iterator of strings": `String.prototype[Symbol.iterator] = function () { throw new Error("T"); };`,
  "next of the string iterator": `Object.getPrototypeOf(""[Symbol.iterator]()).next = function () { return { done: true }; };`,
  "the iterator of typed arrays": `Object.getPrototypeOf(Uint8Array.prototype)[Symbol.iterator] = function () { throw new Error("T"); };`,
  "next of generators": `Object.getPrototypeOf(function* () {}).prototype.next = function () { throw new Error("T"); };`,
};

describe("replacing the iterators of the built-in collections", () => {
  for (const [name, replacement] of Object.entries(replacements)) {
    test(`replacing ${name} changes nothing the runtime writes`, async () => {
      const differing: string[] = [];

      for (const [feature, code] of Object.entries(features)) {
        const clean = await run(code);
        const tampered = await run(`${replacement}\n${code}`);

        if (clean !== tampered) differing.push(feature);
      }

      expect(differing).toEqual([]);
    });
  }
});
