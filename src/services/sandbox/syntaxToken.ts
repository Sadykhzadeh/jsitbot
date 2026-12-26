/**
 * The engine says what it expected where it stopped ("expecting ';'"); Node says
 * what it found instead ("Unexpected identifier 'b'"). The engine's place is the
 * token it found, so the message is made from the code there.
 */
import { closes, endsValue, openBefore, opens, tokenize, type Token } from "./tokens";

const KEYWORDS = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum", "export",
  "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "new", "null", "return", "super",
  "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with",
]);
const STRICT_RESERVED = new Set(["implements", "interface", "let", "package", "private", "protected", "public", "static", "yield"]);

// The messages that stop at a token that did not belong there. The engine cuts the name of a
// keyword that it expects down to a byte that is no character.
const AT_A_TOKEN = /^(?:expecting '[;,)\]}:({\ufffd]'?|variable name expected|invalid property name)$/;
const AT_A_TOKEN_TOO = new Set([
  "expecting field name", "function name expected", "class statement requires a name", "missing formal parameter", "identifier expected",
  "invalid switch statement", "meta expected", "expecting target", "expected 'of' or 'in' in for control expression",
  "cannot mix ?? with && or ||", "unexpected 'await' keyword", "invalid destructuring target",
]);

/** Where the engine stopped, and what it said there. The message can be the transpiler's too, which reads the code as TypeScript. */
interface Stop {
  tokens: Token[];
  /** The token at the place or the next one after it; the number of tokens when the code ends there. */
  at: number;
  /** The place, in code points. */
  offset: number;
  message: string;
}

/** What Node says, and the place it is about, in code points. */
interface Wording {
  text: string;
  offset: number;
}

function stopAt(code: string, offset: number, message: string): Stop {
  const tokens = tokenize(code);
  const at = tokens.findIndex((token) => token.end > offset);
  return { tokens, at: at === -1 ? tokens.length : at, offset, message };
}

/** The index of the last token before an index that the test accepts, or -1. */
function lastBefore(tokens: Token[], index: number, accepts: (token: Token, at: number) => boolean): number {
  let at = index - 1;
  while (at >= 0 && !accepts(tokens[at], at)) at--;
  return at;
}

const isPropertyName = (tokens: Token[], at: number) => /^\??\.$/.test(tokens[at - 1]?.text ?? "");

/** What the brace at an index opens. */
function braceKind(tokens: Token[], brace: number): "function" | "class" | "object" | "block" {
  const before = tokens[brace - 1];
  if (before === undefined || /^[;{}]$/.test(before.text)) return "block";
  if (before.text === "=>") return "function";
  if (before.text === ")") {
    const head = tokens[openBefore(tokens, brace - 1) - 1];
    return head?.kind === "word" && /^(?:if|for|while|switch|with|catch|await)$/.test(head.text) ? "block" : "function";
  }
  for (let at = brace - 1; at >= 0 && !/^[;{}]$/.test(tokens[at].text); at--) {
    if (tokens[at].text === "class" && !isPropertyName(tokens, at)) return "class";
  }
  if (before.kind === "word" && /^(?:else|do|try|finally|catch|static)$/.test(before.text)) return "block";
  // Only the type of what a function returns can be a value that stands before a brace.
  return endsValue(before) || before.text === ">" ? "function" : "object";
}

/** Whether the parenthesis at an index opens the arguments of a call, and not parameters, a condition or a group. */
function opensCall(tokens: Token[], parenthesis: number): boolean {
  const callee = tokens[parenthesis - 1];
  if (tokens[parenthesis]?.text !== "(" || callee === undefined) return false;
  if (callee.text === "?.") return true;
  if (callee.text === ")") {
    const head = tokens[openBefore(tokens, parenthesis - 1) - 1];
    return !(head?.kind === "word" && /^(?:if|for|while|with|await)$/.test(head.text));
  }
  if (callee.kind !== "word") return endsValue(callee) && callee.text !== "}";
  if (isPropertyName(tokens, parenthesis - 1) || callee.text === "super" || callee.text === "import") return true;
  if (KEYWORDS.has(callee.text) || !endsValue(callee)) return false;

  const before = tokens[parenthesis - 2];
  if (before?.text === "function" || (before?.text === "*" && tokens[parenthesis - 3]?.text === "function")) return false;
  // In the braces of a class or of an object, a name with parentheses is a method unless it is part of a value.
  const brace = openBefore(tokens, parenthesis - 1);
  if (tokens[brace]?.text !== "{" || !/^(?:[{},;*]|get|set|static|async)$/.test(before.text)) return true;
  return /^(?:function|block)$/.test(braceKind(tokens, brace));
}

