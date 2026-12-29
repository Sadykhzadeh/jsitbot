import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

async function run(code: string) {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(code);

  return result.ok ? JSON.parse(result.result) : result.error;
}

// The expected values are what Node 26.13 returns for the same program.
test("a comparison passes over the characters Node ignores, in every language", async () => {
  const result = await run("const ch = [\"\\u200d\", \"\\u200c\", \"\\u00ad\", \"\\u034f\", \"\\u2060\", \"\\ufeff\", \"\\ufe0f\", \"\\ufe00\", \"\\u200e\", \"\\u200f\", \"\\u202a\", \"\\u202e\", \"\\u2066\", \"\\u2069\", \"\\u200b\", \"\\u0001\", \"\\u007f\", \"\\u0640\", \"\\u{e0067}\"];\nconst out = [];\nfor (const l of [\"en\", \"de\", \"tr\", \"ru\", \"sv\", \"da\"]) for (const o of [undefined, { sensitivity: \"base\" }, { ignorePunctuation: true }]) out.push(ch.map((c) => new Intl.Collator(l, o).compare(\"a\" + c + \"a\", \"aa\")).join(\"\"));\nout.push([\"co\\u00adoperate\", \"\\u200fabc\", \"\\u2764\\ufe0f\", \"\ud83d\udc68\\u200d\ud83d\udc69\\u200d\ud83d\udc67\", \"\ud83c\udff3\\ufe0f\\u200d\ud83c\udf08\"].map((w) => w.localeCompare(w.replace(/[\\u00ad\\u200d\\u200f\\ufe0f]/g, \"\"))).join());\nout.push([[\"1\\u00ad2\", \"12\"], [\"1\\u00ad2\", \"3\"]].map(([a, b]) => a.localeCompare(b, \"en\", { numeric: true })).join());\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","0000000000000000000","-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1","-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1","-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1-1","0,0,0,0,0","-1,-1"]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("ignorePunctuation leaves out spaces, punctuation and the marks on them, not symbols and emoji", async () => {
  const result = await run("const out = [];\nfor (const c of [\"$\", \"+\", \"<\", \"=\", \"|\", \"~\", \"^\", \"`\", \"\u00a9\", \"\u2192\", \"\ud83d\ude00\", \"\u20ac\", \"-\", \"_\", \" \", \"!\", \"@\", \"#\", \"%\", \"&\", \"*\", \"\\\\\", \"\\t\", \"\\u00a0\", \"\u00ab\", \"\u00bf\", \"\u2014\", \"\u3002\"]) out.push((\"a\" + c + \"b\").localeCompare(\"ab\", \"en\", { ignorePunctuation: true }));\nfor (const [a, b] of [[\" \\u0301\", \"\"], [\"a-\\u0301b\", \"ab\"], [\"a \\u0301\", \"a\"], [\"a\\u0301-\", \"\u00e1\"], [\"\ud83d\ude00\", \"\"], [\"a+\", \"a-\"]]) out.push(a.localeCompare(b, \"en\", { ignorePunctuation: true }));\nreturn JSON.stringify(out);\n");

  expect(result).toEqual([-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("a mark with no letter before it decides only between strings that are otherwise the same", async () => {
  const result = await run("const out = [];\nconst w = [\"z\", \"\\u0301b\", \"b\", \"\\u0301a\", \"a\\u0301\", \"a\", \"\\u0308\", \"\\u0301\", \" \\u0301\", \" \", \"\", \"1\", \"\\u03011\", \"-\", \"A\", \"\\u0301A\"];\nfor (const l of [\"en\", \"sv\", \"tr\"]) out.push(w.slice().sort(new Intl.Collator(l).compare).map((x) => x.normalize(\"NFD\")));\nout.push([[\"\\u0301a\", \"a\"], [\"\\u0301\", \"\"], [\"\\u0301\", \" \"], [\"\\u0301a\", \"a\\u0301\"], [\"\\u0301b\", \"a\"]].map(([a, b]) => [\"base\", \"accent\", \"case\", \"variant\"].map((sensitivity) => a.localeCompare(b, \"en\", { sensitivity })).join()));\nreturn JSON.stringify(out);\n");

  expect(result).toEqual([["","́","̈"," "," ́","-","1","́1","a","A","á","́a","́A","b","́b","z"],["","́","̈"," "," ́","-","1","́1","a","A","á","́a","́A","b","́b","z"],["","́","̈"," "," ́","-","1","́1","a","A","á","́a","́A","b","́b","z"],["0,1,0,1","0,1,0,1","-1,-1,-1,-1","0,1,0,1","1,1,1,1"]]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("ignorePunctuation leaves out the marks of other scripts that follow a space or punctuation", async () => {
  const result = await run("const out = [];\nfor (const m of [\"\\u05b0\", \"\\u064e\", \"\\u093c\", \"\\u0e47\", \"\\u3099\", \"\\u0903\"]) {\n  for (const [a, b] of [[\"a-\" + m + \"b\", \"ab\"], [\"a \" + m, \"a\"], [m, \"\"]]) out.push(a.localeCompare(b, \"en\", { ignorePunctuation: true }));\n}\nout.push(\"a \\u093e\".localeCompare(\"a\", \"en\", { ignorePunctuation: true }));\nreturn JSON.stringify(out);\n");

  expect(result).toEqual([0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,1]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("a search tells the Arabic tatweel apart as an accent, and a sort passes over it", async () => {
  const result = await run("const out = [];\nfor (const l of [\"en\", \"de\", \"ru\"]) for (const [a, b] of [[\"\\u0640\", \"\"], [\"a\\u0640\", \"a\"], [\"a\\u0640b\", \"ab\"], [\"a\\u0640\", \"a\\u0301\"], [\"\\u0640a\", \"a\"], [\"a\\u0640\", \"b\"], [\"\\u0628\\u0640\\u0628\", \"\\u0628\\u0628\"]]) out.push([\"base\", \"accent\"].map((sensitivity) => a.localeCompare(b, l, { usage: \"search\", sensitivity })).join(), a.localeCompare(b, l));\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["0,1",0,"0,1",0,"0,1",0,"0,1",-1,"0,1",0,"-1,-1",-1,"0,1",0,"0,1",0,"0,1",0,"0,1",0,"0,1",-1,"0,1",0,"-1,-1",-1,"0,1",0,"0,1",0,"0,1",0,"0,1",0,"0,1",-1,"0,1",0,"-1,-1",-1,"0,1",0]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("an ignored character between a letter and a mark keeps them apart where the pair counts as another letter", async () => {
  const result = await run("const out = [];\nfor (const g of [\"\\u00ad\", \"\\u200d\", \"\\u0001\"]) {\n  for (const l of [\"tr\", \"az\"]) out.push([\"i\", \"\\u0130\", \"\\u0131\"].map((w) => (\"I\" + g + \"\\u0307\").localeCompare(w, l)).join());\n  for (const c of [\"a\", \"o\", \"u\"]) out.push((c + g + \"\\u0308\").localeCompare((c + \"\\u0308\").normalize(), \"de\", { usage: \"search\" }));\n}\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["-1,-1,1","-1,-1,1",-1,-1,-1,"-1,-1,1","-1,-1,1",-1,-1,-1,"-1,-1,1","-1,-1,1",-1,-1,-1]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("a Cyrillic short i written as two characters is the same letter as the one written as one", async () => {
  const result = await run("const out = [];\nfor (const l of [\"en\", \"sv\", \"fi\", \"da\"]) for (const [a, b] of [[\"\\u0438\\u0306\", \"\\u0439\"], [\"\\u0418\\u0306\", \"\\u0419\"], [\"\\u0438\\u0306\", \"\\u0438\\u044f\"], [\"\\u043c\\u043e\\u0438\\u0306\", \"\\u043c\\u043e\\u0439\"]]) out.push(a.localeCompare(b, l));\nreturn JSON.stringify(out);\n");

  expect(result).toEqual([0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0]);
}, 30_000);
