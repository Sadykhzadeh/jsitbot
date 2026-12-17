// The names Node gives to some errors that the engine words without them: the callee
// of a call that is not a function or a constructor, the value that is not iterable,
// the constant of an assignment to a const, and the null or undefined given to
// Object.keys and the like. Evaluated the first time such an error is printed; see
// wordingOf in guest.js. The names are read from the line of the code the error was
// thrown from, which the host gave the guest. Where the line does not say which name
// it is, the engine's wording stays.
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
  const PLAIN_ASSIGNMENT = /^\s*=(?!=)/;
  const BRAND = "invalid brand on object";
  const NOT_EXTENSIBLE = "object is not extensible";
  const VOID_CALLEE = "(void 0)";
  const FREEZE = "Object.freeze(";
  const CALLEE_TEXT = /^[A-Za-z_$][\w$]*(?:\(\.\.\.\))?(?:\.[A-Za-z_$][\w$]*(?:\(\.\.\.\))?)*$/;
  const KEYWORD = /^(?:await|yield|return|typeof|void|delete|new|throw|in|of|instanceof)$/;
  const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
  const NEW_ARGUMENTS = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\(\.\.\.\)/;
  const CALLEE_CHARACTER = /[\w$.]/;
  const NAME_CHARACTER = /[\w$]/;
  const TOKEN = /[A-Za-z_$][\w$]*/g;
  const DECLARATION_BEFORE = /(?:^|[^\w$.])(?:const|let|var)\s+$/;
  // What follows a name that is assigned to: an update, or an assignment that is not a comparison.
  const ASSIGNED_AFTER = /^\s*(?:\+\+|--|(?:\*\*|<<|>>>|>>|&&|\|\||\?\?|[-+*/%&|^])?=(?!=))/;
  const DECLARED_PATTERN = /(?:^|[^\w$.])(?:const|let|var)\s*\[/;
  const OBJECT_CALL = /\bObject\.\w+\s*\(/;
  const DESTRUCTURING = /\{[^{}]*\}\s*=(?!=)|\(\s*\{/;
  // What a line iterates: the object of a for-of loop, a spread in an array literal, and the
  // value of an array pattern in a declaration or an assignment.
  // A name, a chain of names, a plain number, or an object literal, as the expression of a loop, a spread or a pattern.
  const ITERATED = [
    /\bfor\s*(?:await\s*)?\([^)]*?\bof\s+((?:[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|-?(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)|\{[^{}()'"`]*\}))\s*\)/g,
    /\[(?:[^\]]*,)?\s*\.\.\.((?:[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|-?(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)|\{[^{}()'"`]*\}))\s*[,\]]/g,
    /\]\s*=\s*((?:[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|-?(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)|\{[^{}()'"`]*\}))(?![\w$.(\[])/g,
  ];
  const COLLECTION_ARGUMENT = /\bnew (?:Map|Set|WeakMap|WeakSet)\(\s*(\d+(?:\.\d+)?n?|true|false|\{[^{}()'"`]*\})\s*\)/g;
  const CALL_SPREAD =/\(\s*(?:[^()]*,\s*)?\.\.\.((?:[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|-?(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)|\{[^{}()'"`]*\}))\s*[,)]/g;
  const SPREAD_NEEDS_ITERATOR = "Spread syntax requires ...iterable[Symbol.iterator] to be a function";
  // An object literal without nested braces, parentheses or quotes, and a property written as key: value.
  const OBJECT_LITERAL = /^\{[^{}()'"`]*\}$/;
  const PROPERTY_KEY = /^\s*(?:[A-Za-z_$][\w$]*|\d+(?:\.\d+)?)\s*:/;
  const BLANK = /^\s*$/;
  const NUMBER_LITERAL = /^-?(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)$/;

  function matches(pattern, text) {
    return exec(pattern, text) !== null;
  }

  function countOf(text, search) {
    let count = 0;
    let at = indexOf(text, search, 0);
    while (at !== -1) {
      count++;
      at = indexOf(text, search, at + search.length);
    }
    return count;
  }

  function lineOf(text, number) {
    let start = 0;
    for (let i = 1; i < number; i++) {
      const next = indexOf(text, "\n", start);
      if (next === -1) return undefined;
      start = next + 1;
    }
    const end = indexOf(text, "\n", start);
    return end === -1 ? slice(text, start) : slice(text, start, end);
  }

  // The code line an error was thrown from, and the column it was thrown at (0 when
  // the stack does not give one). Undefined when the stack does not say.
  function codeLine(error) {
    const where = host.where(error);
    const colon = indexOf(where, ":");
    const line = +(colon === -1 ? where : slice(where, 0, colon));
    if (!(line >= 1)) return undefined;

    const text = lineOf(host.source(), line);
    if (text === undefined) return undefined;
    return { text, column: colon === -1 ? 0 : +slice(where, colon + 1) };
  }

  // codeLine for an error that a program's own code threw: one a built-in threw has its
  // frame first, and the place it was thrown from is not in the program.
  function thrownFrom(error) {
    const stack = error.stack;
    if (typeof stack !== "string") return undefined;
    const end = indexOf(stack, "\n");
    if (indexOf(end === -1 ? stack : slice(stack, 0, end), "(native)") !== -1) return undefined;
    return codeLine(error);
  }

  // A line with no quotes and no comment, where every name is code.
  function isPlainCode(text) {
    return indexOf(text, "'") === -1 && indexOf(text, '"') === -1 && indexOf(text, "`") === -1 && indexOf(text, "//") === -1 && indexOf(text, "/*") === -1;
  }

  // The first segment of a callee text, as in "f" for "f(...).go".
  function keywordHead(text) {
    let end = 0;
    while (end < text.length && text[end] !== "." && text[end] !== "(") end++;
    return matches(KEYWORD, slice(text, 0, end));
  }

  // The text of the expression that ends at index end, as Node writes a callee: each
  // call in it shows its arguments as (...), and where it starts. Undefined when the text is not one.
  function calleeText(chars, end) {
    let text = "";
    let at = end;
    while (at > 0) {
      const character = chars[at - 1];
      if (character === ")") {
        let depth = 0;
        let open = at - 1;
        for (; open >= 0; open--) {
          if (chars[open] === ")") depth++;
          else if (chars[open] === "(" && --depth === 0) break;
        }
        if (open < 0) return undefined;
        text = "(...)" + text;
        at = open;
      } else if (matches(CALLEE_CHARACTER, character)) {
        let start = at;
        while (start > 0 && matches(CALLEE_CHARACTER, chars[start - 1])) start--;
        let name = "";
        for (let i = start; i < at; i++) name += chars[i];
        text = name + text;
        at = start;
      } else {
        break;
      }
    }
    return matches(CALLEE_TEXT, text) && !keywordHead(text) ? { text, start: at } : undefined;
  }

  // The name of the native function the first frame of an error is in, or undefined when the first frame is a program's.
  function nativeMethod(error) {
    const stack = error.stack;
    if (typeof stack !== "string") return undefined;
    const end = indexOf(stack, "\n");
    const frame = end === -1 ? stack : slice(stack, 0, end);
    if (indexOf(frame, "(native)") === -1) return undefined;
    const from = indexOf(frame, "at ") + 3;
    const to = indexOf(frame, " (", from);
    return from >= 3 && to !== -1 ? slice(frame, from, to) : undefined;
  }

  const CHAIN = "[A-Za-z_$][\\w$]*(?:\\.[A-Za-z_$][\\w$]*)*";
  const OPERAND = "(?:\\d+|" + CHAIN + ")";
  const PARENTHESISED = new RegExp("^(" + OPERAND + ")\\s*(\\|\\||&&|\\?\\?|,)\\s*(" + OPERAND + ")$");
  const CHAIN_TEXT = new RegExp("^" + CHAIN + "$");

  // The callee of a call whose function is in parentheses, as V8 writes it: the parentheses go for a name or a chain of
  // names, and a logical operator between two of them is kept in parentheses with one space either side. Undefined for
  // anything else, and for a parenthesised function after new, which is a constructor and is named elsewhere.
  function parenthesisedCallee(text, at) {
    const chars = characters(text);
    let depth = 0;
    let open = at - 1;
    for (; open >= 0; open--) {
      if (chars[open] === ")") depth++;
      else if (chars[open] === "(" && --depth === 0) break;
    }
    if (open < 0) return undefined;
    let end = open;
    while (end > 0 && chars[end - 1] === " ") end--;
    let start = end;
    while (start > 0 && matches(NAME_CHARACTER, chars[start - 1])) start--;
    const word = slice(text, start, end);
    if (word !== "" && !matches(KEYWORD, word)) return undefined;
    if (end > 0 && chars[end - 1] === ")") return undefined;
    const inner = slice(text, open + 1, at - 1);
    if (matches(CHAIN_TEXT, inner)) return inner;
    const operands = exec(PARENTHESISED, inner);
    return operands === null ? undefined : "(" + operands[1] + " " + operands[2] + " " + operands[3] + ")";
  }

  // What a call tried to call, as Node names it: "obj.run is not a function", "f(...)
  // is not a function" for a call of a result, or "obj.Run is not a constructor" after
  // new. The name is read from the code at the place the call was thrown from: a "("
  // after an expression that is a plain name, a chain of them, or calls of those.
  function calleeWording(error) {
    const from = thrownFrom(error);
    if (from === undefined || !(from.column >= 1)) return undefined;
    const chars = characters(from.text);
    const at = from.column - 1;
    if (chars[at] !== "(") return undefined;
    const parenthesised = at > 0 && chars[at - 1] === ")" ? parenthesisedCallee(from.text, at) : undefined;
    if (parenthesised !== undefined) return parenthesised + " is not a function";
    // A parenthesised void 0 is written as it is in the source, so that it is named whole.
    if (at >= VOID_CALLEE.length && slice(from.text, at - VOID_CALLEE.length, at) === VOID_CALLEE && (at === VOID_CALLEE.length || !matches(CALLEE_CHARACTER, chars[at - VOID_CALLEE.length - 1]) && chars[at - VOID_CALLEE.length - 1] !== ")")) {
      return VOID_CALLEE + " is not a function";
    }

    const found = calleeText(chars, at);
    if (found === undefined) return undefined;
    let callee = found.text;
    // What a new expression made is no name: new Sq(1).run() is (intermediate value).run.
    let head = found.start;
    while (head > 0 && chars[head - 1] === " ") head--;
    const afterNew = head >= 3 && chars[head - 3] + chars[head - 2] + chars[head - 1] === "new" && (head === 3 || !matches(CALLEE_CHARACTER, chars[head - 4]));
    if (afterNew && matches(NEW_ARGUMENTS, callee)) callee = "(intermediate value)" + slice(callee, indexOf(callee, "(...)") + 5);

    let start = at;
    while (start > 0 && (matches(CALLEE_CHARACTER, chars[start - 1]) || chars[start - 1] === ")")) start--;
    let before = start;
    while (before > 0 && chars[before - 1] === " ") before--;
    const constructs = before >= 3 && chars[before - 3] + chars[before - 2] + chars[before - 1] === "new" && (before === 3 || !matches(CALLEE_CHARACTER, chars[before - 4]));
    if (constructs && indexOf(callee, "(...)") !== -1) return undefined;

    return callee + (constructs ? NOT_A_CONSTRUCTOR : " is not a function");
  }

  // The engine names an assignment to a const as a read-only name, which a frozen
  // property gives too in strict code. The name is a constant only when the line is
  // plain code and assigns it exactly once as a bare name, and nothing on the line
  // reads or writes a property of that name or declares another one.
  function isConstAssignment(error, name) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text)) return false;
    const text = from.text;
    let count = 0;
    let other = false;
    TOKEN.lastIndex = 0;
    let token;
    while ((token = exec(TOKEN, text)) !== null) {
      if (token[0] !== name) continue;
      const at = token.index;
      const before = at > 0 ? text[at - 1] : "";
      if (before === ".") {
        other = true;
        continue;
      }
      if (before !== "" && matches(NAME_CHARACTER, before)) continue;
      if (matches(DECLARATION_BEFORE, slice(text, 0, at))) continue;
      if (matches(ASSIGNED_AFTER, slice(text, at + name.length))) count++;
    }
    return count === 1 && !other;
  }

  // A private field that an object does not have is read or written, and Node says which. The line names the
  // field once, after a dot, and an assignment to it is a write; a compound assignment or an increment reads first.
  function privateWording(error, message) {
    const name = slice(message, PRIVATE_HEAD.length, message.length - PRIVATE_TAIL.length);
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text)) return undefined;
    const text = from.text;
    const access = "." + name;
    let count = 0;
    let writes = false;
    let at = indexOf(text, access, 0);
    while (at !== -1) {
      const end = at + access.length;
      if (end === text.length || !matches(NAME_CHARACTER, text[end])) {
        count++;
        writes = matches(PLAIN_ASSIGNMENT, slice(text, end));
      }
      at = indexOf(text, access, end);
    }
    if (count !== 1) return undefined;
    return writes ? "Cannot write private member " + name + " to an object whose class did not declare it" : "Cannot read private member " + name + " from an object whose class did not declare it";
  }

  // How V8 names the object of a read-only message, as the constant that holds it was made: a literal, an array or an
  // instance of a class, frozen or not. Undefined unless the name is declared exactly once, as a const with an
  // initializer of one of these kinds, and assigned nowhere else.
  function objectDescription(name) {
    const source = host.source();
    const chars = characters(source);
    let found;
    let declarations = 0;
    let previous = "";
    let at = 0;
    while (at < chars.length) {
      if (isNameCharacter(chars[at]) && !(at > 0 && isNameCharacter(chars[at - 1]))) {
        const word = wordFrom(chars, at);
        if (word.word === name && !(at > 0 && chars[at - 1] === ".")) {
          const after = skipSpaces(chars, word.next);
          const assigned = chars[after] === "=" && chars[after + 1] !== "=";
          if (assigned || previous === "const" || previous === "let" || previous === "var" || previous === "function" || previous === "class") {
            declarations++;
            if (previous === "const" && assigned) found = after + 1;
          }
        }
        previous = word.word;
        at = word.next;
      } else {
        at++;
      }
    }
    if (declarations !== 1 || found === undefined) return undefined;
    let start = skipSpaces(chars, found);
    if (slice(source, start, start + FREEZE.length) === FREEZE) start = skipSpaces(chars, start + FREEZE.length);
    if (chars[start] === "{") return "#<Object>";
    if (chars[start] === "[") return "[object Array]";
    if (slice(source, start, start + 4) === "new ") {
      const constructor = wordFrom(chars, skipSpaces(chars, start + 4));
      return constructor.word !== "" && chars[skipSpaces(chars, constructor.next)] === "(" ? "#<" + constructor.word + ">" : undefined;
    }
    return undefined;
  }

  // The message of a write to a read-only property that the line names once as o.name, with o a constant whose object
  // objectDescription can name. Undefined otherwise, and the engine's wording stays.
  function readOnlyWording(error, name) {
    const object = memberObject(error, name);
    const description = object === undefined ? undefined : objectDescription(object);
    return description === undefined ? undefined : "Cannot assign to read only property '" + name + "' of object '" + description + "'";
  }

  // The constant that the line writes the member name of, as o in o.name = 1, when the line names it once and plainly.
  function memberObject(error, name) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text)) return undefined;
    const text = from.text;
    const access = "." + name;
    let count = 0;
    let found = -1;
    let at = indexOf(text, access, 0);
    while (at !== -1) {
      const end = at + access.length;
      if (end === text.length || !matches(NAME_CHARACTER, text[end])) {
        count++;
        found = at;
      }
      at = indexOf(text, access, end);
    }
    if (count !== 1) return undefined;
    let start = found;
    while (start > 0 && matches(NAME_CHARACTER, text[start - 1])) start--;
    if (start === found || (start > 0 && text[start - 1] === ".")) return undefined;
    const object = slice(text, start, found);
    return matches(IDENTIFIER, object) ? object : undefined;
  }

  // A write to a property that has only a getter, in strict code: Node names the property and the object.
  // A delete of a property that cannot be deleted, in strict code: Node names the key and the object, from the one delete on the line.
  const DELETED = /(?:^|[^\w$.])delete\s+([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\s*(?:;|\)|$)/;
  function deleteWording(error) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text) || countOf(from.text, "delete ") !== 1) return undefined;
    const deleted = exec(DELETED, from.text);
    const description = deleted === null ? undefined : objectDescription(deleted[1]);
    return description === undefined ? undefined : "Cannot delete property '" + deleted[2] + "' of " + description;
  }

  function getterOnlyWording(error) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text)) return undefined;
    const name = assignedMember(from.text);
    const object = name === undefined ? undefined : memberObject(error, name);
    const description = object === undefined ? undefined : objectDescription(object);
    return description === undefined ? undefined : "Cannot set property " + name + " of " + description + " which has only a getter";
  }

  // The name a "'name' is read-only" message gives, or undefined for any other message.
  function readOnlyName(message) {
    if (message[0] !== "'" || slice(message, message.length - READ_ONLY.length) !== READ_ONLY) return undefined;
    const name = slice(message, 1, message.length - READ_ONLY.length);
    return matches(IDENTIFIER, name) ? name : undefined;
  }

  // What the line of an error iterates, when it has exactly one such place over a name or a
  // chain of names: "obj" for for (const x of obj), for [...obj] and const [a] = obj. A line
  // with more than one spread is not named, since the place it failed at is not known.
  // V8 names a null or undefined value of an array pattern only for a name in a declaration; for a
  // property or an assignment it says the value, so those are left to the caller.
  function iteratedName(error, nullish) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text) || countOf(from.text, "...") > 1) return undefined;
    let count = 0;
    let found;
    let inPattern = false;
    for (let i = 0; i < ITERATED.length; i++) {
      const pattern = ITERATED[i];
      pattern.lastIndex = 0;
      let match;
      while ((match = exec(pattern, from.text)) !== null) {
        count++;
        found = match[1];
        inPattern = i === ITERATED.length - 1;
      }
    }
    if (count !== 1) return undefined;
    if (nullish && inPattern && (indexOf(found, ".") !== -1 || !matches(DECLARED_PATTERN, from.text))) return undefined;
    if (slice(found, 0, 1) === "{") return literalName(found);
    return matches(NUMBER_LITERAL, found) ? numberName(found) : found;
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

  // The argument of a Map, a Set or a weak collection that is not iterable, when the line gives it as a literal.
  // The engine does not say the value, so a name or an expression is left to the engine's wording.
  function collectionArgument(error) {
    const owner = nativeMethod(error);
    if (owner !== "Map" && owner !== "Set" && owner !== "WeakMap" && owner !== "WeakSet") return undefined;
    const line = codeLine(error);
    if (line === undefined || !isPlainCode(line.text)) return undefined;
    let found;
    let count = 0;
    let match;
    COLLECTION_ARGUMENT.lastIndex = 0;
    while ((match = exec(COLLECTION_ARGUMENT, line.text)) !== null) {
      count++;
      found = match[1];
    }
    if (count !== 1) return undefined;
    const tail = " is not iterable (cannot read property Symbol(Symbol.iterator))";
    if (found === "true" || found === "false") return "boolean " + found + tail;
    if (slice(found, found.length - 1) === "n") return "bigint" + tail;
    if (slice(found, 0, 1) === "{") return "object" + tail;
    return "number " + found + tail;
  }

  // The expression of a spread in the arguments of a call, when the line has one spread and no other.
  function callSpreadName(error) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text) || countOf(from.text, "...") !== 1) return undefined;
    CALL_SPREAD.lastIndex = 0;
    const match = exec(CALL_SPREAD, from.text);
    return match === null ? undefined : match[1];
  }

  // Node names an object literal by one "(intermediate value)" for each key: value property.
  function literalName(text) {
    if (!matches(OBJECT_LITERAL, text)) return undefined;
    const chars = characters(slice(text, 1, text.length - 1));
    let names = "";
    let piece = "";
    let depth = 0;
    for (let i = 0; i <= chars.length; i++) {
      const c = i < chars.length ? chars[i] : ",";
      if (c === "[") depth++;
      else if (c === "]") depth--;
      if (c === "," && depth === 0) {
        if (!matches(BLANK, piece)) {
          if (!matches(PROPERTY_KEY, piece)) return undefined;
          names += "(intermediate value)";
        }
        piece = "";
      } else {
        piece += c;
      }
    }
    return "{" + names + "}";
  }

  // The name of the one property a line assigns to, as in o.x = 1, or undefined when the line assigns to more than one or to none.
  function assignedMember(text) {
    let found;
    let count = 0;
    let at = indexOf(text, ".", 0);
    while (at !== -1) {
      let end = at + 1;
      let name = "";
      while (end < text.length && matches(NAME_CHARACTER, text[end])) {
        name += text[end];
        end++;
      }
      if (name !== "" && matches(PLAIN_ASSIGNMENT, slice(text, end))) {
        count++;
        found = name;
      }
      at = indexOf(text, ".", at + 1);
    }
    return count === 1 ? found : undefined;
  }

  // The key of a defineProperty call on a line that has exactly one string literal, in double or in single quotes.
  function quotedKey(text) {
    const quotes = ["\"", "'"];
    for (let q = 0; q < quotes.length; q++) {
      const quote = quotes[q];
      const other = quote === "\"" ? "'" : "\"";
      if (countOf(text, quote) === 2 && countOf(text, other) === 0) {
        const open = indexOf(text, quote, 0);
        return slice(text, open + 1, indexOf(text, quote, open + 1));
      }
    }
    return undefined;
  }

  // A frozen array written out on the line and given to push, unshift or pop: Node names the index the method
  // stopped at, which the length of the literal gives. unshift is named only with one simple value.
  const FROZEN_ARRAY = /Object\.freeze\(\s*\[([^\[\]{}()]*)\]\s*\)\.(push|unshift|pop)\(\s*(\)|[\w$.+-]+\s*\)|)/;
  const ELEMENT = /^\s*-?[\w$.]+\s*$/;
  function literalLength(content) {
    if (matches(BLANK, content)) return 0;
    const pieces = [];
    let from = 0;
    for (let at = indexOf(content, ",", 0); at !== -1; at = indexOf(content, ",", from)) {
      pieces[pieces.length] = slice(content, from, at);
      from = at + 1;
    }
    const last = slice(content, from);
    if (!matches(BLANK, last)) pieces[pieces.length] = last;
    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i];
      if (!matches(ELEMENT, piece) || indexOf(piece, "...") !== -1) return undefined;
    }
    return pieces.length;
  }

  function frozenArrayWording(error) {
    const method = nativeMethod(error);
    if (method !== "push" && method !== "unshift" && method !== "pop") return undefined;
    const line = codeLine(error);
    if (line === undefined || !isPlainCode(line.text) || countOf(line.text, "Object.freeze(") !== 1 || countOf(line.text, "." + method + "(") !== 1) return undefined;
    const found = exec(FROZEN_ARRAY, line.text);
    if (found === null || found[2] !== method) return undefined;
    const length = literalLength(found[1]);
    if (length === undefined) return undefined;
    const rest = found[3];
    if (method === "pop") {
      if (rest !== ")") return undefined;
      return length === 0 ? "Cannot assign to read only property 'length' of object '[object Array]'" : "Cannot delete property '" + (length - 1) + "' of [object Array]";
    }
    if (rest === ")" || (method === "unshift" && rest === "")) return undefined;
    return "Cannot add property " + length + ", object is not extensible";
  }

  // A defineProperty that changes what cannot be changed: Node names the key, which the line gives as a string literal.
  const DEFINED_KEY = /Object\.defineProperty\(\s*[^,()]*,\s*(["'])([^"'\\]*)\1\s*,/;
  function redefineWording(error) {
    if (nativeMethod(error) !== "defineProperty") return undefined;
    const line = codeLine(error);
    if (line === undefined || countOf(line.text, "Object.defineProperty(") !== 1) return undefined;
    const found = exec(DEFINED_KEY, line.text);
    return found === null ? undefined : "Cannot redefine property: " + found[2];
  }

  // The name of a property that an object does not take, written as Node words it. The engine says only that the
  // object is not extensible: Node names the key, from the defineProperty call or the assignment on the line.
  function extensionWording(error) {
    if (nativeMethod(error) === "defineProperty") {
      const line = codeLine(error);
      const key = line === undefined ? undefined : quotedKey(line.text);
      return key === undefined ? undefined : "Cannot define property " + key + ", object is not extensible";
    }
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text)) return undefined;
    const name = assignedMember(from.text);
    return name === undefined ? undefined : "Cannot add property " + name + ", object is not extensible";
  }

  function isNameCharacter(character) {
    return character !== undefined && matches(NAME_CHARACTER, character);
  }

  // The word that starts at index from of chars, and the index after it.
  function wordFrom(chars, from) {
    let word = "";
    let at = from;
    while (at < chars.length && isNameCharacter(chars[at])) {
      word += chars[at];
      at++;
    }
    return { word, next: at };
  }

  function skipSpaces(chars, at) {
    let next = at;
    while (next < chars.length && chars[next] === " ") next++;
    return next;
  }

  // The name of the innermost class whose body holds index end of chars, counted from the start of the source: the brace
  // after the name of a class opens its body, and every other brace is counted as not one. The name is "" for an anonymous class.
  function enclosingClass(chars, end) {
    const open = [];
    let pending;
    let at = 0;
    while (at < end) {
      const character = chars[at];
      if (character === "{") {
        open[open.length] = pending === undefined ? null : pending;
        pending = undefined;
        at++;
      } else if (character === "}") {
        if (open.length > 0) open.length--;
        at++;
      } else if (isNameCharacter(character)) {
        const word = wordFrom(chars, at);
        if (word.word === "class") {
          const after = wordFrom(chars, skipSpaces(chars, word.next));
          pending = after.word === "" || after.word === "extends" ? "" : after.word;
        }
        at = word.next;
      } else {
        at++;
      }
    }
    for (let i = open.length - 1; i >= 0; i--) if (open[i] !== null) return open[i];
    return undefined;
  }

  // Whether the declaration at index at of chars is static, looking back past get, set and async.
  function isStaticDeclaration(chars, at) {
    let end = at;
    while (end > 0) {
      let start = end;
      while (start > 0 && chars[start - 1] === " ") start--;
      let word = start;
      while (word > 0 && isNameCharacter(chars[word - 1])) word--;
      const name = wordFrom(chars, word).word;
      if (name === "static") return true;
      if (name !== "get" && name !== "set" && name !== "async") return false;
      end = word;
    }
    return false;
  }

  // A private method or accessor used on an object of another class: Node names the class that declares it, and says
  // whether it is static. The line uses the name once after a dot, and the source declares it once, in a named class.
  function brandWording(error) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text) || countOf(from.text, ".#") !== 1) return undefined;
    const access = indexOf(from.text, ".#", 0) + 2;
    const name = wordFrom(characters(from.text), access).word;
    if (name === "") return undefined;
    const source = host.source();
    const chars = characters(source);
    const needle = "#" + name;
    let declarations = 0;
    let declared = -1;
    let at = indexOf(source, needle, 0);
    while (at !== -1) {
      const before = at > 0 ? chars[at - 1] : "";
      const after = skipSpaces(chars, at + needle.length);
      if (before !== "." && !isNameCharacter(before) && chars[after] === "(") {
        declarations++;
        declared = at;
      }
      at = indexOf(source, needle, at + needle.length);
    }
    if (declarations !== 1) return undefined;
    const cls = enclosingClass(chars, declared);
    if (cls === undefined) return undefined;
    const named = cls === "" ? "anonymous" : cls;
    return isStaticDeclaration(chars, declared) ? "Receiver must be class " + named : "Receiver must be an instance of class " + named;
  }

  // A destructuring of null or undefined that the program gives exactly. The place the engine reports for it is not the
  // statement, so the program is read as a whole: it has one object pattern with an initializer or one in the parameters
  // of a function, and nothing else that looks like another. The value is then the literal null or undefined, a name
  // declared once with one of them and used nowhere else, or the first parameter of a function that is called once with
  // nothing, undefined or null. Node reads the first property of the pattern; a pattern with none names no property; a
  // first property with a default or a pattern of its own is read in another way, left to the engine.
  const OBJECT_PATTERN = /(?:^|[^\w$.])(?:const|let|var)\s*\{([^{}()]*)\}\s*=\s*([A-Za-z_$][\w$]*)\s*(?:;|\n|$)/;
  const PARAMETER_PATTERN = /(?:^|[^\w$.])function\s+([A-Za-z_$][\w$]*)\s*\(\s*\{([^{}()]*)\}\s*[,)]|(?:^|[^\w$.])(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\(\s*\{([^{}()]*)\}\s*[,)][^{}]*=>/;
  const DECLARED_BRACE = /(?:^|[^\w$.])(?:const|let|var)\s*\{/g;
  const INITIALIZED_BRACE = /\}\s*=(?![=>])/g;
  const OPEN_BRACE_AFTER = /[\[(,]\s*\{/g;
  const FIRST_PROPERTY = /^\s*([A-Za-z_$][\w$]*)\s*(?:,|:\s*[A-Za-z_$][\w$]*\s*(?:,|$)|$)/;
  const NO_PROPERTY = /^\s*(?:\.\.\.[A-Za-z_$][\w$]*\s*)?$/;
  const WORD_START = "(?:^|[^\\w$.])";

  function countGlobal(pattern, text) {
    pattern.lastIndex = 0;
    let count = 0;
    while (exec(pattern, text) !== null) count++;
    return count;
  }

  function wordCount(text, name) {
    return countGlobal(new RegExp(WORD_START + name + "(?![\\w$])", "g"), text);
  }

  function destructureText(body, source, value) {
    let head;
    if (matches(NO_PROPERTY, body)) head = "Cannot destructure '" + source + "'";
    else {
      const first = exec(FIRST_PROPERTY, body);
      if (first === null) return undefined;
      head = "Cannot destructure property '" + first[1] + "' of '" + source + "'";
    }
    return head + " as it is " + value + ".";
  }

  function destructureWording(error) {
    if (nativeMethod(error) !== undefined) return undefined;
    const program = host.source();
    const stray = countGlobal(OPEN_BRACE_AFTER, program);
    if (countGlobal(DECLARED_BRACE, program) === 1 && countGlobal(INITIALIZED_BRACE, program) === 1 && stray === 0) {
      const declared = exec(OBJECT_PATTERN, program);
      if (declared === null) return undefined;
      const source = declared[2];
      if (source === "null" || source === "undefined") return destructureText(declared[1], source, source);
      if (wordCount(program, source) !== 2) return undefined;
      const init = exec(new RegExp(WORD_START + "(?:const|let|var)\\s+" + source + "\\s*(?:=\\s*(null|undefined))?\\s*(?:;|\\n|$)"), program);
      if (init === null) return undefined;
      return destructureText(declared[1], source, init[1] === undefined ? "undefined" : init[1]);
    }
    if (countGlobal(DECLARED_BRACE, program) !== 0 || countGlobal(INITIALIZED_BRACE, program) !== 0 || stray !== 1) return undefined;
    const header = exec(PARAMETER_PATTERN, program);
    if (header === null) return undefined;
    const name = header[1] === undefined ? header[3] : header[1];
    const body = header[1] === undefined ? header[4] : header[2];
    if (wordCount(program, name) !== 2) return undefined;
    const call = exec(new RegExp(WORD_START + name + "\\s*\\(\\s*(undefined|null)?\\s*\\)"), program);
    if (call === null) return undefined;
    return destructureText(body, call[1] === "null" ? "object null" : "undefined", call[1] === "null" ? "null" : "undefined");
  }

  // The Reflect methods whose target must be an object. Object.getPrototypeOf gives null and undefined a different message,
  // and takes any other value. The line has to call the method by one of the two names, once.
  const REFLECT_TARGETS = " getPrototypeOf has isExtensible ownKeys get set deleteProperty getOwnPropertyDescriptor preventExtensions ";
  // A property set on a literal number, boolean or bigint that starts the line, in strict code. The line has the one
  // assignment, so that it is the one that failed, and the engine does not say what the value was.
  const LITERAL_TARGET = /^\s*(?:\(([^()]*)\)|(true|false))\.([A-Za-z_$][\w$]*)\s*=(?!=)/;
  const BIGINT_LITERAL = /^(?:0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|\d[\d_]*)n$/;
  function primitiveTarget(error) {
    const from = thrownFrom(error);
    if (from === undefined || !isPlainCode(from.text) || countOf(from.text, "=") !== 1) return undefined;
    const found = exec(LITERAL_TARGET, from.text);
    if (found === null) return undefined;
    let type = "boolean";
    let value = found[2];
    if (value === undefined) {
      const inner = found[1];
      let text = inner;
      while (slice(text, 0, 1) === " ") text = slice(text, 1);
      while (slice(text, text.length - 1) === " ") text = slice(text, 0, text.length - 1);
      if (text === "true" || text === "false") value = text;
      else if (matches(NUMBER_LITERAL, text)) {
        type = "number";
        value = numberName(text);
      } else if (matches(BIGINT_LITERAL, text)) {
        type = "bigint";
        let plain = "";
        const chars = characters(slice(text, 0, text.length - 1));
        for (let i = 0; i < chars.length; i++) {
          if (chars[i] !== "_") plain += chars[i];
        }
        value = String(BigInt(plain));
      } else return undefined;
    }
    return "Cannot create property '" + found[3] + "' on " + type + " '" + value + "'";
  }

  function nonObjectWording(error) {
    if (nativeMethod(error) === undefined) return primitiveTarget(error);
    const method = nativeMethod(error);
    if (method === undefined || indexOf(REFLECT_TARGETS, " " + method + " ", 0) === -1) return undefined;
    const line = codeLine(error);
    if (line === undefined) return undefined;
    const reflect = countOf(line.text, "Reflect." + method + "(");
    const object = countOf(line.text, "Object." + method + "(");
    if (reflect === 1 && object === 0) return "Reflect." + method + " called on non-object";
    if (object === 1 && reflect === 0 && method === "getPrototypeOf") return "Cannot convert undefined or null to object";
    return undefined;
  }

  // The message Node gives an error that the engine words without the name, or
  // undefined when there is no such rule for it or the line does not say which name.
  return function codeWording(error, message) {
    try {
      // The engine names the last property of what new was given, or nothing for a value that is no function: Node names the whole expression.
      if (message === "not a constructor" || (message.length > NOT_A_CONSTRUCTOR.length && slice(message, message.length - NOT_A_CONSTRUCTOR.length) === NOT_A_CONSTRUCTOR)) {
        const constructed = calleeWording(error);
        return constructed !== undefined && slice(constructed, constructed.length - NOT_A_CONSTRUCTOR.length) === NOT_A_CONSTRUCTOR ? constructed : undefined;
      }
      if (message === NOT_A_FUNCTION || message === NOT_A_CONSTRUCTOR) {
        const named = calleeWording(error);
        if (named !== undefined) return named;
        if (message === NOT_A_CONSTRUCTOR) return "(intermediate value)" + message;
        return undefined;
      }
      if (indexOf(message, NOT_ITERABLE_READ) === 0 && nativeMethod(error) === "groupBy") {
        // Object.groupBy and Map.groupBy say what they were called on, and the line names which of them it was.
        const line = codeLine(error);
        const owners = line === undefined ? 0 : countOf(line.text, "Map.groupBy(") + countOf(line.text, "Object.groupBy(");
        if (owners === 1) return (countOf(line.text, "Map.groupBy(") === 1 ? "Map" : "Object") + ".groupBy called on null or undefined";
        return undefined;
      }
      if (message === NOT_ITERABLE || indexOf(message, NOT_ITERABLE_READ) === 0) {
        const argument = collectionArgument(error);
        if (argument !== undefined) return argument;
        // A spread in the arguments of a call: Node says the value has no iterator, or names the value it was given.
        const spread = callSpreadName(error);
        if (spread !== undefined) {
          if (message === NOT_ITERABLE) return SPREAD_NEEDS_ITERATOR;
          return spread + " is not iterable (cannot read property " + slice(message, NOT_ITERABLE_READ.length) + ")";
        }
        const iterated = iteratedName(error, message !== NOT_ITERABLE);
        if (iterated !== undefined) return iterated + " is not iterable";
        if (message === NOT_ITERABLE) return undefined;
        // Anywhere else Node says the value, and for null its type before it.
        const value = slice(message, NOT_ITERABLE_READ.length);
        if (nativeMethod(error) === "fromEntries") return "undefined is not iterable";
        return (value === "null" ? "object null" : value) + " is not iterable (cannot read property Symbol(Symbol.iterator))";
      }
      if (message === NOT_CONVERTIBLE) {
        const destructured = destructureWording(error);
        if (destructured !== undefined) return destructured;
        // Only a call of Object.keys and the like on the line, and no destructuring there:
        // Node words a destructuring by the property it reads.
        const line = codeLine(error);
        return line !== undefined && matches(OBJECT_CALL, line.text) && !matches(DESTRUCTURING, line.text) ? "Cannot convert undefined or null to object" : undefined;
      }
      if (message === NOT_EXTENSIBLE || message === "could not delete property" || message === "'length' is read-only") {
        const frozen = frozenArrayWording(error);
        if (frozen !== undefined) return frozen;
      }
      if (message === "property is not configurable") return redefineWording(error);
      if (message === "not an object") return nonObjectWording(error);
      if (message === "no setter for property") return getterOnlyWording(error);
      if (message === "could not delete property") return deleteWording(error);
      if (message === BRAND) return brandWording(error);
      if (message === NOT_EXTENSIBLE) return extensionWording(error);
      if (indexOf(message, PRIVATE_HEAD) === 0 && slice(message, message.length - PRIVATE_TAIL.length) === PRIVATE_TAIL) return privateWording(error, message);
      const constant = readOnlyName(message);
      if (constant !== undefined && isConstAssignment(error, constant)) return "Assignment to constant variable.";
      return constant === undefined ? undefined : readOnlyWording(error, constant);
    } catch (ignored) {
      return undefined;
    }
  };
})
