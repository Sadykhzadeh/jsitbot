// Time zone data for the guest. The engine knows its own local zone and UTC and
// nothing else, so a program that asks for "Asia/Tokyo" would be answered in the
// zone of the machine. The host has the whole database in Intl, and what crosses
// is a zone name, a moment and a name style in, and a short string out.

const MAX_FORMATTERS = 64;
const formatters = new Map<string, Intl.DateTimeFormat>();

// Zones that Node names by another zone, keyed by the lowercase link name. A host
// answers with the link name itself, so the canonical name is taken from here.
const CANONICAL_LINKS = new Map<string, string>([
  ["africa/asmara", "Africa/Asmera"], ["africa/timbuktu", "Africa/Bamako"],
  ["america/argentina/buenos_aires", "America/Buenos_Aires"], ["america/argentina/catamarca", "America/Catamarca"],
  ["america/atikokan", "America/Coral_Harbour"], ["america/atka", "America/Adak"],
  ["america/ensenada", "America/Tijuana"], ["america/fort_wayne", "America/Indianapolis"],
  ["america/knox_in", "America/Indiana/Knox"], ["america/montreal", "America/Toronto"],
  ["america/nipigon", "America/Toronto"], ["america/nuuk", "America/Godthab"],
  ["america/rosario", "America/Cordoba"], ["america/santa_isabel", "America/Tijuana"],
  ["america/shiprock", "America/Denver"], ["america/virgin", "America/St_Thomas"],
  ["antarctica/south_pole", "Antarctica/McMurdo"], ["asia/ashkhabad", "Asia/Ashgabat"],
  ["asia/choibalsan", "Asia/Ulaanbaatar"], ["asia/chongqing", "Asia/Shanghai"], ["asia/chungking", "Asia/Shanghai"],
  ["asia/dacca", "Asia/Dhaka"], ["asia/harbin", "Asia/Shanghai"], ["asia/ho_chi_minh", "Asia/Saigon"],
  ["asia/istanbul", "Europe/Istanbul"], ["asia/kashgar", "Asia/Urumqi"], ["asia/kathmandu", "Asia/Katmandu"],
  ["asia/kolkata", "Asia/Calcutta"], ["asia/macao", "Asia/Macau"], ["asia/tel_aviv", "Asia/Jerusalem"],
  ["asia/thimbu", "Asia/Thimphu"], ["asia/ujung_pandang", "Asia/Makassar"], ["asia/ulan_bator", "Asia/Ulaanbaatar"],
  ["asia/yangon", "Asia/Rangoon"], ["atlantic/faroe", "Atlantic/Faeroe"], ["australia/act", "Australia/Sydney"],
  ["australia/canberra", "Australia/Sydney"], ["australia/lhi", "Australia/Lord_Howe"],
  ["australia/north", "Australia/Darwin"], ["australia/nsw", "Australia/Sydney"],
  ["australia/queensland", "Australia/Brisbane"], ["australia/south", "Australia/Adelaide"],
  ["australia/tasmania", "Australia/Hobart"], ["australia/victoria", "Australia/Melbourne"],
  ["australia/west", "Australia/Perth"], ["australia/yancowinna", "Australia/Broken_Hill"],
  ["brazil/acre", "America/Rio_Branco"], ["brazil/east", "America/Sao_Paulo"], ["brazil/west", "America/Manaus"],
  ["canada/atlantic", "America/Halifax"], ["canada/central", "America/Winnipeg"],
  ["canada/eastern", "America/Toronto"], ["canada/mountain", "America/Edmonton"],
  ["canada/newfoundland", "America/St_Johns"], ["canada/pacific", "America/Vancouver"],
  ["chile/continental", "America/Santiago"], ["chile/easterisland", "Pacific/Easter"], ["cuba", "America/Havana"],
  ["egypt", "Africa/Cairo"], ["eire", "Europe/Dublin"], ["etc/gmt", "UTC"], ["etc/gmt0", "UTC"],
  ["etc/greenwich", "UTC"], ["etc/uct", "UTC"], ["etc/universal", "UTC"], ["etc/zulu", "UTC"],
  ["europe/belfast", "Europe/London"], ["europe/kyiv", "Europe/Kiev"], ["europe/nicosia", "Asia/Nicosia"],
  ["europe/tiraspol", "Europe/Chisinau"], ["gb", "Europe/London"], ["gb-eire", "Europe/London"], ["gmt+0", "UTC"],
  ["gmt-0", "UTC"], ["greenwich", "UTC"], ["hongkong", "Asia/Hong_Kong"], ["iceland", "Atlantic/Reykjavik"],
  ["iran", "Asia/Tehran"], ["israel", "Asia/Jerusalem"], ["jamaica", "America/Jamaica"], ["japan", "Asia/Tokyo"],
  ["kwajalein", "Pacific/Kwajalein"], ["libya", "Africa/Tripoli"], ["mexico/bajanorte", "America/Tijuana"],
  ["mexico/bajasur", "America/Mazatlan"], ["mexico/general", "America/Mexico_City"], ["navajo", "America/Denver"],
  ["nz", "Pacific/Auckland"], ["nz-chat", "Pacific/Chatham"], ["pacific/chuuk", "Pacific/Truk"],
  ["pacific/johnston", "Pacific/Honolulu"], ["pacific/kanton", "Pacific/Enderbury"],
  ["pacific/pohnpei", "Pacific/Ponape"], ["pacific/samoa", "Pacific/Pago_Pago"], ["pacific/yap", "Pacific/Truk"],
  ["poland", "Europe/Warsaw"], ["portugal", "Europe/Lisbon"], ["prc", "Asia/Shanghai"], ["roc", "Asia/Taipei"],
  ["rok", "Asia/Seoul"], ["singapore", "Asia/Singapore"], ["turkey", "Europe/Istanbul"], ["uct", "UTC"],
  ["universal", "UTC"], ["us/alaska", "America/Anchorage"], ["us/aleutian", "America/Adak"],
  ["us/arizona", "America/Phoenix"], ["us/central", "America/Chicago"], ["us/east-indiana", "America/Indianapolis"],
  ["us/eastern", "America/New_York"], ["us/hawaii", "Pacific/Honolulu"],
  ["us/indiana-starke", "America/Indiana/Knox"], ["us/michigan", "America/Detroit"],
  ["us/mountain", "America/Denver"], ["us/pacific", "America/Los_Angeles"],
  ["us/pacific-new", "America/Los_Angeles"], ["us/samoa", "Pacific/Pago_Pago"], ["w-su", "Europe/Moscow"],
  ["zulu", "UTC"],
]);

