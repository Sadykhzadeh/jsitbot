// String.prototype.localeCompare, for the guest. The engine compares code units
// and answers with their difference, so "a".localeCompare("B") was positive and
// a list sorted with it put every capital before every small letter. Evaluated
// the first time the code calls localeCompare; see lazyMethod in guest.js.
//
// Orders strings as the root collation of Unicode does for the scripts people
// type in a chat: white space, punctuation and symbols, then digits, then
// letters, with the letters compared apart from their accents and case first.
// Accents decide next and case last, small letters before capitals. The
// locale is looked at for the rules of Swedish, Finnish, Danish and
// Norwegian, for the alphabet of Azerbaijani and of Turkish, where
// their own letters sit inside the order, and the rules of other languages are
// not applied. The options numeric, sensitivity, caseFirst and ignorePunctuation
// are honoured.
(function (original, owner, zoneInfo, builtins) {
  "use strict";

  // The order the root collation gives the ASCII punctuation and symbols.
  const PUNCTUATION = " _-,;:!?.'\"()[]{}@*/\\&#%`^+<=>|~$";
  // Letters the engine does not take apart, with what they stand for. The last letter of what they
  // stand for carries the mark that tells them apart from their letters.
  const EXPANSIONS = {
    "\u00df": "ss", "\u00e6": "ae", "\u0153": "oe", "\u0133": "ij", "\u017f": "s",
    "\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl", "\ufb05": "st", "\ufb06": "st",
  };
  // Ligatures differ from their letters only in the variant, below the accents.
  const VARIANT = { "\ufb00": 1, "\ufb01": 1, "\ufb02": 1, "\ufb03": 1, "\ufb04": 1, "\ufb05": 1, "\ufb06": 1, "\u0133": 1 };
  // Letters that sort as their own primary just after the letter they stand for in the root order.
  const AFTER_LETTER = { "\u0259": "e", "\u0131": "i", "\u014b": "n", "\u0138": "q", "\u00fe": "z", "\u0192": "f", "\u0167": "t" };
  // In Azerbaijani, q sits after k, so kra and thorn take the places of q and w in the root order.
  const AFTER_LETTER_AZ = { ...AFTER_LETTER, "\u0138": "p", "\u00fe": "w" };
  // The order the root collation gives the accents on a letter, as the secondary weights of the
  // combining marks; a mark that is not here sorts after all of them, by its code point.
  const MARK_ORDER = {
    __proto__: null, 0x301: 10, 0x300: 20, 0x306: 30, 0x302: 40, 0x30c: 50, 0x30a: 60, 0x308: 70,
    0x30b: 80, 0x303: 90, 0x307: 100, 0x327: 110, 0x328: 120, 0x304: 130, 0x30f: 140, 0x311: 150,
    // Marks of other scripts that node does not order by their code point, placed among the values
    // of 0x1000 and the code point that the rest have: the dakuten and handakuten, the Hebrew
    // shin dot, sin dot, dagesh and rafe, an Arabic vowel and the Devanagari nukta.
    0x3099: 0x1340, 0x309a: 0x1341, 0xff9e: 0x1340, 0xff9f: 0x1341,
    0x5ba: 0x15b9, 0x5c7: 0x15b8, 0x5c2: 0x15bb + 0.1, 0x5c1: 0x15bb + 0.2, 0x5bc: 0x15bb + 0.3, 0x5bf: 0x15bb + 0.4,
    0x65f: 0x1655 + 0.5, 0x951: 0x18f0, 0x952: 0x18f1, 0x954: 0x18f2, 0x953: 0x18f3, 0x93c: 0x18f4,
  };
  // A letter that node sorts as its base letter with one secondary difference, such as a stroke or a
  // grave that canonical decomposition does not split, sorts among the accents of that base at the place
  // node gives it. The places are written here as their values in MARK_ORDER, except where noted.
  const SECONDARY = { "\u00f8": "o", "\u0111": "d", "\u0142": "l", "\u0127": "h", "\u00f0": "d", "\u0491": "\u0433" };
  const SECONDARY_RANK = { "\u00f8": 105, "\u0111": 55, "\u0142": 115, "\u0127": 55, "\u00f0": 0x1400, "\u0491": 20 };
  // Places above the code points, so a stroke rank never meets a combining mark.
  const STROKE_BASE = 0x110000;
  // Marks and compatibility characters are kept apart in the text by noncharacters.
  // The kind of a compatibility form, which sorts fullwidth, then circled, then the rest: the prefixes
  // are \ufdd0 for fullwidth, \ufdd1 for circled and \ufdd2 for the rest.
  const VARIANT_PREFIX = "\ufdd0";
  const VARIANT_PREFIXES = "\ufdd0\ufdd1\ufdd2";
  // The variant of a compatibility form, lower and upper: fullwidth, then circled, then the rest, as node
  // orders them, with the upper case of each kind after the lower case of the kinds before it.
  const VARIANT_RANK = [[2, 4], [3, 5], [6, 7]];
  const COMPATIBLE = /^[0-9A-Za-z\u2044]+$/;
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
  // The primary letters of the Cyrillic root order, as node gives them: the letters outside the Russian and
  // Ukrainian alphabets sit where node puts them, and the letters with a mark sort with their base letter.
  const ROOT_CYRILLIC = "абвгдђеєжзѕиіїйјклљмнњопрстћуфхцчџшщъыьэюя";
  const ORDER = { __proto__: null, az: "abcçdeəfgğhxıijkqlmnoöprsştuüvyz", tr: "abcçdeəfgğhıijklmnoöpqrsştuüvwxyz", ru: RUSSIAN, uk: UKRAINIAN, es: "abcdefghijklmnñopqrstuvwxyz" };
  // The weight after z, where the Nordic letters start.
  const AFTER_Z = 0x360;

  // The marks a text starts with, when there are none. They have no letter, so they are kept apart.
  const NO_MARKS = [];
  const GROUP = 0x200000;
  const WHITE_SPACE = 0;
  const PUNCTUATION_GROUP = 1;
  const SYMBOL_GROUP = 2;
  const DIGIT_GROUP = 3;
  const LETTER_GROUP = 4;

  // The marks that count only as accents, in Latin and in the other scripts, as node has them.
  const MARK = /[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f\u0483-\u0487\u05b0-\u05bc\u05bf\u05c1-\u05c2\u05c7\u064b-\u065f\u0670\u0711\u0730-\u073f\u0741-\u0742\u0745-\u0746\u07eb-\u07f3\u07fd\u0818-\u0819\u081c-\u082d\u0859-\u085b\u0897\u089e-\u089f\u08e3-\u08e9\u08f0-\u08f2\u08f4-\u0903\u093c\u0953-\u0954\u0981-\u0983\u09bc\u09fe\u0a01-\u0a03\u0a3c\u0a70-\u0a71\u0a81-\u0a83\u0abc\u0afa-\u0aff\u0b01-\u0b03\u0b3c\u0b55\u0b82\u0c00-\u0c04\u0c3c\u0c81-\u0c83\u0cbc\u0cf3\u0d00-\u0d03\u0d81-\u0d83\u0e47-\u0e4e\u0ec8-\u0ece\u0f39\u0f7e-\u0f7f\u0f82-\u0f83\u1036-\u1038\u135d-\u135f\u17c6-\u17d1\u17dd\u1939-\u193b\u1a74-\u1a7c\u1b00-\u1b04\u1b34\u1b80-\u1b82\u1be6\u1c37\u1ced\u1cf2-\u1cf3\u2cef-\u2cf1\u302a-\u302f\u3099-\u309a\ua66f\ua67c-\ua67d\ua6f0-\ua6f1\ua80b\ua880-\ua881\ua8c5\ua92b-\ua92d\ua980-\ua983\ua9b3\uaabf\uaac1\uabec\ufb1e\ufc5e-\ufc63\ufcf2-\ufcf4\ufe70-\ufe72\ufe74\ufe76-\ufe7f\uff9e-\uff9f\u{101fd}\u{10a0d}-\u{10a0f}\u{10a38}-\u{10a3a}\u{10ae5}-\u{10ae6}\u{10d24}-\u{10d27}\u{10d6a}-\u{10d6d}\u{10eab}-\u{10eac}\u{10efa}\u{10efc}\u{10f46}-\u{10f50}\u{10f82}-\u{10f85}\u{11000}-\u{11002}\u{11080}-\u{11082}\u{110ba}\u{11100}-\u{11102}\u{11173}\u{11180}-\u{11182}\u{111c9}-\u{111cc}\u{111cf}\u{11234}\u{11236}-\u{11237}\u{1123e}\u{112df}\u{112e9}\u{11300}-\u{11303}\u{1133b}-\u{1133c}\u{113ca}\u{113cc}-\u{113cd}\u{113d2}\u{11443}-\u{11446}\u{1145e}\u{114bf}-\u{114c1}\u{114c3}\u{115bc}-\u{115be}\u{115c0}\u{1163d}-\u{1163e}\u{11640}\u{116ab}-\u{116ac}\u{116b7}\u{11837}-\u{11838}\u{1183a}\u{1193b}-\u{1193c}\u{11943}\u{119de}-\u{119df}\u{11a33}\u{11a35}-\u{11a39}\u{11a96}-\u{11a98}\u{11c3c}-\u{11c3e}\u{11cb5}-\u{11cb6}\u{11d40}-\u{11d43}\u{11d95}-\u{11d96}\u{11f00}-\u{11f01}\u{11f03}\u{11f5a}\u{1612d}\u{16af0}-\u{16af4}\u{16b30}-\u{16b36}\u{16ff0}-\u{16ff1}\u{1bc9d}-\u{1bc9e}\u{1e130}-\u{1e136}\u{1e2ae}\u{1e2ec}-\u{1e2ef}\u{1e4ec}-\u{1e4ef}\u{1e5ee}-\u{1e5ef}\u{1e944}-\u{1e94a}]/u;
  // Any other mark, such as a Devanagari vowel sign, is a letter of its own that sorts after
  // the consonants of its script.
  const OTHER_MARK = /\p{M}/u;
  // The Arabic letters in the order node gives them, which is not that of their code points.
  const ROOT_ARABIC = "\u0621\u0674\u0675\u0676\u0677\u0678\u0622\u0623\u0672\u0671\u0624\u0625\u0673\u0626\u0627\u066e\u0628\u067b\u067e\u0680\u0629\u062a\u062b\u0679\u067a\u067c\u067d\u067f\u062c\u0683\u0684\u0686\u06bf\u0687\u062d\u062e\u0681\u0682\u0685\u062f\u0630\u0688\u0689\u068a\u068b\u068c\u068d\u068e\u068f\u0690\u0631\u0632\u0691\u0692\u0693\u0694\u0695\u0696\u0697\u0698\u0699\u0633\u0634\u069a\u069b\u069c\u0635\u0636\u069d\u069e\u0637\u0638\u069f\u0639\u063a\u06a0\u0641\u06a1\u06a2\u06a3\u06a4\u06a5\u06a6\u066f\u0642\u06a7\u06a8\u0643\u06a9\u06aa\u06ab\u06ac\u06ad\u06ae\u06af\u06b0\u06b1\u06b2\u06b3\u06b4\u063b\u063c\u0644\u06b5\u06b6\u06b7\u06b8\u0645\u0646\u06ba\u06bb\u06bc\u06bd\u06b9\u0647\u06be\u06c1\u06c3\u06d5\u0648\u06c4\u06c5\u06c6\u06c7\u06c8\u06c9\u06ca\u06cb\u06cf\u0649\u064a\u06cc\u06cd\u06ce\u06d0\u06d1\u063d\u063e\u063f\u06d2";
  // The small kana. The full one of each follows it, except for the small ka and ke.
  const SMALL_KANA = "\u3041\u3043\u3045\u3047\u3049\u3063\u3083\u3085\u3087\u308e\u3095\u3096";
  const HEBREW_FINALS = "\u05da\u05dd\u05df\u05e3\u05e5";
  const LETTER = /^\p{L}$/u;
  const NUMBER = /^\p{N}$/u;
  const SEPARATOR = /^[\p{Z}\p{C}]$/u;
  const SIGN = /^\p{P}$/u;

  // The characters that do not count in a comparison at all, such as the soft hyphen, the zero width
  // joiner and the variation selectors, as Node 26 has them. They still keep two letters apart.
  const IGNORABLE = /[\u0000-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f\u00ad\u034f\u0488-\u0489\u0591-\u05af\u05bd\u05c4-\u05c5\u0600-\u0605\u0610-\u061a\u061c\u0640\u06d6-\u06dd\u06df-\u06e4\u06e7-\u06e8\u06ea-\u06ed\u070f\u0740\u0743-\u0744\u0747-\u074a\u07fa\u0890-\u0891\u0898-\u089d\u08ca-\u08e2\u08ea-\u08ef\u08f3\u0951-\u0952\u0f18-\u0f19\u0f35\u0f37\u0f3e-\u0f3f\u0f86-\u0f87\u0fc6\u17b4-\u17b5\u17d3\u180a-\u180f\u1a7f\u1b6b-\u1b73\u1cd0-\u1ce8\u1cf4\u1cf7-\u1cf9\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\u2d7f\ua670-\ua672\ua8e0-\ua8f1\ufe00-\ufe0f\ufe21\ufe23-\ufe26\ufe28\ufe2a-\ufe2d\ufe2f\ufe73\ufeff\ufff9-\ufffb\u{102e0}\u{10efb}\u{10efd}-\u{10eff}\u{110bd}\u{110cd}\u{11366}-\u{1136c}\u{11370}-\u{11374}\u{113e1}-\u{113e2}\u{13430}-\u{13440}\u{13447}-\u{13455}\u{16fe4}\u{1bca0}-\u{1bca3}\u{1cf00}-\u{1cf2d}\u{1cf30}-\u{1cf46}\u{1d165}-\u{1d169}\u{1d16d}-\u{1d182}\u{1d185}-\u{1d18b}\u{1d1aa}-\u{1d1ad}\u{1d242}-\u{1d244}\u{1da00}-\u{1da36}\u{1da3b}-\u{1da6c}\u{1da75}\u{1da84}\u{1da9b}-\u{1da9f}\u{1daa1}-\u{1daaf}\u{1e8d0}-\u{1e8d6}\u{e0001}\u{e0020}-\u{e007f}\u{e0100}-\u{e01ef}]/u;

  // What ignorePunctuation leaves out: white space and punctuation, as Node has it, and not symbols.
  const SHIFTED = /[\t-\r\x85\p{Z}\p{P}]/u;
  // The marks of other scripts that only tell accents apart, which go with what they follow.
  const SHIFTED_MARK = /[\u0483-\u0487\u05b0-\u05bc\u05bf\u05c1-\u05c2\u05c7\u064b-\u065f\u0670\u0711\u0730-\u073f\u0741-\u0742\u0745-\u0746\u07eb-\u07f3\u07fd\u0818-\u0819\u081c-\u0823\u0825-\u0827\u0829-\u082d\u0859-\u085b\u0897\u089e-\u089f\u08e3-\u08e9\u08f0-\u08f2\u08f4-\u0903\u093c\u0953-\u0954\u0981-\u0983\u09bc\u09fe\u0a01-\u0a03\u0a3c\u0a70-\u0a71\u0a81-\u0a83\u0abc\u0afa-\u0aff\u0b01-\u0b03\u0b3c\u0b55\u0b82\u0c00-\u0c04\u0c3c\u0c81-\u0c83\u0cbc\u0cf3\u0d00-\u0d03\u0d81-\u0d83\u0e47-\u0e4e\u0ec8-\u0ece\u0f39\u0f7e-\u0f7f\u0f82-\u0f83\u1036-\u1038\u135d-\u135f\u17c6-\u17d1\u17dd\u1939-\u193b\u1a74-\u1a7c\u1b00-\u1b04\u1b34\u1b80-\u1b82\u1be6\u1c37\u1ced\u2cef-\u2cf1\u302a-\u302f\u3099-\u309a\ua66f\ua67c-\ua67d\ua6f0-\ua6f1\ua80b\ua880-\ua881\ua8c5\ua92b-\ua92d\ua980-\ua983\ua9b3\uaabf\uaac1\uabec\ufb1e\u{101fd}\u{10a0d}-\u{10a0f}\u{10a38}-\u{10a3a}\u{10ae5}-\u{10ae6}\u{10d24}-\u{10d27}\u{10d6a}-\u{10d6d}\u{10eab}-\u{10eac}\u{10efa}\u{10efc}\u{10f46}-\u{10f50}\u{10f82}-\u{10f85}\u{11000}-\u{11002}\u{11080}-\u{11082}\u{110ba}\u{11100}-\u{11102}\u{11173}\u{11180}-\u{11182}\u{111c9}-\u{111cc}\u{111cf}\u{11234}\u{11236}-\u{11237}\u{1123e}\u{112df}\u{112e9}\u{11300}-\u{11303}\u{1133b}-\u{1133c}\u{113ca}\u{113cc}-\u{113cd}\u{113d2}\u{11443}-\u{11446}\u{1145e}\u{114bf}-\u{114c1}\u{114c3}\u{115bc}-\u{115be}\u{115c0}\u{1163d}-\u{1163e}\u{11640}\u{116ab}-\u{116ac}\u{116b7}\u{11837}-\u{11838}\u{1183a}\u{1193b}-\u{1193c}\u{11943}\u{119de}-\u{119df}\u{11a33}\u{11a35}-\u{11a39}\u{11a96}-\u{11a98}\u{11c3c}-\u{11c3e}\u{11cb5}-\u{11cb6}\u{11d40}-\u{11d43}\u{11d95}-\u{11d96}\u{11f00}-\u{11f01}\u{11f03}\u{11f5a}\u{1612d}\u{16af0}-\u{16af4}\u{16b30}-\u{16b36}\u{16ff0}-\u{16ff1}\u{1bc9d}-\u{1bc9e}\u{1e130}-\u{1e136}\u{1e2ae}\u{1e2ec}-\u{1e2ef}\u{1e4ec}-\u{1e4ef}\u{1e5ee}-\u{1e5ef}\u{1e944}-\u{1e94a}]/u;

  function weight(letter) {
    const code = builtins.codePointAt(letter, 0);
    if ((code >= 97 && code <= 122) || (code >= 65 && code <= 90)) return LETTER_GROUP * GROUP + code;
    // Cyrillic letters sort in the root order of the Ukrainian alphabet, after Latin and Greek, as node does.
    if (code >= 0x400 && code <= 0x4ff) {
      const place = builtins.indexOf(ROOT_CYRILLIC, builtins.toLowerCase(letter));
      if (place !== -1) return LETTER_GROUP * GROUP + 0x400 + place;
    }
    if (code >= 0x621 && code <= 0x6d3) {
      const place = builtins.indexOf(ROOT_ARABIC, letter);
      if (place !== -1) return LETTER_GROUP * GROUP + 0x600 + place;
    }
    // The long vowel mark and the iteration marks of kana come before the kana.
    if (code === 0x309d || code === 0x30fc || code === 0x30fd) return LETTER_GROUP * GROUP + (code === 0x309d ? 0x303d : code === 0x30fc ? 0x303e : 0x303f);
    const index = builtins.indexOf(PUNCTUATION, letter);
    if (index >= 0) return (index === 0 ? WHITE_SPACE : PUNCTUATION_GROUP) * GROUP + index;
    if (code >= 48 && code <= 57) return DIGIT_GROUP * GROUP + code;
    if (builtins.test(SEPARATOR, letter)) return WHITE_SPACE * GROUP + code;
    if (builtins.test(LETTER, letter) || builtins.test(OTHER_MARK, letter)) return LETTER_GROUP * GROUP + code;
    if (builtins.test(NUMBER, letter)) return DIGIT_GROUP * GROUP + code;
    return (builtins.test(SIGN, letter) ? PUNCTUATION_GROUP : SYMBOL_GROUP) * GROUP + code;
  }

  // The primary weight of a letter in the alphabet of its language: its place in the order when the
  // language gives one, and after all the letters of the order otherwise.
  function alphabetWeight(order, letter) {
    const place = builtins.indexOf(order, letter);
    if (place !== -1) return LETTER_GROUP * GROUP + place;
    const standard = weight(letter);
    return standard >= LETTER_GROUP * GROUP ? standard + 0x100 : standard;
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
    return at === -1 ? weight(base) : LETTER_GROUP * GROUP + AFTER_Z + at;
  }

  // The element of a kana or of a Hebrew final letter, which differs from the letter it stands for
  // below the accents: a katakana from its hiragana and a final letter at the variant level, and a
  // small kana from the full one as a small letter from a capital. Undefined for anything else.
  function foldedElement(letter, weightOf) {
    const code = builtins.codePointAt(letter, 0);
    if (code >= 0x3041 && code <= 0x30f6) {
      const katakana = code >= 0x30a1;
      const hiragana = katakana ? code - 0x60 : code;
      if (hiragana > 0x3096) return undefined;
      const small = builtins.indexOf(SMALL_KANA, builtins.fromCharCode(hiragana)) !== -1;
      const full = !small ? hiragana : hiragana === 0x3095 ? 0x304b : hiragana === 0x3096 ? 0x3051 : hiragana + 1;
      return { weight: weightOf(builtins.fromCharCode(full)), marks: [], upper: !small, variant: 0, kana: katakana };
    }
    if (builtins.indexOf(HEBREW_FINALS, letter) !== -1) return { weight: weightOf(builtins.fromCharCode(code + 1)), marks: [], upper: false, variant: 1 };
    return undefined;
  }

  // The letter that the one at `at` makes with a madda or a hamza among its marks, which is then
  // taken out of them. The letter itself when there is none.
  function withHamza(letters, at, lower) {
    for (let j = at + 1; j < letters.length && builtins.test(MARK, letters[j]); j++) {
      if (letters[j] < "\u0653" || letters[j] > "\u0655") continue;
      const composed = builtins.normalize(lower + letters[j], "NFC");
      if (composed.length !== 1) continue;
      for (let k = j; k < letters.length - 1; k++) letters[k] = letters[k + 1];
      letters.length--;
      return composed;
    }
    return lower;
  }

  function isDigit(letter) {
    return letter >= "0" && letter <= "9";
  }

  // The text as a list of characters with their accents and case set apart.
  // With numeric, a run of digits is one element that has its number in `digits`.
  // The pieces of a text in an alphabet: a letter of the order stays whole, as o with a diaeresis is
  // not o and a mark there, and anything else is taken apart as it is in the root order.
  // A compatibility character, such as a fullwidth letter, a superscript or circled digit or a fraction, is
  // written as the characters it stands for, each marked as a variant of them, when those are letters,
  // digits or the fraction slash.
  // The characters whose compatibility form is letters, digits or the fraction slash, found in Unicode.
  const COMPATIBILITY = /[\u00aa\u00b2-\u00b3\u00b9-\u00ba\u00bc-\u00be\u01f1-\u01f3\u02b0\u02b2-\u02b3\u02b7-\u02b8\u02e1-\u02e3\u1d2c\u1d2e\u1d30-\u1d31\u1d33-\u1d3a\u1d3c\u1d3e-\u1d43\u1d47-\u1d49\u1d4d\u1d4f-\u1d50\u1d52\u1d56-\u1d58\u1d5b\u1d62-\u1d65\u1d9c\u1da0\u1dbb\u2070-\u2071\u2074-\u2079\u207f-\u2089\u2090-\u2093\u2095-\u209c\u20a8\u2102\u210a-\u210e\u2110-\u2113\u2115-\u2116\u2119-\u211d\u2120-\u2122\u2124\u2128\u212a\u212c-\u212d\u212f-\u2131\u2133-\u2134\u2139\u213b\u2145-\u2149\u2150-\u217f\u2189\u2460-\u2473\u24b6-\u24ea\u2c7c-\u2c7d\u3250-\u325f\u32b1-\u32bf\u32cc-\u32cf\u3371-\u337a\u3380-\u3381\u3383-\u338b\u338e-\u3394\u3396-\u339a\u339c-\u33a6\u33a9-\u33ad\u33b0-\u33b1\u33b3-\u33b5\u33b7-\u33bb\u33bd-\u33bf\u33c3-\u33c5\u33c8-\u33d7\u33d9-\u33dd\u33ff\ua7f1-\ua7f4\uff10-\uff19\uff21-\uff3a\uff41-\uff5a\u{107a5}\u{1ccd6}-\u{1ccf9}\u{1d400}-\u{1d454}\u{1d456}-\u{1d49c}\u{1d49e}-\u{1d49f}\u{1d4a2}\u{1d4a5}-\u{1d4a6}\u{1d4a9}-\u{1d4ac}\u{1d4ae}-\u{1d4b9}\u{1d4bb}\u{1d4bd}-\u{1d4c3}\u{1d4c5}-\u{1d505}\u{1d507}-\u{1d50a}\u{1d50d}-\u{1d514}\u{1d516}-\u{1d51c}\u{1d51e}-\u{1d539}\u{1d53b}-\u{1d53e}\u{1d540}-\u{1d544}\u{1d546}\u{1d54a}-\u{1d550}\u{1d552}-\u{1d6a3}\u{1d7ce}-\u{1d7ff}\u{1f12b}-\u{1f12e}\u{1f130}-\u{1f14f}\u{1f16a}-\u{1f16c}\u{1f190}\u{1fbf0}-\u{1fbf9}]/u;
  function expandCompatibility(text) {
    if (!builtins.test(COMPATIBILITY, text)) return text;
    let out = "";
    const chars = builtins.characters(text);
    for (let i = 0; i < chars.length; i++) {
      const lower = builtins.toLowerCase(chars[i]);
      if (EXPANSIONS[lower] !== undefined || SECONDARY[lower] !== undefined || AFTER_LETTER[lower] !== undefined) {
        out += chars[i];
        continue;
      }
      const expansion = builtins.normalize(chars[i], "NFKD");
      if (expansion !== chars[i] && builtins.test(COMPATIBLE, expansion)) {
        const code = builtins.codePointAt(chars[i], 0);
        const kind = code >= 0xff01 && code <= 0xff5e ? VARIANT_PREFIX : code >= 0x2460 && code <= 0x24ff ? "\ufdd1" : "\ufdd2";
        const parts = builtins.characters(expansion);
        for (let j = 0; j < parts.length; j++) out += kind + parts[j];
      } else {
        out += chars[i];
      }
    }
    return out;
  }

  // The pieces of text in the root order: decomposed, except that й is a letter of its own in Cyrillic.
  function rootPieces(text) {
    let source = expandCompatibility(text);
    // The short i written as two characters is the same letter.
    if (builtins.indexOf(source, "\u0306") !== -1) source = builtins.replace(builtins.replace(source, /\u0438\u0306/g, "\u0439"), /\u0418\u0306/g, "\u0419");
    if (builtins.indexOf(source, "\u0439") === -1 && builtins.indexOf(source, "\u0419") === -1) return builtins.characters(builtins.normalize(source, "NFD"));
    const pieces = [];
    const chars = builtins.characters(source);
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === "\u0439" || chars[i] === "\u0419") {
        builtins.push(pieces, chars[i]);
      } else {
        const parts = builtins.characters(builtins.normalize(chars[i], "NFD"));
        for (let j = 0; j < parts.length; j++) builtins.push(pieces, parts[j]);
      }
    }
    return pieces;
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

  function elements(text, numeric, ignorePunctuation, order, umlauts, nordic, search) {
    const weightOf = (letter) => (order === "" ? weight(letter) : alphabetWeight(order, letter));
    const afterTable = order === ORDER.az ? AFTER_LETTER_AZ : AFTER_LETTER;
    const list = [];
    list.before = NO_MARKS;
    const letters = order === "" ? rootPieces(`${text}`) : alphabetPieces(`${text}`, order);
    let pendingVariant = 0;
    // A mark on a character that was left out is left out with it.
    let shifted = false;

    for (let i = 0; i < letters.length; i++) {
      const letter = letters[i];
      const last = list[list.length - 1];
      const prefix = builtins.codePointAt(letter, 0);
      if (prefix >= 0xfdd0 && prefix <= 0xfdd2) {
        pendingVariant = prefix - 0xfdd0 + 1;
        continue;
      }
      // A search tells the Arabic tatweel apart as an accent, where a sort passes over it.
      const tatweel = search && prefix === 0x640;
      // Printable ASCII and the common Cyrillic letters are known to count.
      if ((prefix < 0x20 || (prefix > 0x7e && (prefix < 0x400 || prefix > 0x45f))) && !tatweel && builtins.test(IGNORABLE, letter)) {
        // A mark written after it does not make another letter of the one before it.
        if (last) last.apart = true;
        continue;
      }
      const variantHere = pendingVariant;
      pendingVariant = 0;

      if (tatweel || (builtins.codePointAt(letter, 0) >= 0x300 && builtins.test(MARK, letter))) {
        if (shifted) continue;
        // A dotted capital I of Turkish or Azerbaijani is an I with a dot, and is the letter i.
        if (last && last.capital && !last.apart && builtins.codePointAt(letter, 0) === 0x307) {
          last.weight = alphabetWeight(order, "i");
          last.capital = false;
          continue;
        }
        // In search, an umlaut on a, o or u is the letter e after it, marked as an accent.
        if (umlauts && builtins.codePointAt(letter, 0) === 0x308 && last && !last.apart && last.marks.length === 0 && (last.weight === weightOf("a") || last.weight === weightOf("o") || last.weight === weightOf("u"))) {
          builtins.push(list, { weight: weightOf("e"), marks: [1], upper: last.upper, variant: 0, capital: false });
          continue;
        }
        if (last) builtins.push(last.marks, builtins.codePointAt(letter, 0));
        else {
          if (list.before === NO_MARKS) list.before = [];
          builtins.push(list.before, builtins.codePointAt(letter, 0));
        }
        continue;
      }

      if (shifted && builtins.test(SHIFTED_MARK, letter)) continue;
      shifted = ignorePunctuation && builtins.test(SHIFTED, letter);
      if (shifted) continue;

      if (numeric && isDigit(letter)) {
        let end = i;
        while (end + 1 < letters.length && isDigit(letters[end + 1])) end++;
        const run = builtins.replace(builtins.join(builtins.sliceOf(letters, i, end + 1), ""), /^0+(?=\d)/, "");
        builtins.push(list, { weight: DIGIT_GROUP * GROUP + 48, marks: [], upper: false, digits: run });
        i = end;
        continue;
      }

      let lower = letter === "I" && builtins.indexOf(order, "ı") !== -1 ? "ı" : builtins.toLowerCase(letter);
      let upper = lower !== letter;
      // A fullwidth, circled or other compatibility form is never part of a letter of the language.
      if (nordic !== undefined && variantHere === 0) {
        // aa, Aa and AA are å, and the mixed one sorts between the cases of the others; aA is two letters.
        const next = letters[i + 1];
        if (nordic.aa !== undefined && lower === "a" && (next === "a" || (upper && next === "A"))) {
          const cased = upper && next === "a" ? 0.5 : upper;
          const marks = nordic.aa === "accent" ? [STROKE_BASE + AFTER_ACCENTS] : [];
          builtins.push(list, { weight: nordicWeight(nordic, "\u00e5"), marks, upper: cased, variant: nordic.aa === "variant" ? 1 : 0, doubled: true });
          i++;
          continue;
        }
        if (nordic.thorn && lower === "\u00fe") {
          builtins.push(list, { weight: weight("t"), marks: [], upper, variant: 1 });
          builtins.push(list, { weight: weight("h"), marks: [], upper, variant: 1 });
          continue;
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
          continue;
        }
      }
      // Alef, waw and yeh with a madda or a hamza are letters of their own, however they are written.
      if (lower === "\u0627" || lower === "\u0648" || lower === "\u064a") lower = withHamza(letters, i, lower);
      const folded = lower >= "\u05da" ? foldedElement(lower, weightOf) : undefined;
      if (folded !== undefined) {
        builtins.push(list, folded);
        continue;
      }
      const expansion = EXPANSIONS[lower];
      const marks = [];
      let base = lower;
      let primary = weightOf(base);
      let variant = variantHere === 0 ? 0 : VARIANT_RANK[variantHere - 1][upper ? 1 : 0];
      if (expansion) {
        // Compared as the letters it stands for, and after them when those are all there is.
        for (let j = 0; j < expansion.length - 1; j++) builtins.push(list, { weight: weightOf(expansion[j]), marks: [], upper });
        base = expansion[expansion.length - 1];
        if (VARIANT[lower]) variant = 1;
        else builtins.push(marks, 1);
        primary = weightOf(base);
      } else if (SECONDARY[lower] && builtins.indexOf(order, lower) === -1) {
        base = SECONDARY[lower];
        builtins.push(marks, STROKE_BASE + SECONDARY_RANK[lower]);
        primary = weightOf(base);
      } else if (afterTable[lower] !== undefined && builtins.indexOf(order, lower) === -1) {
        primary = weightOf(afterTable[lower]) + 0.5;
      }

      const element = { weight: primary, marks, upper, variant, capital: letter === "I" && builtins.indexOf(order, "ı") !== -1 };
      builtins.push(list, element);
    }

    return list;
  }

  // In a text of Latin and Cyrillic characters with no combining mark, each character has its elements
  // whatever stands around it, so they are worked out once and put together. The rules that look at
  // the neighbours of a letter, which are numeric, German search and the Danish and Norwegian aa, go
  // the long way.
  const ofCharacter = new builtins.SafeMap();
  function elementsOf(source, numeric, ignorePunctuation, order, umlauts, nordic, search, language) {
    if (numeric || umlauts) return elements(source, numeric, ignorePunctuation, order, umlauts, nordic, search);
    const key = (ignorePunctuation ? "p" : "-") + (nordic === undefined ? order : language);
    let table = ofCharacter.get(key);
    if (table === undefined) {
      table = { __proto__: null };
      ofCharacter.set(key, table);
    }
    const list = [];
    // A mark with no letter before it is not one of these characters.
    list.before = NO_MARKS;
    for (let i = 0; i < source.length; i++) {
      const code = builtins.codePointAt(source, i);
      // a or A with an a after it, under an accent or not, may be the letter aa.
      const doubled = nordic !== undefined && nordic.aa !== undefined && (code === 0x61 || code === 0x41) && i + 1 < source.length
        && builtins.indexOf("aA", builtins.normalize(builtins.fromCharCode(builtins.codePointAt(source, i + 1)), "NFD")[0]) !== -1;
      if (doubled || (code >= 0x300 && (code < 0x400 || code > 0x47f))) return elements(source, numeric, ignorePunctuation, order, umlauts, nordic, search);
      let own = table[code];
      if (own === undefined) own = table[code] = elements(builtins.fromCharCode(code), numeric, ignorePunctuation, order, umlauts, nordic, search);
      for (let j = 0; j < own.length; j++) builtins.push(list, own[j]);
    }
    return list;
  }

  // A sort compares the same strings again and again, so the short ones are
  // taken apart once. The count and the length are capped to keep the guest's
  // memory small.
  const known = new builtins.SafeMap();
  const KNOWN_COUNT = 1000;
  const KNOWN_LENGTH = 64;

  // The start of the cache key for each combination of the numeric, ignorePunctuation and search options.
  const FLAG_KEYS = ["--", "n-", "-p", "np", "--s", "n-s", "-ps", "nps"];
  function parsed(text, numeric, ignorePunctuation, language, search) {
    const nordic = NORDIC[language];
    // The search collation of Russian and Ukrainian is the root one, and German search writes umlauts as e.
    const order = search && (language === "ru" || language === "uk") ? "" : ORDER[language] === undefined ? "" : ORDER[language];
    const umlauts = search && language === "de";
    const source = `${text}`;
    if (source.length > KNOWN_LENGTH) return elementsOf(source, numeric, ignorePunctuation, order, umlauts, nordic, search, language);

    const key = FLAG_KEYS[(numeric ? 1 : 0) + (ignorePunctuation ? 2 : 0) + (search ? 4 : 0)] + language + "|" + source;
    let list = known.get(key);
    if (list === undefined) {
      if (known.size >= KNOWN_COUNT) known.clear();
      list = elementsOf(source, numeric, ignorePunctuation, order, umlauts, nordic, search, language);
      known.set(key, list);
    }
    return list;
  }

  // The language of the first locale given, which decides the Nordic rules and the alphabet.
  let lastTag;
  let lastLanguage = "";
  function languageOf(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return "";
    if (tag === lastTag) return lastLanguage;
    lastTag = tag;
    lastLanguage = builtins.split(builtins.toLowerCase(builtins.string(tag)), "-")[0];
    return lastLanguage;
  }

  // The collation keywords of the first tag: kn (numeric), kf (case first) and co (collation), the first of
  // each kept, and a value the keyword does not take left out, as Node leaves it out. A collation that orders
  // differently from the default is refused, as it is not written here.
  // The emoji and European ordering rules are in every language; the phone book order is German's, and the traditional order Spanish, Swedish and Finnish.
  const COLLATIONS_REFUSED = { emoji: "", eor: "", phonebk: "de", trad: "es sv fi" };
  let lastKeywordTag;
  let lastKeywords;

  function refuseCollation(collation, language) {
    const name = builtins.toLowerCase(collation);
    if (builtins.hasOwn(COLLATIONS_REFUSED, name)
      && (COLLATIONS_REFUSED[name] === "" || builtins.indexOfIn(builtins.split(COLLATIONS_REFUSED[name], " "), language) !== -1)) {
      throw new builtins.RangeError("Unsupported collation: " + name);
    }
  }

  function keywordsOf(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return {};
    if (tag === lastKeywordTag) return lastKeywords;
    const parts = builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
    const found = {};
    let at = 1;
    while (at < parts.length && parts[at].length !== 1) at++;
    // the extension starts at the singleton u, and the next singleton ends it
    while (at < parts.length && parts[at] !== "u") at = parts[at] === "x" ? parts.length : at + 1;
    for (at++; at < parts.length && parts[at].length !== 1; at++) {
      if (parts[at].length !== 2) continue;
      const key = parts[at];
      let value = "";
      while (at + 1 < parts.length && parts[at + 1].length > 2) value += (value === "" ? "" : "-") + parts[++at];
      if (builtins.hasOwn(found, key)) continue;
      found[key] = value;
    }
    const out = {};
    if (found.kn === "" || found.kn === "true") out.kn = true;
    else if (found.kn === "false") out.kn = false;
    if (found.kf === "upper" || found.kf === "lower" || found.kf === "false") out.kf = found.kf;
    if (found.co !== undefined) refuseCollation(found.co, parts[0]);
    lastKeywordTag = tag;
    lastKeywords = out;
    return out;
  }

  function sign(difference) {
    return difference < 0 ? -1 : difference > 0 ? 1 : 0;
  }

  function compareDigits(a, b) {
    return a.length !== b.length ? sign(a.length - b.length) : a < b ? -1 : a > b ? 1 : 0;
  }

  function markRank(mark) {
    if (mark >= STROKE_BASE) return mark - STROKE_BASE;
    return MARK_ORDER[mark] !== undefined ? MARK_ORDER[mark] : 0x1000 + mark;
  }

  function compareMarks(a, b) {
    for (let i = 0; i < a.length && i < b.length; i++) {
      // Two marks can have one rank.
      const difference = a[i] === b[i] ? 0 : markRank(a[i]) - markRank(b[i]);
      if (difference !== 0) return sign(difference);
    }
    return sign(a.length - b.length);
  }

  // The grammar of a language tag, as the engine reads it, with no singleton given twice.
  // Node refuses a tag that fails either check with "Invalid language tag".
  const LANGUAGE_TAG = /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*(?:-[\da-wy-z](?:-[a-z\d]{2,8})+)*(?:-x(?:-[a-z\d]{1,8})+)?$/i;

  // The tags given as a string that passed the checks, so a loop that formats with one tag checks it once. Only so many are kept.
  const checkedTags = { __proto__: null };
  let checkedCount = 0;
  function checkLocales(locales) {
    if (typeof locales === "string" && checkedTags[locales] === true) return locales;
    if (locales === null) throw new builtins.TypeError("Cannot convert undefined or null to object");
    // A string or an Intl.Locale is one tag. Anything else is read as a list, as Node reads it: what
    // has no length holds no tags, and an item that is neither a string nor an object is refused.
    const single = typeof locales === "string" || locales === undefined || (typeof locales === "object" && locales.baseName !== undefined);
    const list = single ? [locales] : builtins.object(locales);
    const size = +list.length;
    const length = size > 0 ? size - (size % 1 || 0) : 0;
    if (length <= 0 && !builtins.isArray(locales)) return undefined;
    const tags = [];
    for (let i = 0; i < length; i++) {
      if (!(i in list)) continue;
      const item = list[i];
      if (single && item === undefined) continue;
      if (!single && (item === null || (typeof item !== "string" && typeof item !== "object" && typeof item !== "function"))) {
        throw new builtins.TypeError("Language ID should be string or object.");
      }
      builtins.push(tags, item);
    }
    for (let i = 0; i < tags.length; i++) {
      const tag = builtins.string(tags[i]);
      const singletons = builtins.filter(builtins.split(builtins.split(builtins.toLowerCase(tag), "-x-")[0], "-"), (subtag) => subtag.length === 1);
      if (!builtins.test(LANGUAGE_TAG, tag) || builtins.some(singletons, (subtag, at) => builtins.indexOfIn(singletons, subtag) !== at)) {
        throw new builtins.RangeError("Invalid language tag: " + tag);
      }
    }
    if (typeof locales === "string" && checkedCount < 200) {
      checkedTags[locales] = true;
      checkedCount++;
    }
    return single ? locales : tags;
  }

  // The values the options of a collator take, as Node 26 reads them.
  const COLLATOR_OPTION_VALUES = {
    localeMatcher: ["lookup", "best fit"],
    usage: ["sort", "search"],
    sensitivity: ["base", "accent", "case", "variant"],
    caseFirst: ["upper", "lower", "false"],
  };

  const COLLATION_TYPE = /^[a-z\d]{3,8}$/i;

  function checkCollatorOptions(options) {
    if (options === null) throw new builtins.TypeError("String.prototype.localeCompare called on null or undefined");
    if (options === undefined) return;
    const optionNames = builtins.keys(COLLATOR_OPTION_VALUES);
    for (let i = 0; i < optionNames.length; i++) {
      const name = optionNames[i];
      const value = options[name];
      if (value !== undefined && builtins.indexOfIn(COLLATOR_OPTION_VALUES[name], builtins.string(value)) === -1) {
        throw new builtins.RangeError("Value " + builtins.string(value) + " out of range for String.prototype.localeCompare options property " + name);
      }
    }
    // A collation is a type of 3 to 8 letters and digits; any other text is refused, and a type the
    // sandbox does not sort by is taken as the default.
    if (options.collation !== undefined && !builtins.test(COLLATION_TYPE, builtins.string(options.collation))) {
      throw new builtins.RangeError("Invalid collation : " + builtins.string(options.collation));
    }
  }

  // The options in the order Node reads them, read once; every later look is at the copy.
  const READ_ORDER = ["usage", "localeMatcher", "collation", "numeric", "caseFirst", "sensitivity", "ignorePunctuation"];

  function readOnce(options) {
    if (options === undefined || options === null) return options;
    const read = Object(options);
    const copy = { __proto__: null };
    for (let i = 0; i < READ_ORDER.length; i++) {
      const value = read[READ_ORDER[i]];
      if (value !== undefined) copy[READ_ORDER[i]] = value;
    }
    return copy;
  }

  function localeCompare(that) {
    // The runtime is strict, so a function called on null or undefined gets that
    // as its receiver, not the global object.
    if (this === undefined || this === null) {
      throw new builtins.TypeError("String.prototype.localeCompare called on null or undefined");
    }

    // an argument that was not passed is not read from the prototype
    let locales = arguments.length > 1 ? arguments[1] : undefined;
    locales = checkLocales(locales);
    const options = readOnce(arguments.length > 2 ? arguments[2] : undefined);
    checkCollatorOptions(options);
    const keywords = keywordsOf(locales);
    if (options != null && options.collation !== undefined) refuseCollation(builtins.string(options.collation), languageOf(locales));
    const numeric = options != null && options.numeric !== undefined ? !!options.numeric : keywords.kn === true;
    const ignorePunctuation = options != null && !!options.ignorePunctuation;
    const sensitivity = options != null && options.sensitivity !== undefined ? builtins.string(options.sensitivity) : "variant";
    const search = options != null && options.usage === "search";
    const language = languageOf(locales);
    const caseFirst = options != null && options.caseFirst !== undefined ? builtins.string(options.caseFirst) : keywords.kf;
    // Danish sorts capitals first unless told otherwise, except in a search.
    const upperFirst = caseFirst === "upper" || (caseFirst === undefined && language === "da" && !search);
    const a = parsed(`${this}`, numeric, ignorePunctuation, language, search);
    const b = parsed(`${that}`, numeric, ignorePunctuation, language, search);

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
      // The marks before the first letter come first among the accents.
      if (a.before !== b.before) {
        const order = compareMarks(a.before, b.before);
        if (order !== 0) return order;
      }
      for (let i = 0; i < a.length; i++) {
        const order = compareMarks(a[i].marks, b[i].marks);
        if (order !== 0) return order;
      }
    }
    if (sensitivity === "accent") return 0;

    // Position by position, a capital comes after a small letter and its fullwidth, circled and ligature
    // forms, which are told apart among themselves only when both are of one case; the other compatibility
    // forms come after every case, and so does the Danish aa when neither case is put first.
    const caseOrdered = upperFirst || caseFirst === "lower";
    for (let i = 0; i < a.length; i++) {
      const variantA = sensitivity === "variant" ? a[i].variant || 0 : 0;
      const variantB = sensitivity === "variant" ? b[i].variant || 0 : 0;
      if (variantA >= VARIANT_RANK[2][0] || variantB >= VARIANT_RANK[2][0] || (!caseOrdered && (a[i].doubled || b[i].doubled))) {
        if (variantA !== variantB) return sign(variantA - variantB);
      }
      // Hiragana comes before katakana, ahead of the small and full forms unless one of them is put first.
      const kana = sensitivity === "variant" && a[i].kana !== b[i].kana ? (a[i].kana ? 1 : -1) : 0;
      if (kana !== 0 && !caseOrdered) return kana;
      if (a[i].upper !== b[i].upper) return a[i].upper < b[i].upper !== upperFirst ? -1 : 1;
      if (kana !== 0) return kana;
      if (variantA !== variantB) return sign(variantA - variantB);
    }
    return 0;
  }

  return { localeCompare, keywordsOf };
})
