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
  const context = vm.createContext({ console, structuredClone, setTimeout, clearTimeout, setInterval, clearInterval, ...hostGlobals });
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
