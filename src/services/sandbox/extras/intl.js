// Intl.NumberFormat, Intl.Collator, Intl.DateTimeFormat, Intl.PluralRules,
// Intl.ListFormat, Intl.RelativeTimeFormat and Intl.Segmenter, for the guest. Evaluated the
// first time the code asks for `Intl`; see lazyGlobals in guest.js.
//
// They are the toLocaleString of numbers, the localeCompare of strings and the
// toLocaleString of dates under another name, with the same formatting and the
// same limits (see number.js, collate.js and date.js). PluralRules,
// ListFormat and RelativeTimeFormat are written out here and know English only.
// `hostTimeZone` is the zone of the process, which executionWrapper puts around this source.
// `host` is the set of host functions, which hands out the date extra's parts.
// `builtins` holds the built-ins captured before the program ran; see captured in guest.js.
(function (registerInspector, seeds, host, builtins) {
  "use strict";

  function define(object, name, value) {
    builtins.defineProperty(object, name, { value, writable: true, configurable: true, enumerable: false });
  }

  // Options that were given, in the order resolvedOptions lists them.
  function snapshot(options, names) {
    const out = { __proto__: null };
    if (options === undefined || options === null) return out;
    for (let i = 0; i < names.length; i++) {
      const value = options[names[i]];
      if (value !== undefined) out[names[i]] = value;
    }
    return out;
  }

  const COMPACT_WORDS = ["K", "M", "B", "T", "k", "m", "bn", "tn", "thousand", "million", "billion", "trillion"];

  // The fraction digits a currency has by default. The number formatter knows them,
  // and a zero written with the code has no symbol that could hold a point.
  function currencyDigits(code) {
    const text = builtins.numberToLocaleString(0, "en-US", { style: "currency", currency: code, currencyDisplay: "code" });
    const point = builtins.indexOf(text, ".");
    return point === -1 ? 0 : text.length - point - 1;
  }

  // Cuts what the number formatter wrote into the parts formatToParts names.
  // Its output has one shape, so each piece is told by what it is made of.
  // The separators and percent form of the languages whose numbers are written
  // with their own, as the sandbox formats them (see number.js).
  const LOCAL_SEPARATORS = {
    ru: { group: "\u00a0", percent: "\u00a0%", nan: "не\u00a0число" },
    uk: { group: "\u00a0", percent: "%", nan: "NaN" },
    az: { group: ".", percent: "%", nan: "NaN" },
    tr: { group: ".", percent: "%", percentFirst: true, nan: "NaN" },
    de: { group: ".", percent: "\u00a0%", nan: "NaN" },
    fr: { group: "\u202f", percent: "\u00a0%", nan: "NaN" },
    es: { group: ".", percent: "\u00a0%", nan: "NaN", minimumGrouping: true },
  };
  const LOCAL_LANGUAGES = ["ru", "uk", "az", "tr", "de", "fr", "es"];
  // The other languages whose numbers are written (see number.js), as the language alone or with its home region.
  const NUMBER_TAG = /^(?:it|it-IT|pt|pt-BR|ja|ja-JP|zh|zh-CN|ko|ko-KR|nl|nl-NL|pl|pl-PL|sv|sv-SE|da|da-DK|cs|cs-CZ|id|id-ID|vi|vi-VN|th|th-TH|el|el-GR|ro|ro-RO|hu|hu-HU|fi|fi-FI|nb|nb-NO|hi|hi-IN)$/i;

  function numberTag(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    return tag !== undefined && builtins.test(NUMBER_TAG, builtins.string(tag)) ? builtins.string(tag) : undefined;
  }

  // The locale a number format reports for such a tag, written as the tag is.
  function numberLocale(locales) {
    const tag = numberTag(locales);
    if (tag === undefined) return localLocale(locales);
    if (builtins.test(/^nb-NO$/i, tag)) return "nb";
    const parts = builtins.split(tag, "-");
    return parts.length === 1 ? builtins.toLowerCase(parts[0]) : builtins.toLowerCase(parts[0]) + "-" + builtins.toUpperCase(parts[1]);
  }

  // Whether the formatter wrote a number of these languages itself: only the options below are written; the rest is
  // what the engine writes.
  function numberWritten(layout) {
    if (layout.notation !== undefined && layout.notation !== "standard") return false;
    if (layout.style === "unit") return false;
    if (layout.style !== "currency") return true;
    if (layout.currencyDisplay === "name" || layout.currencyDisplay === "narrowSymbol") return false;
    return true;
  }

  // The parts of a number in one of these languages, read from the text: the separators are found by writing a number
  // that has all of them, and a character is one of them only between digits.
  function numberTextParts(text, tag) {
    const probe = builtins.numberToLocaleString(-1234567.5, tag, { minimumFractionDigits: 1 });
    let at = 0;
    while (!builtins.test(/\d/, probe[at])) at++;
    const minus = builtins.slice(probe, 0, at);
    let end = at;
    while (builtins.test(/\d/, probe[end])) end++;
    const group = probe[end];
    const decimal = probe[probe.length - 2];
    const nan = builtins.numberToLocaleString(NaN, tag);
    const parts = [];
    let seenDecimal = false;
    let i = 0;
    const digit = (c) => c !== undefined && c >= "0" && c <= "9";
    while (i < text.length) {
      const c = text[i];
      const last = parts.length === 0 ? "" : parts[parts.length - 1].type;
      if (digit(c)) {
        let end = i;
        while (digit(text[end])) end++;
        builtins.push(parts, { type: seenDecimal ? "fraction" : "integer", value: builtins.slice(text, i, end) });
        i = end;
      } else if (c === decimal && (last === "integer" || last === "fraction") && digit(text[i + 1])) {
        seenDecimal = true;
        builtins.push(parts, { type: "decimal", value: c });
        i++;
      } else if (c === group && last === "integer" && digit(text[i + 1])) {
        builtins.push(parts, { type: "group", value: c });
        i++;
      } else if (builtins.startsWith(text, nan, i)) {
        builtins.push(parts, { type: "nan", value: nan });
        i += nan.length;
      } else if (minus !== "" && builtins.startsWith(text, minus, i)) {
        builtins.push(parts, { type: "minusSign", value: minus });
        i += minus.length;
      } else if (c === "+") {
        builtins.push(parts, { type: "plusSign", value: c });
        i++;
      } else if (c === "%") {
        builtins.push(parts, { type: "percentSign", value: c });
        i++;
      } else if (c === "\u221e") {
        builtins.push(parts, { type: "infinity", value: c });
        i++;
      } else if (c === "(" || c === ")" || c === " " || c === "\u00a0") {
        builtins.push(parts, { type: "literal", value: c });
        i++;
      } else {
        let end = i;
        while (end < text.length && !digit(text[end]) && !builtins.test(/[ \u00a0()+%\u221e]/, text[end]) && !(minus !== "" && builtins.startsWith(text, minus, end)) && !builtins.startsWith(text, nan, end)) end++;
        builtins.push(parts, { type: "currency", value: builtins.slice(text, i, end) });
        i = end;
      }
    }
    return parts;
  }

  // The parts of a number in one of those languages, from the parts of the same
  // number in English with the separators, the percent sign and the NaN word swapped.
  function localParts(english, form) {
    const parts = numberParts(english);
    const percent = builtins.some(parts, (part) => part.type === "percentSign");
    const out = [];
    let placed = false;
    for (let p = 0; p < parts.length; p++) {
      const part = parts[p];
      if (part.type === "percentSign") continue;
      const sign = part.type === "minusSign" || part.type === "plusSign";
      if (percent && form.percentFirst && !placed && !sign) {
        builtins.push(out, { type: "percentSign", value: "%" });
        placed = true;
      }
      if (part.type === "group") builtins.push(out, { type: "group", value: form.group });
      else if (part.type === "decimal") builtins.push(out, { type: "decimal", value: "," });
      else if (part.type === "nan") builtins.push(out, { type: "nan", value: form.nan });
      else builtins.push(out, part);
    }
    if (percent && !form.percentFirst) {
      if (form.percent.length > 1) builtins.push(out, { type: "literal", value: "\u00a0" });
      builtins.push(out, { type: "percentSign", value: "%" });
    }
    return out;
  }

  // The parts of a currency amount in one of those languages. The number is what localParts made of it; the
  // symbol, the signs, the brackets and the spaces round it are read from the text the formatter wrote, as the
  // symbol and its place are the language's own.
  function currencyParts(text, local) {
    const number = builtins.filter(local, (part) => part.type !== "currency" && part.type !== "literal" && part.type !== "minusSign" && part.type !== "plusSign");
    const at = builtins.indexOf(text, builtins.join(builtins.map(number, (part) => part.value), ""));
    const parts = [];
    function around(piece) {
      let run = "";
      for (let i = 0; i <= piece.length; i++) {
        const c = piece[i];
        const sign = c === "-" || c === "+";
        const literal = c === "(" || c === ")" || c === " " || c === "\u00a0";
        if (c !== undefined && !sign && !literal) {
          run += c;
          continue;
        }
        if (run !== "") builtins.push(parts, { type: "currency", value: run });
        run = "";
        if (sign) builtins.push(parts, { type: c === "-" ? "minusSign" : "plusSign", value: c });
        else if (literal) builtins.push(parts, { type: "literal", value: c });
      }
    }
    around(builtins.slice(text, 0, at));
    for (let i = 0; i < number.length; i++) builtins.push(parts, number[i]);
    around(builtins.slice(text, at + builtins.join(builtins.map(number, (part) => part.value), "").length));
    return parts;
  }

  function numberParts(text) {
    const parts = [];
    let point = false;
    let exponent = false;
    let i = 0;

    function add(type, value) {
      builtins.push(parts, { type, value });
    }

    while (i < text.length) {
      const c = text[i];
      if (c >= "0" && c <= "9") {
        let end = i;
        while (end < text.length && text[end] >= "0" && text[end] <= "9") end++;
        add(exponent ? "exponentInteger" : point ? "fraction" : "integer", builtins.slice(text, i, end));
        i = end;
        continue;
      }

      const last = parts.length === 0 ? "" : parts[parts.length - 1].type;
      if (c === "," || c === ".") {
        if (c === ".") point = true;
        add(c === "," ? "group" : "decimal", c);
      } else if (c === "-" || c === "+") {
        add(c === "+" ? "plusSign" : exponent ? "exponentMinusSign" : "minusSign", c);
      } else if (c === "%") {
        add("percentSign", c);
      } else if (c === "\u221e") {
        add("infinity", c);
      } else if (c === "(" || c === ")" || c === " " || c === "\u00a0") {
        add("literal", c);
      } else if (builtins.startsWith(text, "NaN", i)) {
        add("nan", "NaN");
        i += 3;
        continue;
      } else if ((c === "E" || c === "e") && (last === "integer" || last === "fraction")) {
        exponent = true;
        add("exponentSeparator", c);
      } else {
        let end = i;
        // A narrow no-break space can sit inside a symbol (F CFA), so only a plain space ends a run.
        while (end < text.length && !builtins.test(/[\d \u00a0()+\-.,%\u221e]/, text[end]) && !builtins.startsWith(text, "NaN", end)) end++;
        const run = builtins.slice(text, i, end);
        const afterNumber = last === "integer" || last === "fraction" || (last === "literal" && parts.length > 1 && parts[parts.length - 2].type !== "currency");
        add(afterNumber && builtins.indexOfIn(COMPACT_WORDS, run) !== -1 ? "compact" : "currency", run);
        i = end;
        continue;
      }
      i++;
    }
    return parts;
  }

  // In a unit style the unit is what the formatter writes after the number, with a space
  // before it when the form has one. The number without its unit is parsed as a number, so
  // a compact letter such as the K of 12KB is cut off from a unit that starts with one.
  function unitStyleParts(text, bare) {
    const parts = numberParts(bare);
    const rest = builtins.slice(text, bare.length);
    if (rest.length === 0) return parts;
    const space = rest[0] === " " || rest[0] === "\u00a0";
    if (space) builtins.push(parts, { type: "literal", value: rest[0] });
    builtins.push(parts, { type: "unit", value: space ? builtins.slice(rest, 1) : rest });
    return parts;
  }

  // The values Intl.NumberFormat takes for its options, as Node 26 reads them; the
  // same list as toLocaleString in number.js.
  const NUMBER_OPTION_VALUES = {
    style: ["decimal", "percent", "currency", "unit"],
    currencyDisplay: ["code", "symbol", "narrowSymbol", "name"],
    currencySign: ["standard", "accounting"],
    unitDisplay: ["short", "narrow", "long"],
    notation: ["standard", "scientific", "engineering", "compact"],
    compactDisplay: ["short", "long"],
    signDisplay: ["auto", "never", "always", "exceptZero", "negative"],
    roundingMode: ["ceil", "floor", "expand", "trunc", "halfCeil", "halfFloor", "halfExpand", "halfTrunc", "halfEven"],
  };

  // The options a number format reads, read once by its constructor so that a getter is not called again by each format.
  const NUMBER_OPTION_NAMES = [
    "style", "currency", "currencyDisplay", "currencySign", "unit", "unitDisplay", "notation", "minimumIntegerDigits",
    "minimumFractionDigits", "maximumFractionDigits", "minimumSignificantDigits", "maximumSignificantDigits",
    "roundingIncrement", "roundingMode", "roundingPriority", "trailingZeroDisplay", "compactDisplay", "useGrouping", "signDisplay",
  ];

  // formatRange and formatRangeToParts. Node joins the two ends with an en dash and puts the parts of
  // each end on its own side; the ends are spaced from the dash where a sign, a symbol or a suffix
  // stands by them, and a range whose ends format alike is "~" and the text once. Only English is
  // written here, in the styles and options the rules above were checked for.
  const RANGE_SPACED_TYPES = ["currency", "percentSign", "minusSign", "plusSign", "compact", "exponentSeparator", "exponentInteger", "exponentMinusSign"];

  function rangeEndCheck(value, which) {
    if (value === undefined) throw new builtins.TypeError("Invalid " + which + " : undefined");
    if (typeof value !== "bigint" && builtins.numberIsNaN(builtins.number(value))) throw new builtins.RangeError("Invalid " + which + " : " + builtins.string(value));
  }

  function sideParts(parts, source) {
    return builtins.map(parts, (part) => builtins.assign({ __proto__: null }, part, { source }));
  }

  function rangeParts(start, end, spaced, alike) {
    if (alike) return sideParts(builtins.concat([{ type: "approximatelySign", value: "~" }], sideParts(start, "shared")), "shared");
    const dash = { type: "literal", value: spaced ? " – " : "–", source: "shared" };
    return builtins.concat(sideParts(start, "startRange"), dash, sideParts(end, "endRange"));
  }

  // The parts of the number itself; a sign, a symbol or a suffix stands before or after them.
  const RANGE_NUMBER_TYPES = ["integer", "group", "decimal", "fraction", "nan", "infinity", "exponentSeparator", "exponentMinusSign", "exponentInteger"];

  function sameParts(left, right) {
    if (left.length !== right.length) return false;
    for (let i = 0; i < left.length; i++) if (left[i].type !== right[i].type || left[i].value !== right[i].value) return false;
    return true;
  }

  // Where the number of an end starts and stops, leaving out what stands around it. The percent sign of
  // a compact number is a unit around the rest.
  function rangeAffixes(parts) {
    let from = 0;
    let to = parts.length;
    const unit = to > 0 && parts[to - 1].type === "unit" ? to - 1 : to;
    to = unit;
    while (from < to && builtins.indexOfIn(RANGE_NUMBER_TYPES, parts[from].type) === -1) from++;
    while (to > from && builtins.indexOfIn(RANGE_NUMBER_TYPES, parts[to - 1].type) === -1) to--;
    // The space after a code such as CHF belongs to the number: it is not written before an infinity,
    // and the code is one with or without it.
    while (from > 0 && parts[from - 1].type === "literal") from--;
    const between = (first, end) => builtins.filter(parts, (part, i) => i >= first && i < end);
    return { before: between(0, from), number: between(from, to), after: between(to, unit), unit: between(unit, parts.length) };
  }

  // Node writes once what both ends have around their numbers, when it is more than one character, as in
  // -$2.00–1.00, US$1.00–2.00 and +100–200%, and leaves a single sign or symbol on both ends.
  function collapsedRange(start, end) {
    const from = rangeAffixes(start);
    const to = rangeAffixes(end);
    const around = sameParts(from.before, to.before) && sameParts(from.after, to.after)
      && joinedValues(builtins.concat(from.before, from.after)).length > 1;
    const unit = from.unit.length > 0 && sameParts(from.unit, to.unit);
    const side = (split) => builtins.concat(around ? [] : split.before, split.number, around ? [] : split.after, unit ? [] : split.unit);
    return {
      before: around ? from.before : [],
      start: side(from),
      end: around ? builtins.filter(side(to), (part) => part.type !== "literal") : side(to),
      after: builtins.concat(around ? from.after : [], unit ? from.unit : []),
    };
  }

  function numberRangeParts(start, end, partsOf, format, layout, reported) {
    rangeEndCheck(start, "start");
    rangeEndCheck(end, "end");
    if (builtins.toLowerCase(builtins.split(reported, "-")[0]) !== "en") {
      throw new builtins.RangeError("Intl.NumberFormat.prototype.formatRange is not written for this locale");
    }
    if (layout.style === "unit" || layout.currencyDisplay === "code" || layout.currencyDisplay === "name" || layout.currencySign === "accounting" || layout.compactDisplay === "long") {
      throw new builtins.RangeError("Intl.NumberFormat.prototype.formatRange is not written for these options");
    }
    const from = partsOf(start);
    const to = partsOf(end);
    // Node spaces the dash by the start alone: 0–-0 but -0 – 0.
    // Two different numbers on two sides of zero, -0 included in the negative one, stay two, even when
    // their sign is not shown.
    const first = builtins.number(start);
    const second = builtins.number(end);
    const negative = (number) => number < 0 || 1 / number < 0;
    const alike = format(start) === format(end) && (first === second || negative(first) === negative(second));
    const collapsed = alike ? { before: [], start: from, end: to, after: [] } : collapsedRange(from, to);
    const spaced = builtins.some(collapsed.start, (part) => builtins.indexOfIn(RANGE_SPACED_TYPES, part.type) !== -1);
    return builtins.concat(sideParts(collapsed.before, "shared"), rangeParts(collapsed.start, collapsed.end, spaced, alike), sideParts(collapsed.after, "shared"));
  }

  function joinedValues(parts) {
    return builtins.join(builtins.map(parts, (part) => part.value), "");
  }

  class NumberFormat {
    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("Intl.NumberFormat called on null or undefined");
      const reported = numberLocale(locales);
      checkMatcher(options, "NumberFormat");
      checkNumbering(locales, options);
      options = snapshot(options, NUMBER_OPTION_NAMES);
      const asked = options;
      const optionNames = builtins.keys(NUMBER_OPTION_VALUES);
      for (let i = 0; i < optionNames.length; i++) choose(asked, optionNames[i], NUMBER_OPTION_VALUES[optionNames[i]], undefined, "NumberFormat");
      if (asked.currency !== undefined && !builtins.test(/^[A-Za-z]{3}$/, builtins.string(asked.currency))) {
        throw new builtins.RangeError("Invalid currency code : " + builtins.string(asked.currency));
      }
      if (asked.style === "unit" && asked.unit === undefined) throw new builtins.TypeError("Invalid unit argument for Intl.NumberFormat() ''");
      // the arguments are checked now, as a constructor does, not at the first format
      try {
        builtins.numberToLocaleString(0, locales, options);
      } catch (error) {
        if (builtins.isInstance(error, builtins.RangeError)) {
          throw new builtins.RangeError(builtins.replace(builtins.replace(error.message, " for Number.prototype.toLocaleString options", " for Intl.NumberFormat options"), "for Number.prototype.toLocaleString() ", "for Intl.NumberFormat() "));
        }
        throw error;
      }

      const formatWith = (value, withOptions, tag = locales) => {
        if (typeof value === "bigint") return builtins.bigintToLocaleString(value, tag, withOptions);
        const exact = typeof value === "string" ? host.extra("number").exactText(value, tag, withOptions) : undefined;
        return exact === undefined ? builtins.numberToLocaleString(builtins.number(value), tag, withOptions) : exact;
      };
      const format = (value) => formatWith(value, options);
      define(this, "format", format);
      const layout = snapshot(options, ["style", "notation", "currencyDisplay", "currencySign", "compactDisplay"]);
      const bareOptions = builtins.assign({ __proto__: null }, options, { style: undefined, unit: undefined, unitDisplay: undefined });
      const partsOf = (value) => {
        const text = format(value);
        if (builtins.indexOfIn(LOCAL_LANGUAGES, builtins.toLowerCase(builtins.split(reported, "-")[0])) !== -1) {
          const form = LOCAL_SEPARATORS[builtins.toLowerCase(builtins.split(reported, "-")[0])];
          const grouped = form.minimumGrouping && options.useGrouping === undefined ? builtins.assign({ __proto__: null }, options, { useGrouping: "min2" }) : options;
          const english = formatWith(value, grouped, "en-US");
          const local = localParts(english, form);
          return layout.style === "currency" ? currencyParts(text, local) : local;
        }
        if (numberTag(locales) !== undefined && numberWritten(layout)) return numberTextParts(text, numberTag(locales));
        if (layout.style === "unit") {
          // A region of English with units of its own has its number left to the engine, unit and all, while
          // the bare number would be written here, so the parts are then read from the text alone.
          const bare = formatWith(value, bareOptions);
          return builtins.startsWith(text, bare) ? unitStyleParts(text, bare) : numberParts(text);
        }
        if (layout.style === "currency" && layout.currencyDisplay === "name") {
          // The number has no space in it, so the name is everything after the first one, as one part.
          const space = builtins.indexOf(text, " ");
          const parts = numberParts(builtins.slice(text, 0, space));
          builtins.push(parts, { type: "literal", value: " " });
          builtins.push(parts, { type: "currency", value: builtins.slice(text, space + 1) });
          return parts;
        }
        // a compact percent has its sign tagged as a unit
        if (layout.style === "percent" && layout.notation === "compact") return builtins.map(numberParts(text), (part) => (part.type === "percentSign" ? { type: "unit", value: part.value } : part));
        return numberParts(text);
      };
      define(this, "formatToParts", partsOf);
      define(this, "formatRangeToParts", (start, end) => numberRangeParts(start, end, partsOf, format, layout, reported));
      define(this, "formatRange", (start, end) => joinedValues(numberRangeParts(start, end, partsOf, format, layout, reported)));
      define(this, "resolvedOptions", () => {
        const asked = snapshot(options, [
          "style", "currency", "currencyDisplay", "currencySign", "unit", "unitDisplay", "minimumIntegerDigits",
          "minimumFractionDigits", "maximumFractionDigits", "minimumSignificantDigits", "maximumSignificantDigits",
          "useGrouping", "notation", "compactDisplay", "signDisplay", "roundingIncrement", "roundingMode", "roundingPriority", "trailingZeroDisplay",
        ]);
        const style = asked.style === undefined ? "decimal" : builtins.string(asked.style);
        const out = { locale: reported, numberingSystem: "latn", style };
        if (style === "currency") {
          out.currency = builtins.toUpperCase(builtins.string(asked.currency));
          out.currencyDisplay = asked.currencyDisplay === undefined ? "symbol" : asked.currencyDisplay;
          out.currencySign = asked.currencySign === undefined ? "standard" : asked.currencySign;
        } else if (style === "unit") {
          out.unit = asked.unit;
          out.unitDisplay = asked.unitDisplay === undefined ? "short" : asked.unitDisplay;
        }
        out.minimumIntegerDigits = asked.minimumIntegerDigits === undefined ? 1 : builtins.floor(builtins.number(asked.minimumIntegerDigits));
        const sigAsked = asked.minimumSignificantDigits !== undefined || asked.maximumSignificantDigits !== undefined;
        const fracAsked = asked.minimumFractionDigits !== undefined || asked.maximumFractionDigits !== undefined;
        // A compact number with no digits asked for is rounded to two significant digits, or to whole
        // numbers when that is the nearer, as Node does; the priority reads morePrecision for it.
        const compactDigits = asked.notation === "compact" && !sigAsked && !fracAsked && (asked.roundingPriority === undefined || asked.roundingPriority === "auto");
        const priority = compactDigits ? "morePrecision" : asked.roundingPriority === undefined ? "auto" : builtins.string(asked.roundingPriority);
        if (!sigAsked || priority !== "auto") {
          // A currency's own digits are the defaults in the standard notation only.
          const money = style === "currency" && (asked.notation === undefined || builtins.string(asked.notation) === "standard");
          const base = money ? currencyDigits(out.currency) : 0;
          const top = money ? base : style === "percent" ? 0 : 3;
          const min = asked.minimumFractionDigits === undefined ? undefined : builtins.floor(builtins.number(asked.minimumFractionDigits));
          const max = asked.maximumFractionDigits === undefined ? undefined : builtins.floor(builtins.number(asked.maximumFractionDigits));
          out.minimumFractionDigits = compactDigits ? 0 : min === undefined ? builtins.min(base, max === undefined ? base : max) : min;
          out.maximumFractionDigits = compactDigits ? 0 : max === undefined ? builtins.max(top, out.minimumFractionDigits) : max;
        }
        if (sigAsked || priority !== "auto") {
          out.minimumSignificantDigits = asked.minimumSignificantDigits === undefined ? 1 : builtins.floor(builtins.number(asked.minimumSignificantDigits));
          out.maximumSignificantDigits = asked.maximumSignificantDigits === undefined ? (compactDigits ? 2 : 21) : builtins.floor(builtins.number(asked.maximumSignificantDigits));
        }
        const grouping = asked.useGrouping;
        const compact = asked.notation === "compact" ? "min2" : "auto";
        if (grouping === undefined) out.useGrouping = compact;
        else if (grouping === true) out.useGrouping = "always";
        else if (!grouping) out.useGrouping = false;
        else out.useGrouping = builtins.indexOfIn(["always", "auto", "min2"], builtins.string(grouping)) !== -1 ? builtins.string(grouping) : compact;
        out.notation = asked.notation === undefined ? "standard" : asked.notation;
        if (out.notation === "compact") out.compactDisplay = asked.compactDisplay === undefined ? "short" : asked.compactDisplay;
        out.signDisplay = asked.signDisplay === undefined ? "auto" : asked.signDisplay;
        // stripIfInteger reports the priority as auto, as Node does.
        const trailingZeros = asked.trailingZeroDisplay === undefined ? "auto" : builtins.string(asked.trailingZeroDisplay);
        out.roundingIncrement = asked.roundingIncrement === undefined ? 1 : builtins.floor(builtins.number(asked.roundingIncrement));
        out.roundingMode = asked.roundingMode === undefined ? "halfExpand" : builtins.string(asked.roundingMode);
        out.roundingPriority = trailingZeros === "stripIfInteger" ? "auto" : priority;
        out.trailingZeroDisplay = trailingZeros;
        return out;
      });
    }
  }

  // in the order Node reads them
  const COLLATOR_OPTION_NAMES = ["usage", "localeMatcher", "collation", "numeric", "caseFirst", "sensitivity", "ignorePunctuation"];

  // The keywords of the tag that the collator kept, which the options asked for did not change, written after the locale.
  function collatorExtension(keywords, asked) {
    let text = "";
    if (keywords.kf !== undefined && (asked.caseFirst === undefined || builtins.string(asked.caseFirst) === keywords.kf)) text += "-kf-" + keywords.kf;
    if (keywords.kn !== undefined && (asked.numeric === undefined || Boolean(asked.numeric) === keywords.kn)) text += keywords.kn ? "-kn" : "-kn-false";
    return text === "" ? "" : "-u" + text;
  }

  class Collator {
    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("Intl.Collator called on null or undefined");
      options = snapshot(options, COLLATOR_OPTION_NAMES);
      checkMatcher(options, "Collator");
      const asked = options;
      choose(asked, "usage", ["sort", "search"], undefined, "Collator");
      choose(asked, "sensitivity", ["base", "accent", "case", "variant"], undefined, "Collator");
      choose(asked, "caseFirst", ["upper", "lower", "false"], undefined, "Collator");
      // the collation is checked now, as localeCompare checks it when it is given
      builtins.localeCompare("", "", locales, options);
      const keywords = host.extra("collate").keywordsOf(locales);
      const reported = collatorLocale(locales);
      const compare = (a, b) => builtins.localeCompare(builtins.string(a), builtins.string(b), locales, options);
      define(this, "compare", compare);
      define(this, "resolvedOptions", () => {
        const asked = snapshot(options, COLLATOR_OPTION_NAMES);
        return {
          locale: reported + collatorExtension(keywords, asked),
          usage: asked.usage === undefined ? "sort" : asked.usage,
          sensitivity: asked.sensitivity === undefined ? "variant" : asked.sensitivity,
          ignorePunctuation: asked.ignorePunctuation === undefined ? false : Boolean(asked.ignorePunctuation),
          collation: "default",
          numeric: asked.numeric === undefined ? keywords.kn === true : Boolean(asked.numeric),
          // Danish puts capitals first of itself, except in a search.
          caseFirst: asked.caseFirst === undefined ? (keywords.kf === undefined ? (reported === "da" && asked.usage !== "search" ? "upper" : "false") : keywords.kf) : builtins.string(asked.caseFirst),
        };
      });
    }
  }

  const FORMAT_FIELDS = [
    "weekday", "year", "month", "day", "dayPeriod", "hour", "minute", "second", "fractionalSecondDigits", "dateStyle", "timeStyle",
  ];

  // The zones that mean UTC, as in date.js
  const UTC_ZONES = ["utc", "gmt", "etc/utc", "etc/gmt"];
  const RESOLVED_FIELDS = [
    "weekday", "era", "year", "month", "day", "dayPeriod", "hour", "minute", "second", "fractionalSecondDigits",
    "timeZoneName", "dateStyle", "timeStyle",
  ];

  const DATE_FORMAT_FIELDS = ["weekday", "year", "month", "day", "dateStyle"];
  const TIME_FORMAT_FIELDS = ["hour", "minute", "second", "fractionalSecondDigits", "timeStyle"];
  // Every option the formats read, copied once when the formatter is made.
  // in the order Node reads them; localeMatcher is read before them, by checkMatcher
  const DATE_OPTION_NAMES = [
    "calendar", "numberingSystem", "hour12", "hourCycle", "timeZone", "weekday", "era", "year", "month", "day", "dayPeriod",
    "hour", "minute", "second", "fractionalSecondDigits", "timeZoneName", "formatMatcher", "dateStyle", "timeStyle",
  ];

  // The dates of a range: a missing or an invalid one is refused as formatToParts refuses it.
  function rangeDate(date) {
    if (date === undefined) throw new builtins.TypeError("Invalid time value");
    const when = new Date(builtins.number(date));
    if (builtins.getTime(when) !== builtins.getTime(when)) throw new builtins.RangeError("Invalid time value");
    return when;
  }

  // The options a range is written for: English, no time, numeric month and day, and a weekday only by itself.
  const DATE_RANGE_REFUSED = ["dateStyle", "timeStyle", "hour", "minute", "second", "fractionalSecondDigits", "dayPeriod", "era", "timeZoneName"];

  function dateRangeCheck(reported, given) {
    if (builtins.toLowerCase(builtins.split(reported, "-")[0]) !== "en") {
      throw new builtins.RangeError("Intl.DateTimeFormat.prototype.formatRange is not written for this locale");
    }
    const month = given.month;
    const refused = builtins.some(DATE_RANGE_REFUSED, (name) => given[name] !== undefined)
      || (month !== undefined && month !== "numeric")
      || (given.day !== undefined && given.day !== "numeric")
      || (given.weekday !== undefined && (month !== undefined || given.day !== undefined || given.year !== undefined));
    if (refused) throw new builtins.RangeError("Intl.DateTimeFormat.prototype.formatRange is not written for these options");
  }

  // Node writes two dates as one when they differ in nothing it shows, and otherwise as two, even with
  // the same text, as in "Mon – Mon". A date with a day that does not show where two ends differ gets the
  // month, and across years the year too.
  function dateRangeFields(given, from, to) {
    const number = (date) => builtins.split(joinedValues(host.extra("date").partsOf(date, "toLocaleDateString", "en-US", { year: "numeric", month: "numeric", day: "numeric", timeZone: given.timeZone })), "/");
    const a = number(from);
    const b = number(to);
    const day = given.day !== undefined || given.weekday !== undefined;
    const year = a[2] !== b[2];
    const month = a[0] !== b[0];
    const alike = !(year || (month && (day || given.month !== undefined)) || (day && a[1] !== b[1]));
    const added = !alike && given.day !== undefined && given.year === undefined && (year || (month && given.month === undefined));
    return { alike, options: added ? builtins.assign({ __proto__: null }, given, { month: "numeric", year: year ? "numeric" : undefined }) : given };
  }

  // One date, or the two ends joined with a spaced dash.
  function dateRangeParts(start, end, alike) {
    if (alike) return sideParts(start, "shared");
    const dash = { type: "literal", value: "\u2009–\u2009", source: "shared" };
    return builtins.concat(sideParts(start, "startRange"), dash, sideParts(end, "endRange"));
  }

  class DateTimeFormat {
    constructor(locales, options) {
      locales = checkLocales(locales);
      const asked = localLocale(locales);
      if (options === null) throw new builtins.TypeError("Intl.DateTimeFormat called on null or undefined");
      checkMatcher(options, "DateTimeFormat");
      let given = snapshot(options, DATE_OPTION_NAMES);
      checkNumbering(locales, given);
      const clockDropped = given.hour !== undefined;
      given = host.extra("date").h24Fraction(given);
      const hourDropped = clockDropped && given.hour === undefined;
      // with nothing asked for, a date is written; toLocaleString would add the time
      if (!builtins.some(FORMAT_FIELDS, (name) => given[name] !== undefined)) {
        const width = defaultDayWidth(locales);
        given = builtins.assign({ __proto__: null }, given, { year: "numeric", month: width, day: width });
      }
      // A language the engine answers itself gets the engine's method for the parts asked
      // for, so a date alone is not followed by a time.
      const hasDate = builtins.some(DATE_FORMAT_FIELDS, (name) => given[name] !== undefined);
      const hasTime = builtins.some(TIME_FORMAT_FIELDS, (name) => given[name] !== undefined);
      const method = hasDate && !hasTime ? "toLocaleDateString"
        : hasTime && !hasDate ? "toLocaleTimeString"
        : "toLocaleString";
      // en-GB and en-DE are written day first only for the option sets checked against Node; any other
      // set is written as en-US and reported as en-US.
      const dayFirstRegion = builtins.test(/^en-(?:GB|DE)$/, asked);
      const dayFirst = dayFirstRegion && host.extra("date").dayFirstWrites(locales, method, given);
      const reported = dayFirstRegion && !dayFirst ? "en-US" : asked;
      const write = method === "toLocaleDateString" ? builtins.dateToLocaleDateString
        : method === "toLocaleTimeString" ? builtins.dateToLocaleTimeString
        : builtins.dateToLocaleString;
      // the arguments are checked now, as a constructor does, not at the first format;
      // the value a method refuses is named for this constructor, as Node names it
      try {
        write(new Date(0), locales, given);
      } catch (error) {
        if (builtins.isInstance(error, builtins.RangeError)) {
          throw new builtins.RangeError(builtins.replace(error.message, / for Date\.prototype\.\w+ options/, " for Intl.DateTimeFormat options"));
        }
        throw error;
      }

      const format = (date) => {
        const when = new Date(date === undefined ? builtins.dateNow() : builtins.number(date));
        if (builtins.getTime(when) !== builtins.getTime(when)) throw new builtins.RangeError("Invalid time value");
        return write(when, locales, given);
      };
      define(this, "format", format);
      const partsOf = (date) => {
        const when = new Date(date === undefined ? builtins.dateNow() : builtins.number(date));
        if (builtins.getTime(when) !== builtins.getTime(when)) throw new builtins.RangeError("Invalid time value");
        return joinLiterals(host.extra("date").partsOf(when, method, locales, given));
      };
      define(this, "formatToParts", partsOf);
      // A range is written for English dates with numeric months and no time, and only the fields
      // Node joins with the plain dash; the other options and languages are refused.
      const rangeOf = (start, end) => {
        const from = rangeDate(start);
        const to = rangeDate(end);
        dateRangeCheck(reported, given);
        // A range of a day-first formatter is written as en-US, as it was before those dates were day first.
        const fields = dateRangeFields(given, from, to);
        const rangeParts = (date) => host.extra("date").partsOf(date, method, dayFirstRegion ? "en-US" : locales, fields.options);
        return dateRangeParts(rangeParts(from), rangeParts(to), fields.alike);
      };
      define(this, "formatRangeToParts", rangeOf);
      define(this, "formatRange", (start, end) => joinedValues(rangeOf(start, end)));
      define(this, "resolvedOptions", () => {
        const zone = given.timeZone === undefined ? hostTimeZone : builtins.string(given.timeZone);
        const out = { locale: reported, calendar: "gregory", numberingSystem: "latn", timeZone: builtins.indexOfIn(UTC_ZONES, builtins.toLowerCase(zone)) === -1 ? host.extra("date").timeZoneId(zone) : "UTC" };
        const local = builtins.indexOfIn(LOCAL_LANGUAGES, builtins.toLowerCase(builtins.split(asked, "-")[0])) !== -1;
        // Spanish alone among them writes an hour of one digit as it is.
        const spanish = builtins.toLowerCase(builtins.split(asked, "-")[0]) === "es";
        if (given.hour !== undefined || given.timeStyle !== undefined || hourDropped) {
          const cycle = given.hour12 !== undefined ? (given.hour12 ? "h12" : "h23") : given.hourCycle !== undefined ? given.hourCycle : dayFirst || local ? "h23" : "h12";
          out.hourCycle = cycle;
          out.hour12 = cycle === "h12" || cycle === "h11";
        }
        // Spanish has no pattern for a long month with an hour, and Node reports the nearest one, which also has
        // the seconds, and the day when a year is asked for without it.
        // An hour with seconds and no minute is written with the seconds in a parenthetical, and Node reports the
        // day, which its pattern for it has, and not the fraction.
        // The pattern with the hour after the seconds, or with a fraction of one digit alone for them, has no day.
        const hourSecond = !local && given.hour !== undefined && given.second !== undefined && given.minute === undefined && given.dateStyle === undefined && given.timeStyle === undefined;
        const fractionOnly = hourSecond && given.second === "2-digit" && given.fractionalSecondDigits !== undefined && builtins.floor(builtins.number(given.fractionalSecondDigits)) === 1;
        // With h24 asked for, the hour comes last whatever its width and the width of the seconds are, and it keeps the width it was given.
        const hour24 = hourSecond && given.hourCycle === "h24" && given.hour12 === undefined && !(fractionOnly && !dayFirst);
        const hourLast = hour24 || (hourSecond && given.hour === "2-digit" && given.second === "numeric" && (out.hourCycle === "h23" || out.hourCycle === "h24"));
        const secondAfter = hourSecond && !fractionOnly && !hourLast;
        // a fraction of one digit with two-digit seconds and no hour is written with the seconds after it, and Node reports the day
        const secondFraction = given.hour === undefined && given.minute === undefined && given.second === "2-digit" && given.fractionalSecondDigits !== undefined && builtins.floor(builtins.number(given.fractionalSecondDigits)) === 1 && given.dateStyle === undefined && given.timeStyle === undefined;
        const nearest = spanishNearest(given, builtins.toLowerCase(builtins.split(asked, "-")[0]));
        for (let r = 0; r < RESOLVED_FIELDS.length; r++) {
          const name = RESOLVED_FIELDS[r];
          if (name === "second" && nearest.second) out.second = "numeric";
          if (name === "day" && (nearest.day || secondAfter || secondFraction)) out.day = "numeric";
          if (name === "fractionalSecondDigits" && secondAfter) continue;
          // a minute that has a fraction brings the seconds
          if (name === "second" && given.second === undefined && given.minute !== undefined && given.fractionalSecondDigits !== undefined) out.second = "numeric";
          if (given[name] !== undefined) out[name] = name === "fractionalSecondDigits" ? builtins.floor(builtins.number(given[name])) : given[name];
        }
        // The month and the day of a numeric date are reported with the width they are written in.
        if ((local || dayFirst) && (out.month === "numeric" || out.month === "2-digit" || out.day === "numeric" || out.day === "2-digit")) {
          const sample = joinLiterals(host.extra("date").partsOf(new Date(1709640000000), method, locales, given));
          for (let p = 0; p < sample.length; p++) {
            const part = sample[p];
            if ((part.type === "month" || part.type === "day") && out[part.type] !== undefined && builtins.test(/^\d+$/, part.value)) {
              out[part.type] = part.value.length === 2 ? "2-digit" : "numeric";
            }
          }
        }
        if (fractionOnly) delete out.second;
        if (hour24 && out.hour !== undefined) out.hour = "numeric";
        // The minute and the second are two digits when they follow an hour or a minute, and one otherwise, whichever width was asked for.
        if (out.minute !== undefined) out.minute = out.hour !== undefined || out.second !== undefined ? "2-digit" : "numeric";
        if (out.second !== undefined && !nearest.second) out.second = out.minute !== undefined ? "2-digit" : "numeric";
        // A month in parentheses after a weekday is written by a pattern with an hour and a minute, which Node resolves
        // whether they were asked for or not, and the second as it was asked for.
        if (!dayFirst && !local && monthInParentheses(given)) {
          if (out.hour === undefined) out.hour = "numeric";
          if (given.minute === undefined) out.minute = "numeric";
          if (given.minute === undefined && given.second !== undefined) out.second = "numeric";
          // the fields follow each other in the order of the clock
          const clockNames = ["minute", "second", "fractionalSecondDigits"];
          for (let c = 0; c < clockNames.length; c++) {
            const name = clockNames[c];
            if (out[name] !== undefined) {
              const value = out[name];
              delete out[name];
              out[name] = value;
            }
          }
        }
        // A 24-hour hour is written with two digits, as Node reports it.
        // These languages write an hour of one digit before a minute that was asked for with two.
        if (out.hour === "numeric" && (out.hourCycle === "h23" || out.hourCycle === "h24") && !(local && (spanish || (given.minute === "2-digit" && given.second !== "numeric")))
          && !(dayFirst && ((given.second === undefined && given.fractionalSecondDigits === undefined) || given.second === "2-digit") && given.minute === "2-digit")
          && !(dayFirst && given.hourCycle === "h24" && given.hour12 === undefined && given.minute !== undefined
            && !(given.weekday !== undefined && given.day === undefined && given.month === undefined && given.year === undefined && given.minute === "numeric" && given.second === undefined)
            && (given.minute === "2-digit" || given.second === "2-digit" || (given.second === undefined && given.fractionalSecondDigits === undefined)))
          && !(given.hourCycle === "h24" && given.hour12 === undefined && given.hour !== undefined && given.second !== undefined && given.minute === undefined)
          && !(dayFirst && out.hourCycle === "h24" && given.fractionalSecondDigits !== undefined && given.minute === undefined && given.second === undefined)) out.hour = "2-digit";
        // Node's nearest pattern for a short weekday with a two-digit or long month has an hour and a minute
        if (given.weekday === "short" && (given.month === "2-digit" || given.month === "long") && given.day === undefined && given.year === undefined
          && given.dateStyle === undefined && given.timeStyle === undefined) {
          if (given.hour === undefined && given.minute === undefined && given.second === undefined) {
            out.hour = "numeric";
            out.minute = "numeric";
          } else if (given.hour !== undefined && given.minute === undefined && given.second === undefined) {
            out.minute = "numeric";
          } else if (given.minute === undefined && given.second !== undefined) {
            const second = out.second;
            delete out.second;
            if (out.hour === undefined) out.hour = "numeric";
            out.minute = "numeric";
            out.second = second;
          } else if (given.hour === undefined && given.minute !== undefined) {
            const minute = out.minute;
            const second = out.second;
            delete out.minute;
            delete out.second;
            out.hour = "numeric";
            out.minute = minute;
            if (second !== undefined) out.second = second;
          }
          // the fraction is reported last
          if (out.fractionalSecondDigits !== undefined) {
            const digits = out.fractionalSecondDigits;
            delete out.fractionalSecondDigits;
            out.fractionalSecondDigits = digits;
          }
        }
        return out;
      });
    }
  }

  // The grammar of a language tag, as the engine reads it, with no singleton given twice.
  // Node refuses a tag that fails either check with "Invalid language tag".
  const LANGUAGE_TAG = /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*(?:-[\da-wy-z](?:-[a-z\d]{2,8})+)*(?:-x(?:-[a-z\d]{1,8})+)?$/i;
  // A language id with no extension or private-use part, which DisplayNames accepts; Node refuses the rest.
  const LANGUAGE_ID = /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*$/i;

  // Adjacent literal parts are one part, as the formatter writes them.
  function joinLiterals(parts) {
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const last = out[out.length - 1];
      if (parts[i].type === "literal" && last !== undefined && last.type === "literal") {
        out[out.length - 1] = { type: "literal", value: last.value + parts[i].value };
      } else {
        out[out.length] = parts[i];
      }
    }
    return out;
  }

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
    if (typeof locales === "string" && checkedCount < 400) {
      checkedTags[locales] = true;
      checkedCount++;
    }
    return single ? locales : tags;
  }

  // PluralRules and ListFormat know English and the languages in PLURAL_RULES and LIST_PATTERNS.
  // ListFormat takes a language alone, and English also as en-US. Any other tag is refused rather than answered with English rules.
  function checkLocale(locales, ending) {
    locales = checkLocales(locales);
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return "en-US";
    if (!builtins.test(ending, builtins.string(tag))) throw new builtins.RangeError("Incorrect locale information provided");
    return builtins.string(tag);
  }

  // The locale a format reports for an English tag, as Node writes it: en, or en with a region
  // (a collator keeps only en-US). The regions listed are the ones Node was checked for; any
  // other tag reports en-US, as before.
  // The locale a NumberFormat reports: the languages with their own separators
  // report the tag as Node does, the others as reportedLocale has them.
  function localLocale(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag !== undefined) {
      const parts = builtins.split(builtins.string(tag), "-");
      const language = builtins.toLowerCase(parts[0]);
      if (builtins.indexOfIn(LOCAL_LANGUAGES, language) !== -1) return parts.length === 1 ? language : language + "-" + builtins.toUpperCase(parts[1]);
    }
    return reportedLocale(locales, false);
  }

  // The month and day widths a date gets when none are asked for, which Node
  // resolves as two digits in these languages and as numbers in the others.
  function defaultDayWidth(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    const language = tag === undefined ? "" : builtins.toLowerCase(builtins.split(builtins.string(tag), "-")[0]);
    return builtins.indexOfIn(["ru", "uk", "az", "tr", "fr"], language) !== -1 ? "2-digit" : "numeric";
  }

  // A short weekday with a two-digit, narrow or long month, or a long weekday with a narrow month, and no day or year,
  // is written with the month in parentheses after the weekday.
  function monthInParentheses(given) {
    if (given.day !== undefined || given.year !== undefined || given.timeZoneName !== undefined || given.dateStyle !== undefined || given.timeStyle !== undefined) return false;
    if (given.weekday === "short") return given.month === "2-digit" || given.month === "narrow" || given.month === "long";
    return given.weekday === "long" && given.month === "narrow";
  }

  // The fields Node adds to the resolved options of a Spanish date with a long month, with an hour or with a year.
  function spanishNearest(given, language) {
    const none = { second: false, day: false };
    if (language !== "es" || given.month !== "long" || given.timeStyle !== undefined) return none;
    const weekday = given.weekday;
    const year = given.year !== undefined;
    const day = given.day !== undefined;
    // with no hour, only a month and a year (no weekday) bring the day
    if (given.hour === undefined) return { second: false, day: weekday === undefined && year && !day };
    return {
      second: given.second === undefined && (weekday === undefined || (weekday === "short" && !year && !day)),
      day: year && !day,
    };
  }

  const COLLATED_LANGUAGES = ["az", "tr", "sv", "fi", "da", "no", "nb", "nn", "ru", "uk", "de", "fr", "es"];

  // The locale a Collator reports for the languages whose sorting the sandbox follows
  // (the alphabets of collate.js): the language alone, as Node reports it, with the region of de-AT, fr-CA and nb-NO.
  function collatorLocale(locales) {
    const first = builtins.isArray(locales) ? locales[0] : locales;
    // the extensions are written after the locale by the collator, and the private use is not written
    const parts = first === undefined ? [] : builtins.split(builtins.string(first), "-");
    let end = 1;
    while (end < parts.length && parts[end].length !== 1) end++;
    const tag = first === undefined ? undefined : builtins.join(builtins.sliceOf(parts, 0, end), "-");
    if (tag !== undefined) {
      const language = builtins.toLowerCase(parts[0]);
      if (builtins.indexOfIn(COLLATED_LANGUAGES, language) !== -1) {
        // de-AT, fr-CA and nb-NO have collation data of their own, so Node keeps their region.
        const region = end > 1 ? builtins.toUpperCase(parts[1]) : "";
        return (language === "de" && region === "AT") || (language === "fr" && region === "CA") || (language === "nb" && region === "NO") ? language + "-" + region : language;
      }
    }
    return reportedLocale(tag, true);
  }

  function reportedLocale(locales, collator) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return "en-US";
    const parts = builtins.split(builtins.string(tag), "-");
    if (builtins.toLowerCase(parts[0]) !== "en") return "en-US";
    if (parts.length === 1) return "en";
    if (parts.length > 2) return "en-US";
    const region = builtins.toUpperCase(parts[1]);
    if (region === "US") return "en-US";
    if (collator || builtins.indexOfIn(["419", "MX", "ZZ", "XX"], region) !== -1) return "en";
    if (builtins.indexOfIn(["GB", "AU", "CA", "IN", "DE", "JP", "NZ", "IE", "ZA", "PH"], region) !== -1) return "en-" + region;
    return "en-US";
  }

  // localeMatcher is checked the way every constructor checks it, before the options are read.
  function checkMatcher(options, owner) {
    if (options === undefined || options === null) return;
    choose(Object(options), "localeMatcher", ["lookup", "best fit"], undefined, owner);
  }

  function choose(options, name, allowed, fallback, owner) {
    const given = options[name];
    if (given === undefined) return fallback;
    const text = builtins.string(given);
    if (builtins.indexOfIn(allowed, text) === -1) {
      throw new builtins.RangeError("Value " + text + " out of range for Intl." + owner + " options property " + name);
    }
    return text;
  }

  // The end of a range of numbers, which is refused when it is not one, as Node names it.
  function rangeEnd(value, which) {
    if (value === undefined) throw new builtins.TypeError("Invalid " + which + " : undefined");
    refuseNonNumber(value);
    if (builtins.numberIsNaN(+value)) throw new builtins.RangeError("Invalid " + which + " : NaN");
  }

  // A BigInt or a Symbol is not converted to a number, and Node names the type rather than the operator.
  function refuseNonNumber(value) {
    if (typeof value === "bigint") throw new builtins.TypeError("Cannot convert a BigInt value to a number");
    if (typeof value === "symbol") throw new builtins.TypeError("Cannot convert a Symbol value to a number");
  }

  // The plural rules as CLDR gives them. A rule gets the integer part of the number as it
  // is shown, `whole` (no leading zeros), and the fraction digits as they are shown,
  // `fraction` (empty when there are none), and returns the category.
  const ONLY_OTHER = ["other"];
  const ONE_OTHER = ["one", "other"];
  const ONE_MANY_OTHER = ["one", "many", "other"];
  const SLAVIC = ["one", "few", "many", "other"];
  const ORDINAL_ENGLISH = ["one", "two", "few", "other"];
  const ORDINAL_AZERBAIJANI = ["one", "few", "many", "other"];

  const last = (whole, digits) => builtins.number(builtins.slice(whole, -digits));
  const allZero = (fraction) => !builtins.test(/[1-9]/, fraction);
  const inList = (list, value) => builtins.indexOfIn(list, value) !== -1;
  const other = () => "other";
  // A whole multiple of a million, above zero, with no fraction digits shown.
  const millions = (whole, fraction) => fraction === "" && whole !== "0" && last(whole, 6) === 0;

  function englishCardinal(whole, fraction) {
    return fraction === "" && whole === "1" ? "one" : "other";
  }

  // An ordinal reads the whole number, so 2.0 is "two", but 2.5 is "other".
  function englishOrdinal(whole, fraction) {
    if (!allZero(fraction)) return "other";
    const units = last(whole, 1);
    const tens = last(whole, 2);
    if (tens >= 11 && tens <= 13) return "other";
    return units === 1 ? "one" : units === 2 ? "two" : units === 3 ? "few" : "other";
  }

  // Russian and Ukrainian: any fraction is "other".
  function slavic(whole, fraction) {
    if (fraction !== "") return "other";
    const units = last(whole, 1);
    const tens = last(whole, 2);
    if (units === 1 && tens !== 11) return "one";
    if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return "few";
    return units === 0 || (units >= 5 && units <= 9) || (tens >= 11 && tens <= 14) ? "many" : "other";
  }

  function ukrainianOrdinal(whole) {
    return last(whole, 1) === 3 && last(whole, 2) !== 13 ? "few" : "other";
  }

  // Azerbaijani and Turkish: one only for 1 itself, with a fraction of zeros or none.
  function oneOnly(whole, fraction) {
    return whole === "1" && allZero(fraction) ? "one" : "other";
  }

  function azerbaijaniOrdinal(whole) {
    const units = last(whole, 1);
    const tens = last(whole, 2);
    if (inList([1, 2, 5, 7, 8], units) || inList([20, 50, 70, 80], tens)) return "one";
    if (inList([3, 4], units) || inList([100, 200, 300, 400, 500, 600, 700, 800, 900], last(whole, 3))) return "few";
    if (whole === "0" || units === 6 || inList([40, 60, 90], tens)) return "many";
    return "other";
  }

  function germanCardinal(whole, fraction) {
    return fraction === "" && whole === "1" ? "one" : "other";
  }

  function frenchCardinal(whole, fraction) {
    if (whole === "0" || whole === "1") return "one";
    return millions(whole, fraction) ? "many" : "other";
  }

  function frenchOrdinal(whole, fraction) {
    return whole === "1" && allZero(fraction) ? "one" : "other";
  }

  function spanishCardinal(whole, fraction) {
    if (whole === "1" && allZero(fraction)) return "one";
    return millions(whole, fraction) ? "many" : "other";
  }

  const PLURAL_RULES = {
    __proto__: null,
    en: { cardinal: { categories: ONE_OTHER, rule: englishCardinal }, ordinal: { categories: ORDINAL_ENGLISH, rule: englishOrdinal } },
    ru: { cardinal: { categories: SLAVIC, rule: slavic }, ordinal: { categories: ONLY_OTHER, rule: other } },
    uk: { cardinal: { categories: SLAVIC, rule: slavic }, ordinal: { categories: ["few", "other"], rule: ukrainianOrdinal } },
    az: { cardinal: { categories: ONE_OTHER, rule: oneOnly }, ordinal: { categories: ORDINAL_AZERBAIJANI, rule: azerbaijaniOrdinal } },
    tr: { cardinal: { categories: ONE_OTHER, rule: oneOnly }, ordinal: { categories: ONLY_OTHER, rule: other } },
    de: { cardinal: { categories: ONE_OTHER, rule: germanCardinal }, ordinal: { categories: ONLY_OTHER, rule: other } },
    fr: { cardinal: { categories: ONE_MANY_OTHER, rule: frenchCardinal }, ordinal: { categories: ONE_OTHER, rule: frenchOrdinal } },
    es: { cardinal: { categories: ONE_MANY_OTHER, rule: spanishCardinal }, ordinal: { categories: ONLY_OTHER, rule: other } },
  };

  // The category of a range of numbers from the category of its start and of its end, as CLDR gives
  // it for these languages: PLURAL_RANGES[language][type][start][end].
  const PLURAL_RANGES = {
    __proto__: null,
    ru: {
      cardinal: {
        "one": { "one": "one", "few": "few", "many": "many", "other": "other" },
        "few": { "one": "one", "few": "few", "many": "many", "other": "other" },
        "many": { "one": "one", "few": "few", "many": "many", "other": "other" },
        "other": { "one": "one", "few": "few", "many": "many", "other": "other" },
      },
      ordinal: {
        "other": { "other": "other" },
      },
    },
    uk: {
      cardinal: {
        "one": { "one": "one", "few": "few", "many": "many", "other": "other" },
        "few": { "one": "one", "few": "few", "many": "many", "other": "other" },
        "many": { "one": "one", "few": "few", "many": "many", "other": "other" },
        "other": { "one": "one", "few": "few", "many": "many", "other": "other" },
      },
      ordinal: {
        "few": { "few": "few", "other": "other" },
        "other": { "few": "few", "other": "other" },
      },
    },
    az: {
      cardinal: {
        "one": { "one": "other", "other": "other" },
        "other": { "one": "one", "other": "other" },
      },
      ordinal: {
        "one": { "one": "other", "few": "other", "many": "other", "other": "other" },
        "few": { "one": "other", "few": "other", "many": "other", "other": "other" },
        "many": { "one": "other", "few": "other", "many": "other", "other": "other" },
        "other": { "one": "one", "few": "other", "many": "other", "other": "other" },
      },
    },
    tr: {
      cardinal: {
        "one": { "one": "other", "other": "other" },
        "other": { "one": "one", "other": "other" },
      },
      ordinal: {
        "other": { "other": "other" },
      },
    },
    de: {
      cardinal: {
        "one": { "one": "other", "other": "other" },
        "other": { "one": "one", "other": "other" },
      },
      ordinal: {
        "other": { "other": "other" },
      },
    },
    fr: {
      cardinal: {
        "one": { "one": "one", "many": "other", "other": "other" },
        "many": { "one": "other", "many": "other", "other": "other" },
        "other": { "one": "other", "many": "other", "other": "other" },
      },
      ordinal: {
        "one": { "one": "one", "other": "other" },
        "other": { "one": "other", "other": "other" },
      },
    },
    es: {
      cardinal: {
        "one": { "one": "other", "many": "other", "other": "other" },
        "many": { "one": "other", "many": "other", "other": "other" },
        "other": { "one": "other", "many": "other", "other": "other" },
      },
      ordinal: {
        "other": { "other": "other" },
      },
    },
  };

  class PluralRules {
    #type;
    #locale;
    #reported;
    #entry;
    #digits;
    #shown;

    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("Intl.PluralRules called on null or undefined");
      const given = options === undefined ? { __proto__: null } : Object(options);
      choose(given, "localeMatcher", ["lookup", "best fit"], undefined, "PluralRules");
      this.#type = choose(given, "type", ["cardinal", "ordinal"], "cardinal", "PluralRules");
      // The options are read in the order Node reads them. Only the standard notation is written here.
      const notation = choose(given, "notation", ["standard", "scientific", "engineering", "compact"], "standard", "PluralRules");
      choose(given, "compactDisplay", ["short", "long"], "short", "PluralRules");
      this.#digits = { __proto__: null, useGrouping: false };
      const digitNames = ["minimumIntegerDigits", "minimumFractionDigits", "maximumFractionDigits", "minimumSignificantDigits", "maximumSignificantDigits", "roundingIncrement"];
      for (let i = 0; i < digitNames.length; i++) {
        if (given[digitNames[i]] !== undefined) this.#digits[digitNames[i]] = given[digitNames[i]];
      }
      const choices = [["roundingMode", ["ceil", "floor", "expand", "trunc", "halfCeil", "halfFloor", "halfExpand", "halfTrunc", "halfEven"]], ["roundingPriority", ["auto", "morePrecision", "lessPrecision"]], ["trailingZeroDisplay", ["auto", "stripIfInteger"]]];
      for (let i = 0; i < choices.length; i++) {
        const name = choices[i][0];
        const value = choose(given, name, choices[i][1], undefined, "PluralRules");
        if (value !== undefined) this.#digits[name] = value;
      }
      // the digits are checked now, as a constructor does
      builtins.numberToLocaleString(0, "en-US", this.#digits);
      // a tag the rules are not written for is refused once the options are known to be right
      const tag = checkLocale(locales, /^(?:en|ru|uk|az|tr|de|fr|es)(-[A-Za-z0-9]+)*$/i);
      // Node names the language alone, whichever of its regions or variants was asked for.
      this.#locale = builtins.toLowerCase(builtins.split(tag, "-")[0]);
      // Without a language Node reports its default locale, en-US.
      this.#reported = (builtins.isArray(locales) ? locales[0] : locales) === undefined ? "en-US" : this.#locale;
      this.#entry = PLURAL_RULES[this.#locale][this.#type];
      // the integer digits only pad the number, and the category is decided by the number itself
      this.#shown = builtins.assign({ __proto__: null }, this.#digits, { minimumIntegerDigits: undefined });
      if (notation !== "standard") throw new builtins.RangeError("Intl.PluralRules is not written for " + notation + " notation");
    }

    // English puts every range of numbers in "other"; the other languages take the categories of the
    // two ends.
    selectRange(start, end) {
      // The receiver must be a PluralRules, as it is for select.
      void this.#type;
      rangeEnd(start, "startRange");
      rangeEnd(end, "endRange");
      if (this.#locale === "en") return "other";
      return PLURAL_RANGES[this.#locale][this.#type][this.#category(start)][this.#category(end)];
    }

    select(value) {
      return this.#category(value);
    }

    #category(value) {
      refuseNonNumber(value);
      const number = +value;
      if (!builtins.numberIsFinite(number)) return "other";

      // The digits as they are shown decide the category, so 1.0 is not "one".
      const shown = builtins.numberToLocaleString(builtins.abs(number), "en-US", this.#shown);
      const point = builtins.indexOf(shown, ".");
      // A whole number above 2^53 has the exact value of the double, which can differ from the digits
      // shown (857610686664673000 is 857610686664673024), and a whole part with 18 zeros or more at
      // its end is read as zero, as ICU reads it, so 1e18 is "one" in French and "other" in Spanish.
      const magnitude = builtins.abs(number);
      const digits = magnitude >= 9007199254740992 && magnitude < 1e18 ? builtins.numberToFixed(magnitude, 0)
        : point === -1 ? shown : builtins.slice(shown, 0, point);
      const whole = builtins.test(/0{18}$/, digits) ? "0" : digits;
      const fraction = point === -1 ? "" : builtins.slice(shown, point + 1);
      return this.#entry.rule(whole, fraction);
    }

    resolvedOptions() {
      const digits = this.#digits;
      const out = { locale: this.#reported, type: this.#type, notation: "standard", minimumIntegerDigits: digits.minimumIntegerDigits === undefined ? 1 : builtins.floor(builtins.number(digits.minimumIntegerDigits)) };
      const priority = digits.roundingPriority === undefined ? "auto" : digits.roundingPriority;
      const bySignificant = digits.minimumSignificantDigits !== undefined || digits.maximumSignificantDigits !== undefined;
      // Node lists the significant digits alone when they are asked for or when a rounding priority is, and the fraction digits otherwise.
      if (bySignificant || priority !== "auto") {
        out.minimumSignificantDigits = digits.minimumSignificantDigits === undefined ? 1 : builtins.floor(builtins.number(digits.minimumSignificantDigits));
        out.maximumSignificantDigits = digits.maximumSignificantDigits === undefined ? 21 : builtins.floor(builtins.number(digits.maximumSignificantDigits));
      } else {
        const min = digits.minimumFractionDigits === undefined ? undefined : builtins.floor(builtins.number(digits.minimumFractionDigits));
        const max = digits.maximumFractionDigits === undefined ? undefined : builtins.floor(builtins.number(digits.maximumFractionDigits));
        out.minimumFractionDigits = min === undefined ? builtins.min(0, max === undefined ? 0 : max) : min;
        out.maximumFractionDigits = max === undefined ? builtins.max(3, out.minimumFractionDigits) : max;
      }
      out.pluralCategories = builtins.sliceOf(this.#entry.categories);
      out.roundingIncrement = digits.roundingIncrement === undefined ? 1 : builtins.number(digits.roundingIncrement);
      out.roundingMode = digits.roundingMode === undefined ? "halfExpand" : digits.roundingMode;
      const trailingZeros = digits.trailingZeroDisplay === undefined ? "auto" : digits.trailingZeroDisplay;
      // Node reports the priority as auto whenever trailing zeros are stripped, as NumberFormat does.
      out.roundingPriority = trailingZeros === "stripIfInteger" ? "auto" : priority;
      out.trailingZeroDisplay = trailingZeros;
      return out;
    }
  }
  // The separators of a list in each language, as CLDR gives them: [between a pair, between the middle items, before the last item].
  const LIST_PATTERNS = {
    __proto__: null,
    en: {
      conjunction: {
        long: [" and ", ", ", ", and "],
        short: [" & ", ", ", ", & "],
        narrow: [", ", ", ", ", "],
      },
      disjunction: {
        long: [" or ", ", ", ", or "],
        short: [" or ", ", ", ", or "],
        narrow: [" or ", ", ", ", or "],
      },
      unit: {
        long: [", ", ", ", ", "],
        short: [", ", ", ", ", "],
        narrow: [" ", " ", " "],
      },
    },
    ru: {
      conjunction: {
        long: [" и ", ", ", " и "],
        short: [" и ", ", ", " и "],
        narrow: [", ", ", ", ", "],
      },
      disjunction: {
        long: [" или ", ", ", " или "],
        short: [" или ", ", ", " или "],
        narrow: [" или ", ", ", " или "],
      },
      unit: {
        long: [" ", " ", " "],
        short: [" ", " ", " "],
        narrow: [" ", " ", " "],
      },
    },
    uk: {
      conjunction: {
        long: [" і ", ", ", " і "],
        short: [" і ", ", ", " і "],
        narrow: [", ", ", ", ", "],
      },
      disjunction: {
        long: [" або ", ", ", " або "],
        short: [" або ", ", ", " або "],
        narrow: [" або ", ", ", " або "],
      },
      unit: {
        long: [" і ", ", ", " і "],
        short: [" і ", ", ", " і "],
        narrow: [" і ", ", ", " і "],
      },
    },
    az: {
      conjunction: {
        long: [" və ", ", ", " və "],
        short: [" və ", ", ", " və "],
        narrow: [", ", ", ", ", "],
      },
      disjunction: {
        long: [" yaxud ", ", ", ", yaxud "],
        short: [", yaxud ", ", ", ", yaxud "],
        narrow: [", yaxud ", ", ", ", yaxud "],
      },
      unit: {
        long: [", ", ", ", ", "],
        short: [", ", ", ", ", "],
        narrow: [", ", ", ", ", "],
      },
    },
    tr: {
      conjunction: {
        long: [" ve ", ", ", " ve "],
        short: [" ve ", ", ", " ve "],
        narrow: [", ", ", ", ", "],
      },
      disjunction: {
        long: [" veya ", ", ", " veya "],
        short: [" veya ", ", ", " veya "],
        narrow: [" veya ", ", ", " veya "],
      },
      unit: {
        long: [" ", " ", " "],
        short: [" ", " ", " "],
        narrow: [" ", " ", " "],
      },
    },
    de: {
      conjunction: {
        long: [" und ", ", ", " und "],
        short: [" und ", ", ", " und "],
        narrow: [" und ", ", ", " und "],
      },
      disjunction: {
        long: [" oder ", ", ", " oder "],
        short: [" oder ", ", ", " oder "],
        narrow: [" oder ", ", ", " oder "],
      },
      unit: {
        long: [", ", ", ", " und "],
        short: [", ", ", ", " und "],
        narrow: [", ", ", ", " und "],
      },
    },
    fr: {
      conjunction: {
        long: [" et ", ", ", " et "],
        short: [" et ", ", ", " et "],
        narrow: [", ", ", ", ", "],
      },
      disjunction: {
        long: [" ou ", ", ", " ou "],
        short: [" ou ", ", ", " ou "],
        narrow: [" ou ", ", ", " ou "],
      },
      unit: {
        long: [" et ", ", ", " et "],
        short: [" et ", ", ", " et "],
        narrow: [" ", " ", " "],
      },
    },
    es: {
      conjunction: {
        long: [" y ", ", ", " y "],
        short: [" y ", ", ", " y "],
        narrow: [" y ", ", ", " y "],
      },
      disjunction: {
        long: [" o ", ", ", " o "],
        short: [" o ", ", ", " o "],
        narrow: [" o ", ", ", " o "],
      },
      unit: {
        long: [" y ", ", ", " y "],
        short: [" y ", ", ", ", "],
        narrow: [" ", " ", " "],
      },
    },
  };

  // What the message names an item that is not a string, without running any code of the item.
  function describeItem(item) {
    if (item === null || (typeof item !== "object" && typeof item !== "function")) return builtins.string(item);
    return builtins.isArray(item) ? "[object Array]" : "#<Object>";
  }

  // The regions of each language that Node has lists for, which it reports in the locale; any other region is
  // reported as the language alone. A few retired codes stand for a region that is.
  const LIST_REGIONS = {
    __proto__: null,
    ru: ["BY", "KG", "KZ", "MD", "RU", "UA"],
    uk: ["UA"],
    az: ["AZ"],
    tr: ["CY", "TR"],
    de: ["AT", "BE", "CH", "DE", "IT", "LI", "LU"],
    fr: ["BE", "BF", "BI", "BJ", "BL", "CA", "CD", "CF", "CG", "CH", "CI", "CM", "DJ", "DZ", "FR", "GA", "GF", "GN", "GP", "GQ", "HT", "KM", "LU", "MA", "MC", "MF", "MG", "ML", "MQ", "MR", "MU", "NC", "NE", "PF", "PM", "RE", "RW", "SC", "SN", "SY", "TD", "TG", "TN", "VU", "WF", "YT"],
    es: ["419", "AR", "BO", "BR", "BZ", "CL", "CO", "CR", "CU", "DO", "EA", "EC", "ES", "GQ", "GT", "HN", "IC", "MX", "NI", "PA", "PE", "PH", "PR", "PY", "SV", "US", "UY", "VE"],
  };
  const LIST_RETIRED = { __proto__: null, SU: { ru: "RU", uk: "UA", az: "AZ" }, DD: { de: "DE" }, DY: { fr: "BJ" }, FX: { fr: "FR" }, HV: { fr: "BF" }, NH: { fr: "VU" }, ZR: { fr: "CD" }, PZ: { es: "PA" } };
  // Spanish regions that close a short unit list with y (and the Dominican Republic a narrow one too)
  const LIST_UNIT_Y = { __proto__: null, US: ["short"], PY: ["short"], DO: ["short", "narrow"] };

  function listLocale(language, given) {
    if (given === undefined) return language;
    let region = builtins.toUpperCase(given);
    if (LIST_RETIRED[region] !== undefined && LIST_RETIRED[region][language] !== undefined) region = LIST_RETIRED[region][language];
    return builtins.indexOfIn(LIST_REGIONS[language], region) !== -1 ? language + "-" + region : language;
  }

  function spanishJoin(joiner, next) {
    if (joiner === " y " && builtins.test(/^(?:i|hi(?![ae]))/i, next)) return " e ";
    if (joiner === " o " && builtins.test(/^(?:o|ho|8|11(?:\s|$))/i, next)) return " u ";
    return joiner;
  }

  class ListFormat {
    #locale;
    #patterns;
    #type;
    #style;
    #spanish;

    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("invalid_argument");
      const given = options === undefined ? { __proto__: null } : Object(options);
      choose(given, "localeMatcher", ["lookup", "best fit"], undefined, "ListFormat");
      this.#type = choose(given, "type", ["conjunction", "disjunction", "unit"], "conjunction", "ListFormat");
      this.#style = choose(given, "style", ["long", "short", "narrow"], "long", "ListFormat");
      // a tag the lists are not written for is refused once the options are known to be right
      const tag = checkLocale(locales, /^(?:en(?:-(?:US|JP|PH|MX|419|ZZ|XX))?|(?:ru|uk|az|tr|de|fr|es)(?:-(?:[A-Za-z]{2}|419))?)$/i);
      const language = builtins.toLowerCase(builtins.split(tag, "-")[0]);
      this.#locale = language === "en" ? reportedLocale(locales, false) : listLocale(language, builtins.split(tag, "-")[1]);
      this.#patterns = LIST_PATTERNS[language];
      this.#spanish = language === "es";
      const region = language === "es" ? builtins.toUpperCase(builtins.split(tag, "-")[1] || "") : "";
      if (this.#type === "unit" && LIST_UNIT_Y[region] !== undefined && builtins.indexOfIn(LIST_UNIT_Y[region], this.#style) !== -1) {
        this.#patterns = { unit: { ...this.#patterns.unit, [this.#style]: [this.#patterns.unit[this.#style][0], this.#patterns.unit[this.#style][1], " y "] } };
      }
    }

    format(list) {
      return builtins.join(builtins.map(this.#parts(list), (part) => part.value), "");
    }

    formatToParts(list) {
      return this.#parts(list);
    }

    #parts(list) {
      const pattern = this.#patterns[this.#type][this.#style];
      const items = [];
      if (list !== undefined) {
        for (const item of list) {
          if (typeof item !== "string") throw new builtins.TypeError("Iterable yielded " + describeItem(item) + " which is not a string");
          items[items.length] = item;
        }
      }

      const parts = [];
      const element = (value) => builtins.push(parts, { type: "element", value });
      // Spanish writes e for y before a word that starts with i, and u for o before one that starts with o, ho, 8 or 11
      const literal = (value, next) => builtins.push(parts, { type: "literal", value: this.#spanish && next !== undefined ? spanishJoin(value, next) : value });
      if (items.length < 3) {
        if (items.length > 0) element(items[0]);
        if (items.length === 2) {
          literal(pattern[0], items[1]);
          element(items[1]);
        }
        return parts;
      }
      element(items[0]);
      for (let i = 1; i < items.length - 1; i++) {
        literal(pattern[1]);
        element(items[i]);
      }
      literal(pattern[2], items[items.length - 1]);
      element(items[items.length - 1]);
      return parts;
    }

    resolvedOptions() {
      return { locale: this.#locale, type: this.#type, style: this.#style };
    }
  }

  // What a unit is called when it is counted, per style: [one, other], or one text for both.
  const UNIT_NAMES = {
    long: {
      second: ["second", "seconds"], minute: ["minute", "minutes"], hour: ["hour", "hours"], day: ["day", "days"],
      week: ["week", "weeks"], month: ["month", "months"], quarter: ["quarter", "quarters"], year: ["year", "years"],
    },
    short: {
      second: "sec.", minute: "min.", hour: "hr.", day: ["day", "days"],
      week: "wk.", month: "mo.", quarter: ["qtr.", "qtrs."], year: "yr.",
    },
    narrow: {
      second: "s", minute: "m", hour: "h", day: "d", week: "w", month: "mo", quarter: "q", year: "y",
    },
  };
  // What the unit is called when it stands in a phrase of its own, as in "next wk.".
  const PHRASE_NAMES = { long: UNIT_NAMES.long, short: UNIT_NAMES.short, narrow: UNIT_NAMES.short };
  const WORDS = { "-1": "last", 0: "this", 1: "next" };
  const DAY_WORDS = { "-1": "yesterday", 0: "today", 1: "tomorrow" };

  // The numbering system is Latin digits only. A numbering system named by an option or by the -u-nu-
  // keyword of the tag is refused, rather than written in Latin digits under its own name.
  const numberingOf = { __proto__: null };
  function checkNumbering(locales, options) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    let keyword = typeof tag === "string" ? numberingOf[tag] : undefined;
    if (keyword === undefined) {
      const parts = tag === undefined ? [] : builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
      const at = builtins.indexOfIn(parts, "nu");
      keyword = at === -1 ? null : parts[at + 1];
      if (typeof tag === "string" && checkedCount < 400) {
        numberingOf[tag] = keyword;
        checkedCount++;
      }
    }
    const named = [keyword === null ? undefined : keyword];
    if (options !== undefined && options !== null && options.numberingSystem !== undefined) {
      named[named.length] = builtins.toLowerCase(builtins.string(options.numberingSystem));
    }
    for (let i = 0; i < named.length; i++) {
      if (named[i] !== undefined && named[i] !== "latn") throw new builtins.RangeError("Unsupported numberingSystem: " + named[i]);
    }
  }

  // The words and the amounts of a language other than English, from relativetime.js. The number is
  // written as NumberFormat writes it in that language, and the phrase is chosen by its plural category.
  // The number that numeric "auto" looks for a phrase under. As ICU does, a number that is within 0.005
  // of -2, -1, 0, 1 or 2 counts as that number; any other stays itself.
  function phraseNumber(number) {
    const hundredths = number * 100;
    const near = hundredths < 0 ? builtins.ceil(hundredths - 0.5) : builtins.floor(hundredths + 0.5);
    return builtins.abs(near) <= 200 && near % 100 === 0 ? near / 100 || 0 : number;
  }

  function localRelativeParts(language, style, numeric, name, number) {
    const table = host.extra("relativetime")[language][style][name];
    const key = String(phraseNumber(number));
    if (numeric === "auto" && builtins.hasOwn(table.auto, key)) {
      return [{ type: "literal", value: table.auto[key] }];
    }

    const past = number < 0 || builtins.is(number, -0);
    const magnitude = builtins.abs(number);
    const form = LOCAL_SEPARATORS[language];
    const plain = builtins.numberToLocaleString(magnitude, "en-US", { __proto__: null, useGrouping: false });
    const point = builtins.indexOf(plain, ".");
    const category = PLURAL_RULES[language].cardinal.rule(point === -1 ? plain : builtins.slice(plain, 0, point), point === -1 ? "" : builtins.slice(plain, point + 1));
    const template = past ? table.past[category] : table.future[category];
    const at = builtins.indexOf(template, "{0}");
    // Without a prototype, so that options a program put on Object.prototype are not read with it.
    const grouping = form.minimumGrouping ? { __proto__: null, useGrouping: "min2" } : { __proto__: null };
    const english = builtins.numberToLocaleString(magnitude, "en-US", grouping);
    const amount = builtins.map(localParts(english, form), (part) => (part.type === "literal" ? part : { type: part.type, value: part.value, unit: name }));
    const out = [];
    if (at > 0) builtins.push(out, { type: "literal", value: builtins.slice(template, 0, at) });
    for (let i = 0; i < amount.length; i++) builtins.push(out, amount[i]);
    if (at + 3 < template.length) builtins.push(out, { type: "literal", value: builtins.slice(template, at + 3) });
    return out;
  }

  // The English regions whose short and narrow phrases are written as en-US writes them, and those
  // whose numbers have a comma for the decimal point, in the long style as in the others.
  const SHORT_AS_US_REGIONS = ["US", "419", "MX", "PH", "AE", "AS", "GU", "MH", "MP", "PR", "UM", "VI", "JP"];
  const COMMA_REGIONS = ["DE", "ZA", "AT", "CH", "DK", "FI", "NL", "SE", "SI"];

  // The region of the English tag that was asked for, or an empty text when it names none.
  function askedRegion(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return "";
    const parts = builtins.split(builtins.string(tag), "-");
    let at = 1;
    if (at < parts.length && parts[at].length === 4) at++;
    if (at < parts.length && (parts[at].length === 2 || (parts[at].length === 3 && builtins.test(/^[0-9]+$/, parts[at])))) {
      return builtins.toUpperCase(parts[at]);
    }
    return "";
  }

  // The regions whose phrases and number separators node writes as the language's own. Any other region
  // of these languages is refused, as NumberFormat refuses it.
  const SAME_REGIONS = {
    __proto__: null,
    ru: ["RU", "BY", "KZ", "AZ"],
    uk: ["UA"],
    az: ["AZ", "TR", "RU", "IR"],
    tr: ["TR", "CY", "DE"],
    de: ["DE", "BE", "LU"],
    fr: ["FR", "BE", "MC"],
    es: ["ES"],
  };
  // Of those, the regions node shows in the locale it reports: the others are accepted and dropped from it.
  const SHOWN_REGIONS = {
    __proto__: null,
    ru: ["RU", "BY", "KZ"],
    uk: ["UA"],
    az: ["AZ"],
    tr: ["TR", "CY"],
    de: ["DE", "BE", "LU"],
    fr: ["FR", "BE", "MC"],
    es: ["ES"],
  };

  // English is reported as reportedLocale has it. Another language is reported as Node writes it: the script
  // stays only for Azerbaijani's Latin script, and the region only where the script was not given or, for
  // Azerbaijani, is AZ; of the Unicode extension only the numbering system is kept.
  function relativeLocale(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined || builtins.toLowerCase(builtins.split(builtins.string(tag), "-")[0]) === "en") return reportedLocale(locales, false);
    const parts = builtins.split(builtins.string(tag), "-");
    const lower = builtins.map(parts, (part) => builtins.toLowerCase(part));
    const language = lower[0];
    let at = 1;
    let script = "";
    if (at < parts.length && parts[at].length === 4) {
      script = builtins.toUpperCase(builtins.slice(parts[at], 0, 1)) + builtins.toLowerCase(builtins.slice(parts[at], 1));
      at++;
    }
    let region = "";
    if (at < parts.length && (parts[at].length === 2 || (parts[at].length === 3 && builtins.test(/^[0-9]+$/, parts[at])))) {
      region = builtins.toUpperCase(parts[at]);
    }
    if (language === "az") {
      if (script !== "Latn") script = "";
      if (region !== "AZ") region = "";
    } else if (script !== "") {
      script = "";
      region = "";
    }
    if (region !== "" && builtins.indexOfIn(SAME_REGIONS[language], region) === -1) {
      throw new builtins.RangeError("Incorrect locale information provided");
    }
    if (region !== "" && builtins.indexOfIn(SHOWN_REGIONS[language], region) === -1) region = "";
    let numbering = "";
    for (let k = 1; k < lower.length && numbering === ""; k++) {
      if (lower[k] === "u") {
        for (let j = k + 1; j + 1 < lower.length && lower[j].length > 1; j++) {
          if (lower[j] === "nu") numbering = lower[j + 1];
        }
      }
    }
    return language + (script === "" ? "" : "-" + script) + (region === "" ? "" : "-" + region) + (numbering === "" ? "" : "-u-nu-" + numbering);
  }

  class RelativeTimeFormat {
    #locale;
    #style;
    #numeric;

    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("Intl.RelativeTimeFormat called on null or undefined");
      const given = options === undefined ? { __proto__: null } : Object(options);
      choose(given, "localeMatcher", ["lookup", "best fit"], undefined, "RelativeTimeFormat");
      checkNumbering(locales, given);
      this.#style = choose(given, "style", ["long", "short", "narrow"], "long", "RelativeTimeFormat");
      this.#numeric = choose(given, "numeric", ["always", "auto"], "always", "RelativeTimeFormat");
      // Azerbaijani in Cyrillic has phrases of its own in Node, which are not here, so that script is refused.
      // The tag is refused once the options are known to be right.
      checkLocale(locales, /^(?:en|ru|uk|tr|de|fr|es|az(?!-cyrl))(-[A-Za-z0-9]+)*$/i);
      this.#locale = relativeLocale(locales);
      // Node writes the short and narrow styles of most English regions with other abbreviations and plurals,
      // and the long style of the regions that write a comma for the decimal point with other numbers, so a
      // region that was asked for is refused unless it is written as en-US is.
      const region = this.#locale === "en" || builtins.test(/^en-/, this.#locale) ? askedRegion(locales) : "";
      if (region !== "") {
        const asUs = this.#style === "long" ? builtins.indexOfIn(COMMA_REGIONS, region) === -1 : builtins.indexOfIn(SHORT_AS_US_REGIONS, region) !== -1;
        if (!asUs) throw new builtins.RangeError("Unsupported locale: " + region);
      }
    }

    format(value, unit) {
      return builtins.join(builtins.map(this.#parts(value, unit, "format"), (part) => part.value), "");
    }

    formatToParts(value, unit) {
      return this.#parts(value, unit, "formatToParts");
    }

    // The errors name the method that was called, as Node does.
    #parts(value, unit, method) {
      refuseNonNumber(value);
      const number = builtins.number(value);
      const text = builtins.string(unit);
      const name = builtins.endsWith(text, "s") ? builtins.slice(text, 0, -1) : text;
      if (!builtins.numberIsFinite(number)) {
        throw new builtins.RangeError("Value need to be finite number for Intl.RelativeTimeFormat.prototype." + method + "()");
      }
      if (!builtins.hasOwn(UNIT_NAMES.long, name)) {
        throw new builtins.RangeError("Invalid unit argument for Intl.RelativeTimeFormat.prototype." + method + "() '" + text + "'");
      }

      const language = builtins.toLowerCase(builtins.split(this.#locale, "-")[0]);
      if (language !== "en") return localRelativeParts(language, this.#style, this.#numeric, name, number);

      const style = this.#style;
      const word = (text) => [{ type: "literal", value: text }];
      const key = phraseNumber(number);
      if (this.#numeric === "auto" && (key === -1 || key === 0 || key === 1)) {
        if (name === "day") return word(DAY_WORDS[key]);
        if (name === "second" && key === 0) return word("now");
        if ((name === "minute" || name === "hour") && key === 0) return word("this " + name);
        if (name !== "second" && name !== "minute" && name !== "hour") {
          const unitName = PHRASE_NAMES[style][name];
          return word(WORDS[key] + " " + (typeof unitName === "string" ? unitName : unitName[0]));
        }
      }

      // India groups the digits in its own way.
      const shown = builtins.numberToLocaleString(builtins.abs(number), askedRegion(this.#locale) === "IN" ? "en-IN" : "en-US");
      const names = UNIT_NAMES[style][name];
      const unitName = typeof names === "string" ? names : names[shown === "1" ? 0 : 1];
      const amount = builtins.map(numberParts(shown), (part) => ({ type: part.type, value: part.value, unit: name }));
      const tail = (style === "narrow" ? "" : " ") + unitName;
      if (number < 0 || builtins.is(number, -0)) return builtins.concat(amount, { type: "literal", value: tail + " ago" });
      return builtins.concat([{ type: "literal", value: "in " }], amount, { type: "literal", value: tail });
    }

    resolvedOptions() {
      return { locale: this.#locale, style: this.#style, numeric: this.#numeric, numberingSystem: "latn" };
    }
  }

  // Where a text is cut. These are approximations of the Unicode rules, the same
  // for every language: a grapheme is a character with its marks and joined
  // emoji, a word is a run of letters, digits and marks, with the apostrophe, the point
  // or a comma between digits inside it, and a flag or an emoji is a word of its own; a
  // sentence ends after . ! or ? and the space that follows, or at a line break, and a
  // period does not end one before a lowercase word.
  const SEGMENT_PATTERNS = {
    grapheme: /\r\n|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:[\p{M}\u200c\ufe0f\p{Emoji_Modifier}\u{E0020}-\u{E007F}]|\u200d\p{Extended_Pictographic})*\u200d*|\p{Lo}(?:(?![\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2])[\p{M}\u200c\ufe0f\p{Emoji_Modifier}\u{E0020}-\u{E007F}]|\u200d)*(?:[\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2](?:(?![\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2])[\p{M}\u200c\ufe0f\p{Emoji_Modifier}\u{E0020}-\u{E007F}]|\u200d)*\p{Lo}(?:(?![\u094d\u09cd\u0acd\u0b4d\u0c4d\u0d4d\u1039\u17d2])[\p{M}\u200c\ufe0f\p{Emoji_Modifier}\u{E0020}-\u{E007F}]|\u200d)*)+|[^\p{Cc}\r\n\u2028\u2029](?:[\p{M}\u200c\ufe0f\p{Emoji_Modifier}\u{E0020}-\u{E007F}]|\u200d)*|[\s\S]/gu,
    word: /[\p{L}\p{N}\p{M}_\u200d]+(?:(?:['’.]|(?<=\p{N}),(?=\p{N}))[\p{L}\p{N}\p{M}_\u200d]+)*|\p{Regional_Indicator}{2}|\p{Extended_Pictographic}[\p{M}\ufe0f\p{Emoji_Modifier}]*(?:\u200d\p{Extended_Pictographic}[\p{M}\ufe0f\p{Emoji_Modifier}]*)*|\s+|[\s\S]\p{M}*/gu,
    sentence: /[\s\S]*?(?:[!?]+(?![!?])['")\]]*[^\S\r\n\u0085\u2028\u2029]*(?![^\S\r\n\u0085\u2028\u2029])(?![.])(?=[^\r\n\u0085\u2028\u2029]|$)|\.+(?:['")\]]+[^\S\r\n\u0085\u2028\u2029]*|[^\S\r\n\u0085\u2028\u2029]+|$)(?![^\S\r\n\u0085\u2028\u2029])(?![^\p{L}.!?\r\n\u0085\u2028\u2029]*\p{Ll})(?=[^\r\n\u0085\u2028\u2029]|$)|\r\n|[\n\r\u0085\u2028\u2029]|$)/gu,
  };

  // What the iterator of the segments is like in Node: an object of its own kind with only next.
  const segmentSteps = new builtins.WeakMap();
  const segmentIteratorPrototype = builtins.setPrototypeOf({}, builtins.iteratorPrototype);
  builtins.defineProperty(segmentIteratorPrototype, "next", {
    value: function next() {
      return builtins.weakMapGet(segmentSteps, this).next();
    },
    writable: true,
    configurable: true,
  });
  builtins.defineProperty(segmentIteratorPrototype, builtins.symbolToStringTag, { value: "Segmenter String Iterator", configurable: true });

  class Segments {
    #input;
    #granularity;

    constructor(input, granularity) {
      this.#input = input;
      this.#granularity = granularity;
    }

    [builtins.symbolIterator]() {
      const iterator = builtins.setPrototypeOf({}, segmentIteratorPrototype);
      builtins.weakMapSet(segmentSteps, iterator, this.#steps());
      return iterator;
    }

    // The steps of the iteration, as an object with next, so that no generator is involved.
    #steps() {
      const input = this.#input;
      const granularity = this.#granularity;
      const pattern = new RegExp(builtins.regExpSource(SEGMENT_PATTERNS[granularity]), "gu");
      let finished = false;
      return {
        next() {
          if (finished) return { value: undefined, done: true };
          const match = builtins.exec(pattern, input);
          if (match === null || match[0] === "") {
            finished = true;
            return { value: undefined, done: true };
          }
          const entry = { segment: match[0], index: match.index, input };
          if (granularity === "word") entry.isWordLike = builtins.test(/[\p{L}\p{N}]/u, match[0]);
          return { value: entry, done: false };
        },
      };
    }

    containing(index) {
      const at = builtins.trunc(builtins.number(index)) || 0;
      if (at < 0 || at >= this.#input.length) return undefined;
      const steps = this.#steps();
      for (let step = steps.next(); !step.done; step = steps.next()) {
        const entry = step.value;
        if (at < entry.index + entry.segment.length) return entry;
      }
      return undefined;
    }
  }

  // The segments have no constructor of their own, so they print as plain objects.
  delete Segments.prototype.constructor;

  // The regions each language has segmentation data for, which the locale of a Segmenter keeps; any other region is dropped.
  const SEGMENTER_REGIONS = {
    __proto__: null,
    de: "AT BE CH DE IT LI LU",
    ru: "BY KG KZ MD RU UA",
    az: "AZ",
    tr: "CY TR",
    uk: "UA",
    fr: "BE BF BI BJ BL CA CD CF CG CH CI CM DJ DZ FR GA GF GN GP GQ HT KM LU MA MC MF MG ML MQ MR MU NC NE PF PM RE RW SC SN SY TD TG TN VU WF YT",
    es: "AR BO BR BZ CL CO CR CU DO EA EC ES GQ GT HN IC MX NI PA PE PH PR PY SV US UY VE 419",
  };

  // The locale of a Segmenter for the languages of the sandbox other than English: the language, the script
  // of Azerbaijani's Latin and Cyrillic and the region where there is data for it, as Node reports them.
  function segmenterLocale(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return reportedLocale(locales, false);
    const parts = builtins.split(builtins.string(tag), "-");
    const language = builtins.toLowerCase(parts[0]);
    if (!builtins.hasOwn(SEGMENTER_REGIONS, language)) return reportedLocale(locales, false);
    let at = 1;
    let script = "";
    if (at < parts.length && parts[at].length === 4) {
      script = builtins.toUpperCase(builtins.slice(parts[at], 0, 1)) + builtins.toLowerCase(builtins.slice(parts[at], 1));
      at++;
    }
    let region = "";
    if (at < parts.length && (parts[at].length === 2 || (parts[at].length === 3 && builtins.test(/^[0-9]+$/, parts[at])))) {
      region = builtins.toUpperCase(parts[at]);
    }
    if (language !== "az" && script !== "") region = "";
    if (language !== "az" || (script !== "Latn" && script !== "Cyrl")) script = "";
    if (region !== "" && builtins.indexOfIn(builtins.split(SEGMENTER_REGIONS[language], " "), region) === -1) region = "";
    return language + (script === "" ? "" : "-" + script) + (region === "" ? "" : "-" + region);
  }

  class Segmenter {
    #locale;
    #granularity;

    constructor(locales, options) {
      locales = checkLocales(locales);
      this.#locale = segmenterLocale(locales);
      if (options === null) throw new builtins.TypeError("invalid_argument");
      const asked = options === undefined ? { __proto__: null } : Object(options);
      choose(asked, "localeMatcher", ["lookup", "best fit"], undefined, "Segmenter");
      this.#granularity = choose(asked, "granularity", ["grapheme", "word", "sentence"], "grapheme", "Segmenter");
    }

    segment(input) {
      return new Segments(builtins.string(input), this.#granularity);
    }

    resolvedOptions() {
      return { locale: this.#locale, granularity: this.#granularity };
    }
  }

  builtins.defineProperty(NumberFormat.prototype, builtins.symbolToStringTag, { value: "Intl.NumberFormat", configurable: true });
  builtins.defineProperty(DateTimeFormat.prototype, builtins.symbolToStringTag, { value: "Intl.DateTimeFormat", configurable: true });
  builtins.defineProperty(Collator.prototype, builtins.symbolToStringTag, { value: "Intl.Collator", configurable: true });
  builtins.defineProperty(Segmenter.prototype, builtins.symbolToStringTag, { value: "Intl.Segmenter", configurable: true });
  builtins.defineProperty(RelativeTimeFormat.prototype, builtins.symbolToStringTag, { value: "Intl.RelativeTimeFormat", configurable: true });
  builtins.defineProperty(PluralRules.prototype, builtins.symbolToStringTag, { value: "Intl.PluralRules", configurable: true });
  builtins.defineProperty(ListFormat.prototype, builtins.symbolToStringTag, { value: "Intl.ListFormat", configurable: true });

  // Intl.DurationFormat for English, as Node 24 writes it: the units of a duration in the long, short,
  // narrow or digital style. A value that is not a whole number, a duration whose values differ in sign,
  // a duration with no unit, and the sub-second units in the digital style are refused, as their output is
  // not written here; so are the other languages.
  const DURATION_UNITS = [
    ["years", "year", "yr", "yrs", "y"],
    ["months", "month", "mth", "mths", "m"],
    ["weeks", "week", "wk", "wks", "w"],
    ["days", "day", "day", "days", "d"],
    ["hours", "hour", "hr", "hr", "h"],
    ["minutes", "minute", "min", "min", "m"],
    ["seconds", "second", "sec", "sec", "s"],
    ["milliseconds", "millisecond", "ms", "ms", "ms"],
    ["microseconds", "microsecond", "\u03bcs", "\u03bcs", "\u03bcs"],
    ["nanoseconds", "nanosecond", "ns", "ns", "ns"],
  ];

  const RU_LONG = [
    ["год", "года", "лет"],
    ["месяц", "месяца", "месяцев"],
    ["неделя", "недели", "недель"],
    ["день", "дня", "дней"],
    ["час", "часа", "часов"],
    ["минута", "минуты", "минут"],
    ["секунда", "секунды", "секунд"],
    ["миллисекунда", "миллисекунды", "миллисекунд"],
    ["микросекунда", "микросекунды", "микросекунд"],
    ["наносекунда", "наносекунды", "наносекунд"],
  ];
  const RU_SHORT = ["г.", "мес.", "нед.", "дн.", "ч", "мин", "с", "мс", "мкс", "нс"];
  const RU_NARROW = ["г.", "м.", "н.", "д.", "ч", "мин", "с", "мс", "мкс", "нс"];

  const UK_LONG = [
    ["рік", "роки", "років"],
    ["місяць", "місяці", "місяців"],
    ["тиждень", "тижні", "тижнів"],
    ["день", "дні", "днів"],
    ["година", "години", "годин"],
    ["хвилина", "хвилини", "хвилин"],
    ["секунда", "секунди", "секунд"],
    ["мілісекунда", "мілісекунди", "мілісекунд"],
    ["мікросекунда", "мікросекунди", "мікросекунд"],
    ["наносекунда", "наносекунди", "наносекунд"],
  ];
  const AZ_LONG = ["il", "ay", "həftə", "gün", "saat", "dəqiqə", "saniyə", "millisaniyə", "mikrosaniyə", "nanosaniyə"];
  const AZ_SHORT = ["il", "ay", "hft", "gün", "saat", "dəq", "san", "msan", "μsan", "nsan"];
  const TR_LONG = ["yıl", "ay", "hafta", "gün", "saat", "dakika", "saniye", "milisaniye", "mikrosaniye", "nanosaniye"];
  const TR_SHORT = ["yıl", "ay", "hf.", "gün", "sa.", "dk.", "sn.", "msn", "μsn", "nsn"];
  const TR_NARROW = ["y", "a", "h", "g", "s", "d", "sn", "msn", "μsn", "nsn"];
  // Turkish narrow writes a space before the hour in the singular and before the micro- and nanoseconds.
  function trNarrowSpaced(index, count) {
    return index === 4 ? count === 1 : index >= 8;
  }
  const UK_SHORT = ["р.", "міс.", "тиж.", "дн.", "год", "хв", "с", "мс", "мкс", "нс"];
  const UK_NARROW = ["р", "м", "т", "д", "г", "х", "с", "мс", "мкс", "нс"];

  // The Russian form of a count: one, few or many, by its last digits.
  function russianForm(count) {
    const ones = count % 10;
    const tens = count % 100;
    if (ones === 1 && tens !== 11) return 0;
    if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return 1;
    return 2;
  }

  // The name written after a number, for the style, the unit index and the count (unsigned).
  function unitText(style, index, count, locale) {
    const unit = DURATION_UNITS[index];
    if (locale === "az") return style === "long" ? AZ_LONG[index] : AZ_SHORT[index];
    if (locale === "tr") {
      if (style === "long") return TR_LONG[index];
      if (style === "narrow") return index === 4 ? (count === 1 ? "sa" : "s") : TR_NARROW[index];
      return TR_SHORT[index];
    }
    if (locale === "uk") {
      if (style === "long") return UK_LONG[index][russianForm(count)];
      return style === "narrow" ? UK_NARROW[index] : UK_SHORT[index];
    }
    if (locale === "ru") {
      if (style === "long") return RU_LONG[index][russianForm(count)];
      if (index === 0 && russianForm(count) === 2) return "л.";
      return style === "narrow" ? RU_NARROW[index] : RU_SHORT[index];
    }
    if (style === "narrow") return unit[4];
    if (style === "short") return count === 1 ? unit[2] : unit[3];
    return count === 1 ? unit[1] : unit[1] + "s";
  }

  function twoDigits(value) {
    return value < 10 ? "0" + value : "" + value;
  }

  // The style and display of each unit for a style alone, and the base each unit's own style is read against.
  const DURATION_STYLES = [["long", "short", "narrow"], ["long", "short", "narrow"], ["long", "short", "narrow"], ["long", "short", "narrow"],
    ["long", "short", "narrow", "numeric", "2-digit"], ["long", "short", "narrow", "numeric", "2-digit"], ["long", "short", "narrow", "numeric", "2-digit"],
    ["long", "short", "narrow", "numeric"], ["long", "short", "narrow", "numeric"], ["long", "short", "narrow", "numeric"]];

  // The style and display of the ten units, resolved as Node resolves them: each unit's own option is read, then its
  // display, in the order of the table, and a numeric unit makes those after it numeric.
  function durationUnits(given, style) {
    const units = [];
    let previous = "";
    for (let i = 0; i < DURATION_UNITS.length; i++) {
      const name = DURATION_UNITS[i][0];
      let unitStyle = choose(given, name, DURATION_STYLES[i], undefined, "DurationFormat");
      let displayDefault = "always";
      if (unitStyle === undefined) {
        if (style === "digital") {
          if (i < 4 || i > 6) displayDefault = "auto";
          unitStyle = i < 4 ? "short" : "numeric";
        } else if (previous === "fractional" || previous === "numeric" || previous === "2-digit") {
          if (i !== 5 && i !== 6) displayDefault = "auto";
          unitStyle = "numeric";
        } else {
          displayDefault = "auto";
          unitStyle = style;
        }
      }
      if (unitStyle === "numeric" && i > 6) {
        unitStyle = "fractional";
        displayDefault = "auto";
      }
      const display = choose(given, name + "Display", ["auto", "always"], displayDefault, "DurationFormat");
      if (display === "always" && unitStyle === "fractional") throw new builtins.RangeError("Invalid object : #<Object>");
      if (previous === "fractional" && unitStyle !== "fractional") throw new builtins.RangeError("Invalid object : #<Object>");
      if ((previous === "numeric" || previous === "2-digit") && unitStyle !== "fractional" && unitStyle !== "numeric" && unitStyle !== "2-digit") {
        throw new builtins.RangeError("Invalid object : #<Object>");
      }
      if ((i === 5 || i === 6) && (previous === "numeric" || previous === "2-digit")) unitStyle = "2-digit";
      units[i] = { style: unitStyle, display };
      if (i >= 4) previous = unitStyle;
    }
    return units;
  }

  class DurationFormat {
    #locale;
    #style;
    #units;
    #plain;
    #fractionalDigits;

    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("invalid_argument");
      const given = options === undefined ? { __proto__: null } : Object(options);
      choose(given, "localeMatcher", ["lookup", "best fit"], undefined, "DurationFormat");
      checkNumbering(locales, given);
      this.#style = choose(given, "style", ["long", "short", "narrow", "digital"], "short", "DurationFormat");
      this.#units = durationUnits(given, this.#style);
      const digits = given.fractionalDigits;
      if (digits !== undefined) {
        const number = builtins.number(digits);
        if (!(number >= 0 && number <= 9)) throw new builtins.RangeError("fractionalDigits value is out of range.");
        this.#fractionalDigits = builtins.floor(number);
      }
      // a tag the durations are not written for is refused once the options are known to be right
      const tag = checkLocale(locales, /^(en(-US)?|ru|uk|tr|az)$/i);
      this.#locale = builtins.test(/^ru$/i, tag) ? "ru" : builtins.test(/^uk$/i, tag) ? "uk" : builtins.test(/^tr$/i, tag) ? "tr" : builtins.test(/^az$/i, tag) ? "az" : tag;
      // Whether every unit is what the style alone gives it, which is all that is written here.
      const plain = durationUnits({ __proto__: null }, this.#style);
      let same = true;
      for (let i = 0; i < plain.length; i++) if (plain[i].style !== this.#units[i].style || plain[i].display !== this.#units[i].display) same = false;
      this.#plain = same || this.#style === "digital";
    }

    format(duration) {
      return builtins.join(builtins.map(this.#parts(duration, "format"), (part) => part.value), "");
    }

    formatToParts(duration) {
      return this.#parts(duration, "formatToParts");
    }

    resolvedOptions() {
      const out = { locale: this.#locale, numberingSystem: "latn", style: this.#style };
      for (let i = 0; i < DURATION_UNITS.length; i++) {
        const name = DURATION_UNITS[i][0];
        out[name] = this.#units[i].style === "fractional" ? "numeric" : this.#units[i].style;
        out[name + "Display"] = this.#units[i].display;
      }
      if (this.#fractionalDigits !== undefined) out.fractionalDigits = this.#fractionalDigits;
      return out;
    }

    #parts(duration, method) {
      if (!this.#plain) throw new builtins.RangeError("Unsupported options for this locale");
      if (duration === undefined || duration === null) throw new builtins.TypeError("Invalid argument for Intl.DurationFormat.prototype." + method + "()");
      const values = [];
      let given = false;
      let positive = false;
      let negative = false;
      for (let i = 0; i < DURATION_UNITS.length; i++) {
        const value = duration[DURATION_UNITS[i][0]];
        if (value === undefined) {
          values[i] = 0;
          continue;
        }
        given = true;
        if (typeof value !== "number" || value % 1 !== 0) throw new builtins.RangeError("Invalid time value");
        values[i] = value;
        if (value > 0) positive = true;
        if (value < 0) negative = true;
      }
      if (!given) throw new builtins.RangeError("Invalid argument");
      if (positive && negative) throw new builtins.RangeError("Invalid object: durations of different signs");
      if (this.#style === "digital") return digitalParts(values, negative, this.#locale, this.#fractionalDigits, this.#units);

      const parts = [];
      let first = true;
      let lastShown = -1;
      for (let i = 0; i < DURATION_UNITS.length; i++) if (values[i] !== 0) lastShown = i;
      for (let i = 0; i < DURATION_UNITS.length; i++) {
        if (values[i] === 0) continue;
        const unit = DURATION_UNITS[i];
        const russian = this.#locale === "ru";
        const ukrainian = this.#locale === "uk";
        const turkish = this.#locale === "tr";
        const azerbaijani = this.#locale === "az";
        if (!first) parts[parts.length] = { type: "literal", value: ukrainian ? (i === lastShown ? " і " : ", ") : russian || turkish || (this.#style === "narrow" && !azerbaijani) ? " " : ", " };
        const amount = values[i] < 0 ? -values[i] : values[i];
        if (first && negative) parts[parts.length] = { type: "minusSign", value: "-", unit: unit[1] };
        pushDigits(parts, amount + "", unit[1], russian || ukrainian ? "\u00a0" : turkish || azerbaijani ? "." : ",");
        if (this.#style !== "narrow" || russian || azerbaijani || (turkish && trNarrowSpaced(i, amount))) parts[parts.length] = { type: "literal", value: " ", unit: unit[1] };
        parts[parts.length] = { type: "unit", value: unitText(this.#style, i, amount, this.#locale), unit: unit[1] };
        first = false;
      }
      return parts;
    }
  }

  // The digits of a number, with a group separator between each three of them, each part tagged with the unit.
  function pushDigits(parts, digits, unit, group) {
    for (let i = 0; i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 === 0) parts[parts.length] = { type: "group", value: group, unit };
      const start = i;
      let end = i;
      while (end + 1 < digits.length && (digits.length - end - 1) % 3 !== 0) end++;
      parts[parts.length] = { type: "integer", value: builtins.slice(digits, start, end + 1), unit };
      i = end;
    }
  }

  // The digital style: the years to the days as the short style writes them, then hours, minutes and seconds
  // as H:MM:SS, with the milliseconds, microseconds and nanoseconds as the decimals of the seconds, cut off (not
  // rounded) at fractionalDigits when that was given. Values are written as given, without carrying into the next unit.
  function digitalParts(values, negative, locale, fractionalDigits, units) {
    const russian = locale === "ru";
    const ukrainian = locale === "uk";
    const turkish = locale === "tr";
    const azerbaijani = locale === "az";
    if (builtins.abs(values[7]) > 1e9 || builtins.abs(values[8]) > 1e12 || builtins.abs(values[9]) > 1e15) throw new builtins.RangeError("Unsupported digital duration");
    const numeric = (i) => units[i].style === "numeric" || units[i].style === "2-digit";
    // the seconds and their decimals as nanoseconds, which stay exact below 2^53
    const nanoseconds = (values[6] < 0 ? -values[6] : values[6]) * 1e9 + builtins.abs(values[7]) * 1e6 + builtins.abs(values[8]) * 1e3 + builtins.abs(values[9]);
    // A unit is written when it is always shown or not zero; the minutes also when the hours and the seconds are,
    // so that the clock reads 1:00:03.
    const shown = [];
    for (let i = 0; i < 7; i++) shown[i] = units[i].display === "always" || (i === 6 ? nanoseconds !== 0 : values[i] !== 0);
    shown[5] = shown[5] || (numeric(4) && shown[4] && shown[6]);
    // the units are joined by commas, or by a colon where a minute follows an hour in the clock or a second is a number
    const joiner = russian || turkish ? " " : ", ";
    const groups = [];
    for (let i = 0; i < 7; i++) {
      if (!shown[i]) continue;
      const colon = groups.length > 0 && ((i === 5 && numeric(4)) || (i === 6 && numeric(6)));
      const parts = [];
      const amount = values[i] < 0 ? -values[i] : values[i];
      const first = groups.length === 0;
      if (first && negative) parts[parts.length] = { type: "minusSign", value: "-", unit: DURATION_UNITS[i][1] };
      if (i === 6) {
        const whole = builtins.floor(nanoseconds / 1e9);
        let decimals = builtins.slice("000000000" + (nanoseconds % 1e9), -9);
        if (fractionalDigits === undefined) {
          let end = 9;
          while (end > 0 && decimals[end - 1] === "0") end--;
          decimals = builtins.slice(decimals, 0, end);
        } else {
          decimals = builtins.slice(decimals + "000000000", 0, fractionalDigits);
        }
        if (numeric(6)) parts[parts.length] = { type: "integer", value: units[6].style === "2-digit" ? twoDigits(whole) : "" + whole, unit: "second" };
        else pushDigits(parts, whole + "", "second", russian || ukrainian ? "\u00a0" : turkish || azerbaijani ? "." : ",");
        if (decimals.length > 0) {
          parts[parts.length] = { type: "decimal", value: russian || ukrainian || turkish || azerbaijani ? "," : ".", unit: "second" };
          parts[parts.length] = { type: "fraction", value: decimals, unit: "second" };
        }
        if (!numeric(6)) {
          // a number with decimals agrees as a fraction does, which is the form of two
          if (units[6].style !== "narrow" || russian || azerbaijani || (turkish && trNarrowSpaced(6, whole))) parts[parts.length] = { type: "literal", value: " ", unit: "second" };
          parts[parts.length] = { type: "unit", value: unitText(units[6].style, 6, decimals.length > 0 ? 2 : whole, locale), unit: "second" };
        }
      } else if (numeric(i)) {
        parts[parts.length] = { type: "integer", value: units[i].style === "2-digit" ? twoDigits(amount) : "" + amount, unit: DURATION_UNITS[i][1] };
      } else {
        pushDigits(parts, amount + "", DURATION_UNITS[i][1], russian || ukrainian ? "\u00a0" : turkish || azerbaijani ? "." : ",");
        if (units[i].style !== "narrow" || russian || azerbaijani || (turkish && trNarrowSpaced(i, amount))) parts[parts.length] = { type: "literal", value: " ", unit: DURATION_UNITS[i][1] };
        parts[parts.length] = { type: "unit", value: unitText(units[i].style, i, amount, locale), unit: DURATION_UNITS[i][1] };
      }
      if (colon) groups[groups.length - 1].items[groups[groups.length - 1].items.length] = builtins.concat([{ type: "literal", value: ":" }], parts);
      else groups[groups.length] = { items: [parts] };
    }
    const out = [];
    for (let g = 0; g < groups.length; g++) {
      if (g > 0) out[out.length] = { type: "literal", value: ukrainian && g === groups.length - 1 ? " і " : joiner };
      for (let k = 0; k < groups[g].items.length; k++) for (let j = 0; j < groups[g].items[k].length; j++) out[out.length] = groups[g].items[k][j];
    }
    return out;
  }

  // Called without new, as the real ones may be
  function callable(Class) {
    const wrapper = function (locales, options) {
      return new Class(locales, options);
    };
    wrapper.prototype = Class.prototype;
    define(Class.prototype, "constructor", wrapper);
    define(wrapper, "name", Class.name);
    return wrapper;
  }

  // Names Intl.DisplayNames gives in English, as Node 26.13 gives them. A region
  // with a numeric code is a UN M.49 area. Only base languages are named.
  const REGION_NAMES = {
    "AC": "Ascension Island", "AD": "Andorra", "AE": "United Arab Emirates",
    "AF": "Afghanistan", "AG": "Antigua & Barbuda", "AI": "Anguilla",
    "AL": "Albania", "AM": "Armenia", "AN": "Cura\u00e7ao",
    "AO": "Angola", "AQ": "Antarctica", "AR": "Argentina",
    "AS": "American Samoa", "AT": "Austria", "AU": "Australia",
    "AW": "Aruba", "AX": "\u00c5land Islands", "AZ": "Azerbaijan",
    "BA": "Bosnia & Herzegovina", "BB": "Barbados", "BD": "Bangladesh",
    "BE": "Belgium", "BF": "Burkina Faso", "BG": "Bulgaria",
    "BH": "Bahrain", "BI": "Burundi", "BJ": "Benin",
    "BL": "St. Barth\u00e9lemy", "BM": "Bermuda", "BN": "Brunei",
    "BO": "Bolivia", "BQ": "Caribbean Netherlands", "BR": "Brazil",
    "BS": "Bahamas", "BT": "Bhutan", "BU": "Myanmar (Burma)",
    "BV": "Bouvet Island", "BW": "Botswana", "BY": "Belarus",
    "BZ": "Belize", "CA": "Canada", "CC": "Cocos (Keeling) Islands",
    "CD": "Congo - Kinshasa", "CF": "Central African Republic", "CG": "Congo - Brazzaville",
    "CH": "Switzerland", "CI": "C\u00f4te d\u2019Ivoire", "CK": "Cook Islands",
    "CL": "Chile", "CM": "Cameroon", "CN": "China",
    "CO": "Colombia", "CP": "Clipperton Island", "CQ": "Sark",
    "CR": "Costa Rica", "CS": "Serbia", "CU": "Cuba",
    "CV": "Cape Verde", "CW": "Cura\u00e7ao", "CX": "Christmas Island",
    "CY": "Cyprus", "CZ": "Czechia", "DD": "Germany",
    "DE": "Germany", "DG": "Diego Garcia", "DJ": "Djibouti",
    "DK": "Denmark", "DM": "Dominica", "DO": "Dominican Republic",
    "DY": "Benin", "DZ": "Algeria", "EA": "Ceuta & Melilla",
    "EC": "Ecuador", "EE": "Estonia", "EG": "Egypt",
    "EH": "Western Sahara", "ER": "Eritrea", "ES": "Spain",
    "ET": "Ethiopia", "EU": "European Union", "EZ": "Eurozone",
    "FI": "Finland", "FJ": "Fiji", "FK": "Falkland Islands",
    "FM": "Micronesia", "FO": "Faroe Islands", "FR": "France",
    "FX": "France", "GA": "Gabon", "GB": "United Kingdom",
    "GD": "Grenada", "GE": "Georgia", "GF": "French Guiana",
    "GG": "Guernsey", "GH": "Ghana", "GI": "Gibraltar",
    "GL": "Greenland", "GM": "Gambia", "GN": "Guinea",
    "GP": "Guadeloupe", "GQ": "Equatorial Guinea", "GR": "Greece",
    "GS": "South Georgia & South Sandwich Islands", "GT": "Guatemala", "GU": "Guam",
    "GW": "Guinea-Bissau", "GY": "Guyana", "HK": "Hong Kong SAR China",
    "HM": "Heard & McDonald Islands", "HN": "Honduras", "HR": "Croatia",
    "HT": "Haiti", "HU": "Hungary", "HV": "Burkina Faso",
    "IC": "Canary Islands", "ID": "Indonesia", "IE": "Ireland",
    "IL": "Israel", "IM": "Isle of Man", "IN": "India",
    "IO": "British Indian Ocean Territory", "IQ": "Iraq", "IR": "Iran",
    "IS": "Iceland", "IT": "Italy", "JE": "Jersey",
    "JM": "Jamaica", "JO": "Jordan", "JP": "Japan",
    "KE": "Kenya", "KG": "Kyrgyzstan", "KH": "Cambodia",
    "KI": "Kiribati", "KM": "Comoros", "KN": "St. Kitts & Nevis",
    "KP": "North Korea", "KR": "South Korea", "KW": "Kuwait",
    "KY": "Cayman Islands", "KZ": "Kazakhstan", "LA": "Laos",
    "LB": "Lebanon", "LC": "St. Lucia", "LI": "Liechtenstein",
    "LK": "Sri Lanka", "LR": "Liberia", "LS": "Lesotho",
    "LT": "Lithuania", "LU": "Luxembourg", "LV": "Latvia",
    "LY": "Libya", "MA": "Morocco", "MC": "Monaco",
    "MD": "Moldova", "ME": "Montenegro", "MF": "St. Martin",
    "MG": "Madagascar", "MH": "Marshall Islands", "MK": "North Macedonia",
    "ML": "Mali", "MM": "Myanmar (Burma)", "MN": "Mongolia",
    "MO": "Macao SAR China", "MP": "Northern Mariana Islands", "MQ": "Martinique",
    "MR": "Mauritania", "MS": "Montserrat", "MT": "Malta",
    "MU": "Mauritius", "MV": "Maldives", "MW": "Malawi",
    "MX": "Mexico", "MY": "Malaysia", "MZ": "Mozambique",
    "NA": "Namibia", "NC": "New Caledonia", "NE": "Niger",
    "NF": "Norfolk Island", "NG": "Nigeria", "NH": "Vanuatu",
    "NI": "Nicaragua", "NL": "Netherlands", "NO": "Norway",
    "NP": "Nepal", "NR": "Nauru", "NU": "Niue",
    "NZ": "New Zealand", "OM": "Oman", "PA": "Panama",
    "PE": "Peru", "PF": "French Polynesia", "PG": "Papua New Guinea",
    "PH": "Philippines", "PK": "Pakistan", "PL": "Poland",
    "PM": "St. Pierre & Miquelon", "PN": "Pitcairn Islands", "PR": "Puerto Rico",
    "PS": "Palestinian Territories", "PT": "Portugal", "PW": "Palau",
    "PY": "Paraguay", "QA": "Qatar", "QO": "Outlying Oceania",
    "RE": "R\u00e9union", "RH": "Zimbabwe", "RO": "Romania",
    "RS": "Serbia", "RU": "Russia", "RW": "Rwanda",
    "SA": "Saudi Arabia", "SB": "Solomon Islands", "SC": "Seychelles",
    "SD": "Sudan", "SE": "Sweden", "SG": "Singapore",
    "SH": "St. Helena", "SI": "Slovenia", "SJ": "Svalbard & Jan Mayen",
    "SK": "Slovakia", "SL": "Sierra Leone", "SM": "San Marino",
    "SN": "Senegal", "SO": "Somalia", "SR": "Suriname",
    "SS": "South Sudan", "ST": "S\u00e3o Tom\u00e9 & Pr\u00edncipe", "SU": "Russia",
    "SV": "El Salvador", "SX": "Sint Maarten", "SY": "Syria",
    "SZ": "Eswatini", "TA": "Tristan da Cunha", "TC": "Turks & Caicos Islands",
    "TD": "Chad", "TF": "French Southern Territories", "TG": "Togo",
    "TH": "Thailand", "TJ": "Tajikistan", "TK": "Tokelau",
    "TL": "Timor-Leste", "TM": "Turkmenistan", "TN": "Tunisia",
    "TO": "Tonga", "TP": "Timor-Leste", "TR": "T\u00fcrkiye",
    "TT": "Trinidad & Tobago", "TV": "Tuvalu", "TW": "Taiwan",
    "TZ": "Tanzania", "UA": "Ukraine", "UG": "Uganda",
    "UK": "United Kingdom", "UM": "U.S. Outlying Islands", "UN": "United Nations",
    "US": "United States", "UY": "Uruguay", "UZ": "Uzbekistan",
    "VA": "Vatican City", "VC": "St. Vincent & Grenadines", "VD": "Vietnam",
    "VE": "Venezuela", "VG": "British Virgin Islands", "VI": "U.S. Virgin Islands",
    "VN": "Vietnam", "VU": "Vanuatu", "WF": "Wallis & Futuna",
    "WS": "Samoa", "XA": "Pseudo-Accents", "XB": "Pseudo-Bidi",
    "XK": "Kosovo", "YD": "Yemen", "YE": "Yemen",
    "YT": "Mayotte", "YU": "Serbia", "ZA": "South Africa",
    "ZM": "Zambia", "ZR": "Congo - Kinshasa", "ZW": "Zimbabwe",
    "ZZ": "Unknown Region", "001": "world", "002": "Africa",
    "003": "North America", "005": "South America", "009": "Oceania",
    "011": "Western Africa", "013": "Central America", "014": "Eastern Africa",
    "015": "Northern Africa", "017": "Middle Africa", "018": "Southern Africa",
    "019": "Americas", "021": "Northern America", "029": "Caribbean",
    "030": "Eastern Asia", "034": "Southern Asia", "035": "Southeast Asia",
    "039": "Southern Europe", "053": "Australasia", "054": "Melanesia",
    "057": "Micronesian Region", "061": "Polynesia", "142": "Asia",
    "143": "Central Asia", "145": "Western Asia", "150": "Europe",
    "151": "Eastern Europe", "154": "Northern Europe", "155": "Western Europe",
    "202": "Sub-Saharan Africa", "419": "Latin America",
  };

  const SHORT_REGION_NAMES = {
    "BA": "Bosnia", "CC": "Cocos Islands", "GB": "UK",
    "HK": "Hong Kong", "MM": "Myanmar", "MO": "Macao",
    "PN": "Pitcairn", "PS": "Palestine", "UN": "UN",
    "US": "US",
  };

  const CURRENCY_NAMES = {
    "ADP": "Andorran Peseta", "AED": "United Arab Emirates Dirham", "AFA": "Afghan Afghani (1927\u20132002)",
    "AFN": "Afghan Afghani", "ALK": "Albanian Lek (1946\u20131965)", "ALL": "Albanian Lek",
    "AMD": "Armenian Dram", "ANG": "Netherlands Antillean Guilder", "AOA": "Angolan Kwanza",
    "AOK": "Angolan Kwanza (1977\u20131991)", "AON": "Angolan New Kwanza (1990\u20132000)", "AOR": "Angolan Readjusted Kwanza (1995\u20131999)",
    "ARA": "Argentine Austral", "ARL": "Argentine Peso Ley (1970\u20131983)", "ARM": "Argentine Peso (1881\u20131970)",
    "ARP": "Argentine Peso (1983\u20131985)", "ARS": "Argentine Peso", "ATS": "Austrian Schilling",
    "AUD": "Australian Dollar", "AWG": "Aruban Florin", "AZM": "Azerbaijani Manat (1993\u20132006)",
    "AZN": "Azerbaijani Manat", "BAD": "Bosnia-Herzegovina Dinar (1992\u20131994)", "BAM": "Bosnia-Herzegovina Convertible Mark",
    "BAN": "Bosnia-Herzegovina New Dinar (1994\u20131997)", "BBD": "Barbadian Dollar", "BDT": "Bangladeshi Taka",
    "BEC": "Belgian Franc (convertible)", "BEF": "Belgian Franc", "BEL": "Belgian Franc (financial)",
    "BGL": "Bulgarian Hard Lev", "BGM": "Bulgarian Socialist Lev", "BGN": "Bulgarian Lev",
    "BGO": "Bulgarian Lev (1879\u20131952)", "BHD": "Bahraini Dinar", "BIF": "Burundian Franc",
    "BMD": "Bermudan Dollar", "BND": "Brunei Dollar", "BOB": "Bolivian Boliviano",
    "BOL": "Bolivian Boliviano (1863\u20131963)", "BOP": "Bolivian Peso", "BOV": "Bolivian Mvdol",
    "BRB": "Brazilian New Cruzeiro (1967\u20131986)", "BRC": "Brazilian Cruzado (1986\u20131989)", "BRE": "Brazilian Cruzeiro (1990\u20131993)",
    "BRL": "Brazilian Real", "BRN": "Brazilian New Cruzado (1989\u20131990)", "BRR": "Brazilian Cruzeiro (1993\u20131994)",
    "BRZ": "Brazilian Cruzeiro (1942\u20131967)", "BSD": "Bahamian Dollar", "BTN": "Bhutanese Ngultrum",
    "BUK": "Burmese Kyat", "BWP": "Botswanan Pula", "BYB": "Belarusian Ruble (1994\u20131999)",
    "BYN": "Belarusian Ruble", "BYR": "Belarusian Ruble (2000\u20132016)", "BZD": "Belize Dollar",
    "CAD": "Canadian Dollar", "CDF": "Congolese Franc", "CHE": "WIR Euro",
    "CHF": "Swiss Franc", "CHW": "WIR Franc", "CLE": "Chilean Escudo",
    "CLF": "Chilean Unit of Account (UF)", "CLP": "Chilean Peso", "CNH": "Chinese Yuan (offshore)",
    "CNX": "Chinese People\u2019s Bank Dollar", "CNY": "Chinese Yuan", "COP": "Colombian Peso",
    "COU": "Colombian Real Value Unit", "CRC": "Costa Rican Col\u00f3n", "CSD": "Serbian Dinar (2002\u20132006)",
    "CSK": "Czechoslovak Hard Koruna", "CUC": "Cuban Convertible Peso", "CUP": "Cuban Peso",
    "CVE": "Cape Verdean Escudo", "CYP": "Cypriot Pound", "CZK": "Czech Koruna",
    "DDM": "East German Mark", "DEM": "German Mark", "DJF": "Djiboutian Franc",
    "DKK": "Danish Krone", "DOP": "Dominican Peso", "DZD": "Algerian Dinar",
    "ECS": "Ecuadorian Sucre", "ECV": "Ecuadorian Unit of Constant Value", "EEK": "Estonian Kroon",
    "EGP": "Egyptian Pound", "ERN": "Eritrean Nakfa", "ESA": "Spanish Peseta (A account)",
    "ESB": "Spanish Peseta (convertible account)", "ESP": "Spanish Peseta", "ETB": "Ethiopian Birr",
    "EUR": "Euro", "FIM": "Finnish Markka", "FJD": "Fijian Dollar",
    "FKP": "Falkland Islands Pound", "FRF": "French Franc", "GBP": "British Pound",
    "GEK": "Georgian Kupon Larit", "GEL": "Georgian Lari", "GHC": "Ghanaian Cedi (1979\u20132007)",
    "GHS": "Ghanaian Cedi", "GIP": "Gibraltar Pound", "GMD": "Gambian Dalasi",
    "GNF": "Guinean Franc", "GNS": "Guinean Syli", "GQE": "Equatorial Guinean Ekwele",
    "GRD": "Greek Drachma", "GTQ": "Guatemalan Quetzal", "GWE": "Portuguese Guinea Escudo",
    "GWP": "Guinea-Bissau Peso", "GYD": "Guyanaese Dollar", "HKD": "Hong Kong Dollar",
    "HNL": "Honduran Lempira", "HRD": "Croatian Dinar", "HRK": "Croatian Kuna",
    "HTG": "Haitian Gourde", "HUF": "Hungarian Forint", "IDR": "Indonesian Rupiah",
    "IEP": "Irish Pound", "ILP": "Israeli Pound", "ILR": "Israeli Shekel (1980\u20131985)",
    "ILS": "Israeli New Shekel", "INR": "Indian Rupee", "IQD": "Iraqi Dinar",
    "IRR": "Iranian Rial", "ISJ": "Icelandic Kr\u00f3na (1918\u20131981)", "ISK": "Icelandic Kr\u00f3na",
    "ITL": "Italian Lira", "JMD": "Jamaican Dollar", "JOD": "Jordanian Dinar",
    "JPY": "Japanese Yen", "KES": "Kenyan Shilling", "KGS": "Kyrgyz Som",
    "KHR": "Cambodian Riel", "KMF": "Comorian Franc", "KPW": "North Korean Won",
    "KRH": "South Korean Hwan (1953\u20131962)", "KRO": "South Korean Won (1945\u20131953)", "KRW": "South Korean Won",
    "KWD": "Kuwaiti Dinar", "KYD": "Cayman Islands Dollar", "KZT": "Kazakhstani Tenge",
    "LAK": "Laotian Kip", "LBP": "Lebanese Pound", "LKR": "Sri Lankan Rupee",
    "LRD": "Liberian Dollar", "LSL": "Lesotho Loti", "LTL": "Lithuanian Litas",
    "LTT": "Lithuanian Talonas", "LUC": "Luxembourgian Convertible Franc", "LUF": "Luxembourgian Franc",
    "LUL": "Luxembourg Financial Franc", "LVL": "Latvian Lats", "LVR": "Latvian Ruble",
    "LYD": "Libyan Dinar", "MAD": "Moroccan Dirham", "MAF": "Moroccan Franc",
    "MCF": "Monegasque Franc", "MDC": "Moldovan Cupon", "MDL": "Moldovan Leu",
    "MGA": "Malagasy Ariary", "MGF": "Malagasy Franc", "MKD": "Macedonian Denar",
    "MKN": "Macedonian Denar (1992\u20131993)", "MLF": "Malian Franc", "MMK": "Myanmar Kyat",
    "MNT": "Mongolian Tugrik", "MOP": "Macanese Pataca", "MRO": "Mauritanian Ouguiya (1973\u20132017)",
    "MRU": "Mauritanian Ouguiya", "MTL": "Maltese Lira", "MTP": "Maltese Pound",
    "MUR": "Mauritian Rupee", "MVP": "Maldivian Rupee (1947\u20131981)", "MVR": "Maldivian Rufiyaa",
    "MWK": "Malawian Kwacha", "MXN": "Mexican Peso", "MXP": "Mexican Silver Peso (1861\u20131992)",
    "MXV": "Mexican Investment Unit", "MYR": "Malaysian Ringgit", "MZE": "Mozambican Escudo",
    "MZM": "Mozambican Metical (1980\u20132006)", "MZN": "Mozambican Metical", "NAD": "Namibian Dollar",
    "NGN": "Nigerian Naira", "NIC": "Nicaraguan C\u00f3rdoba (1988\u20131991)", "NIO": "Nicaraguan C\u00f3rdoba",
    "NLG": "Dutch Guilder", "NOK": "Norwegian Krone", "NPR": "Nepalese Rupee",
    "NZD": "New Zealand Dollar", "OMR": "Omani Rial", "PAB": "Panamanian Balboa",
    "PEI": "Peruvian Inti", "PEN": "Peruvian Sol", "PES": "Peruvian Sol (1863\u20131965)",
    "PGK": "Papua New Guinean Kina", "PHP": "Philippine Peso", "PKR": "Pakistani Rupee",
    "PLN": "Polish Zloty", "PLZ": "Polish Zloty (1950\u20131995)", "PTE": "Portuguese Escudo",
    "PYG": "Paraguayan Guarani", "QAR": "Qatari Riyal", "RHD": "Rhodesian Dollar",
    "ROL": "Romanian Leu (1952\u20132006)", "RON": "Romanian Leu", "RSD": "Serbian Dinar",
    "RUB": "Russian Ruble", "RUR": "Russian Ruble (1991\u20131998)", "RWF": "Rwandan Franc",
    "SAR": "Saudi Riyal", "SBD": "Solomon Islands Dollar", "SCR": "Seychellois Rupee",
    "SDD": "Sudanese Dinar (1992\u20132007)", "SDG": "Sudanese Pound", "SDP": "Sudanese Pound (1957\u20131998)",
    "SEK": "Swedish Krona", "SGD": "Singapore Dollar", "SHP": "St. Helena Pound",
    "SIT": "Slovenian Tolar", "SKK": "Slovak Koruna", "SLE": "Sierra Leonean Leone",
    "SLL": "Sierra Leonean Leone (1964\u20142022)", "SOS": "Somali Shilling", "SRD": "Surinamese Dollar",
    "SRG": "Surinamese Guilder", "SSP": "South Sudanese Pound", "STD": "S\u00e3o Tom\u00e9 & Pr\u00edncipe Dobra (1977\u20132017)",
    "STN": "S\u00e3o Tom\u00e9 & Pr\u00edncipe Dobra", "SUR": "Soviet Rouble", "SVC": "Salvadoran Col\u00f3n",
    "SYP": "Syrian Pound", "SZL": "Swazi Lilangeni", "THB": "Thai Baht",
    "TJR": "Tajikistani Ruble", "TJS": "Tajikistani Somoni", "TMM": "Turkmenistani Manat (1993\u20132009)",
    "TMT": "Turkmenistani Manat", "TND": "Tunisian Dinar", "TOP": "Tongan Pa\u02bbanga",
    "TPE": "Timorese Escudo", "TRL": "Turkish Lira (1922\u20132005)", "TRY": "Turkish Lira",
    "TTD": "Trinidad & Tobago Dollar", "TWD": "New Taiwan Dollar", "TZS": "Tanzanian Shilling",
    "UAH": "Ukrainian Hryvnia", "UAK": "Ukrainian Karbovanets", "UGS": "Ugandan Shilling (1966\u20131987)",
    "UGX": "Ugandan Shilling", "USD": "US Dollar", "USN": "US Dollar (Next day)",
    "USS": "US Dollar (Same day)", "UYI": "Uruguayan Peso (Indexed Units)", "UYP": "Uruguayan Peso (1975\u20131993)",
    "UYU": "Uruguayan Peso", "UYW": "Uruguayan Nominal Wage Index Unit", "UZS": "Uzbekistani Som",
    "VEB": "Venezuelan Bol\u00edvar (1871\u20132008)", "VED": "Bol\u00edvar Soberano", "VEF": "Venezuelan Bol\u00edvar (2008\u20132018)",
    "VES": "Venezuelan Bol\u00edvar", "VND": "Vietnamese Dong", "VNN": "Vietnamese Dong (1978\u20131985)",
    "VUV": "Vanuatu Vatu", "WST": "Samoan Tala", "XAF": "Central African CFA Franc",
    "XAG": "Silver", "XAU": "Gold", "XBA": "European Composite Unit",
    "XBB": "European Monetary Unit", "XBC": "European Unit of Account (XBC)", "XBD": "European Unit of Account (XBD)",
    "XCD": "East Caribbean Dollar", "XCG": "Caribbean guilder", "XDR": "Special Drawing Rights",
    "XEU": "European Currency Unit", "XFO": "French Gold Franc", "XFU": "French UIC-Franc",
    "XOF": "West African CFA Franc", "XPD": "Palladium", "XPF": "CFP Franc",
    "XPT": "Platinum", "XRE": "RINET Funds", "XSU": "Sucre",
    "XTS": "Testing Currency Code", "XUA": "ADB Unit of Account", "XXX": "Unknown Currency",
    "YDD": "Yemeni Dinar", "YER": "Yemeni Rial", "YUD": "Yugoslavian Hard Dinar (1966\u20131990)",
    "YUM": "Yugoslavian New Dinar (1994\u20132002)", "YUN": "Yugoslavian Convertible Dinar (1990\u20131992)", "YUR": "Yugoslavian Reformed Dinar (1992\u20131993)",
    "ZAL": "South African Rand (financial)", "ZAR": "South African Rand", "ZMK": "Zambian Kwacha (1968\u20132012)",
    "ZMW": "Zambian Kwacha", "ZRN": "Zairean New Zaire (1993\u20131998)", "ZRZ": "Zairean Zaire (1971\u20131993)",
    "ZWD": "Zimbabwean Dollar (1980\u20132008)", "ZWG": "Zimbabwean Gold", "ZWL": "Zimbabwean Dollar (2009\u20132024)",
    "ZWR": "Zimbabwean Dollar (2008)",
  };

  const LANGUAGE_NAMES = {
    "aa": "Afar", "ab": "Abkhazian", "ae": "Avestan",
    "af": "Afrikaans", "ak": "Akan", "am": "Amharic",
    "an": "Aragonese", "ar": "Arabic", "as": "Assamese",
    "av": "Avaric", "ay": "Aymara", "az": "Azerbaijani",
    "ba": "Bashkir", "be": "Belarusian", "bg": "Bulgarian",
    "bh": "Bhojpuri", "bi": "Bislama", "bm": "Bambara",
    "bn": "Bangla", "bo": "Tibetan", "br": "Breton",
    "bs": "Bosnian", "ca": "Catalan", "ce": "Chechen",
    "ch": "Chamorro", "co": "Corsican", "cr": "Cree",
    "cs": "Czech", "cu": "Church Slavic", "cv": "Chuvash",
    "cy": "Welsh", "da": "Danish", "de": "German",
    "dv": "Divehi", "dz": "Dzongkha", "ee": "Ewe",
    "el": "Greek", "en": "English", "eo": "Esperanto",
    "es": "Spanish", "et": "Estonian", "eu": "Basque",
    "fa": "Persian", "ff": "Fula", "fi": "Finnish",
    "fj": "Fijian", "fo": "Faroese", "fr": "French",
    "fy": "Western Frisian", "ga": "Irish", "gd": "Scottish Gaelic",
    "gl": "Galician", "gn": "Guarani", "gu": "Gujarati",
    "gv": "Manx", "ha": "Hausa", "he": "Hebrew",
    "hi": "Hindi", "ho": "Hiri Motu", "hr": "Croatian",
    "ht": "Haitian Creole", "hu": "Hungarian", "hy": "Armenian",
    "hz": "Herero", "ia": "Interlingua", "id": "Indonesian",
    "ie": "Interlingue", "ig": "Igbo", "ii": "Sichuan Yi",
    "ik": "Inupiaq", "in": "Indonesian", "io": "Ido",
    "is": "Icelandic", "it": "Italian", "iu": "Inuktitut",
    "iw": "Hebrew", "ja": "Japanese", "ji": "Yiddish",
    "jv": "Javanese", "jw": "Javanese", "ka": "Georgian",
    "kg": "Kongo", "ki": "Kikuyu", "kj": "Kuanyama",
    "kk": "Kazakh", "kl": "Kalaallisut", "km": "Khmer",
    "kn": "Kannada", "ko": "Korean", "kr": "Kanuri",
    "ks": "Kashmiri", "ku": "Kurdish", "kv": "Komi",
    "kw": "Cornish", "ky": "Kyrgyz", "la": "Latin",
    "lb": "Luxembourgish", "lg": "Ganda", "li": "Limburgish",
    "ln": "Lingala", "lo": "Lao", "lt": "Lithuanian",
    "lu": "Luba-Katanga", "lv": "Latvian", "mg": "Malagasy",
    "mh": "Marshallese", "mi": "M\u0101ori", "mk": "Macedonian",
    "ml": "Malayalam", "mn": "Mongolian", "mo": "Romanian",
    "mr": "Marathi", "ms": "Malay", "mt": "Maltese",
    "my": "Burmese", "na": "Nauru", "nb": "Norwegian Bokm\u00e5l",
    "nd": "North Ndebele", "ne": "Nepali", "ng": "Ndonga",
    "nl": "Dutch", "nn": "Norwegian Nynorsk", "no": "Norwegian",
    "nr": "South Ndebele", "nv": "Navajo", "ny": "Nyanja",
    "oc": "Occitan", "oj": "Ojibwa", "om": "Oromo",
    "or": "Odia", "os": "Ossetic", "pa": "Punjabi",
    "pi": "Pali", "pl": "Polish", "ps": "Pashto",
    "pt": "Portuguese", "qu": "Quechua", "rm": "Romansh",
    "rn": "Rundi", "ro": "Romanian", "ru": "Russian",
    "rw": "Kinyarwanda", "sa": "Sanskrit", "sc": "Sardinian",
    "sd": "Sindhi", "se": "Northern Sami", "sg": "Sango",
    "sh": "Serbian (Latin)", "si": "Sinhala", "sk": "Slovak",
    "sl": "Slovenian", "sm": "Samoan", "sn": "Shona",
    "so": "Somali", "sq": "Albanian", "sr": "Serbian",
    "ss": "Swati", "st": "Southern Sotho", "su": "Sundanese",
    "sv": "Swedish", "sw": "Swahili", "ta": "Tamil",
    "te": "Telugu", "tg": "Tajik", "th": "Thai",
    "ti": "Tigrinya", "tk": "Turkmen", "tl": "Filipino",
    "tn": "Tswana", "to": "Tongan", "tr": "Turkish",
    "ts": "Tsonga", "tt": "Tatar", "tw": "Akan",
    "ty": "Tahitian", "ug": "Uyghur", "uk": "Ukrainian",
    "ur": "Urdu", "uz": "Uzbek", "ve": "Venda",
    "vi": "Vietnamese", "vo": "Volap\u00fck", "wa": "Walloon",
    "wo": "Wolof", "xh": "Xhosa", "yi": "Yiddish",
    "yo": "Yoruba", "za": "Zhuang", "zh": "Chinese",
    "zu": "Zulu", "zxx": "No linguistic content",
  };

  // Language tags with a region or script that Node names as a whole, as [dialect, standard] pairs.
  const COMPOUND_LANGUAGE_NAMES = {
    "en-us": ["American English", "English (United States)"],
    "en-gb": ["British English", "English (United Kingdom)"],
    "en-au": ["Australian English", "English (Australia)"],
    "en-ca": ["Canadian English", "English (Canada)"],
    "en-in": ["English (India)", "English (India)"],
    "en-nz": ["English (New Zealand)", "English (New Zealand)"],
    "en-ie": ["English (Ireland)", "English (Ireland)"],
    "en-za": ["English (South Africa)", "English (South Africa)"],
    "pt-br": ["Brazilian Portuguese", "Portuguese (Brazil)"],
    "pt-pt": ["European Portuguese", "Portuguese (Portugal)"],
    "zh-hans": ["Simplified Chinese", "Chinese (Simplified)"],
    "zh-hant": ["Traditional Chinese", "Chinese (Traditional)"],
    "sr-latn": ["Serbian (Latin)", "Serbian (Latin)"],
    "sr-cyrl": ["Serbian (Cyrillic)", "Serbian (Cyrillic)"],
    "az-cyrl": ["Azerbaijani (Cyrillic)", "Azerbaijani (Cyrillic)"],
    "az-latn": ["Azerbaijani (Latin)", "Azerbaijani (Latin)"],
    "uz-cyrl": ["Uzbek (Cyrillic)", "Uzbek (Cyrillic)"],
    "uz-latn": ["Uzbek (Latin)", "Uzbek (Latin)"],
    "es-419": ["Latin American Spanish", "Spanish (Latin America)"],
    "es-mx": ["Mexican Spanish", "Spanish (Mexico)"],
    "es-es": ["European Spanish", "Spanish (Spain)"],
    "de-ch": ["Swiss High German", "German (Switzerland)"],
    "de-at": ["Austrian German", "German (Austria)"],
    "fr-ca": ["Canadian French", "French (Canada)"],
    "fr-ch": ["Swiss French", "French (Switzerland)"],
    "nl-be": ["Flemish", "Dutch (Belgium)"],
    "ro-md": ["Moldavian", "Romanian (Moldova)"],
    "sw-cd": ["Congo Swahili", "Swahili (Congo - Kinshasa)"],
    "mn-mong": ["Mongolian (Mongolian)", "Mongolian (Mongolian)"],
    "bs-cyrl": ["Bosnian (Cyrillic)", "Bosnian (Cyrillic)"],
    "ha-ne": ["Hausa (Niger)", "Hausa (Niger)"],
  };

  // The English names of the scripts Node names, from its CLDR data; a code not here is given back as written.
  const SCRIPT_NAMES = {
    __proto__: null,
    Latn: "Latin",
    Cyrl: "Cyrillic",
    Arab: "Arabic",
    Grek: "Greek",
    Hans: "Simplified",
    Hant: "Traditional",
    Hebr: "Hebrew",
    Jpan: "Japanese",
    Kore: "Korean",
    Deva: "Devanagari",
    Armn: "Armenian",
    Geor: "Georgian",
    Thai: "Thai",
    Hira: "Hiragana",
    Kana: "Katakana",
    Hang: "Hangul",
    Zyyy: "Common",
    Zinh: "Inherited",
    Zzzz: "Unknown Script",
    Zxxx: "Unwritten",
    Bopo: "Bopomofo",
    Beng: "Bangla",
    Ethi: "Ethiopic",
    Khmr: "Khmer",
    Mong: "Mongolian",
    Tibt: "Tibetan",
    Mymr: "Myanmar",
    Taml: "Tamil",
    Telu: "Telugu",
    Gujr: "Gujarati",
    Guru: "Gurmukhi",
    Knda: "Kannada",
    Mlym: "Malayalam",
    Sinh: "Sinhala",
    Laoo: "Lao",
    Cher: "Cherokee",
    Copt: "Coptic",
    Runr: "Runic",
    Ogam: "Ogham",
    Brai: "Braille",
    Hmng: "Pahawh Hmong",
    Yiii: "Yi",
    Tfng: "Tifinagh",
    Adlm: "Adlam",
    Nkoo: "N’Ko",
    Vaii: "Vai",
  };
  // A language with a script, a region or both, named as Node does: the language, then the script and region in brackets.
  // Unknown parts are written as given only when echo is set (fallback code); otherwise there is no name.
  // Variant subtags Node names in English, as Node 26.13 names them. A variant Node does not name is left
  // out, and a tag with one of these is named only when that is its single variant.
  const VARIANT_NAMES = {
    "1606nict": "Late Middle French to 1606", "1694acad": "Early Modern French",
    "1901": "Traditional German orthography", "1959acad": "Academic",
    "1994": "Standardized Resian orthography", "1996": "German orthography of 1996",
    "abl1943": "Orthographic formulation of 1943", "alalc97": "ALA-LC Romanization, 1997 edition",
    "aluku": "Aluku dialect", "ao1990": "Portuguese Language Orthographic Agreement of 1990",
    "baku1926": "Baku", "balanka": "Balanka dialect of Anii",
    "barla": "Barlavento dialect group of Kabuverdianu", "bohoric": "Bohori\u010d alphabet",
    "boont": "Boontling", "colb1945": "Colb",
    "emodeng": "Early Modern English", "fonipa": "IPA Phonetics",
    "fonupa": "UPA Phonetics", "heploc": "ALA-LC Romanization, 1997 edition",
    "kkcor": "Common Orthography", "kscor": "Standard Orthography",
    "lipaw": "The Lipovaz dialect of Resian", "luna1918": "Luna",
    "monoton": "Monotonic", "ndyuka": "Ndyuka dialect",
    "nedis": "Natisone dialect", "njiva": "Gniva/Njiva dialect",
    "oxendict": "Oxford English Dictionary spelling", "osojs": "Oseacco/Osojane dialect",
    "pamaka": "Pamaka dialect", "petr1708": "Petr",
    "pinyin": "Pinyin romanization", "polyton": "Polytonic",
    "rozaj": "Resian", "scotland": "Scottish Standard English",
    "scouse": "Scouse", "solba": "Stolvizza/Solbica dialect",
    "sotav": "Sotavento dialect group of Kabuverdianu", "tarask": "Taraskievica orthography",
    "valencia": "Valencian", "wadegile": "Wade-Giles romanization",
    "hepburn": "Hepburn romanization", "dajnko": "Dajnko alphabet",
    "unifon": "Unifon phonetic alphabet", "ijekavsk": "Serbian with Ijekavian pronunciation",
    "ekavsk": "Serbian with Ekavian pronunciation", "biske": "San Giorgio/Bila dialect",
    "metelko": "Metelko alphabet",
  };

  // The tag without its last subtag, and the name of that subtag, when the last subtag is a known variant.
  function variantSplit(tag) {
    const parts = builtins.split(tag, "-");
    if (parts.length < 2) return undefined;
    const last = parts[parts.length - 1];
    const variant = VARIANT_NAMES[builtins.toLowerCase(last)];
    if (variant === undefined) return undefined;
    return { base: builtins.slice(tag, 0, tag.length - last.length - 1), variant };
  }

  // The language name with the variant in brackets, or inside the last brackets when the name has them.
  function variantLanguageName(tag, standard, echo) {
    const split = variantSplit(tag);
    if (split === undefined) return undefined;
    const lower = builtins.toLowerCase(split.base);
    let base;
    if (builtins.indexOf(split.base, "-") === -1) base = LANGUAGE_NAMES[lower];
    else if (COMPOUND_LANGUAGE_NAMES[lower] !== undefined) base = COMPOUND_LANGUAGE_NAMES[lower][standard ? 1 : 0];
    else base = compoundLanguageName(split.base, echo);
    if (base === undefined) return undefined;
    if (builtins.test(/\)$/, base)) return builtins.slice(base, 0, base.length - 1) + ", " + split.variant + ")";
    return base + " (" + split.variant + ")";
  }

  function compoundLanguageName(tag, echo) {
    const parts = builtins.split(tag, "-");
    if (parts.length < 2 || parts.length > 3) return undefined;
    const deprecated = builtins.toLowerCase(parts[0]) === "sh";
    const language = deprecated ? "sr" : builtins.toLowerCase(parts[0]);
    const names = [];
    let at = 1;
    if (builtins.test(/^[a-z]{4}$/i, parts[at])) {
      const script = builtins.toUpperCase(builtins.slice(parts[at], 0, 1)) + builtins.toLowerCase(builtins.slice(parts[at], 1));
      if (SCRIPT_NAMES[script] === undefined && !echo) return undefined;
      builtins.push(names, SCRIPT_NAMES[script] !== undefined ? SCRIPT_NAMES[script] : script);
      at++;
    } else if (deprecated) {
      builtins.push(names, SCRIPT_NAMES.Latn);
    }
    if (at < parts.length) {
      if (at !== parts.length - 1 || !builtins.test(/^(?:[a-z]{2}|\d{3})$/i, parts[at])) return undefined;
      const region = builtins.toUpperCase(parts[at]);
      if (REGION_NAMES[region] === undefined && !echo) return undefined;
      builtins.push(names, REGION_NAMES[region] !== undefined ? REGION_NAMES[region] : region);
    }
    if (names.length === 0) return undefined;
    if (language !== "und" && LANGUAGE_NAMES[language] === undefined && !echo) return undefined;
    const base = language === "und" ? "root" : LANGUAGE_NAMES[language] !== undefined ? LANGUAGE_NAMES[language] : language;
    return base + " (" + builtins.join(names, ", ") + ")";
  }

  // The names of the fields of a date, by style, in the order of FIELD_KEYS. The regions listed write them as
  // en-US does or as en-GB does; the other regions are refused.
  const FIELD_KEYS = ["era", "year", "quarter", "month", "weekOfYear", "weekday", "day", "dayPeriod", "hour", "minute", "second", "timeZoneName"];
  const FIELD_REGIONS_US = ["", "US", "JP", "PH", "MX", "419", "XX", "ZZ"];
  const FIELD_REGIONS_GB = ["GB", "AU", "IN", "IE", "NZ", "ZA", "DE"];
  const FIELD_NAMES = {
    __proto__: null,
    us: {
      long: ["era", "year", "quarter", "month", "week", "day of the week", "day", "AM/PM", "hour", "minute", "second", "time zone"],
      short: ["era", "yr.", "qtr.", "mo.", "wk.", "day of wk.", "day", "AM/PM", "hr.", "min.", "sec.", "zone"],
      narrow: ["era", "yr", "qtr", "mo", "wk", "day of wk.", "day", "AM/PM", "hr", "min", "sec", "zone"],
    },
    gb: {
      long: ["era", "year", "quarter", "month", "week", "day of the week", "day", "am/pm", "hour", "minute", "second", "time zone"],
      short: ["era", "yr", "qtr", "mo", "wk", "day of wk", "day", "am/pm", "hr", "min", "sec", "zone"],
      narrow: ["era", "yr", "qtr", "mo", "wk", "day of wk", "day", "am/pm", "hr", "min", "sec", "zone"],
    },
  };
  const CALENDAR_NAMES = {
    __proto__: null,
    gregory: "Gregorian Calendar",
    buddhist: "Buddhist Calendar",
    chinese: "Chinese Calendar",
    coptic: "Coptic Calendar",
    dangi: "Dangi Calendar",
    ethioaa: "Ethiopic Amete Alem Calendar",
    "ethiopic-amete-alem": "Ethiopic Amete Alem Calendar",
    ethiopic: "Ethiopic Calendar",
    hebrew: "Hebrew Calendar",
    indian: "Indian National Calendar",
    islamic: "Hijri Calendar",
    "islamic-civil": "Hijri Calendar (tabular, civil epoch)",
    "islamic-rgsa": "Hijri Calendar (Saudi Arabia, sighting)",
    "islamic-tbla": "Hijri Calendar (tabular, astronomical epoch)",
    "islamic-umalqura": "Hijri Calendar (Umm al-Qura)",
    iso8601: "Gregorian Calendar (ISO 8601 Weeks)",
    japanese: "Japanese Calendar",
    persian: "Persian Calendar",
    roc: "Minguo Calendar",
  };

  class DisplayNames {
    #type;
    #style;
    #fallback;
    #languageDisplay;
    #locale;
    #fields;

    constructor(locales, options) {
      locales = checkLocales(locales);
      if (options === null) throw new builtins.TypeError("invalid_argument");
      const given = options === undefined ? { __proto__: null } : Object(options);
      choose(given, "localeMatcher", ["lookup", "best fit"], undefined, "DisplayNames");
      this.#style = choose(given, "style", ["long", "short", "narrow"], "long", "DisplayNames");
      this.#type = choose(given, "type", ["language", "region", "currency", "script", "calendar", "dateTimeField"], undefined, "DisplayNames");
      if (this.#type === undefined) throw new builtins.TypeError("invalid_argument");
      this.#fallback = choose(given, "fallback", ["code", "none"], "code", "DisplayNames");
      this.#languageDisplay = choose(given, "languageDisplay", ["dialect", "standard"], "dialect", "DisplayNames");
      // the names are English, so another language is refused once the options are known to be right
      checkLocale(locales, /^en(-[A-Za-z0-9]+)*$/i);
      this.#locale = reportedLocale(locales, false);
      if (this.#type === "dateTimeField") {
        const region = askedRegion(locales);
        if (builtins.indexOfIn(FIELD_REGIONS_US, region) !== -1) this.#fields = FIELD_NAMES.us;
        else if (builtins.indexOfIn(FIELD_REGIONS_GB, region) !== -1) this.#fields = FIELD_NAMES.gb;
        else throw new builtins.RangeError("Incorrect locale information provided");
      }
    }

    of(code) {
      let text = builtins.string(code);
      let name;
      if (this.#type === "dateTimeField") {
        const at = builtins.indexOfIn(FIELD_KEYS, text);
        if (at === -1) throw new builtins.RangeError("invalid_argument");
        return this.#fields[this.#style][at];
      }
      if (this.#type === "calendar") {
        if (!builtins.test(/^[a-z0-9]{3,8}(?:-[a-z0-9]{3,8})*$/i, text)) throw new builtins.RangeError("invalid_argument");
        name = CALENDAR_NAMES[text];
      } else if (this.#type === "region") {
        if (!builtins.test(/^(?:[a-z]{2}|\d{3})$/i, text)) throw new builtins.RangeError("invalid_argument");
        if (this.#style !== "long" && SHORT_REGION_NAMES[text] !== undefined) name = SHORT_REGION_NAMES[text];
        else name = REGION_NAMES[text];
      } else if (this.#type === "currency") {
        if (!builtins.test(/^[a-z]{3}$/i, text)) throw new builtins.RangeError("invalid_argument");
        name = CURRENCY_NAMES[builtins.toUpperCase(text)];
      } else if (this.#type === "script") {
        if (text !== "" && !builtins.test(/^[a-z]{4}$/i, text)) throw new builtins.RangeError("invalid_argument");
        name = SCRIPT_NAMES[text];
      } else {
        if (!builtins.test(LANGUAGE_ID, text)) throw new builtins.RangeError("invalid_argument");
        if (builtins.indexOf(text, "-") === -1 && builtins.toLowerCase(text) === "und") return this.#fallback === "none" ? undefined : "root";
        if (builtins.indexOf(text, "-") === -1) {
          name = LANGUAGE_NAMES[builtins.toLowerCase(text)];
          if (name === undefined) text = builtins.toLowerCase(text);
        } else if (variantSplit(text) !== undefined) name = variantLanguageName(text, this.#languageDisplay === "standard", this.#fallback === "code");
        else if (COMPOUND_LANGUAGE_NAMES[builtins.toLowerCase(text)] !== undefined) name = COMPOUND_LANGUAGE_NAMES[builtins.toLowerCase(text)][this.#languageDisplay === "standard" ? 1 : 0];
        else name = compoundLanguageName(text, this.#fallback === "code");
      }
      // The short and narrow names of languages are the long ones with these words written shorter.
      if (name !== undefined && this.#type === "language" && this.#style !== "long") {
        name = builtins.replace(builtins.replace(builtins.replace(builtins.replace(builtins.replace(name, /^Azerbaijani/, "Azeri"), /^American English/, "US English"), /^British English/, "UK English"), /United States/, "US"), /United Kingdom/, "UK");
      }
      if (name !== undefined) return name;
      return this.#fallback === "none" ? undefined : text;
    }

    resolvedOptions() {
      const out = { locale: this.#locale, style: this.#style, type: this.#type, fallback: this.#fallback };
      if (this.#type === "language") out.languageDisplay = this.#languageDisplay;
      return out;
    }
  }

  builtins.defineProperty(DisplayNames.prototype, builtins.symbolToStringTag, { value: "Intl.DisplayNames", configurable: true });

  // A constructor that Node has refuse a call without new
  function requiresNew(Class, name) {
    const wrapper = function (locales, options) {
      if (new.target === undefined) throw new builtins.TypeError("Constructor Intl." + name + " requires 'new'");
      return new Class(locales, options);
    };
    wrapper.prototype = Class.prototype;
    define(Class.prototype, "constructor", wrapper);
    define(wrapper, "name", name);
    return wrapper;
  }

  function titleCase(text) {
    return builtins.toUpperCase(builtins.charAt(text, 0)) + builtins.slice(text, 1);
  }

  // A Unicode extension keeps its attributes sorted and its keywords sorted by
  // key, and a key given twice keeps the value it had first. The other
  // extensions and the private use part are kept as they were written.
  function canonicalExtensions(parts) {
    const groups = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.length === 1) builtins.push(groups, [part]);
      else builtins.push(groups[groups.length - 1], part);
    }

    let out = [];
    for (let i = 0; i < groups.length; i++) out = builtins.concat(out, groups[i][0] === "u" ? unicodeExtension(groups[i]) : groups[i]);
    return out;
  }

  function flatKeywords(pairs) {
    let out = [];
    for (let i = 0; i < pairs.length; i++) out = builtins.concat(out, pairs[i][0], pairs[i][1]);
    return out;
  }

  function unicodeExtension(group) {
    const attributes = [];
    const keywords = [];
    let at = 1;
    while (at < group.length && group[at].length !== 2) builtins.push(attributes, group[at++]);
    while (at < group.length) {
      const key = group[at++];
      const values = [];
      while (at < group.length && group[at].length !== 2) builtins.push(values, group[at++]);
      builtins.push(keywords, [key, values]);
    }

    // A keyword whose value is "true" is written without the value.
    for (let i = 0; i < keywords.length; i++) {
      const keyword = keywords[i];
      if (keyword[1].length === 1 && keyword[1][0] === "true") keyword[1] = [];
    }
    builtins.sort(keywords, (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const unique = builtins.filter(keywords, (keyword) => builtins.findIndex(keywords, (other) => other[0] === keyword[0]) === builtins.indexOfIn(keywords, keyword));

    const distinct = builtins.filter(attributes, (attribute, i) => builtins.indexOfIn(attributes, attribute) === i);
    return builtins.concat(["u"], builtins.sort(distinct), flatKeywords(unique));
  }

  // The Unicode keyword each option of Intl.Locale sets.
  const LOCALE_KEYWORDS = [
    ["calendar", "ca"], ["collation", "co"], ["hourCycle", "hc"], ["caseFirst", "kf"], ["numeric", "kn"], ["numberingSystem", "nu"],
  ];
  const UNICODE_TYPE = /^[a-z\d]{3,8}(?:-[a-z\d]{3,8})*$/i;

  // The subtags of the keywords the options give, in the order of LOCALE_KEYWORDS. numeric is the
  // keyword alone when it is true and kn-false when it is false.
  function localeKeywords(given) {
    const parts = [];
    for (let i = 0; i < LOCALE_KEYWORDS.length; i++) {
      const option = LOCALE_KEYWORDS[i][0];
      const key = LOCALE_KEYWORDS[i][1];
      if (given[option] === undefined) continue;
      if (option === "numeric") {
        builtins.push(parts, key);
        if (!given.numeric) builtins.push(parts, "false");
        continue;
      }
      const text = builtins.string(given[option]);
      if (option === "hourCycle" && builtins.indexOfIn(["h11", "h12", "h23", "h24"], text) === -1) {
        throw new builtins.RangeError("Value " + text + " out of range for locale options property hourCycle");
      }
      if (option === "caseFirst" && builtins.indexOfIn(["upper", "lower", "false"], text) === -1) {
        throw new builtins.RangeError("Value " + text + " out of range for locale options property caseFirst");
      }
      if (!builtins.test(UNICODE_TYPE, text)) throw new builtins.RangeError("Incorrect locale information provided");
      builtins.push(parts, key);
      const pieces = builtins.split(builtins.toLowerCase(text), "-");
      for (let p = 0; p < pieces.length; p++) builtins.push(parts, pieces[p]);
    }
    return parts;
  }

  // The extension parts of a tag with the keywords of the options put before its own keywords, so
  // the options win: unicodeExtension keeps the first of two keywords with the same key.
  function withLocaleKeywords(rest, keywords) {
    if (keywords.length === 0) return rest;
    const u = builtins.indexOfIn(rest, "u");
    if (u !== -1) {
      let at = u + 1;
      while (at < rest.length && rest[at].length > 2) at++;
      return builtins.concat(builtins.sliceOf(rest, 0, at), keywords, builtins.sliceOf(rest, at));
    }
    let at = 0;
    while (at < rest.length && !(rest[at].length === 1 && rest[at] > "u")) at++;
    return builtins.concat(builtins.sliceOf(rest, 0, at), "u", keywords, builtins.sliceOf(rest, at));
  }

  // The languages whose likely subtags, calendars and text direction are written: the seven and English,
  // with the script and region Node adds to each when the tag has none.
  const LIKELY_LANGUAGES = [
    ["en", "Latn", "US", ["gregory"]],
    ["ru", "Cyrl", "RU", ["gregory"]],
    ["uk", "Cyrl", "UA", ["gregory"]],
    ["az", "Latn", "AZ", ["gregory", "islamic-civil", "islamic-tbla"]],
    ["tr", "Latn", "TR", ["gregory", "islamic-civil", "islamic-tbla"]],
    ["de", "Latn", "DE", ["gregory"]],
    ["fr", "Latn", "FR", ["gregory"]],
    ["es", "Latn", "ES", ["gregory"]],
  ];
  // The regions whose week starts on Sunday, and the time zones of the regions with a short list.
  const SUNDAY_REGIONS = ["US", "CA", "MX", "JP", "IN", "BR", "IL", "SA"];
  const REGION_ZONES = [
    ["GB", ["Europe/London"]],
    ["DE", ["Europe/Berlin", "Europe/Busingen"]],
    ["FR", ["Europe/Paris"]],
    ["TR", ["Europe/Istanbul"]],
    ["AZ", ["Asia/Baku"]],
    ["CH", ["Europe/Zurich"]],
    ["UA", ["Europe/Kiev", "Europe/Simferopol"]],
    ["ES", ["Africa/Ceuta", "Atlantic/Canary", "Europe/Madrid"]],
  ];

  function likelyRow(language) {
    for (let i = 0; i < LIKELY_LANGUAGES.length; i++) {
      if (LIKELY_LANGUAGES[i][0] === language) return LIKELY_LANGUAGES[i];
    }
    throw new builtins.RangeError("Intl.Locale is not written for this language");
  }

  class Locale {
    #language;
    #script;
    #region;
    #variants;
    #rest;

    constructor(tag, options) {
      if (tag === undefined || builtins.string(tag) === "") {
        throw tag === undefined
          ? new builtins.TypeError("First argument to Intl.Locale constructor can't be empty or missing")
          : new builtins.RangeError("First argument to Intl.Locale constructor can't be empty or missing");
      }
      const text = builtins.string(tag);
      const singletons = builtins.filter(builtins.split(builtins.split(builtins.toLowerCase(text), "-x-")[0], "-"), (subtag) => subtag.length === 1);
      if (!builtins.test(LANGUAGE_TAG, text) || builtins.some(singletons, (subtag, at) => builtins.indexOfIn(singletons, subtag) !== at)) {
        throw new builtins.RangeError("Incorrect locale information provided");
      }
      if (options === null) throw new builtins.TypeError("Intl.Locale called on null or undefined");
      const given = options === undefined ? { __proto__: null } : Object(options);

      const parts = builtins.split(builtins.toLowerCase(text), "-");
      let at = 1;
      let script;
      let region;
      if (at < parts.length && builtins.test(/^[a-z]{4}$/, parts[at])) script = titleCase(parts[at++]);
      if (at < parts.length && builtins.test(/^(?:[a-z]{2}|\d{3})$/, parts[at])) region = builtins.toUpperCase(parts[at++]);
      const variants = [];
      while (at < parts.length && parts[at].length !== 1) builtins.push(variants, parts[at++]);
      const rest = builtins.sliceOf(parts, at);

      this.#language = parts[0];
      this.#script = script;
      this.#region = region;
      this.#variants = builtins.sort(variants);
      this.#rest = canonicalExtensions(withLocaleKeywords(rest, localeKeywords(given)));
      if (given.language !== undefined) {
        const language = builtins.toLowerCase(builtins.string(given.language));
        if (!builtins.test(/^(?:[a-z]{2,3}|[a-z]{5,8})$/, language)) throw new builtins.RangeError("Incorrect locale information provided");
        this.#language = language;
      }
      if (given.script !== undefined) {
        if (!builtins.test(/^[a-z]{4}$/i, builtins.string(given.script))) throw new builtins.RangeError("Incorrect locale information provided");
        this.#script = titleCase(builtins.toLowerCase(builtins.string(given.script)));
      }
      if (given.region !== undefined) {
        if (!builtins.test(/^(?:[a-z]{2}|\d{3})$/i, builtins.string(given.region))) throw new builtins.RangeError("Incorrect locale information provided");
        this.#region = builtins.toUpperCase(builtins.string(given.region));
      }
    }

    get language() {
      return this.#language;
    }

    get script() {
      return this.#script;
    }

    get region() {
      return this.#region;
    }

    get calendar() {
      return this.#keyword("ca");
    }

    get collation() {
      return this.#keyword("co");
    }

    get hourCycle() {
      return this.#keyword("hc");
    }

    get caseFirst() {
      return this.#keyword("kf");
    }

    get numberingSystem() {
      return this.#keyword("nu");
    }

    get numeric() {
      const value = this.#keyword("kn");
      return value !== undefined && value !== "false";
    }

    // The subtags of a keyword of the Unicode extension, joined, or undefined when the tag has no such keyword.
    #keyword(key) {
      const parts = this.#rest;
      const u = builtins.indexOfIn(parts, "u");
      if (u === -1) return undefined;
      let at = u + 1;
      while (at < parts.length && parts[at].length > 2) at++;
      for (; at < parts.length && parts[at].length !== 1; at++) {
        if (parts[at] !== key) continue;
        const values = [];
        for (let next = at + 1; next < parts.length && parts[next].length > 2; next++) builtins.push(values, parts[next]);
        return builtins.join(values, "-");
      }
      return undefined;
    }

    get baseName() {
      return builtins.join(this.#baseParts(), "-");
    }

    maximize() {
      const row = likelyRow(this.#language);
      return this.#withSubtags(this.#script !== undefined ? this.#script : row[1], this.#region !== undefined ? this.#region : row[2]);
    }

    minimize() {
      const row = likelyRow(this.#language);
      return this.#withSubtags(this.#script === row[1] ? undefined : this.#script, this.#region === row[2] ? undefined : this.#region);
    }

    getWeekInfo() {
      const row = likelyRow(this.#language);
      const region = this.#region !== undefined ? this.#region : row[2];
      return { firstDay: builtins.indexOfIn(SUNDAY_REGIONS, region) === -1 ? 1 : 7, weekend: [6, 7] };
    }

    get weekInfo() {
      return this.getWeekInfo();
    }

    getTextInfo() {
      likelyRow(this.#language);
      return { direction: "ltr" };
    }

    get textInfo() {
      return this.getTextInfo();
    }

    getCalendars() {
      return builtins.sliceOf(likelyRow(this.#language)[3], 0);
    }

    getTimeZones() {
      if (this.#region === undefined) return undefined;
      for (let i = 0; i < REGION_ZONES.length; i++) {
        if (REGION_ZONES[i][0] === this.#region) return builtins.sliceOf(REGION_ZONES[i][1], 0);
      }
      throw new builtins.RangeError("Intl.Locale.prototype.getTimeZones is not written for this region");
    }

    toString() {
      return builtins.join(builtins.concat(this.#baseParts(), this.#rest), "-");
    }

    #withSubtags(script, region) {
      const parts = [this.#language];
      if (script !== undefined) builtins.push(parts, script);
      if (region !== undefined) builtins.push(parts, region);
      return new Locale(builtins.join(builtins.concat(parts, this.#variants, this.#rest), "-"));
    }

    #baseParts() {

      const parts = [this.#language];
      if (this.#script !== undefined) builtins.push(parts, this.#script);
      if (this.#region !== undefined) builtins.push(parts, this.#region);
      return builtins.concat(parts, this.#variants);
    }
  }

  builtins.defineProperty(Locale.prototype, builtins.symbolToStringTag, { value: "Intl.Locale", configurable: true });

  // What Intl.supportedValuesOf lists, as Node 26.13 lists it
  const SUPPORTED_VALUES = {
    calendar: [
        "buddhist", "chinese", "coptic", "dangi", "ethioaa", "ethiopic", "gregory", "hebrew", "indian",
        "islamic", "islamic-civil", "islamic-rgsa", "islamic-tbla", "islamic-umalqura", "iso8601",
        "japanese", "persian", "roc",
    ],
    collation: [
        "compat", "dict", "emoji", "eor", "phonebk", "phonetic", "pinyin", "searchjl", "stroke", "trad",
        "unihan", "zhuyin",
    ],
    currency: [
        "AED", "AFN", "ALL", "AMD", "ANG", "AOA", "ARS", "AUD", "AWG", "AZN", "BAM", "BBD", "BDT", "BGN",
        "BHD", "BIF", "BMD", "BND", "BOB", "BRL", "BSD", "BTN", "BWP", "BYN", "BZD", "CAD", "CDF", "CHF",
        "CLP", "CNY", "COP", "CRC", "CUC", "CUP", "CVE", "CZK", "DJF", "DKK", "DOP", "DZD", "EGP", "ERN",
        "ETB", "EUR", "FJD", "FKP", "GBP", "GEL", "GHS", "GIP", "GMD", "GNF", "GTQ", "GYD", "HKD", "HNL",
        "HRK", "HTG", "HUF", "IDR", "ILS", "INR", "IQD", "IRR", "ISK", "JMD", "JOD", "JPY", "KES", "KGS",
        "KHR", "KMF", "KPW", "KRW", "KWD", "KYD", "KZT", "LAK", "LBP", "LKR", "LRD", "LSL", "LYD", "MAD",
        "MDL", "MGA", "MKD", "MMK", "MNT", "MOP", "MRU", "MUR", "MVR", "MWK", "MXN", "MYR", "MZN", "NAD",
        "NGN", "NIO", "NOK", "NPR", "NZD", "OMR", "PAB", "PEN", "PGK", "PHP", "PKR", "PLN", "PYG", "QAR",
        "RON", "RSD", "RUB", "RWF", "SAR", "SBD", "SCR", "SDG", "SEK", "SGD", "SHP", "SLE", "SLL", "SOS",
        "SRD", "SSP", "STN", "SVC", "SYP", "SZL", "THB", "TJS", "TMT", "TND", "TOP", "TRY", "TTD", "TWD",
        "TZS", "UAH", "UGX", "USD", "UYU", "UZS", "VES", "VND", "VUV", "WST", "XAF", "XCD", "XCG", "XDR",
        "XOF", "XPF", "XSU", "YER", "ZAR", "ZMW", "ZWG", "ZWL",
    ],
    numberingSystem: [
        "adlm", "ahom", "arab", "arabext", "bali", "beng", "bhks", "brah", "cakm", "cham", "deva", "diak",
        "fullwide", "gara", "gong", "gonm", "gujr", "gukh", "guru", "hanidec", "hmng", "hmnp", "java",
        "kali", "kawi", "khmr", "knda", "krai", "lana", "lanatham", "laoo", "latn", "lepc", "limb",
        "mathbold", "mathdbl", "mathmono", "mathsanb", "mathsans", "mlym", "modi", "mong", "mroo", "mtei",
        "mymr", "mymrepka", "mymrpao", "mymrshan", "mymrtlng", "nagm", "newa", "nkoo", "olck", "onao",
        "orya", "osma", "outlined", "rohg", "saur", "segment", "shrd", "sind", "sinh", "sora", "sund",
        "sunu", "takr", "talu", "tamldec", "telu", "thai", "tibt", "tirh", "tnsa", "tols", "vaii", "wara",
        "wcho",
    ],
    timeZone: [
        "Africa/Abidjan", "Africa/Accra", "Africa/Addis_Ababa", "Africa/Algiers", "Africa/Asmera",
        "Africa/Bamako", "Africa/Bangui", "Africa/Banjul", "Africa/Bissau", "Africa/Blantyre",
        "Africa/Brazzaville", "Africa/Bujumbura", "Africa/Cairo", "Africa/Casablanca", "Africa/Ceuta",
        "Africa/Conakry", "Africa/Dakar", "Africa/Dar_es_Salaam", "Africa/Djibouti", "Africa/Douala",
        "Africa/El_Aaiun", "Africa/Freetown", "Africa/Gaborone", "Africa/Harare", "Africa/Johannesburg",
        "Africa/Juba", "Africa/Kampala", "Africa/Khartoum", "Africa/Kigali", "Africa/Kinshasa",
        "Africa/Lagos", "Africa/Libreville", "Africa/Lome", "Africa/Luanda", "Africa/Lubumbashi",
        "Africa/Lusaka", "Africa/Malabo", "Africa/Maputo", "Africa/Maseru", "Africa/Mbabane",
        "Africa/Mogadishu", "Africa/Monrovia", "Africa/Nairobi", "Africa/Ndjamena", "Africa/Niamey",
        "Africa/Nouakchott", "Africa/Ouagadougou", "Africa/Porto-Novo", "Africa/Sao_Tome", "Africa/Tripoli",
        "Africa/Tunis", "Africa/Windhoek", "America/Adak", "America/Anchorage", "America/Anguilla",
        "America/Antigua", "America/Araguaina", "America/Argentina/La_Rioja",
        "America/Argentina/Rio_Gallegos", "America/Argentina/Salta", "America/Argentina/San_Juan",
        "America/Argentina/San_Luis", "America/Argentina/Tucuman", "America/Argentina/Ushuaia",
        "America/Aruba", "America/Asuncion", "America/Bahia", "America/Bahia_Banderas", "America/Barbados",
        "America/Belem", "America/Belize", "America/Blanc-Sablon", "America/Boa_Vista", "America/Bogota",
        "America/Boise", "America/Buenos_Aires", "America/Cambridge_Bay", "America/Campo_Grande",
        "America/Cancun", "America/Caracas", "America/Catamarca", "America/Cayenne", "America/Cayman",
        "America/Chicago", "America/Chihuahua", "America/Ciudad_Juarez", "America/Coral_Harbour",
        "America/Cordoba", "America/Costa_Rica", "America/Coyhaique", "America/Creston", "America/Cuiaba",
        "America/Curacao", "America/Danmarkshavn", "America/Dawson", "America/Dawson_Creek",
        "America/Denver", "America/Detroit", "America/Dominica", "America/Edmonton", "America/Eirunepe",
        "America/El_Salvador", "America/Fort_Nelson", "America/Fortaleza", "America/Glace_Bay",
        "America/Godthab", "America/Goose_Bay", "America/Grand_Turk", "America/Grenada",
        "America/Guadeloupe", "America/Guatemala", "America/Guayaquil", "America/Guyana", "America/Halifax",
        "America/Havana", "America/Hermosillo", "America/Indiana/Knox", "America/Indiana/Marengo",
        "America/Indiana/Petersburg", "America/Indiana/Tell_City", "America/Indiana/Vevay",
        "America/Indiana/Vincennes", "America/Indiana/Winamac", "America/Indianapolis", "America/Inuvik",
        "America/Iqaluit", "America/Jamaica", "America/Jujuy", "America/Juneau",
        "America/Kentucky/Monticello", "America/Kralendijk", "America/La_Paz", "America/Lima",
        "America/Los_Angeles", "America/Louisville", "America/Lower_Princes", "America/Maceio",
        "America/Managua", "America/Manaus", "America/Marigot", "America/Martinique", "America/Matamoros",
        "America/Mazatlan", "America/Mendoza", "America/Menominee", "America/Merida", "America/Metlakatla",
        "America/Mexico_City", "America/Miquelon", "America/Moncton", "America/Monterrey",
        "America/Montevideo", "America/Montserrat", "America/Nassau", "America/New_York", "America/Nome",
        "America/Noronha", "America/North_Dakota/Beulah", "America/North_Dakota/Center",
        "America/North_Dakota/New_Salem", "America/Ojinaga", "America/Panama", "America/Paramaribo",
        "America/Phoenix", "America/Port-au-Prince", "America/Port_of_Spain", "America/Porto_Velho",
        "America/Puerto_Rico", "America/Punta_Arenas", "America/Rankin_Inlet", "America/Recife",
        "America/Regina", "America/Resolute", "America/Rio_Branco", "America/Santarem", "America/Santiago",
        "America/Santo_Domingo", "America/Sao_Paulo", "America/Scoresbysund", "America/Sitka",
        "America/St_Barthelemy", "America/St_Johns", "America/St_Kitts", "America/St_Lucia",
        "America/St_Thomas", "America/St_Vincent", "America/Swift_Current", "America/Tegucigalpa",
        "America/Thule", "America/Tijuana", "America/Toronto", "America/Tortola", "America/Vancouver",
        "America/Whitehorse", "America/Winnipeg", "America/Yakutat", "Antarctica/Casey", "Antarctica/Davis",
        "Antarctica/DumontDUrville", "Antarctica/Macquarie", "Antarctica/Mawson", "Antarctica/McMurdo",
        "Antarctica/Palmer", "Antarctica/Rothera", "Antarctica/Syowa", "Antarctica/Troll",
        "Antarctica/Vostok", "Arctic/Longyearbyen", "Asia/Aden", "Asia/Almaty", "Asia/Amman", "Asia/Anadyr",
        "Asia/Aqtau", "Asia/Aqtobe", "Asia/Ashgabat", "Asia/Atyrau", "Asia/Baghdad", "Asia/Bahrain",
        "Asia/Baku", "Asia/Bangkok", "Asia/Barnaul", "Asia/Beirut", "Asia/Bishkek", "Asia/Brunei",
        "Asia/Calcutta", "Asia/Chita", "Asia/Colombo", "Asia/Damascus", "Asia/Dhaka", "Asia/Dili",
        "Asia/Dubai", "Asia/Dushanbe", "Asia/Famagusta", "Asia/Gaza", "Asia/Hebron", "Asia/Hong_Kong",
        "Asia/Hovd", "Asia/Irkutsk", "Asia/Jakarta", "Asia/Jayapura", "Asia/Jerusalem", "Asia/Kabul",
        "Asia/Kamchatka", "Asia/Karachi", "Asia/Katmandu", "Asia/Khandyga", "Asia/Krasnoyarsk",
        "Asia/Kuala_Lumpur", "Asia/Kuching", "Asia/Kuwait", "Asia/Macau", "Asia/Magadan", "Asia/Makassar",
        "Asia/Manila", "Asia/Muscat", "Asia/Nicosia", "Asia/Novokuznetsk", "Asia/Novosibirsk", "Asia/Omsk",
        "Asia/Oral", "Asia/Phnom_Penh", "Asia/Pontianak", "Asia/Pyongyang", "Asia/Qatar", "Asia/Qostanay",
        "Asia/Qyzylorda", "Asia/Rangoon", "Asia/Riyadh", "Asia/Saigon", "Asia/Sakhalin", "Asia/Samarkand",
        "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore", "Asia/Srednekolymsk", "Asia/Taipei",
        "Asia/Tashkent", "Asia/Tbilisi", "Asia/Tehran", "Asia/Thimphu", "Asia/Tokyo", "Asia/Tomsk",
        "Asia/Ulaanbaatar", "Asia/Urumqi", "Asia/Ust-Nera", "Asia/Vientiane", "Asia/Vladivostok",
        "Asia/Yakutsk", "Asia/Yekaterinburg", "Asia/Yerevan", "Atlantic/Azores", "Atlantic/Bermuda",
        "Atlantic/Canary", "Atlantic/Cape_Verde", "Atlantic/Faeroe", "Atlantic/Madeira",
        "Atlantic/Reykjavik", "Atlantic/South_Georgia", "Atlantic/St_Helena", "Atlantic/Stanley",
        "Australia/Adelaide", "Australia/Brisbane", "Australia/Broken_Hill", "Australia/Darwin",
        "Australia/Eucla", "Australia/Hobart", "Australia/Lindeman", "Australia/Lord_Howe",
        "Australia/Melbourne", "Australia/Perth", "Australia/Sydney", "Europe/Amsterdam", "Europe/Andorra",
        "Europe/Astrakhan", "Europe/Athens", "Europe/Belgrade", "Europe/Berlin", "Europe/Bratislava",
        "Europe/Brussels", "Europe/Bucharest", "Europe/Budapest", "Europe/Busingen", "Europe/Chisinau",
        "Europe/Copenhagen", "Europe/Dublin", "Europe/Gibraltar", "Europe/Guernsey", "Europe/Helsinki",
        "Europe/Isle_of_Man", "Europe/Istanbul", "Europe/Jersey", "Europe/Kaliningrad", "Europe/Kiev",
        "Europe/Kirov", "Europe/Lisbon", "Europe/Ljubljana", "Europe/London", "Europe/Luxembourg",
        "Europe/Madrid", "Europe/Malta", "Europe/Mariehamn", "Europe/Minsk", "Europe/Monaco",
        "Europe/Moscow", "Europe/Oslo", "Europe/Paris", "Europe/Podgorica", "Europe/Prague", "Europe/Riga",
        "Europe/Rome", "Europe/Samara", "Europe/San_Marino", "Europe/Sarajevo", "Europe/Saratov",
        "Europe/Simferopol", "Europe/Skopje", "Europe/Sofia", "Europe/Stockholm", "Europe/Tallinn",
        "Europe/Tirane", "Europe/Ulyanovsk", "Europe/Vaduz", "Europe/Vatican", "Europe/Vienna",
        "Europe/Vilnius", "Europe/Volgograd", "Europe/Warsaw", "Europe/Zagreb", "Europe/Zurich",
        "Indian/Antananarivo", "Indian/Chagos", "Indian/Christmas", "Indian/Cocos", "Indian/Comoro",
        "Indian/Kerguelen", "Indian/Mahe", "Indian/Maldives", "Indian/Mauritius", "Indian/Mayotte",
        "Indian/Reunion", "Pacific/Apia", "Pacific/Auckland", "Pacific/Bougainville", "Pacific/Chatham",
        "Pacific/Easter", "Pacific/Efate", "Pacific/Enderbury", "Pacific/Fakaofo", "Pacific/Fiji",
        "Pacific/Funafuti", "Pacific/Galapagos", "Pacific/Gambier", "Pacific/Guadalcanal", "Pacific/Guam",
        "Pacific/Honolulu", "Pacific/Kiritimati", "Pacific/Kosrae", "Pacific/Kwajalein", "Pacific/Majuro",
        "Pacific/Marquesas", "Pacific/Midway", "Pacific/Nauru", "Pacific/Niue", "Pacific/Norfolk",
        "Pacific/Noumea", "Pacific/Pago_Pago", "Pacific/Palau", "Pacific/Pitcairn", "Pacific/Ponape",
        "Pacific/Port_Moresby", "Pacific/Rarotonga", "Pacific/Saipan", "Pacific/Tahiti", "Pacific/Tarawa",
        "Pacific/Tongatapu", "Pacific/Truk", "Pacific/Wake", "Pacific/Wallis",
    ],
    unit: [
        "acre", "bit", "byte", "celsius", "centimeter", "day", "degree", "fahrenheit", "fluid-ounce", "foot",
        "gallon", "gigabit", "gigabyte", "gram", "hectare", "hour", "inch", "kilobit", "kilobyte",
        "kilogram", "kilometer", "liter", "megabit", "megabyte", "meter", "microsecond", "mile",
        "mile-scandinavian", "milliliter", "millimeter", "millisecond", "minute", "month", "nanosecond",
        "ounce", "percent", "petabyte", "pound", "second", "stone", "terabit", "terabyte", "week", "yard",
        "year",
    ],
  };

  function supportedValuesOf(key) {
    const name = builtins.string(key);
    if (!builtins.hasOwn(SUPPORTED_VALUES, name)) throw new builtins.RangeError("Invalid key : " + name);
    return builtins.sliceOf(SUPPORTED_VALUES[name]);
  }

  function canonicalTag(text) {
    const singletons = builtins.filter(builtins.split(builtins.split(builtins.toLowerCase(text), "-x-")[0], "-"), (subtag) => subtag.length === 1);
    if (!builtins.test(LANGUAGE_TAG, text) || builtins.some(singletons, (subtag, at) => builtins.indexOfIn(singletons, subtag) !== at)) {
      throw new builtins.RangeError("Invalid language tag: " + text);
    }
    return new Locale(text).toString();
  }

  // Each tag of the list in the form Intl.Locale writes it, and a tag given twice once.
  function getCanonicalLocales(locales) {
    if (locales === null) throw new builtins.TypeError("Cannot convert undefined or null to object");
    if (locales === undefined) return [];
    const list = typeof locales === "string" || locales instanceof Locale ? [locales] : Object(locales);

    const found = new builtins.SafeSet();
    const size = +list.length;
    const length = size > 0 ? size - (size % 1 || 0) : 0;
    for (let i = 0; i < length; i++) {
      if (!(i in list)) continue;
      const item = list[i];
      if (item === null || (typeof item !== "string" && typeof item !== "object" && typeof item !== "function")) {
        throw new builtins.TypeError("Language ID should be string or object.");
      }
      builtins.setAdd(found, canonicalTag(builtins.string(item)));
    }

    const tags = [];
    builtins.setForEach(found, (tag) => builtins.push(tags, tag));
    return tags;
  }

  // Only English is built in, so the tags of the list that are English are what is supported.
  // The tags of a service that it answers in its own language or in English, and that it accepts, as
  // Node lists the tags it has data for. Any other language is left out.
  function supportedLocalesFor(owner, Service) {
    const probe = owner === "DisplayNames" ? { type: "language" } : undefined;
    const supportedLocalesOf = {
      supportedLocalesOf(locales, options) {
        const tags = getCanonicalLocales(locales);
        if (options === null) throw new builtins.TypeError("Intl." + owner + ".supportedLocalesOf called on null or undefined");
        checkMatcher(options, owner + ".supportedLocalesOf");
        return builtins.filter(tags, (tag) => {
          const locale = new Locale(tag);
          const language = locale.language;
          if (language !== "en" && builtins.indexOfIn(LOCAL_LANGUAGES, language) === -1) return false;
          try {
            // The extensions are not part of what a service has data for, so they are left off to ask.
            new Service(locale.baseName, probe);
            return true;
          } catch (error) {
            return false;
          }
        });
      },
    }.supportedLocalesOf;
    builtins.defineProperty(supportedLocalesOf, "length", { value: 1, writable: false, configurable: true, enumerable: false });
    return supportedLocalesOf;
  }

  const Intl = {};
  define(Intl, "NumberFormat", callable(NumberFormat));
  define(Intl, "Collator", callable(Collator));
  define(Intl, "DateTimeFormat", callable(DateTimeFormat));
  define(Intl, "PluralRules", PluralRules);
  define(Intl, "ListFormat", ListFormat);
  define(Intl, "RelativeTimeFormat", RelativeTimeFormat);
  define(Intl, "Segmenter", Segmenter);
  define(Intl, "DurationFormat", requiresNew(DurationFormat, "DurationFormat"));
  define(Intl, "DisplayNames", requiresNew(DisplayNames, "DisplayNames"));
  define(Intl, "Locale", requiresNew(Locale, "Locale"));
  // An index loop, as a program can replace the iterator of an array before this module loads.
  const localized = ["NumberFormat", "Collator", "DateTimeFormat", "PluralRules", "ListFormat", "RelativeTimeFormat", "Segmenter", "DisplayNames", "DurationFormat"];
  for (let i = 0; i < localized.length; i++) define(Intl[localized[i]], "supportedLocalesOf", supportedLocalesFor(localized[i], Intl[localized[i]]));
  // Node counts only the arguments that must be given: none, but one for Locale.
  const lengthNames = ["NumberFormat", "Collator", "DateTimeFormat", "PluralRules", "ListFormat", "RelativeTimeFormat", "Segmenter", "DurationFormat", "Locale"];
  for (let i = 0; i < lengthNames.length; i++) {
    builtins.defineProperty(Intl[lengthNames[i]], "length", { value: lengthNames[i] === "Locale" ? 1 : 0, writable: false, configurable: true, enumerable: false });
  }
  define(Intl, "supportedValuesOf", supportedValuesOf);
  define(Intl, "getCanonicalLocales", getCanonicalLocales);
  builtins.defineProperty(Intl, builtins.symbolToStringTag, { value: "Intl", configurable: true });

  return { Intl };
})