function formatterFor(zone: string, style: string): Intl.DateTimeFormat {
  const key = `${style}|${zone}`;
  let formatter = formatters.get(key);

  if (formatter === undefined) {
    // Spellings of one zone each take a place, so the table is kept small.
    if (formatters.size >= MAX_FORMATTERS) {
      formatters.clear();
    }
    formatter = new Intl.DateTimeFormat("en-US", {
      ...(zone === "" ? {} : { timeZone: zone }),
      ...(style === "" ? { hourCycle: "h23", era: "short", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" } : { hour: "numeric", timeZoneName: style }),
    } as Intl.DateTimeFormatOptions);
    formatters.set(key, formatter);
  }

  return formatter;
}

/**
 * How far the zone is ahead of UTC at a moment, in milliseconds, and when a
 * style of zone name is asked for, the name, after a bar: "14400000|GMT+4".
 * An empty zone is the zone of this process. An empty string says the zone is
 * not one that exists, or the moment is out of range. A zero offset is named
 * GMT+0 or GMT+00:00 in the offset styles, and in the generic styles for UTC,
 * as Node names it, whatever the host's data says. The style "id" gives the
 * name the zone has in Intl, such as "Europe/Berlin" for "europe/berlin".
 */
export function zoneInfo(zone: string, ms: number, style: string): string {
  try {
    if (style === "id") {
      const name = formatterFor(zone, "").resolvedOptions().timeZone;
      return CANONICAL_LINKS.get(name.toLowerCase()) ?? name;
    }

    const parts = formatterFor(zone, "").formatToParts(ms);
    const field = (type: string) => Number(parts.find((part) => part.type === type)?.value);

    // Date.UTC reads the years 0 to 99 as 1900 to 1999, so the year is set apart. A year
    // before 1 is written with its era, BC, and counted from 0 as the Date object counts it.
    const year = parts.find((part) => part.type === "era")?.value === "BC" ? 1 - field("year") : field("year");
    const moment = new Date(0);
    moment.setUTCFullYear(year, field("month") - 1, field("day"));
    moment.setUTCHours(field("hour") % 24, field("minute"), field("second"), 0);
    const offset = moment.getTime() - Math.floor(ms / 1000) * 1000;
    if (!Number.isFinite(offset)) {
      return "";
    }

    if (style === "") {
      return String(offset);
    }
    if (offset === 0 && (style === "shortOffset" || style === "longOffset" || (zone === "UTC" && style.endsWith("Generic")))) {
      return `${offset}|${style.startsWith("short") ? "GMT+0" : "GMT+00:00"}`;
    }
    const name = formatterFor(zone, style).formatToParts(ms).find((part) => part.type === "timeZoneName");

    return name === undefined ? "" : `${offset}|${name.value}`;
  } catch {
    return "";
  }
}
