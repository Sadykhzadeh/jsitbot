// What String.prototype.localeCompare needs only for text outside Latin and Cyrillic: the marks of
// the other scripts that count only as accents, the places of the Arabic letters and of the kana, and
// the Hebrew final letters. collate.js evaluates this when a comparison first meets such a character.
(function (builtins) {
  "use strict";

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
  // Where the marks sort among the accents when that is not by their code point.
  const RANKS = {
    __proto__: null,
    // Marks of other scripts that node does not order by their code point, placed among the values
    // of 0x1000 and the code point that the rest have: the dakuten and handakuten, the Hebrew
    // shin dot, sin dot, dagesh and rafe, an Arabic vowel and the Devanagari nukta.
    0x3099: 0x1340, 0x309a: 0x1341, 0xff9e: 0x1340, 0xff9f: 0x1341,
    0x5ba: 0x15b9, 0x5c7: 0x15b8, 0x5c2: 0x15bb + 0.1, 0x5c1: 0x15bb + 0.2, 0x5bc: 0x15bb + 0.3, 0x5bf: 0x15bb + 0.4,
    0x65f: 0x1655 + 0.5, 0x951: 0x18f0, 0x952: 0x18f1, 0x954: 0x18f2, 0x953: 0x18f3, 0x93c: 0x18f4,
  };

  // The place of a letter among the letters, when it is not its code point.
  function place(code, letter) {
    if (code <= 0x6d3) {
      const at = builtins.indexOf(ROOT_ARABIC, letter);
      return at === -1 ? undefined : 0x600 + at;
    }
    // The long vowel mark and the iteration marks of kana come before the kana.
    return code === 0x309d ? 0x303d : code === 0x30fc ? 0x303e : code === 0x30fd ? 0x303f : undefined;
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

  return { mark: MARK, otherMark: OTHER_MARK, ranks: RANKS, place, foldedElement, withHamza };
})
