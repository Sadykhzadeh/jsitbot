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
// The ones lowered.js has. A newer transpiler may call one that is not there,
// which would fail where the program used it, so such code is refused instead.
const HELPERS = new Set([
  "__using",
  "__callDispose",
  "__privateAdd",
  "__privateGet",
  "__privateSet",
  "__privateMethod",
  "__privateIn",
  "__decoratorStart",
  "__decoratorMetadata",
  "__decorateElement",
  "__runInitializers",
]);
const HELPERS_REFUSAL = "SyntaxError: this syntax is not supported";
// The list of resources of a using declaration that is not inside anything, and
// the wait for them to close when it is an await using.
const TOP_LEVEL_USING = /^let __bun_temp_ref_\w+\$ = \[\];$/m;
const TOP_LEVEL_AWAIT_USING = /^  (__bun_temp_ref_\w+\$) && await \1;$/m;
// The end of a block with a using declaration: its resources, its error, and whether it had one.
const BLOCK_CLOSES = /__callDispose_\w+\((\S+), (\S+), (\S+)\);/g;
// The mark of a block, set to nothing in front of the block it belongs to.
const CLEARED_MARK = /var (\S+) = 0;\s*$/;

// What the transpiler keeps for a class with an accessor or decorators.
const CLASS_STATE = /^( *)var (_\w*\$\d+(?:, _\w*\$\d+)*;)$/gm;
// Before Bun 1.4 it is printed another way, with the same names for every class.
const OLD_CLASS_STATE = /^( *)var _\w+ = [\s\S]*?^\1let _([\w$]+) = \2;$/gm;
const OLD_STATE_NAME = /^ *var (?:(_init|_base|_dec\d*|_computedKey\d*) = |(_\w+) = new Weak(?:Map|Set)(?:, (_\w+))?;$|(_\w+_set);$)/gm;

// A decorated private member that is changed in place. The transpiler prints a
// call there, which cannot be assigned to.
const PRIVATE_CHANGE =
  /(\+\+|--)?\b(__privateGet_\w+)\(([^(),]+), ([\w$]+)(?:, ([\w$.]+))?\)(\+\+|--| (?:\*\*|<<|>>>?|&&|\|\||\?\?|[-+*/%&|^])=)?/g;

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

