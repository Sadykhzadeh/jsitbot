import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Each line is what Node 26.13 gives for the options, or "refused" where the sandbox does not write them in that language.
describe("named seconds with decimals in the digital style of Intl.DurationFormat, checked against Node 26.13", () => {
  test("writes the fractional second in the form that agrees with a fraction in Russian and Ukrainian", async () => {
    const result = await sandbox.execute("const o=[];\nfor (const l of [\"ru\",\"uk\"]) for (const [s,ms,us,ns] of [[1,500],[2,500],[5,5],[1,1],[0,500],[0,5],[21,100],[22,5],[4,0,1],[11,500],[12,1],[0,0,0,1],[1,0,0,1],[3,20],[5,250]]) {\n const d={seconds:s,milliseconds:ms||0,microseconds:us||0,nanoseconds:ns||0};\n const f=new Intl.DurationFormat(l,{style:\"digital\",hours:\"long\",minutes:\"long\",seconds:\"long\"});\n const g=new Intl.DurationFormat(l,{style:\"digital\",hours:\"narrow\",minutes:\"narrow\",seconds:\"narrow\"});\n const h=new Intl.DurationFormat(l,{style:\"digital\",hours:\"short\",minutes:\"short\",seconds:\"short\"});\n o.push(l+\" \"+JSON.stringify(d)+\" => \"+f.format(d)+\" | \"+g.format(d)+\" | \"+h.format(d));}\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "ru {\"seconds\":1,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 1,5 секунды | 0 ч 0 мин 1,5 с | 0 ч 0 мин 1,5 с",
      "ru {\"seconds\":2,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 2,5 секунды | 0 ч 0 мин 2,5 с | 0 ч 0 мин 2,5 с",
      "ru {\"seconds\":5,\"milliseconds\":5,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 5,005 секунды | 0 ч 0 мин 5,005 с | 0 ч 0 мин 5,005 с",
      "ru {\"seconds\":1,\"milliseconds\":1,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 1,001 секунды | 0 ч 0 мин 1,001 с | 0 ч 0 мин 1,001 с",
      "ru {\"seconds\":0,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 0,5 секунды | 0 ч 0 мин 0,5 с | 0 ч 0 мин 0,5 с",
      "ru {\"seconds\":0,\"milliseconds\":5,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 0,005 секунды | 0 ч 0 мин 0,005 с | 0 ч 0 мин 0,005 с",
      "ru {\"seconds\":21,\"milliseconds\":100,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 21,1 секунды | 0 ч 0 мин 21,1 с | 0 ч 0 мин 21,1 с",
      "ru {\"seconds\":22,\"milliseconds\":5,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 22,005 секунды | 0 ч 0 мин 22,005 с | 0 ч 0 мин 22,005 с",
      "ru {\"seconds\":4,\"milliseconds\":0,\"microseconds\":1,\"nanoseconds\":0} => 0 часов 0 минут 4,000001 секунды | 0 ч 0 мин 4,000001 с | 0 ч 0 мин 4,000001 с",
      "ru {\"seconds\":11,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 11,5 секунды | 0 ч 0 мин 11,5 с | 0 ч 0 мин 11,5 с",
      "ru {\"seconds\":12,\"milliseconds\":1,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 12,001 секунды | 0 ч 0 мин 12,001 с | 0 ч 0 мин 12,001 с",
      "ru {\"seconds\":0,\"milliseconds\":0,\"microseconds\":0,\"nanoseconds\":1} => 0 часов 0 минут 0,000000001 секунды | 0 ч 0 мин 0,000000001 с | 0 ч 0 мин 0,000000001 с",
      "ru {\"seconds\":1,\"milliseconds\":0,\"microseconds\":0,\"nanoseconds\":1} => 0 часов 0 минут 1,000000001 секунды | 0 ч 0 мин 1,000000001 с | 0 ч 0 мин 1,000000001 с",
      "ru {\"seconds\":3,\"milliseconds\":20,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 3,02 секунды | 0 ч 0 мин 3,02 с | 0 ч 0 мин 3,02 с",
      "ru {\"seconds\":5,\"milliseconds\":250,\"microseconds\":0,\"nanoseconds\":0} => 0 часов 0 минут 5,25 секунды | 0 ч 0 мин 5,25 с | 0 ч 0 мин 5,25 с",
      "uk {\"seconds\":1,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 1,5 секунди | 0г, 0х і 1,5с | 0 год, 0 хв і 1,5 с",
      "uk {\"seconds\":2,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 2,5 секунди | 0г, 0х і 2,5с | 0 год, 0 хв і 2,5 с",
      "uk {\"seconds\":5,\"milliseconds\":5,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 5,005 секунди | 0г, 0х і 5,005с | 0 год, 0 хв і 5,005 с",
      "uk {\"seconds\":1,\"milliseconds\":1,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 1,001 секунди | 0г, 0х і 1,001с | 0 год, 0 хв і 1,001 с",
      "uk {\"seconds\":0,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 0,5 секунди | 0г, 0х і 0,5с | 0 год, 0 хв і 0,5 с",
      "uk {\"seconds\":0,\"milliseconds\":5,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 0,005 секунди | 0г, 0х і 0,005с | 0 год, 0 хв і 0,005 с",
      "uk {\"seconds\":21,\"milliseconds\":100,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 21,1 секунди | 0г, 0х і 21,1с | 0 год, 0 хв і 21,1 с",
      "uk {\"seconds\":22,\"milliseconds\":5,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 22,005 секунди | 0г, 0х і 22,005с | 0 год, 0 хв і 22,005 с",
      "uk {\"seconds\":4,\"milliseconds\":0,\"microseconds\":1,\"nanoseconds\":0} => 0 годин, 0 хвилин і 4,000001 секунди | 0г, 0х і 4,000001с | 0 год, 0 хв і 4,000001 с",
      "uk {\"seconds\":11,\"milliseconds\":500,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 11,5 секунди | 0г, 0х і 11,5с | 0 год, 0 хв і 11,5 с",
      "uk {\"seconds\":12,\"milliseconds\":1,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 12,001 секунди | 0г, 0х і 12,001с | 0 год, 0 хв і 12,001 с",
      "uk {\"seconds\":0,\"milliseconds\":0,\"microseconds\":0,\"nanoseconds\":1} => 0 годин, 0 хвилин і 0,000000001 секунди | 0г, 0х і 0,000000001с | 0 год, 0 хв і 0,000000001 с",
      "uk {\"seconds\":1,\"milliseconds\":0,\"microseconds\":0,\"nanoseconds\":1} => 0 годин, 0 хвилин і 1,000000001 секунди | 0г, 0х і 1,000000001с | 0 год, 0 хв і 1,000000001 с",
      "uk {\"seconds\":3,\"milliseconds\":20,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 3,02 секунди | 0г, 0х і 3,02с | 0 год, 0 хв і 3,02 с",
      "uk {\"seconds\":5,\"milliseconds\":250,\"microseconds\":0,\"nanoseconds\":0} => 0 годин, 0 хвилин і 5,25 секунди | 0г, 0х і 5,25с | 0 год, 0 хв і 5,25 с"
    ]);
  });
});
