import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

// Each line is what Node 26.13 writes: a number within 0.005 of zero, one or two gets its phrase.
describe("numeric auto with a number that is nearly whole, checked against Node 26.13", () => {
  test("writes the phrase Node writes for it", async () => {
    const result = await sandbox.execute("const o=[]; for (const l of [\"en\",\"ru\",\"de\",\"fr\"]) for (const u of [\"second\",\"hour\",\"day\",\"year\"]) { const f=new Intl.RelativeTimeFormat(l,{numeric:\"auto\"}); o.push(l+\" \"+u+\": \"+[0.001,-0.001,0.0049,-0.005,0.0051,0.995,0.9951,1.0049,1.005,-1.004,0.99,1.999,-2.004,1e-9].map(v=>f.format(v,u)).join(\" | \")); } o.push(JSON.stringify(new Intl.RelativeTimeFormat(\"en\",{numeric:\"auto\"}).formatToParts(-0.001,\"day\"))); return o.join(\"\\n\");");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "en second: now | now | now | 0.005 seconds ago | in 0.005 seconds | in 0.995 seconds | in 0.995 seconds | in 1.005 seconds | in 1.005 seconds | 1.004 seconds ago | in 0.99 seconds | in 1.999 seconds | 2.004 seconds ago | now",
      "en hour: this hour | this hour | this hour | 0.005 hours ago | in 0.005 hours | in 0.995 hours | in 0.995 hours | in 1.005 hours | in 1.005 hours | 1.004 hours ago | in 0.99 hours | in 1.999 hours | 2.004 hours ago | this hour",
      "en day: today | today | today | 0.005 days ago | in 0.005 days | tomorrow | tomorrow | tomorrow | tomorrow | yesterday | in 0.99 days | in 1.999 days | 2.004 days ago | today",
      "en year: this year | this year | this year | 0.005 years ago | in 0.005 years | next year | next year | next year | next year | last year | in 0.99 years | in 1.999 years | 2.004 years ago | this year",
      "ru second: сейчас | сейчас | сейчас | 0,005 секунды назад | через 0,005 секунды | через 0,995 секунды | через 0,995 секунды | через 1,005 секунды | через 1,005 секунды | 1,004 секунды назад | через 0,99 секунды | через 1,999 секунды | 2,004 секунды назад | сейчас",
      "ru hour: в этот час | в этот час | в этот час | 0,005 часа назад | через 0,005 часа | через 0,995 часа | через 0,995 часа | через 1,005 часа | через 1,005 часа | 1,004 часа назад | через 0,99 часа | через 1,999 часа | 2,004 часа назад | в этот час",
      "ru day: сегодня | сегодня | сегодня | 0,005 дня назад | через 0,005 дня | завтра | завтра | завтра | завтра | вчера | через 0,99 дня | послезавтра | позавчера | сегодня",
      "ru year: в этом году | в этом году | в этом году | 0,005 года назад | через 0,005 года | в следующем году | в следующем году | в следующем году | в следующем году | в прошлом году | через 0,99 года | через 1,999 года | 2,004 года назад | в этом году",
      "de second: jetzt | jetzt | jetzt | vor 0,005 Sekunden | in 0,005 Sekunden | in 0,995 Sekunden | in 0,995 Sekunden | in 1,005 Sekunden | in 1,005 Sekunden | vor 1,004 Sekunden | in 0,99 Sekunden | in 1,999 Sekunden | vor 2,004 Sekunden | jetzt",
      "de hour: in dieser Stunde | in dieser Stunde | in dieser Stunde | vor 0,005 Stunden | in 0,005 Stunden | in 0,995 Stunden | in 0,995 Stunden | in 1,005 Stunden | in 1,005 Stunden | vor 1,004 Stunden | in 0,99 Stunden | in 1,999 Stunden | vor 2,004 Stunden | in dieser Stunde",
      "de day: heute | heute | heute | vor 0,005 Tagen | in 0,005 Tagen | morgen | morgen | morgen | morgen | gestern | in 0,99 Tagen | übermorgen | vorgestern | heute",
      "de year: dieses Jahr | dieses Jahr | dieses Jahr | vor 0,005 Jahren | in 0,005 Jahren | nächstes Jahr | nächstes Jahr | nächstes Jahr | nächstes Jahr | letztes Jahr | in 0,99 Jahren | in 1,999 Jahren | vor 2,004 Jahren | dieses Jahr",
      "fr second: maintenant | maintenant | maintenant | il y a 0,005 seconde | dans 0,005 seconde | dans 0,995 seconde | dans 0,995 seconde | dans 1,005 seconde | dans 1,005 seconde | il y a 1,004 seconde | dans 0,99 seconde | dans 1,999 seconde | il y a 2,004 secondes | maintenant",
      "fr hour: cette heure-ci | cette heure-ci | cette heure-ci | il y a 0,005 heure | dans 0,005 heure | dans 0,995 heure | dans 0,995 heure | dans 1,005 heure | dans 1,005 heure | il y a 1,004 heure | dans 0,99 heure | dans 1,999 heure | il y a 2,004 heures | cette heure-ci",
      "fr day: aujourd’hui | aujourd’hui | aujourd’hui | il y a 0,005 jour | dans 0,005 jour | demain | demain | demain | demain | hier | dans 0,99 jour | après-demain | avant-hier | aujourd’hui",
      "fr year: cette année | cette année | cette année | il y a 0,005 an | dans 0,005 an | l’année prochaine | l’année prochaine | l’année prochaine | l’année prochaine | l’année dernière | dans 0,99 an | dans 1,999 an | il y a 2,004 ans | cette année",
      "[{\"type\":\"literal\",\"value\":\"today\"}]",
    ]);
  }, 30_000);
});
