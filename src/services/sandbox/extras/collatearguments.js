// The arguments of String.prototype.localeCompare: the locales and the options are checked and read
// here, and the keywords of a tag taken from it. collate.js evaluates this when a comparison is first
// given either.
(function (builtins) {
  "use strict";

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

  return { checkLocales, readOnce, checkCollatorOptions, keywordsOf, refuseCollation };
})
