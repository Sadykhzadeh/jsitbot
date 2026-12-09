/**
 * The engine says what it expected where it stopped ("expecting ';'"); Node says
 * what it found instead ("Unexpected identifier 'b'"). The engine's place is the
 * token it found, so the message is made from the code there.
 */

const KEYWORDS = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum", "export",
  "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "new", "null", "return", "super",
  "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with",
]);

// The messages that stop at a token that did not belong there. "expecting ','" is only that
// inside the arguments of a call, which is told apart below.
const AT_A_TOKEN = /^(?:expecting '[;)\]}:(]'|variable name expected|invalid property name)$/;
const OPERATOR = /^(?:>>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|\?\.|[^\s\w$'"`\\#@])/;
const NAME = /^[A-Za-z_$][\w$]*/;
const NUMBER = /^(?:\.?\d)/;

/** Where the innermost open bracket before the offset is, and what it is; undefined when none is open. */
function openBracket(points: string[], offset: number): { at: number; bracket: string } | undefined {
  const open: Array<{ at: number; bracket: string }> = [];
  for (let i = 0; i < offset; i++) {
    const c = points[i];
    if (c === "'" || c === '"') {
      for (i++; i < offset && points[i] !== c && points[i] !== "\n"; i++) {
        if (points[i] === "\\") i++;
      }
    } else if (c === "/" && points[i + 1] === "/") {
      while (i < offset && points[i] !== "\n") i++;
    } else if (c === "/" && points[i + 1] === "*") {
      i += 2;
      while (i < offset && !(points[i] === "*" && points[i + 1] === "/")) i++;
      i++;
    } else if (c === "(" || c === "[" || c === "{") {
      open.push({ at: i, bracket: c });
    } else if (c === ")" || c === "]" || c === "}") {
      open.pop();
    }
  }
  return open.at(-1);
}

/** Whether the parenthesis at this place opens the arguments of a call, and not parameters or a condition. */
function opensCall(points: string[], at: number): boolean {
  let end = at;
  while (end > 0 && /[ \t]/.test(points[end - 1])) end--;
  let start = end;
  while (start > 0 && /[\w$]/.test(points[start - 1])) start--;
  const word = points.slice(start, end).join("");
  if (word === "" || KEYWORDS.has(word) || /^\d/.test(word)) return false;

  let before = start;
  while (before > 0 && /\s/.test(points[before - 1])) before--;
  const previous = points.slice(Math.max(0, before - 9), before).join("");
  if (/(?:^|[^\w$])(?:function|get|set|static|async)$/.test(previous) || previous.endsWith("*")) return false;
  if (before === 0 || /[;}{]$/.test(previous)) {
    // A call as a statement, or a method of a class or an object: the line before says which.
    const outer = openBracket(points, start);
    if (outer === undefined || outer.bracket !== "{") return outer === undefined;
    let head = outer.at;
    while (head > 0 && /\s/.test(points[head - 1])) head--;
    const text = points.slice(Math.max(0, head - 200), head).join("");
    return /\)$|=>$/.test(text) && !/\bclass\b[^{]*$/.test(text);
  }
  return true;
}

/**
 * Node's message for a syntax error at the offset (in code points) that the engine words
 * by what it expected there, or undefined to keep the engine's. Not given for code with
 * an await in it: the engine reads such code a second time as a function body and the
 * place it reports may be the first reading's.
 */
export function unexpectedToken(code: string, offset: number, message: string): string | undefined {
  const inExpression = /^unexpected token in expression: '(.+)'$/.exec(message);
  if (!AT_A_TOKEN.test(message) && message !== "expecting ','" && !inExpression) return undefined;
  if (/\bawait\b/.test(code)) return undefined;
  // The engine names the token itself here, and the code at the place is the same token.
  if (inExpression) return `Unexpected token '${inExpression[1]}'`;

  const points = Array.from(code);
  const rest = points.slice(offset, offset + 64).join("");
  const c = rest[0];
  if (c === undefined || c === "/") return undefined;

  if (message === "expecting ','") {
    const open = openBracket(points, offset);
    return open !== undefined && open.bracket === "(" && opensCall(points, open.at) ? "missing ) after argument list" : undefined;
  }

  // An import is not a program of this kind: it is what a module starts with.
  if (message === "expecting '('") {
    const before = points.slice(Math.max(0, offset - 40), offset).join("");
    if (/(?:^|[;}\n])\s*import\s*$/.test(before)) return "Cannot use import statement outside a module";
  }

  if (c === "'" || c === '"') return "Unexpected string";
  if (c === "`") return "Unexpected template string";
  if (NUMBER.test(rest)) return "Unexpected number";
  const name = NAME.exec(rest);
  if (name) return KEYWORDS.has(name[0]) ? `Unexpected token '${name[0]}'` : `Unexpected identifier '${name[0]}'`;
  const operator = OPERATOR.exec(rest);
  return operator ? `Unexpected token '${operator[0]}'` : undefined;
}