// A decorator where a parameter begins, and its name. Elsewhere a bracket or a
// comma is followed by one only for a class expression.
const PARAMETER_DECORATOR =
  /[(,]\s*@([\w$]+(?:\.[\w$]+)*)(?![\w$.])(?:\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))?(?=\s*(?!class\b)(?:\.\.\.)?[\w$[{])/g;
const PARAMETER_DECORATOR_REFUSAL = "SyntaxError: decorators on parameters are not supported";

// A comment, without taking the slashes of a URL in a template for one, or a string.
const COMMENT_OR_STRING = /(?<!:)\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/.source;
// Text that may hold a tag without being JSX.
const QUOTED = new RegExp(COMMENT_OR_STRING + /|`(?:\\[\s\S]|[^\\`])*`/.source, "g");
// The words of a program, and what has words that do not count: a comment, and
// the call the transpiler puts after an enum or a namespace.
const WORDS = new RegExp(COMMENT_OR_STRING + /|\}\)\([\w$]+ \|\|= \{\}\)|[\w$#\u0080-\uffff]+/.source, "g");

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

  // The transpiler leaves such a decorator out. One that is still there was
  // text of the program, such as a regular expression.
  for (const match of bareCode(code).matchAll(PARAMETER_DECORATOR)) {
    if (!output.includes(`@${match[1]}`)) {
      return { refusal: { message: PARAMETER_DECORATOR_REFUSAL, ...position(code, match.index + match[0].indexOf("@")) } };
    }
  }

  const imported = HELPER_IMPORT.exec(output);
  if (imported) {
    const names = imported[1].split(", ").map((entry) => entry.split(" as "));
    if (!names.every(([name]) => HELPERS.has(name))) {
      return { refusal: { message: HELPERS_REFUSAL } };
    }

    const body = withAssignablePrivates(withOwnState(withFreshErrors(output.slice(imported[0].length))));
    return { code: helperPrologue(names) + body };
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
  // Blanked once: each block looks for what it has to say from the end of what
  // the block before it took, and the text is rewritten in a single pass.
  const bare = bareCode(output);
  const after = new Map<string, number>();
  const edits: Array<[number, string, string]> = [];
  const find = (text: string): number => {
    const at = bare.indexOf(text, after.get(text) ?? 0);
    if (at !== -1) {
      after.set(text, at + text.length);
    }

    return at;
  };

  // Blocks can have the same names, but then one ends before the next begins.
  for (const [, stack, error, failed] of bare.matchAll(BLOCK_CLOSES)) {
    const list = `let ${stack} = [];`;
    const kept = `var ${error} = __bun_temp_ref_`;
    const [at, keptAt] = [find(list), find(kept)];
    // Bun 1.5 clears the mark of a block in a loop in front of the block, which
    // is what this does, and declaring the mark a second time would not parse.
    if (at === -1 || CLEARED_MARK.exec(bare.slice(0, at))?.[1] === failed) {
      continue;
    }

    edits.push([at, list, `let ${stack} = [], ${error}, ${failed};`]);
    if (keptAt !== -1) {
      edits.push([keptAt, kept, `${error} = __bun_temp_ref_`]);
    }
  }

  let result = "";
  let from = 0;
  for (const [at, text, replacement] of edits.sort(([one], [other]) => one - other)) {
    result += output.slice(from, at) + replacement;
    from = at + text.length;
  }

  return result + output.slice(from);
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

/**
 * A copy of the code with the text of its strings, templates and comments
 * blanked, character for character, so that a pattern of the lowered code is not
 * found in text the program only prints.
 */
function bareCode(code: string): string {
  return code.replace(QUOTED, (text) => text.replace(/[^\n]/g, " "));
}

/**
 * The code with every match of `pattern` outside the program's own strings,
 * templates and comments put through `patch`. It is given the text of the match
 * as the transpiler printed it, that text with any quoted part of it blanked, so
 * a pattern of its own finds nothing there either, and the groups of the match.
 */
function patchCode(code: string, pattern: RegExp, patch: (text: string, bare: string, groups: Array<string | undefined>) => string): string {
  let result = "";
  let from = 0;
  for (const match of bareCode(code).matchAll(pattern)) {
    const at = match.index;
    const to = at + match[0].length;
    result += code.slice(from, at) + patch(code.slice(at, to), match[0], match.slice(1));
    from = to;
  }

  return result + code.slice(from);
}

/**
 * Declares what belongs to a class in the block of the class. Declared with var it
 * is shared by the classes that each turn of a loop makes, and the last one takes
 * over the members of the others; and it is a global next to those of the program.
 */
function withOwnState(output: string): string {
  let classes = 0;
  const declared = patchCode(output, CLASS_STATE, (text, bare, [indent, names]) => `${indent}let ${names}`);

  return patchCode(declared, OLD_CLASS_STATE, (text, bare) => {
    const names = Array.from(bare.matchAll(OLD_STATE_NAME), (match) => match.slice(1).filter(Boolean)).flat();
    if (names.length === 0) {
      return text;
    }

    classes++;
    const own = patchCode(text, OLD_STATE_NAME, (line) => line.replace("var ", "let "));
    return patchCode(own, new RegExp(`(?<![\\w$.#])(?:${names.join("|")})(?![\\w$])`, "g"), (name) => `${name}$${classes}`);
  });
}

