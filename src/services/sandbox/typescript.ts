import { readFileSync } from "node:fs";

import { awaitsAtTopLevel, wrapAsStatementsWithValue } from "./executionWrapper";

export interface SourceError {
  message: string;
  /** Line of the user's code, from 1. */
  line?: number;
  /** Column of the user's code, counted in code points from 1. */
  column?: number;
}

export type Stripped =
  /** The code with its types removed, as plain JavaScript. */
  | { code: string }
  /** The transpiler could not read the code as TypeScript either. */
  | { error: SourceError }
  /** Code the sandbox does not run, although the transpiler could make JavaScript of it. */
  | { refusal: SourceError };

let transpiler: Bun.Transpiler | undefined;

function getTranspiler(): Bun.Transpiler {
  // Macros are off: an `import ... with { type: "macro" }` is run by the
  // transpiler itself, in the process that holds the host's modules and files,
  // and its return value is pasted into the output. Guest code must never get
  // to run anything there. The runtime takes `false`; the typings do not list it.
  transpiler ??= new Bun.Transpiler({
    loader: "ts",
    deadCodeElimination: false,
    macro: false,
  } as unknown as Bun.TranspilerOptions);

  return transpiler;
}

function transform(source: string): string {
  return getTranspiler().transformSync(source);
}

// The head of the function a snippet that returns is wrapped in.
const FUNCTION_HEAD = "(async () => {";

// Syntax the engine has not got is turned into plain JavaScript that calls
// functions the transpiler imports, on the first line, from a module that only
// Bun has. The names they get end in a hash, so a snippet does not have them.
const HELPER_IMPORT = /^import \{ ([^}]*) \} from "bun:wrap";/;
const HELPERS = new Set(["__using", "__callDispose"]);
// The list of resources of a using declaration that is not inside anything, and
// the wait for them to close when it is an await using.
const TOP_LEVEL_USING = /^let __bun_temp_ref_\w+\$ = \[\];$/m;
const TOP_LEVEL_AWAIT_USING = /^  (__bun_temp_ref_\w+\$) && await \1;$/m;
// The end of a block with a using declaration: its resources, its error, and whether it had one.
const BLOCK_CLOSES = /__callDispose_\w+\((\S+), (\S+), (\S+)\);/g;
const HELPERS_REFUSAL = "SyntaxError: decorators and accessor are not supported";

// An import or an export that only exists for types is erased by the
// transpiler, so the code would run. So is `import x = require(...)` and
// `export = x`, which would run as a call of require. They are refused as the
// module statements they are.
const TYPE_ONLY_MODULE = /^[ \t]*(?:(import)[ \t]+(?:type\b|[\w$]+[ \t]*=)|(export)(?:[ \t]+type\b|[ \t]*=))/m;

// The empty export list that makes a file a module. The engine reads a snippet as
// a script and refuses the keyword, so the statement is taken out.
const EMPTY_EXPORT = /export[ \t\r\n]*\{[ \t\r\n]*\}[ \t\r\n]*;?/g;
const EXPORT_PROBE = "__jsitbot_empty_export__";
// A snippet may return at its top level, which a module may not. The probe is
// scanned with the keyword blanked, which keeps every statement where it was.
const RETURN_KEYWORD = /(?<![\w$.])return(?![\w$])/g;

