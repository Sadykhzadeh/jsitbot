// Date.prototype.toLocaleString, toLocaleDateString and toLocaleTimeString, for
// the guest. The engine answered all three with a zero-padded numeric form
// ("01/05/2024, 04:07:09 AM") and ignored every option and every locale.
// Evaluated the first time one of them is called; see lazyMethod in guest.js.
//
// Writes dates and times the way English (United States) does, for the options
// weekday, year, month, day, hour, minute, second, fractionalSecondDigits,
// hour12, hourCycle, dateStyle, timeStyle and timeZoneName, in the local time
// zone, in UTC or in any zone by name. The engine only has the first two, so a
// named zone is looked up with `zoneInfo`, which the host answers from its own
// time zone data: how far the zone is from UTC at a moment, and what it is
// called then. Anything else, another language, an era, a day period, a
// calendar or a numbering system is left to the
// engine's own method, which is the `original` it is given.
(function (engine, zoneInfo, builtins) {
  "use strict";

  const ENGLISH = /^en(-US)?$/i;

  // Month and weekday names as Node 26 writes them, in each language: the standalone
  // names (a month alone) and the format names (a month with a day, which are the
  // genitive ones in Russian and Ukrainian), and the weekday names.
  const LOCAL_NAMES = {
    ru: {
      standalone: { long: ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"], short: ["янв.", "февр.", "март", "апр.", "май", "июнь", "июль", "авг.", "сент.", "окт.", "нояб.", "дек."], narrow: ["Я", "Ф", "М", "А", "М", "И", "И", "А", "С", "О", "Н", "Д"] },
      format: { long: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"], short: ["янв.", "февр.", "мар.", "апр.", "мая", "июн.", "июл.", "авг.", "сент.", "окт.", "нояб.", "дек."], narrow: ["Я", "Ф", "М", "А", "М", "И", "И", "А", "С", "О", "Н", "Д"] },
      weekday: { long: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"], short: ["вс", "пн", "вт", "ср", "чт", "пт", "сб"], narrow: ["В", "П", "В", "С", "Ч", "П", "С"] },
      weekdayFormat: { long: ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"], short: ["вс","пн","вт","ср","чт","пт","сб"], narrow: ["В","П","В","С","Ч","П","С"] },
    },
    uk: {
      standalone: { long: ["січень", "лютий", "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень", "листопад", "грудень"], short: ["січ.", "лют.", "бер.", "квіт.", "трав.", "черв.", "лип.", "серп.", "вер.", "жовт.", "лист.", "груд."], narrow: ["С", "Л", "Б", "К", "Т", "Ч", "Л", "С", "В", "Ж", "Л", "Г"] },
      format: { long: ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"], short: ["січ.", "лют.", "бер.", "квіт.", "трав.", "черв.", "лип.", "серп.", "вер.", "жовт.", "лист.", "груд."], narrow: ["с", "л", "б", "к", "т", "ч", "л", "с", "в", "ж", "л", "г"] },
      weekday: { long: ["неділя", "понеділок", "вівторок", "середа", "четвер", "пʼятниця", "субота"], short: ["нд", "пн", "вт", "ср", "чт", "пт", "сб"], narrow: ["Н", "П", "В", "С", "Ч", "П", "С"] },
      weekdayFormat: { long: ["неділя","понеділок","вівторок","середа","четвер","пʼятниця","субота"], short: ["нд","пн","вт","ср","чт","пт","сб"], narrow: ["Н","П","В","С","Ч","П","С"] },
    },
    az: {
      standalone: { long: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"], short: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"], narrow: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] },
      format: { long: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"], short: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"], narrow: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] },
      weekday: { long: ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"], short: ["B.", "B.E.", "Ç.A.", "Ç.", "C.A.", "C.", "Ş."], narrow: ["7", "1", "2", "3", "4", "5", "6"] },
      weekdayFormat: { long: ["bazar","bazar ertəsi","çərşənbə axşamı","çərşənbə","cümə axşamı","cümə","şənbə"], short: ["B.","B.e.","Ç.a.","Ç.","C.a.","C.","Ş."], narrow: ["7","1","2","3","4","5","6"] },
    },
    tr: {
      standalone: { long: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], short: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"], narrow: ["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"] },
      format: { long: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], short: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"], narrow: ["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"] },
      weekday: { long: ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"], short: ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"], narrow: ["P", "P", "S", "Ç", "P", "C", "C"] },
      weekdayFormat: { long: ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"], short: ["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"], narrow: ["P","P","S","Ç","P","C","C"] },
    },
    de: {
      standalone: { long: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], short: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"], narrow: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] },
      format: { long: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], short: ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."], narrow: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] },
      weekday: { long: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"], short: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], narrow: ["S", "M", "D", "M", "D", "F", "S"] },
      weekdayFormat: { long: ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"], short: ["So.","Mo.","Di.","Mi.","Do.","Fr.","Sa."], narrow: ["S","M","D","M","D","F","S"] },
    },
    fr: {
      standalone: { long: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], short: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."], narrow: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] },
      format: { long: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], short: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."], narrow: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] },
      weekday: { long: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], short: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."], narrow: ["D", "L", "M", "M", "J", "V", "S"] },
      weekdayFormat: { long: ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"], short: ["dim.","lun.","mar.","mer.","jeu.","ven.","sam."], narrow: ["D","L","M","M","J","V","S"] },
    },
    es: {
      standalone: { long: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], short: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"], narrow: ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] },
      format: { long: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], short: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"], narrow: ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"] },
      weekday: { long: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], short: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"], narrow: ["D", "L", "M", "X", "J", "V", "S"] },
      weekdayFormat: { long: ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"], short: ["dom","lun","mar","mié","jue","vie","sáb"], narrow: ["D","L","M","X","J","V","S"] },
    },
  };

  // The languages whose dates are written with their own order, separators and
  // padding, for the language alone or its home region. Numeric dates pad as
  // alwaysPad says (a day and month of one digit get a zero in front when neither
  // is "2-digit"), padAll always pads both, and otherwise the option decides.
  // defaultHourPad is the zero of the hour when no hour option is given. A date
  // with a month name has the day, the name and the year in that order, joined by
  // ofLong (Spanish, for long names) and followed by yearSuffix when there is one.
  // A weekday goes first or last, joined by weekdayGlue. A time after a month
  // name is joined by timeLong for a long month (timeLongWeekday when a weekday
  // is there too), by timeNarrow for a narrow month if the language has one, and
  // by timeShort otherwise.
  const LOCAL_DATES = {
    ru: { name: "ru", separator: ".", alwaysPad: true, defaultHourPad: true, glue: ", ", weekdayAt: "prefix", weekdayGlue: ", ", yearSuffix: " г.", timeLong: " в ", timeShort: ", " },
    uk: { name: "uk", separator: ".", alwaysPad: true, padAll: true, defaultHourPad: true, glue: ", ", weekdayAt: "prefix", weekdayGlue: ", ", yearSuffix: " р.", timeLong: " о ", timeShort: ", " },
    az: { name: "az", separator: ".", alwaysPad: true, padAll: true, defaultHourPad: true, glue: ", ", weekdayAt: "suffix", weekdayGlue: ", ", timeLong: "/", timeShort: ", " },
    tr: { name: "tr", separator: ".", alwaysPad: true, defaultHourPad: true, glue: " ", weekdayAt: "suffix", weekdayGlue: " ", timeLong: " ", timeShort: " " },
    de: { name: "de", separator: ".", alwaysPad: false, defaultHourPad: true, glue: ", ", dayDot: ".", weekdayAt: "prefix", weekdayGlue: ", ", yearFormat: true, timeLong: " um ", timeShort: ", " },
    fr: { name: "fr", separator: "/", alwaysPad: true, defaultHourPad: true, glue: " ", weekdayAt: "prefix", weekdayGlue: " ", timeLong: " à ", timeShort: ", ", timeNarrow: " " },
    es: { name: "es", separator: "/", alwaysPad: false, defaultHourPad: false, glue: ", ", weekdayAt: "prefix", weekdayGlue: ", ", ofLong: true, timeLong: " a las ", timeShort: ", ", timeLongWeekday: ", " },
  };
  const LOCAL_TAG = /^(?:ru(?:-RU)?|uk(?:-UA)?|az(?:-AZ)?|tr(?:-TR)?|de(?:-DE)?|fr(?:-FR)?|es(?:-ES)?)$/i;

  // The form of a language in LOCAL_DATES, undefined for any other. A tag of one
  // of these languages in another region is refused.
  function localForm(tag) {
    const text = builtins.string(tag);
    const language = builtins.toLowerCase(builtins.split(text, "-")[0]);
    if (!builtins.hasOwn(LOCAL_DATES, language)) return undefined;
    if (!builtins.test(LOCAL_TAG, text)) throw new builtins.RangeError("Unsupported locale: " + text);
    return LOCAL_DATES[language];
  }

  // The options these languages are written without: the zone name, the styles,
  // the twelve-hour clock, eras, day periods and the fraction of a second. Node
  // writes those in the language's own words or with its own clock. A weekday
  // with a month name is written only with a day, or as a long weekday with the
  // month alone.
  function localSupported(options) {
    if (options === undefined || options === null) return true;
    const refused = ["timeZoneName", "dateStyle", "timeStyle", "era", "dayPeriod", "fractionalSecondDigits", "hourCycle", "calendar", "numberingSystem"];
    for (let i = 0; i < refused.length; i++) if (options[refused[i]] !== undefined) return false;
    if (options.hour12 !== undefined && options.hour12 !== false) return false;
    const numeric = (name) => options[name] === undefined || options[name] === "numeric" || options[name] === "2-digit";
    const textual = (name) => options[name] === "long" || options[name] === "short" || options[name] === "narrow";
    const named = textual("month");
    if (!named && !numeric("month")) return false;
    if (!numeric("day") || !numeric("hour") || !numeric("minute") || !numeric("second")) return false;
    if (options.year !== undefined && options.year !== "numeric") return false;
    if (options.weekday !== undefined && !textual("weekday") && options.weekday !== "long") return false;
    const dateGiven = builtins.filter([options.year, options.month, options.day], (value) => value !== undefined).length;
    const timeGiven = options.hour !== undefined || options.minute !== undefined || options.second !== undefined;
    if (!named && dateGiven !== 0 && dateGiven !== 3) return false;
    if (options.weekday !== undefined && (named ? options.day === undefined && (options.year !== undefined || options.weekday !== "long") : dateGiven !== 0 && dateGiven !== 3)) return false;
    if (options.weekday !== undefined && !named && timeGiven) return false;
    if (named && options.month === "narrow" && options.weekday !== undefined) return false;
    if ((options.hour === undefined) !== (options.minute === undefined)) return false;
    return options.second === undefined || options.hour !== undefined;
  }

  function textualStyle(name) {
    return name === "long" || name === "short" || name === "narrow" ? name : undefined;
  }

  // A date with a month name: the day, the month and the year, or the parts of
  // that the fields ask for, in the language's own order and joins.
  function namedDate(form, names, style, f, c, asked) {
    const parts = [];
    const add = (type, value) => {
      parts[parts.length] = { type, value };
    };
    // Spanish joins with "de" when the month is long, or the weekday is, as Node writes it.
    const join = form.ofLong && (style === "long" || (f.weekday === "long" && f.year !== undefined)) ? " de " : " ";
    if (f.day !== undefined) {
      add("day", asked.day === "2-digit" ? pad(c.day) : builtins.string(c.day));
      add("literal", (form.dayDot === undefined ? "" : form.dayDot) + join);
    }
    const alone = f.day === undefined && !(form.yearFormat && f.year !== undefined);
    add("month", alone ? names.standalone[style][c.month] : names.format[style][c.month]);
    if (f.year !== undefined) {
      add("literal", join);
      add("year", builtins.string(c.year));
      if (form.yearSuffix !== undefined) add("literal", form.yearSuffix);
    }
    return parts;
  }

  // A date in numbers, padded and ordered as the language writes it.
  function numericDate(form, f, c, asked, withWeekday) {
    const parts = [];
    const add = (type, value) => {
      parts[parts.length] = { type, value };
    };
    // With both day and month numeric, the languages that always pad write both with a zero;
    // with either asked for as "2-digit", each is padded as its own option says.
    // A weekday in the pattern changes it: Turkish then pads neither, and the others
    // that always pad write both.
    const twoDigit = asked.day === "2-digit" || asked.month === "2-digit";
    let dayPad = asked.day === "2-digit" || form.padAll === true || (form.alwaysPad && !twoDigit);
    let monthPad = asked.month === "2-digit" || form.padAll === true || (form.alwaysPad && !twoDigit);
    // Turkish pads the month also when only the day was asked for with two digits.
    if (form.name === "tr" && !withWeekday && asked.day === "2-digit") monthPad = true;
    if (withWeekday && form.name === "tr") {
      dayPad = asked.day === "2-digit";
      monthPad = asked.month === "2-digit";
    } else if (withWeekday && form.alwaysPad) {
      dayPad = true;
      monthPad = true;
    }
    add("day", dayPad ? pad(c.day) : builtins.string(c.day));
    add("literal", form.separator);
    add("month", monthPad ? pad(c.month + 1) : builtins.string(c.month + 1));
    add("literal", form.separator);
    add("year", builtins.string(c.year));
    return parts;
  }

  // The word or mark between a date and its time, as Node writes it for the month style.
  function timeGlue(form, style, withWeekday) {
    if (style === "long") return withWeekday && form.timeLongWeekday !== undefined ? form.timeLongWeekday : form.timeLong;
    if (style === "narrow" && form.timeNarrow !== undefined) return form.timeNarrow;
    return form.timeShort;
  }

  // The parts of a date in one of those languages, from the clock c of the time
  // zone asked for and the fields f that are shown.
  function localParts(form, f, c, options) {
    const asked = options !== undefined && options !== null ? options : {};
    const names = LOCAL_NAMES[form.name];
    const style = textualStyle(f.month);
    let parts = [];
    if (style !== undefined) {
      if (f.day !== undefined || f.year !== undefined) parts = namedDate(form, names, style, f, c, asked);
      else parts = [{ type: "month", value: names.standalone[style][c.month] }];
    } else if (f.year !== undefined) {
      parts = numericDate(form, f, c, asked, f.weekday !== undefined);
    }
    if (f.weekday !== undefined) {
      const weekday = { type: "weekday", value: (parts.length === 0 ? names.weekday : names.weekdayFormat)[f.weekday][c.weekday] };
      if (parts.length === 0) return [weekday];
      if (style !== undefined && f.day === undefined && f.year === undefined) {
        parts = joined(parts, { type: "literal", value: " " }, { type: "weekday", value: names.weekday[f.weekday][c.weekday] });
      } else {
        const glue = { type: "literal", value: form.weekdayGlue };
        parts = form.weekdayAt === "prefix" ? joined([weekday, glue], parts) : joined(parts, glue, weekday);
      }
    }
    if (f.hour !== undefined) {
      if (parts.length > 0) parts[parts.length] = { type: "literal", value: style !== undefined ? timeGlue(form, style, f.weekday !== undefined) : form.glue };
      // Where the language pads the hour, a numeric minute or second makes Node write two digits whatever width the hour asked for.
      const hourPad = options !== undefined && options !== null && options.hour !== undefined
        ? options.hour === "2-digit" || (form.defaultHourPad && (options.minute === "numeric" || options.second === "numeric"))
        : form.defaultHourPad;
      parts[parts.length] = { type: "hour", value: hourPad ? pad(c.hours) : builtins.string(c.hours) };
      parts[parts.length] = { type: "literal", value: ":" };
      parts[parts.length] = { type: "minute", value: pad(c.minutes) };
      if (f.second !== undefined) {
        parts[parts.length] = { type: "literal", value: ":" };
        parts[parts.length] = { type: "second", value: pad(c.seconds) };
      }
    }
    return parts;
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
    if (typeof locales === "string") rememberTag(checkedTags, locales, true);
    return single ? locales : tags;
  }

  function rememberTag(table, tag, value) {
    if (checkedCount < 400) {
      table[tag] = value;
      checkedCount++;
    }
    return value;
  }

  // Whether a tag matches the pattern; the answer for a tag given as a string is kept.
  const englishTags = { __proto__: null };
  const dayFirstTags = { __proto__: null };
  function tagIs(pattern, tag) {
    if (typeof tag !== "string") return builtins.test(pattern, builtins.string(tag));
    const table = pattern === ENGLISH ? englishTags : dayFirstTags;
    const known = table[tag];
    return known !== undefined ? known : rememberTag(table, tag, builtins.test(pattern, tag));
  }
  const UTC_ZONES = ["utc", "gmt", "etc/utc", "etc/gmt"];
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const DATE_FIELDS = ["weekday", "year", "month", "day"];
  const TIME_FIELDS = ["hour", "minute", "second", "fractionalSecondDigits"];
  const STYLES = ["full", "long", "medium", "short"];

  const DATE_STYLES = {
    full: { weekday: "long", month: "long", day: "numeric", year: "numeric" },
    long: { month: "long", day: "numeric", year: "numeric" },
    medium: { month: "short", day: "numeric", year: "numeric" },
    short: { month: "numeric", day: "numeric", year: "2-digit" },
  };

  function choice(options, name, allowed, owner) {
    const given = options[name];
    if (given === undefined) return undefined;
    const text = builtins.string(given);
    if (builtins.indexOfIn(allowed, text) === -1) {
      throw new builtins.RangeError("Value " + text + " out of range for " + owner + " options property " + name);
    }
    return text;
  }

  // The calendars Node writes dates in besides the Gregorian one, with their aliases. A calendar it does not
  // know is left out of the locale and the Gregorian one written, as Node writes it.
  const OTHER_CALENDARS = [
    "buddhist", "chinese", "coptic", "dangi", "ethioaa", "ethiopic-amete-alem", "ethiopic", "hebrew", "indian", "islamic",
    "islamic-civil", "islamicc", "islamic-rgsa", "islamic-tbla", "islamic-umalqura", "iso8601", "japanese", "persian", "roc",
  ];

  function refuseCalendar(calendar) {
    const text = builtins.toLowerCase(builtins.string(calendar));
    if (!builtins.test(/^[a-z\d]{3,8}(?:-[a-z\d]{3,8})*$/, text)) throw new builtins.RangeError("Invalid calendar : " + builtins.string(calendar));
    if (builtins.indexOfIn(OTHER_CALENDARS, text) !== -1) throw new builtins.RangeError("Unsupported calendar: " + text);
  }

  // The same for the -u-ca- keyword of the first tag.
  const calendarPassed = { __proto__: null };
  function refuseCalendarKeyword(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return;
    if (typeof tag === "string" && calendarPassed[tag] === true) return;
    const parts = builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
    const at = builtins.indexOfIn(parts, "ca");
    if (at !== -1 && at > 0 && builtins.indexOfIn(parts, "u") !== -1 && builtins.indexOfIn(parts, "u") < at && builtins.indexOfIn(OTHER_CALENDARS, parts[at + 1]) !== -1) {
      throw new builtins.RangeError("Unsupported calendar: " + parts[at + 1]);
    }
    if (typeof tag === "string") rememberTag(calendarPassed, tag, true);
  }

  function pad(number) {
    return number < 10 ? "0" + number : builtins.string(number);
  }

  function has(fields, names) {
    for (let i = 0; i < names.length; i++) {
      if (fields[names[i]] !== undefined) return true;
    }
    return false;
  }

  // What to write, from the options and the method that was called: the fields
  // with their widths, and how the time is counted. Null for what is left to the
  // engine.
  function resolve(options, required, defaults, owner) {
    if (options === null) throw new builtins.TypeError("Cannot convert undefined or null to object");
    options = options === undefined ? { __proto__: null } : builtins.object(options);

    const f = {
      weekday: choice(options, "weekday", ["narrow", "short", "long"], owner),
      year: choice(options, "year", ["2-digit", "numeric"], owner),
      month: choice(options, "month", ["2-digit", "numeric", "narrow", "short", "long"], owner),
      day: choice(options, "day", ["2-digit", "numeric"], owner),
      hour: choice(options, "hour", ["2-digit", "numeric"], owner),
      minute: choice(options, "minute", ["2-digit", "numeric"], owner),
      second: choice(options, "second", ["2-digit", "numeric"], owner),
      fractionalSecondDigits: undefined,
      timeZoneName: choice(options, "timeZoneName", ["short", "long", "shortOffset", "longOffset", "shortGeneric", "longGeneric"], owner),
    };
    if (options.fractionalSecondDigits !== undefined) {
      const digits = builtins.number(options.fractionalSecondDigits);
      if (!(digits >= 1 && digits <= 3)) throw new builtins.RangeError("fractionalSecondDigits value is out of range.");
      f.fractionalSecondDigits = builtins.floor(digits);
    }
    const hourCycle = choice(options, "hourCycle", ["h11", "h12", "h23", "h24"], owner);
    const dateStyle = choice(options, "dateStyle", STYLES, owner);
    const timeStyle = choice(options, "timeStyle", STYLES, owner);
    choice(options, "era", ["narrow", "short", "long"], owner);
    choice(options, "dayPeriod", ["narrow", "short", "long"], owner);
    choice(options, "formatMatcher", ["basic", "best fit"], owner);
    choice(options, "localeMatcher", ["lookup", "best fit"], owner);

    let utc = false;
    let zone;
    if (options.timeZone !== undefined) {
      const given = builtins.string(options.timeZone);
      if (builtins.indexOfIn(UTC_ZONES, builtins.toLowerCase(given)) !== -1) {
        utc = true;
      } else {
        if (given === "" || zoneInfo(given, 0, "") === "") throw new builtins.RangeError("Invalid time zone specified: " + given);
        zone = given;
      }
    }
    if ((dateStyle !== undefined || timeStyle !== undefined) && (options.era !== undefined || options.dayPeriod !== undefined)) {
      throw new builtins.TypeError("Invalid option : option");
    }
    // The engine writes these, as it has always written them; the Gregorian calendar and Latin digits are what is written anyway.
    const engineOnly = options.era !== undefined || options.dayPeriod !== undefined;
    if (options.calendar !== undefined) refuseCalendar(options.calendar);
    // The names that are not "UTC" or its long form are the host's to give, even for UTC.
    if (utc && f.timeZoneName !== undefined && f.timeZoneName !== "short" && f.timeZoneName !== "long") {
      utc = false;
      zone = "UTC";
    }

    let cycle = hourCycle === undefined ? "h12" : hourCycle;
    if (options.hour12 !== undefined) cycle = options.hour12 ? "h12" : "h23";

    let glue;
    if (dateStyle !== undefined || timeStyle !== undefined) {
      const clash = joined(DATE_FIELDS, TIME_FIELDS, ["timeZoneName"]);
      for (let i = 0; i < clash.length; i++) {
        if (f[clash[i]] !== undefined) {
          throw new builtins.TypeError("Invalid option : option");
        }
      }
      if (dateStyle !== undefined && required === "time") throw new builtins.TypeError("Invalid option : dateStyle");
      if (timeStyle !== undefined && required === "date") throw new builtins.TypeError("Invalid option : timeStyle");

      if (dateStyle !== undefined) builtins.assign(f, DATE_STYLES[dateStyle]);
      if (timeStyle !== undefined) {
        f.hour = "numeric";
        f.minute = "2-digit";
        if (timeStyle !== "short") f.second = "2-digit";
        if (timeStyle === "full" || timeStyle === "long") {
          f.timeZoneName = timeStyle === "full" ? "long" : "short";
        }
      }
      glue = dateStyle === "full" || dateStyle === "long" ? " at " : ", ";
    } else {
      let needDefaults = true;
      if (required !== "time" && has(f, DATE_FIELDS)) needDefaults = false;
      if (required !== "date" && has(f, TIME_FIELDS)) needDefaults = false;
      if (needDefaults && defaults !== "time") {
        f.year = f.month = f.day = "numeric";
      }
      if (needDefaults && defaults !== "date") {
        f.hour = f.minute = f.second = "numeric";
      }
      // With the defaults, Node writes the hour of h11 as h12 does and the hour
      // of h24 as h23, and a time that names its hour counts it from 0 to 11 or
      // from 1 to 24.
      if (needDefaults && defaults !== "date" && cycle === "h11") cycle = "h12";
      if (needDefaults && defaults !== "date" && cycle === "h24") cycle = "h23";
    }

    if (engineOnly) return null;
    // The fraction is written in the place of the seconds, and it comes with them
    // when there is a minute. With an hour and no minute, or with a generic zone name, there is no
    // pattern for it and Node writes it after the rest in marks of its own.
    let tail = false;
    if (f.fractionalSecondDigits !== undefined && f.second === undefined) {
      if (f.minute !== undefined) f.second = "numeric";
      else if (f.hour !== undefined || (f.timeZoneName === "shortGeneric" ? f.fractionalSecondDigits > 1 : f.timeZoneName === "longGeneric" && f.fractionalSecondDigits === 3)) tail = true;
    }
    // What the engine's formats have no sensible form for
    if (f.second !== undefined && f.hour !== undefined && f.minute === undefined) return null;
    if (f.day !== undefined && f.month === undefined && f.year !== undefined && f.weekday === undefined) return null;
    if (f.month === "narrow" && f.weekday !== undefined) return null;

    return { f, utc, zone, cycle, glue, tail };
  }

  function name(full, width) {
    return width === "long" ? full : builtins.slice(full, 0, width === "short" ? 3 : 1);
  }

  // A date is written as parts: the date, then the time, then the zone name. A part
  // is its type and the text it was written with, so the parts joined are the text.
  function datePart(f, c) {
    const parts = [];
    const add = (type, value) => {
      parts[parts.length] = { type, value };
    };

    let month;
    if (f.month !== undefined) {
      if (f.month === "numeric") month = builtins.string(c.month + 1);
      else if (f.month === "2-digit") month = pad(c.month + 1);
      else month = name(MONTHS[c.month], f.month);
    }
    const day = f.day === undefined ? undefined : f.day === "2-digit" ? pad(c.day) : builtins.string(c.day);
    const year = f.year === undefined ? undefined : f.year === "2-digit" ? pad(c.year % 100) : builtins.string(c.year);

    if (f.month === "long" || f.month === "short" || f.month === "narrow") {
      add("month", month);
      if (day !== undefined) {
        add("literal", " ");
        add("day", day);
      }
      if (year !== undefined) {
        add("literal", day === undefined ? " " : ", ");
        add("year", year);
      }
    } else {
      const fields = [];
      if (month !== undefined) fields[fields.length] = ["month", month];
      if (day !== undefined) fields[fields.length] = ["day", day];
      if (year !== undefined) fields[fields.length] = ["year", year];
      builtins.forEach(fields, (field, i) => {
        if (i > 0) add("literal", "/");
        add(field[0], field[1]);
      });
    }

    if (f.weekday !== undefined) {
      const weekday = name(WEEKDAYS[c.weekday], f.weekday);
      if (parts.length === 0) add("weekday", weekday);
      else if (f.day !== undefined && f.month !== undefined) {
        builtins.unshift(parts, { type: "weekday", value: weekday }, { type: "literal", value: ", " });
      } else if (f.year === "2-digit" && f.weekday === "short" && f.day === undefined && f.month === undefined) {
        // a short weekday comes before a two-digit year, which is the only year it does not follow
        builtins.unshift(parts, { type: "weekday", value: weekday }, { type: "literal", value: " " });
      } else {
        add("literal", " ");
        add("weekday", weekday);
      }
    }
    return parts;
  }

  function timePart(f, c, cycle, zoneText) {
    const parts = [];
    const add = (type, value) => {
      parts[parts.length] = { type, value };
    };

    const fields = [];
    const twelve = cycle === "h12" || cycle === "h11";
    if (f.hour !== undefined) {
      let hour = c.hours;
      if (cycle === "h12") hour = hour % 12 || 12;
      else if (cycle === "h11") hour = hour % 12;
      else if (cycle === "h24") hour = hour || 24;
      fields[fields.length] = ["hour", !twelve || f.hour === "2-digit" ? pad(hour) : builtins.string(hour)];
    }
    if (f.minute !== undefined) {
      fields[fields.length] = ["minute", f.hour !== undefined || f.second !== undefined ? pad(c.minutes) : builtins.string(c.minutes)];
    }
    if (f.second !== undefined) {
      fields[fields.length] = ["second", f.minute !== undefined ? pad(c.seconds) : builtins.string(c.seconds)];
    }
    if (f.fractionalSecondDigits === 1 && f.second === "2-digit" && fields.length === 1 && f.timeZoneName === undefined) {
      // a fraction of one digit with two-digit seconds stands in for them, which follow in a parenthetical
      add("fractionalSecond", builtins.slice(builtins.string(c.milliseconds + 1000), 1, 2));
      add("literal", " (second: ");
      add("second", fields[0][1]);
      add("literal", ")");
      return parts;
    }
    builtins.forEach(fields, (field, i) => {
      if (i > 0) add("literal", ":");
      add(field[0], field[1]);
    });

    if (f.fractionalSecondDigits !== undefined && (f.second !== undefined || fields.length === 0)) {
      if (fields.length > 0) add("literal", ".");
      add("fractionalSecond", builtins.slice(builtins.string(c.milliseconds + 1000), 1, 1 + f.fractionalSecondDigits));
    }
    if (twelve && f.hour !== undefined) {
      add("literal", " ");
      add("dayPeriod", c.hours < 12 ? "AM" : "PM");
    }
    if (f.timeZoneName !== undefined) {
      add("literal", " ");
      add("timeZoneName", zoneText);
    }
    return parts;
  }

  // The English dates written day first, for en-GB and en-DE, which write the same patterns in the
  // option sets checked against Node: numbers padded as Node pads them, the day before the month,
  // and the time on a 24-hour clock. Any other option set is refused rather than written as en-US.
  const DAY_FIRST_TAG = /^en-(?:GB|DE)$/i;

  function yearText(width, c) {
    return width === "2-digit" ? pad(c.year % 100) : builtins.string(c.year);
  }

  // The date of a day-first English date: a month name with a day and a year, or numbers.
  function dayFirstDate(f, c) {
    const parts = [];
    const add = (type, value) => {
      parts[parts.length] = { type, value };
    };
    if (f.month === "long" || f.month === "short") {
      if (f.day !== undefined) {
        add("day", f.day === "2-digit" ? pad(c.day) : builtins.string(c.day));
        add("literal", " ");
      }
      // the short September of the day-first English locales has a t
      add("month", f.month === "short" && c.month === 8 ? "Sept" : name(MONTHS[c.month], f.month));
      if (f.year !== undefined) {
        add("literal", " ");
        add("year", yearText(f.year, c));
      }
      return parts;
    }
    if (f.year !== undefined && f.day !== undefined && f.month === undefined) return undefined;
    // Node pads the day when the month is numeric too, and the month when the day is numeric,
    // or when there is a year and no day.
    const weekdayPadded = f.weekday !== undefined && f.day !== undefined && f.month !== undefined;
    const dayPadded = f.day === "2-digit" || weekdayPadded || (f.day === "numeric" && f.month === "numeric");
    const monthPadded = f.month === "2-digit" || weekdayPadded || (f.month === "numeric" && (f.day === "numeric" || (f.day === undefined && f.year !== undefined)));
    const fields = [];
    if (f.day !== undefined) fields[fields.length] = ["day", dayPadded ? pad(c.day) : builtins.string(c.day)];
    if (f.month !== undefined) fields[fields.length] = ["month", monthPadded ? pad(c.month + 1) : builtins.string(c.month + 1)];
    if (f.year !== undefined) fields[fields.length] = ["year", yearText(f.year, c)];
    builtins.forEach(fields, (field, i) => {
      if (i > 0) add("literal", "/");
      add(field[0], field[1]);
    });
    return parts;
  }

  // The time of a day-first English date. Node writes an hour numeric with a two-digit minute and
  // no seconds, or with two-digit seconds, without a zero in front of it.
  function dayFirstTime(f, c) {
    const parts = [];
    const add = (type, value) => {
      parts[parts.length] = { type, value };
    };
    // A weekday with no date pads the hour whatever the minute is.
    const weekdayOnly = f.weekday !== undefined && f.year === undefined && f.month === undefined && f.day === undefined;
    const hourPadded = !(f.hour === "numeric" && c.hour24 === true && f.minute !== undefined && !(weekdayOnly && f.minute === "numeric" && f.second === undefined) && (f.minute === "2-digit" || f.second === "2-digit" || f.second === undefined)) && ((weekdayOnly && !(f.fractionalSecondDigits !== undefined && f.second === "2-digit" && f.minute === "2-digit")) || !(f.hour === "numeric" && f.minute === "2-digit" && (f.second === undefined || f.second === "2-digit")));
    const fields = [];
    if (f.hour !== undefined) fields[fields.length] = ["hour", f.hour === "2-digit" || hourPadded ? pad(c.hours) : builtins.string(c.hours)];
    if (f.minute !== undefined) fields[fields.length] = ["minute", f.hour !== undefined || f.second !== undefined ? pad(c.minutes) : builtins.string(c.minutes)];
    if (f.second !== undefined) fields[fields.length] = ["second", f.minute !== undefined ? pad(c.seconds) : builtins.string(c.seconds)];
    builtins.forEach(fields, (field, i) => {
      if (i > 0) add("literal", ":");
      add(field[0], field[1]);
    });
    if (f.fractionalSecondDigits === 1 && f.second === "2-digit" && f.hour === undefined && f.minute === undefined) {
      // a fraction of one digit with two-digit seconds stands in for them, which follow in a parenthetical
      parts.length = 0;
      add("fractionalSecond", builtins.slice(builtins.string(c.milliseconds + 1000), 1, 2));
      add("literal", " (second: ");
      add("second", builtins.string(c.seconds));
      add("literal", ")");
      return parts;
    }
    if (f.fractionalSecondDigits !== undefined) {
      if (fields.length > 0) add("literal", c.german === true ? "," : ".");
      add("fractionalSecond", builtins.slice(builtins.string(c.milliseconds + 1000), 1, 1 + f.fractionalSecondDigits));
    }
    return parts;
  }

  // A clock the day-first check runs on: the option sets are decided by the fields alone.
  const FIXED_CLOCK = { year: 2024, month: 0, day: 5, weekday: 5, hours: 13, minutes: 7, seconds: 9, milliseconds: 0 };

  // The parts of a day-first English date, from the fields f (after the styles) and the clock c.
  function dayFirstParts(f, c, options, wanted, german) {
    // The styles below are written into a copy, since the English fallback reads the fields as they were.
    f = builtins.assign({ __proto__: null }, f);
    if (german) c = builtins.assign({ __proto__: null }, c, { german: true });
    const asked = options === undefined || options === null ? {} : options;
    // a clock that is asked for is not written here, but without an hour there is no clock
    if ((f.hour !== undefined || asked.timeStyle !== undefined) && (asked.hour12 === true || asked.hourCycle === "h11" || asked.hourCycle === "h12")) {
      return undefined;
    }
    // h24 counts midnight as hour 24 when the hour is asked for
    if (asked.hourCycle === "h24" && asked.hour12 === undefined && (asked.hour !== undefined || asked.timeStyle !== undefined)) {
      c = builtins.assign({ __proto__: null }, c, { hours: c.hours === 0 ? 24 : c.hours, hour24: true });
    }
    if (f.timeZoneName !== undefined || f.month === "narrow" || f.weekday === "narrow") {
      return undefined;
    }
    if (asked.dateStyle === "short") f.year = "numeric";
    if (asked.timeStyle !== undefined) f.hour = "2-digit";
    const dated = f.year !== undefined || f.month !== undefined || f.day !== undefined;
    if (f.hour !== undefined && f.minute === undefined && f.second !== undefined) return undefined;
    const named = f.month === "long" || f.month === "short";
    const timed = f.hour !== undefined || f.minute !== undefined || f.second !== undefined || f.fractionalSecondDigits !== undefined;
    // A weekday with a day and a month, numeric, short or long, is written with the time after it; any other
    // weekday with a time is refused.
    const wholeDate = f.day !== undefined && f.month !== undefined;
    // A weekday with a day and a year and no month is written as the weekday, the day and the year, and a
    // weekday with a month and a year and no day is written after the date.
    const weekdayDayYear = f.weekday !== undefined && f.day !== undefined && f.year !== undefined && f.month === undefined;
    // A weekday with a numeric or two-digit month and no year is written after the month too, and so is a
    // short month with the weekday.
    const weekdayMonthYear = f.weekday !== undefined && f.day === undefined && (f.year !== undefined
      ? (f.month === undefined && f.year === "numeric") || f.month === "numeric" || f.month === "2-digit" || f.month === "long" || f.month === "short"
      : f.month === "short" || (f.hour !== undefined && ((f.weekday === "long" && (f.month === "numeric" || f.month === "2-digit")) || (f.weekday === "short" && f.month === "numeric"))));
    // A weekday with a time and no date is written with the time after it: a space before hour and minute,
    // a comma before any other time.
    const weekdayTime = f.weekday !== undefined && !dated && timed;
    if (f.weekday !== undefined && f.day === undefined && !weekdayMonthYear && !weekdayTime) return undefined;
    const weekdayDay = f.weekday !== undefined && f.day !== undefined && f.month === undefined && f.year === undefined;
    if (f.weekday !== undefined && ((named && f.day === undefined && !weekdayMonthYear) || (timed && !wholeDate && !weekdayDayYear && !weekdayMonthYear && !weekdayDay && !weekdayTime))) return undefined;

    let datePart;
    if (weekdayDayYear) {
      datePart = [
        { type: "day", value: f.day === "2-digit" ? pad(c.day) : builtins.string(c.day) },
        { type: "literal", value: " " },
        { type: "year", value: yearText(f.year, c) },
      ];
    } else {
      datePart = dated ? dayFirstDate(f, c) : [];
    }
    if (datePart === undefined) return undefined;
    const timePart = timed ? dayFirstTime(f, c) : [];
    const parts = [];
    if (weekdayMonthYear) {
      for (let i = 0; i < datePart.length; i++) parts[parts.length] = datePart[i];
      parts[parts.length] = { type: "literal", value: " " };
      parts[parts.length] = { type: "weekday", value: name(WEEKDAYS[c.weekday], f.weekday) };
    } else {
      if (f.weekday !== undefined) {
        parts[parts.length] = { type: "weekday", value: name(WEEKDAYS[c.weekday], f.weekday) };
        if (datePart.length > 0) parts[parts.length] = { type: "literal", value: ((german && f.month !== undefined) || f.year !== undefined) && !weekdayDayYear ? ", " : " " };
      }
      for (let i = 0; i < datePart.length; i++) parts[parts.length] = datePart[i];
    }
    if (datePart.length > 0 && timePart.length > 0) {
      let glue = wanted;
      if (glue === undefined) glue = named && f.month === "long" ? " at " : ", ";
      parts[parts.length] = { type: "literal", value: glue };
    } else if (datePart.length === 0 && f.weekday !== undefined && timePart.length > 0) {
      parts[parts.length] = { type: "literal", value: f.hour !== undefined && f.minute !== undefined && f.fractionalSecondDigits === undefined ? " " : ", " };
    }
    for (let i = 0; i < timePart.length; i++) parts[parts.length] = timePart[i];
    return parts;
  }

  // What each method asks for: the fields it writes when none is given, and the
  // error messages name the method as the engine does.
  const METHODS = {
    toLocaleString: { required: "any", defaults: "all", owner: "Date.prototype.toLocaleString" },
    toLocaleDateString: { required: "date", defaults: "date", owner: "Date.prototype.toLocaleDateString" },
    toLocaleTimeString: { required: "time", defaults: "time", owner: "Date.prototype.toLocaleTimeString" },
  };

  // The parts of a date as the method named writes it, or undefined for what the
  // engine has to write.
  // The numbering system is Latin digits only; another one, named by the tag or the option, is refused.
  const numberingOf = { __proto__: null };
  function checkNumbering(locales, options) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    let keyword = typeof tag === "string" ? numberingOf[tag] : undefined;
    if (keyword === undefined) {
      const parts = tag === undefined ? [] : builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
      const at = builtins.indexOfIn(parts, "nu");
      keyword = at === -1 ? null : parts[at + 1];
      if (typeof tag === "string") rememberTag(numberingOf, tag, keyword);
    }
    const named = [keyword === null ? undefined : keyword];
    if (options !== undefined && options !== null && options.numberingSystem !== undefined) {
      named[named.length] = builtins.toLowerCase(builtins.string(options.numberingSystem));
    }
    for (let i = 0; i < named.length; i++) {
      if (named[i] !== undefined && named[i] !== "latn") throw new builtins.RangeError("Unsupported numberingSystem: " + named[i]);
    }
  }

  // An hour with seconds and no minute: the other fields are written as they are, and the seconds
  // follow in a parenthetical, as ICU writes a field its patterns cannot place.
  function secondAfterHour(options) {
    return options !== undefined && options !== null && options.second !== undefined && options.hour !== undefined
      && options.minute === undefined
      && options.dateStyle === undefined && options.timeStyle === undefined;
  }

  function secondAfter(date, method, locales, options) {
    // the fraction is written by the seconds below, not beside the rest
    const rest = builtins.assign({ __proto__: null }, options, { second: undefined, fractionalSecondDigits: undefined });
    const parts = layout(date, method, locales, rest);
    if (parts === undefined || builtins.getTime(date) !== builtins.getTime(date)) return parts;
    const digits = options.fractionalSecondDigits === undefined ? undefined : builtins.floor(builtins.number(options.fractionalSecondDigits));
    const seconds = layout(date, "toLocaleTimeString", locales, { __proto__: null, second: "numeric", fractionalSecondDigits: digits, timeZone: options.timeZone });
    if (seconds === undefined) return undefined;
    // A fraction of one digit with two-digit seconds stands in for the seconds.
    const fractionOnly = digits === 1 && options.second === "2-digit";
    // A weekday joins the time with a comma when the date is only a weekday.
    let head = parts;
    if (parts.length > 1 && parts[0].type === "weekday" && parts[1].type === "literal" && parts[1].value === " "
      && rest.month === undefined && rest.day === undefined && rest.year === undefined) {
      head = joined([parts[0], { type: "literal", value: ", " }], builtins.sliceOf(parts, 2));
    }
    // A two-digit hour on a 24-hour clock comes after the seconds, in a parenthetical, as Node writes it.
    const dayFirstLocale = builtins.test(DAY_FIRST_TAG, builtins.string(builtins.isArray(locales) ? locales[0] : locales));
    const clockIsDefault = options.hour12 === undefined && options.hourCycle === undefined && dayFirstLocale;
    // With h24 the hour comes last whatever its width and the width of the seconds are.
    const clock24 = options.hour12 === undefined && options.hourCycle === "h24" && !(fractionOnly && !dayFirstLocale);
    const hourLast = clock24 || (options.hour === "2-digit" && (options.second === "numeric" || fractionOnly)
      && (options.hour12 === false || options.hourCycle === "h23" || options.hourCycle === "h24" || clockIsDefault));
    if (hourLast && parts[parts.length - 1].type === "hour") {
      const hour = layout(date, "toLocaleTimeString", locales, clock24 ? { __proto__: null, hour: "2-digit", hourCycle: "h24", timeZone: options.timeZone } : { __proto__: null, hour: "2-digit", hour12: false, timeZone: options.timeZone });
      if (hour === undefined) return undefined;
      const before = builtins.sliceOf(head, 0, head.length - hour.length);
      const shown = fractionOnly ? [seconds[seconds.length - 1]] : seconds;
      return joined(before, shown, { type: "literal", value: " (hour: " }, hour, { type: "literal", value: ")" });
    }
    if (fractionOnly) return joined(head, { type: "literal", value: " ├F14: " }, seconds[seconds.length - 1], { type: "literal", value: "┤" });
    return joined(head, { type: "literal", value: " (second: " }, { type: "second", value: seconds[0].value }, { type: "literal", value: ")" });
  }

  // A year with a day or a weekday and no month, which ICU writes without the month: a numeric year
  // with a day gives the year and then the day in a parenthetical, a two-digit year is written with
  // the day and the weekday around it.
  function dayAfterYear(options) {
    return options !== undefined && options !== null && options.month === undefined && options.timeZoneName === undefined
      && options.dateStyle === undefined && options.timeStyle === undefined
      && (options.year === "numeric" ? options.day !== undefined
        : options.year === "2-digit" && (options.day !== undefined || options.weekday !== undefined));
  }

  function dayAfter(date, method, locales, options) {
    const zone = { __proto__: null, timeZone: options.timeZone };
    const year = layout(date, "toLocaleDateString", locales, builtins.assign({ __proto__: null, year: options.year }, zone));
    const day = options.day === undefined ? [] : layout(date, "toLocaleDateString", locales, builtins.assign({ __proto__: null, day: options.day }, zone));
    const weekday = options.weekday === undefined ? [] : layout(date, "toLocaleDateString", locales, builtins.assign({ __proto__: null, weekday: options.weekday }, zone));
    if (year === undefined || day === undefined || weekday === undefined) return undefined;
    const space = { type: "literal", value: " " };
    let head;
    if (options.day === undefined) {
      head = options.weekday === "short" ? joined(weekday, space, year) : joined(year, space, weekday);
    } else if (options.weekday !== undefined) {
      head = joined(day, space, weekday, space, year);
    } else if (options.year === "numeric" || options.day === "2-digit") {
      head = joined(year, { type: "literal", value: " (day: " }, day, { type: "literal", value: ")" });
    } else {
      head = joined(day, space, year);
    }
    return withTime(date, method, locales, options, head, ["year", "day", "weekday"], ", ");
  }

  // A two-digit, narrow or long month with a weekday and no day or year: a short weekday is followed by the
  // month in a parenthetical, a long weekday goes after a long or two-digit month and is followed by a narrow one
  // in a parenthetical, and a narrow weekday goes after the month; the time follows after a comma (or " at ").
  function monthAfterWeekday(options) {
    return options !== undefined && options !== null && options.weekday !== undefined
      && (options.month === "2-digit" || options.month === "narrow" || options.month === "long")
      && options.day === undefined && options.year === undefined && options.timeZoneName === undefined
      && options.dateStyle === undefined && options.timeStyle === undefined;
  }

  function monthAfter(date, method, locales, options) {
    const zone = { __proto__: null, timeZone: options.timeZone };
    const month = layout(date, "toLocaleDateString", locales, builtins.assign({ __proto__: null, month: options.month }, zone));
    const weekday = layout(date, "toLocaleDateString", locales, builtins.assign({ __proto__: null, weekday: options.weekday }, zone));
    if (month === undefined || weekday === undefined) return undefined;
    const parenthesis = options.weekday === "short" || (options.weekday === "long" && options.month === "narrow");
    const head = parenthesis
      ? joined(weekday, { type: "literal", value: " (month: " }, month, { type: "literal", value: ")" })
      : joined(month, { type: "literal", value: " " }, weekday);
    return withTime(date, method, locales, options, head, ["year", "day", "weekday", "month"], options.month === "long" ? " at " : ", ");
  }

  // The time fields of options, written after the glue after the date head.
  function withTime(date, method, locales, options, head, dateFields, glue) {
    if (builtins.getTime(date) !== builtins.getTime(date)) return head;
    const rest = builtins.assign({ __proto__: null }, options);
    for (let i = 0; i < dateFields.length; i++) rest[dateFields[i]] = undefined;
    // A time method writes the time whatever fields were asked for.
    const hasTime = method === "toLocaleTimeString" || rest.hour !== undefined || rest.minute !== undefined || rest.second !== undefined || rest.fractionalSecondDigits !== undefined;
    const time = hasTime ? layout(date, "toLocaleTimeString", locales, rest) : [];
    if (time === undefined) return undefined;
    const tail = hasTime ? joined([{ type: "literal", value: glue }], time) : [];
    return joined(head, tail);
  }

  // Whether a date with these options is written day first: the time part alone decides it when a
  // year and a day are written as a parenthetical, and the seconds after an hour are left out.
  function dayFirstWritesOf(locales, method, options) {
    if (dayAfterYear(options) || monthAfterWeekday(options)) {
      const rest = builtins.assign({ __proto__: null }, options, { year: undefined, day: undefined, weekday: undefined, month: undefined });
      if (rest.hour === undefined && rest.minute === undefined && rest.second === undefined) return method !== "toLocaleTimeString" && dayFirstTag(locales);
      return dayFirstWritesOf(locales, "toLocaleTimeString", rest);
    }
    if (secondAfterHour(options)) options = builtins.assign({ __proto__: null }, options, { second: undefined, fractionalSecondDigits: undefined });
    // A weekday with no day, or with a numeric month, is written as en-US writes it, which is how Node writes it.
    if (method !== "toLocaleTimeString" && options !== undefined && options !== null && (options.weekday === "short" || options.weekday === "long")
      && options.day === undefined && (options.month === undefined || options.month === "numeric")
      && options.hour === undefined && options.fractionalSecondDigits === undefined
      && options.timeZoneName === undefined && options.dateStyle === undefined && options.timeStyle === undefined && dayFirstTag(locales)) return true;
    return dayFirstWhole(locales, method, options);
  }

  function dayFirstTag(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    return tag !== undefined && builtins.test(DAY_FIRST_TAG, builtins.string(tag));
  }

  // Whether day first writes a date with these options whole, at a fixed clock.
  function dayFirstWhole(locales, method, options) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined || !tagIs(DAY_FIRST_TAG, tag)) return false;
    const asked = METHODS[method];
    const resolved = resolve(options, asked.required, asked.defaults, asked.owner);
    if (resolved === null) return false;
    return dayFirstParts(resolved.f, FIXED_CLOCK, options, resolved.glue, builtins.test(/^en-DE$/i, builtins.string(tag))) !== undefined;
  }

  // Adjacent literal parts are written as one, as ICU writes them.
  function mergeLiterals(parts) {
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const last = out[out.length - 1];
      if (last !== undefined && last.type === "literal" && parts[i].type === "literal") {
        out[out.length - 1] = { type: "literal", value: last.value + parts[i].value };
      } else {
        out[out.length] = parts[i];
      }
    }
    return out;
  }

  // The parts of the arrays and the single parts it is given, in order, as a spread of each would write them.
  function joined() {
    const out = [];
    for (let i = 0; i < arguments.length; i++) {
      const item = arguments[i];
      if (builtins.isArray(item)) {
        for (let k = 0; k < item.length; k++) out[out.length] = item[k];
      } else {
        out[out.length] = item;
      }
    }
    return out;
  }

  function layout(date, method, locales, options) {
    const parts = layoutParts(date, method, locales, options);
    return parts === undefined ? undefined : mergeLiterals(parts);
  }

  // With h24, a fraction of one digit for two-digit seconds and an hour and no minute is written as if
  // the hour were not asked for, as Node writes it.
  function h24Fraction(options) {
    if (options === undefined || options === null || options.hourCycle !== "h24" || options.hour12 !== undefined || options.hour === undefined
      || options.minute !== undefined || options.second !== "2-digit" || options.fractionalSecondDigits === undefined
      || builtins.floor(builtins.number(options.fractionalSecondDigits)) !== 1 || options.dateStyle !== undefined || options.timeStyle !== undefined) return options;
    return builtins.assign({ __proto__: null }, options, { hour: undefined });
  }

  // A two-digit hour of a 24-hour clock with a fraction of one digit and no minute has the hour in a parenthetical after the fraction.
  function hourAfterFraction(parts, c, digits) {
    let at = 0;
    while (at < parts.length && parts[at].type !== "hour") at++;
    const out = [];
    for (let i = 0; i < at; i++) out[out.length] = parts[i];
    out[out.length] = { type: "fractionalSecond", value: builtins.slice(builtins.string(c.milliseconds + 1000), 1, 1 + digits) };
    out[out.length] = { type: "literal", value: " (hour: " };
    out[out.length] = parts[at];
    out[out.length] = { type: "literal", value: ")" };
    return out;
  }

  // Swedish, and Canadian English for a date, write the year, month and day as 2024-03-05, which is how
  // programs ask for an ISO date. Only the plain numeric form with a zone is written; any other option
  // set goes on as before.
  const ISO_TAG = /^(?:sv(?:-SE)?|en-CA)$/i;
  const ISO_ALLOWED = ["timeZone", "year", "month", "day"];

  function isoWrites(tag, method, options) {
    if (tag === undefined || !builtins.test(ISO_TAG, builtins.string(tag))) return false;
    if (method !== "toLocaleDateString" && builtins.test(/^en-CA$/i, builtins.string(tag))) return false;
    if (options === undefined || options === null) return true;
    for (let i = 0; i < READ_ORDER.length; i++) {
      const name = READ_ORDER[i];
      if (options[name] !== undefined && builtins.indexOfIn(ISO_ALLOWED, name) === -1) return false;
    }
    const dated = options.year !== undefined || options.month !== undefined || options.day !== undefined;
    if (dated && (method !== "toLocaleDateString" || options.year !== "numeric" || (options.month !== "numeric" && options.month !== "2-digit") || (options.day !== "numeric" && options.day !== "2-digit"))) return false;
    return true;
  }

  function isoParts(method, c) {
    const two = (number) => builtins.slice(builtins.string(100 + number), 1);
    const out = [];
    if (method !== "toLocaleTimeString") {
      out[0] = { type: "year", value: builtins.string(c.year) };
      out[1] = { type: "literal", value: "-" };
      out[2] = { type: "month", value: two(c.month + 1) };
      out[3] = { type: "literal", value: "-" };
      out[4] = { type: "day", value: two(c.day) };
    }
    if (method === "toLocaleString") out[out.length] = { type: "literal", value: " " };
    if (method !== "toLocaleDateString") {
      out[out.length] = { type: "hour", value: two(c.hours) };
      out[out.length] = { type: "literal", value: ":" };
      out[out.length] = { type: "minute", value: two(c.minutes) };
      out[out.length] = { type: "literal", value: ":" };
      out[out.length] = { type: "second", value: two(c.seconds) };
    }
    return out;
  }

  function layoutParts(date, method, locales, options) {
    options = h24Fraction(options);
    locales = checkLocales(locales);
    checkNumbering(locales, options);
    refuseCalendarKeyword(locales);
    // The options are checked first, so that the layouts below that read them directly cannot skip a check.
    const checked = options !== undefined && options !== null ? resolve(options, METHODS[method].required, METHODS[method].defaults, METHODS[method].owner) : undefined;
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    const form = tag === undefined || tagIs(ENGLISH, tag) ? undefined : localForm(tag);
    const dayFirst = tag !== undefined && tagIs(DAY_FIRST_TAG, tag);
    const wholeDay = form === undefined && dayFirstWhole(locales, method, options);
    const secondsFirst = dayFirst && secondAfterHour(options);
    if (form === undefined && !wholeDay && !secondsFirst && dayAfterYear(options)) return dayAfter(date, method, locales, options);
    if (form === undefined && !wholeDay && monthAfterWeekday(options)) return monthAfter(date, method, locales, options);
    if (form === undefined && secondAfterHour(options)) return secondAfter(date, method, locales, options);
    const iso = isoWrites(tag, method, options);
    if (tag !== undefined && form === undefined && !dayFirst && !iso && !tagIs(ENGLISH, tag)) return undefined;
    const asked = METHODS[method];
    if (form !== undefined && !localSupported(options)) {
      // Options Node refuses are refused as Node refuses them, before these languages' lack of the rest is.
      resolve(options, asked.required, asked.defaults, asked.owner);
      throw new builtins.RangeError("Unsupported options for this locale");
    }

    const time = builtins.getTime(date);
    const resolved = checked !== undefined ? checked : resolve(options, asked.required, asked.defaults, asked.owner);
    if (resolved === null) return undefined;
    if (time !== time) return [{ type: "literal", value: "Invalid Date" }];

    const { f, utc, zone, cycle, glue: wanted } = resolved;
    const tailDigits = resolved.tail ? f.fractionalSecondDigits : undefined;
    if (tailDigits !== undefined) f.fractionalSecondDigits = undefined;
    let zoneText = f.timeZoneName === "long" ? "Coordinated Universal Time" : "UTC";
    // A named zone is read as UTC on a date moved by its offset. The name of the
    // zone local time is in comes from the host as well.
    let moved = date;
    if (!utc) {
      const info = zoneInfo(zone === undefined ? "" : zone, time, f.timeZoneName === undefined ? "" : f.timeZoneName);
      const bar = builtins.indexOf(info, "|");
      if (info === "" || (f.timeZoneName !== undefined && bar === -1)) return undefined;
      if (zone !== undefined) {
        moved = new builtins.Date(time + builtins.number(bar === -1 ? info : builtins.slice(info, 0, bar)));
        if (builtins.getTime(moved) !== builtins.getTime(moved)) return undefined;
      }
      if (bar !== -1) zoneText = builtins.slice(info, bar + 1);
    }
    const c = utc || zone !== undefined
      ? {
          year: builtins.dateField.getUTCFullYear(moved), month: builtins.dateField.getUTCMonth(moved), day: builtins.dateField.getUTCDate(moved), weekday: builtins.dateField.getUTCDay(moved),
          hours: builtins.dateField.getUTCHours(moved), minutes: builtins.dateField.getUTCMinutes(moved), seconds: builtins.dateField.getUTCSeconds(moved), milliseconds: builtins.dateField.getUTCMilliseconds(moved),
        }
      : {
          year: builtins.dateField.getFullYear(date), month: builtins.dateField.getMonth(date), day: builtins.dateField.getDate(date), weekday: builtins.dateField.getDay(date),
          hours: builtins.dateField.getHours(date), minutes: builtins.dateField.getMinutes(date), seconds: builtins.dateField.getSeconds(date), milliseconds: builtins.dateField.getMilliseconds(date),
        };
    // A year before 1 is written as the year of its era, which Node writes without the era: year 0 is 1.
    if (c.year < 1) c.year = 1 - c.year;
    const finish = (parts) => tailDigits === undefined ? parts : tailDigits === 1 && f.hour === "2-digit" && cycle === "h23" ? hourAfterFraction(parts, c, tailDigits) : joined(
      parts,
      { type: "literal", value: " \u251cF14: " },
      { type: "fractionalSecond", value: builtins.slice(builtins.string(c.milliseconds + 1000), 1, 1 + tailDigits) },
      { type: "literal", value: "\u2524" },
    );


    if (dayFirst) {
      const parts = dayFirstParts(f, c, options, wanted, builtins.test(/^en-DE$/i, builtins.string(tag)));
      const hour24 = options !== undefined && options !== null && options.hourCycle === "h24" && options.hour12 === undefined && f.minute === undefined && f.second === undefined;
      if (parts !== undefined && f.hour !== undefined && ((tailDigits === 1 && f.hour === "2-digit") || (tailDigits !== undefined && hour24))) {
        // a two-digit hour with a fraction and no minute has the hour in a parenthetical after the fraction
        let at = 0;
        while (at < parts.length && parts[at].type !== "hour") at++;
        const hour = parts[at];
        const fraction = { type: "fractionalSecond", value: builtins.slice(builtins.string(c.milliseconds + 1000), 1, 1 + tailDigits) };
        const out = [];
        for (let i = 0; i < at; i++) out[out.length] = parts[i];
        out[out.length] = fraction;
        out[out.length] = { type: "literal", value: " (hour: " };
        out[out.length] = hour;
        out[out.length] = { type: "literal", value: ")" };
        return out;
      }
      if (parts !== undefined) return finish(parts);
    }
    if (iso) return isoParts(method, c);
    if (form !== undefined) {
      // A weekday with the time a time method adds is joined to it in ways that differ by language and are not written here.
      if (f.weekday !== undefined && f.hour !== undefined && f.year === undefined && f.month === undefined && f.day === undefined) {
        throw new builtins.RangeError("Unsupported options for this locale");
      }
      return localParts(form, f, c, options);
    }
    const dateParts = has(f, DATE_FIELDS) ? datePart(f, c) : [];
    const timeParts = has(f, ["hour", "minute", "second", "fractionalSecondDigits"])
      ? timePart(f, c, cycle, zoneText)
      : f.timeZoneName !== undefined ? [{ type: "timeZoneName", value: zoneText }] : [];
    if (dateParts.length === 0 || timeParts.length === 0) return finish(joined(dateParts, timeParts));

    let glue = wanted;
    if (glue === undefined) {
      if (f.month === "long") glue = " at ";
      else if (f.month === undefined && f.day === undefined && f.year === undefined && f.hour !== undefined && f.timeZoneName === undefined) {
        // An hour alone on a 24-hour clock follows a weekday after a comma, as Node writes it.
        const hourOnly24 = f.minute === undefined && f.second === undefined && (cycle === "h23" || cycle === "h24");
        glue = hourOnly24 || tailDigits !== undefined ? ", " : " ";
      }
      else glue = ", ";
    }
    return finish(joined(dateParts, { type: "literal", value: glue }, timeParts));
  }

  // The engine writes the clock of the local time zone and ignores timeZone, so a
  // date it has to write in a zone is handed over with that zone's clock as its
  // local one, and without the zone option.
  function engineText(date, method, locales, options) {
    const zone = options === undefined || options === null ? undefined : options.timeZone;
    const local = zone === undefined ? undefined : wallClock(date, builtins.string(zone));
    if (local === undefined) return builtins.apply(engine[method], date, [locales, options]);
    const rest = builtins.assign({}, options);
    delete rest.timeZone;
    return builtins.apply(engine[method], local, [locales, rest]);
  }

  function wallClock(date, zone) {
    const utc = builtins.indexOfIn(UTC_ZONES, builtins.toLowerCase(zone)) !== -1;
    if (!utc && (zone === "" || zoneInfo(zone, 0, "") === "")) throw new builtins.RangeError("Invalid time zone specified: " + zone);
    const time = builtins.getTime(date);
    if (time !== time) return undefined;
    const info = utc ? "0" : zoneInfo(zone, time, "");
    if (info === "") return undefined;
    const bar = builtins.indexOf(info, "|");
    const moved = new builtins.Date(time + builtins.number(bar === -1 ? info : builtins.slice(info, 0, bar)));
    const local = new builtins.Date(0);
    builtins.dateSetFullYear(local, builtins.dateField.getUTCFullYear(moved), builtins.dateField.getUTCMonth(moved), builtins.dateField.getUTCDate(moved));
    builtins.dateSetHours(local, builtins.dateField.getUTCHours(moved), builtins.dateField.getUTCMinutes(moved), builtins.dateField.getUTCSeconds(moved), builtins.dateField.getUTCMilliseconds(moved));
    return local;
  }

  // The options a date is written with, in the order Node reads them. They are read once, here, so that a
  // getter is called once and in that order, and every later look is at the copy.
  const READ_ORDER = [
    "localeMatcher", "calendar", "numberingSystem", "hour12", "hourCycle", "timeZone", "weekday", "era", "year", "month", "day",
    "dayPeriod", "hour", "minute", "second", "fractionalSecondDigits", "timeZoneName", "formatMatcher", "dateStyle", "timeStyle",
  ];

  function readOnce(options) {
    if (options === undefined) return options;
    const read = Object(options);
    const copy = { __proto__: null };
    for (let i = 0; i < READ_ORDER.length; i++) {
      const value = read[READ_ORDER[i]];
      if (value !== undefined) copy[READ_ORDER[i]] = value;
    }
    return copy;
  }

  function format(date, method, locales, given) {
    if (builtins.getTime(date) !== builtins.getTime(date)) return "Invalid Date";
    if (given === null) {
      locales = checkLocales(locales);
      throw new builtins.TypeError(METHODS[method].owner + " called on null or undefined");
    }
    const options = readOnce(given);
    const parts = layout(date, method, locales, options);
    return parts === undefined ? engineText(date, method, locales, options) : builtins.join(builtins.map(parts, (part) => part.value), "");
  }

  const methods = {
    toLocaleString(locales, options) {
      return format(this, "toLocaleString", locales, options);
    },
    toLocaleDateString(locales, options) {
      return format(this, "toLocaleDateString", locales, options);
    },
    toLocaleTimeString(locales, options) {
      return format(this, "toLocaleTimeString", locales, options);
    },
  };

  return {
    toLocaleString: methods.toLocaleString,
    toLocaleDateString: methods.toLocaleDateString,
    toLocaleTimeString: methods.toLocaleTimeString,
    // The parts Intl.DateTimeFormat writes with, for the method its options pick.
    partsOf(date, method, locales, options) {
      const parts = layout(date, method, locales, options);
      return parts === undefined ? [{ type: "literal", value: engineText(date, method, locales, options) }] : parts;
    },
    // Whether a date for en-GB or en-DE with these options is written day first, which is so only
    // for the option sets checked against Node. Any other set is written as en-US.
    h24Fraction,
    dayFirstWrites(locales, method, options) {
      return dayFirstWritesOf(locales, method, options);
    },
    // The name of a zone as Intl spells it, which resolvedOptions reports.
    timeZoneId(zone) {
      return zoneInfo(zone, 0, "id");
    },
  };
})
