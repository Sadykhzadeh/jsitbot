import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

async function run(code: string) {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(code);

  return result.ok ? JSON.parse(result.result) : result.error;
}

// The expected values are what Node 26.13 returns for the same program.
test("Arabic words sort as Node sorts them, and their harakat are only accents", async () => {
  const result = await run("const words = \"\u0645\u064f\u062d\u064e\u0645\u064e\u0651\u062f \u0645\u062d\u0645\u062f \u0645\u062d\u0645\u0648\u062f \u0643\u0650\u062a\u064e\u0627\u0628 \u0643\u062a\u0627\u0628 \u0643\u064f\u062a\u064f\u0628 \u0643\u062a\u0628 \u0645\u062f\u0631\u0633\u0629 \u0645\u064e\u062f\u0652\u0631\u064e\u0633\u064e\u0629\u064c \u0623\u062d\u0645\u062f \u0627\u062d\u0645\u062f \u0625\u0633\u0644\u0627\u0645 \u0627\u0633\u0644\u0627\u0645 \u0622\u0645\u0646 \u0627\u0645\u0646 \u0633\u0624\u0627\u0644 \u0631\u0626\u064a\u0633 \u0634\u064a\u0621 \u0647\u062f\u0649 \u0647\u062f\u064a \u0639\u0644\u0649 \u0639\u0644\u064a \u0645\u0643\u062a\u0628\u0629 \u0645\u0643\u062a\u0628\u0647 \u0628\u0627\u0628 \u0628\u0629 \u0628\u062a \u067e\u062f\u0631 \u0686\u0627\u06cc \u0698\u0627\u0644\u0647 \u06af\u0644 \u06a9\u062a\u0627\u0628 \u0643\u0644 \u0621 \u0627\".split(\" \");\nconst pairs = [[\"\u0645\u064f\u062d\u064e\u0645\u064e\u0651\u062f\", \"\u0645\u062d\u0645\u062f\"], [\"\u0643\u064e\u062a\u064e\u0628\u064e\", \"\u0643\u062a\u0628\"], [\"\u0623\u062d\u0645\u062f\", \"\u0627\u062d\u0645\u062f\"], [\"\u0625\u0633\u0644\u0627\u0645\", \"\u0627\u0633\u0644\u0627\u0645\"], [\"\u0622\u0645\u0646\", \"\u0627\u0645\u0646\"], [\"\u0645\u064e\u062f\u0652\u0631\u064e\u0633\u064e\u0629\u064c\", \"\u0645\u062f\u0631\u0633\u0629\"], [\"\u0639\u0644\u0649\", \"\u0639\u0644\u064a\"], [\"\u0645\u0643\u062a\u0628\u0629\", \"\u0645\u0643\u062a\u0628\u0647\"], [\"\u06af\u0644\", \"\u0643\u0644\"], [\"\u0645\u064f\", \"\u0645\u064e\"], [\"\u0645\u064e\u0651\", \"\u0645\u064e\"]];\nconst out = [];\nfor (const l of [\"en\", \"ru\", \"tr\", \"sv\"]) out.push(words.slice().sort(new Intl.Collator(l).compare).join(\" \"));\nout.push(words.slice().sort((a, b) => a.localeCompare(b)).join(\" \"));\nfor (const sensitivity of [\"base\", \"accent\", \"case\", \"variant\"]) out.push(pairs.map(([a, b]) => a.localeCompare(b, \"en\", { sensitivity })).join());\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["ء آمن أحمد إسلام ا احمد اسلام امن باب بة بت پدر چای رئيس ژاله سؤال شيء على علي كتاب كِتَاب كتب كُتُب كل کتاب گل محمد مُحَمَّد محمود مدرسة مَدْرَسَةٌ مكتبة مكتبه هدى هدي","ء آمن أحمد إسلام ا احمد اسلام امن باب بة بت پدر چای رئيس ژاله سؤال شيء على علي كتاب كِتَاب كتب كُتُب كل کتاب گل محمد مُحَمَّد محمود مدرسة مَدْرَسَةٌ مكتبة مكتبه هدى هدي","ء آمن أحمد إسلام ا احمد اسلام امن باب بة بت پدر چای رئيس ژاله سؤال شيء على علي كتاب كِتَاب كتب كُتُب كل کتاب گل محمد مُحَمَّد محمود مدرسة مَدْرَسَةٌ مكتبة مكتبه هدى هدي","ء آمن أحمد إسلام ا احمد اسلام امن باب بة بت پدر چای رئيس ژاله سؤال شيء على علي كتاب كِتَاب كتب كُتُب كل کتاب گل محمد مُحَمَّد محمود مدرسة مَدْرَسَةٌ مكتبة مكتبه هدى هدي","ء آمن أحمد إسلام ا احمد اسلام امن باب بة بت پدر چای رئيس ژاله سؤال شيء على علي كتاب كِتَاب كتب كُتُب كل کتاب گل محمد مُحَمَّد محمود مدرسة مَدْرَسَةٌ مكتبة مكتبه هدى هدي","0,0,-1,-1,-1,0,-1,-1,1,0,0","1,1,-1,-1,-1,1,-1,-1,1,1,1","0,0,-1,-1,-1,0,-1,-1,1,0,0","1,1,-1,-1,-1,1,-1,-1,1,1,1"]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("Hebrew words sort as Node sorts them, and their points are only accents", async () => {
  const result = await run("const words = \"\u05e9\u05dc\u05d5\u05dd \u05e9\u05b8\u05c1\u05dc\u05d5\u05b9\u05dd \u05e9\u05dc\u05dd \u05de\u05dc\u05da \u05de\u05b6\u05dc\u05b6\u05da\u05b0 \u05de\u05dc\u05db\u05d4 \u05e1\u05e4\u05e8 \u05e1\u05b5\u05e4\u05b6\u05e8 \u05e1\u05e4\u05e8\u05d9\u05dd \u05d0\u05d3\u05dd \u05d0\u05b8\u05d3\u05b8\u05dd \u05d0\u05e8\u05e5 \u05d0\u05b6\u05e8\u05b6\u05e5 \u05db\u05e1\u05e3 \u05d1\u05d9\u05ea \u05d1\u05b7\u05bc\u05d9\u05b4\u05ea \u05d1\u05ea \u05e9\u05de\u05e9 \u05e9\u05b6\u05c1\u05de\u05b6\u05e9\u05c1 \u05e9\u05c2\u05de\u05d7 \u05e9\u05c1\u05de\u05d7 \u05d3\u05e8\u05da \u05d3\u05e8\u05db\u05d9\u05dd \u05e2\u05e5 \u05e2\u05e6\u05d9\u05dd \u05d0\u05e3 \u05d0\u05e4\u05d4 \u05d9\u05dd \u05d9\u05de\u05d9\u05dd \u05db \u05da \u05de \u05dd\".split(\" \");\nconst pairs = [[\"\u05e9\u05b8\u05c1\u05dc\u05d5\u05b9\u05dd\", \"\u05e9\u05dc\u05d5\u05dd\"], [\"\u05de\u05b6\u05dc\u05b6\u05da\u05b0\", \"\u05de\u05dc\u05da\"], [\"\u05e9\u05c2\", \"\u05e9\u05c1\"], [\"\u05d1\u05b7\u05bc\", \"\u05d1\u05b7\"], [\"\u05da\", \"\u05db\"], [\"\u05dd\", \"\u05de\"], [\"\u05e1\u05b5\u05e4\u05b6\u05e8\", \"\u05e1\u05e4\u05e8\"], [\"\u05e7\u05b8\", \"\u05e7\u05b7\"]];\nconst out = [];\nfor (const l of [\"en\", \"ru\", \"tr\", \"sv\"]) out.push(words.slice().sort(new Intl.Collator(l).compare).join(\" \"));\nout.push(words.slice().sort((a, b) => a.localeCompare(b)).join(\" \"));\nfor (const sensitivity of [\"base\", \"accent\", \"case\", \"variant\"]) out.push(pairs.map(([a, b]) => a.localeCompare(b, \"en\", { sensitivity })).join());\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["אדם אָדָם אף אפה ארץ אֶרֶץ בית בַּיִת בת דרך דרכים ים ימים כ ך כסף מ ם מלך מֶלֶךְ מלכה ספר סֵפֶר ספרים עץ עצים שלום שָׁלוֹם שלם שׂמח שׁמח שמש שֶׁמֶשׁ","אדם אָדָם אף אפה ארץ אֶרֶץ בית בַּיִת בת דרך דרכים ים ימים כ ך כסף מ ם מלך מֶלֶךְ מלכה ספר סֵפֶר ספרים עץ עצים שלום שָׁלוֹם שלם שׂמח שׁמח שמש שֶׁמֶשׁ","אדם אָדָם אף אפה ארץ אֶרֶץ בית בַּיִת בת דרך דרכים ים ימים כ ך כסף מ ם מלך מֶלֶךְ מלכה ספר סֵפֶר ספרים עץ עצים שלום שָׁלוֹם שלם שׂמח שׁמח שמש שֶׁמֶשׁ","אדם אָדָם אף אפה ארץ אֶרֶץ בית בַּיִת בת דרך דרכים ים ימים כ ך כסף מ ם מלך מֶלֶךְ מלכה ספר סֵפֶר ספרים עץ עצים שלום שָׁלוֹם שלם שׂמח שׁמח שמש שֶׁמֶשׁ","אדם אָדָם אף אפה ארץ אֶרֶץ בית בַּיִת בת דרך דרכים ים ימים כ ך כסף מ ם מלך מֶלֶךְ מלכה ספר סֵפֶר ספרים עץ עצים שלום שָׁלוֹם שלם שׂמח שׁמח שמש שֶׁמֶשׁ","0,0,0,0,0,0,0,0","1,1,-1,1,0,0,1,1","0,0,0,0,0,0,0,0","1,1,-1,1,1,1,1,1"]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("Japanese words sort as Node sorts them, with hiragana and katakana as one letter and the dakuten an accent", async () => {
  const result = await run("const words = \"\u304b\u304d \u304c\u304d \u304b\u304e \u304b\u304e\u3042\u306a \u306f\u306f \u306f\u3070 \u3071\u3071 \u30d1\u30d1 \u30cf\u30cf \u3070\u3070 \u3055\u304f\u3089 \u30b5\u30af\u30e9 \u3056\u304f\u3089 \u304d\u3063\u3066 \u304d\u3064\u3066 \u30ad\u30c3\u30c6 \u3057\u3087\u3046 \u3057\u3088\u3046 \u30b7\u30e7\u30fc \u30b7\u30e7\u30a6 \u30b3\u30fc\u30d2\u30fc \u3053\u3046\u3072\u3044 \u30d3\u30fc\u30eb \u30d3\u30eb \u3072\u308b \u3073\u308b \u3074\u308b \u3094 \u30f4 \u30a6 \u3046 \u3090 \u3091 \u3092 \u3093 \u3041 \u3042 \u30a1 \u30a2 \u3063 \u3064 \u3083 \u3084 \u3095 \u304b \u3096 \u3051 \u3053\u309d \u3053\u3054 \u30f7 \u308f \u3068\u3046\u304d\u3087\u3046 \u30c8\u30a6\u30ad\u30e7\u30a6 \u3069\u3046\u3076\u3064 \u30ab\u30fc \u30ab\u30a2 \u6f22\u5b57\".split(\" \");\nconst pairs = [[\"\u304c\", \"\u304b\"], [\"\u3071\", \"\u306f\"], [\"\u304c\", \"\u304b\u3099\"], [\"\u3071\", \"\u306f\u309a\"], [\"\u30f4\", \"\u30a6\"], [\"\u3042\", \"\u30a2\"], [\"\u3041\", \"\u3042\"], [\"\u3063\", \"\u3064\"], [\"\u30a1\", \"\u3042\"], [\"\u3055\u304f\u3089\", \"\u30b5\u30af\u30e9\"], [\"\u304d\u3063\u3066\", \"\u304d\u3064\u3066\"], [\"\u3070\", \"\u3071\"]];\nconst out = [];\nfor (const l of [\"en\", \"ru\", \"tr\", \"sv\"]) out.push(words.slice().sort(new Intl.Collator(l).compare).join(\" \"));\nout.push(words.slice().sort((a, b) => a.localeCompare(b)).join(\" \"));\nfor (const sensitivity of [\"base\", \"accent\", \"case\", \"variant\"]) out.push(pairs.map(([a, b]) => a.localeCompare(b, \"en\", { sensitivity })).join());\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["ぁ あ ァ ア う ウ ゔ ヴ ゕ か カー カア かき かぎ がき かぎあな きって きつて キッテ ゖ け こゝ コーヒー こうひい こご さくら サクラ ざくら ショー しょう しよう ショウ っ つ とうきょう トウキョウ どうぶつ はは ハハ はば ばば ぱぱ パパ ビール ひる びる ビル ぴる ゃ や わ ヷ ゐ ゑ を ん 漢字","ぁ あ ァ ア う ウ ゔ ヴ ゕ か カー カア かき かぎ がき かぎあな きって きつて キッテ ゖ け こゝ コーヒー こうひい こご さくら サクラ ざくら ショー しょう しよう ショウ っ つ とうきょう トウキョウ どうぶつ はは ハハ はば ばば ぱぱ パパ ビール ひる びる ビル ぴる ゃ や わ ヷ ゐ ゑ を ん 漢字","ぁ あ ァ ア う ウ ゔ ヴ ゕ か カー カア かき かぎ がき かぎあな きって きつて キッテ ゖ け こゝ コーヒー こうひい こご さくら サクラ ざくら ショー しょう しよう ショウ っ つ とうきょう トウキョウ どうぶつ はは ハハ はば ばば ぱぱ パパ ビール ひる びる ビル ぴる ゃ や わ ヷ ゐ ゑ を ん 漢字","ぁ あ ァ ア う ウ ゔ ヴ ゕ か カー カア かき かぎ がき かぎあな きって きつて キッテ ゖ け こゝ コーヒー こうひい こご さくら サクラ ざくら ショー しょう しよう ショウ っ つ とうきょう トウキョウ どうぶつ はは ハハ はば ばば ぱぱ パパ ビール ひる びる ビル ぴる ゃ や わ ヷ ゐ ゑ を ん 漢字","ぁ あ ァ ア う ウ ゔ ヴ ゕ か カー カア かき かぎ がき かぎあな きって きつて キッテ ゖ け こゝ コーヒー こうひい こご さくら サクラ ざくら ショー しょう しよう ショウ っ つ とうきょう トウキョウ どうぶつ はは ハハ はば ばば ぱぱ パパ ビール ひる びる ビル ぴる ゃ や わ ヷ ゐ ゑ を ん 漢字","0,0,0,0,0,0,0,0,0,0,0,0","1,1,0,0,1,0,0,0,0,0,0,-1","0,0,0,0,0,0,-1,-1,-1,0,-1,0","1,1,0,0,1,-1,-1,-1,1,-1,-1,-1"]);
}, 30_000);

// The expected values are what Node 26.13 returns for the same program.
test("Hindi words sort as Node sorts them, with the nukta and the nasal marks as accents and the vowel signs after the letters", async () => {
  const result = await run("const words = \"\u0915\u092e\u0932 \u0915\u092e\u0932\u093e \u0915\u093e\u092e \u0915\u092e \u0915\u0915 \u0915\u093e \u0915\u093f \u0915\u0940 \u0915\u0941 \u0915\u0942 \u0915\u0947 \u0915\u0948 \u0915\u094b \u0915\u094c \u0915\u0902 \u0915\u0903 \u0915 \u0915\u094d \u0915\u093c \u0916 \u0916\u093e \u0916\u093c \u091c\u093c\u0930\u093e \u091c\u0930\u093e \u092b\u093c\u0932 \u092b\u0932 \u0939\u093f\u0928\u094d\u0926\u0940 \u0939\u093f\u0902\u0926\u0940 \u0939\u093f\u0928\u094d\u0926\u0941 \u092a\u0922\u093c\u0928\u093e \u092a\u0922\u0928\u093e \u091a\u093e\u0901\u0926 \u091a\u093e\u0902\u0926 \u091a\u0926 \u0928\u092e\u0938\u094d\u0924\u0947 \u0928\u092e\u0915 \u092d\u093e\u0930\u0924 \u092d\u093e\u0937\u093e \u0905\u0902 \u0905\u0903 \u0905 \u0906 \u0907 \u0908 \u090b \u090f \u0910 \u0913 \u0914 \u0921\u093c \u0921 \u0922\u093c \u0922\".split(\" \");\nconst pairs = [[\"\u0915\u093c\", \"\u0915\"], [\"\u091c\u093c\u0930\u093e\", \"\u091c\u0930\u093e\"], [\"\u091a\u093e\u0901\u0926\", \"\u091a\u093e\u0902\u0926\"], [\"\u0915\u0902\", \"\u0915\"], [\"\u0915\u0903\", \"\u0915\"], [\"\u0915\u094d\", \"\u0915\"], [\"\u0915\u093e\", \"\u0915\"], [\"\u0939\u093f\u0928\u094d\u0926\u0940\", \"\u0939\u093f\u0902\u0926\u0940\"], [\"\u0915\u093c\", \"\u0958\"]];\nconst out = [];\nfor (const l of [\"en\", \"ru\", \"tr\", \"sv\"]) out.push(words.slice().sort(new Intl.Collator(l).compare).join(\" \"));\nout.push(words.slice().sort((a, b) => a.localeCompare(b)).join(\" \"));\nfor (const sensitivity of [\"base\", \"accent\", \"case\", \"variant\"]) out.push(pairs.map(([a, b]) => a.localeCompare(b, \"en\", { sensitivity })).join());\nreturn JSON.stringify(out);\n");

  expect(result).toEqual(["अ अं अः आ इ ई ऋ ए ऐ ओ औ क क़ कं कः कक कम कमल कमला का काम कि की कु कू के कै को कौ क् ख ख़ खा चद चाँद चांद जरा ज़रा ड ड़ ढ ढ़ नमक नमस्ते पढना पढ़ना फल फ़ल भारत भाषा हिंदी हिन्दी हिन्दु","अ अं अः आ इ ई ऋ ए ऐ ओ औ क क़ कं कः कक कम कमल कमला का काम कि की कु कू के कै को कौ क् ख ख़ खा चद चाँद चांद जरा ज़रा ड ड़ ढ ढ़ नमक नमस्ते पढना पढ़ना फल फ़ल भारत भाषा हिंदी हिन्दी हिन्दु","अ अं अः आ इ ई ऋ ए ऐ ओ औ क क़ कं कः कक कम कमल कमला का काम कि की कु कू के कै को कौ क् ख ख़ खा चद चाँद चांद जरा ज़रा ड ड़ ढ ढ़ नमक नमस्ते पढना पढ़ना फल फ़ल भारत भाषा हिंदी हिन्दी हिन्दु","अ अं अः आ इ ई ऋ ए ऐ ओ औ क क़ कं कः कक कम कमल कमला का काम कि की कु कू के कै को कौ क् ख ख़ खा चद चाँद चांद जरा ज़रा ड ड़ ढ ढ़ नमक नमस्ते पढना पढ़ना फल फ़ल भारत भाषा हिंदी हिन्दी हिन्दु","अ अं अः आ इ ई ऋ ए ऐ ओ औ क क़ कं कः कक कम कमल कमला का काम कि की कु कू के कै को कौ क् ख ख़ खा चद चाँद चांद जरा ज़रा ड ड़ ढ ढ़ नमक नमस्ते पढना पढ़ना फल फ़ल भारत भाषा हिंदी हिन्दी हिन्दु","0,0,0,0,0,1,1,1,0","1,1,-1,1,1,1,1,1,0","0,0,0,0,0,1,1,1,0","1,1,-1,1,1,1,1,1,0"]);
}, 30_000);

test("a case put first decides between a small and a full kana, and marks of one rank do not end the comparison", async () => {
  const result = await run(`return JSON.stringify([
    "\\u3041".localeCompare("\\u30a2"),
    "\\u3041".localeCompare("\\u30a2", "en", { caseFirst: "upper" }),
    "\\u30a1".localeCompare("\\u3042", "en", { caseFirst: "lower" }),
    "\\u05e9\\u05c7".localeCompare("\\u05e9\\u05b8\\u05c7"),
  ]);`);

  expect(result).toEqual([-1, 1, -1, -1]);
}, 30_000);

// U+FB1D is a yod with a hiriq written as one character, just below the rest of its block.
test("a text whose only Hebrew is the one-character yod with hiriq has its point as an accent", async () => {
  const result = await run(`return JSON.stringify([
    "\\uFB1Db".localeCompare("\\uFB1Da\\u05D0"),
    "\\uFB1D".localeCompare("\\u05D9", undefined, { sensitivity: "base" }),
  ]);`);

  expect(result).toEqual([1, 0]);
}, 30_000);

test("a part first needed with the stack nearly full says the stack is full, and loads once there is room", async () => {
  const result = await run(`"a".localeCompare("b");
    const names = new Set();
    let order;
    const down = () => {
      try { down(); } catch {}
      if (order === undefined) {
        try { order = ["\\u30ab", "\\u304c"].sort((a, b) => a.localeCompare(b, "sv", { usage: "sort" })); }
        catch (error) { names.add(error.name + ": " + error.message); }
      }
    };
    down();
    return JSON.stringify([[...names], order]);`);

  expect(result).toEqual([["RangeError: stack overflow"], ["カ", "が"]]);
}, 30_000);
