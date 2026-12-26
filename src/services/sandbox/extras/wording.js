// What Node says of an error that the engine words without it: the callee of a call that is
// not a function, the value that is not iterable, the argument that a built-in did not take,
// the property and the object of a write that failed. Evaluated the first time such an error
// is printed; see wordingOf in guest.js. It is read from the program, which the host gave the
// guest, at the place in it that the stack of the error has: first the tokens there, then
// what they are written as and, for the messages with a value, what they are worth. Where the
// program does not show it, the engine's wording stays.
(function (register, seed, host) {
  "use strict";

  // Helpers the guest captured before any program ran, so that a program that
  // changes String or RegExp methods cannot change what is named.
  const indexOf = host.indexOf;
  const slice = host.slice;
  const exec = host.exec;
  const characters = host.characters;

  const NOT_A_FUNCTION = "not a function";
  const NOT_A_CONSTRUCTOR = " is not a constructor";
  const NOT_ITERABLE = "value is not iterable";
  const NOT_ITERABLE_READ = "cannot read property 'Symbol.iterator' of ";
  const NOT_CONVERTIBLE = "cannot convert to object";
  const READ_ONLY = "' is read-only";
  const PRIVATE_HEAD = "private class field '";
  const PRIVATE_TAIL = "' does not exist";
  const BRAND = "invalid brand on object";
  const NOT_EXTENSIBLE = "object is not extensible";
  const SPREAD_NEEDS_ITERATOR = "Spread syntax requires ...iterable[Symbol.iterator] to be a function";

  function matches(pattern, text) {
    return exec(pattern, text) !== null;
  }

  // The name of the native function the first frame of an error is in, or undefined when the first frame is a program's.
  function nativeMethod(error) {
    const stack = host.frames(error);
    const end = indexOf(stack, "\n");
    const frame = end === -1 ? stack : slice(stack, 0, end);
    if (indexOf(frame, "(native)") === -1) return undefined;
    const from = indexOf(frame, "at ") + 3;
    const to = indexOf(frame, " (", from);
    return from >= 3 && to !== -1 ? slice(frame, from, to) : undefined;
  }

  // The program as tokens, each with its kind, its text, where it starts and ends, and the indexes of the bracket that
  // closes it, of the one it closes and of the one it is in, or -1. A template is one string token, or, with ${} in it, a token for each piece
  // of its text: `a${, }b${ and }c`, where ${ opens a bracket and } closes it.
  const NAME = 1;
  const NUMBER = 2;
  const STRING = 3;
  const PATTERN = 4;
  const PIECE = 5;
  const MARK = 6;
  const SPACE_TOKEN = /(?:\s|\/\/[^\n]*|\/\*[^]*?\*\/)+/y;
  const NAME_TOKEN = /#?(?:[A-Za-z_$]|[^\x00-\x7f\s])(?:[\w$]|[^\x00-\x7f\s])*/y;
  const NUMBER_TOKEN = /(?:0[xXoObB][\da-fA-F_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)n?/y;
  const STRING_TOKEN = /"(?:[^"\\\n]|\\[^])*"|'(?:[^'\\\n]|\\[^])*'/y;
  const TEMPLATE_TEXT = /(?:[^`\\$]|\\[^]|\$(?!\{))*(?:`|\$\{)/y;
  const PATTERN_TOKEN = /\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[A-Za-z]*/y;
  const MARK_TOKEN = /=>|\?\.(?!\d)|\.\.\.|\+\+|--|\*\*=?|&&=?|\|\|=?|\?\?=?|[=!]==?|<<=?|>>>?=?|[-+*/%&|^<>]=?|[^]/y;
  // The words that an expression cannot end with, so that a bracket after one opens a group, not the arguments of a call.
  const OPERATOR_WORD = /^(?:await|yield|return|typeof|void|delete|new|throw|in|of|instanceof|case|do|else|extends|default|if|while|for|with|switch|catch|const|let|var)$/;

  // The words whose parentheses are not the end of an expression.
  const STATEMENT_WORD = /^(?:if|while|for|with|switch|catch)$/;

  function sticky(pattern, source, at) {
    pattern.lastIndex = at;
    const found = exec(pattern, source);
    return found === null ? "" : found[0];
  }

  function tokenize(source) {
    const tokens = [];
    const open = [];
    let at = 0;
    while (at < source.length) {
      const character = source[at];
      const next = source[at + 1];
      if (character <= " " || character > "~" || (character === "/" && (next === "/" || next === "*"))) {
        const space = sticky(SPACE_TOKEN, source, at).length;
        if (space > 0) {
          at += space;
          continue;
        }
      }
      const index = tokens.length;
      const opener = open.length > 0 ? tokens[open[open.length - 1]] : undefined;
      let kind = MARK;
      let text = "";
      if (character === "`" || (character === "}" && opener !== undefined && opener.kind === PIECE)) {
        text = character + sticky(TEMPLATE_TEXT, source, at + 1);
        const ends = text.length > 1 && text[text.length - 1] === "`";
        kind = character === "`" && ends ? STRING : PIECE;
      } else {
        // The kind of a token can be told from its first character, or from its first two.
        if ((character >= "0" && character <= "9") || (character === "." && next >= "0" && next <= "9")) kind = NUMBER;
        else if (character === '"' || character === "'") kind = STRING;
        else if (character === "/" && !endsOperand(tokens, index - 1)) kind = PATTERN;
        else if ((character >= "a" && character <= "z") || (character >= "A" && character <= "Z") || character === "_" || character === "$" || character === "#" || character > "~") kind = NAME;
        if (kind !== MARK) text = sticky(kind === NAME ? NAME_TOKEN : kind === NUMBER ? NUMBER_TOKEN : kind === STRING ? STRING_TOKEN : PATTERN_TOKEN, source, at);
        if (text === "") {
          kind = MARK;
          text = sticky(MARK_TOKEN, source, at);
        }
      }

      tokens[index] = { kind, text, start: at, end: at + text.length, close: -1, open: -1, parent: -1 };
      at += text.length;
      const closes = kind === PIECE ? character === "}" : kind === MARK && (character === ")" || character === "]" || character === "}");
      if (closes && open.length > 0) {
        tokens[index].open = open[open.length - 1];
        opener.close = index;
        open.length--;
      }
      if (open.length > 0) tokens[index].parent = open[open.length - 1];
      if (kind === PIECE ? text[text.length - 1] === "{" : kind === MARK && (character === "(" || character === "[" || character === "{")) open[open.length] = index;
    }
    return tokens;
  }

  function isMark(tokens, index, text) {
    const token = tokens[index];
    return token !== undefined && token.kind === MARK && token.text === text;
  }

  // Whether the token is a word of the language that wants something after it. After a dot any word is a name.
  function isOperatorWord(tokens, index) {
    const token = tokens[index];
    return token.kind === NAME && matches(OPERATOR_WORD, token.text) && !isMark(tokens, index - 1, ".") && !isMark(tokens, index - 1, "?.");
  }

  // Whether an expression can end with the token, so that a bracket after it is a call or an index and a slash divides.
  function endsOperand(tokens, index) {
    const token = tokens[index];
    if (token === undefined) return false;
    if (token.kind === MARK) return token.text === ")" || token.text === "]";
    if (token.kind === PIECE) return token.text[token.text.length - 1] === "`";
    return token.kind !== NAME || !isOperatorWord(tokens, index);
  }

  // The index after a token, or after everything in the bracket or the template that it opens.
  function after(tokens, index) {
    let last = index;
    while (tokens[last].close >= 0) last = tokens[last].close;
    return last + 1;
  }

  // The code last read: its tokens, and where each of its lines starts.
  let read = { source: undefined, tokens: undefined, lines: undefined, functions: undefined };
  function program() {
    const source = host.source();
    if (read.source !== source) {
      const lines = [];
      for (let start = 0; start !== 0 || lines.length === 0; start = indexOf(source, "\n", start) + 1) lines[lines.length] = start;
      read = { source, tokens: tokenize(source), lines, functions: undefined };
    }
    return read;
  }

  // The index of the token that a program's code threw an error at, or the number of tokens when it is past the last one.
  // Undefined when the stack does not say.
  function thrownAt(error) {
    return tokenAt(host.where(error));
  }

  // The same for a place given as line and column.
  function tokenAt(where) {
    const colon = indexOf(where, ":");
    if (colon === -1) return undefined;
    const { source, tokens, lines } = program();
    let offset = lines[+slice(where, 0, colon) - 1];
    if (offset === undefined) return undefined;
    // The column counts code points, and a string counts code units.
    for (let column = +slice(where, colon + 1); column > 1; column--) {
      const character = source[offset];
      offset += character >= "\ud800" && character <= "\udbff" ? 2 : 1;
    }
    let low = 0;
    let high = tokens.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (tokens[middle].end <= offset) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  // An expression written as V8 writes it in its errors: names, chains and literals as they are, the arguments of a call as
  // (...), an operator with its operands in parentheses, and (intermediate value) for what has no short form.
  const INTERMEDIATE = "(intermediate value)";
  const LEVELS = { __proto__: null, ",": 1, "??": 3, "||": 4, "&&": 5, "|": 6, "^": 7, "&": 8, "==": 9, "!=": 9, "===": 9, "!==": 9, "<": 10, ">": 10, "<=": 10, ">=": 10, "instanceof": 10, "in": 10, "<<": 11, ">>": 11, ">>>": 11, "+": 12, "-": 12, "*": 13, "/": 13, "%": 13, "**": 14 };
  const ASSIGNS = /^(?:\*\*|<<|>>>?|&&|\|\||\?\?|[-+*/%&|^])?=$/;
  const PREFIX = /^(?:!|-|\+|~|typeof|void|delete)$/;
  const PLAIN_NUMBER = /^-?[\d.e+]+$/;
  const ESCAPE = /\\([^])/g;
  const PLAIN_ESCAPE = { __proto__: null, n: "\n", t: "\t", r: "\r", "\n": "" };

  // The value of a string token, or undefined when it has an escape that is written with digits.
  function stringValue(token) {
    const body = slice(token.text, 1, token.text.length - 1);
    if (indexOf(body, "\\", 0) === -1) return body;
    let value = "";
    let from = 0;
    let found;
    ESCAPE.lastIndex = 0;
    while ((found = exec(ESCAPE, body)) !== null) {
      const escaped = found[1];
      if (indexOf("0123456789xubfv\r\u2028\u2029", escaped, 0) !== -1) return undefined;
      value += slice(body, from, found.index) + (escaped in PLAIN_ESCAPE ? PLAIN_ESCAPE[escaped] : escaped);
      from = found.index + 2;
    }
    return value + slice(body, from);
  }

  // The tokens from one index up to another as V8 writes the expression they are, or undefined when they are not one that is known here.
  function written(tokens, from, to) {
    let at = from;
    let end = to;
    // The operator of the text made last, when that is operands joined by one: V8 joins more operands of the same operator to it.
    let joined = "";

    function refuse() {
      throw INTERMEDIATE;
    }

    function is(text) {
      return at < end && isMark(tokens, at, text);
    }

    function inside(read) {
      const outerEnd = end;
      const close = tokens[at].close;
      if (close < 0 || close >= outerEnd) refuse();
      at++;
      end = close;
      const text = read();
      if (at !== end) refuse();
      at = close + 1;
      end = outerEnd;
      return text;
    }

    // Goes past an expression that is not written out, to the comma or the end after it.
    function skip() {
      while (at < end && !is(",")) at = after(tokens, at);
    }

    function elements() {
      let text = "[";
      while (at < end) {
        if (!is(",")) {
          if (is("...")) {
            at++;
            text += "(..." + expression(2) + ")";
          } else text += expression(2);
        }
        if (at < end) {
          if (!is(",")) refuse();
          at++;
          if (at < end) text += ",";
        }
      }
      return text + "]";
    }

    function properties() {
      let text = "{";
      while (at < end) {
        skip();
        text += INTERMEDIATE;
        if (at < end) at++;
      }
      return text + "}";
    }

    function functionBody() {
      while (at < end && !is("{")) at = after(tokens, at);
      if (at >= end) refuse();
      at = after(tokens, at);
      return INTERMEDIATE;
    }

    function primary() {
      if (at >= end) refuse();
      const token = tokens[at];
      const next = at + 1 < end ? tokens[at + 1] : undefined;
      const arrow = next !== undefined && next.kind === MARK && next.text === "=>";
      if (token.kind === NUMBER) {
        at++;
        return token.text[token.text.length - 1] === "n" ? INTERMEDIATE : numberName(token.text);
      }
      if (token.kind === STRING) {
        at++;
        const value = stringValue(token);
        return value === undefined ? refuse() : '"' + value + '"';
      }
      if (token.kind === PATTERN) {
        at++;
        return token.text;
      }
      if (token.kind === PIECE) {
        // Only what is put into a template is written, one after the other.
        let text = "";
        while (tokens[at].text[tokens[at].text.length - 1] === "{") {
          const outerEnd = end;
          end = tokens[at].close;
          at++;
          text += expression(1);
          if (at !== end) refuse();
          end = outerEnd;
        }
        at++;
        return text;
      }
      if (token.kind === NAME) {
        const word = token.text;
        if (arrow) {
          at++;
          skip();
          return INTERMEDIATE;
        }
        if (word === "function" || word === "class" || (word === "async" && next !== undefined && next.text === "function")) return functionBody();
        if (word === "async" && next !== undefined && next.kind === MARK && next.text === "(" && isMark(tokens, next.close + 1, "=>")) {
          skip();
          return INTERMEDIATE;
        }
        if (word === "new") {
          at++;
          // The parentheses after a constructor are its own, and what it makes has no name.
          member(primary(), false);
          if (is("(")) at = tokens[at].close + 1;
          return INTERMEDIATE;
        }
        if (word === "import" || word === "super" && next === undefined || matches(OPERATOR_WORD, word)) refuse();
        at++;
        return word === "super" ? INTERMEDIATE : word;
      }
      if (token.text === "[") return inside(elements);
      if (token.text === "{") return inside(properties);
      if (token.text !== "(") refuse();
      if (isMark(tokens, token.close + 1, "=>")) {
        skip();
        return INTERMEDIATE;
      }
      return inside(() => expression(1));
    }

    function member(head, calls) {
      let text = head;
      for (;;) {
        let optional = "";
        if (is("?.")) {
          at++;
          optional = "?.";
        }
        if (optional === "" && is(".")) at++;
        else if (optional === "" || is("[") || is("(")) {
          if (is("[")) {
            const key = tokens[at + 1];
            const value = key.kind === STRING && tokens[at].close === at + 2 ? stringValue(key) : undefined;
            const inner = inside(() => expression(1));
            text += value === undefined ? optional + "[" + inner + "]" : (optional === "" ? "." : optional) + value;
            joined = "";
            continue;
          }
          if (!is("(") || !calls) return text;
          at = tokens[at].close + 1;
          text += "(...)";
          joined = "";
          continue;
        }
        if (at >= end || tokens[at].kind !== NAME) refuse();
        const name = tokens[at].text;
        text += name[0] === "#" ? optional + "[" + name + "]" : (optional === "" ? "." : optional) + name;
        joined = "";
        at++;
      }
    }

    function unary() {
      if (at >= end) refuse();
      const token = tokens[at];
      if (token.kind === MARK && (token.text === "++" || token.text === "--")) {
        at++;
        const text = "(" + token.text + unary() + ")";
        joined = "";
        return text;
      }
      if ((token.kind === MARK || token.kind === NAME) && matches(PREFIX, token.text)) {
        at++;
        const operand = unary();
        joined = "";
        if (token.text === "-" && matches(PLAIN_NUMBER, operand)) return numberName("-" + operand);
        // V8 works out an operator over a literal when it reads the program.
        if (token.kind === MARK && matches(/^(?:-?[\d.]|"|(?:true|false|null)$)/, operand)) refuse();
        return "(" + token.text + (token.kind === NAME ? " " : "") + operand + ")";
      }
      if (token.kind === NAME && token.text === "await") {
        at++;
        unary();
        joined = "";
        return INTERMEDIATE;
      }
      joined = "";
      const text = member(primary(), true);
      if (is("++") || is("--")) {
        joined = "";
        return "(" + text + tokens[at++].text + ")";
      }
      return text;
    }

    function expression(lowest) {
      let left = unary();
      for (;;) {
        if (at >= end) return left;
        const operator = tokens[at].text;
        if (tokens[at].kind !== MARK && operator !== "in" && operator !== "instanceof") refuse();
        if (operator === "?") {
          if (lowest > 2) return left;
          at++;
          expression(2);
          if (!is(":")) refuse();
          at++;
          expression(2);
          joined = "";
          left = INTERMEDIATE + INTERMEDIATE + INTERMEDIATE;
          continue;
        }
        if (matches(ASSIGNS, operator)) {
          if (lowest > 2) refuse();
          at++;
          expression(2);
          joined = "";
          continue;
        }
        const level = LEVELS[operator];
        if (level === undefined || level < lowest) return left;
        const before = joined;
        at++;
        const right = expression(operator === "**" ? level : level + 1);
        if (matches(PLAIN_NUMBER, left) && matches(PLAIN_NUMBER, right) && operator !== ",") refuse();
        left = before === operator ? slice(left, 0, left.length - 1) + " " + operator + " " + right + ")" : "(" + left + " " + operator + " " + right + ")";
        joined = operator;
      }
    }

    try {
      const text = expression(1);
      return at === end ? text : undefined;
    } catch (ignored) {
      return undefined;
    }
  }

  // Where the chain of names, indexes and calls that ends just before index starts, how many calls it has, and how many
  // times new is written before it. Undefined when no such chain ends there.
  function chainBefore(tokens, index) {
    let at = index - 1;
    let calls = 0;
    if (isMark(tokens, at, "?.")) at--;
    for (;;) {
      if (!endsOperand(tokens, at) && !isMark(tokens, at, "}")) return undefined;
      const token = tokens[at];
      if (token.kind === MARK || token.kind === PIECE) {
        if (token.open < 0) return undefined;
        at = token.open;
        if (token.kind === PIECE) {
          while (tokens[at].open >= 0) at = tokens[at].open;
          if (endsOperand(tokens, at - 1)) return undefined;
          break;
        }
        let before = at - 1;
        if (isMark(tokens, before, "?.")) before--;
        // What an if or a loop is about is in parentheses too, and is not what is called after it.
        const statement = isMark(tokens, before, ")") && tokens[before].open > 0 && isOperatorWord(tokens, tokens[before].open - 1) && matches(STATEMENT_WORD, tokens[tokens[before].open - 1].text);
        if (token.text === "}" || statement || !endsOperand(tokens, before)) break;
        if (token.text === ")") calls++;
        at = before;
      } else if (token.kind === NAME && (isMark(tokens, at - 1, ".") || isMark(tokens, at - 1, "?."))) {
        at -= 2;
      } else {
        // The result of a tagged template is not the template.
        if (token.text[0] === "`" && endsOperand(tokens, at - 1)) return undefined;
        break;
      }
    }
    if (isMark(tokens, at, "{") && !startsLiteral(tokens, at)) return undefined;
    let news = 0;
    while (tokens[at - 1 - news] !== undefined && tokens[at - 1 - news].kind === NAME && tokens[at - 1 - news].text === "new" && isOperatorWord(tokens, at - 1 - news)) news++;
    return { start: at, calls, news };
  }

  // Whether the brace opens an object and not a block or the body of a function.
  function startsLiteral(tokens, index) {
    const before = tokens[index - 1];
    if (before === undefined) return false;
    return before.kind === MARK ? before.text !== ")" && before.text !== "=>" && before.text !== ";" && before.text !== "{" && before.text !== "}" : before.kind === NAME && (before.text === "return" || before.text === "yield" || before.text === "await");
  }

  // What an expression of the program is worth, for the messages that say a value. Nothing of the program runs for it:
  // only literals, names and data properties are read, and undefined is returned for anything else. A value comes in a
  // box, and what is not known of an array or an object literal is UNKNOWN in the one that stands for it. The box says
  // that it is made when the value only has the shape of the real one, which may hold other things by now.
  const UNKNOWN = { __proto__: null };
  const DECLARES = /^(?:const|let|var)$/;
  const DECLARES_ONE = /^(?:const|let|var|function|class)$/;
  const VALUE_WORD = /^(?:true|false|null)$/;
  // The error whose values are looked for, and the place on its stack that they are looked for at.
  let thrown;
  let level = 0;
  const MOST_LEVELS = 10;
  const MOST_STEPS = 1000;
  const STEPS_OF_NAME = 10;
  let steps = 0;

  // Whether the parentheses that open at index hold the parameters of a function or the name of a caught error.
  function holdsParameters(tokens, index) {
    const next = tokens[index].close + 1;
    if (isMark(tokens, next, "=>")) return true;
    return isMark(tokens, next, "{") && !(index > 0 && tokens[index - 1].text !== "catch" && isOperatorWord(tokens, index - 1));
  }

  // Whether the name at index is declared there. More than that counts, such as what is in the default of a parameter, so
  // that a name is never taken for another one with the same letters.
  function isDeclared(tokens, index) {
    if (isMark(tokens, index + 1, "=>")) return true;
    const before = tokens[index - 1];
    if (before === undefined) return false;
    if (before.kind === NAME && matches(DECLARES_ONE, before.text)) return true;
    if (before.kind === MARK && before.text === "*" && index > 1 && tokens[index - 2].text === "function") return true;
    const parent = tokens[index].parent;
    if (before.kind === MARK && before.text === ",") {
      for (let at = index - 1; at > parent && !isMark(tokens, at, ";"); at = tokens[at].open >= 0 ? tokens[at].open - 1 : at - 1) {
        if (tokens[at].kind === NAME && matches(DECLARES, tokens[at].text)) return true;
      }
    }
    for (let at = parent; at >= 0; at = tokens[at].parent) {
      if (tokens[at].text === "(" ? holdsParameters(tokens, at) : at > 0 && tokens[at - 1].kind === NAME && matches(DECLARES, tokens[at - 1].text)) return true;
    }
    return false;
  }

  // Whether the name at index is given another value there. As above, more than that counts.
  function isAssigned(tokens, index) {
    const next = tokens[index + 1];
    // What is assigned to is then a property of what the name holds.
    if (isMark(tokens, index + 1, ".") || isMark(tokens, index + 1, "[")) return false;
    if (next !== undefined && next.kind === MARK && (next.text === "++" || next.text === "--" || matches(ASSIGNS, next.text))) return true;
    if (isMark(tokens, index - 1, "++") || isMark(tokens, index - 1, "--")) return true;
    if (isMark(tokens, index - 1, "(") && next !== undefined && (next.text === "of" || next.text === "in")) return true;
    for (let at = tokens[index].parent; at >= 0; at = tokens[at].parent) {
      // The key of a property that is assigned to.
      if (isMark(tokens, at, "[") && endsOperand(tokens, at - 1)) return false;
      if (isMark(tokens, tokens[at].close + 1, "=")) return true;
    }
    return false;
  }

  // The value a name has. One that is declared only at the top of the program is read there, unless the program gives it
  // other values, since an error can be printed later than it was thrown. One that is declared once is what
  // it was given there.
  function nameValue(tokens, name, index) {
    steps += STEPS_OF_NAME;
    let declarations = 0;
    let nested = false;
    let constant = -1;
    let empty = false;
    const others = functionsWithout(tokens, name, index);
    for (let at = 0; at < tokens.length; at++) {
      if (tokens[at].kind !== NAME || tokens[at].text !== name || isMark(tokens, at - 1, ".") || isMark(tokens, at - 1, "?.")) continue;
      let other = 0;
      while (other < others.length && !(at >= others[other].from && at < others[other].to)) other++;
      if (other < others.length) continue;
      if (!isDeclared(tokens, at)) {
        if (isAssigned(tokens, at)) return undefined;
        continue;
      }
      declarations++;
      const next = tokens[at + 1];
      if (at === 0 || !matches(DECLARES, tokens[at - 1].text)) {
        // A pattern, a parameter, a function or a class.
      } else if (isMark(tokens, at + 1, "=")) {
        // A var can be read before it is given its value.
        if (tokens[at - 1].text !== "var") constant = at + 2;
      } else if (next === undefined || (next.text !== "of" && next.text !== "in")) empty = true;
      if (tokens[at].parent >= 0) {
        let outer = tokens[at].parent;
        while (tokens[outer].parent >= 0) outer = tokens[outer].parent;
        // A pattern at the top declares names of the top.
        if (tokens[outer].text === "(" || outer === 0 || !matches(DECLARES, tokens[outer - 1].text)) nested = true;
      }
    }
    if (!nested) {
      const property = host.descriptor(host.global, name);
      if (property !== undefined && !("value" in property)) return undefined;
      try {
        return { value: host.read(name) };
      } catch (ignored) {}
    }
    if (declarations === 1 && empty) return { value: undefined };
    if (declarations !== 1 || constant < 0) return parameterValue(tokens, name, index);
    const given = valueOf(tokens, constant, expressionEnd(tokens, constant));
    return given === undefined || isKey(given.value) ? given : { value: given.value, made: true };
  }

  // Where the functions are that have a parameter of the given name of their own and are not around the token at index.
  function functionsWithout(tokens, name, index) {
    const found = [];
    const functions = functionsOf(tokens);
    for (let i = 0; i < functions.length; i++) {
      const { start, params, end } = functions[i];
      if (!(start < index && index < end) && positionOf(tokens, functions[i], name) >= 0) found[found.length] = { from: params < 0 ? start : params, to: end };
    }
    return found;
  }

  // The object that this stands for in a method or a constructor, from the call that led to the error.
  function thisValue(tokens, index) {
    const around = functionsAround(tokens, index);
    let owner = around.length - 1;
    while (owner >= 0 && around[owner].arrow) owner--;
    const running = owner < 0 ? undefined : runningFunction(around[owner]);
    const call = running === undefined ? undefined : callOf(running);
    if (call === undefined) return undefined;
    const { callerLevel } = running;
    const { at } = call;
    const { start, calls, news } = chainBefore(tokens, at);
    const from = start - news;
    if (news === 1 && calls === 0) return atLevel(callerLevel, () => instanceOf(tokens, from, isMark(tokens, at, "(") ? tokens[at].close + 1 : at));
    // A method of what new has just made.
    if (news === 1 && calls === 1 && isMark(tokens, at - 2, ".")) return atLevel(callerLevel, () => instanceOf(tokens, from, at - 2));
    const found = atLevel(callerLevel, () => (tokens[start].text === "super" && call.through === undefined && at <= start + 3 ? thisValue(tokens, start) : receiverOf(call)));
    return found === undefined || isKey(found.value) ? undefined : found;
  }

  // The functions around the token at index, the innermost last.
  function functionsAround(tokens, index) {
    const found = [];
    const functions = functionsOf(tokens);
    for (let i = 0; i < functions.length; i++) if (functions[i].start < index && index < functions[i].end) found[found.length] = functions[i];
    return found;
  }

  // The functions of the program: each as functionAt gives it, with where it starts and its name.
  function functionsOf(tokens) {
    if (read.functions !== undefined) return read.functions;
    const found = [];
    for (let start = 0; start < tokens.length; start++) {
      const { text } = tokens[start];
      // A bracket starts an arrow function. Any other function starts at the word or the name before it.
      if (text === "catch" || (text === "(" && !isMark(tokens, tokens[start].close + 1, "=>")) || !startsFunction(tokens, start)) continue;
      const { params, body, end } = functionAt(tokens, start);
      let before = start - 1;
      while (before >= 0 && (tokens[before].text === "async" || tokens[before].text === "function" || tokens[before].text === "*")) before--;
      const named = isMark(tokens, start + 1, "(") && text !== "function" && text !== "async";
      const holder = isMark(tokens, before, "=") || isMark(tokens, before, ":") ? tokens[before - 1] : undefined;
      // A getter and a setter are called without a call in the program.
      const accessor = before >= 0 && (tokens[before].text === "get" || tokens[before].text === "set");
      found[found.length] = { start, params, body, end, arrow: isMark(tokens, body - 1, "=>"), accessor, name: named ? text : holder === undefined || holder.kind !== NAME ? undefined : holder.text };
    }
    read.functions = found;
    return found;
  }

  // Where on the stack a function of the program is running, counted from the place that values are looked for at, and
  // the place that called it. Undefined when it is not running, or more than once.
  function runningFunction(running) {
    if (running === undefined || running.accessor) return undefined;
    const { tokens } = program();
    let found;
    for (let number = level; number < level + MOST_LEVELS; number++) {
      const place = placeOf(thrown, number);
      const at = place === undefined || place.top ? undefined : tokenAt(place.where);
      if (at === undefined) break;
      // What fails before the first call in a function is put at its start.
      const around = functionsAround(tokens, at);
      const body = startsFunction(tokens, at) ? functionAt(tokens, at).body : around.length > 0 ? around[around.length - 1].body : -1;
      if (body !== running.body) continue;
      if (found !== undefined) return undefined;
      let callerLevel = number + 1;
      let caller = placeOf(thrown, callerLevel);
      while (running.name === "constructor" && caller !== undefined && isBareClass(tokens, tokenAt(caller.where))) caller = placeOf(thrown, ++callerLevel);
      if (caller === undefined) return undefined;
      found = { ...running, caller, callerLevel };
      // The function that an error is in is the one that runs last.
      if (number === level) return found;
    }
    return found;
  }

  // Whether the place is that of a class without a constructor, which hands what it is given to the one it extends. The
  // engine puts it at the end of the class.
  function isBareClass(tokens, at) {
    return isMark(tokens, at, "}") && tokens[at].open > 0 && classOf(tokens, tokens[at].open) >= 0;
  }

  // The call that started a function, or undefined when the call there is not one of that function.
  function callOf(running) {
    const { caller, name, start, end } = running;
    const call = callAt(caller, "", caller.builtIns[0], 1);
    if (call === undefined) return undefined;
    const { tokens, at, through } = call;
    let last = isMark(tokens, at - 1, "?.") ? at - 2 : at - 1;
    if (through !== undefined) last -= 2;
    if (last < 0) return undefined;
    const { text, open } = tokens[last];
    if (open >= 0 ? open < start && end <= last : text === name || (name === "constructor" && (text === "super" || chainBefore(tokens, at).news > 0))) return call;
    return undefined;
  }

  // What reads of the program at another place on the stack are worth.
  function atLevel(number, look) {
    const before = level;
    if (number > MOST_LEVELS) return undefined;
    level = number;
    const found = look();
    level = before;
    return found;
  }

  // The position of a parameter in a function, or -1.
  function positionOf(tokens, { params, start }, name) {
    const parts = params < 0 ? [{ from: start, to: start + 1 }] : partsOf(tokens, params);
    for (let i = 0; i < parts.length; i++) {
      const { from, to } = parts[i];
      if (tokens[from].kind === NAME && tokens[from].text === name && (to === from + 1 || isMark(tokens, from + 1, "="))) return i;
    }
    return -1;
  }

  // The innermost function around the token at index with a parameter of the given name, as it runs on the stack, with the
  // position of the parameter and how often its name is used. One that is declared again there or given another value is
  // not known.
  function parameterAt(tokens, name, index) {
    const around = functionsAround(tokens, index);
    for (let i = around.length - 1; i >= 0; i--) {
      const position = positionOf(tokens, around[i], name);
      if (position < 0) continue;
      const { params, start, end } = around[i];
      let uses = -1;
      for (let at = params < 0 ? start : params; at < end; at++) {
        // A write to arguments[0] changes the parameter too.
        if (tokens[at].text === "arguments" && isMark(tokens, at + 1, "[") && isAssignment(tokens, tokens[at + 1].close + 1)) return undefined;
        if (tokens[at].kind !== NAME || tokens[at].text !== name || isMark(tokens, at - 1, ".") || isMark(tokens, at - 1, "?.")) continue;
        if (uses >= 0 && (isDeclared(tokens, at) || isAssigned(tokens, at))) return undefined;
        uses++;
      }
      const running = runningFunction(around[i]);
      return running === undefined ? undefined : { running, position, uses };
    }
    return undefined;
  }

  // The value that a parameter was given by the call that led to the error.
  function parameterValue(tokens, name, index) {
    const parameter = parameterAt(tokens, name, index);
    const call = parameter === undefined ? undefined : callOf(parameter.running);
    if (call === undefined) return undefined;
    const { running, position, uses } = parameter;
    const given = atLevel(running.callerLevel, () => argumentOf(call, position));
    if (given === undefined || isKey(given.value)) {
      const part = running.params < 0 ? undefined : partsOf(tokens, running.params)[position];
      if (given === undefined || given.value !== undefined || part === undefined || part.to === part.from + 1) return given;
      return atLevel(running.callerLevel - 1, () => valueOf(tokens, part.from + 2, part.to));
    }
    // An object that is made in the call can have been changed in the function that got it.
    const part = call.parts[call.through === undefined ? position : position + 1];
    return uses < 2 || tokens[part.from].kind === NAME ? given : { value: given.value, made: true };
  }

  // Where the expression that starts at index ends: at a comma, a semicolon or a bracket that closes what it is in, or
  // where a second operand follows the first, which is another statement.
  function expressionEnd(tokens, index) {
    let at = index;
    // The words before the body of a function or a class are one operand with it.
    if (index < tokens.length && matches(/^(?:function|class)$/, tokens[index].text)) while (at < tokens.length - 1 && !isMark(tokens, at, "{")) at = after(tokens, at);
    while (at < tokens.length) {
      const token = tokens[at];
      if (token.open >= 0 || (token.kind === MARK && (token.text === "," || token.text === ";"))) break;
      if (at > index && token.kind !== MARK && token.kind !== PIECE && token.text !== "in" && token.text !== "instanceof" && (endsOperand(tokens, at - 1) || isMark(tokens, at - 1, "}"))) break;
      at = after(tokens, at);
    }
    return at;
  }

  // The parts between the commas in the bracket that opens at index, each as where it starts and ends.
  function partsOf(tokens, index) {
    const parts = [];
    const { close } = tokens[index];
    let from = index + 1;
    while (from < close) {
      let to = from;
      while (to < close && !isMark(tokens, to, ",")) to = after(tokens, to);
      parts[parts.length] = { from, to };
      from = to + 1;
    }
    return parts;
  }

  // The value of a property, unless reading it would run something: a getter, or the trap of a proxy.
  function propertyValue(box, key) {
    if (box.made || box.value === undefined || box.value === null) return undefined;
    for (let holder = host.object(box.value); holder !== null; holder = host.prototypeOf(holder)) {
      if (host.isProxy(holder)) return undefined;
      const descriptor = host.descriptor(holder, key);
      if (descriptor !== undefined) return "value" in descriptor && descriptor.value !== UNKNOWN ? { value: descriptor.value } : undefined;
    }
    return { value: undefined };
  }

  function valueOf(tokens, from, to) {
    // Names that stand for lists of names can take more steps than a run has time for.
    if (++steps > MOST_STEPS || from >= to) return undefined;
    const token = tokens[from];
    const only = to === from + 1;
    const text = () => slice(host.source(), token.start, tokens[to - 1].end);
    if (only && (token.kind === NUMBER || token.kind === STRING || token.kind === PATTERN || (token.kind === NAME && matches(VALUE_WORD, token.text)))) return { value: host.read(text()) };
    if (isMark(tokens, from, "-") && to === from + 2 && tokens[from + 1].kind === NUMBER) return { value: host.read(text()) };
    // A function is made and not called.
    if (token.text === "function" || isMark(tokens, from + 1, "=>") || (token.kind === MARK && token.text === "(" && isMark(tokens, token.close + 1, "=>"))) {
      return expressionEnd(tokens, from) === to && (token.text !== "function" || isMark(tokens, to - 1, "}")) ? { value: host.read("(" + text() + "\n)") } : undefined;
    }

    let found;
    let at = from + 1;
    if (token.text === "new" && isOperatorWord(tokens, from)) return instanceOf(tokens, from, to);
    if (token.text === "Object" && isMark(tokens, from + 1, ".") && isMark(tokens, from + 3, "(") && tokens[from + 3].close === to - 1 && matches(/^(?:freeze|seal|preventExtensions)$/, tokens[from + 2].text)) {
      const part = partsOf(tokens, from + 3)[0];
      const kept = part === undefined ? undefined : valueOf(tokens, part.from, part.to);
      if (kept !== undefined && (isMark(tokens, part.from, "[") || isMark(tokens, part.from, "{")) && tokens[part.from].close === part.to - 1) host.preventExtensions(kept.value);
      return kept === undefined || isKey(kept.value) ? kept : { value: kept.value, made: true };
    }
    if (token.kind === NAME) {
      if (token.text === "super" || isOperatorWord(tokens, from)) return undefined;
      if (isMark(tokens, from + 1, "(") && tokens[from + 1].close === to - 1) {
        // A call is not made again. Only one of a function that returns nothing is known.
        const called = declaredOnce(tokens, token.text);
        const isEmpty = called >= 0 && startsFunction(tokens, called) && !isAsync(tokens, called) && !isMark(tokens, called + 1, "*") && returnsNothing(tokens, called, true);
        return isEmpty ? { value: undefined } : undefined;
      }
      found = token.text === "this" ? thisValue(tokens, from) : nameValue(tokens, token.text, from);
    } else if (token.kind === MARK && token.close >= 0) {
      at = token.close + 1;
      if (token.text === "(") found = valueOf(tokens, from + 1, token.close);
      else found = token.text === "[" ? arrayOf(tokens, from) : objectOf(tokens, from);
    }
    while (found !== undefined && at < to) {
      if (isMark(tokens, at, ".") && tokens[at + 1].kind === NAME && tokens[at + 1].text[0] !== "#") {
        found = propertyValue(found, tokens[at + 1].text);
        at += 2;
      } else if (isMark(tokens, at, "[")) {
        const key = valueOf(tokens, at + 1, tokens[at].close);
        found = key === undefined || !isKey(key.value) ? undefined : propertyValue(found, key.value);
        at = tokens[at].close + 1;
      } else return undefined;
    }
    return found;
  }

  // An object of the class that new is given, without calling its constructor.
  function instanceOf(tokens, from, to) {
    let end = from + 2;
    while (isMark(tokens, end, ".")) end += 2;
    if (end < to && (!isMark(tokens, end, "(") || tokens[end].close !== to - 1)) return undefined;
    const made = valueOf(tokens, from + 1, end);
    const prototype = made === undefined ? undefined : propertyValue(made, "prototype");
    return prototype === undefined || isKey(prototype.value) ? undefined : { value: host.create(prototype.value), made: true };
  }

  // Whether a value is a key as it is, without a toString of the program's that would make it one.
  function isKey(value) {
    return value === null || (typeof value !== "object" && typeof value !== "function");
  }

  function arrayOf(tokens, index) {
    const parts = partsOf(tokens, index);
    const values = [];
    for (let i = 0; i < parts.length; i++) {
      const { from, to } = parts[i];
      if (isMark(tokens, from, "...")) return undefined;
      const element = valueOf(tokens, from, to);
      host.define(values, i, element === undefined ? UNKNOWN : element.value);
    }
    return { value: values };
  }

  function objectOf(tokens, index) {
    const parts = partsOf(tokens, index);
    const made = {};
    for (let i = 0; i < parts.length; i++) {
      const { from, to } = parts[i];
      const word = tokens[from].kind === MARK || (tokens[from + 1].kind !== MARK && matches(/^(?:get|set|async)$/, tokens[from].text)) ? from + 1 : from;
      const key = tokens[word];
      if (isMark(tokens, from, "...") || isMark(tokens, from, "[") || key.kind === MARK || key.text === "__proto__") return undefined;
      const given = to === from + 1 ? nameValue(tokens, key.text, from) : isMark(tokens, from + 1, ":") ? valueOf(tokens, from + 2, to) : undefined;
      host.define(made, key.kind === NAME ? key.text : host.read(key.text), given === undefined ? UNKNOWN : given.value);
    }
    return { value: made };
  }

  // A key as V8 puts it in a message.
  function keyText(value) {
    return typeof value === "symbol" ? host.symbolText(value) : String(value);
  }

  // A property read of null or undefined by a key in brackets, which the engine does not give. Node always does.
  const READ_WITHOUT_KEY = "cannot read property of ";
  function indexWording(error, message) {
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    const { tokens } = program();
    const key = at !== undefined && isMark(tokens, at, "[") ? valueOf(tokens, at + 1, tokens[at].close) : undefined;
    return "Cannot read properties of " + slice(message, READ_WITHOUT_KEY.length) + (key === undefined || !isKey(key.value) ? "" : " (reading '" + keyText(key.value) + "')");
  }

  // What a call tried to call, as Node names it: "obj.run is not a function", "f(...) is not a function" for a call of a
  // result, "5 is not a function" for a number before a line that opens a bracket, or "obj.Run is not a constructor" after new.
  function calleeWording(error) {
    const { tokens } = program();
    let at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    if (at !== undefined && at < tokens.length && tokens[at].text === "return") at = callBracket(tokens, at);
    if (at === undefined) return undefined;
    let end = at;
    // A call is thrown from its bracket, and the call of a method with a template from the dot or the bracket of the method.
    if (isMark(tokens, at, ".")) end = at + 2;
    else if (isMark(tokens, at, "[")) end = tokens[at].close + 1;
    const chain = chainBefore(tokens, end);
    if (chain === undefined) return undefined;
    // new without arguments is thrown from what comes after it.
    const constructs = chain.news > chain.calls;
    if (!constructs && !isMark(tokens, end, "(") && (tokens[end] === undefined || tokens[end].text[0] !== "`")) return undefined;
    const callee = written(tokens, constructs ? chain.start : chain.start - chain.news, isMark(tokens, end - 1, "?.") ? end - 1 : end);
    return callee === undefined ? undefined : callee + (constructs ? NOT_A_CONSTRUCTOR : " is not a function");
  }

  // The operand on each side of the operator at index, with where it starts and ends. Undefined for a side where another
  // operator binds its operands first, whose result is not known.
  function operandsOf(tokens, index) {
    const level = LEVELS[tokens[index].text];
    const binds = (at) => tokens[at] !== undefined && (LEVELS[tokens[at].text] > level || (matches(PREFIX, tokens[at].text) && !endsOperand(tokens, at)));
    const chain = chainBefore(tokens, index);
    const left = chain === undefined || chain.news > 0 || binds(chain.start - 1) ? undefined : { from: chain.start, to: index };
    let end = index + 1;
    if (tokens[end] === undefined || binds(end)) return { left, right: undefined };
    end = after(tokens, end);
    while (isMark(tokens, end, ".") || isMark(tokens, end, "[") || isMark(tokens, end, "(")) end = isMark(tokens, end, ".") ? end + 2 : after(tokens, end);
    return { left, right: binds(end) ? undefined : { from: index + 1, to: end } };
  }

  // The operator that an error was thrown from, with the boxes of its operands, or undefined when the engine puts the
  // error somewhere else. through is the method of the engine that the operator calls, if it does.
  function operatorAt(error, word, through) {
    const at = nativeMethod(error) === through ? thrownAt(error) : undefined;
    const { tokens } = program();
    if (at === undefined || at === tokens.length || tokens[at].text !== word || endsOperand(tokens, at)) return undefined;
    const { left, right } = operandsOf(tokens, at);
    return { left: left === undefined ? undefined : valueOf(tokens, left.from, left.to), right: right === undefined ? undefined : valueOf(tokens, right.from, right.to) };
  }

  // The in operator looked for a key in something that is no object.
  function inWording(error) {
    const operator = operatorAt(error, "in");
    if (operator === undefined || operator.left === undefined || operator.right === undefined) return undefined;
    if (!isKey(operator.left.value) || isObject(operator.right.value)) return undefined;
    return "Cannot use 'in' operator to search for '" + keyText(operator.left.value) + "' in " + keyText(operator.right.value);
  }

  // The right side of instanceof is no object, or an object that is no function. The engine has the same words for both.
  function instanceofWording(error) {
    const operator = operatorAt(error, "instanceof");
    if (operator === undefined || operator.right === undefined) return undefined;
    return "Right-hand side of 'instanceof' is not " + (isObject(operator.right.value) ? "callable" : "an object");
  }

  // The right side of instanceof is a function without a prototype, such as an arrow function, or with one that is no object.
  function prototypeWording(error) {
    const operator = operatorAt(error, "instanceof", "[Symbol.hasInstance]");
    const prototype = operator === undefined || operator.right === undefined ? undefined : propertyValue(operator.right, "prototype");
    if (prototype === undefined || isObject(prototype.value)) return undefined;
    return "Function has non-object prototype '" + keyText(prototype.value) + "' in instanceof check";
  }

  // A place of the program on the stack of an error, counted from 0 for the innermost: where it is, as line and column, and
  // the built-ins between it and the place before it, the innermost first. The frames of the sandbox around a method of the
  // engine are left out, with the apply it calls the method through. Undefined when the stack has no such place.
  function placeOf(error, number) {
    const stack = host.frames(error);
    let builtIns = [];
    let engine = false;
    let places = 0;
    const file = "(" + host.file + ":";
    for (let start = 0; start < stack.length; ) {
      const next = indexOf(stack, "\n", start);
      const end = next === -1 ? stack.length : next;
      const frame = slice(stack, start, end);
      const place = indexOf(frame, file);
      if (place !== -1) {
        if (places === number) return { where: slice(frame, place + file.length, frame.length - 1), builtIns, top: indexOf(frame, "at <eval> (") !== -1 };
        places++;
        builtIns = [];
        engine = false;
      } else if (indexOf(frame, " (native)") !== -1) {
        builtIns[builtIns.length] = slice(frame, indexOf(frame, "at ") + 3, indexOf(frame, " (native)"));
        engine = true;
      } else if (builtIns.length > 0 && builtIns[builtIns.length - 1] === "apply") builtIns.length--;
      // A method that the sandbox writes itself has no other frame than its own.
      else if (builtIns.length < 2 && !engine) builtIns[0] = slice(frame, indexOf(frame, "at ") + 3, indexOf(frame, " ("));
      start = end + 1;
    }
    return undefined;
  }

  // The call of the program that a built-in threw an error in: its method, its arguments, and call or apply when it was
  // called through that. Undefined when a built-in called it, whose arguments the program does not show.
  function builtInCall(error) {
    const place = placeOf(error, 0);
    if (place === undefined || place.builtIns.length === 0) return undefined;
    return callAt(place, place.builtIns[0], place.builtIns[1], 2);
  }

  // The bracket of the call that is at a place of the program, or what comes after a new without one. The engine puts a call
  // that is all that a function returns at the word return. Undefined when there is no call there.
  function callBracket(tokens, at) {
    if (at === undefined || (isMark(tokens, at, "(") && (endsOperand(tokens, at - 1) || isMark(tokens, at - 1, "}") || isMark(tokens, at - 1, "?.")))) return at;
    if (at < tokens.length && tokens[at].text === "return" && isOperatorWord(tokens, at)) {
      const bracket = tokens[expressionEnd(tokens, at + 1) - 1].open;
      const chain = bracket > 0 && isMark(tokens, bracket, "(") ? chainBefore(tokens, bracket) : undefined;
      return chain !== undefined && chain.start - chain.news === at + 1 ? bracket : undefined;
    }
    const chain = chainBefore(tokens, at);
    return chain === undefined || chain.news === 0 ? undefined : at;
  }

  // The call at a place of the program, of the given method and through the given one, when there were no more built-ins
  // than that between it and what it led to.
  function callAt({ where, builtIns }, method, through, most) {
    if (builtIns.length > most || (through !== undefined && through !== "call" && through !== "apply")) return undefined;
    const { tokens } = program();
    const at = callBracket(tokens, tokenAt(where));
    if (at === undefined) return undefined;
    const parts = isMark(tokens, at, "(") ? partsOf(tokens, at) : [];
    for (let i = 0; i < parts.length; i++) if (isMark(tokens, parts[i].from, "...")) return undefined;
    return { method, through, tokens, at, parts };
  }

  // The box of the argument at a position, or undefined when it is not known.
  function argumentOf(call, position) {
    if (call.through === "apply") return undefined;
    const part = call.parts[call.through === undefined ? position : position + 1];
    return part === undefined ? { value: undefined } : valueOf(call.tokens, part.from, part.to);
  }

  // A value as V8 writes it with its type: number 5, string "x", object null, object.
  function typedText(value) {
    if (value === undefined) return "undefined";
    if (value === null) return "object null";
    if (typeof value === "string") return 'string "' + value + '"';
    return typeof value + (typeof value === "number" || typeof value === "boolean" ? " " + String(value) : "");
  }

  // A value as V8 writes it without its type, or undefined for an object that V8 has other words for: 5, x, #<Object>,
  // [object Array], and the source of a function.
  function plainText(value) {
    if (isKey(value)) return keyText(value);
    if (typeof value === "function") return host.functionText(value);
    if (host.isProxy(value)) return undefined;
    const method = propertyValue({ value }, "toString");
    if (method === undefined) return undefined;
    if (host.isArray(value)) return "[object Array]";
    // The prototype of a class is named by the class in V8, which its constructor property does not have to be.
    if (host.descriptor(value, "constructor") !== undefined) return undefined;
    const name = method.value === host.objectToString ? host.constructorName(value) : null;
    return name === null ? undefined : "#<" + name + ">";
  }

  // Which argument is the callback of a built-in that takes one.
  const CALLBACK = { __proto__: null, map: 0, forEach: 0, filter: 0, some: 0, every: 0, find: 0, findIndex: 0, findLast: 0, findLastIndex: 0, flatMap: 0, reduce: 0, reduceRight: 0, from: 1 };

  // Reflect.apply and Reflect.construct given something else than a function or a constructor.
  function reflectWording(call) {
    const target = argumentOf(call, 0);
    if (target === undefined) return undefined;
    if (call.method === "apply") {
      const text = typeof target.value === "function" ? undefined : plainText(target.value);
      const type = isKey(target.value) ? typeof target.value : "object";
      if (text === undefined || !matches(/^(?:number|string|object)$/, type) || target.value === null) return undefined;
      return "Function.prototype.apply was called on " + text + ", which is " + (type === "object" ? "an " : "a ") + type + " and not a function";
    }
    if (call.method !== "construct") return undefined;
    // The third argument is looked at last, so it is the one when the first is a constructor.
    const wrong = typeof target.value === "function" && call.parts.length > 2 ? argumentOf(call, 2) : target;
    const text = wrong === undefined ? undefined : plainText(wrong.value);
    return text === undefined ? undefined : text + NOT_A_CONSTRUCTOR;
  }

  // What a built-in was given in place of a function.
  function callbackWording(error) {
    const call = builtInCall(error);
    if (call !== undefined && (call.method === "sort" || call.method === "toSorted")) {
      const comparator = argumentOf(call, 0);
      const text = comparator === undefined || typeof comparator.value === "function" ? undefined : plainText(comparator.value);
      return text === undefined ? undefined : "The comparison function must be either a function or undefined: " + text;
    }
    if (call !== undefined && call.method === "Promise") {
      const executor = argumentOf(call, 0);
      const text = executor === undefined || typeof executor.value === "function" ? undefined : plainText(executor.value);
      return text === undefined ? undefined : "Promise resolver " + text + " is not a function";
    }
    if (call !== undefined && call.method === "groupBy") {
      const callback = argumentOf(call, 1);
      const text = callback === undefined || typeof callback.value === "function" ? undefined : plainText(callback.value);
      return text === undefined ? undefined : text + " is not a function";
    }
    if (call !== undefined && ownerOf(call) === "Reflect") return reflectWording(call);
    const position = call === undefined ? undefined : CALLBACK[call.method];
    const given = position === undefined ? undefined : argumentOf(call, position);
    return given === undefined || typeof given.value === "function" ? undefined : typedText(given.value) + " is not a function";
  }

  // The member of an object that ends just before the token at index end: where the expression of the object starts and
  // ends, and the box of the key.
  function memberBefore(tokens, end) {
    let dot = end - 2;
    if (isMark(tokens, end - 1, "]")) {
      dot = tokens[end - 1].open;
      if (!endsOperand(tokens, dot - 1)) return undefined;
    } else if (end < 3 || tokens[end - 1].kind !== NAME || !isMark(tokens, dot, ".")) return undefined;
    const chain = chainBefore(tokens, end);
    if (chain === undefined || chain.news > 0 || chain.start >= dot) return undefined;
    const key = isMark(tokens, dot, ".") ? { value: tokens[dot + 1].text } : valueOf(tokens, dot + 1, end - 1);
    return { from: chain.start, to: dot, key: key === undefined || !isKey(key.value) ? undefined : key };
  }

  function isUpdate(tokens, index) {
    const token = tokens[index];
    return token !== undefined && token.kind === MARK && (token.text === "++" || token.text === "--");
  }

  function isAssignment(tokens, index) {
    const token = tokens[index];
    return token !== undefined && token.kind === MARK && (matches(ASSIGNS, token.text) || isUpdate(tokens, index));
  }

  // Whether what ends before the token at index is given a value without an operator after it: in a pattern, or in the head
  // of a loop.
  function isTarget(tokens, index) {
    if (index >= tokens.length) return false;
    const { text } = tokens[index];
    let parent = tokens[index].open >= 0 ? tokens[index].open : tokens[index].parent;
    if (text === "of" || text === "in") return parent > 0 && isMark(tokens, parent, "(") && tokens[parent - 1].text === "for";
    if (text !== "," && text !== "]" && text !== "}") return false;
    for (; parent >= 0 && !isMark(tokens, parent, "("); parent = tokens[parent].parent) if (isMark(tokens, tokens[parent].close + 1, "=")) return true;
    return false;
  }

  // The member that a write failed on. The engine puts the error at the dot or the bracket of the member, at the operator
  // of an update, or at the last property or call of the value that is assigned. The name is the key when the message has it.
  function writtenMember(tokens, at, name) {
    const fits = (member) => member !== undefined && (name === undefined || member.key === undefined || keyText(member.key.value) === name);
    const accessed = isMark(tokens, at, ".") ? at + 2 : isMark(tokens, at, "[") ? tokens[at].close + 1 : -1;
    let member;
    if (accessed >= 0) {
      member = memberBefore(tokens, accessed);
      if (!isAssignment(tokens, accessed) && !isTarget(tokens, accessed)) member = undefined;
    } else if (isAssignment(tokens, at)) {
      member = memberBefore(tokens, at);
      if (member === undefined && isUpdate(tokens, at)) {
        let end = after(tokens, at + 1);
        while (isMark(tokens, end, ".") || isMark(tokens, end, "[")) end = isMark(tokens, end, ".") ? end + 2 : after(tokens, end);
        member = memberBefore(tokens, end);
      }
    }
    if (fits(member)) return member;
    for (let index = (at < tokens.length ? at : tokens.length) - 1; index >= 0; index--) {
      const token = tokens[index];
      if (token.open >= 0) {
        index = token.open;
        continue;
      }
      if (isMark(tokens, index, ";") || isMark(tokens, index, "=>") || (isMark(tokens, index, "{") && !startsLiteral(tokens, index))) return undefined;
      if (token.kind === NAME && matches(DECLARES, token.text) && isOperatorWord(tokens, index)) return undefined;
      if (!isAssignment(tokens, index)) continue;
      if (index > 0 && tokens[index - 1].kind === NAME && tokens[index - 1].text === name && !isMark(tokens, index - 2, ".")) return undefined;
      member = memberBefore(tokens, index);
      if (fits(member)) return member;
    }
    return undefined;
  }

  // The member of an assignment that failed without its name in the message of the engine.
  function failedWrite(error) {
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    return at === undefined ? undefined : writtenMember(program().tokens, at, undefined);
  }

  // The value that the member is of, with the word V8 has for its type.
  function holderText(tokens, member) {
    const holder = valueOf(tokens, member.from, member.to);
    const text = holder === undefined ? undefined : plainText(holder.value);
    return text === undefined ? undefined : typeof holder.value + " '" + text + "'";
  }

  // The engine has the same message for an assignment to a constant and for a write to a property that is read-only.
  const GLOBAL_CONSTANT = /^(?:undefined|NaN|Infinity)$/;
  function readOnlyWording(error, name) {
    const call = builtInCall(error);
    if (call !== undefined && call.method === "assign") {
      const target = argumentOf(call, 0);
      const text = target === undefined || isKey(target.value) ? undefined : plainText(target.value);
      return text === undefined ? undefined : "Cannot assign to read only property '" + name + "' of object '" + text + "'";
    }
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    if (at === undefined) return undefined;
    const { tokens } = program();
    const isName = (index) => index >= 0 && index < tokens.length && tokens[index].kind === NAME && tokens[index].text === name && !isMark(tokens, index - 1, ".");
    const named = isName(at) || (isAssignment(tokens, at) && isName(at - 1)) || (isUpdate(tokens, at) && isName(at + 1) && !isMark(tokens, at + 2, "."));
    if (named) return matches(GLOBAL_CONSTANT, name) ? "Cannot assign to read only property '" + name + "' of object '#<Object>'" : "Assignment to constant variable.";
    const member = writtenMember(tokens, at, name);
    if (member !== undefined) {
      const holder = holderText(tokens, member);
      return holder === undefined ? undefined : "Cannot assign to read only property '" + name + "' of " + holder;
    }
    for (let index = 0; index < tokens.length; index++) if (isName(index) && isDeclared(tokens, index)) return "Assignment to constant variable.";
    return undefined;
  }

  // A private field that an object does not have is read or written, and Node says which. The engine puts the error at the
  // dot before the name. A compound assignment and an increment read first.
  function privateWording(error, message) {
    const name = slice(message, PRIVATE_HEAD.length, message.length - PRIVATE_TAIL.length);
    const { tokens } = program();
    const at = memberWritten(tokens, thrownAt(error), name);
    if (at === undefined || !(isMark(tokens, at, ".") || isMark(tokens, at, "?.")) || tokens[at + 1].text !== name) return undefined;
    return isMark(tokens, at + 2, "=") ? "Cannot write private member " + name + " to an object whose class did not declare it" : "Cannot read private member " + name + " from an object whose class did not declare it";
  }

  // The dot of `.name =` earlier in the statement, for a write the engine puts where its value ends rather than at the dot:
  // the write is the last thing the statement does, and what follows the name is a value it has to work out first. The
  // place itself otherwise, which is where a read is, and a write whose value is a constant.
  function memberWritten(tokens, at, name) {
    if (at === undefined || ((isMark(tokens, at, ".") || isMark(tokens, at, "?.")) && tokens[at + 1] !== undefined && tokens[at + 1].text === name)) return at;
    for (let index = at; index > 0; index--) {
      if (isMark(tokens, index, ";") || isMark(tokens, index, "{") || isMark(tokens, index, "}")) break;
      if (isMark(tokens, index, "=") && tokens[index - 1] !== undefined && tokens[index - 1].text === name) return index - 2;
    }

    return at;
  }

  // A delete of a property that cannot be deleted, in strict code: Node names the key and the object. The engine puts the
  // error at the dot or the bracket of the property.
  function deleteWording(error) {
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    const { tokens } = program();
    if (at === undefined || !(isMark(tokens, at, ".") || isMark(tokens, at, "["))) return undefined;
    const member = memberBefore(tokens, isMark(tokens, at, ".") ? at + 2 : tokens[at].close + 1);
    const holder = member === undefined || member.key === undefined ? undefined : valueOf(tokens, member.from, member.to);
    const text = holder === undefined ? undefined : plainText(holder.value);
    return text === undefined ? undefined : "Cannot delete property '" + keyText(member.key.value) + "' of " + text;
  }

  // The object that has the getter, which can be a class further up than the one of the value, as V8 writes it.
  function getterHolder(value, key) {
    if (isKey(value)) return undefined;
    let holder = value;
    while (holder !== null && !host.isProxy(holder) && host.descriptor(holder, key) === undefined) holder = host.prototypeOf(holder);
    if (holder === null || host.isProxy(holder)) return undefined;
    const own = host.descriptor(holder, "constructor");
    if (own === undefined || typeof own.value !== "function") return plainText(holder);
    const name = host.descriptor(own.value, "name");
    return name === undefined || typeof name.value !== "string" || name.value === "" ? undefined : "#<" + name.value + ">";
  }

  // A write to a property that has only a getter, in strict code: Node names the property and the object.
  function getterOnlyWording(error) {
    const member = failedWrite(error);
    const { tokens } = program();
    const box = member === undefined || member.key === undefined ? undefined : valueOf(tokens, member.from, member.to);
    const text = box === undefined ? undefined : getterHolder(box.value, member.key.value);
    return text === undefined ? undefined : "Cannot set property " + keyText(member.key.value) + " of " + text + " which has only a getter";
  }

  // The name a "'name' is read-only" message gives, or undefined for any other message.
  function readOnlyName(message) {
    if (message[0] !== "'" || slice(message, message.length - READ_ONLY.length) !== READ_ONLY) return undefined;
    return slice(message, 1, message.length - READ_ONLY.length);
  }

  // Node names a number literal by its value: 1.50 is 1.5, 1e3 is 1000, 0x10 is 16, and -0 is 0.
  function numberName(text) {
    const negative = slice(text, 0, 1) === "-";
    const digits = negative ? slice(text, 1) : text;
    const chars = characters(digits);
    let plain = "";
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] !== "_") plain += chars[i];
    }
    const value = +plain;
    return String(negative ? -value : value);
  }

  // The box of what a built-in was called on. A method that is called by its bare name is called on nothing.
  function receiverOf(call) {
    const { tokens, at, parts, through } = call;
    if (through !== undefined) return parts.length === 0 ? { value: undefined } : valueOf(tokens, parts[0].from, parts[0].to);
    const member = memberBefore(tokens, at);
    if (member !== undefined) return valueOf(tokens, member.from, member.to);
    return at > 0 && tokens[at - 1].kind === NAME && !isMark(tokens, at - 2, ".") && !isMark(tokens, at - 2, "?.") ? { value: undefined } : undefined;
  }

  // A method of a class of the engine that was called on something else, as one taken out of its object is.
  const RECEIVER_EXPECTED = " object expected";
  const HAS_RECEIVERS = /^(?:Map|Set|WeakMap|WeakSet|Promise|Array Iterator|RegExp)$/;
  function receiverWording(error, message) {
    const owner = slice(message, 0, message.length - RECEIVER_EXPECTED.length);
    const call = matches(HAS_RECEIVERS, owner) ? builtInCall(error) : undefined;
    if (call === undefined || indexOf(call.method, " ") !== -1 || (owner === "RegExp" && call.method !== "exec")) return undefined;
    const receiver = receiverOf(call);
    const text = receiver === undefined ? undefined : plainText(receiver.value);
    return text === undefined ? undefined : "Method " + owner + ".prototype." + call.method + " called on incompatible receiver " + text;
  }

  // A built-in that was given null or undefined where it wants an object: V8 names some of the methods that were called on
  // one. The strings have a message of their own in the engine for most of theirs.
  const FORBIDDEN = "null or undefined are forbidden";
  const NAMED_ARRAY_METHODS = /^(?:concat|every|filter|find|findIndex|findLast|findLastIndex|forEach|indexOf|map|reduce|reduceRight|some)$/;
  const NAMED_STRING_METHODS = /^(?:match|matchAll|replace|replaceAll|search|split)$/;
  function nullReceiverWording(error, message) {
    const place = placeOf(error, 0);
    const method = place === undefined ? undefined : place.builtIns[0];
    if (method === undefined) return undefined;
    const tail = " called on null or undefined";
    if (message === FORBIDDEN || matches(NAMED_STRING_METHODS, method)) {
      return "String.prototype." + (method === "trimStart" ? "trimLeft" : method === "trimEnd" ? "trimRight" : method) + tail;
    }
    return matches(NAMED_ARRAY_METHODS, method) ? "Array.prototype." + method + tail : "Cannot convert undefined or null to object";
  }

  // The number that an argument stands for, or undefined when it is not known or takes code of the program to tell.
  function numberOf(box) {
    if (box === undefined || !isKey(box.value) || typeof box.value === "symbol" || typeof box.value === "bigint") return undefined;
    return +box.value;
  }

  // A typed array or a DataView of a length or at an offset that it cannot have.
  const ELEMENT_BYTES = { __proto__: null, Uint8Array: 1, Int8Array: 1, Uint8ClampedArray: 1, Uint16Array: 2, Int16Array: 2, Float16Array: 2, Uint32Array: 4, Int32Array: 4, Float32Array: 4, Float64Array: 8, BigInt64Array: 8, BigUint64Array: 8 };
  function viewWording(error, message) {
    const call = builtInCall(error);
    if (call === undefined) return undefined;
    const size = ELEMENT_BYTES[call.method];
    if (size === undefined && call.method !== "DataView") return undefined;
    if (message === "invalid array index" || (message === "invalid length" && call.parts.length > 2)) {
      const length = numberOf(argumentOf(call, message === "invalid length" ? 2 : 0));
      return length === undefined || size === undefined ? undefined : "Invalid typed array length: " + length;
    }
    if (message === "invalid length") return "byte length of " + call.method + " should be a multiple of " + size;
    const offset = numberOf(argumentOf(call, 1));
    if (offset === undefined) return undefined;
    if (size !== undefined && offset % size !== 0) return "start offset of " + call.method + " should be a multiple of " + size;
    return "Start offset " + offset + " is outside the bounds of the buffer";
  }

  // The argument of String.fromCodePoint that is no code point.
  function codePointWording(error) {
    const call = builtInCall(error);
    for (let i = 0; call !== undefined && i < call.parts.length; i++) {
      const point = numberOf(argumentOf(call, i));
      if (point === undefined) return undefined;
      if (!(point >= 0 && point <= 0x10ffff && point % 1 === 0)) return "Invalid code point " + point;
    }
    return undefined;
  }

  // The number of elements that take and drop of an iterator were given.
  function limitWording(error) {
    const call = builtInCall(error);
    const limit = call === undefined || (call.method !== "take" && call.method !== "drop") ? undefined : argumentOf(call, 0);
    const text = limit === undefined ? undefined : plainText(limit.value);
    return text === undefined ? undefined : text + " must be positive";
  }

  // What V8 says is wrong with a regular expression, by what the engine says. It has fewer words for it, so the ones that
  // take more than one of V8's are looked at below.
  const PATTERN_FAULTS = {
    __proto__: null,
    "expecting ')'": "Unterminated group",
    "extraneous characters at the end": "Unmatched ')'",
    "invalid group": "Invalid group",
    "invalid group name": "Invalid capture group name",
    "duplicate group name": "Duplicate capture group name",
    "nothing to repeat": "Nothing to repeat",
    "invalid repetition count": "numbers out of order in {} quantifier",
    "invalid class range": "Range out of order in character class",
    "unexpected end": "Unterminated character class",
  };
  const ENDS_IN_ESCAPE = /(?:^|[^\\])(?:\\\\)*\\$/;
  const TAKES_PATTERN = /^(?:RegExp|match|matchAll|search)$/;

  // A pattern that a program gave to RegExp or to a method of a string, and that is not one.
  function patternFault(error, message) {
    const place = placeOf(error, 0);
    const { length } = place === undefined ? "" : place.builtIns;
    const method = length === 0 ? "" : place.builtIns[length - 1];
    const call = matches(TAKES_PATTERN, method) ? callAt(place, method, undefined, 2) : undefined;
    if (call === undefined) return undefined;
    const given = method === "RegExp" ? argumentOf(call, 1) : { value: method === "matchAll" ? "g" : "" };
    if (given === undefined || !isKey(given.value) || typeof given.value === "symbol") return undefined;
    const flags = given.value === undefined ? "" : String(given.value);
    if (message === "invalid regular expression flags") return "Invalid flags supplied to RegExp constructor '" + flags + "'";
    const pattern = argumentOf(call, 0);
    if (pattern === undefined || typeof pattern.value !== "string") return undefined;
    let fault = PATTERN_FAULTS[message];
    if (message === "unexpected end") {
      if (matches(ENDS_IN_ESCAPE, pattern.value)) fault = "\\ at end of pattern";
      else if (indexOf(pattern.value, "[") === -1) return undefined;
    }
    // V8 has other words for a repeated lookaround, and more of them for a pattern in Unicode mode.
    if (message === "nothing to repeat" && matches(/\(\?<?[=!]/, pattern.value)) return undefined;
    if ((message === "nothing to repeat" || message === "invalid repetition count" || message === "invalid class range") && matches(/[uv]/, flags)) return undefined;
    let sorted = "";
    for (let i = 0; i < 8; i++) if (indexOf(flags, "dgimsuvy"[i]) !== -1) sorted += "dgimsuvy"[i];
    return "Invalid regular expression: /" + pattern.value + "/" + sorted + ": " + fault;
  }

  // A method of an array that is frozen or takes no more elements: Node names the index the method stopped at.
  function frozenArrayWording(error, message) {
    const call = builtInCall(error);
    const box = call === undefined ? undefined : receiverOf(call);
    if (box === undefined || isKey(box.value) || host.isProxy(box.value) || !host.isArray(box.value) || host.isExtensible(box.value)) return undefined;
    const { length } = box.value;
    const count = call.parts.length - (call.through === undefined ? 0 : 1);
    const { method } = call;
    if (message === NOT_EXTENSIBLE) {
      if (count < 1 || call.through === "apply" || (method !== "push" && method !== "unshift")) return undefined;
      return "Cannot add property " + (method === "push" || length === 0 ? length : length + count - 1) + ", object is not extensible";
    }
    if (message === "could not delete property") return method === "pop" && length > 0 ? "Cannot delete property '" + (length - 1) + "' of [object Array]" : undefined;
    const name = readOnlyName(message);
    return name === undefined ? undefined : "Cannot assign to read only property '" + name + "' of object '[object Array]'";
  }

  // The key that Object.defineProperty was given, as text, or undefined when it is not known.
  function definedKey(error) {
    const call = builtInCall(error);
    const key = call === undefined || call.method !== "defineProperty" ? undefined : argumentOf(call, 1);
    return key === undefined || !isKey(key.value) ? undefined : keyText(key.value);
  }

  // A defineProperty that changes what cannot be changed: Node names the key.
  function redefineWording(error) {
    const key = definedKey(error);
    return key === undefined ? undefined : "Cannot redefine property: " + key;
  }

  // The name of a property that an object does not take, written as Node words it. The engine says only that the object is
  // not extensible: Node names the key, from the defineProperty call or the assignment.
  function extensionWording(error) {
    if (nativeMethod(error) !== undefined) {
      const call = builtInCall(error);
      if (call !== undefined && call.method === "setPrototypeOf") {
        const target = argumentOf(call, 0);
        const text = target === undefined ? undefined : plainText(target.value);
        return text === undefined ? undefined : text + " is not extensible";
      }
      const key = definedKey(error);
      return key === undefined ? undefined : "Cannot define property " + key + ", object is not extensible";
    }
    const member = failedWrite(error);
    return member === undefined || member.key === undefined ? undefined : "Cannot add property " + keyText(member.key.value) + ", object is not extensible";
  }

  // The word class of the class whose body the brace at index opens, or -1 when it opens something else.
  function classOf(tokens, index) {
    for (let at = index - 1; at >= 0; at = tokens[at].open >= 0 ? tokens[at].open - 1 : at - 1) {
      if (tokens[at].kind === NAME && tokens[at].text === "class" && !isMark(tokens, at - 1, ".")) return at;
      if (isMark(tokens, at, ";") || isMark(tokens, at, "{") || isMark(tokens, at, "=>") || isMark(tokens, at, "=")) return -1;
    }
    return -1;
  }

  // A private method or accessor used on an object of another class: Node names the class that declares it, which is the
  // innermost one around the use with that name in its body, and says whether it is static.
  function brandWording(error) {
    const at = thrownAt(error);
    const { tokens } = program();
    if (at === undefined || !(isMark(tokens, at, ".") || isMark(tokens, at, "?."))) return undefined;
    const name = tokens[at + 1].text;
    for (let body = tokens[at].parent; body >= 0; body = tokens[body].parent) {
      const word = isMark(tokens, body, "{") ? classOf(tokens, body) : -1;
      if (word < 0) continue;
      for (let index = body + 1; index < tokens[body].close; index = after(tokens, index)) {
        if (tokens[index].text !== name || !isMark(tokens, index + 1, "(")) continue;
        let first = index;
        while (isMark(tokens, first - 1, "*") || matches(/^(?:get|set|async)$/, tokens[first - 1].text)) first--;
        const named = tokens[word + 1].kind === NAME && tokens[word + 1].text !== "extends" ? tokens[word + 1].text : "anonymous";
        return (tokens[first - 1].text === "static" ? "Receiver must be class " : "Receiver must be an instance of class ") + named;
      }
    }
    return undefined;
  }

  // The object that a call names its method on, as Object in Object.create(1), or undefined.
  function ownerOf(call) {
    const { tokens, at } = call;
    return at > 2 && tokens[at - 1].text === call.method && isMark(tokens, at - 2, ".") && tokens[at - 3].kind === NAME ? tokens[at - 3].text : undefined;
  }

  function isObject(value) {
    return !isKey(value);
  }

  // Whether the token starts a function, which is where the engine puts what fails in its parameters.
  function startsFunction(tokens, index) {
    const token = tokens[index];
    if (token === undefined || token.kind === NUMBER || token.kind === STRING) return false;
    if (token.kind === MARK) return token.text === "(" && holdsParameters(tokens, index);
    if (token.text === "async" && startsFunction(tokens, index + 1)) return true;
    return token.text === "function" || isMark(tokens, index + 1, "=>") || (isMark(tokens, index + 1, "(") && holdsParameters(tokens, index + 1));
  }

  // Whether what failed at a place is in the function that starts there. A program that starts with a function has the
  // same place for what fails outside it before any call.
  function failsInFunction(tokens, at) {
    const place = startsFunction(tokens, at) ? placeOf(thrown, 0) : undefined;
    return place !== undefined && !place.top;
  }

  // The parameters and the body of the function that starts at index: the bracket of the parameters, or -1 for a single one
  // without parentheses, where the body starts, and the index after it.
  function functionAt(tokens, index) {
    let at = tokens[index].text === "async" && startsFunction(tokens, index + 1) ? index + 1 : index;
    let params = -1;
    if (!isMark(tokens, at + 1, "=>")) {
      while (at < tokens.length && !isMark(tokens, at, "(")) at++;
      params = at;
      at = tokens[at].close;
    }
    const body = isMark(tokens, at + 1, "=>") ? at + 2 : at + 1;
    return { params, body, end: isMark(tokens, body, "{") ? after(tokens, body) : expressionEnd(tokens, body) };
  }

  // Whether an expression has a call or a property in it, which the engine gives a place of its own.
  function hasPlace(tokens, from, to) {
    for (let at = from; at < to; at++) {
      if (startsFunction(tokens, at)) return false;
      if (isMark(tokens, at, ".") || (isMark(tokens, at, "(") && endsOperand(tokens, at - 1))) return true;
    }
    return false;
  }

  // The pattern in the given bracket, [ or {, that takes a value apart at the place an error was thrown from, with where
  // the expression of the value starts and ends, and its box. The engine puts what fails in a declaration at the last call
  // or property before it, or at the start of the function, so the first pattern after that place that cannot take what it
  // is given is the one. Undefined when more than one could be. takes says whether a pattern can take a value, and
  // undefined when that is not known.
  function patternAt(tokens, at, bracket, takes) {
    let index = at;
    const inFunction = failsInFunction(tokens, at);
    if (inFunction) {
      const { params, body } = functionAt(tokens, at);
      if (!isMark(tokens, body, "{")) return undefined;
      for (let inside = params; inside >= 0 && inside < tokens[params].close; inside++) if (isMark(tokens, inside, bracket)) return undefined;
      index = body + 1;
    }
    let block = index < tokens.length ? tokens[index].parent : -1;
    while (block >= 0 && tokens[block].text !== "{") block = tokens[block].parent;
    let found;
    while (index < tokens.length && !(block >= 0 && index >= tokens[block].close)) {
      if ((index > at || !inFunction) && startsFunction(tokens, index)) {
        index = functionAt(tokens, index).end;
        continue;
      }
      const declared = index > 0 && tokens[index - 1].kind === NAME && matches(DECLARES, tokens[index - 1].text);
      if (isMark(tokens, index, bracket) && (declared || index === at || index === at + 1) && isMark(tokens, tokens[index].close + 1, "=")) {
        const from = tokens[index].close + 2;
        const to = expressionEnd(tokens, from);
        const given = valueOf(tokens, from, to);
        const taken = given === undefined ? undefined : takes(given, index);
        if (taken !== true) {
          if (found !== undefined) return undefined;
          found = { index, declared, from, to, given };
          // What comes after a call or a property would have failed at that.
          if (taken === false || hasPlace(tokens, from, to)) return found;
        }
      }
      index++;
    }
    return found;
  }

  function countSpreads(tokens, parts) {
    let count = 0;
    for (let i = 0; i < parts.length; i++) if (isMark(tokens, parts[i].from, "...")) count++;
    return count;
  }

  // The part of the program that goes through a value at the place an error was thrown from: a spread in an array or in
  // the arguments of a call, or a for-of loop, with where the expression of the value starts and ends.
  function iterationAt(tokens, at) {
    if (at >= tokens.length) return undefined;
    // The engine puts what fails in the parameters of a function there too, unless a loop goes through the function.
    const isFunction = startsFunction(tokens, at);
    for (let parent = tokens[at].parent; parent >= 0; parent = tokens[parent].parent) {
      const { text, close } = tokens[parent];
      const word = tokens[parent - 1];
      if (text === "(" && word !== undefined && (word.text === "for" || (word.text === "await" && tokens[parent - 2].text === "for"))) {
        let of = parent + 1;
        while (of < close && tokens[of].text !== "of") of = after(tokens, of);
        // for (const of of values): the name of the variable can be the word itself.
        if (of + 1 < close && tokens[of + 1].text === "of") of++;
        if (isFunction && !isMark(tokens, of + 1, "{") && (at !== of + 1 || functionAt(tokens, at).end !== close)) return undefined;
        return of < at ? { kind: "loop", from: of + 1, to: close, pattern: tokens[of - 1].open } : undefined;
      }
      if (isFunction && text !== "{") return undefined;
      const parts = partsOf(tokens, parent);
      for (let i = 0; i < parts.length; i++) {
        const { from, to } = parts[i];
        if (from <= at && at < to && isMark(tokens, from, "...") && text !== "{") return { kind: text === "[" ? "array" : "call", from: from + 1, to, alone: i === parts.length - 1 && countSpreads(tokens, parts) === 1 };
      }
      if (text === "{" && !startsLiteral(tokens, parent)) return undefined;
    }
    return undefined;
  }

  // Whether a value has an iterator, or undefined when the program does not show it.
  function isIterable(box) {
    if (box.value === null || box.value === undefined) return false;
    if (box.made) return isObject(box.value) && host.isArray(box.value) ? true : undefined;
    const iterator = propertyValue(box, host.iterator);
    return iterator === undefined ? undefined : iterator.value !== undefined;
  }

  // Whether an object literal has only properties written as key: value, which V8 names it by.
  function isPlainLiteral(tokens, index) {
    const parts = partsOf(tokens, index);
    for (let i = 0; i < parts.length; i++) if (!isMark(tokens, parts[i].from + 1, ":")) return false;
    return true;
  }

  // Whether the engine makes the value of an expression without a place in the program: a number, null, an object literal.
  function isPlaceless(tokens, from, to) {
    if (to === from + 1) return tokens[from].kind === NUMBER || (tokens[from].kind === NAME && matches(VALUE_WORD, tokens[from].text));
    return isMark(tokens, from, "{") ? after(tokens, from) === to : startsFunction(tokens, from) && functionAt(tokens, from).end === to;
  }

  // The part of the program that goes through a literal, which has no place of its own: the error is at the last place
  // before it. placed is what is at that place, which can be what went well just before. Null when either can have failed.
  function literalIteration(tokens, at, placed) {
    let index = failsInFunction(tokens, at) ? functionAt(tokens, at).body : at;
    let block = index < tokens.length ? tokens[index].parent : -1;
    while (block >= 0 && tokens[block].text !== "{") block = tokens[block].parent;
    let patterns = false;
    for (; index < tokens.length && !(block >= 0 && index >= tokens[block].close); index++) {
      let from = -1;
      if (isMark(tokens, index, "...")) from = index + 1;
      else if (tokens[index].kind === NAME && tokens[index].text === "of" && tokens[index].parent > 0 && isMark(tokens, tokens[index].parent, "(")) from = index + 1;
      else if (isMark(tokens, index, "[") && index > 0 && matches(DECLARES, tokens[index - 1].text)) patterns = true;
      if (from < 0 || from >= tokens.length || !isPlaceless(tokens, from, expressionEnd(tokens, from))) continue;
      const found = iterationAt(tokens, from);
      if (found === undefined || found.from !== from) continue;
      if (placed === undefined) return patterns ? null : found;
      if (placed.from === from) return placed;
      const given = valueOf(tokens, placed.from, placed.to);
      return given !== undefined && isIterable(given) === true && !patterns ? found : null;
    }
    return placed;
  }

  // What the one array pattern in the parameters of a function was given that is not iterable.
  function parameterWording(error, tokens, at) {
    const { params } = functionAt(tokens, at);
    const parts = params < 0 ? [] : partsOf(tokens, params);
    let found = -1;
    for (let i = 0; i < parts.length; i++) {
      if (isMark(tokens, parts[i].from, "{") || (found >= 0 && isMark(tokens, parts[i].from, "["))) return undefined;
      if (isMark(tokens, parts[i].from, "[")) found = i;
    }
    const given = found < 0 ? undefined : parameterOf(error, found, (element) => isIterable(element) === false);
    return given === undefined || isIterable(given) !== false ? undefined : typedText(given.value) + NO_ITERATOR;
  }

  // What a loop, a spread or an array pattern of the program could not go through. The value is given only for null and
  // undefined, by the message of the engine.
  function iterationWording(error, nothing) {
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    if (at === undefined) return undefined;
    const { tokens } = program();
    const parameter = failsInFunction(tokens, at) ? parameterWording(error, tokens, at) : undefined;
    if (parameter !== undefined) return parameter;
    const iteration = literalIteration(tokens, at, iterationAt(tokens, at));
    if (iteration === null) return undefined;
    if (iteration === undefined) {
      const pattern = patternAt(tokens, at, "[", isIterable);
      if (pattern === undefined) return undefined;
      const { from, to, given } = pattern;
      // V8 names a name and a literal that a declaration takes apart, and says the value of anything else.
      const literal = isMark(tokens, from, "{") ? isPlainLiteral(tokens, from) : to === from + 1 || isMark(tokens, from, "-");
      if (pattern.declared && literal) return written(tokens, from, to) + " is not iterable";
      if (pattern.declared && tokens[from].text === "await" && isOperatorWord(tokens, from) && written(tokens, from, to) === INTERMEDIATE) return INTERMEDIATE + " is not iterable";
      if (pattern.declared && tokens[from].kind === NAME && isMark(tokens, from + 1, "(") && tokens[from + 1].close === to - 1) return tokens[from].text + " is not a function or its return value is not iterable";
      return nothing !== undefined || given === undefined ? undefined : typedText(given.value) + NO_ITERATOR;
    }
    const { from, to } = iteration;
    if (iteration.kind === "call" && !iteration.alone) {
      // V8 puts the arguments in an array first when a spread is not the last one.
      const given = valueOf(tokens, from, to);
      return given === undefined ? undefined : typedText(given.value) + NO_ITERATOR;
    }
    if (iteration.kind === "call" && nothing === undefined) return SPREAD_NEEDS_ITERATOR;
    if (iteration.pattern >= 0) {
      // What a loop takes apart is each value, and V8 has no name for it.
      const given = valueOf(tokens, from, to);
      if (given === undefined || given.made) return undefined;
      if (isIterable(given) === true) return ".for is not iterable";
    }
    if (tokens[from].text === "{" && !isPlainLiteral(tokens, from)) return "object" + NO_ITERATOR;
    const last = tokens[to - 1];
    const called = last.kind === MARK && last.text === ")" && last.open > from && endsOperand(tokens, last.open - 1);
    const text = written(tokens, from, called && iteration.kind !== "call" ? last.open : to);
    if (text === undefined) return undefined;
    if (iteration.kind === "call") return text + " is not iterable (cannot read property " + nothing + ")";
    return text + (called ? " is not a function or its return value is not iterable" : " is not iterable");
  }

  // What a class extends that is no constructor. The engine puts the error at the last call or property of it, and for a
  // literal anywhere before it, where the one extends of the program is taken.
  function heritageWording(error) {
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    if (at === undefined) return undefined;
    const { tokens } = program();
    const heritage = (index) => {
      let end = after(tokens, index + 1);
      while (isMark(tokens, end, ".") || isMark(tokens, end, "[") || isMark(tokens, end, "(")) end = isMark(tokens, end, ".") ? end + 2 : after(tokens, end);
      return { from: index + 1, to: end };
    };
    let found;
    let count = 0;
    for (let index = 0; index < tokens.length; index++) {
      if (tokens[index].text !== "extends" || !isOperatorWord(tokens, index)) continue;
      count++;
      const part = heritage(index);
      if (count === 1 || (part.from <= at && at < part.to)) found = part;
    }
    if (found === undefined || (count > 1 && !(found.from <= at && at < found.to))) return undefined;
    const parent = valueOf(tokens, found.from, found.to);
    if (parent !== undefined && typeof parent.value === "function") {
      const prototype = propertyValue(parent, "prototype");
      if (prototype === undefined) return undefined;
      // An arrow function has no prototype, and is no constructor either.
      if (host.descriptor(parent.value, "prototype") !== undefined) return isKey(prototype.value) ? "Class extends value does not have valid prototype property " + keyText(prototype.value) : undefined;
    }
    const text = parent === undefined || parent.value === null ? undefined : plainText(parent.value);
    return text === undefined ? undefined : "Class extends value " + text + " is not a constructor or null";
  }

  // What the object pattern at index reads first of a value, which is where null and undefined fail: a key, or nothing for
  // a pattern without one. The key is plain when all that is done with it is to give it a name.
  function firstRead(tokens, index) {
    const part = partsOf(tokens, index)[0];
    if (part === undefined || isMark(tokens, part.from, "...") || isMark(tokens, part.from, "[")) return { key: undefined, plain: true };
    const token = tokens[part.from];
    const key = token.kind === STRING ? stringValue(token) : token.text;
    const inner = part.from + 2;
    const isPattern = isMark(tokens, part.from + 1, ":") && (isMark(tokens, inner, "{") || isMark(tokens, inner, "["));
    const named = part.to === part.from + 1 || (isMark(tokens, part.from + 1, ":") && after(tokens, inner) === part.to);
    return { key, plain: named, unlike: isPattern && !named };
  }

  // Where null or undefined is in what an object pattern takes apart: the value and the pattern that got it. Null when
  // it is nowhere, and undefined when that is not known.
  function nothingIn(tokens, index, box) {
    if (box === undefined) return undefined;
    if (box.value === null || box.value === undefined) return { index, value: box.value };
    const parts = partsOf(tokens, index);
    for (let i = 0; i < parts.length; i++) {
      const { from, to } = parts[i];
      const inner = from + 2;
      if (!isMark(tokens, from + 1, ":") || !(isMark(tokens, inner, "{") || isMark(tokens, inner, "["))) continue;
      if (isMark(tokens, inner, "[") || after(tokens, inner) !== to) return undefined;
      const found = nothingIn(tokens, inner, propertyValue(box, tokens[from].kind === STRING ? stringValue(tokens[from]) : tokens[from].text));
      if (found !== null) return found;
    }
    return null;
  }

  // Whether the object pattern at index has a pattern in it, which can be what got null or undefined.
  function hasPatterns(tokens, index) {
    for (let at = index + 1; at < tokens[index].close; at++) if (isMark(tokens, at, "{") || isMark(tokens, at, "[")) return true;
    return false;
  }

  // What Node says of an object pattern that got null or undefined, with the source it names for it.
  function patternWording(tokens, index, nothing, source) {
    if (nothing === undefined || nothing === null) return undefined;
    const { key, plain, unlike } = firstRead(tokens, nothing.index);
    // V8 names the default of a pattern in the pattern in place of the value.
    if (nothing.index === index && unlike) return undefined;
    if (nothing.index !== index || !plain) return key === undefined ? undefined : "Cannot read properties of " + nothing.value + " (reading '" + key + "')";
    if (source === undefined) return undefined;
    return "Cannot destructure " + (key === undefined ? "" : "property '" + key + "' of ") + "'" + source + "' as it is " + nothing.value + ".";
  }

  // The box of the first null or undefined in an array, which is the one that a loop or a callback failed at.
  function nothingElement(box) {
    return firstElement(box, isNothing);
  }

  function isNothing(element) {
    return element.value === null || element.value === undefined;
  }

  // The box of the first element of an array that fails, or undefined when one before it is not known.
  function firstElement(box, fails) {
    if (box === undefined || box.made || !isObject(box.value) || host.isProxy(box.value) || !host.isArray(box.value)) return undefined;
    for (let i = 0; i < box.value.length; i++) {
      const element = propertyValue(box, i);
      if (element === undefined || fails(element)) return element;
    }
    return undefined;
  }

  // The box of what a function that threw an error in its parameters was given at a position: an argument of the call in
  // the program, or the first element that fails of the array that a built-in went through.
  function parameterOf(error, position, fails) {
    return parameterGiven(placeOf(error, 1), 1, position, fails);
  }

  // Whether the built-ins between two places of the program are one that calls a function with each element of an array.
  function goesThrough(builtIns) {
    return builtIns.length === 1 && CALLBACK[builtIns[0]] === 0 && builtIns[0] !== "reduce" && builtIns[0] !== "reduceRight";
  }

  // The box of the array that such a built-in was called on.
  function listAt(tokens, caller, callerLevel) {
    const at = tokenAt(caller.where);
    if (at === undefined || !isMark(tokens, at, "(") || !isMark(tokens, at - 2, ".")) return undefined;
    const chain = chainBefore(tokens, at - 2);
    return chain === undefined || chain.news > 0 ? undefined : atLevel(callerLevel, () => valueOf(tokens, chain.start, at - 2));
  }

  function parameterGiven(caller, callerLevel, position, fails) {
    if (caller === undefined) return undefined;
    const { tokens } = program();
    const { builtIns } = caller;
    if (goesThrough(builtIns)) return position === 0 ? firstElement(listAt(tokens, caller, callerLevel), fails) : undefined;
    const call = callAt(caller, "", builtIns[0], 1);
    return call === undefined ? undefined : atLevel(callerLevel, () => argumentOf(call, position));
  }

  // Whether a method of this name can only be the one that the engine has: the program declares none and assigns to none.
  function isOnlyCalled(tokens, name) {
    for (let at = 0; at < tokens.length; at++) {
      const { kind, text } = tokens[at];
      if ((kind === STRING && stringValue(tokens[at]) === name) || (kind === NAME && text === name && (!(isMark(tokens, at - 1, ".") || isMark(tokens, at - 1, "?.")) || isAssigned(tokens, at)))) return false;
    }
    return true;
  }

  // Whether the function that starts at index gives undefined whenever it gives null or undefined: every return in it has
  // nothing after it, or an object that is written out. With always, no return has anything after it.
  function returnsNothing(tokens, index, always) {
    const { body, end } = functionAt(tokens, index);
    if (!isMark(tokens, body, "{")) return false;
    for (let at = body + 1; at < end; at++) {
      if (startsFunction(tokens, at) && tokens[at].text !== "catch") {
        at = functionAt(tokens, at).end - 1;
        continue;
      }
      if (tokens[at].text !== "return" || !isOperatorWord(tokens, at)) continue;
      const next = at + 1;
      if (isMark(tokens, next, ";") || isMark(tokens, next, "}")) continue;
      if (always || (!isMark(tokens, next, "{") && !isMark(tokens, next, "["))) return false;
      if (after(tokens, next) !== expressionEnd(tokens, next)) return false;
    }
    return true;
  }

  // Whether the function whose value or name starts at index is async.
  function isAsync(tokens, index) {
    return tokens[index].text === "async" || (index > 1 && tokens[index - 1].text === "function" && tokens[index - 2].text === "async");
  }

  // What an object or a list has under a key that is not known, when that is known to be null or undefined: undefined, unless
  // it has null somewhere.
  function missingIn(tokens, member, start) {
    const box = member === undefined || member.from !== start ? undefined : valueOf(tokens, member.from, member.to);
    if (box === undefined || box.made || !isObject(box.value) || host.isProxy(box.value)) return undefined;
    const keys = host.keys(box.value);
    for (let i = 0; i < keys.length; i++) {
      const property = propertyValue(box, keys[i]);
      if (property === undefined || property.value === null) return undefined;
    }
    return { value: undefined };
  }

  // What a property of the elements of a list is that is known to be null or undefined for one of them, from the name that
  // a loop or a callback gives each element. Not known when it is null for one and undefined for another.
  function nothingInElements(tokens, from, to) {
    const { text } = tokens[from];
    const parameter = parameterAt(tokens, text, from);
    let list;
    if (parameter !== undefined) {
      const { caller, callerLevel } = parameter.running;
      if (parameter.position === 0 && goesThrough(caller.builtIns)) list = listAt(tokens, caller, callerLevel);
    } else {
      const at = declarationOf(tokens, text);
      if (at > 2 && tokens[at + 1].text === "of" && isMark(tokens, at - 2, "(") && tokens[at - 3].text === "for") list = valueOf(tokens, at + 2, tokens[at - 2].close);
    }
    if (list === undefined || list.made || !isObject(list.value) || host.isProxy(list.value) || !host.isArray(list.value)) return undefined;
    let found;
    for (let i = 0; i < list.value.length; i++) {
      let element = propertyValue(list, i);
      for (let at = from + 1; element !== undefined && !isNothing(element) && at < to; at += 2) {
        if (!isMark(tokens, at, ".") || tokens[at + 1].kind !== NAME) return undefined;
        element = propertyValue(element, tokens[at + 1].text);
      }
      if (element === undefined || (found !== undefined && isNothing(element) && element.value !== found.value)) return undefined;
      if (isNothing(element)) found = element;
    }
    return found;
  }

  // What a call gave that is known to have given null or undefined: a search that found nothing, a list or a Map that had
  // nothing there, or a function of the program that returns nothing.
  const GIVES_UNDEFINED = /^(?:find|findLast|pop|shift|at|get)$/;
  const GIVES_NULL = /^(?:match|exec)$/;
  function nothingGiven(tokens, from, to) {
    const awaits = tokens[from].text === "await" && isOperatorWord(tokens, from);
    const start = awaits ? from + 1 : from;
    if (to === start + 1 && !awaits && tokens[start].kind === NAME) {
      const { text } = tokens[start];
      const element = nothingInElements(tokens, start, to);
      if (element !== undefined) return element;
      const parameter = parameterAt(tokens, text, start);
      if (parameter !== undefined) return nothingParameter(parameter.running.caller, parameter.running.callerLevel, parameter.position);
      const given = declaredOnce(tokens, text);
      return given < 0 || startsFunction(tokens, given) ? undefined : nothingGiven(tokens, given, expressionEnd(tokens, given));
    }
    const bracket = tokens[to - 1].open;
    if (!awaits && isMark(tokens, to - 1, "]")) return missingIn(tokens, memberBefore(tokens, to), start);
    if (!awaits && tokens[start].kind === NAME && isMark(tokens, start + 1, ".") && tokens[to - 1].kind === NAME) return nothingInElements(tokens, start, to);
    if (!isMark(tokens, to - 1, ")") || bracket <= start) return undefined;
    const chain = chainBefore(tokens, bracket);
    if (chain === undefined || chain.start - chain.news !== start || chain.news > chain.calls) return undefined;
    const { text } = tokens[bracket - 1];
    if (bracket === start + 1 && tokens[start].kind === NAME) {
      const given = declaredOnce(tokens, text);
      if (given < 0 || !startsFunction(tokens, given) || !returnsNothing(tokens, given)) return undefined;
      return isAsync(tokens, given) === awaits ? { value: undefined } : undefined;
    }
    if (awaits || !isMark(tokens, bracket - 2, ".") || !isOnlyCalled(tokens, text)) return undefined;
    if (matches(GIVES_NULL, text)) return { value: null };
    // A list can hold null as well, and the web classes with a get give it.
    return matches(GIVES_UNDEFINED, text) && !matches(/\bnull\b|\.(?:exec|match|getPrototypeOf)\b|earchParams\b|\bHeaders\b/, host.source()) ? { value: undefined } : undefined;
  }

  // What a parameter was given that is known to be null or undefined.
  function nothingParameter(caller, callerLevel, position) {
    const given = parameterGiven(caller, callerLevel, position, isNothing);
    if (given !== undefined || caller === undefined) return given;
    const call = callAt(caller, "", caller.builtIns[0], 1);
    if (call === undefined || call.through !== undefined) return undefined;
    const { from, to } = call.parts[position];
    return atLevel(callerLevel, () => nothingGiven(call.tokens, from, to));
  }

  // Where a name is declared, when that is once in the program and it is given nothing else, or -1.
  function declarationOf(tokens, name) {
    let found = -1;
    for (let at = 0; at < tokens.length; at++) {
      if (tokens[at].kind !== NAME || tokens[at].text !== name || isMark(tokens, at - 1, ".") || isMark(tokens, at - 1, "?.")) continue;
      if (isDeclared(tokens, at)) {
        if (found >= 0) return -1;
        found = at;
      } else if (isAssigned(tokens, at)) return -1;
    }
    return found;
  }

  // Where the value of such a constant or the name of such a function starts, or -1.
  function declaredOnce(tokens, name) {
    const at = declarationOf(tokens, name);
    if (at < 1) return -1;
    const before = tokens[at - 1].text;
    if (before === "function") return at;
    return (before === "const" || before === "let") && isMark(tokens, at + 1, "=") ? at + 2 : -1;
  }

  // A destructuring of null or undefined, which Node says the first property and the value of.
  function destructureWording(error) {
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    if (at === undefined) return undefined;
    const { tokens } = program();
    if (failsInFunction(tokens, at)) {
      const { params } = functionAt(tokens, at);
      const parts = params < 0 ? [] : partsOf(tokens, params);
      let patterns = 0;
      for (let i = 0; i < parts.length; i++) if (isMark(tokens, parts[i].from, "{") || isMark(tokens, parts[i].from, "[")) patterns++;
      for (let i = 0; i < parts.length; i++) {
        const { from, to } = parts[i];
        if (isMark(tokens, from, "[")) return undefined;
        if (!isMark(tokens, from, "{")) continue;
        const only = patterns === 1 && !hasPatterns(tokens, from);
        const given = only ? nothingParameter(placeOf(error, 1), 1, i) : parameterOf(error, i, isNothing);
        if (given === undefined) return undefined;
        // The default takes the place of undefined.
        if (given.value === undefined && after(tokens, from) !== to) return undefined;
        const nothing = nothingIn(tokens, from, given);
        if (nothing === undefined) return undefined;
        if (nothing !== null) return patternWording(tokens, from, nothing, given.value === null ? "object null" : "undefined");
      }
      if (patterns > 0) return undefined;
    }
    // What fails before the first call in the body of a loop is put in its head.
    const iteration = iterationAt(tokens, at);
    if (iteration !== undefined && iteration.pattern >= 0 && isMark(tokens, iteration.pattern, "{")) {
      const { from, to, pattern } = iteration;
      return patternWording(tokens, pattern, nothingIn(tokens, pattern, nothingElement(valueOf(tokens, from, to))), ".for");
    }
    const found = patternAt(tokens, at, "{", (given, index) => {
      const nothing = nothingIn(tokens, index, given);
      return nothing === undefined ? undefined : nothing === null;
    });
    if (found === undefined) return undefined;
    let { given } = found;
    if (given === undefined && !hasPatterns(tokens, found.index)) given = nothingGiven(tokens, found.from, found.to);
    return patternWording(tokens, found.index, nothingIn(tokens, found.index, given), written(tokens, found.from, found.to));
  }

  // The first property of an object that is no object itself, as text, or undefined when there is none or it is not known.
  function wrongProperty(box) {
    if (box === undefined || box.made || !isObject(box.value) || host.isProxy(box.value)) return undefined;
    const keys = host.keys(box.value);
    for (let i = 0; i < keys.length; i++) {
      const property = propertyValue(box, keys[i]);
      if (property === undefined) return undefined;
      if (!isObject(property.value)) return plainText(property.value);
    }
    return undefined;
  }

  // What Object.defineProperty and the like, Object.create and setPrototypeOf were given in place of an object. The first
  // argument is looked at first, so one that is not known leaves the others in doubt.
  function objectArgumentWording(call, message) {
    const owner = ownerOf(call);
    if (owner !== "Object" && owner !== "Reflect") return undefined;
    const target = argumentOf(call, 0);
    if (call.method === "create") {
      if (target === undefined) return undefined;
      if (message === "not a prototype") return prototypeText(target);
      const wrong = wrongProperty(argumentOf(call, 1));
      return wrong === undefined ? undefined : "Property description must be an object: " + wrong;
    }
    if (call.method === "defineProperty" || call.method === "defineProperties") {
      const given = argumentOf(call, call.method === "defineProperty" ? 2 : 1);
      if (message !== "not an object") {
        const accessor = given === undefined ? undefined : propertyValue(given, message === "invalid getter" ? "get" : "set");
        const text = accessor === undefined || typeof accessor.value === "function" ? undefined : plainText(accessor.value);
        return text === undefined ? undefined : (message === "invalid getter" ? "Getter" : "Setter") + " must be a function: " + text;
      }
      if (target === undefined ? call.method === "defineProperty" && given !== undefined && isObject(given.value) : !isObject(target.value)) return owner + "." + call.method + " called on non-object";
      if (target === undefined || given === undefined) return undefined;
      const wrong = call.method === "defineProperties" ? wrongProperty(given) : isObject(given.value) ? undefined : plainText(given.value);
      return wrong === undefined ? undefined : "Property description must be an object: " + wrong;
    }
    if (call.method === "setPrototypeOf") {
      if (target === undefined) return undefined;
      if (owner === "Reflect" && !isObject(target.value)) return "Reflect.setPrototypeOf called on non-object";
      if (target.value === null || target.value === undefined) return "Object.setPrototypeOf called on null or undefined";
      return prototypeText(argumentOf(call, 1));
    }
    return undefined;
  }

  function prototypeText(box) {
    const text = box === undefined || isObject(box.value) ? undefined : plainText(box.value);
    return text === undefined ? undefined : "Object prototype may only be an Object or null: " + text;
  }

  // The first value of an iterable that is no object, where Map and Object.fromEntries want pairs. Arrays and strings are
  // looked through; anything else would run code of its own.
  function entryWording(box) {
    if (box === undefined || box.made) return undefined;
    const isText = typeof box.value === "string";
    if (!isText && !(isObject(box.value) && !host.isProxy(box.value) && host.isArray(box.value))) return undefined;
    for (let i = 0; i < box.value.length; i++) {
      const entry = isText ? { value: host.characters(box.value)[0] } : propertyValue(box, i);
      if (entry === undefined) return undefined;
      if (!isObject(entry.value)) return "Iterator value " + plainText(entry.value) + " is not an entry object";
    }
    return undefined;
  }

  const NO_ITERATOR = " is not iterable (cannot read property Symbol(Symbol.iterator))";
  const TAKES_ITERABLE = " Map Set WeakMap WeakSet from fromEntries all allSettled any race ";

  // What a built-in that goes through its first argument was given.
  function iterableArgument(error) {
    const call = builtInCall(error);
    if (call === undefined || indexOf(TAKES_ITERABLE, " " + call.method + " ", 0) === -1) return undefined;
    const given = argumentOf(call, 0);
    // An object that has an iterator fails for what the iterator is or does.
    if (given === undefined || typeof given.value === "string") return undefined;
    const iterable = isIterable(given);
    return iterable === true || (iterable === undefined && !given.made) ? undefined : typedText(given.value) + NO_ITERATOR;
  }

  // The Reflect methods whose target must be an object. Object.getPrototypeOf gives null and undefined a different message,
  // and takes any other value.
  const REFLECT_TARGETS = " getPrototypeOf has isExtensible ownKeys get set deleteProperty getOwnPropertyDescriptor preventExtensions ";
  // A property set on a value that is no object, in strict code.
  function primitiveTarget(error) {
    const member = failedWrite(error);
    const { tokens } = program();
    const holder = member === undefined || member.key === undefined ? undefined : valueOf(tokens, member.from, member.to);
    if (holder === undefined || isObject(holder.value) || holder.value === null || holder.value === undefined) return undefined;
    const key = keyText(member.key.value);
    // The characters of a string are properties of it that cannot be written.
    if (typeof holder.value === "string" && host.descriptor(host.object(holder.value), member.key.value) !== undefined) {
      return "Cannot assign to read only property '" + key + "' of string '" + holder.value + "'";
    }
    return "Cannot create property '" + key + "' on " + typeof holder.value + " '" + keyText(holder.value) + "'";
  }

  function nonObjectWording(error, message) {
    if (nativeMethod(error) === undefined) return primitiveTarget(error);
    const call = builtInCall(error);
    const takesEntries = call !== undefined && (call.method === "Map" || call.method === "WeakMap" || call.method === "fromEntries");
    if (call !== undefined && call.method === "Proxy") return "Cannot create proxy with a non-object as target or handler";
    const named = call === undefined ? undefined : takesEntries ? entryWording(argumentOf(call, 0)) : objectArgumentWording(call, message);
    if (named !== undefined) return named;
    const method = nativeMethod(error);
    if (method === undefined || indexOf(REFLECT_TARGETS, " " + method + " ", 0) === -1) return undefined;
    const owner = call === undefined ? undefined : ownerOf(call);
    if (owner === "Reflect") return "Reflect." + method + " called on non-object";
    return owner === "Object" && method === "getPrototypeOf" ? "Cannot convert undefined or null to object" : undefined;
  }

  function isErrorClass(box) {
    let holder = box === undefined || typeof box.value !== "function" ? null : box.value;
    while (holder !== null && holder !== host.errorClass) holder = host.isProxy(holder) ? null : host.prototypeOf(holder);
    return holder !== null;
  }

  // Whether the program made the error itself, as in throw new TypeError("not a function"). The engine puts such an error at
  // the call of its class, at the super of a class with a constructor, or at the end of a class without one.
  function isMadeByProgram(error, message) {
    const built = nativeMethod(error) === "construct" ? builtInCall(error) : undefined;
    if (built !== undefined) return isErrorClass(argumentOf(built, 0));
    const at = nativeMethod(error) === undefined ? thrownAt(error) : undefined;
    const { tokens } = program();
    if (at === undefined) return false;
    if (isBareClass(tokens, at)) return true;
    const bracket = callBracket(tokens, at);
    if (bracket === undefined || !isMark(tokens, bracket, "(")) return false;
    if (tokens[bracket - 1].text === "super") return true;
    const chain = chainBefore(tokens, bracket);
    if (chain === undefined) return false;
    const declared = bracket === chain.start + 1 ? declarationOf(tokens, tokens[chain.start].text) : -1;
    if (declared > 0 && tokens[declared - 1].text === "class") return true;
    const callee = valueOf(tokens, chain.start, bracket);
    if (callee !== undefined) return isErrorClass(callee);
    // A name of the global object is worth what it is worth now, even where the program gave it
    // that value, since the engine refuses the call of anything that is not a class right here.
    if (bracket === chain.start + 1) {
      const held = host.descriptor(host.global, tokens[chain.start].text);
      if (held !== undefined && "value" in held) return isErrorClass(held);
    }
    // Where the class cannot be read at all, the words of the error are the program's if that is
    // what it gave the call.
    const [text] = partsOf(tokens, bracket);
    const said = text === undefined ? undefined : valueOf(tokens, text.from, text.to);
    return said !== undefined && said.value === message;
  }

  // The message Node gives an error that the engine words without the name, or
  // undefined when there is no such rule for it or the line does not say which name.
  return function codeWording(error, message) {
    steps = 0;
    thrown = error;
    level = 0;
    try {
      if (isMadeByProgram(error, message)) return message;
      // The engine names the last property of what new was given, or nothing for a value that is no function: Node names the whole expression.
      if (message === "not a constructor" || (message.length > NOT_A_CONSTRUCTOR.length && slice(message, message.length - NOT_A_CONSTRUCTOR.length) === NOT_A_CONSTRUCTOR)) {
        const call = builtInCall(error);
        if (call !== undefined && ownerOf(call) === "Reflect") return reflectWording(call);
        const constructed = calleeWording(error);
        return constructed !== undefined && slice(constructed, constructed.length - NOT_A_CONSTRUCTOR.length) === NOT_A_CONSTRUCTOR ? constructed : undefined;
      }
      if (message === NOT_A_FUNCTION || message === NOT_A_CONSTRUCTOR) {
        const named = calleeWording(error);
        if (named !== undefined) return named;
        if (message === NOT_A_CONSTRUCTOR) {
          const call = builtInCall(error);
          return call !== undefined && ownerOf(call) === "Reflect" ? reflectWording(call) : "(intermediate value)" + message;
        }
        return callbackWording(error);
      }
      if (message === "parent class must be constructor" || message === "parent prototype must be an object or null") return heritageWording(error);
      if (message === "invalid 'in' operand") return inWording(error);
      if (message === "invalid 'instanceof' right operand") return instanceofWording(error);
      if (message === "operand 'prototype' property is not an object") return prototypeWording(error);
      if (indexOf(message, READ_WITHOUT_KEY) === 0) return indexWording(error, message);
      if (indexOf(message, NOT_ITERABLE_READ) === 0 && nativeMethod(error) === "groupBy") {
        // Object.groupBy and Map.groupBy say what they were called on.
        const call = builtInCall(error);
        const owner = call === undefined ? undefined : ownerOf(call);
        if (owner === "Map" || owner === "Object") return owner + ".groupBy called on null or undefined";
        return undefined;
      }
      if (message === NOT_ITERABLE || indexOf(message, NOT_ITERABLE_READ) === 0) {
        const argument = message === NOT_ITERABLE ? iterableArgument(error) : undefined;
        if (argument !== undefined) return argument;
        const iterated = iterationWording(error, message === NOT_ITERABLE ? undefined : slice(message, NOT_ITERABLE_READ.length));
        if (iterated !== undefined) return iterated;
        if (message === NOT_ITERABLE) return undefined;
        // Anywhere else Node says the value, and for null its type before it.
        const value = slice(message, NOT_ITERABLE_READ.length);
        if (nativeMethod(error) === "fromEntries") return "undefined is not iterable";
        return (value === "null" ? "object null" : value) + " is not iterable (cannot read property Symbol(Symbol.iterator))";
      }
      if (message === "invalid array index" || message === "invalid length" || message === "invalid offset" || message === "invalid byteOffset") return viewWording(error, message);
      if (message in PATTERN_FAULTS || message === "invalid regular expression flags") return patternFault(error, message);
      if (message === "invalid code point") return codePointWording(error);
      if (message === "must be positive") return limitWording(error);
      if (message === FORBIDDEN) return nullReceiverWording(error, message);
      if (message === NOT_CONVERTIBLE) {
        const destructured = destructureWording(error);
        if (destructured !== undefined) return destructured;
        return nullReceiverWording(error, message);
      }
      if (message === NOT_EXTENSIBLE || message === "could not delete property" || readOnlyName(message) !== undefined) {
        const frozen = frozenArrayWording(error, message);
        if (frozen !== undefined) return frozen;
      }
      if (message.length > RECEIVER_EXPECTED.length && slice(message, message.length - RECEIVER_EXPECTED.length) === RECEIVER_EXPECTED) return receiverWording(error, message);
      if (message === "property is not configurable") return redefineWording(error);
      if (message === "not an object" || message === "not a prototype" || message === "invalid getter" || message === "invalid setter") return nonObjectWording(error, message);
      if (message === "no setter for property") return getterOnlyWording(error);
      if (message === "could not delete property") return deleteWording(error);
      if (message === BRAND) return brandWording(error);
      if (message === NOT_EXTENSIBLE) return extensionWording(error);
      if (indexOf(message, PRIVATE_HEAD) === 0 && slice(message, message.length - PRIVATE_TAIL.length) === PRIVATE_TAIL) return privateWording(error, message);
      const constant = readOnlyName(message);
      return constant === undefined ? undefined : readOnlyWording(error, constant);
    } catch (ignored) {
      return undefined;
    }
  };
})
