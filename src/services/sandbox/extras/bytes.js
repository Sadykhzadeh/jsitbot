// The base64 and hex methods of Uint8Array, for the guest. Evaluated the first time
// a program calls one of them; see lazyMethods in guest.js. Returns the methods by
// name. Each one follows the Uint8Array base64 and hex proposal, with the messages
// Node 26 gives.
(function (register, seed, host, builtins) {
  "use strict";

  const STANDARD = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const URL_SAFE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const SPACE = " \t\n\f\r";
  const HEX = "0123456789abcdef";

  function typeError(message, code) {
    const error = new builtins.TypeError(message);
    if (code !== undefined) error.code = code;
    return error;
  }

  function syntaxError(message) {
    return new SyntaxError(message);
  }

  function isSpace(char) {
    return builtins.indexOf(SPACE, char) !== -1;
  }

  function isDetached(array) {
    return array.buffer.detached;
  }

  // How V8 names a receiver it refuses: a primitive as itself, a function by its source,
  // an array, date, regular expression or object without a class as its tag, and any other
  // object as #<Class>. A typed array of another kind reads undefined there.
  function receiverText(value) {
    if (typeof value === "function") return builtins.functionText(value);
    if (typeof value !== "object" || value === null) return builtins.string(value);
    if (builtins.typedArrayName(value) !== undefined) return "undefined";
    const name = builtins.constructorName(value);
    if (name === null || builtins.isArray(value) || builtins.hasSlots(value, "[object Date]") || builtins.hasSlots(value, "[object RegExp]")) {
      try {
        return builtins.tag(value);
      } catch (ignored) {
        return "[object Object]";
      }
    }
    return "#<" + name + ">";
  }

  function checkReceiver(array, method) {
    if (!builtins.hasSlots(array, "[object Uint8Array]")) {
      throw typeError("Method Uint8Array.prototype." + method + " called on incompatible receiver " + receiverText(array));
    }
    if (isDetached(array)) {
      throw typeError("Cannot perform Uint8Array.prototype." + method + " on a detached or out-of-bounds ArrayBuffer");
    }
  }

  // The options object of a base64 method: undefined is the defaults, and anything
  // that is not an object is refused, as Node refuses it.
  function readOptions(options) {
    if (options === undefined) return {};
    if (options === null || (typeof options !== "object" && typeof options !== "function")) {
      throw typeError("invalid_argument");
    }
    return options;
  }

  function alphabetOption(options) {
    const alphabet = options.alphabet === undefined ? "base64" : options.alphabet;
    if (alphabet === "base64") return STANDARD;
    if (alphabet === "base64url") return URL_SAFE;
    throw typeError("invalid option " + builtins.string(alphabet));
  }

  function lastChunkOption(options) {
    const handling = options.lastChunkHandling === undefined ? "loose" : options.lastChunkHandling;
    if (handling === "loose" || handling === "strict" || handling === "stop-before-partial") return handling;
    throw typeError("invalid option " + builtins.string(handling));
  }

  // Decodes base64 text into at most `limit` bytes, as the proposal's FromBase64 does.
  // Returns the bytes, how many characters of the text they came from and, for text
  // that is not base64, the error: the bytes ahead of it still count. A chunk that
  // does not fit in the room left is not decoded, and nothing after it is read. As in
  // Node, that is known only once the chunk has been read, so what is wrong with the
  // chunk after a full array is still an error.
  function decodeBase64(text, options, limit) {
    const table = alphabetOption(options);
    const handling = lastChunkOption(options);
    const bytes = [];
    let read = 0;
    let bits = 0;
    let size = 0;
    if (limit === 0) return { bytes, read };

    const SINGLE = "The base64 input terminates with a single character, excluding padding (=).";
    const INVALID = "Found a character that cannot be part of a valid base64 string.";
    const failed = (message) => ({ bytes, read, error: syntaxError(message) });
    const skipSpaces = (index) => {
      while (index < text.length && isSpace(text[index])) index++;
      return index;
    };
    // Adds the one to three bytes a chunk of two to four characters stands for. Returns
    // "padding" for strict padding with bits left over, and "full" when they do not fit.
    const flush = () => {
      const count = size - 1;
      const whole = bits * 64 ** (4 - size);
      if (handling === "strict" && size < 4 && whole % 256 ** (3 - count) !== 0) return "padding";
      if (bytes.length + count > limit) return "full";
      for (let b = 0; b < count; b++) bytes[bytes.length] = builtins.floor(whole / 256 ** (2 - b)) % 256;
      return undefined;
    };

    for (let index = 0; ; ) {
      index = skipSpaces(index);
      if (index === text.length) {
        if (size > 0) {
          if (handling === "stop-before-partial") return { bytes, read };
          if (handling === "strict" || size === 1) return failed(SINGLE);
          if (flush() === "full") return { bytes, read };
        }
        return { bytes, read: text.length };
      }

      const char = text[index++];
      if (char === "=") {
        if (size < 2) {
          // Node names the lone character only when nothing but padding follows it.
          while (index < text.length && (text[index] === "=" || isSpace(text[index]))) index++;
          return failed(size === 1 && index === text.length ? SINGLE : INVALID);
        }
        index = skipSpaces(index);
        if (size === 2) {
          if (index === text.length) {
            if (handling === "stop-before-partial") return { bytes, read };
            return failed(handling === "strict" ? SINGLE : INVALID);
          }
          if (text[index] === "=") index = skipSpaces(index + 1);
          else return failed(INVALID);
        }
        if (index < text.length) return failed(INVALID);
        const stopped = flush();
        if (stopped === "padding") return failed("The base64 input terminates with non-zero padding bits.");
        return { bytes, read: stopped === "full" ? read : text.length };
      }

      const value = builtins.indexOf(table, char);
      if (value === -1) return failed(INVALID);
      bits = bits * 64 + value;
      size++;
      if (size === 4) {
        if (flush() === "full") return { bytes, read };
        bits = 0;
        size = 0;
        read = index;
      }
    }
  }

  // Decodes hex text, two characters a byte, into at most `limit` bytes. Like the
  // base64 decoder it stops, without reading further, when the array is full, and
  // hands back the bytes ahead of an error along with it.
  function decodeHex(text, limit) {
    const message = "Input string must contain hex characters in even length";
    if (text.length % 2 !== 0) throw syntaxError(message);
    const bytes = [];
    let read = 0;
    for (let i = 0; i < text.length && bytes.length < limit; i += 2) {
      const high = builtins.indexOf(HEX, builtins.toLowerCase(text[i]));
      const low = builtins.indexOf(HEX, builtins.toLowerCase(text[i + 1]));
      if (high === -1 || low === -1) return { bytes, read, error: syntaxError(message) };
      bytes[bytes.length] = high * 16 + low;
      read = i + 2;
    }
    return { bytes, read };
  }

  // Writes what was decoded into the array, and then throws if the text went wrong.
  function store(array, decoded) {
    for (let i = 0; i < decoded.bytes.length; i++) array[i] = decoded.bytes[i];
    if (decoded.error !== undefined) throw decoded.error;
    return { read: decoded.read, written: decoded.bytes.length };
  }

  // The bytes of the whole of a text, or its error.
  function whole(decoded) {
    if (decoded.error !== undefined) throw decoded.error;
    return new builtins.Uint8Array(decoded.bytes);
  }

  function requireString(value) {
    if (typeof value !== "string") throw typeError("input argument must be a string");
    return value;
  }

  // The options have a default so that each method has the length Node gives it.
  function fromBase64(string, options = undefined) {
    const text = requireString(string);
    return whole(decodeBase64(text, readOptions(options), Infinity));
  }

  function fromHex(string) {
    return whole(decodeHex(requireString(string), Infinity));
  }

  function toBase64(options = undefined) {
    checkReceiver(this, "toBase64");
    const settings = readOptions(options);
    const table = alphabetOption(settings);
    const omitPadding = Boolean(settings.omitPadding);
    let out = "";
    for (let i = 0; i < this.length; i += 3) {
      const count = builtins.min(3, this.length - i);
      const bits = (this[i] << 16) | ((count > 1 ? this[i + 1] : 0) << 8) | (count > 2 ? this[i + 2] : 0);
      for (let k = 0; k < 4; k++) {
        if (k <= count) {
          out += table[(bits >> (18 - 6 * k)) & 63];
        } else if (!omitPadding) {
          out += "=";
        }
      }
    }
    return out;
  }

  function toHex() {
    checkReceiver(this, "toHex");
    let out = "";
    for (let i = 0; i < this.length; i++) {
      out += HEX[this[i] >> 4] + HEX[this[i] & 15];
    }
    return out;
  }

  function setFromBase64(string, options = undefined) {
    checkReceiver(this, "setFromBase64");
    const text = requireString(string);
    return store(this, decodeBase64(text, readOptions(options), this.length));
  }

  function setFromHex(string) {
    checkReceiver(this, "setFromHex");
    return store(this, decodeHex(requireString(string), this.length));
  }

  return { fromBase64, fromHex, toBase64, toHex, setFromBase64, setFromHex };
})
