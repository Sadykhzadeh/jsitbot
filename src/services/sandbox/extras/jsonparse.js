// JSON.parse, for the guest: the engine's parser, with the messages V8 and Node give for
// bad input. The engine's parser runs first, and only when it throws is the text
// checked again by a parser of the same grammar that reports the position the way Node
// does: where the text is expected to go on, what it found instead, and a snippet of
// the text around it for long inputs. Evaluated by the first call that has a reviver or
// fails; see lazyMethod in guest.js.
(function (original, owner, zoneInfo, builtins) {
  "use strict";

  const SPECIAL = ["NaN", "Infinity", "undefined", "[object Object]"];
  const CONTEXT = 10;
  const LONG = CONTEXT * 2 + 1;

  // Thrown by the checking parser: `kind` is "end" (the input stopped where a value
  // was wanted), "token" (a character that cannot start what was expected), or a
  // message that names the place, with the position it is at.
  function Failure(kind, position, message) {
    this.kind = kind;
    this.position = position;
    this.message = message;
  }

  function fail(kind, position, message) {
    throw new Failure(kind, position, message);
  }

  function isSpace(char) {
    return char === " " || char === "\t" || char === "\n" || char === "\r";
  }

  function isDigit(char) {
    return char !== undefined && char >= "0" && char <= "9";
  }

  function isHex(char) {
    return char !== undefined && builtins.test(/^[0-9a-fA-F]$/, char);
  }

  function parseText(text) {
    const len = text.length;
    let at = 0;

    function skip() {
      while (at < len && isSpace(text[at])) at++;
    }

    function atPlace(message) {
      return new Failure("place", at, message);
    }

    function literal(word) {
      for (let i = 0; i < word.length; i++) {
        if (at + i >= len) fail("end", at + i);
        if (text[at + i] !== word[i]) fail("token", at + i);
      }
      at += word.length;
    }

    function string() {
      at++;
      while (true) {
        if (at >= len) fail("place", len, "Unterminated string");
        const char = text[at];
        if (char === '"') {
          at++;
          return;
        }
        if (char < " ") fail("place", at, "Bad control character in string literal");
        if (char === "\\") {
          at++;
          const escape = text[at];
          if (escape === undefined) fail("place", len, "Unterminated string");
          if (escape === "u") {
            for (let i = 1; i <= 4; i++) {
              if (!isHex(text[at + i])) fail("place", at + i, "Bad Unicode escape");
            }
            at += 5;
          } else if (builtins.indexOf('"\\/bfnrt', escape) === -1) {
            fail("place", at, "Bad escaped character");
          } else {
            at++;
          }
          continue;
        }
        at++;
      }
    }

    function number() {
      if (text[at] === "-") {
        at++;
        if (!isDigit(text[at])) fail("place", at, "No number after minus sign");
      }
      if (text[at] === "0") {
        at++;
        if (isDigit(text[at])) fail("place", at, "Unexpected number");
      } else {
        while (isDigit(text[at])) at++;
      }
      if (text[at] === ".") {
        at++;
        if (!isDigit(text[at])) fail("place", at, "Unterminated fractional number");
        while (isDigit(text[at])) at++;
      }
      if (text[at] === "e" || text[at] === "E") {
        at++;
        if (text[at] === "+" || text[at] === "-") at++;
        if (!isDigit(text[at])) fail("place", at, "Exponent part is missing a number");
        while (isDigit(text[at])) at++;
      }
    }

    // A property name and the colon after it.
    function key() {
      string();
      skip();
      if (text[at] !== ":") throw atPlace("Expected ':' after property name");
      at++;
    }

    // Walks the text with a stack of the open objects and arrays instead of calling itself,
    // so the depth of the text does not matter.
    const open = [];
    let wanted = true;
    while (true) {
      if (wanted) {
        skip();
        if (at >= len) fail("end", at);
        const char = text[at];
        if (char === "{") {
          at++;
          skip();
          if (text[at] !== "}") {
            if (text[at] !== '"') throw atPlace("Expected property name or '}'");
            builtins.push(open, "{");
            key();
            continue;
          }
          at++;
        } else if (char === "[") {
          at++;
          skip();
          if (text[at] !== "]") {
            builtins.push(open, "[");
            continue;
          }
          at++;
        } else if (char === '"') string();
        else if (char === "-" || isDigit(char)) number();
        else if (char === "t") literal("true");
        else if (char === "f") literal("false");
        else if (char === "n") literal("null");
        else fail("token", at);
      }
      // A value is complete: close what ends here, or go on to the next one.
      wanted = false;
      while (open.length > 0) {
        skip();
        const inObject = open[open.length - 1] === "{";
        if (text[at] === (inObject ? "}" : "]")) {
          at++;
          builtins.pop(open);
          continue;
        }
        if (text[at] !== ",") throw atPlace(inObject ? "Expected ',' or '}' after property value" : "Expected ',' or ']' after array element");
        at++;
        if (inObject) {
          skip();
          if (text[at] !== '"') throw atPlace("Expected double-quoted property name");
          key();
        }
        wanted = true;
        break;
      }
      if (!wanted) break;
    }
    skip();
    if (at < len) throw atPlace("Unexpected non-whitespace character after JSON");
  }

  // The position as Node writes it: the offset, then the line and column.
  function located(prefix, text, position) {
    let line = 1;
    let lineStart = 0;
    for (let i = 0; i < position; i++) {
      if (text[i] === "\n") {
        line++;
        lineStart = i + 1;
      }
    }
    // The end-of-text message reads "after JSON"; the others name JSON before the position.
    const named = builtins.indexOf(prefix, "after JSON") !== -1 ? prefix : prefix + " in JSON";
    return named + " at position " + position + " (line " + line + " column " + (position - lineStart + 1) + ")";
  }

  // What the engine's parser would not accept, in Node's words.
  function messageFor(text, failure) {
    if (failure.kind === "end") return "Unexpected end of JSON input";
    if (failure.kind === "place") return located(failure.message, text, failure.position);
    if (builtins.indexOfIn(SPECIAL, text) !== -1) return '"' + text + '" is not valid JSON';
    const token = text[failure.position];
    if (text.length < LONG) return "Unexpected token '" + token + "', \"" + text + '" is not valid JSON';
    const start = builtins.max(0, failure.position - CONTEXT);
    const end = builtins.min(text.length, failure.position + CONTEXT);
    const before = start > 0 ? "..." : "";
    const after = end < text.length ? "..." : "";
    return "Unexpected token '" + token + "', " + before + '"' + builtins.slice(text, start, end) + '"' + after + " is not valid JSON";
  }

  // The source text of every primitive in valid JSON, laid out like the value it makes, so
  // a reviver can be told which text a number or string came from.
  function sourceTree(text) {
    const len = text.length;
    let at = 0;

    function skip() {
      while (at < len && isSpace(text[at])) at++;
    }

    function stringEnd() {
      at++;
      while (text[at] !== '"') at += text[at] === "\\" ? 2 : 1;
      at++;
    }

    function value() {
      skip();
      const char = text[at];
      if (char === "[") {
        const items = [];
        at++;
        skip();
        if (text[at] === "]") {
          at++;
          return { items };
        }
        while (true) {
          builtins.push(items, value());
          skip();
          at++;
          if (text[at - 1] === "]") return { items };
        }
      }
      if (char === "{") {
        const map = builtins.objectCreate(null);
        at++;
        skip();
        if (text[at] === "}") {
          at++;
          return { map };
        }
        while (true) {
          skip();
          const from = at;
          stringEnd();
          const key = builtins.apply(original, undefined, [builtins.slice(text, from, at)]);
          skip();
          at++;
          map[key] = value();
          skip();
          at++;
          if (text[at - 1] === "}") return { map };
        }
      }
      const from = at;
      if (char === '"') stringEnd();
      else while (at < len && builtins.indexOf(",]} \t\n\r", text[at]) === -1) at++;
      const source = builtins.slice(text, from, at);
      return { value: builtins.apply(original, undefined, [source]), source };
    }

    return value();
  }

  // The reviver walk of the specification, with the third argument Node passes: an object
  // that names the source text of a primitive the reviver has not changed.
  function revive(holder, key, tree, reviver) {
    const current = holder[key];
    const context = {};
    if (current !== null && typeof current === "object") {
      const names = builtins.isArray(current) ? null : builtins.keys(current);
      const count = names === null ? current.length : names.length;
      const children = tree === undefined ? undefined : names === null ? tree.items : tree.map;
      for (let i = 0; i < count; i++) {
        const name = names === null ? builtins.string(i) : names[i];
        const child = revive(current, name, children === undefined ? undefined : children[name], reviver);
        if (child === undefined) builtins.deleteProperty(current, name);
        else builtins.defineProperty(current, name, { value: child, writable: true, enumerable: true, configurable: true });
      }
    } else if (tree !== undefined && tree.source !== undefined && builtins.is(tree.value, current)) {
      context.source = tree.source;
    }
    return builtins.apply(reviver, holder, [key, current, context]);
  }

  function parse(text, reviver) {
    const source = builtins.string(text);
    try {
      if (typeof reviver !== "function") return builtins.apply(original, this, [source, reviver]);
      const parsed = builtins.apply(original, this, [source]);
      return revive({ "": parsed }, "", sourceTree(source), reviver);
    } catch (error) {
      // The engine runs out of stack on a text nested too deep, where Node reads on to the mistake.
      if (!builtins.isInstance(error, builtins.SyntaxError) && !builtins.isInstance(error, builtins.RangeError)) throw error;
      let failure = null;
      try {
        parseText(source);
      } catch (found) {
        if (!(found instanceof Failure)) throw found;
        failure = found;
      }
      if (failure === null) throw error;
      throw new SyntaxError(messageFor(source, failure));
    }
  }

  builtins.defineProperty(parse, "name", { value: "parse", configurable: true });
  builtins.defineProperty(parse, "length", { value: 2, configurable: true });
  return { parse };
})