/** Whether the token at an index stands in a function or in the body of a class, and not at the top level. */
function isInFunction(tokens: Token[], index: number): boolean {
  let closed = 0;
  // Whether the token before is still in the expression or the list item that the index is in.
  let sameExpression = true;
  for (let at = index - 1; at >= 0; at--) {
    const token = tokens[at];
    const next = tokens[at + 1];
    if (closed === 0 && next.afterLineBreak && next.kind === "word" && endsValue(token)) sameExpression = false;
    if (opens(token) && closed-- === 0) {
      if (token.text === "{" && /^(?:function|class)$/.test(braceKind(tokens, at))) return true;
      closed = 0;
      sameExpression = true;
    } else if (closed === 0 && /^[,;]$/.test(token.text)) {
      sameExpression = false;
    } else if (closed === 0 && sameExpression && token.text === "=>" && next.text !== "{") {
      return true;
    }
    if (closes(token)) closed++;
  }
  return false;
}

/** Whether the code at an index is strict: in the body of a class, or after a "use strict". */
function isStrict(tokens: Token[], index: number): boolean {
  if (tokens.slice(0, index).some((token) => /^(["'])use strict\1$/.test(token.text))) return true;
  for (let at = openBefore(tokens, index); at !== -1; at = openBefore(tokens, at)) {
    if (tokens[at].text === "{" && braceKind(tokens, at) === "class") return true;
  }
  return false;
}

/** The name the engine took an await for, so that it stopped at what comes after it; -1 when it did not. */
function awaitTakenForName({ tokens, at, message }: Stop): number {
  if (!/^expect(?:ing|ed) '|^"await" can only be used inside |^Cannot use "await" outside /.test(message)) return -1;
  if (tokens[at]?.text === "await" && tokens[at - 1]?.text === "for") return at;
  return tokens[at - 1]?.text === "await" && !isPropertyName(tokens, at - 1) ? at - 1 : -1;
}

/** A call that is not closed where the engine stopped, or, in the words of the transpiler, where the code ends. */
function unclosedCall({ tokens, at, offset, message }: Stop): Wording | undefined {
  const isEnd = message === "Unexpected end of input";
  if (message !== "expecting ','" && !isEnd) return undefined;
  const end = isEnd ? tokens.length : at;
  const open = openBefore(tokens, end);
  if (!opensCall(tokens, open)) return undefined;
  if (isEnd) {
    // The transpiler says the same of `f(a ? b`, where more than the parenthesis is missing.
    const inside = tokens.slice(open + 1).map((token) => token.text);
    const conditions = inside.filter((text) => text === "?").length - inside.filter((text) => text === ":").length;
    if (!endsValue(tokens.at(-1)) || conditions > 0) return undefined;
  }
  return { text: "missing ) after argument list", offset: end === tokens.length ? tokens[end - 1].end : offset };
}

/** A name that is declared a second time, which the engine reports at the token after it, or after the body of a class. */
function redeclared({ tokens, at }: Stop): Wording | undefined {
  let name = tokens[at - 1];
  if (name?.text === "}") {
    const body = openBefore(tokens, at - 1);
    if (braceKind(tokens, body) === "class") name = tokens[lastBefore(tokens, body, (token) => token.text === "class") + 1];
  }
  if ((name?.kind !== "word" && name?.kind !== "private") || KEYWORDS.has(name.text)) return undefined;
  return { text: `Identifier '${name.text}' has already been declared`, offset: name.start };
}

function withoutValue({ tokens, at, offset }: Stop): Wording {
  return { text: "Missing initializer in const declaration", offset: tokens[at - 1]?.start ?? offset };
}

/** A pattern that is declared without a value: `let { a };`. */
function patternWithoutValue({ tokens, at }: Stop): Wording | undefined {
  if (!/^[{[]$/.test(tokens[at]?.text ?? "")) return undefined;
  let close = at + 1;
  while (close < tokens.length && !(closes(tokens[close]) && openBefore(tokens, close) === at)) close++;
  if (close === tokens.length) return { text: "Unexpected end of input", offset: tokens[close - 1].end };
  return tokens[close + 1]?.text === "=" ? undefined : { text: "Missing initializer in destructuring declaration", offset: tokens[at].start };
}

/** A value in a pattern where only a name or another pattern can be: `const [1] = a`. */
function wrongDestructuring({ tokens, at }: Stop): string | undefined {
  return /^[:,]$/.test(tokens[at - 1]?.text ?? "") ? undefined : "Invalid destructuring assignment target";
}

/** A value that ++ or -- cannot change: `1++`. The engine stops at the operator after it, or behind the value. */
function wrongUpdate({ tokens, at, offset }: Stop): Wording {
  const isUpdate = (index: number) => /^(?:\+\+|--)$/.test(tokens[index]?.text ?? "");
  const isPostfix = (index: number) => endsValue(tokens[index - 1]) && !tokens[index].afterLineBreak;
  if (isUpdate(at) && isPostfix(at)) return { text: "Invalid left-hand side expression in postfix operation", offset };
  const operator = lastBefore(tokens, at, (_, index) => isUpdate(index) && !isPostfix(index));
  return { text: "Invalid left-hand side expression in prefix operation", offset: tokens[operator]?.start ?? offset };
}

/** The transpiler gives the beginning of the value, and says the same of an assignment. */
function wrongTarget(stop: Stop): Wording | undefined {
  const { tokens, at } = stop;
  if (/^(?:\+\+|--)$/.test(tokens[at - 1]?.text ?? "")) return wrongUpdate(stop);
  let depth = 0;
  for (let index = at; index < tokens.length; index++) {
    if (closes(tokens[index])) depth--;
    if (depth === 0 && /^(?:\+\+|--)$/.test(tokens[index].text)) return wrongUpdate({ ...stop, at: index });
    if (depth === 0 && /^[^=!<>]*=$|^(?:<<|>>>?)=$/.test(tokens[index].text)) return { text: "Invalid left-hand side in assignment", offset: stop.offset };
    if (opens(tokens[index])) depth++;
  }
  return undefined;
}

function wrongLabel({ tokens, at }: Stop): string | undefined {
  const label = tokens[at]?.text;
  const isOnBlock = tokens[at - 1]?.text === "continue" && tokens.slice(0, at).some((token, index) => token.text === label && tokens[index + 1]?.text === ":");
  return isOnBlock ? `Illegal continue statement: '${label}' does not denote an iteration statement` : `Undefined label '${label}'`;
}

/** A name that strict code may not declare or change, which the engine reports after it. */
function restrictedName({ tokens, at, offset }: Stop): Wording {
  const name = tokens[lastBefore(tokens, at + 1, (token) => /^(?:eval|arguments)$/.test(token?.text ?? ""))];
  return { text: "Unexpected eval or arguments in strict mode", offset: name?.start ?? offset };
}

const HEX = "[\\da-fA-F]";
const ESCAPE_FAULTS: Array<[RegExp, string]> = [
  [new RegExp(`^\\\\x(?!${HEX}{2})`), "Invalid hexadecimal escape sequence"],
  [new RegExp(`^\\\\u(?!${HEX}{4}|\\{0*(?:10|${HEX})?${HEX}{1,4}\\})`), "Invalid Unicode escape sequence"],
];
// These are wrong in a template and in strict code.
const OLD_ESCAPE_FAULTS: Array<[RegExp, string]> = [
  [/^\\(?:[1-7]|0\d)/, "Octal escape sequences are not allowed in "],
  [/^\\[89]/, "\\8 and \\9 are not allowed in "],
];

/** The first escape that is wrong in the string or the template at the place, which the engine reports where that begins. */
function wrongEscape({ tokens, at }: Stop): Wording | undefined {
  const token = tokens[at];
  if (token?.kind !== "string" && token?.kind !== "template") return undefined;
  const where = token.kind === "template" ? "template strings." : "strict mode.";
  const isOldWrong = token.kind === "template" || isStrict(tokens, at);
  for (const { index } of token.text.matchAll(/\\[^]/gu)) {
    const rest = token.text.slice(index);
    const old = isOldWrong ? OLD_ESCAPE_FAULTS.find(([fault]) => fault.test(rest)) : undefined;
    const text = ESCAPE_FAULTS.find(([fault]) => fault.test(rest))?.[1] ?? (old && old[1] + where);
    if (text !== undefined) return { text, offset: token.start + Array.from(token.text.slice(0, index)).length };
  }
  return undefined;
}

function wrongSeparator({ tokens, at }: Stop): string | undefined {
  const token = tokens[at];
  if (token?.kind !== "number") return undefined;
  if (token.text.includes("__")) return "Only one underscore is allowed as numeric separator";
  if (token.text.startsWith("0_")) return "Numeric separator can not be used after leading 0.";
  return /[\da-f]_(?:[.en]|$)/i.test(token.text) ? "Numeric separators are not allowed at the end of numeric literals" : undefined;
}

function undeclaredPrivate({ tokens, at }: Stop): string | undefined {
  return tokens[at]?.kind === "private" ? `Private field '${tokens[at].text}' must be declared in an enclosing class` : undefined;
}

// The one fault the transpiler finds in a pattern itself, which it reports at the character it stopped on.
const INSIDE_PATTERN = 'Unexpected ")" in regular expression';
// The last of the engine's messages is cut off where its buffer ends.
const PATTERN_FAULTS = new Map([
  [INSIDE_PATTERN, "Unmatched ')'"],
  ["expecting ')'", "Unterminated group"],
  ["extraneous characters at the end", "Unmatched ')'"],
  ["invalid group", "Invalid group"],
  ["invalid group name", "Invalid capture group name"],
  ["duplicate group name", "Duplicate capture group name"],
  ["group name not defined", "Invalid named capture referenced"],
  ["expecting group name", "Invalid named reference"],
  ["nothing to repeat", "Nothing to repeat"],
  ["invalid repetition count", "numbers out of order in {} quantifier"],
  ["invalid class range", "Range out of order in character class"],
  ["unexpected end", "Unterminated character class"],
  ["syntax error", "Lone quantifier brackets"],
  ["invalid escape sequence in regular expression", "Invalid escape"],
  ["back reference out of range in regular expression", "Invalid escape"],
  ["expecting '{' after \\p", "Invalid property name"],
  ["unknown unicode property name", "Invalid property name"],
  ["unknown unicode property value", "Invalid property name"],
  ["unknown unicode script", "Invalid property name"],
  ["unknown unicode general category", "Invalid property name"],
  ["invalid character in class in regular expression", "Invalid character in character class"],
  ["invalid operation in regular expression", "Invalid set operation in character class"],
  ["negated character class with strings in regular expression debu", "Negated character class may contain strings"],
]);
// An escape that is right in the Unicode mode, or the first two characters of one that is not.
const UNICODE_ESCAPE = /\\(?:u\{0*(?:10|[\da-f])?[\da-f]{1,4}\}|u[\da-f]{4}|c[a-z]|[^uc]|[uc])/giu;

/**
 * What is wrong with the regular expression at the place, which the engine reports
 * where it begins and the transpiler at the character of the pattern it stopped on.
 * Node reports it where the literal begins, so that is the place it is given.
 */
function wrongPattern({ tokens, at, offset, message }: Stop): string | Wording | undefined {
  const token = tokens[at];
  if (token?.kind !== "regexp") return undefined;
  if (/^invalid regular expression flags$|^(?:Duplicate|Invalid) flag "/.test(message)) return "Invalid regular expression flags";
  let fault = PATTERN_FAULTS.get(message);
  if (fault === undefined || (token.start !== offset && message !== INSIDE_PATTERN)) return undefined;

  const end = token.text.lastIndexOf("/");
  const pattern = token.text.slice(1, end);
  const flags = token.text.slice(end + 1);
  // The engine has one message for some faults that Node tells apart.
  if (message === "nothing to repeat" && /\(\?<?[=!][^()]*\)[*+?{]/.test(pattern)) fault = "Invalid quantifier";
  if (message === "invalid repetition count" && !/\{\d+,\d+\}/.test(pattern)) fault = "Incomplete quantifier";
  if (message === "invalid class range" && /[uv]/.test(flags) && /\\[dswp](?:\{[^}]*\})?-|-\\[dswp]/i.test(pattern)) fault = "Invalid character class";
  if (/^invalid escape/.test(message) && pattern.match(UNICODE_ESCAPE)?.some((escape) => /^\\[uc]$/i.test(escape))) fault = "Invalid Unicode escape";
  return { text: `Invalid regular expression: /${pattern}/${flags}: ${fault}`, offset: token.start };
}

/** A declaration where only a statement may be: `if (a) let b = 1`. */
function declarationAsStatement({ tokens, at }: Stop): string | undefined {
  const [first, second] = [tokens[at]?.text, tokens[at + 1]?.text];
  if (first === "let") return "Lexical declaration cannot appear in a single-statement context";
  if (first === "const" || first === "class") return `Unexpected token '${first}'`;
  if (first === "async") return "Async functions can only be declared at the top level or inside a block.";
  if (first !== "function") return undefined;
  if (second === "*") return "Generators can only be declared at the top level or inside a block.";
  return "In non-strict mode code, functions can only be declared at top level, inside a block, or as the body of an if statement.";
}

/** A member of a class that may not have the name it has. The engine reports it after the name. */
function wrongMember({ tokens, at }: Stop): Wording | undefined {
  const index = lastBefore(tokens, at + 1, (token) => /^(?:#?constructor|prototype)$/.test(token?.text ?? ""));
  const before = tokens[index - 1]?.text ?? "";
  if (index === -1) return undefined;
  const role = new Map([["get", "an accessor"], ["set", "an accessor"], ["async", "an async method"], ["*", "a generator"]]).get(before);
  const text =
    tokens[index].text === "prototype" ? "Classes may not have a static property named 'prototype'"
    : role ? `Class constructor may not be ${role}`
    : "Classes may not have a field named 'constructor'";
  return { text, offset: tokens[index].start };
}

/** A getter that takes a value, or a setter that does not take one. */
function wrongAccessor({ tokens, at }: Stop): string | undefined {
  const kind = tokens[lastBefore(tokens, at, (token, index) => /^[gs]et$/.test(token.text) && tokens[index + 1]?.text !== "(")]?.text;
  if (kind === "get") return "Getter must not have any formal parameters.";
  return kind === "set" ? "Setter must have exactly one formal parameter." : undefined;
}

/** `{ a = 1 }`, which is a pattern and not an object. */
function valueWithEqualsSign({ tokens, at }: Stop): string | undefined {
  const brace = openBefore(tokens, at);
  return tokens[at]?.text === "=" && tokens[brace]?.text === "{" && braceKind(tokens, brace) === "object" ? "Invalid shorthand property initializer" : undefined;
}

/** `for (let a, b of c)`; a head that has neither `of` nor semicolons names its token. */
function severalLoopVariables({ tokens, at }: Stop): string | undefined {
  const open = openBefore(tokens, at);
  const loop = tokens.slice(at).find((token, index) => /^(?:of|in)$/.test(token.text) && openBefore(tokens, at + index) === open)?.text;
  return tokens[at]?.text === "," && loop ? `Invalid left-hand side in for-${loop} loop: Must have a single binding.` : undefined;
}

/** What stands after a rest parameter, or as its default value. */
function afterRest({ tokens, at }: Stop): string | undefined {
  if (tokens[lastBefore(tokens, at, (token) => /^(?:,|\.\.\.)$/.test(token.text))]?.text !== "...") return undefined;
  if (tokens[at]?.text === ",") return "Rest parameter must be last formal parameter";
  return tokens[at]?.text === "=" ? "Rest parameter may not have a default initializer" : undefined;
}

/** The messages that are not about one token that does not belong, and what Node says instead. */
const WORDINGS: Array<[RegExp, string | ((stop: Stop) => string | Wording | undefined)]> = [
  [/^break must be inside loop or switch$/, "Illegal break statement"],
  [/^continue must be inside loop$/, "Illegal continue statement: no surrounding iteration statement"],
  [/^break\/continue label not found$/, wrongLabel],
  [/^duplicate label name$/, ({ tokens, at }) => `Label '${tokens[at]?.text}' has already been declared`],
  [/^invalid redefinition of (?:lexical identifier|global identifier|parameter name)$/, redeclared],
  [/^(?:expecting ','|Unexpected end of input)$/, unclosedCall],
  [/^missing initializer for const variable$/, withoutValue],
  [/^variable name expected$/, patternWithoutValue],
  [/^invalid destructuring target$/, wrongDestructuring],
  // The engine gives no place for this one, so it is the transpiler that reports it.
  [
    /^Unexpected token '\*\*'$/,
    ({ tokens, at }) =>
      endsValue(tokens[at - 1])
        ? "Unary operator used immediately before exponentiation expression. Parenthesis must be used to disambiguate operator precedence"
        : undefined,
  ],
  [/^invalid increment\/decrement operand$/, wrongUpdate],
  [/^Invalid assignment target$/, wrongTarget],
  [/^unsupported keyword: enum$/, "Unexpected reserved word"],
  [/^invalid (?:lvalue|variable name) in strict mode$|^invalid (?:function|argument) name in strict code$/, restrictedName],
  [/^cannot delete a direct reference in strict mode$/, "Delete of an unqualified identifier in strict mode."],
  [/^invalid keyword: with$/, "Strict mode code may not include a with statement"],
  [/^malformed escape sequence in string literal$|^octal escape sequences are not allowed in /, wrongEscape],
  [/^invalid number literal$/, wrongSeparator],
  [/^unexpected token in expression: '#|^Private name "#.+" must be declared |^Unexpected (?:token ')?#/, undeclaredPrivate],
  [/^private class field is already defined$/, redeclared],
  [/^cannot delete a private class field$/, "Private fields can not be deleted"],
  [/^unexpected token in expression: '[@\\]'$|^invalid first character of private name$/, "Invalid or unexpected token"],
  [/./, wrongPattern],
  [/^(?:lexical|function|class) declarations can't appear in single-statement context$/, declarationAsStatement],
  [/^invalid (?:method|field) name$/, wrongMember],
  [/^return in a static initializer block$/, "Illegal return statement"],
  [/^invalid number of arguments for getter or setter$/, wrongAccessor],
  [/^duplicate __proto__ property name$/, "Duplicate __proto__ fields are not allowed in object literals"],
  [/^expecting '}'$/, valueWithEqualsSign],
  [/^expected 'of' or 'in' in for control expression$/, severalLoopVariables],
  [/^a declaration in the head of a for-of loop can't have an initializer$/, "for-of loop variable declaration may not have an initializer."],
  [/^a declaration in the head of a for-in loop can't have an initializer$/, "for-in loop variable declaration may not have an initializer."],
  [/^invalid for in\/of left hand-side$/, "Invalid left-hand side in for-loop"],
  [/^expecting catch or finally$/, "Missing catch or finally after try"],
  [/^line terminator not allowed after throw$/, "Illegal newline after throw"],
  [/^expected '}' after template expression$/, "Missing } in template expression"],
  [/^expecting '\)'$/, afterRest],
  [/^(?:assignment rest property must be last|rest element must be the last one)$/, "Rest element must be last element"],
  [/^import\.meta only valid in module code$/, "Cannot use 'import.meta' outside a module"],
  [/^await in default expression$/, "Illegal await-expression in formal parameters of async function"],
  [/^new keyword cannot be used with an optional chain$/, "Invalid optional chain from new expression"],
  // What the transpiler says of an error after an await at the top level, where the engine stops.
  [/^Cannot use "break" here$/, "Illegal break statement"],
  [/^Cannot use "continue" here$/, "Illegal continue statement: no surrounding iteration statement"],
  [/^There is no containing label named /, wrongLabel],
  [/^The constant ".+" must be initialized$/, "Missing initializer in const declaration"],
  [/^This constant must be initialized$/, "Missing initializer in destructuring declaration"],
  [/^Syntax Error$/, (stop) => wrongEscape(stop) ?? wrongSeparator(stop)],
  [/^".+" cannot be bound multiple times in the same parameter list$/, "Duplicate parameter name not allowed in this context"],
  [/^".+" is a reserved word and cannot be used in strict mode$/, "Unexpected strict mode reserved word"],
  [/^Declarations with the name "(?:eval|arguments)" cannot be used in strict mode$/, restrictedName],
  [/^Cannot use a declaration in a single-statement context$/, declarationAsStatement],
  [/^Class constructor cannot be |^Invalid static method name |^Invalid field name\b/, wrongMember],
  [/^[GS]etter .+ must have /, wrongAccessor],
  [/^Cannot specify the "__proto__" property more than once per object$/, "Duplicate __proto__ fields are not allowed in object literals"],
  [/^Unexpected newline after "throw"$/, "Illegal newline after throw"],
];

/**
 * Node's message for an error about the meaning of the code and not about a token, and the
 * place of it, such as a name that is declared twice: the engine reports that at the token
 * after the name. The offsets count code points. Undefined when the message is of another
 * kind, or the code at the place is not what the message says.
 */
export function misplacedStatement(code: string, offset: number, message: string): { text: string; offset: number } | undefined {
  const stop = stopAt(code, offset, message);
  const awaited = awaitTakenForName(stop);
  if (awaited !== -1) {
    // The transpiler is not mistaken about an await, where the engine stops at the ones at the top level too.
    const isWrong = message.includes("await") || isInFunction(stop.tokens, awaited);
    const text = "await is only valid in async functions and the top level bodies of modules";
    return isWrong ? { text, offset: stop.tokens[awaited].start } : undefined;
  }

  for (const [pattern, wording] of WORDINGS) {
    if (!pattern.test(message)) continue;
    const found = typeof wording === "string" ? wording : wording(stop);
    if (found !== undefined) return typeof found === "string" ? { text: found, offset } : found;
  }
  return undefined;
}

/** Node's name for the token at an index, which does not belong there. */
function unexpected({ tokens, at, message }: Stop): string | undefined {
  const { kind, text } = tokens[at];
  switch (kind) {
    case "string":
      return "Unexpected string";
    case "number":
      return "Unexpected number";
    case "template":
      return text.startsWith("`") ? "Unexpected template string" : "Unexpected token '}'";
    case "regexp":
      return "Unexpected token '/'";
    case "punctuator":
      return `Unexpected token '${text}'`;
    case "word":
      if (text === "enum" || (text === "await" && !message.startsWith("expecting"))) return "Unexpected reserved word";
      if (STRICT_RESERVED.has(text) && isStrict(tokens, at)) return "Unexpected strict mode reserved word";
      return KEYWORDS.has(text) ? `Unexpected token '${text}'` : `Unexpected identifier '${text}'`;
    case "private":
      return `Unexpected identifier '${text}'`;
    case "unknown":
      return "Invalid or unexpected token";
  }
}

/**
 * Node's message for a syntax error at the offset (in code points) that the engine words
 * by what it expected there, or undefined to keep the engine's.
 */
export function unexpectedToken(code: string, offset: number, message: string): string | undefined {
  const inExpression = /^unexpected token in expression: '(.+)'$/.exec(message);
  if (!AT_A_TOKEN.test(message) && !AT_A_TOKEN_TOO.has(message) && !inExpression) return undefined;
  const stop = stopAt(code, offset, message);
  const { tokens, at } = stop;
  // An await at the top level is right, and the engine reads such code a second time as the
  // body of a function: this is the place of the await, and what is wrong comes after it.
  if (awaitTakenForName(stop) !== -1) return undefined;
  // The engine names the token itself here, and the code at the place is the same token.
  if (inExpression && tokens[at]?.start !== offset) return `Unexpected token '${inExpression[1]}'`;
  if (tokens[at] === undefined) return undefined;

  // An import is not a program of this kind: it is what a module starts with.
  if (message === "expecting '('" && tokens[at - 1]?.text === "import") return "Cannot use import statement outside a module";
  return unexpected(stop);
}
