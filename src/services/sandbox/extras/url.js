// URL and URLSearchParams, for the guest. Evaluated the first time the code asks
// for one of them; see lazyGlobals in guest.js. The parser follows the WHATWG
// basic URL parser: special schemes, relative references against a base, dot
// segments, percent-encoding per component, IPv4 and IPv6 hosts, and host names
// in ASCII with non-ASCII labels written as punycode. The mapping of
// internationalised names is limited to compatibility normalisation, lower case,
// the dropped (ignored) characters
// and the ideographic full stops.
(function (register, seed, host, builtins) {
  "use strict";

  const SPECIAL_PORTS = { http: "80", https: "443", ws: "80", wss: "443", ftp: "21", file: "" };

  function isSpecial(scheme) {
    return builtins.hasOwn(SPECIAL_PORTS, scheme);
  }

  function invalidUrl(input, base) {
    const error = new builtins.TypeError("Invalid URL");
    error.code = "ERR_INVALID_URL";
    error.input = builtins.toWellFormed(asText(input));
    if (base !== undefined) error.base = builtins.toWellFormed(asText(base));
    return error;
  }

  // An error of the kind Node throws, with the code it sets on it.
  function nodeError(code, message) {
    const error = new builtins.TypeError(message);
    error.code = code;
    return error;
  }

  function missingArgument(names) {
    return nodeError("ERR_MISSING_ARGS", names.length === 1 ? 'The "' + names[0] + '" argument must be specified' : 'The "' + names[0] + '" and "' + names[1] + '" arguments must be specified');
  }

  // The text of a value a program gave, which a symbol cannot turn into.
  function asText(value) {
    if (typeof value === "symbol") throw new builtins.TypeError("Cannot convert a Symbol value to a string");
    return builtins.string(value);
  }

  // What Node says about the value it refused, as in "Received type string ('x')".
  function describe(value) {
    if (value === undefined || value === null) return builtins.string(value);
    if (typeof value === "object") {
      const name = value.constructor && value.constructor.name;
      return "an instance of " + (name ? name : "Object");
    }
    if (typeof value === "string") return "type string ('" + (value.length > 25 ? builtins.slice(value, 0, 25) + "..." : value) + "')";
    return "type " + typeof value + " (" + (value === 0 && 1 / value < 0 ? "-0" : builtins.string(value)) + (typeof value === "bigint" ? "n" : "") + ")";
  }

  function hex(code) {
    return "%" + (code < 16 ? "0" : "") + builtins.toUpperCase(builtins.numberToString(code, 16));
  }

  // Percent-encodes the characters that are outside printable ASCII, plus the
  // characters of `set`. A "%" already in the text is left alone.
  const SAFE_PATTERNS = new builtins.SafeMap();

  function pct(text, set) {
    let pattern = builtins.mapGet(SAFE_PATTERNS, set);
    if (pattern === undefined) {
      pattern = new builtins.RegExp("[\\u0000-\\u0020\\u007f-\\uffff" + builtins.replace(set, /[\\\]\[^-]/g, "\\$&") + "]");
      builtins.mapSet(SAFE_PATTERNS, set, pattern);
    }
    if (!builtins.test(pattern, text)) return text;
    let out = "";
    for (let at = 0; at < text.length; ) {
      const char = builtins.fromCodePoint(builtins.codePointAt(text, at));
      at += char.length;
      const code = builtins.codePointAt(char, 0);
      if (code >= 0x20 && code < 0x7f && builtins.indexOf(set, char) === -1) {
        out += char;
      } else if (code < 0x80) {
        out += hex(code);
      } else {
        out += builtins.encodeURIComponent(char);
      }
    }
    return out;
  }

  const FRAGMENT_SET = ' "<>`';
  const QUERY_SET = ' "#<>';
  const SPECIAL_QUERY_SET = ' "#<>\'';
  const PATH_SET = ' "#<>?`{}^';
  const USERINFO_SET = ' "#<>?`{}/:;=@[\\]^|';

  const isAlpha = (c) => c !== undefined && builtins.test(/^[a-zA-Z]$/, c);
  const isDigit = (c) => c !== undefined && builtins.test(/^[0-9]$/, c);
  const isHex = (c) => c !== undefined && builtins.test(/^[0-9a-fA-F]$/, c);
  const isWindowsDriveLetter = (text) => text.length === 2 && isAlpha(text[0]) && (text[1] === ":" || text[1] === "|");
  const isNormalizedDriveLetter = (text) => text.length === 2 && isAlpha(text[0]) && text[1] === ":";

  // The path segments of a parsed URL, which keeps its path as one string.
  function segmentsOf(record) {
    return record.path === "" ? [] : builtins.split(builtins.slice(record.path, 1), "/");
  }

  function startsWithDriveLetter(text, from) {
    if (text.length - from < 2 || !isAlpha(text[from]) || (text[from + 1] !== ":" && text[from + 1] !== "|")) return false;
    if (text.length - from === 2) return true;
    const third = text[from + 2];
    return third === "/" || third === "\\" || third === "?" || third === "#";
  }

  function isSingleDot(text) {
    return text === "." || (text[0] === "%" && builtins.toLowerCase(text) === "%2e");
  }

  function isDoubleDot(text) {
    if (text[0] !== "." && text[0] !== "%") return false;
    const lower = builtins.toLowerCase(text);
    return lower === ".." || lower === ".%2e" || lower === "%2e." || lower === "%2e%2e";
  }

  function shortenPath(url) {
    if (url.scheme === "file" && url.path.length === 1 && isNormalizedDriveLetter(url.path[0])) return;
    builtins.pop(url.path);
  }

  // Decodes a run of %XX escapes as UTF-8. Bytes that do not form a character
  // become U+FFFD, one for each invalid sequence, as the Encoding Standard says.
  function decodeRun(run) {
    try {
      return builtins.decodeURIComponent(run);
    } catch (error) {
      const bytes = builtins.map(builtins.match(run, /%[0-9a-fA-F]{2}/g), (escape) => builtins.parseInteger(builtins.slice(escape, 1), 16));
      return host.extra("encoding").decodeUtf8(builtins.typedArrayFrom(bytes));
    }
  }

  // Decodes the %XX escapes of a host name.
  function percentDecode(text) {
    return builtins.replace(text, /(?:%[0-9a-fA-F]{2})+/g, decodeRun);
  }

  // RFC 3492, for a label that is not ASCII.
  function punycode(input) {
    const base = 36;
    const tMin = 1;
    const tMax = 26;
    const skew = 38;
    const damp = 700;
    const codes = builtins.map(builtins.characters(input), (char) => builtins.codePointAt(char, 0));
    let n = 128;
    let delta = 0;
    let bias = 72;
    let output = builtins.join(builtins.map(builtins.filter(codes, (code) => code < 0x80), (code) => builtins.fromCharCode(code)), "");
    const basicCount = output.length;
    let handled = basicCount;
    if (basicCount > 0) output += "-";

    const digit = (value) => builtins.fromCharCode(value + 22 + 75 * (value < 26));
    const threshold = (k, current) => (k <= current ? tMin : k >= current + tMax ? tMax : k - current);
    const adapt = (change, count, first) => {
      let d = first ? builtins.floor(change / damp) : builtins.floor(change / 2);
      d += builtins.floor(d / count);
      let k = 0;
      while (d > builtins.floor(((base - tMin) * tMax) / 2)) {
        d = builtins.floor(d / (base - tMin));
        k += base;
      }
      return k + builtins.floor(((base - tMin + 1) * d) / (d + skew));
    };

    while (handled < codes.length) {
      let next = Infinity;
      for (let i = 0; i < codes.length; i++) if (codes[i] >= n && codes[i] < next) next = codes[i];
      delta += (next - n) * (handled + 1);
      n = next;
      for (let c = 0; c < codes.length; c++) {
        const code = codes[c];
        if (code < n) delta++;
        if (code === n) {
          let q = delta;
          for (let k = base; ; k += base) {
            const t = threshold(k, bias);
            if (q < t) break;
            output += digit(t + ((q - t) % (base - t)));
            q = builtins.floor((q - t) / (base - t));
          }
          output += digit(q);
          bias = adapt(delta, handled + 1, handled === basicCount);
          delta = 0;
          handled++;
        }
      }
      delta++;
      n++;
    }
    return output;
  }

  // The code points the host-name mapping drops, as Node 26.13 drops them.
  const IGNORED_IN_HOST = /[\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b\u2060-\u2064\u206a-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\u{1bca0}-\u{1bca3}\u{1d173}-\u{1d17a}\u{e0100}-\u{e01ef}]/gu;

  // Compatibility normalisation and lower case, the ideographic full stops as dots,
  // and punycode for labels that are not ASCII.
  function domainToAscii(domain) {
    return builtins.join(
      builtins.map(
        builtins.split(builtins.replace(builtins.toLowerCase(builtins.normalize(builtins.replace(domain, /[。．｡]/g, "."), "NFKC")), IGNORED_IN_HOST, ""), "."),
        (label) => (builtins.test(/[^\x00-\x7f]/, label) ? "xn--" + punycode(label) : label),
      ),
      ".",
    );
  }

  function parseIPv4Number(text) {
    if (text === "") return null;
    let radix = 10;
    let digits = text;
    if (digits.length >= 2 && (builtins.startsWith(digits, "0x") || builtins.startsWith(digits, "0X"))) {
      digits = builtins.slice(digits, 2);
      radix = 16;
    } else if (digits.length >= 2 && builtins.startsWith(digits, "0")) {
      digits = builtins.slice(digits, 1);
      radix = 8;
    }
    if (digits === "") return 0;
    const valid = radix === 10 ? /^[0-9]+$/ : radix === 16 ? /^[0-9a-fA-F]+$/ : /^[0-7]+$/;
    return builtins.test(valid, digits) ? builtins.parseInteger(digits, radix) : null;
  }

  function endsInNumber(host) {
    const parts = builtins.split(host, ".");
    if (parts[parts.length - 1] === "") {
      if (parts.length === 1) return false;
      builtins.pop(parts);
    }
    const last = parts[parts.length - 1];
    if (builtins.test(/^[0-9]+$/, last)) return true;
    return parseIPv4Number(last) !== null;
  }

  function parseIPv4(host) {
    const parts = builtins.split(host, ".");
    if (parts[parts.length - 1] === "" && parts.length > 1) builtins.pop(parts);
    if (parts.length > 4) return null;
    const numbers = [];
    for (let i = 0; i < parts.length; i++) {
      const value = parseIPv4Number(parts[i]);
      if (value === null) return null;
      builtins.push(numbers, value);
    }
    for (let i = 0; i < numbers.length - 1; i++) if (numbers[i] > 255) return null;
    if (numbers[numbers.length - 1] >= 256 ** (5 - numbers.length)) return null;
    let address = numbers[numbers.length - 1];
    for (let i = 0; i < numbers.length - 1; i++) address += numbers[i] * 256 ** (3 - i);
    const octets = [];
    for (let i = 0; i < 4; i++) {
      builtins.unshift(octets, address % 256);
      address = builtins.floor(address / 256);
    }
    return builtins.join(octets, ".");
  }

  function parseIPv6(input) {
    const address = [0, 0, 0, 0, 0, 0, 0, 0];
    let pieceIndex = 0;
    let compress = null;
    let p = 0;

    if (input[0] === ":") {
      if (input[1] !== ":") return null;
      p += 2;
      pieceIndex++;
      compress = pieceIndex;
    }
    while (p < input.length) {
      if (pieceIndex === 8) return null;
      if (input[p] === ":") {
        if (compress !== null) return null;
        p++;
        pieceIndex++;
        compress = pieceIndex;
        continue;
      }
      let value = 0;
      let length = 0;
      while (length < 4 && isHex(input[p])) {
        value = value * 16 + builtins.parseInteger(input[p], 16);
        p++;
        length++;
      }
      if (input[p] === ".") {
        if (length === 0) return null;
        p -= length;
        if (pieceIndex > 6) return null;
        let numbersSeen = 0;
        while (p < input.length) {
          let piece = null;
          if (numbersSeen > 0) {
            if (input[p] === "." && numbersSeen < 4) p++;
            else return null;
          }
          if (!isDigit(input[p])) return null;
          while (isDigit(input[p])) {
            const digit = builtins.parseInteger(input[p], 10);
            if (piece === null) piece = digit;
            else if (piece === 0) return null;
            else piece = piece * 10 + digit;
            if (piece > 255) return null;
            p++;
          }
          address[pieceIndex] = address[pieceIndex] * 0x100 + piece;
          numbersSeen++;
          if (numbersSeen === 2 || numbersSeen === 4) pieceIndex++;
        }
        if (numbersSeen !== 4) return null;
        break;
      } else if (input[p] === ":") {
        p++;
        if (p >= input.length) return null;
      } else if (p < input.length) {
        return null;
      }
      address[pieceIndex] = value;
      pieceIndex++;
    }
    if (compress !== null) {
      let swaps = pieceIndex - compress;
      pieceIndex = 7;
      while (pieceIndex !== 0 && swaps > 0) {
        const other = compress + swaps - 1;
        const kept = address[pieceIndex];
        address[pieceIndex] = address[other];
        address[other] = kept;
        pieceIndex--;
        swaps--;
      }
    } else if (pieceIndex !== 8) {
      return null;
    }

    let bestStart = -1;
    let bestLength = 0;
    for (let i = 0; i < 8; ) {
      if (address[i] !== 0) {
        i++;
        continue;
      }
      let j = i;
      while (j < 8 && address[j] === 0) j++;
      if (j - i > bestLength && j - i > 1) {
        bestStart = i;
        bestLength = j - i;
      }
      i = j;
    }
    let out = "";
    let skipping = false;
    for (let i = 0; i < 8; i++) {
      if (skipping && address[i] === 0) continue;
      skipping = false;
      if (bestStart === i) {
        out += i === 0 ? "::" : ":";
        skipping = true;
        continue;
      }
      out += builtins.numberToString(address[i], 16);
      if (i !== 7) out += ":";
    }
    return out;
  }

  const FORBIDDEN_HOST = /[\u0000\t\n\r #\/:<>?@\[\\\]^|]/;
  const FORBIDDEN_DOMAIN = /[\u0000-\u001f #%\/:<>?@\[\\\]^|\u007f]/;

  // The host of a URL as it is written in the serialised form, or null when the text is not a host.
  function parseHost(input, opaque) {
    if (builtins.startsWith(input, "[")) {
      if (!builtins.endsWith(input, "]")) return null;
      const address = parseIPv6(builtins.slice(input, 1, -1));
      return address === null ? null : "[" + address + "]";
    }
    if (opaque) return builtins.test(FORBIDDEN_HOST, input) ? null : pct(input, "");

    const domain = percentDecode(input);
    if (builtins.indexOf(domain, "�") !== -1) return null;
    const ascii = builtins.test(/^[a-zA-Z0-9.-]+$/, domain) ? builtins.toLowerCase(domain) : domainToAscii(domain);
    if (ascii === "" || builtins.test(FORBIDDEN_DOMAIN, ascii)) return null;
    if (endsInNumber(ascii)) return parseIPv4(ascii);
    return ascii;
  }

  // The path a pathname setter gives a URL, serialised as the parser keeps it.
  function pathOf(text, special, scheme) {
    const body = builtins.replace(text, /[\t\n\r]/g, "");
    if (!special && body === "") return "";
    const parts = builtins.split(special ? builtins.replace(body, /\\/g, "/") : body, "/");
    if (parts[0] === "" && parts.length > 1) builtins.shift(parts);
    const segments = [];
    builtins.forEach(parts, (part, index) => {
      const last = index === parts.length - 1;
      if (isDoubleDot(part)) {
        if (!(scheme === "file" && segments.length === 1 && isNormalizedDriveLetter(segments[0]))) builtins.pop(segments);
        if (last) builtins.push(segments, "");
      } else if (isSingleDot(part)) {
        if (last) builtins.push(segments, "");
      } else {
        const drive = scheme === "file" && segments.length === 0 && isWindowsDriveLetter(part);
        builtins.push(segments, drive ? part[0] + ":" : pct(part, PATH_SET));
      }
    });
    return builtins.join(builtins.map(segments, (segment) => "/" + segment), "");
  }

  // Runs of characters that no state treats one by one, so that a long host or path
  // is read in a few steps. Each one is sticky and matches from the position it is given.
  const RUN_AUTHORITY = /[^@\/?#]*/y;
  const RUN_AUTHORITY_SPECIAL = /[^@\/?#\\]*/y;
  const RUN_HOST = /[^:\/?#\\\[\]]*/y;
  const RUN_PORT = /[0-9]*/y;
  const RUN_PATH = /[^\/?#]*/y;
  const RUN_PATH_SPECIAL = /[^\/\\?#]*/y;
  const RUN_OPAQUE = /[^?#]*/y;
  const RUN_QUERY = /[^#]*/y;
  const RUN_FILE_HOST = /[^\/\\?#]*/y;

  // The end of the run that `run` matches at `from`, and at least one character on.
  function runEnd(run, text, from) {
    run.lastIndex = from;
    builtins.exec(run, text);
    return builtins.max(run.lastIndex, from + 1);
  }

  // The states of the basic URL parser, as numbers: a switch on strings is slow in the engine.
  const ST_SCHEME_START = 0,
    ST_SCHEME = 1,
    ST_NO_SCHEME = 2,
    ST_SPECIAL_RELATIVE_OR_AUTHORITY = 3,
    ST_PATH_OR_AUTHORITY = 4,
    ST_RELATIVE = 5,
    ST_RELATIVE_SLASH = 6,
    ST_SPECIAL_AUTHORITY_SLASHES = 7,
    ST_SPECIAL_AUTHORITY_IGNORE_SLASHES = 8,
    ST_AUTHORITY = 9,
    ST_HOST = 10,
    ST_PORT = 11,
    ST_FILE = 12,
    ST_FILE_SLASH = 13,
    ST_FILE_HOST = 14,
    ST_PATH_START = 15,
    ST_PATH = 16,
    ST_OPAQUE_PATH = 17,
    ST_QUERY = 18,
    ST_FRAGMENT = 19;

  // The basic URL parser. Returns the record of the URL, or null when the input is not a URL.
  function parse(input, base) {
    const raw = builtins.toWellFormed(asText(input));
    let start = 0;
    let end = raw.length;
    while (start < end && builtins.charCodeAt(raw, start) <= 0x20) start++;
    while (end > start && builtins.charCodeAt(raw, end - 1) <= 0x20) end--;
    const text = builtins.replace(builtins.slice(raw, start, end), /[\t\n\r]/g, "");
    const url = {
      scheme: "", username: "", password: "", host: null, port: "", path: [], opaque: false, query: null, fragment: null,
    };
    let state = ST_SCHEME_START;
    let buffer = "";
    let atSignSeen = false;
    let passwordSeen = false;
    let insideBrackets = false;

    let special = false;
    for (let p = 0; ; ) {
      const c = text[p];
      const ends = c === undefined || c === "/" || c === "?" || c === "#" || (special && c === "\\");

      switch (state) {
        case ST_SCHEME_START:
          if (isAlpha(c)) {
            buffer += builtins.toLowerCase(c);
            state = ST_SCHEME;
          } else {
            state = ST_NO_SCHEME;
            p--;
          }
          break;

        case ST_SCHEME:
          if (c !== undefined && builtins.test(/^[a-zA-Z0-9+\-.]$/, c)) {
            buffer += builtins.toLowerCase(c);
          } else if (c === ":") {
            url.scheme = buffer;
            special = isSpecial(url.scheme);
            buffer = "";
            if (url.scheme === "file") {
              state = ST_FILE;
            } else if (isSpecial(url.scheme) && base && base.scheme === url.scheme) {
              state = ST_SPECIAL_RELATIVE_OR_AUTHORITY;
            } else if (isSpecial(url.scheme)) {
              state = ST_SPECIAL_AUTHORITY_SLASHES;
            } else if (text[p + 1] === "/") {
              state = ST_PATH_OR_AUTHORITY;
              p++;
            } else {
              url.opaque = true;
              url.path = "";
              state = ST_OPAQUE_PATH;
            }
          } else {
            buffer = "";
            state = ST_NO_SCHEME;
            p = -1;
          }
          break;

        case ST_NO_SCHEME:
          if (!base || (base.opaque && c !== "#")) return null;
          if (base.opaque) {
            url.scheme = base.scheme;
            special = isSpecial(url.scheme);
            url.opaque = true;
            url.path = base.path;
            url.query = base.query;
            url.fragment = "";
            state = ST_FRAGMENT;
          } else if (base.scheme !== "file") {
            state = ST_RELATIVE;
            p--;
          } else {
            state = ST_FILE;
            p--;
          }
          break;

        case ST_SPECIAL_RELATIVE_OR_AUTHORITY:
          if (c === "/" && text[p + 1] === "/") {
            state = ST_SPECIAL_AUTHORITY_IGNORE_SLASHES;
            p++;
          } else {
            state = ST_RELATIVE;
            p--;
          }
          break;

        case ST_PATH_OR_AUTHORITY:
          if (c === "/") {
            state = ST_AUTHORITY;
          } else {
            state = ST_PATH;
            p--;
          }
          break;

        case ST_RELATIVE:
          url.scheme = base.scheme;
          special = isSpecial(url.scheme);
          if (c === "/" || (special && c === "\\")) {
            state = ST_RELATIVE_SLASH;
          } else {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            url.path = segmentsOf(base);
            url.query = base.query;
            if (c === "?") {
              url.query = "";
              state = ST_QUERY;
            } else if (c === "#") {
              url.fragment = "";
              state = ST_FRAGMENT;
            } else if (c !== undefined) {
              url.query = null;
              shortenPath(url);
              state = ST_PATH;
              p--;
            }
          }
          break;

        case ST_RELATIVE_SLASH:
          if (special && (c === "/" || c === "\\")) {
            state = ST_SPECIAL_AUTHORITY_IGNORE_SLASHES;
          } else if (c === "/") {
            state = ST_AUTHORITY;
          } else {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            state = ST_PATH;
            p--;
          }
          break;

        case ST_SPECIAL_AUTHORITY_SLASHES:
          if (c === "/" && text[p + 1] === "/") p++;
          else p--;
          state = ST_SPECIAL_AUTHORITY_IGNORE_SLASHES;
          break;

        case ST_SPECIAL_AUTHORITY_IGNORE_SLASHES:
          if (c !== "/" && c !== "\\") {
            state = ST_AUTHORITY;
            p--;
          }
          break;

        case ST_AUTHORITY:
          if (c === "@") {
            if (atSignSeen) buffer = "%40" + buffer;
            atSignSeen = true;
            const colon = passwordSeen ? -1 : builtins.indexOf(buffer, ":");
            if (colon !== -1) {
              url.username += pct(builtins.slice(buffer, 0, colon), USERINFO_SET);
              url.password += pct(builtins.slice(buffer, colon + 1), USERINFO_SET);
              passwordSeen = true;
            } else if (passwordSeen) {
              url.password += pct(buffer, USERINFO_SET);
            } else {
              url.username += pct(buffer, USERINFO_SET);
            }
            buffer = "";
          } else if (ends) {
            if (atSignSeen && buffer === "") return null;
            p -= buffer.length + 1;
            buffer = "";
            state = ST_HOST;
          } else {
            const next = runEnd(special ? RUN_AUTHORITY_SPECIAL : RUN_AUTHORITY, text, p);
            buffer += builtins.slice(text, p, next);
            p = next - 1;
          }
          break;

        case ST_HOST:
          if (c === ":" && !insideBrackets) {
            if (buffer === "") return null;
            const host = parseHost(buffer, !special);
            if (host === null) return null;
            url.host = host;
            buffer = "";
            state = ST_PORT;
          } else if (ends) {
            p--;
            if (special && buffer === "") return null;
            const host = parseHost(buffer, !special);
            if (host === null) return null;
            url.host = host;
            buffer = "";
            state = ST_PATH_START;
          } else if (c === "[" || c === "]") {
            insideBrackets = c === "[";
            buffer += c;
          } else {
            const next = runEnd(RUN_HOST, text, p);
            buffer += builtins.slice(text, p, next);
            p = next - 1;
          }
          break;

        case ST_PORT:
          if (isDigit(c)) {
            const next = runEnd(RUN_PORT, text, p);
            buffer += builtins.slice(text, p, next);
            p = next - 1;
          } else if (ends) {
            if (buffer !== "") {
              const port = builtins.parseInteger(buffer, 10);
              if (port > 65535) return null;
              url.port = builtins.string(port) === SPECIAL_PORTS[url.scheme] ? "" : builtins.string(port);
              buffer = "";
            }
            state = ST_PATH_START;
            p--;
          } else {
            return null;
          }
          break;

        case ST_FILE:
          url.scheme = "file";
          special = true;
          url.host = "";
          if (c === "/" || c === "\\") {
            state = ST_FILE_SLASH;
          } else if (base && base.scheme === "file") {
            url.host = base.host;
            url.path = segmentsOf(base);
            url.query = base.query;
            if (c === "?") {
              url.query = "";
              state = ST_QUERY;
            } else if (c === "#") {
              url.fragment = "";
              state = ST_FRAGMENT;
            } else if (c !== undefined) {
              url.query = null;
              if (!startsWithDriveLetter(text, p)) shortenPath(url);
              else url.path = [];
              state = ST_PATH;
              p--;
            }
          } else {
            state = ST_PATH;
            p--;
          }
          break;

        case ST_FILE_SLASH:
          if (c === "/" || c === "\\") {
            state = ST_FILE_HOST;
          } else {
            if (base && base.scheme === "file") {
              url.host = base.host;
              const first = segmentsOf(base)[0];
              if (!startsWithDriveLetter(text, p) && first !== undefined && isNormalizedDriveLetter(first)) {
                builtins.push(url.path, first);
              }
            }
            state = ST_PATH;
            p--;
          }
          break;

        case ST_FILE_HOST:
          if (ends) {
            p--;
            if (isWindowsDriveLetter(buffer)) {
              state = ST_PATH;
            } else if (buffer === "") {
              url.host = "";
              state = ST_PATH_START;
            } else {
              let host = parseHost(buffer, false);
              if (host === null) return null;
              if (host === "localhost") host = "";
              url.host = host;
              buffer = "";
              state = ST_PATH_START;
            }
          } else {
            const next = runEnd(RUN_FILE_HOST, text, p);
            buffer += builtins.slice(text, p, next);
            p = next - 1;
          }
          break;

        case ST_PATH_START:
          if (special) {
            state = ST_PATH;
            if (c !== "/" && c !== "\\") p--;
          } else if (c === "?") {
            url.query = "";
            state = ST_QUERY;
          } else if (c === "#") {
            url.fragment = "";
            state = ST_FRAGMENT;
          } else if (c !== undefined) {
            state = ST_PATH;
            if (c !== "/") p--;
          }
          break;

        case ST_PATH: {
          if (ends) {
            const slashLike = c === "/" || (special && c === "\\");
            if (isDoubleDot(buffer)) {
              shortenPath(url);
              if (!slashLike) builtins.push(url.path, "");
            } else if (isSingleDot(buffer)) {
              if (!slashLike) builtins.push(url.path, "");
            } else {
              const segment = pct(buffer, PATH_SET);
              if (url.scheme === "file" && url.path.length === 0 && isWindowsDriveLetter(segment)) {
                builtins.push(url.path, segment[0] + ":");
              } else {
                builtins.push(url.path, segment);
              }
            }
            buffer = "";
            if (c === "?") {
              url.query = "";
              state = ST_QUERY;
            }
            if (c === "#") {
              url.fragment = "";
              state = ST_FRAGMENT;
            }
          } else {
            const next = runEnd(special ? RUN_PATH_SPECIAL : RUN_PATH, text, p);
            buffer += builtins.slice(text, p, next);
            p = next - 1;
          }
          break;
        }

        case ST_OPAQUE_PATH:
          if (c === "?") {
            url.query = "";
            state = ST_QUERY;
          } else if (c === "#") {
            url.fragment = "";
            state = ST_FRAGMENT;
          } else if (c !== undefined) {
            const next = runEnd(RUN_OPAQUE, text, p);
            let run = builtins.slice(text, p, next);
            if (next < text.length && builtins.endsWith(run, " ")) run = builtins.slice(run, 0, -1) + "%20";
            url.path += pct(run, "");
            p = next - 1;
          }
          break;

        case ST_QUERY:
          if (c === "#" || c === undefined) {
            url.query += pct(buffer, special ? SPECIAL_QUERY_SET : QUERY_SET);
            buffer = "";
            if (c === "#") {
              url.fragment = "";
              state = ST_FRAGMENT;
            }
          } else {
            const next = runEnd(RUN_QUERY, text, p);
            buffer += builtins.slice(text, p, next);
            p = next - 1;
          }
          break;

        case ST_FRAGMENT:
          if (c !== undefined) {
            url.fragment += pct(builtins.slice(text, p), FRAGMENT_SET);
            p = text.length;
          }
          break;
      }

      if (p >= text.length) break;
      p++;
    }

    return {
      scheme: url.scheme,
      username: url.username,
      password: url.password,
      host: url.host,
      port: url.port,
      opaque: url.opaque,
      path: url.opaque ? url.path : builtins.join(builtins.map(url.path, (segment) => "/" + segment), ""),
      query: url.query,
      fragment: url.fragment,
    };
  }

  // The origin of a blob URL is the origin of the URL after "blob:", when that is http or https.
  function originOf(record) {
    let source = record;
    if (record.scheme === "blob") {
      source = parse(record.path);
      if (source === null || (source.scheme !== "http" && source.scheme !== "https")) return "null";
    }
    if (!isSpecial(source.scheme) || source.scheme === "file") return "null";
    return source.scheme + "://" + source.host + (source.port !== "" ? ":" + source.port : "");
  }

  function serialize(record) {
    let out = record.scheme + ":";
    if (record.host !== null) {
      out += "//";
      if (record.username !== "" || record.password !== "") {
        out += record.username + (record.password !== "" ? ":" + record.password : "") + "@";
      }
      out += record.host + (record.port !== "" ? ":" + record.port : "");
    } else if (!record.opaque && builtins.startsWith(record.path, "//")) {
      out += "/.";
    }
    out += record.path;
    if (record.query !== null) out += "?" + record.query;
    if (record.fragment !== null) out += "#" + record.fragment;
    return out;
  }

  // URLSearchParams ----------------------------------------------------------

  const lists = new builtins.SafeWeakMap();
  const links = new builtins.SafeWeakMap();

  function formEncode(text) {
    return builtins.replace(
      builtins.replace(
        builtins.encodeURIComponent(builtins.toWellFormed(asText(text))),
        /[!'()~]/g,
        (char) => hex(builtins.charCodeAt(char, 0)),
      ),
      /%20/g,
      "+",
    );
  }

  function formDecode(text) {
    return builtins.replace(builtins.replace(text, /\+/g, " "), /(?:%[0-9a-fA-F]{2})+/g, decodeRun);
  }

  function parseQuery(text) {
    const list = [];
    const pieces = builtins.split(text, "&");
    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i];
      if (piece === "") continue;
      const equals = builtins.indexOf(piece, "=");
      builtins.push(
        list,
        equals === -1
          ? [formDecode(piece), ""]
          : [formDecode(builtins.slice(piece, 0, equals)), formDecode(builtins.slice(piece, equals + 1))],
      );
    }
    return list;
  }

  function changed(params) {
    const link = builtins.weakMapGet(links, params);
    if (link) link(params.toString());
  }

  function checkParams(value) {
    if (!lists.has(value)) throw nodeError("ERR_INVALID_THIS", 'Value of "this" must be of type URLSearchParams');
  }

  class URLSearchParams {
    constructor(init) {
      let list = [];

      if (init === undefined) {
        list = [];
      } else if (init !== null && (typeof init === "object" || typeof init === "function")) {
        if (init instanceof URLSearchParams) {
          list = builtins.map(builtins.weakMapGet(lists, init), (pair) => [pair[0], pair[1]]);
        } else if (typeof init[builtins.symbolIterator] === "function") {
          for (const pair of init) {
            const items = pair !== null && (typeof pair === "object" || typeof pair === "function") && typeof pair[builtins.symbolIterator] === "function" ? builtins.from(pair) : [];
            if (items.length !== 2) {
              throw nodeError("ERR_INVALID_TUPLE", "Each query pair must be an iterable [name, value] tuple");
            }
            builtins.push(list, [builtins.toWellFormed(asText(items[0])), builtins.toWellFormed(asText(items[1]))]);
          }
        } else {
          const symbols = builtins.ownSymbols(init);
          for (let i = 0; i < symbols.length; i++) {
            if (builtins.isEnumerable(init, symbols[i])) throw new builtins.TypeError("Cannot convert a Symbol value to a string");
          }
          const keys = builtins.keys(init);
          for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            builtins.push(list, [builtins.toWellFormed(key), builtins.toWellFormed(asText(init[key]))]);
          }
        }
      } else {
        const text = builtins.toWellFormed(asText(init));
        list = parseQuery(builtins.startsWith(text, "?") ? builtins.slice(text, 1) : text);
      }

      builtins.weakMapSet(lists, this, list);
    }

    get size() {
      checkParams(this);
      return builtins.weakMapGet(lists, this).length;
    }

    append(name, value) {
      checkParams(this);
      if (arguments.length < 2) throw missingArgument(["name", "value"]);
      builtins.push(builtins.weakMapGet(lists, this), [builtins.toWellFormed(asText(name)), builtins.toWellFormed(asText(value))]);
      changed(this);
    }

    delete(name, value) {
      checkParams(this);
      if (arguments.length < 1) throw missingArgument(["name"]);
      const key = builtins.toWellFormed(asText(name));
      const wanted = value === undefined ? undefined : builtins.toWellFormed(asText(value));
      builtins.weakMapSet(lists, this, builtins.filter(builtins.weakMapGet(lists, this), (pair) => !(pair[0] === key && (wanted === undefined || pair[1] === wanted))));
      changed(this);
    }

    get(name) {
      checkParams(this);
      if (arguments.length < 1) throw missingArgument(["name"]);
      const key = builtins.toWellFormed(asText(name));
      const found = builtins.find(builtins.weakMapGet(lists, this), (pair) => pair[0] === key);
      return found === undefined ? null : found[1];
    }

    getAll(name) {
      checkParams(this);
      if (arguments.length < 1) throw missingArgument(["name"]);
      const key = builtins.toWellFormed(asText(name));
      return builtins.map(builtins.filter(builtins.weakMapGet(lists, this), (pair) => pair[0] === key), (pair) => pair[1]);
    }

    has(name, value) {
      checkParams(this);
      if (arguments.length < 1) throw missingArgument(["name"]);
      const key = builtins.toWellFormed(asText(name));
      const wanted = value === undefined ? undefined : builtins.toWellFormed(asText(value));
      return builtins.some(builtins.weakMapGet(lists, this), (pair) => pair[0] === key && (wanted === undefined || pair[1] === wanted));
    }

    set(name, value) {
      checkParams(this);
      if (arguments.length < 2) throw missingArgument(["name", "value"]);
      const key = builtins.toWellFormed(asText(name));
      const text = builtins.toWellFormed(asText(value));
      const list = builtins.weakMapGet(lists, this);
      const first = builtins.findIndex(list, (pair) => pair[0] === key);

      if (first === -1) {
        builtins.push(list, [key, text]);
      } else {
        list[first][1] = text;
        builtins.weakMapSet(lists, this, builtins.filter(list, (pair, index) => index <= first || pair[0] !== key));
      }
      changed(this);
    }

    sort() {
      checkParams(this);
      const list = builtins.weakMapGet(lists, this);
      const order = builtins.map(list, (pair, index) => [pair, index]);
      builtins.sort(order, (a, b) => (a[0][0] < b[0][0] ? -1 : a[0][0] > b[0][0] ? 1 : a[1] - b[1]));
      builtins.weakMapSet(lists, this, builtins.map(order, (entry) => entry[0]));
      changed(this);
    }

    forEach(callback, thisArg) {
      checkParams(this);
      if (typeof callback !== "function") throw nodeError("ERR_INVALID_ARG_TYPE", 'The "callback" argument must be of type function. Received ' + describe(callback));
      for (let i = 0; i < builtins.weakMapGet(lists, this).length; i++) {
        const pair = builtins.weakMapGet(lists, this)[i];
        builtins.apply(callback, thisArg, [pair[1], pair[0], this]);
      }
    }

    keys() {
      checkParams(this);
      return new ParamsIterator(this, "key");
    }

    values() {
      checkParams(this);
      return new ParamsIterator(this, "value");
    }

    entries() {
      checkParams(this);
      return new ParamsIterator(this, "key+value");
    }

    toString() {
      checkParams(this);
      return builtins.join(builtins.map(builtins.weakMapGet(lists, this), (pair) => formEncode(pair[0]) + "=" + formEncode(pair[1])), "&");
    }
  }

  builtins.defineProperty(URLSearchParams.prototype, builtins.symbolToStringTag, { value: "URLSearchParams", configurable: true });
  builtins.defineProperty(URLSearchParams.prototype, builtins.symbolIterator, { value: URLSearchParams.prototype.entries, writable: true, configurable: true });

  // Reads the list as it is at each step, so a change made while looping is seen.
  class ParamsIterator {
    #params;
    #kind;
    #index = 0;

    constructor(params, kind) {
      // Throws for anything that is not a URLSearchParams.
      builtins.weakMapGet(lists, params).length;
      this.#params = params;
      this.#kind = kind;
    }

    next() {
      const list = builtins.weakMapGet(lists, this.#params);
      if (this.#index >= list.length) return { done: true, value: undefined };
      const pair = list[this.#index++];
      return { done: false, value: this.#kind === "key" ? pair[0] : this.#kind === "value" ? pair[1] : [pair[0], pair[1]] };
    }

    // What is left in the iterator, without moving it.
    static rest(iterator) {
      const list = builtins.weakMapGet(lists, iterator.#params);
      const kind = iterator.#kind;
      return builtins.map(builtins.filter(list, (pair, index) => index >= iterator.#index), (pair) => (kind === "key" ? pair[0] : kind === "value" ? pair[1] : [pair[0], pair[1]]));
    }
  }

  builtins.setPrototypeOf(ParamsIterator.prototype, builtins.iteratorPrototype);
  builtins.defineProperty(ParamsIterator.prototype, builtins.symbolToStringTag, { value: "URLSearchParams Iterator", configurable: true });

  // URL ----------------------------------------------------------------------

  // The text of a value given to a setter, without the tabs and line breaks that a URL never holds.
  function withoutBreaks(value) {
    return builtins.replace(builtins.toWellFormed(asText(value)), /[\t\n\r]/g, "");
  }

  // The index of the colon that starts the port of a host, which is the first one outside brackets.
  function portColon(authority) {
    let inside = false;
    for (let i = 0; i < authority.length; i++) {
      const char = authority[i];
      if (char === "[") inside = true;
      else if (char === "]") inside = false;
      else if (char === ":" && !inside) return i;
    }
    return -1;
  }

  class URL {
    #record;
    #params = null;

    constructor(url, base) {
      if (arguments.length === 0) throw missingArgument(["url"]);
      let baseRecord;
      if (base !== undefined) {
        baseRecord = parse(base);
        if (baseRecord === null) throw invalidUrl(url, base);
      }
      const record = parse(url, baseRecord);
      if (record === null) throw invalidUrl(url, base);
      this.#record = record;
    }

    static canParse(url, base) {
      if (arguments.length === 0) throw missingArgument(["url"]);
      try {
        new URL(url, base);
        return true;
      } catch (error) {
        if (error.code !== "ERR_INVALID_URL") throw error;
        return false;
      }
    }

    // There is no fetch to read a blob: URL back, so only the name is made.
    static createObjectURL(obj) {
      if (!host.extra("blob").isBlob(obj)) throw nodeError("ERR_INVALID_ARG_TYPE", 'The "obj" argument must be an instance of Blob. Received ' + describe(obj));
      return "blob:nodedata:" + host.extra("crypto").crypto.randomUUID();
    }

    static revokeObjectURL(url) {
      if (arguments.length === 0) throw missingArgument(["url"]);
    }

    static parse(url, base) {
      if (arguments.length === 0) throw missingArgument(["url"]);
      try {
        return new URL(url, base);
      } catch (error) {
        if (error.code !== "ERR_INVALID_URL") throw error;
        return null;
      }
    }

    #update(changes) {
      this.#record = builtins.assign({}, this.#record, changes);
    }

    #resetParams() {
      if (this.#params === null) return;
      const query = this.#record.query;
      builtins.weakMapSet(lists, this.#params, parseQuery(query === null ? "" : query));
    }

    get href() {
      return serialize(this.#record);
    }

    set href(value) {
      const record = parse(value);
      if (record === null) throw invalidUrl(value);
      this.#record = record;
      this.#resetParams();
    }

    get origin() {
      return originOf(this.#record);
    }

    get protocol() {
      return this.#record.scheme + ":";
    }

    set protocol(value) {
      const match = builtins.exec(/^([a-zA-Z][a-zA-Z0-9+.\-]*)(?::|$)/, withoutBreaks(value));
      if (!match) return;
      const scheme = builtins.toLowerCase(match[1]);
      if (isSpecial(scheme) !== isSpecial(this.#record.scheme)) return;
      if (this.#record.scheme === "file" && this.#record.host === "") return;
      if (scheme === "file" && (this.#record.username !== "" || this.#record.password !== "" || this.#record.port !== "")) return;
      this.#update({
        scheme,
        port: this.#record.port === SPECIAL_PORTS[scheme] ? "" : this.#record.port,
      });
    }

    get username() {
      return this.#record.username;
    }

    set username(value) {
      if (this.#record.host === null || this.#record.host === "" || this.#record.scheme === "file") return;
      this.#update({ username: pct(builtins.toWellFormed(asText(value)), USERINFO_SET) });
    }

    get password() {
      return this.#record.password;
    }

    set password(value) {
      if (this.#record.host === null || this.#record.host === "" || this.#record.scheme === "file") return;
      this.#update({ password: pct(builtins.toWellFormed(asText(value)), USERINFO_SET) });
    }

    get host() {
      const record = this.#record;
      return record.host === null ? "" : record.host + (record.port !== "" ? ":" + record.port : "");
    }

    set host(value) {
      const record = this.#record;
      if (record.opaque) return;
      const special = isSpecial(record.scheme);
      const text = withoutBreaks(value);
      const end = builtins.search(text, special ? /[\/\\?#]/ : /[\/?#]/);
      const authority = end === -1 ? text : builtins.slice(text, 0, end);
      const colon = portColon(authority);
      const hostText = colon === -1 ? authority : builtins.slice(authority, 0, colon);
      if (colon !== -1 && record.scheme === "file") return;
      if (!this.#hostAllowed(hostText, colon !== -1)) return;
      const host = hostText === "" ? "" : parseHost(hostText, !special);
      if (host === null) return;
      this.#update({ host: record.scheme === "file" && host === "localhost" ? "" : host });
      const digits = colon === -1 ? null : builtins.exec(/^[0-9]+/, builtins.slice(authority, colon + 1));
      if (digits === null) return;
      const number = builtins.parseInteger(digits[0], 10);
      if (number > 65535) return;
      this.#update({ port: builtins.string(number) === SPECIAL_PORTS[record.scheme] ? "" : builtins.string(number) });
    }

    get hostname() {
      return this.#record.host === null ? "" : this.#record.host;
    }

    set hostname(value) {
      const record = this.#record;
      if (record.opaque) return;
      const special = isSpecial(record.scheme);
      const text = withoutBreaks(value);
      const end = builtins.search(text, special ? /[\/\\?#]/ : /[\/?#]/);
      const authority = end === -1 ? text : builtins.slice(text, 0, end);
      if (portColon(authority) !== -1) return;
      if (!this.#hostAllowed(authority, false)) return;
      const host = authority === "" ? "" : parseHost(authority, !special);
      if (host !== null) this.#update({ host: record.scheme === "file" && host === "localhost" ? "" : host });
    }

    // Whether a host setter may go on with this text: a special URL needs a host, except for file, and
    // an empty host is refused after a colon or for a URL that has credentials or a port.
    #hostAllowed(hostText, afterColon) {
      if (hostText !== "") return true;
      const record = this.#record;
      if (record.scheme === "file") return true;
      if (isSpecial(record.scheme) || afterColon) return false;
      return record.username === "" && record.password === "" && record.port === "";
    }

    get port() {
      return this.#record.port;
    }

    set port(value) {
      const record = this.#record;
      if (record.host === null || record.host === "" || record.scheme === "file") return;
      if (builtins.string(value) === "") {
        this.#update({ port: "" });
        return;
      }
      const text = withoutBreaks(value);
      const digits = builtins.exec(/^[0-9]+/, text);
      if (!digits || builtins.number(digits[0]) > 65535) return;
      const port = builtins.string(builtins.number(digits[0]));
      this.#update({ port: port === SPECIAL_PORTS[record.scheme] ? "" : port });
    }

    get pathname() {
      return this.#record.path;
    }

    set pathname(value) {
      if (this.#record.opaque) return;
      const special = isSpecial(this.#record.scheme);
      const text = withoutBreaks(value);
      this.#update({ path: text === "" && !special && this.#record.host === null ? "/" : pathOf(text, special, this.#record.scheme) });
    }

    get search() {
      const query = this.#record.query;
      return query === null || query === "" ? "" : "?" + query;
    }

    set search(value) {
      const text = withoutBreaks(value);
      const query = builtins.string(value) === "" ? null : pct(builtins.startsWith(text, "?") ? builtins.slice(text, 1) : text, isSpecial(this.#record.scheme) ? SPECIAL_QUERY_SET : QUERY_SET);
      this.#update({ query });
      this.#resetParams();
    }

    get searchParams() {
      if (this.#params === null) {
        const params = new URLSearchParams();
        builtins.weakMapSet(lists, params, parseQuery(this.#record.query === null ? "" : this.#record.query));
        builtins.weakMapSet(links, params, (query) => {
          this.#record = builtins.assign({}, this.#record, { query: query === "" ? null : query });
        });
        this.#params = params;
      }
      return this.#params;
    }

    get hash() {
      const fragment = this.#record.fragment;
      return fragment === null || fragment === "" ? "" : "#" + fragment;
    }

    set hash(value) {
      const text = withoutBreaks(value);
      this.#update({ fragment: builtins.string(value) === "" ? null : pct(builtins.startsWith(text, "#") ? builtins.slice(text, 1) : text, FRAGMENT_SET) });
    }

    toString() {
      if (!(this !== null && (typeof this === "object" || typeof this === "function") && #record in this)) throw new builtins.TypeError("Receiver must be an instance of class URL");
      return this.href;
    }

    toJSON() {
      if (!(this !== null && (typeof this === "object" || typeof this === "function") && #record in this)) throw new builtins.TypeError("Receiver must be an instance of class URL");
      return this.href;
    }
  }

  builtins.defineProperty(URL.prototype, builtins.symbolToStringTag, { value: "URL", configurable: true });

  register(URLSearchParams, function (params) {
    return { entries: builtins.weakMapGet(lists, params), map: true, ownLines: true };
  }, true, false, "object");
  const readHref = builtins.getOwnPropertyDescriptor(URL.prototype, "href").get;

  register(ParamsIterator, function (iterator) {
    return { entries: ParamsIterator.rest(iterator), list: true, ownLines: true, name: "URLSearchParams Iterator" };
  }, false, false, "object");

  register(URL, function (url) {
    // Throws for anything that is not a real URL, such as a proxy that says it is.
    builtins.apply(readHref, url, []);
    return {
      entries: [
        ["href", url.href],
        ["origin", url.origin],
        ["protocol", url.protocol],
        ["username", url.username],
        ["password", url.password],
        ["host", url.host],
        ["hostname", url.hostname],
        ["port", url.port],
        ["pathname", url.pathname],
        ["search", url.search],
        ["searchParams", url.searchParams],
        ["hash", url.hash],
      ],
      map: false,
      restart: true,
    };
  }, true, false, "empty");

  return { URL, URLSearchParams };
})
