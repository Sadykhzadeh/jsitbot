import { readFileSync } from "node:fs";

/** Name the guest sees for the user's code, as it appears in stack traces. */
export const GUEST_FILE = "input.js";

let compactor: Bun.Transpiler | undefined;

/**
 * Drops the comments and the indentation of a source file that is one function
 * expression. The guest runtime is parsed for every run, and QuickJS spends a
 * good part of that on text it throws away. A bare expression would be removed
 * as dead code, so it is given a name for the trip through the transpiler and
 * the brackets that make it an expression are put back. The source is ours, but
 * macros are off like they are everywhere else.
 */
function compact(source: string): string {
  compactor ??= new Bun.Transpiler({ loader: "js", minifyWhitespace: true, macro: false } as unknown as Bun.TranspilerOptions);

  try {
    const named = compactor.transformSync(`var part = ${source}`);
    const text = named.replace(/^var part\s*=\s*/, "").replace(/;\s*$/, "");
    // The transpiler drops a "use strict" directive, so the body gets it back.
    const strict = /\{\s*"use strict";/.test(source) && !text.includes('"use strict"');
    const compacted = strict ? text.replace(/^function([^{]*)\{/, 'function$1{"use strict";') : text;

    return compacted.length < source.length && compacted.startsWith("function") ? `(${compacted})` : source;
  } catch {
    return source;
  }
}

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

let runtimeSource: string | undefined;

/** Source of the runtime that is installed in every context before user code. */
export function guestRuntimeSource(): string {
  runtimeSource ??= compact(read("./guest.js"));
  return runtimeSource;
}

/**
 * Parts of the guest's environment that most programs never touch. They are not
 * evaluated with the guest runtime: the first time the code reads one of their
 * globals the runtime asks for the source and evaluates it then, so a program
 * that does not use them does not pay for parsing them.
 */
const EXTRA_NAMES = ["nodewording", "table", "clone", "encoding", "url", "crypto", "collate", "date", "datestring", "number", "intl", "events", "proxy", "digest", "width", "bytes", "weakref", "buffer", "disposable", "blob", "arrays", "casing", "wording", "ranges", "bigint", "jsonparse", "circular", "relativetime", "rawjson"];
const extraFiles = new Map<string, string>();
const extraSources = new Map<string, string>();

function readExtra(name: string): string {
  let text = extraFiles.get(name);
  if (text === undefined) {
    text = read(`./extras/${name}.js`);
    extraFiles.set(name, text);
  }
  return text;
}

/**
 * Does now what is otherwise done at the first use, for a process that is about
 * to lose its access to files: a new transpiler looks at the file system too.
 */
export function prepareToLoseFiles(): void {
  EXTRA_NAMES.forEach(readExtra);
  readAsRepl("0");
}

/** Source of the part called `name`, or undefined for a name that is not one. */
export function guestExtra(name: string): string | undefined {
  if (!EXTRA_NAMES.includes(name)) {
    return undefined;
  }

  let source = extraSources.get(name);
  if (source === undefined) {
    source = compact(readExtra(name));
    if (name === "intl") {
      // The guest's dates are in the time zone of this process, so that is the zone
      // Intl.DateTimeFormat reports. QuickJS cannot tell the name of it.
      const hostTimeZone = new Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      source = `(function (hostTimeZone) { return ${source}; })(${JSON.stringify(hostTimeZone)})`;
    }
    extraSources.set(name, source);
  }

  return source;
}

// The wrappers add nothing but text on the first line, so line numbers in the
// user's code are the same inside the wrapper. The newline before the closing
// bracket keeps a trailing // comment from swallowing it.

/** The code as one expression: `1 + 1`, `await fetchIt()`, `{ a: 1 }`. */
export function wrapAsExpression(code: string): string {
  return `(async () => { return (${code}\n); })()`;
}

/** The code as the body of a function: statements, `return`, top-level `await`. */
export function wrapAsStatements(code: string): string {
  return `(async () => {${code}\n})()`;
}

let reader: Bun.Transpiler | undefined;

/** What the transpiler's REPL mode makes of the code, or undefined when it cannot be parsed. */
function readAsRepl(code: string): string | undefined {
  // The same options as everywhere else a transpiler reads the user's code: no macros.
  reader ??= new Bun.Transpiler({ loader: "js", replMode: true, macro: false } as unknown as Bun.TranspilerOptions);

  try {
    return reader.transformSync(code);
  } catch {
    return undefined;
  }
}

// The wrapper the REPL mode puts the code in, after the declarations it lifts
// out of it, is an async function only when the code awaits outside a function.
const AWAITS_AT_TOP_LEVEL = /^(?:var .*\n)*\(async /;

/**
 * Whether the code awaits at its top level. `x = await (y)` is also a script
 * that calls something named await, and code with an await in it means the
 * await. The word is looked for first, so code without it costs nothing more;
 * finding it in a string, a comment or an async function costs one reading by
 * the transpiler, which says no. So does code the transpiler cannot read, which
 * is what it makes of code that declares an `await` of its own.
 */
export function awaitsAtTopLevel(code: string): boolean {
  return /\bawait\b/.test(code) && AWAITS_AT_TOP_LEVEL.test(readAsRepl(code) ?? "");
}

// Only the mode that returns the value of the last expression writes this.
const RETURNS_LAST_VALUE = "__proto__: null";
// A function or a class declaration, after the comments and blank lines in front of it.
const OPENS_WITH_DECLARATION = /^(?:\s|\/\/[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*(?:(?:async\s+)?function\b|class\b)/;
// What the mode writes for a class that is the whole code: the class is its value.
const CLASS_AS_VALUE = /value: \w+ = class\b/;

/**
 * Whether the code opens with a function or a class declaration and goes on
 * after it. Read as one expression, the next line would be taken as part of the
 * declaration: `function f() {}` and a line `(g())` after it calls f, and a
 * line `[1].map(h)` after `class A {}` indexes the class.
 */
export function opensWithDeclarationAndMore(code: string): boolean {
  if (!OPENS_WITH_DECLARATION.test(code)) {
    return false;
  }

  const read = readAsRepl(code);
  return read !== undefined && read.includes(RETURNS_LAST_VALUE) && !CLASS_AS_VALUE.test(read);
}

// Block comments that begin a statement and end on its line.
const LEADING_BLOCK_COMMENTS = /^(?:\/\*[^\n\r\u2028\u2029]*?\*\/[ \t]*)+/;

// How far back from the end to look for where the last statement begins.
const MAX_STATEMENT_STARTS = 1000;

/**
 * Like wrapAsStatements, but the last statement is returned when it is an
 * expression: a script has the value of its last statement and a function body
 * does not, so `const a = await f(); a + 1` had no result. Returns undefined
 * when the code has no such statement.
 *
 * The start of the last statement is looked for after each semicolon, line
 * break and closing brace, from the end. It is taken when the transpiler reads
 * the code the same with a semicolon put there, and each part is a program of
 * its own: so the statement does not go on from the line before (`x = 1\n+ 2`),
 * does not end before the line after, and does not begin inside a block. The
 * code stays where it is, so line numbers are the same.
 */
export function wrapAsStatementsWithValue(code: string): string | undefined {
  const whole = readAsRepl(code);
  if (whole === undefined || !whole.includes(RETURNS_LAST_VALUE)) {
    return undefined;
  }

  let tried = 0;
  for (let start = code.length - 1; start >= 0 && tried < MAX_STATEMENT_STARTS; start--) {
    const before = code[start - 1];
    if (start > 0 && before !== ";" && before !== "\n" && before !== "}") {
      continue;
    }
    tried++;

    // Whitespace stays with what comes before, since a line break after
    // return would end the statement there.
    const rest = code.slice(start);
    const last = rest.trimStart();
    const from = start + (rest.length - last.length);
    // A block comment on the line of the statement is part of what follows return.
    const bare = last.replace(LEADING_BLOCK_COMMENTS, "");
    if (bare === "" || bare.startsWith("//") || bare.startsWith("/*") || /^[\r\n\u2028\u2029]/.test(bare)) {
      continue;
    }

    // Each part must be a program of its own, or the semicolon may have landed inside a block.
    const first = code.slice(0, from);
    if (
      readAsRepl(`${first}\n;${last}`) === whole &&
      readAsRepl(first) !== undefined &&
      readAsRepl(last) !== undefined
    ) {
      return wrapAsStatements(`${first}return ${last}`);
    }
  }

  return undefined;
}
