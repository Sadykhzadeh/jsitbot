import type { SandboxExecutionFailure } from "../../services/sandbox/types";
import { hasSentence } from "../codeInput";
import { bracketHint } from "./brackets";
import { spellingHint } from "./spelling";

// Phone keyboards turn " and ' into curly quotes, and word processors turn -- into
// a dash. The engine can only say "unexpected character" about them.
const CURLY_QUOTES = /[\u2018-\u201F]/;
const CURLY_QUOTES_HINT = "Hint: the code has curly quotes (\u201C \u201D \u2018 \u2019), JavaScript needs straight ones (\" ').";
// Telegram Desktop itself turns << and >> into quotation marks and -- into a dash.
const LOOKALIKE_CHARACTERS = /[\u00AB\u00BB\u2026\u2010-\u2015\u2212\u00D7\u00F7\u200B-\u200D\u2060\uFEFF\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF5E]/;
const LOOKALIKE_HINT = "Hint: the code has look-alike characters (dashes, \u00AB, \u00BB, \u2026, \u00D7, \u00F7, full-width signs, zero-width spaces), JavaScript needs the plain ones.";

// Code copied from a tutorial often starts with an import. A script has none of
// them, and the engine reports the first as "expecting '('" and the second as an
// unsupported keyword (worded as Node words them: an import outside a module and
// an unexpected export), neither of which says what is wrong.
const MODULE_ERROR = /^SyntaxError: (?:expecting '\('|unsupported keyword: (?:export|import)|Cannot use import statement outside a module|Unexpected token 'export')/;
const MODULE_STATEMENT = /^\s*(?:import\s*[\w${*"']|export\b)/m;
const MODULE_HINT = "Hint: this runs as a script, not a module, so import and export do not work.";

// Programs written for another place use what that place has, and the engine says
// only that the name is not defined. Names that programs often give to things of
// their own, such as Node, event or history, are left out.
const UNDEFINED_NAME = /^ReferenceError: '?(.+?)'? is not defined$/;
const HOST_HINT = "Hint: the sandbox has no require, process, fetch or file system: it runs JavaScript with no access to files or the network.";
const PAGE_HINT = "Hint: this is not a browser, so there is no page, window or alert. To show a value, use console.log or leave it on the last line.";
const PRINT_HINT = "Hint: in JavaScript, console.log prints a value.";
const INPUT_HINT = "Hint: a program cannot ask for a value while it runs here. Write the value in the code.";
const HINT_OF_NAME = new Map(
  (
    [
      [HOST_HINT, "require module exports process fetch fs __dirname __filename Deno Bun WebSocket XMLHttpRequest Request Response Headers FormData axios"],
      [
        PAGE_HINT,
        "window document alert localStorage sessionStorage navigator location self HTMLElement getComputedStyle addEventListener requestAnimationFrame Image Audio $ jQuery",
      ],
      [PRINT_HINT, "print println printf echo puts"],
      [INPUT_HINT, "prompt confirm input readline"],
    ] as const
  ).flatMap(([hint, names]) => names.split(" ").map((name) => [name, hint] as const)),
);

// `new Set<number>([1])` is also two comparisons, so a program with no other type
// runs as JavaScript, which looks for a value called number.
const TYPE_NAME = /^(?:number|string|boolean|bigint|symbol|object|unknown|never|any)$/;
const TYPE_ARGUMENT_HINT =
  "Hint: this line also reads as JavaScript, where < and > compare, so the types between them are not removed. Leave them out, or add a type to a variable to have the program read as TypeScript.";

// Written as on a calculator. log is left out, since it is more likely the one of console.
const MATH_NAME = /^(?:sqrt|cbrt|pow|abs|floor|ceil|round|trunc|sign|min|max|random|a?sinh?|a?cosh?|a?tanh?|atan2|exp|log2|log10|hypot|PI)$/;

// Unlike an import statement, an import() parses in a script, and fails when it runs.
const LOAD_ERROR = /^ReferenceError: could not load module /;
const LOAD_HINT = "Hint: the sandbox has no modules or packages to import.";

// How lines of Python, C, Java, C#, Go, Rust, PHP, Ruby and SQL begin that no line of JavaScript does.
const OTHER_LANGUAGE = new RegExp(
  [
    "def \\w+",
    "elif\\b",
    "(?:if|for|while|class) [^({\\n][^{\\n]*:[ \\t]*$",
    "from [\\w.]+ import\\b",
    "import [\\w.]+;?[ \\t]*$",
    "(?:print|echo|puts) [\"']",
    "#include\\b",
    "(?:std::)?cout *<<",
    "(?:int|void|char|double|float|bool|String) \\w+ ?[=;(]",
    "public (?:static )?(?:class|void|int|String)\\b",
    "System\\.out\\.",
    "Console\\.(?:Write|Read)",
    "using [\\w.]+;",
    "package \\w+;?[ \\t]*$",
    "func \\w+\\(",
    "fn \\w+",
    "<\\?php\\b",
    "(?:SELECT|INSERT INTO|UPDATE|DELETE FROM|CREATE TABLE) \\S",
  ]
    .map((line) => `^[ \\t]*${line}`)
    .join("|"),
  "m",
);
const OTHER_LANGUAGE_HINT = "Hint: this looks like another language, and only JavaScript and TypeScript run here.";

// A whole page starts with one of these, and what is in it reads as JSX.
const PAGE_START = /^\s*<(?:!doctype|html|head|body|script|style)\b/i;
const HTML_HINT = "Hint: this is HTML, and only JavaScript runs here. Send what is between <script> and </script>.";

const AWAIT_BEFORE = /(?<![\p{L}\p{N}_$.])await\s+$/u;
const VALUE_START = /^[\p{L}\p{N}_$"'`{]/u;
const AWAIT_HINT = "Hint: await works at the top of the program and in functions that start with async. Write async before the function that this await is in.";

const TIMEOUT_HINT = "Hint: the code ran longer than a run may take, which is often a loop that never ends. A sleep with setTimeout does not count.";

const CODE_SIGN = /[=[\]{}<>+*`$;|&\\/"_]|[\p{L}\p{N}]\(|\p{L}\.\p{L}/u;
// A single word is one only if a program is unlikely to have it for a name.
const LONE_WORD = /^\s*(?:hi|hello|hey|help|thanks|[\p{L}\p{M}]*[^\p{ASCII}\P{L}][\p{L}\p{M}]*)[\s.!?]*$/iu;
const TALK_HINT = "Hint: this does not look like code. The bot runs JavaScript and TypeScript, and /help shows examples.";

const MEMORY_ERROR = "Sandbox exceeded its memory limit.";
const MEMORY_HINT = "Hint: the code kept more in memory than a run may have, which is often an array or a string that grows in a loop that never ends.";

// A code fence that is opened and never closed is not taken off, so the engine
// reads its backticks as template literals and reports the end of the input.
const OPENING_FENCE = /^\s*```/;
const FENCE_HINT = "Hint: the code starts with a code fence that is never closed. Send the code without the fence, or add the closing fence at the end.";

/** One line on what usually causes an error like this one and what to do, when the error itself does not say. */
export function errorHint(execution: SandboxExecutionFailure, code: string): string | undefined {
  const isSyntaxError = execution.error.startsWith("SyntaxError: ");
  const source = code.split("\n")[(execution.line ?? 1) - 1] ?? "";
  const opening = code.indexOf("```");
  if (OPENING_FENCE.test(code) && !code.includes("```", opening + 3)) {
    return FENCE_HINT;
  }
  if (/^SyntaxError: unexpected character/.test(execution.error) && CURLY_QUOTES.test(code)) {
    return CURLY_QUOTES_HINT;
  }
  if (/^SyntaxError: unexpected character/.test(execution.error) && LOOKALIKE_CHARACTERS.test(code)) {
    return LOOKALIKE_HINT;
  }
  const name = UNDEFINED_NAME.exec(execution.error)?.[1];
  if ((isSyntaxError || /^(?:System|Console|cout|std)$/.test(name ?? "")) && OTHER_LANGUAGE.test(code)) {
    return OTHER_LANGUAGE_HINT;
  }
  if (MODULE_ERROR.test(execution.error) && MODULE_STATEMENT.test(code)) {
    return MODULE_HINT;
  }
  if (execution.timedOut) {
    return TIMEOUT_HINT;
  }
  if (execution.error === MEMORY_ERROR) {
    return MEMORY_HINT;
  }
  if (isSyntaxError && PAGE_START.test(code)) {
    return HTML_HINT;
  }
  if (LOAD_ERROR.test(execution.error)) {
    return LOAD_HINT;
  }
  // In any other function await is a plain name, so the engine stops at what comes after it.
  const upToError = Array.from(source).slice(0, (execution.column ?? 1) - 1).join("");
  const isPlainAwait = isSyntaxError && AWAIT_BEFORE.test(upToError) && VALUE_START.test(source.slice(upToError.length));
  if (isPlainAwait || execution.error.startsWith("SyntaxError: await is only valid in ") || execution.error === "ReferenceError: await is not defined") {
    return AWAIT_HINT;
  }
  if (execution.line && execution.column) {
    const brackets = bracketHint(execution.error, code, execution.line, execution.column);
    if (brackets) {
      return brackets;
    }
  }
  if ((isSyntaxError || name) && !CODE_SIGN.test(code) && (hasSentence(code) || LONE_WORD.test(code))) {
    return TALK_HINT;
  }
  if (name && TYPE_NAME.test(name) && new RegExp(`[\\w$]<[^<>()]*\\b${name}\\b[^()]*>\\s*\\(`).test(source)) {
    return TYPE_ARGUMENT_HINT;
  }
  // One that is not called may as well be a variable that was forgotten.
  if (name && MATH_NAME.test(name) && (name === "PI" || new RegExp(`(?<![\\w$.])${name}\\s*\\(`).test(source))) {
    return `Hint: in JavaScript it is Math.${name}.`;
  }

  return (
    HINT_OF_NAME.get(name ?? "") ??
    spellingHint(execution.error, code, source)
  );
}
