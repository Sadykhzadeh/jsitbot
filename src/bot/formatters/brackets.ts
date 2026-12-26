const CLOSING = new Map([["(", ")"], ["[", "]"], ["{", "}"], ["${", "}"]]);
const TOKEN =
  /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'|[\p{L}\p{N}_$]+|[\s\S]/uy;
const TEMPLATE_TEXT = /(?:[^`\\$]|\\[\s\S]|\$(?!\{))*(`|\$\{)?/uy;
const REGULAR_EXPRESSION = /\/(?!\*)(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\//uy;
// What stands before a slash that starts a regular expression and does not divide.
const BEFORE_EXPRESSION = /^(?:|[([{,;=:?!&|+\-*%<>~^]|return|typeof|case|in|of|throw|await|yield)$/;

interface OpenBracket {
  bracket: string;
  line: number;
}

/**
 * The bracket or backtick that is still open at a place in a program, which is
 * the last one when there are several. None when all are closed, and undefined
 * when the brackets before that place do not match, so nothing can be said.
 */
function openBracketAt(code: string, end: number): OpenBracket | "none" | undefined {
  const open: { bracket: string; at: number }[] = [];
  let before = "";
  let at = 0;
  const read = (pattern: RegExp): RegExpExecArray | null => {
    pattern.lastIndex = at;
    return pattern.exec(code);
  };

  while (at < end) {
    if (open.at(-1)?.bracket === "`") {
      const [text, stop] = read(TEMPLATE_TEXT) ?? [""];
      at += text.length;
      if (stop === undefined) {
        break;
      }
      if (stop === "`") {
        open.pop();
        before = ")";
      } else {
        open.push({ bracket: stop, at: at - stop.length });
        before = "{";
      }
      continue;
    }

    const token = (BEFORE_EXPRESSION.test(before) ? read(REGULAR_EXPRESSION) : null)?.[0] ?? read(TOKEN)?.[0] ?? code[at];
    if (token === "`" || CLOSING.has(token)) {
      open.push({ bracket: token, at });
    } else if (/^[)\]}]$/.test(token) && CLOSING.get(open.pop()?.bracket ?? "") !== token) {
      return undefined;
    }
    if (!/^(?:\s|\/[/*])/.test(token)) {
      before = token;
    }
    at += token.length;
  }

  const last = open.at(-1);
  return last ? { bracket: last.bracket, line: code.slice(0, last.at).split("\n").length } : "none";
}

/**
 * A hint for a program that has a bracket too few or too many. The engine
 * points at the place where it could not go on, which is the end of the program
 * or a bracket that is right, and not at the one that was forgotten.
 */
export function bracketHint(error: string, code: string, line: number, column: number): string | undefined {
  const closing = /^SyntaxError: Unexpected token '([)\]}])'$/.exec(error)?.[1];
  if (!closing && !/^SyntaxError: (?:Unexpected end of input|missing \) after argument list)$/.test(error)) {
    return undefined;
  }

  const lines = code.split("\n");
  // The column counts code points.
  const onLine = Array.from(lines[line - 1] ?? "").slice(0, column - 1).join("").length;
  const place = lines.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0) + onLine;
  const open = openBracketAt(code, closing ? place : code.length);
  if (open === "none") {
    return closing && `Hint: this ${closing} closes nothing. Remove it, or add the bracket that it should close.`;
  }
  if (!open || (closing && CLOSING.get(open.bracket) === closing)) {
    return undefined;
  }

  return `Hint: the ${open.bracket}${lines.length > 1 ? ` on line ${open.line}` : ""} is never closed.`;
}
