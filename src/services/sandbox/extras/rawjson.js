// JSON.rawJSON and JSON.isRawJSON, for the guest, and the part of JSON.stringify that writes
// a raw value as it is. The engine has none of the three. A raw value is a frozen object with
// no prototype and one property, rawJSON; stringify swaps each one for a marker the engine
// writes as a string and puts the raw text in its place afterwards. Evaluated the first time
// one of the two functions is called, and only from then on does JSON.stringify do any of this
// work; see lazyMethods in guest.js.
(function (register, seeds, host, builtins) {
  "use strict";

  const raw = new builtins.SafeWeakMap();
  const nativeParse = JSON.parse;
  const marker = "@raw" + seeds[0] + "." + seeds[1] + ":";
  const LONG = 21;

  function isSpace(char) {
    return char === " " || char === "\t" || char === "\n" || char === "\r";
  }

  function rawJSON(text) {
    const source = `${text}`;
    if (source === "" || isSpace(source[source.length - 1])) throw new builtins.SyntaxError("Invalid value for JSON.rawJSON");
    const first = source[0];
    if (isSpace(first) || first === "{" || first === "[") {
      const shown = source.length < LONG ? '"' + source + '"' : '"' + source.slice(0, 10) + '"...';
      throw new builtins.SyntaxError("Unexpected token '" + first + "', " + shown + " is not valid JSON");
    }
    nativeParse(source);
    const value = builtins.setPrototypeOf({}, null);
    value.rawJSON = source;
    builtins.freeze(value);
    raw.set(value, true);
    return value;
  }

  function isRawJSON(value) {
    return typeof value === "object" && value !== null && raw.has(value);
  }

  // JSON.stringify with the raw values written in. The replacer is called first on every value, as the engine would, and
  // a list of names stands in for the function the engine would build from it.
  function stringify(engine, self, args) {
    const replacer = args[1];
    const tokens = [];
    let allowed;
    if (builtins.isArray(replacer)) {
      allowed = new builtins.SafeSet();
      for (let i = 0; i < replacer.length; i++) {
        const item = replacer[i];
        if (typeof item === "string" || typeof item === "number" || item instanceof String || item instanceof Number) allowed.add(String(item));
      }
    }
    const wrapped = function (key, value) {
      let result = value;
      if (typeof replacer === "function") result = builtins.apply(replacer, this, [key, value]);
      else if (allowed !== undefined && key !== "" && !builtins.isArray(this) && !allowed.has(key)) return undefined;
      if (typeof result === "object" && result !== null && raw.has(result)) {
        tokens[tokens.length] = result.rawJSON;
        return marker + (tokens.length - 1);
      }
      return result;
    };
    const text = builtins.apply(engine, self, [args[0], wrapped, args[2]]);
    if (tokens.length === 0 || typeof text !== "string") return text;
    return text.split('"' + marker).map((piece, at) => {
      if (at === 0) return piece;
      const end = piece.indexOf('"');
      return tokens[builtins.number(piece.slice(0, end))] + piece.slice(end + 1);
    }).join("");
  }

  builtins.rawJsonStringify = stringify;
  return { rawJSON, isRawJSON };
})
