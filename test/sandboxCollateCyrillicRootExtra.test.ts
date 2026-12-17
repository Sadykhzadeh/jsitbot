import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Root collation of Cyrillic letters outside the Russian and Ukrainian alphabets, checked against node 24", () => {
  test("sorts the Serbian, Macedonian, Belarusian and Ukrainian letters in the root order as node does", async () => {
    const result = await sandbox.execute("const list = [\"ў\",\"ј\",\"љ\",\"њ\",\"ђ\",\"ћ\",\"џ\",\"ѓ\",\"ќ\",\"ѕ\",\"і\",\"ї\",\"є\",\"Ў\",\"Ј\",\"Љ\",\"Њ\",\"Ђ\",\"Ћ\",\"Џ\",\"Ѓ\",\"Ќ\",\"Ѕ\",\"І\",\"Ї\",\"Є\",\"й\",\"Й\",\"и\",\"у\",\"а\",\"я\",\"z\",\"a\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"de\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","z","а","ѓ","Ѓ","ђ","Ђ","є","Є","ѕ","Ѕ","и","і","І","ї","Ї","й","Й","ј","Ј","ќ","Ќ","љ","Љ","њ","Њ","ћ","Ћ","у","ў","Ў","џ","Џ","я"]);
  });

  test("sorts the Serbian, Macedonian, Belarusian and Ukrainian letters in Turkish as node does", async () => {
    const result = await sandbox.execute("const list = [\"ў\",\"ј\",\"љ\",\"њ\",\"ђ\",\"ћ\",\"џ\",\"ѓ\",\"ќ\",\"ѕ\",\"і\",\"ї\",\"є\",\"й\",\"и\",\"у\",\"а\",\"я\",\"z\",\"a\",\"ı\"]; return JSON.stringify(list.slice().sort((a, b) => a.localeCompare(b, \"tr\")));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["a","ı","z","а","ѓ","ђ","є","ѕ","и","і","ї","й","ј","ќ","љ","њ","ћ","у","ў","џ","я"]);
  });

  test("compares the extra Cyrillic letters with their base letters at each sensitivity as node does", async () => {
    const result = await sandbox.execute("const pairs = [[\"ѓ\",\"г\"],[\"ў\",\"у\"],[\"ќ\",\"к\"],[\"ђ\",\"д\"],[\"ђ\",\"е\"],[\"ѕ\",\"з\"],[\"ѕ\",\"и\"],[\"ј\",\"й\"],[\"љ\",\"л\"],[\"њ\",\"н\"],[\"ћ\",\"т\"],[\"џ\",\"ч\"],[\"й\",\"ї\"],[\"ї\",\"і\"],[\"є\",\"е\"],[\"й\",\"и\"]]; return JSON.stringify(pairs.map(([a, b]) => [a, b, ...[\"base\", \"accent\", \"variant\"].map((sensitivity) => new Intl.Collator(\"de\", { sensitivity }).compare(a, b))]));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([["ѓ","г",0,1,1],["ў","у",0,1,1],["ќ","к",0,1,1],["ђ","д",1,1,1],["ђ","е",-1,-1,-1],["ѕ","з",1,1,1],["ѕ","и",-1,-1,-1],["ј","й",1,1,1],["љ","л",1,1,1],["њ","н",1,1,1],["ћ","т",1,1,1],["џ","ч",1,1,1],["й","ї",1,1,1],["ї","і",0,1,1],["є","е",1,1,1],["й","и",1,1,1]]);
  });
});
