// Writes the table of languages in src/services/sandbox/extras/date.js, from the data of Unicode (CLDR) that the
// running Node was built with. Run it in the Node the sandbox is compared with, on the unpacked npm packages
// cldr-core and cldr-dates-full of the version in process.versions.cldr:
//
//   node scripts/date-locales.mjs <folder of cldr-core> <folder of cldr-dates-full>
//
// ICU does not use the patterns of CLDR as they are: it adds the date and time styles of the language to them, and
// which of two alike stays depends on the order they come in. patternsOf does what DateTimePatternGenerator does.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LANGUAGES = ["en", "ru", "uk", "az", "tr", "de", "fr", "es", "it", "pt", "ja", "zh", "ko", "nl", "pl", "sv", "da", "cs", "id", "vi", "el", "ro", "hu", "fi", "nb", "hi"];
// Locales that others of the same language are written like, so that these are stored as what differs from them.
const RELATIVES = ["en-001", "es-419", "pt-PT", "zh-Hant"];
// The zones with a name of their own in the tables; any other is written as its distance from Greenwich.
const ZONES = [
  "GMT", "Europe_Western", "Europe_Central", "Europe_Eastern", "Moscow", "Samara", "Yekaterinburg", "Azerbaijan", "Armenia", "Georgia", "Kazakhstan", "Uzbekistan",
  "Gulf", "Arabian", "Israel", "India", "Indochina", "Singapore", "Hong_Kong", "China", "Japan", "Korea", "Australia_Eastern",
  "America_Eastern", "America_Central", "America_Mountain", "America_Pacific", "Brasilia", "Argentina",
];
// Two zones have a summer time with a name of its own.
const OWN_ZONES = [["Europe", "London", "daylight"], ["Europe", "Dublin", "daylight"]];
const OUTPUT = new URL("../src/services/sandbox/extras/date.js", import.meta.url);

const [coreFolder, datesFolder] = process.argv.slice(2);
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const supplement = (name) => read(join(coreFolder, "supplemental", name)).supplemental;
const timeData = supplement("timeData.json").timeData;
const all = readdirSync(join(datesFolder, "main"));

const STYLES = ["full", "long", "medium", "short"];
const WIDTHS = ["wide", "abbreviated", "narrow"];
const MONTHS = Array.from({ length: 12 }, (_, month) => String(month + 1));
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
// A field that no pattern has is named in brackets after the rest, or without its name, as these items say.
const APPENDED = [["Era", "era"], ["Year", "year"], ["Month", "month"], ["Day-Of-Week", "weekday"], ["Day", "day"], ["", "dayperiod"], ["Hour", "hour"], ["Minute", "minute"], ["Second", "second"], ["", ""], ["Timezone", "zone"]];

const text = (value) => (typeof value === "string" ? value : value._value);
// V8 writes a plain space for the narrow one CLDR has before AM and PM.
const spaced = (value) => value.replaceAll("\u202f", " ");

function fieldsOf(pattern) {
  return pattern.replace(/'[^']*'/g, "").match(/([A-Za-z])\1*/g) ?? [];
}

// The fields of a pattern in the order of ICU, each as its letter with the width that tells it from others.
const FIELD_ORDER = ["G", "y", "Qq", "ML", "w", "W", "Ec", "D", "F", "d", "abB", "HhKk", "m", "s", "S", "vzO"];
function shapeOf(pattern) {
  const found = [];
  for (const field of fieldsOf(pattern)) {
    const at = FIELD_ORDER.findIndex((letters) => letters.includes(field[0]));
    if (at === -1) throw new Error(`Unknown field ${field} in ${pattern}`);
    const number = "yMLcwWDFdHhKkmsS".includes(field[0]) && (field.length < 3 || field[0] === "y" || field[0] === "S");
    const name = field[0] + Math.min(Math.max(field.length, 3), 5);
    found[at] = number ? { kind: field[0], width: field } : { kind: name, width: name };
  }
  if (found[11] !== undefined) {
    if ("hK".includes(found[11].kind[0])) found[10] ??= { kind: "a3", width: "a3" };
    else delete found[10];
  }
  const kinds = found.filter(Boolean);

  return { base: kinds.map((field) => field.kind).join(), exact: kinds.map((field) => field.width).join() };
}

