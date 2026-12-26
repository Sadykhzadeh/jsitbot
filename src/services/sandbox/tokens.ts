/**
 * The tokens of code that does not parse, for saying what is wrong with it. The engine and
 * the transpiler only say where they stopped, so the code around that place is read again.
 * This never fails: a character that starts no token is a token of its own.
 */

export interface Token {
  /** A keyword is a word too. A template is one token for each part of it between substitutions. */
  kind: "word" | "private" | "number" | "string" | "template" | "regexp" | "punctuator" | "unknown";
  text: string;
  /** Code points in front of the token, and up to its end. */
  start: number;
  end: number;
  /** Whether it begins a line, or a line ends between it and the token before. */
  afterLineBreak: boolean;
}

const SPACE = /(?:\s|\/\/[^\r\n\u2028\u2029]*|\/\*[^]*?(?:\*\/|$))+/uy;
const WORD = /[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*/uy;
const PRIVATE = /#[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*/uy;
const NUMBER = /0[xX][\da-fA-F_]*n?|0[oO][0-7_]*n?|0[bB][01_]*n?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]*)?n?/y;
const STRING = /'(?:[^'\\\r\n]|\\(?:\r\n|[^]))*'?|"(?:[^"\\\r\n]|\\(?:\r\n|[^]))*"?/uy;
// From the backtick, or the bracket that ends a substitution, up to the next substitution or the end.
const TEMPLATE = /[`}](?:[^`\\$]|\\[^]|\$(?!\{))*(?:`|\$\{|$)/uy;
const REGEXP = /\/(?:[^/\\[\r\n]|\\[^\r\n]|\[(?:[^\]\\\r\n]|\\[^\r\n])*\]?)+\/?[\p{ID_Continue}$]*/uy;
const PUNCTUATOR = />>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|\?\.(?!\d)|[{}()[\];,<>+\-*/%&|^!~?:=.]/y;

// The words that go before an operand, so that a slash after one begins a regular expression.
const BEFORE_OPERAND = new Set([
  "await", "case", "delete", "do", "else", "extends", "in", "instanceof", "new", "of", "return", "throw", "typeof", "void", "yield",
]);

/** Whether a value can end with this token, so that an operator may follow and another value may not. */
export function endsValue(token: Token | undefined): boolean {
  switch (token?.kind) {
    case undefined:
    case "unknown":
      return false;
    case "word":
      return !BEFORE_OPERAND.has(token.text);
    case "punctuator":
      return token.text === ")" || token.text === "]" || token.text === "}";
    case "template":
      return !token.text.endsWith("${");
    default:
      return true;
  }
}

/** Whether the token opens a bracket, which the beginning of a template's substitution does too. */
export function opens(token: Token): boolean {
  return token.kind === "template" ? token.text.endsWith("${") : token.kind === "punctuator" && /^[([{]$/.test(token.text);
}

/** Whether the token closes a bracket. The part of a template between two substitutions closes one and opens one. */
export function closes(token: Token): boolean {
  return token.kind === "template" ? token.text.startsWith("}") : token.kind === "punctuator" && /^[)\]}]$/.test(token.text);
}

/** The index of the innermost bracket that is open before the token at an index, or -1 when none is. */
export function openBefore(tokens: Token[], index: number): number {
  let closed = 0;
  for (let at = index - 1; at >= 0; at--) {
    if (opens(tokens[at]) && closed-- === 0) return at;
    if (closes(tokens[at])) closed++;
  }
  return -1;
}

export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  // For each open brace, whether it is that of a template's substitution.
  const substitutions: boolean[] = [];
  let at = 0;
  let points = 0;
  const read = (pattern: RegExp): string | undefined => {
    pattern.lastIndex = at;
    return pattern.exec(code)?.[0];
  };

  for (;;) {
    const space = read(SPACE) ?? "";
    at += space.length;
    points += Array.from(space).length;
    if (at >= code.length) return tokens;

    const c = code[at];
    const previous = tokens.at(-1);
    const afterLineBreak = /[\r\n\u2028\u2029]/.test(space);
    // After a brace on another line a statement is likelier than a division.
    const operand = !endsValue(previous) || (previous?.text === "}" && afterLineBreak);
    const kinds: Array<[Token["kind"], RegExp]> =
      c === "`" || (c === "}" && substitutions.at(-1)) ? [["template", TEMPLATE]]
      : c === "/" && operand ? [["regexp", REGEXP], ["punctuator", PUNCTUATOR]]
      : [["string", STRING], ["number", NUMBER], ["word", WORD], ["private", PRIVATE], ["punctuator", PUNCTUATOR]];

    let kind: Token["kind"] = "unknown";
    let text = String.fromCodePoint(code.codePointAt(at) as number);
    for (const [candidate, pattern] of kinds) {
      const found = read(pattern);
      if (found !== undefined) {
        kind = candidate;
        text = found;
        break;
      }
    }

    const start = points;
    at += text.length;
    points += Array.from(text).length;
    const token = { kind, text, start, end: points, afterLineBreak };
    tokens.push(token);
    if (c === "}") substitutions.pop();
    if (opens(token) && text.endsWith("{")) substitutions.push(kind === "template");
  }
}
