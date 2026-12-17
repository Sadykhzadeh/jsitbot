import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function run(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? String(result.result) : result.error;
}

// The order of the comparator's calls is the one Node 26.13 shows for the same script.
const calls = (method: string, list: string) => `const log = [];\nconst r = new Int32Array(${list}).${method}((x, y) => {\n  log.push(x + ">" + y);\n  return x - y;\n});\nlog.join(" ") + " = " + r.join();`;

describe("the calls a comparator sees while a typed array is sorted", () => {
  test("sort merges halves from the left", async () => {
    expect(await run(calls("sort", "[3, 1, 2]"))).toBe("1>2 3>1 3>2 = 1,2,3");
    expect(await run(calls("sort", "[1, 2, 3, 4]"))).toBe("1>2 3>4 1>3 2>3 = 1,2,3,4");
    expect(await run(calls("sort", "[5, 2, 8, 1, 9, 3, 7, 4, 6]"))).toBe("5>2 8>1 2>1 2>8 5>8 9>3 4>6 7>4 7>6 3>4 9>4 9>6 9>7 1>3 2>3 5>3 5>4 5>6 8>6 8>7 8>9 = 1,2,3,4,5,6,7,8,9");
  }, 30_000);

  test("toSorted makes the same calls and leaves the array alone", async () => {
    expect(await run(calls("toSorted", "[3, 1, 2]"))).toBe("1>2 3>1 3>2 = 1,2,3");
    expect(await run("const a = new Float32Array([3, 1, 2]);\nconst b = a.toSorted((x, y) => y - x);\na.join() + \" \" + b.join() + \" \" + b.constructor.name;")).toBe("3,1,2 3,2,1 Float32Array");
  }, 30_000);

  test("a comparator that throws leaves the array as it was", async () => {
    expect(await run("const a = new Uint8Array([3, 1, 2]);\ntry {\n  a.sort(() => {\n    throw new Error(\"stop\");\n  });\n} catch (e) {}\na.join();")).toBe("3,1,2");
  }, 30_000);
});
