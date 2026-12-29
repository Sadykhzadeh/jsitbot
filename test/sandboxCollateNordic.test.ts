import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const program = "const words = [\"a\",\"A\",\"aa\",\"Aa\",\"AA\",\"aA\",\"å\",\"Å\",\"ab\",\"az\",\"aåz\",\"aaz\",\"aá\",\"æ\",\"Æ\",\"ø\",\"Ø\",\"ä\",\"Ä\",\"ö\",\"Ö\",\"ő\",\"œ\",\"ô\",\"ę\",\"y\",\"Y\",\"ü\",\"Ü\",\"ű\",\"ya\",\"üa\",\"yb\",\"z\",\"zz\",\"þ\",\"Þ\",\"th\",\"tha\",\"thz\",\"ti\",\"tg\",\"u\",\"v\",\"V\",\"va\",\"w\",\"W\",\"wa\",\"vb\",\"d\",\"đ\",\"ð\",\"da\",\"ðz\",\"ǻ\",\"ǽ\",\"ǿ\",\"ǟ\",\"o\",\"ó\",\"ŋ\",\"n\",\"nz\",\"t\",\"ŧ\",\"e\",\"é\",\"s\",\"ß\",\"ss\",\"ÿ\"];\nconst out = [];\nfor (const l of [\"sv\", \"fi\", \"da\", \"nb\", \"nn\", \"no\"]) {\n  const list = l === \"fi\" ? words.concat([\"ʒ\", \"ǯ\", \"ǥ\", \"g\", \"gz\"]) : words;\n  for (const o of [undefined, { caseFirst: \"upper\" }, { caseFirst: \"lower\" }, { usage: \"search\" }]) {\n    const c = new Intl.Collator(l, o);\n    out.push(list.slice().sort(c.compare).join(\" \"));\n  }\n  const nfd = list.map((x) => x.normalize(\"NFD\")).sort(new Intl.Collator(l).compare).join(\" \");\n  out.push(String(nfd.normalize(\"NFC\") === out[out.length - 4].normalize(\"NFC\")));\n  out.push([\"sensitivity\", \"base\", \"accent\", \"case\"].slice(1).map((s) => [[\"å\", \"aa\"], [\"ü\", \"y\"], [\"ö\", \"ø\"], [\"th\", \"þ\"], [\"Å\", \"aa\"], [\"ä\", \"æ\"]].map(([a, b]) => a.localeCompare(b, l, { sensitivity: s })).join()).join(\" \"));\n  const r = new Intl.Collator(l).resolvedOptions();\n  out.push(r.locale + \" \" + r.caseFirst + \" \" + new Intl.Collator(l, { usage: \"search\" }).resolvedOptions().caseFirst);\n}\nreturn out;\n";

// What Node 26 returns for the same program: for each of sv, fi, da, nb, nn and no, the order of the
// words by default, with each case first and in a search, whether decomposed text sorts the same,
// the comparisons at each sensitivity and what the collator says of itself.
const expected = [
  "a A aa aA Aa AA aá aaz ab az aåz d đ ð da ðz e é n nz ŋ o ó s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz å Å ǻ ä Ä ǟ æ Æ ǽ ę ö Ö ø Ø ǿ ő œ ô",
  "A a AA Aa aA aa aá aaz ab az aåz d đ ð da ðz e é n nz ŋ o ó s ss ß t tg Þ th þ tha thz ti ŧ u V v va vb W w wa Y y ÿ Ü ü ű ya üa yb z zz Å å ǻ Ä ä ǟ Æ æ ǽ ę Ö ö Ø ø ǿ ő œ ô",
  "a A aa aA Aa AA aá aaz ab az aåz d đ ð da ðz e é n nz ŋ o ó s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz å Å ǻ ä Ä ǟ æ Æ ǽ ę ö Ö ø Ø ǿ ő œ ô",
  "a A aa aA Aa AA aá aaz ab az aåz d đ ð da ðz e é n nz ŋ o ó s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz å Å ǻ ä Ä ǟ æ Æ ǽ ę ö Ö ø Ø ǿ ő œ ô",
  "true",
  "1,0,0,0,1,0 1,1,-1,0,1,-1 1,0,0,0,1,0",
  "sv false false",
  "a A aa aA Aa AA aá aaz ab az aåz d đ ð da ðz e é ę g ǥ gz n ŋ nz o ó ô ő œ s ss ß t ŧ tg th tha thz ti u ű v V va vb w W wa y Y ÿ ü Ü ya üa yb z ʒ ǯ zz þ Þ å Å ǻ ä Ä ǟ æ Æ ǽ ö Ö ø Ø ǿ",
  "A a AA Aa aA aa aá aaz ab az aåz d đ ð da ðz e é ę g ǥ gz n ŋ nz o ó ô ő œ s ss ß t ŧ tg th tha thz ti u ű V v va vb W w wa Y y ÿ Ü ü ya üa yb z ʒ ǯ zz Þ þ Å å ǻ Ä ä ǟ Æ æ ǽ Ö ö Ø ø ǿ",
  "a A aa aA Aa AA aá aaz ab az aåz d đ ð da ðz e é ę g ǥ gz n ŋ nz o ó ô ő œ s ss ß t ŧ tg th tha thz ti u ű v V va vb w W wa y Y ÿ ü Ü ya üa yb z ʒ ǯ zz þ Þ å Å ǻ ä Ä ǟ æ Æ ǽ ö Ö ø Ø ǿ",
  "a A aa aA Aa AA aá aaz ab az aåz d đ ð da ðz e é ę g ǥ gz n ŋ nz o ó ô ő œ s ss ß t ŧ tg th tha thz ti u ű v V va vb w W wa y Y ÿ ü Ü ya üa yb z ʒ ǯ zz þ Þ å Å ǻ ä Ä ǟ æ Æ ǽ ö Ö ø Ø ǿ",
  "true",
  "1,0,0,-1,1,0 1,1,-1,-1,1,-1 1,0,0,-1,1,0",
  "fi false false",
  "A a aA ab az d đ ð da ðz e é ę n nz ŋ o ó ô œ s ss ß t tg Þ th þ tha thz ti ŧ u V v va vb W w wa Y y ÿ Ü ü ű ya üa yb z zz Æ æ ǽ Ä ä ǟ Ø ø ǿ Ö ö ő Å AA Aa å aa ǻ aá aaz aåz",
  "A a aA ab az d đ ð da ðz e é ę n nz ŋ o ó ô œ s ss ß t tg Þ th þ tha thz ti ŧ u V v va vb W w wa Y y ÿ Ü ü ű ya üa yb z zz Æ æ ǽ Ä ä ǟ Ø ø ǿ Ö ö ő Å AA Aa å aa ǻ aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é ę n nz ŋ o ó ô œ s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ø Ø ǿ ö Ö ő å aa Aa Å AA ǻ aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é ę n nz ŋ o ó ô œ s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ø Ø ǿ ö Ö ő å Å aa Aa AA ǻ aá aaz aåz",
  "true",
  "0,0,0,0,0,0 0,1,1,0,0,1 0,0,0,0,-1,0",
  "da upper false",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "A a aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg Þ th þ tha thz ti ŧ u V v va vb W w wa Y y ÿ Ü ü ű ya üa yb z zz Æ æ ǽ Ä ä ǟ ę Ø ø ǿ Ö ö ő œ Å å ǻ AA Aa aa aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "true",
  "0,0,0,0,0,0 -1,1,1,0,-1,1 0,0,0,0,1,0",
  "nb false false",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "A a aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg Þ th þ tha thz ti ŧ u V v va vb W w wa Y y ÿ Ü ü ű ya üa yb z zz Æ æ ǽ Ä ä ǟ ę Ø ø ǿ Ö ö ő œ Å å ǻ AA Aa aa aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "true",
  "0,0,0,0,0,0 -1,1,1,0,-1,1 0,0,0,0,1,0",
  "nn false false",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "A a aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg Þ th þ tha thz ti ŧ u V v va vb W w wa Y y ÿ Ü ü ű ya üa yb z zz Æ æ ǽ Ä ä ǟ ę Ø ø ǿ Ö ö ő œ Å å ǻ AA Aa aa aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "a A aA ab az d đ ð da ðz e é n nz ŋ o ó ô s ss ß t tg th þ Þ tha thz ti ŧ u v V va vb w W wa y Y ÿ ü Ü ű ya üa yb z zz æ Æ ǽ ä Ä ǟ ę ø Ø ǿ ö Ö ő œ å Å ǻ aa Aa AA aá aaz aåz",
  "true",
  "0,0,0,0,0,0 -1,1,1,0,-1,1 0,0,0,0,1,0",
  "no false false",
];