function patternsOf(calendar) {
  const lists = new Map();
  const add = (pattern, skeleton) => {
    const shape = shapeOf(skeleton ?? pattern);
    const list = lists.get(shape.base[0]) ?? [];
    lists.set(shape.base[0], list);
    if (skeleton === undefined && list.some((entry) => entry.shape.base === shape.base)) return;
    const alike = list.find((entry) => entry.shape.exact === shape.exact);
    if (alike === undefined) list.push({ shape, pattern, skeleton });
    else if (alike.skeleton === undefined) Object.assign(alike, { shape, pattern, skeleton });
  };
  for (const letter of "GyQMwWEDFdaHmsSv") add(letter);
  for (const style of STYLES) {
    add(text(calendar.dateFormats[style]));
    add(text(calendar.timeFormats[style]));
  }
  const available = calendar.dateTimeFormats.availableFormats;
  for (const skeleton of Object.keys(available).filter((key) => !key.includes("-")).sort()) add(available[skeleton], skeleton);

  return [...lists.keys()].sort().flatMap((letter) => lists.get(letter))
    // Weeks, quarters and the day of the year are not asked for by any option.
    .filter(({ pattern, skeleton }) => !/[QqwWDF]/.test(fieldsOf(pattern).join("") + (skeleton ?? "")))
    .map(({ pattern, skeleton }) => (skeleton === undefined ? "" : `${skeleton}=`) + spaced(pattern));
}

// The part of the day each hour is in, by its place in the names, and those of midnight and noon exactly.
function dayPeriodsOf(locale, calendar) {
  const names = calendar.dayPeriods.format;
  const keys = Object.keys(names.wide).filter((key) => key !== "am" && key !== "pm" && !key.includes("-"));
  const format = new Intl.DateTimeFormat(locale, { dayPeriod: "long", timeZone: "UTC" });
  const used = [];
  const place = (hour, minute) => {
    const written = format.format(Date.UTC(2024, 0, 1, hour, minute));
    const key = keys.find((name) => names.wide[name] === written);
    if (key === undefined) return "-";
    if (!used.includes(key)) used.push(key);
    return used.indexOf(key);
  };
  const hours = Array.from({ length: 24 }, (_, hour) => place(hour, 30));

  return [[[...hours, place(0, 0), place(12, 0)].join("")], WIDTHS.flatMap((width) => used.map((key) => names[width][key] ?? ""))];
}

function load(locale) {
  const file = (name) => read(join(datesFolder, "main", locale, name)).main[locale].dates;

  return { calendar: file("ca-gregorian.json").calendars.gregorian, fields: file("dateFields.json").fields, zones: file("timeZoneNames.json").timeZoneNames };
}

function zoneNames(zones, width) {
  const names = ZONES.flatMap((zone) => ["standard", "daylight"].map((kind) => zones.metazone[zone]?.[width]?.[kind]));

  return [...names, ...OWN_ZONES.map(([area, city, kind]) => zones.zone[area]?.[city]?.[width]?.[kind])];
}

const englishZones = zoneNames(load("en").zones, "long");

// The lists of one locale, in the order date.js names them in SECTIONS.
function listsOf(locale) {
  const { calendar, fields, zones } = load(locale);
  const { language, region } = new Intl.Locale(locale).maximize();
  const names = (group, keys) => WIDTHS.flatMap((width) => keys.map((key) => group[width][key]));
  const unlessSame = (list, other) => (list.join() === other.join() ? [""] : list);
  const months = names(calendar.months.format, MONTHS);
  const days = names(calendar.days.format, WEEKDAYS);
  const glue = calendar["dateTimeFormats-atTime"]?.standard ?? calendar.dateTimeFormats;
  const [ahead, behind] = zones.hourFormat.split(";");
  const inTables = (list) => list.map((name, at) => (englishZones[at] === undefined ? undefined : name ?? "")).filter((name) => name !== undefined);

  return [
    [(timeData[`${language}-${region}`] ?? timeData[region] ?? timeData["001"])._preferred[0]],
    [new Intl.NumberFormat(locale, { numberingSystem: "latn" }).formatToParts(1.5).find((part) => part.type === "decimal").value],
    months,
    unlessSame(names(calendar.months["stand-alone"], MONTHS), months),
    days,
    unlessSame(names(calendar.days["stand-alone"], WEEKDAYS), days),
    names(calendar.dayPeriods.format, ["am", "pm"]).map(spaced),
    ...dayPeriodsOf(locale, calendar),
    ["eraNames", "eraAbbr", "eraNarrow"].flatMap((width) => ["0", "1"].map((era) => calendar.eras[width][era])),
    STYLES.map((style) => spaced(text(calendar.dateFormats[style]))),
    STYLES.map((style) => spaced(text(calendar.timeFormats[style]))),
    STYLES.map((style) => text(glue[style])),
    patternsOf(calendar),
    APPENDED.map(([item, field]) => {
      const pattern = calendar.dateTimeFormats.appendItems[item] ?? "{0} \u251c{2}: {1}\u2524";
      return pattern.replace("{2}", field === "" ? "F14" : fields[field].displayName);
    }),
    // The word for Greenwich, and the signs and the mark between hours and minutes of a distance from it.
    [zones.gmtFormat.replace("{0}", ""), ahead[0], behind[0], ahead.match(/H([^Hm]*)m/)[1]],
    [zones.zone.Etc.UTC.long.standard, ...inTables(zoneNames(zones, "long"))],
    inTables(zoneNames(zones, "short")),
  ];
}

