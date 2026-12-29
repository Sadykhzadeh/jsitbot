// What String.prototype.localeCompare needs only for the languages with rules of their own: the
// letters of Swedish, Finnish, Danish and Norwegian, and the alphabets of Azerbaijani, Turkish,
// Russian, Ukrainian and Spanish. collate.js evaluates this when a comparison first names one.
(function (builtins, root) {
  "use strict";

  const { weight, expandCompatibility, AFTER_LETTER, STROKE_BASE, LETTERS } = root;

  // In Azerbaijani, q sits after k, so kra and thorn take the places of q and w in the root order.
  const AFTER_LETTER_AZ = { ...AFTER_LETTER, "\u0138": "p", "\u00fe": "w" };
  // What Swedish, Finnish, Danish and Norwegian change in the root order. The letters of
  // `last` follow z, and each of `like` sorts as its letter with a secondary difference, in the
  // order given. Thorn is a form of th where `thorn` is set, and aa a form of å: a secondary
  // one in Norwegian, and below the accents and the case in Danish.
  const NORWEGIAN = { last: "\u00e6\u00f8\u00e5", like: { "\u00e6": "\u00e4\u0119", "\u00f8": "\u00f6\u0151\u0153", y: "\u00fc\u0171" }, thorn: true, aa: "accent" };
  const NORDIC = {
    __proto__: null,
    sv: { last: "\u00e5\u00e4\u00f6", like: { "\u00e4": "\u00e6\u0119", "\u00f6": "\u00f8\u0151\u0153\u00f4", y: "\u00fc\u0171" }, thorn: true },
    fi: { last: "\u00e5\u00e4\u00f6", like: { "\u00e4": "\u00e6", "\u00f6": "\u00f8", y: "\u00fc", n: "\u014b", g: "\u01e5", t: "\u0167", z: "\u0292\u01ef" } },
    da: { last: "\u00e6\u00f8\u00e5", like: { "\u00e6": "\u00e4", "\u00f8": "\u00f6\u0151", y: "\u00fc\u0171" }, thorn: true, aa: "variant" },
    nb: NORWEGIAN,
    nn: NORWEGIAN,
    no: NORWEGIAN,
  };
  // The place of such a letter among the accents of the one it sorts as, after all the marks.
  const AFTER_ACCENTS = 0x100000;
  // The alphabet of a language whose letters do not sit where the root order puts them. The letters
  // of Azerbaijani are in its own order, with x and ı between h and i, and the letters it has of its
  // own inside; Turkish has ı between h and i and the same letters inside as Azerbaijani. A letter
  // that is not in the list sorts after all of them, as w does in Azerbaijani.
  // In Russian and Ukrainian, ё sorts as е with a mark; ґ and ї are letters of their own in Ukrainian only.
  const RUSSIAN = "абвгдеєжзиійклмнопрстуфхцчшщъыьэюя";
  const UKRAINIAN = "абвгґдеєжзиіїйклмнопрстуфхцчшщъыьэюя";
  const ORDER = { __proto__: null, az: "abcçdeəfgğhxıijkqlmnoöprsştuüvyz", tr: "abcçdeəfgğhıijklmnoöpqrsştuüvwxyz", ru: RUSSIAN, uk: UKRAINIAN, es: "abcdefghijklmnñopqrstuvwxyz" };
  // The weight after z, where the Nordic letters start.
  const AFTER_Z = 0x360;

  // The primary weight of a letter in the alphabet of its language: its place in the order when the
  // language gives one, and after all the letters of the order otherwise.
  function alphabetWeight(order, letter) {
    const place = builtins.indexOf(order, letter);
    if (place !== -1) return LETTERS + place;
    const standard = weight(letter);
    return standard >= LETTERS ? standard + 0x100 : standard;
  }

  // What a letter counts as in a Nordic language: the letter whose primary weight it has, and its
  // marks. Undefined when the language leaves it where the root order has it.
  function nordicLetter(nordic, lower) {
    if (builtins.indexOf(nordic.last, lower) !== -1) return { base: lower, marks: [] };
    const bases = builtins.keys(nordic.like);
    for (let i = 0; i < bases.length; i++) {
      const at = builtins.indexOf(nordic.like[bases[i]], lower);
      if (at !== -1) return { base: bases[i], marks: [STROKE_BASE + AFTER_ACCENTS + at] };
    }
    return undefined;
  }

  function composedLetter(nordic, lower, mark) {
    const composed = builtins.normalize(lower + mark, "NFC");
    return composed.length === 1 ? nordicLetter(nordic, composed) : undefined;
  }

  // Whether the mark at `at` is of a higher class than every mark between it and its letter at `from`,
  // which is when decomposition would put it behind each of them.
  function passes(letters, from, at) {
    for (let i = from + 1; i < at; i++) {
      const swapped = "a" + letters[at] + letters[i];
      if (builtins.normalize(swapped, "NFD") === swapped) return false;
    }
    return true;
  }

  function nordicWeight(nordic, base) {
    const at = builtins.indexOf(nordic.last, base);
    return at === -1 ? weight(base) : LETTERS + AFTER_Z + at;
  }

  function alphabetPieces(text, order) {
    const pieces = [];
    const chars = builtins.characters(builtins.normalize(expandCompatibility(text), "NFC"));
    for (let i = 0; i < chars.length; i++) {
      const lower = builtins.toLowerCase(chars[i]);
      if (lower.length === 1 && builtins.indexOf(order, lower) !== -1) {
        builtins.push(pieces, chars[i]);
      } else if (chars[i] === "\u0439" || chars[i] === "\u0419") {
        builtins.push(pieces, chars[i]);
      } else {
        const parts = builtins.characters(builtins.normalize(chars[i], "NFD"));
        for (let j = 0; j < parts.length; j++) builtins.push(pieces, parts[j]);
      }
    }
    return pieces;
  }

  // The letter or letters at `i` as a Nordic language has them, added to `list`: where they end, or
  // undefined when the language leaves the letter where the root order has it.
  function nordicStep(nordic, letters, i, lower, upper, list, MARK) {
    // aa, Aa and AA are å, and the mixed one sorts between the cases of the others; aA is two letters.
    const next = letters[i + 1];
    if (nordic.aa !== undefined && lower === "a" && (next === "a" || (upper && next === "A"))) {
      const cased = upper && next === "a" ? 0.5 : upper;
      const marks = nordic.aa === "accent" ? [STROKE_BASE + AFTER_ACCENTS] : [];
      builtins.push(list, { weight: nordicWeight(nordic, "\u00e5"), marks, upper: cased, variant: nordic.aa === "variant" ? 1 : 0, doubled: true });
      return i + 1;
    }
    if (nordic.thorn && lower === "\u00fe") {
      builtins.push(list, { weight: weight("t"), marks: [], upper, variant: 1 });
      builtins.push(list, { weight: weight("h"), marks: [], upper, variant: 1 });
      return i;
    }
    // The text is decomposed, so a letter with its mark is put together to be looked up.
    let tailored;
    if (next !== undefined && next >= "\u0300" && builtins.test(MARK, next)) {
      // The mark of the letter can sit behind marks of other classes, which decomposition puts first,
      // as the circumflex of o does behind a dot below. It is moved next to its letter.
      for (let j = i + 2; j < letters.length && builtins.test(MARK, letters[j]); j++) {
        if (composedLetter(nordic, lower, letters[j]) === undefined) continue;
        if (passes(letters, i, j)) {
          const found = letters[j];
          for (let k = j; k > i + 1; k--) letters[k] = letters[k - 1];
          letters[i + 1] = found;
        }
        // Only the first such mark is looked at, so a long run of marks is gone through once.
        break;
      }
      tailored = composedLetter(nordic, lower, letters[i + 1]);
      if (tailored !== undefined) i++;
    }
    if (tailored === undefined) tailored = nordicLetter(nordic, lower);
    if (tailored !== undefined) {
      builtins.push(list, { weight: nordicWeight(nordic, tailored.base), marks: tailored.marks, upper, variant: 0 });
      return i;
    }
    return undefined;
  }

  return { NORDIC, ORDER, AFTER_LETTER_AZ, alphabetWeight, alphabetPieces, nordicStep };
})
