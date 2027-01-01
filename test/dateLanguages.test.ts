// The languages of scripts/date-locales.mjs beyond the ones the other tests go through option by option.
// The expected texts are what Node 26.15 writes.
import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 5000 });

const EXPECTED: Record<string, string[]> = {
  it: ["05/03/2024, 16:07:09", "martedì 5 marzo 2024 alle ore 16:07", "5 mar 2024", "marzo 2024", "mar 4 PM"],
  pt: ["05/03/2024, 16:07:09", "terça-feira, 5 de março de 2024 às 16:07", "5 de mar. de 2024", "março de 2024", "ter., 4 PM"],
  "pt-PT": ["05/03/2024, 16:07:09", "terça-feira, 5 de março de 2024 às 16:07", "05/03/2024", "março de 2024", "terça, 4 p.m."],
  ja: ["2024/3/5 16:07:09", "2024年3月5日火曜日 16:07", "2024/03/05", "2024年3月", "午後4時 (火)"],
  zh: ["2024/3/5 16:07:09", "2024年3月5日星期二 16:07", "2024年3月5日", "2024年3月", "周二下午4时"],
  "zh-TW": ["2024/3/5\u2009下午4:07:09", "2024年3月5日 星期二 下午4:07", "2024年3月5日", "2024年3月", "週二下午4時"],
  ko: ["2024. 3. 5. 오후 4:07:09", "2024년 3월 5일 화요일 오후 4:07", "2024. 3. 5.", "2024년 3월", "(화) 오후 4"],
  nl: ["5-3-2024, 16:07:09", "dinsdag 5 maart 2024 om 16:07", "5 mrt 2024", "maart 2024", "di 4 p.m."],
  pl: ["5.03.2024, 16:07:09", "wtorek, 5 marca 2024 16:07", "5 mar 2024", "marzec 2024", "wt. 4 PM"],
  sv: ["2024-03-05 16:07:09", "tisdag 5 mars 2024 kl. 16:07", "5 mars 2024", "mars 2024", "tis 4 em"],
  da: ["5.3.2024, 16.07.09", "tirsdag den 5. marts 2024 kl. 16.07", "5. mar. 2024", "marts 2024", "tirs. 4 PM"],
  cs: ["5. 3. 2024 16:07:09", "úterý 5. března 2024 v 16:07", "5. 3. 2024", "březen 2024", "út 4 odp."],
  id: ["5/3/2024, 16.07.09", "Selasa, 05 Maret 2024 pukul 16.07", "5 Mar 2024", "Maret 2024", "Sel 4 PM"],
  vi: ["16:07:09 5/3/2024", "lúc 16:07 Thứ Ba, 5 tháng 3, 2024", "5 thg 3, 2024", "tháng 3 năm 2024", "4 giờ CH Thứ 3"],
  el: ["5/3/2024, 4:07:09 μ.μ.", "Τρίτη 5 Μαρτίου 2024 στις 4:07 μ.μ.", "5 Μαρ 2024", "Μάρτιος 2024", "Τρί 4 μ.μ."],
  ro: ["05.03.2024, 16:07:09", "marți, 5 martie 2024 la 16:07", "5 mar. 2024", "martie 2024", "mar. 4 p.m."],
  hu: ["2024. 03. 05. 16:07:09", "2024. március 5., kedd 16:07", "2024. márc. 5.", "2024. március", "K du. 4"],
  fi: ["5.3.2024 klo 16.07.09", "tiistai 5. maaliskuuta 2024 klo 16.07", "5.3.2024", "maaliskuu 2024", "ti 4 ip."],
  nb: ["5.3.2024, 16:07:09", "tirsdag 5. mars 2024 kl. 16:07", "5. mars 2024", "mars 2024", "tir. 4 p.m."],
  hi: ["5/3/2024, 4:07:09 pm", "मंगलवार, 5 मार्च 2024 को 4:07 pm बजे", "5 मार्च 2024", "मार्च 2024", "मंगल 4 pm"],
  "fr-CA": ["2024-03-05 16 h 07 min 09 s", "mardi 5 mars 2024 à 16 h 07", "5 mars 2024", "mars 2024", "mar. 4 h p.m."],
  "es-MX": ["5/3/2024, 4:07:09 p.m.", "martes, 5 de marzo de 2024, 4:07 p.m.", "5 mar 2024", "marzo de 2024", "mar 4 p.m."],
};

const OPTIONS = `[{}, { dateStyle: "full", timeStyle: "short" }, { dateStyle: "medium" }, { month: "long", year: "numeric" }, { weekday: "short", hour: "numeric", hour12: true }]`;

describe("dates in other languages, checked against Node 26.15", () => {
  for (const [locale, expected] of Object.entries(EXPECTED)) {
    test(locale, async () => {
      const result = await sandbox.execute(
        `${OPTIONS}.map((options) => new Date(Date.UTC(2024, 2, 5, 16, 7, 9)).toLocaleString("${locale}", { ...options, timeZone: "UTC" })).join("\\n")`,
      );
      expect(result.ok ? result.result.split("\n") : result.error).toEqual(expected);
    });
  }

  test("a language that is not in the tables is written as English", async () => {
    const result = await sandbox.execute(`new Date(0).toLocaleDateString("th", { dateStyle: "long", timeZone: "UTC" })`);
    expect(result.ok ? result.result : result.error).toBe("January 1, 1970");
  });
});