// The lists of a locale as text, or what differs in them from another locale's: "g=" and a whole list, or "g~" and the
// items that differ with their places.
const letterOf = (section) => String.fromCharCode(97 + section);
function packed(lists) {
  for (const item of lists.flat()) if (/[;|]/.test(item)) throw new Error(`${item} holds a separator`);

  return lists.map((list) => list.join(";")).join("|");
}
function difference(lists, from) {
  return lists.flatMap((list, section) => {
    const other = from[section];
    if (list.join(";") === other.join(";")) return [];
    const whole = `${letterOf(section)}=${list.join(";")}`;
    if (list.length !== other.length) return [whole];
    const items = `${letterOf(section)}~${list.flatMap((item, at) => (item === other[at] ? [] : [`${at}=${item}`])).join(";")}`;
    return [items.length < whole.length ? items : whole];
  }).join("|");
}

const entries = [];
const alike = new Map();
const sizes = [];
for (const language of LANGUAGES) {
  const own = listsOf(language);
  packed(own);
  entries.push([language, packed(own)]);
  const known = [[language, own]];
  const rest = all.filter((locale) => locale.startsWith(`${language}-`) && /^\w+(?:-Han[st])?(?:-(?:[A-Z]{2}|\d{3}))?$/.test(locale)).sort((a, b) => RELATIVES.includes(b) - RELATIVES.includes(a) || (a < b ? -1 : 1));
  for (const locale of rest) {
    const lists = listsOf(locale);
    packed(lists);
    const [from, change] = known.map(([name, others]) => [name, difference(lists, others)]).sort((a, b) => a[1].length - b[1].length)[0];
    if (change === "" && from === language) continue;
    if (change === "") alike.set(from, [...(alike.get(from) ?? []), locale]);
    else {
      entries.push([locale, `>${from}|${change}`]);
      known.push([locale, lists]);
    }
  }
  sizes.push(`${language} ${entries.filter(([name]) => name.split("-")[0] === language).map(([name, value]) => `${name}:${value.length}`).join(" ")}`);
}

const quoted = (value) => JSON.stringify(value).replace(/[\u00a0\u2000-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`);
const lines = [
  "  const LOCALES = {",
  "    __proto__: null,",
  ...entries.map(([locale, value]) => `    ${quoted(locale.toLowerCase())}: ${quoted(value)},`),
  "  };",
  "  // Locales written just as another one is, and not as their language is.",
  "  const ALIKE = {",
  "    __proto__: null,",
  ...[...alike].flatMap(([from, locales]) => locales.map((locale) => [locale, from])).sort().reduce((out, [locale, from], at) => {
    const item = `${quoted(locale.toLowerCase())}: ${quoted(from.toLowerCase())},`;
    if (at % 8 === 0) out.push(`    ${item}`);
    else out[out.length - 1] += ` ${item}`;
    return out;
  }, []),
  "  };",
  "  // The zones of the names in the tables, as they are called in English.",
  `  const NAMED_ZONES = ${quoted(englishZones.filter((name) => name !== undefined).join(";"))};`,
];

const source = readFileSync(OUTPUT, "utf8");
const START = "  // <tables of scripts/date-locales.mjs>\n";
const END = "  // </tables>\n";
const from = source.indexOf(START) + START.length;
writeFileSync(OUTPUT, source.slice(0, from) + lines.join("\n") + "\n" + source.slice(source.indexOf(END)));
if (process.versions.cldr.split(".")[0] !== read(join(datesFolder, "package.json")).version.split(".")[0]) console.warn("CLDR", process.versions.cldr, "expected");
console.log(sizes.join("\n"));