/** Makes `this.#x++` and `this.#x += 1` work where #x is a decorated member. */
function withAssignablePrivates(output: string): string {
  const bareOutput = bareCode(output);

  return patchCode(output, PRIVATE_CHANGE, (text, bare, [before, get, object, member, getter = "undefined", after]) => {
    if (before === undefined && after === undefined) {
      return text;
    }

    // The setter is next to the getter of an accessor, and is a function of its own otherwise.
    const setter = getter.endsWith(".get")
      ? getter.replace(/\.get$/, ".set")
      : (bareOutput.match(new RegExp(`\\b${getter.replace(/_get(?:\$\d+)*$/, "_set")}(?:\\$\\d+)*(?![\\w$])`))?.[0] ?? "undefined");
    return `${before ?? ""}${get}.reference(${object}, ${member}, ${getter}, ${setter}).value${after ?? ""}`;
  });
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
 * The line of the user's code that line `outputLine` of its transpiled text came
 * from, or undefined when there is no such line. The transpiler does not keep
 * line numbers, but it keeps the names, numbers and strings of the code, nearly
 * always in their order, among those it adds. So the two texts are paired word by
 * word, and the line is that of the word at the column (counted in code points
 * from 1) or, without one, of the first word on the output line. It runs only for
 * an error, so the cost is paid rarely.
 */
export function sourceLine(code: string, outputLine: number, outputColumn?: number): number | undefined {
  const stripped = stripTypes(code);
  const output = stripped && "code" in stripped ? stripped.code : code;
  const text = output.trimEnd().split("\n")[outputLine - 1];
  if (text === undefined) {
    return undefined;
  }

  const own = wordsOf(code);
  // The value of an enum member is printed with its name in a comment, which is the only kind of comment printed.
  const printed = wordsOf(output.replace(/\/\*( .*? )\*\//g, "  $1  "));
  const paired = pairWords(own, printed).flatMap((at, index) => (at === undefined ? [] : [{ ...printed[index], source: own[at].line }]));

  // A line of nothing but what the transpiler added belongs to the code before it.
  const onLine = paired.filter((word) => word.line === outputLine);
  if (onLine.length === 0) {
    return (paired.filter((word) => word.line < outputLine).at(-1) ?? paired[0])?.source;
  }

  const unit = outputColumn === undefined ? 0 : Array.from(text).slice(0, outputColumn - 1).join("").length;
  return (onLine.filter((word) => word.column <= unit).at(-1) ?? onLine[0]).source;
}

interface Word {
  text: string;
  line: number;
  /** Where the word starts on its line, in code units from 0. */
  column: number;
}

/** The names, numbers and strings of a text. A string counts without its quotes and backslashes, which are printed anew. */
function wordsOf(text: string): Word[] {
  const words: Word[] = [];
  let line = 1;
  let lineStart = 0;
  let seen = 0;
  for (const { 0: word, index } of text.matchAll(WORDS)) {
    for (let at = text.indexOf("\n", seen); at !== -1 && at < index; at = text.indexOf("\n", at + 1)) {
      line++;
      lineStart = at + 1;
    }
    seen = Math.max(index, lineStart);
    if (!/^[/}]/.test(word)) {
      words.push({ text: word.replace(/["'\\]/g, ""), line, column: index - lineStart });
    }
  }

  return words;
}

/**
 * For each printed word the index of the word of the code it is, or undefined
 * for one the transpiler added: the longest common subsequence, where words that
 * follow each other in both texts count for more.
 */
function pairWords(own: Word[], printed: Word[]): Array<number | undefined> {
  const width = printed.length + 1;
  // The best score of the words from a pair of places on, and the best that pairs the two words there.
  const best = new Int32Array((own.length + 1) * width);
  const matched = new Int32Array((own.length + 1) * width);
  const following = (cell: number) => (matched[cell] > 0 ? matched[cell] + 1 : 0);

  for (let i = own.length - 1; i >= 0; i--) {
    for (let j = printed.length - 1; j >= 0; j--) {
      const cell = i * width + j;
      const next = cell + width + 1;
      if (own[i].text === printed[j].text) {
        matched[cell] = 2 + Math.max(best[next], following(next));
      }
      best[cell] = Math.max(best[cell + width], best[cell + 1], matched[cell]);
    }
  }

  const pairs = new Array<number | undefined>(printed.length).fill(undefined);
  let follows = false;
  for (let i = 0, j = 0; i < own.length && j < printed.length; ) {
    const cell = i * width + j;
    if (follows || matched[cell] === best[cell]) {
      if (matched[cell] === 0) {
        break;
      }
      pairs[j] = i;
      follows = following(cell + width + 1) > best[cell + width + 1];
      i++;
      j++;
    } else if (best[cell + 1] === best[cell]) {
      j++;
    } else {
      i++;
    }
  }

  return pairs;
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
  const label = /^Duplicate label "(.+)"$/.exec(message);
  if (label) {
    return `Label '${label[1]}' has already been declared`;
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
  const bare = bareCode(code);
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

  // The transpiler refuses this before the program runs, where the engine throws
  // it while the program runs, with the line and no column. Bun 1.5 lets it run,
  // so the column is left out for every version to answer the same.
  if (/^(?:This assignment will throw because|Cannot assign to) ".+" (?:is|because it is) a constant$/.test(message)) {
    return { refusal: { message: "TypeError: Assignment to constant variable.", line: at.line } };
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
