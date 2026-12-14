// String.prototype.localeCompare, for the guest. The engine compares code units
// and answers with their difference, so "a".localeCompare("B") was positive and
// a list sorted with it put every capital before every small letter. Evaluated
// the first time the code calls localeCompare; see lazyMethod in guest.js.
//
// Orders strings as the root collation of Unicode does for the scripts people
// type in a chat: white space, punctuation and symbols, then digits, then
// letters, with the letters compared apart from their accents and case first.
// Accents decide next and case last, small letters before capitals. The
// locale is looked at only for the letters that Swedish, Finnish, Danish and
// Norwegian set after z, and the rules of other languages are not applied. The
// options numeric, sensitivity, caseFirst and ignorePunctuation are honoured.
(function (original, owner, zoneInfo, builtins) {
  "use strict";

  // The order the root collation gives the ASCII punctuation and symbols.
  const PUNCTUATION = " _-,;:!?.'\"()[]{}@*/\\&#%`^+<=>|~$";
  // Letters the engine does not take apart, with what they stand for.
  const EXPANSIONS = { "\u00df": "ss", "\u00e6": "ae", "\u0153": "oe" };
  const STROKED = { "\u00f8": "o", "\u0111": "d", "\u0142": "l", "\u0127": "h" };
  const STROKE = "\u0338";
  // The letters a Nordic language sorts after z, in its order. The text has them
  // replaced by noncharacters first, so that they are not taken apart into a
  // letter and an accent; the upper case one of each pair is the odd code point.
  const AFTER_Z = { __proto__: null, sv: "\u00e5\u00e4\u00f6", fi: "\u00e5\u00e4\u00f6", da: "\u00e6\u00f8\u00e5", nb: "\u00e6\u00f8\u00e5", no: "\u00e6\u00f8\u00e5" };
  const MARK_BASE = 0xfdd0;
  const MARK_LETTER = 0x7b;

  const GROUP = 0x200000;
  const WHITE_SPACE = 0;
  const PUNCTUATION_GROUP = 1;
  const SYMBOL_GROUP = 2;
  const DIGIT_GROUP = 3;
  const LETTER_GROUP = 4;

  const MARK = /[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/;
  const LETTER = /^\p{L}$/u;
  const NUMBER = /^\p{N}$/u;
  const SEPARATOR = /^[\p{Z}\p{C}]$/u;
  const SIGN = /^\p{P}$/u;

  function weight(letter) {
    const code = builtins.codePointAt(letter, 0);
    if ((code >= 97 && code <= 122) || (code >= 65 && code <= 90)) return LETTER_GROUP * GROUP + code;
    const index = builtins.indexOf(PUNCTUATION, letter);
    if (index >= 0) return (index === 0 ? WHITE_SPACE : PUNCTUATION_GROUP) * GROUP + index;
    if (code >= 48 && code <= 57) return DIGIT_GROUP * GROUP + code;
    if (builtins.test(SEPARATOR, letter)) return WHITE_SPACE * GROUP + code;
    if (builtins.test(LETTER, letter)) return LETTER_GROUP * GROUP + code;
    if (builtins.test(NUMBER, letter)) return DIGIT_GROUP * GROUP + code;
    return (builtins.test(SIGN, letter) ? PUNCTUATION_GROUP : SYMBOL_GROUP) * GROUP + code;
  }

  function isDigit(letter) {
    return letter >= "0" && letter <= "9";
  }

  // The text as a list of characters with their accents and case set apart.
  // With numeric, a run of digits is one element that has its number in `digits`.
  function elements(text, numeric, ignorePunctuation) {
    const list = [];
    const letters = builtins.from(builtins.normalize(`${text}`, "NFD"));

    for (let i = 0; i < letters.length; i++) {
      const letter = letters[i];
      const last = list[list.length - 1];

      const code = builtins.codePointAt(letter, 0);
      if (code >= MARK_BASE && code < MARK_BASE + 6) {
        builtins.push(list, { weight: LETTER_GROUP * GROUP + MARK_LETTER + ((code - MARK_BASE) >> 1), marks: [], upper: (code - MARK_BASE) % 2 === 1 });
        continue;
      }

      if (builtins.codePointAt(letter, 0) >= 0x300 && builtins.test(MARK, letter)) {
        if (last) builtins.push(last.marks, builtins.codePointAt(letter, 0));
        else builtins.push(list, { weight: 0, marks: [builtins.codePointAt(letter, 0)], upper: false });
        continue;
      }

      if (numeric && isDigit(letter)) {
        let end = i;
        while (end + 1 < letters.length && isDigit(letters[end + 1])) end++;
        const run = builtins.replace(builtins.join(builtins.sliceOf(letters, i, end + 1), ""), /^0+(?=\d)/, "");
        builtins.push(list, { weight: DIGIT_GROUP * GROUP + 48, marks: [], upper: false, digits: run });
        i = end;
        continue;
      }

      const lower = builtins.toLowerCase(letter);
      const upper = lower !== letter;
      const expansion = EXPANSIONS[lower];
      const marks = [];
      let base = lower;
      if (expansion) {
        // Compared as the two letters it stands for, and after them when those are all there is.
        builtins.push(list, { weight: weight(expansion[0]), marks: [], upper });
        base = expansion[1];
        builtins.push(marks, 1);
      } else if (STROKED[lower]) {
        base = STROKED[lower];
        builtins.push(marks, builtins.codePointAt(STROKE, 0));
      }

      const element = { weight: weight(base), marks, upper };
      if (ignorePunctuation && element.weight < DIGIT_GROUP * GROUP) continue;
      builtins.push(list, element);
    }

    return list;
  }

  // The text with the letters of its language replaced by their marks, as elements reads them.
  function marked(text, letters) {
    if (letters === "") return text;
    let out = "";
    for (let i = 0; i < text.length; i++) {
      const lower = builtins.toLowerCase(text[i]);
      const at = lower.length === 1 ? builtins.indexOf(letters, lower) : -1;
      out += at === -1 ? text[i] : builtins.fromCharCode(MARK_BASE + at * 2 + (lower === text[i] ? 0 : 1));
    }
    return out;
  }

  // A sort compares the same strings again and again, so the short ones are
  // taken apart once. The count and the length are capped to keep the guest's
  // memory small.
  const known = new Map();
  const KNOWN_COUNT = 1000;
  const KNOWN_LENGTH = 64;

  function parsed(text, numeric, ignorePunctuation, letters) {
    const source = marked(text, letters);
    if (source.length > KNOWN_LENGTH) return elements(source, numeric, ignorePunctuation);

    const key = (numeric ? "n" : "-") + (ignorePunctuation ? "p" : "-") + letters + "|" + source;
    let list = known.get(key);
    if (list === undefined) {
      if (known.size >= KNOWN_COUNT) known.clear();
      list = elements(source, numeric, ignorePunctuation);
      known.set(key, list);
    }
    return list;
  }

  // The language of the first locale given, which decides the letters after z.
  let lastTag;
  let lastLetters = "";
  function lettersAfterZ(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return "";
    if (tag === lastTag) return lastLetters;
    const language = builtins.split(builtins.toLowerCase(builtins.string(tag)), "-")[0];
    lastTag = tag;
    lastLetters = AFTER_Z[language] === undefined ? "" : AFTER_Z[language];
    return lastLetters;
  }

  function sign(difference) {
    return difference < 0 ? -1 : difference > 0 ? 1 : 0;
  }

  function compareDigits(a, b) {
    return a.length !== b.length ? sign(a.length - b.length) : a < b ? -1 : a > b ? 1 : 0;
  }

  function compareMarks(a, b) {
    for (let i = 0; i < a.length && i < b.length; i++) {
      if (a[i] !== b[i]) return sign(a[i] - b[i]);
    }
    return sign(a.length - b.length);
  }

  // The grammar of a language tag, as the engine reads it, with no singleton given twice.
  // Node refuses a tag that fails either check with "Invalid language tag".
  const LANGUAGE_TAG = /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*(?:-[\da-wy-z](?:-[a-z\d]{2,8})+)*(?:-x(?:-[a-z\d]{1,8})+)?$/i;

  function checkLocales(locales) {
    const tags = builtins.isArray(locales) ? locales : [locales];
    for (let i = 0; i < tags.length; i++) {
      if (tags[i] === undefined) continue;
      const tag = builtins.string(tags[i]);
      const singletons = builtins.filter(builtins.split(builtins.split(builtins.toLowerCase(tag), "-x-")[0], "-"), (subtag) => subtag.length === 1);
      if (!builtins.test(LANGUAGE_TAG, tag) || builtins.some(singletons, (subtag, at) => builtins.indexOfIn(singletons, subtag) !== at)) {
        throw new RangeError("Invalid language tag: " + tag);
      }
    }
  }

  // The values the options of a collator take, as Node 26 reads them.
  const COLLATOR_OPTION_VALUES = {
    usage: ["sort", "search"],
    sensitivity: ["base", "accent", "case", "variant"],
    caseFirst: ["upper", "lower", "false"],
  };

  function checkCollatorOptions(options) {
    if (options === null) throw new TypeError("String.prototype.localeCompare called on null or undefined");
    if (options === undefined) return;
    for (const name of builtins.keys(COLLATOR_OPTION_VALUES)) {
      const value = options[name];
      if (value !== undefined && builtins.indexOfIn(COLLATOR_OPTION_VALUES[name], builtins.string(value)) === -1) {
        throw new RangeError("Value " + builtins.string(value) + " out of range for String.prototype.localeCompare options property " + name);
      }
    }
  }

  function localeCompare(that) {
    // The runtime is strict, so a function called on null or undefined gets that
    // as its receiver, not the global object.
    if (this === undefined || this === null) {
      throw new TypeError("String.prototype.localeCompare called on null or undefined");
    }

    checkLocales(arguments[1]);
    const options = arguments[2];
    checkCollatorOptions(options);
    const numeric = options != null && !!options.numeric;
    const ignorePunctuation = options != null && !!options.ignorePunctuation;
    const sensitivity = options != null && options.sensitivity !== undefined ? builtins.string(options.sensitivity) : "variant";
    const upperFirst = options != null && builtins.string(options.caseFirst) === "upper";

    const letters = lettersAfterZ(arguments[1]);
    const a = parsed(`${this}`, numeric, ignorePunctuation, letters);
    const b = parsed(`${that}`, numeric, ignorePunctuation, letters);

    for (let i = 0; i < a.length && i < b.length; i++) {
      if (a[i].weight !== b[i].weight) return sign(a[i].weight - b[i].weight);
      if (a[i].digits !== undefined && b[i].digits !== undefined) {
        const order = compareDigits(a[i].digits, b[i].digits);
        if (order !== 0) return order;
      }
    }
    if (a.length !== b.length) return sign(a.length - b.length);
    if (sensitivity === "base") return 0;

    if (sensitivity !== "case") {
      for (let i = 0; i < a.length; i++) {
        const order = compareMarks(a[i].marks, b[i].marks);
        if (order !== 0) return order;
      }
    }
    if (sensitivity === "accent") return 0;

    for (let i = 0; i < a.length; i++) {
      if (a[i].upper !== b[i].upper) return a[i].upper === upperFirst ? -1 : 1;
    }
    return 0;
  }

  return { localeCompare };
})
