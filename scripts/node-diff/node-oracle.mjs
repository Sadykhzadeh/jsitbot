// Runs every snippet of a corpus file in Node and records what console.log
// wrote for it, as JSON. Errors are recorded too, so a snippet that throws
// is not mistaken for one that printed nothing.
//
// Usage: node node-oracle.mjs <corpus file> <output file>
// The sandbox prints without stack frames, so the snippets run with
// Error.stackTraceLimit set to 0, and with util.inspect at depth 3, which is
// the depth the sandbox shows.
import { readFileSync, writeFileSync } from "node:fs";
import { Console } from "node:console";
import { Writable } from "node:stream";
import vm from "node:vm";
import { types } from "node:util";

const [corpusPath, outPath] = process.argv.slice(2);
if (!corpusPath || !outPath) {
  console.error("usage: node node-oracle.mjs <corpus file> <output file>");
  process.exit(2);
}

const snippets = readFileSync(corpusPath, "utf8")
  .split(/\r?\n---8<---\r?\n/)
  .map((snippet) => snippet.replace(/\r?\n$/, ""));

// The globals Node adds to a program that a bare vm context does not have, and that the
// sandbox provides too. Only these are handed over: a program that names anything else
// meets a ReferenceError in both.
const HOST_GLOBALS = [
  "queueMicrotask", "setImmediate", "clearImmediate", "performance", "AbortController", "AbortSignal",
  "EventTarget", "Event", "CustomEvent", "DOMException", "URL", "URLSearchParams", "TextEncoder", "TextDecoder",
  "atob", "btoa", "crypto", "Buffer", "Blob", "File",
];
const hostGlobals = Object.fromEntries(HOST_GLOBALS.filter((name) => name in globalThis).map((name) => [name, globalThis[name]]));

// structuredClone builds its result in the realm of the host, so a snippet in the context would see
// Date, Map and the rest of its own realm as different constructors. The result is rebuilt in the
// context's realm instead, which is what a program run by Node itself gets.
function cloneInRealm(context) {
  const realm = vm.runInContext("({ Object, Array, Date, RegExp, Map, Set, ArrayBuffer, Uint8Array, DataView, Error, TypeError, RangeError, SyntaxError, ReferenceError, EvalError, URIError })", context);
  const kinds = ["Object", "Array", "Date", "RegExp", "Map", "Set", "ArrayBuffer", "DataView", "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError", "URIError"];
  const typed = vm.runInContext("({ Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array })", context);
  function rebuild(value, memo) {
    if (value === null || typeof value !== "object") return value;
    if (memo.has(value)) return memo.get(value);
    let copy;
    if (types.isBoxedPrimitive(value)) copy = realm.Object(value.valueOf());
    else if (types.isDate(value)) copy = new realm.Date(value.getTime());
    else if (types.isRegExp(value)) copy = new realm.RegExp(value.source, value.flags);
    else if (types.isArrayBuffer(value)) { copy = new realm.ArrayBuffer(value.byteLength); new realm.Uint8Array(copy).set(new Uint8Array(value)); }
    else if (types.isTypedArray(value)) {
      const name = value.constructor.name;
      copy = new typed[name](rebuild(value.buffer, memo), value.byteOffset, value.length);
    } else if (types.isDataView(value)) copy = new realm.DataView(rebuild(value.buffer, memo), value.byteOffset, value.byteLength);
    else if (types.isMap(value)) { copy = new realm.Map(); memo.set(value, copy); for (const [k, v] of value) copy.set(rebuild(k, memo), rebuild(v, memo)); return copy; }
    else if (types.isSet(value)) { copy = new realm.Set(); memo.set(value, copy); for (const v of value) copy.add(rebuild(v, memo)); return copy; }
    else if (types.isNativeError(value)) {
      const kind = kinds.includes(value.name) ? value.name : "Error";
      copy = new realm[kind](value.message);
      if ("cause" in value) Object.defineProperty(copy, "cause", { value: rebuild(value.cause, memo), writable: true, enumerable: false, configurable: true });
    } else if (Array.isArray(value)) {
      copy = new realm.Array(value.length); memo.set(value, copy);
      for (const key of Object.keys(value)) copy[key] = rebuild(value[key], memo);
      return copy;
    } else { copy = new realm.Object(); memo.set(value, copy); for (const key of Object.keys(value)) copy[key] = rebuild(value[key], memo); return copy; }
    memo.set(value, copy);
    return copy;
  }
  return (value) => rebuild(structuredClone(value), new Map());
}

const results = [];
for (const code of snippets) {
  const chunks = [];
  const sink = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(chunk.toString());
      callback();
    },
  });
  const console = new Console({ stdout: sink, stderr: sink, inspectOptions: { depth: 3 } });
  const context = vm.createContext({ console, setTimeout, clearTimeout, setInterval, clearInterval, ...hostGlobals });
  context.structuredClone = cloneInRealm(context);
  vm.runInContext("globalThis.global = globalThis; Error.stackTraceLimit = 0;", context);

  let error = null;
  try {
    const run = vm.runInContext(`(async () => {\n${code}\n})`, context, { timeout: 2000 });
    await run();
  } catch (thrown) {
    error = thrown && thrown.name ? `${thrown.name}: ${thrown.message}` : String(thrown);
  }
  await new Promise((resolve) => setImmediate(resolve));
  results.push({ logs: chunks.map((chunk) => chunk.replace(/\n$/, "")), error });
}

writeFileSync(outPath, JSON.stringify(results));