// JSX: a closing tag, a fragment, a self-closing element or an attribute. A
// type assertion such as `<number>x` has none of these, so it is not JSX.
const JSX_LIKE = /<\/[A-Za-z]|<>|<[A-Za-z][\w.-]*(?:\s+[\w:-]+=|\s*\/>)/;
// Where the outermost element begins: a fragment, a tag that is closed further
// on, or one of the opening tags above.
const JSX_START = /<(?:>|([A-Za-z][\w.-]*)(?=[^\w.-][\s\S]*<\/\1\s*>)|[A-Za-z][\w.-]*(?:\s+[\w:-]+=|\s*\/>))/;
const JSX_REFUSAL = "SyntaxError: JSX is not supported";
// Text that may hold a tag without being JSX.
const QUOTED = /(?<!:)\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[\s\S]|[^\\`])*`/g;

/**
 * Removes TypeScript syntax (annotations, interfaces, generics, enums...) and
 * returns plain JavaScript. If the code is not valid TypeScript either, says
 * where the parser gave up. Returns undefined when there is nothing to strip.
 *
 * Dead-code elimination is off on purpose: it would drop a trailing bare
 * expression such as the `v` in `const v: string = "a"; v`, which is the value
 * the user wants back.
 */
export function stripTypes(source: string): Stripped | undefined {
  const code = blankEmptyExports(source);
  const moduleStatement = TYPE_ONLY_MODULE.exec(code);
  if (moduleStatement) {
    const keywordAt = moduleStatement.index + moduleStatement[0].length - moduleStatement[0].trimStart().length;
    const keyword = moduleStatement[1] ?? moduleStatement[2];
    return {
      refusal: {
        message: `SyntaxError: unsupported keyword: ${keyword}`,
        ...position(code, keywordAt),
      },
    };
  }

  // A module may not `return`, but a snippet that awaits and returns is a
  // function body. It is parsed as one, and the result runs straight away.
  let output: string;
  try {
    output = transform(code);
    if (TOP_LEVEL_USING.test(output)) {
      const awaits = TOP_LEVEL_AWAIT_USING.test(output) || awaitsAtTopLevel(output.replace(HELPER_IMPORT, ""));
      output = inScopeOfItsOwn(code, awaits);
    }
  } catch (error) {
    if (!/return/i.test(errorMessage(error))) {
      return refusedJsx(code, failure(error, code));
    }

    const wrapped = `${FUNCTION_HEAD}${code}\n})()`;
    try {
      output = transform(wrapped);
    } catch (wrappedError) {
      return refusedJsx(code, failure(wrappedError, wrapped, FUNCTION_HEAD));
    }
  }

  const imported = HELPER_IMPORT.exec(output);
  if (imported) {
    const names = imported[1].split(", ").map((entry) => entry.split(" as "));
    if (!names.every(([name]) => HELPERS.has(name))) {
      return { refusal: { message: HELPERS_REFUSAL } };
    }

    return { code: helperPrologue(names) + withFreshErrors(output.slice(imported[0].length)) };
  }

  return output.trim() === code.trim() && code === source ? undefined : { code: output };
}

/**
 * The output for code with a using declaration at its top level. The code after
 * the declaration goes into a try block, and at the top level the transpiler
 * lifts functions out of it but leaves the classes they use inside, out of their
 * reach. In a block both stay together, and a block has the value of its last
 * statement. Code that awaits needs a function, which has to return that value.
 */
function inScopeOfItsOwn(code: string, awaits: boolean): string {
  if (!awaits) {
    return transform(`{${code}\n}`);
  }

  const output = transform(`${FUNCTION_HEAD}${code}\n})()`);
  const opening = "\n  try {\n";
  const from = output.indexOf(opening) + opening.length;
  const to = output.lastIndexOf("\n  } catch (");
  const returning = wrapAsStatementsWithValue(output.slice(from, to));
  if (returning === undefined) {
    return output;
  }

  // A declaration can pass for an expression up to here, but it does not parse after a return.
  const valued = output.slice(0, from) + returning.slice(FUNCTION_HEAD.length, returning.lastIndexOf("\n")) + output.slice(to);
  return isProgram(valued) ? valued : output;
}

/**
 * Declares the error of each block with a using declaration in the block. The
 * transpiler declares it with var, which keeps it for the next turn of a loop
 * around the block, where it would be thrown again although nothing failed.
 */
function withFreshErrors(output: string): string {
  let result = output;
  // Blocks can have the same names, but then one ends before the next begins.
  for (const [, stack, error, failed] of output.matchAll(BLOCK_CLOSES)) {
    result = result
      .replace(`let ${stack} = [];`, () => `let ${stack} = [], ${error}, ${failed};`)
      .replace(`var ${error} = __bun_temp_ref_`, () => `${error} = __bun_temp_ref_`);
  }

  return result;
}

let helperSource: string | undefined;

/**
 * The statement that takes the place of the import of the helpers. It is one
 * line, as the import was. The helpers are evaluated from a string, which gives
 * their stack frames another file name, so an error they throw is placed at the
 * line of the code that called them.
 */
function helperPrologue(names: string[][]): string {
  helperSource ??= JSON.stringify(readFileSync(new URL("./lowered.js", import.meta.url), "utf8"));
  const bindings = names.map(([name, alias]) => `${name}: ${alias}`).join(", ");

  return `const { ${bindings} } = (0, eval)(${helperSource});`;
}

/**
 * Replaces each `export {};` that the transpiler reads as a statement of the
 * code with spaces, so the lines and columns stay where they were. Each
 * candidate is tested alone: the transpiler is asked whether it exports a name
 * put in its place, which only a top-level statement does, so the same text in a
 * string, a template or a comment is left as it is.
 */
export function blankEmptyExports(code: string): string {
  if (!code.includes("export") || code.includes(EXPORT_PROBE)) {
    return code;
  }

  let result = code;
  let scanned = code.replace(RETURN_KEYWORD, (word) => " ".repeat(word.length));
  for (const match of code.matchAll(EMPTY_EXPORT)) {
    const at = match.index ?? 0;
    const probe = scanned.slice(0, at) + `export const ${EXPORT_PROBE} = 0;` + scanned.slice(at + match[0].length);
    if (exportsProbe(probe)) {
      const blank = match[0].replace(/[^\n]/g, " ");
      result = result.slice(0, at) + blank + result.slice(at + match[0].length);
      scanned = scanned.slice(0, at) + blank + scanned.slice(at + match[0].length);
    }
  }

  return result;
}

function isProgram(code: string): boolean {
  try {
    transform(code);
    return true;
  } catch {
    return false;
  }
}

function exportsProbe(source: string): boolean {
  try {
    return getTranspiler().scan(source).exports.includes(EXPORT_PROBE);
  } catch {
    return false;
  }
}

/**
 * The line of the user's code that line `outputLine` of its transpiled text
 * came from, or undefined when there is no such line. The transpiler does not
 * keep line numbers, so the code is read again one more line at a time: where
 * a prefix of the code reads as a program of its own, the lines its transpiled
 * text has so far are the lines of the code up to there. Within a stretch of
 * code that spans lines, the transpiled lines are paired with the code's lines
 * when there are as many of each; otherwise the code line whose text is the
 * transpiled line's text, or the one that shares most of it, is taken. It runs
 * only for an error, so the cost is paid rarely.
 */
export function sourceLine(code: string, outputLine: number, outputColumn?: number): number | undefined {
  // A function body is printed between its opening line and its closing one,
  // so the first output line is the opening and is not counted. The column of
  // a line in a function body is moved by the wrapper, so it is not used there.
  const wrapped = needsFunctionBody(code);
  const target = outputLine - (wrapped ? 1 : 0);
  if (target < 1) {
    return undefined;
  }

  const lines = code.split("\n");
  const whole = transpilePrefix(code, wrapped);
  const text = whole?.[target - 1] ?? "";
  let before = { source: 0, output: 0 };

  for (let source = 1; source <= lines.length; source++) {
    const output = transpilePrefix(lines.slice(0, source).join("\n"), wrapped);
    if (output === undefined) {
      continue;
    }

    if (output.length >= target) {
      // Where the name under the column is on one line of the whole code, that
      // is the line. A prefix can read as a statement of its own before the
      // statement is over (`const a = b` and a line that starts `.map(...)`),
      // so the chunk is only used when the column does not settle it.
      if (outputColumn !== undefined && !wrapped) {
        const exact = lineOfToken(lines, 1, text, outputColumn);
        if (exact !== undefined) {
          return exact;
        }
      }

      const stretch = lines.slice(before.source, source);
      if (stretch.length === output.length - before.output) {
        return before.source + (target - before.output);
      }

      return matchingLine(stretch, before.source + 1, text);
    }
    before = { source, output: output.length };
  }

  return undefined;
}

// A name, or a chain of member names such as `a.b.c`.
const NAME_CHAIN = /[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*/g;

/**
 * The line of a stretch of code that holds, once, the name or member chain that
 * the output has at a column (counted in code points from 1). Undefined when
 * the chain is not there, or is on more than one line.
 */
function lineOfToken(stretch: string[], first: number, outputText: string, column: number): number | undefined {
  const unit = Array.from(outputText).slice(0, column - 1).join("").length;

  let chain: string | undefined;
  for (const match of outputText.matchAll(NAME_CHAIN)) {
    const start = match.index ?? 0;
    if (start <= unit && unit < start + match[0].length) {
      chain = match[0];
      break;
    }
  }
  if (chain === undefined) {
    return undefined;
  }

  // A non-null assertion is gone from the output, so it is ignored in the code.
  const onLines = (name: string) =>
    stretch
      .map((text, index) => (containsName(text.replace(/!(?=[.[])/g, ""), name) ? index : -1))
      .filter((index) => index >= 0);

  const whole = onLines(chain);
  if (whole.length === 1) {
    return first + whole[0];
  }
  if (whole.length > 1) {
    return undefined;
  }

  // The whole chain is not there, as when the transpiler dropped a cast in the
  // middle of it: its first name decides, if that is on one line only.
  const base = onLines(chain.split(".")[0]);
  return base.length === 1 ? first + base[0] : undefined;
}

/** Whether a name or member chain occurs in a line as a whole, not inside a longer one. */
function containsName(text: string, name: string): boolean {
  for (let at = text.indexOf(name); at !== -1; at = text.indexOf(name, at + 1)) {
    const before = text[at - 1] ?? "";
    const after = text[at + name.length] ?? "";
    if (!/[\w$.]/.test(before) && !/[\w$]/.test(after)) {
      return true;
    }
  }

  return false;
}

/** The line of a stretch of code (numbered from `first`) whose text matches an output line best. */
function matchingLine(stretch: string[], first: number, outputText: string): number {
  const wanted = squash(outputText);
  let best = first + stretch.length - 1;
  let bestScore = 0;

  for (let i = 0; i < stretch.length; i++) {
    const own = squash(stretch[i]);
    if (own === "") {
      continue;
    }
    if (own === wanted) {
      return first + i;
    }

    const score = own.includes(wanted) ? wanted.length : wanted.includes(own) ? own.length : 0;
    if (score > bestScore) {
      best = first + i;
      bestScore = score;
    }
  }

  return best;
}

/** A line of code without its spaces, semicolons and commas, which the transpiler moves or adds. */
function squash(line: string): string {
  return line.replace(/[\s;,]/g, "");
}

function needsFunctionBody(code: string): boolean {
  try {
    transform(code);
    return false;
  } catch (error) {
    return /return/i.test(errorMessage(error));
  }
}

/** The lines a prefix of the code is transpiled to, without the lines of its function wrapper. */
function transpilePrefix(prefix: string, wrapped: boolean): string[] | undefined {
  try {
    const lines = outputLines(transform(wrapped ? `(async () => {${prefix}\n})()` : prefix));

    return wrapped ? lines.slice(1, -1) : lines;
  } catch {
    return undefined;
  }
}

function outputLines(text: string): string[] {
  return text.trim() === "" ? [] : text.replace(/\n+$/, "").split("\n");
}

function errorMessage(error: unknown): string {
  // Syntax errors come as BuildMessage objects, which are not Error instances.
  const message = (error as { message?: unknown } | null)?.message;

  return typeof message === "string" ? message : String(error);
}

const RESERVED = new Set(["break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "export", "extends", "finally", "for", "function", "if", "import", "in", "instanceof", "new", "return", "super", "switch", "this", "throw", "try", "typeof", "var", "void", "while", "with"]);

/** What Node calls the token the parser stopped at, from the way the transpiler names it. */
function unexpected(found: string): string {
  if (found === "end of file") {
    return "Unexpected end of input";
  }
  if (/^[0-9]/.test(found)) {
    return "Unexpected number";
  }
  if (/^[A-Za-z_$]/.test(found)) {
    return RESERVED.has(found) ? `Unexpected token '${found}'` : `Unexpected identifier '${found}'`;
  }
  return `Unexpected token '${found}'`;
}

/** The transpiler's words for a syntax error, put the way Node puts the same error. */
function nodeWorded(message: string): string {
  const bare = /^Unexpected ([^\sA-Za-z0-9_$'"]+)$/.exec(message);
  if (bare) {
    return unexpected(bare[1]);
  }
  const expected = /^Expected (?:"[^"]*"|\S+) but found "?(.*?)"?$/.exec(message);
  if (expected) {
    return unexpected(expected[1]);
  }
  const declared = /^"(.+)" has already been declared$/.exec(message);
  if (declared) {
    return `Identifier '${declared[1]}' has already been declared`;
  }
  return message;
}

/** The line and the column, in code points from 1, of an index in the code. */
function position(code: string, index: number): { line: number; column: number } {
  const lineStart = code.lastIndexOf("\n", index - 1) + 1;
  const line = code.slice(0, index).split("\n").length;
  const column = Array.from(code.slice(lineStart, index)).length + 1;

  return { line, column };
}

/**
 * The refusal for code that is JSX, which the transpiler reads as TypeScript and
 * fails on. Where it failed before the first element, that is the error.
 */
function refusedJsx(code: string, failed: Stripped | undefined): Stripped | undefined {
  const bare = code.replace(QUOTED, (text) => text.replace(/[^\n]/g, " "));
  if (!JSX_LIKE.test(bare)) {
    return failed;
  }

  const start = JSX_START.exec(bare);
  const at = start ? position(code, start.index) : undefined;
  if (at && failed && "error" in failed && failed.error.line !== undefined && failed.error.line < at.line) {
    return failed;
  }

  return { refusal: { message: JSX_REFUSAL, ...at } };
}

/**
 * A syntax error of the transpiler, with its column counted in code points
 * from 1. Bun 1.4.4 counts UTF-16 code units and 1.3.14 counts code points, so
 * the unit is found once with a probe, and a column in units is converted with
 * the text of the line. `source` is the text that was transpiled, and `head`
 * the wrapper put in front of the code, which is not the user's.
 */
function failure(error: unknown, source: string, head = ""): Stripped | undefined {
  const at = (error as { position?: { line?: unknown; column?: unknown } } | null)?.position;
  if (!at || typeof at.line !== "number") {
    return undefined;
  }

  const message = errorMessage(error);
  let column = typeof at.column === "number" ? at.column : undefined;
  if (column !== undefined) {
    const text = source.split("\n")[at.line - 1] ?? "";
    if (columnsCountUnits()) {
      column = Array.from(text.slice(0, column - 1)).length + 1;
    }
    if (at.line === 1) {
      column = Math.max(1, column - Array.from(head).length);
    }
  }

  // The transpiler refuses this before the program runs, where the engine throws.
  if (/^(?:This assignment will throw because|Cannot assign to) ".+" (?:is|because it is) a constant$/.test(message)) {
    return { refusal: { message: "TypeError: Assignment to constant variable.", line: at.line, column } };
  }

  return { error: { message: nodeWorded(message), line: at.line, column } };
}

let columnsInUnits: boolean | undefined;

/** Whether the transpiler's columns count UTF-16 code units, which is how Bun 1.4.4 counts them. */
function columnsCountUnits(): boolean {
  if (columnsInUnits === undefined) {
    const probe = "let s = '\u{1F600}'; let c = ;";
    const before = probe.slice(0, probe.lastIndexOf(";"));
    let column: unknown;
    try {
      transform(probe);
    } catch (error) {
      column = (error as { position?: { column?: unknown } } | null)?.position?.column;
    }
    columnsInUnits = column === before.length + 1;
  }

  return columnsInUnits;
}