test("Swedish, Finnish, Danish and Norwegian sort as Node sorts them", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 30_000, maxResultLength: 100_000 }).execute(`${program}`.replace("return out;", "return JSON.stringify(out);"));

  expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(expected);
}, 60_000);

async function run(code: string) {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(code);

  return result.ok ? JSON.parse(result.result) : result.error;
}

test("the letters of a Nordic language follow every letter of the Latin alphabet, and come before Greek", async () => {
  const result = await run(`return JSON.stringify(["sv", "nb", "da"].map((l) => ["α", "ö", "å", "ʼ", "z", "æ", "ʒ", "ø"].sort(new Intl.Collator(l).compare).join(" ")));`);

  expect(result).toEqual(["z ʒ ʼ å æ ö ø α", "z ʒ ʼ æ ø ö å α", "z ʒ ʼ æ ø ö å α"]);
}, 30_000);

test("a fullwidth or mathematical letter is not part of a Nordic letter", async () => {
  const result = await run(`return JSON.stringify(["sv", "fi", "da", "nb"].map((l) => ["ａ\\u0308", "Ａ\\u030a", "𝐀\\u0308", "ｏ\\u0308", "ａa", "ＡÅ", "aａ"].map((w) => w.localeCompare("z", l)).join()));`);

  expect(result).toEqual(["-1,-1,-1,-1,-1,-1,-1", "-1,-1,-1,-1,-1,-1,-1", "-1,-1,-1,-1,-1,-1,-1", "-1,-1,-1,-1,-1,-1,-1"]);
}, 30_000);

test("a Nordic letter is found when another mark sits between its letter and its mark", async () => {
  const result = await run(`return JSON.stringify(["sv", "fi", "da", "nb"].map((l) => ["ộ", "ǫ\\u0308", "ơ\\u0308", "ọ\\u0308", "a\\u0323\\u030a", "ậ", "ặ", "a\\u0323\\u0301\\u030a"].map((w) => w.localeCompare("z", l)).join()));`);

  expect(result).toEqual(["1,1,1,1,1,-1,-1,-1", "-1,1,1,1,1,-1,-1,-1", "-1,1,1,1,1,-1,-1,-1", "-1,1,1,1,1,-1,-1,-1"]);
}, 30_000);

test("a collator of Norwegian Bokmål of Norway keeps its region, as Node reports it", async () => {
  const result = await run(`return JSON.stringify(["nb-NO", "nb-NO-u-kf-upper", "nb", "nn-NO", "no-NO", "nb-SJ", "da-DK", "sv-FI"].map((l) => new Intl.Collator(l).resolvedOptions().locale));`);

  expect(result).toEqual(["nb-NO", "nb-NO-u-kf-upper", "nb", "nn", "no", "nb", "da", "sv"]);
}, 30_000);
