import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function run(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? String(result.result) : result.error;
}

// The order of the comparator's calls is the one Node 26.13 shows for the same script.
const calls = (list: string) => `const a = ${list};\nconst log = [];\na.sort((x, y) => {\n  log.push(x + ">" + y);\n  return x - y;\n});\nlog.join(" ");`;

describe("the calls a comparator sees while a short array is sorted", () => {
  test("an array of fewer than 8 elements is inserted one by one, without looking for a run first", async () => {
    expect(await run(calls("[3, 1, 2]"))).toBe("1>3 2>3 2>1");
    expect(await run(calls("[3, 2, 1]"))).toBe("2>3 1>3 1>2");
    expect(await run(calls("[1, 2, 3, 4]"))).toBe("2>1 3>2 4>2 4>3");
    expect(await run(calls("[2, 4, 1, 3]"))).toBe("4>2 1>4 1>2 3>2 3>4");
  }, 30_000);

  test("an array of 8 or more elements starts from the run it begins with", async () => {
    expect(await run(calls("[1, 2, 3, 4, 5, 6, 7, 8]"))).toBe("2>1 3>2 4>3 5>4 6>5 7>6 8>7");
  }, 30_000);

  test("toSorted looks for the run at any length", async () => {
    expect(await run(`const log = [];\n[3, 1, 2].toSorted((x, y) => {\n  log.push(x + ">" + y);\n  return x - y;\n});\nlog.join(" ");`)).toBe("1>3 2>1 2>3 2>1");
  }, 30_000);
});
