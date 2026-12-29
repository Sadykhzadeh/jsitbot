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
