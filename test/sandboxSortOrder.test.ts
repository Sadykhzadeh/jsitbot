import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each row is a program and what JSON.stringify made of its value in Node 26.13.0. The
// comparators do not give a consistent order, so the result shows how the sort is done.
const CASES: Array<[string, string]> = [
  ["[5, 3, 8].sort((a, b) => a < b)", "[5,3,8]"],
  ["[5, 3, 8].sort((a, b) => a > b)", "[5,3,8]"],
  ["[3, 1, 2].sort((a, b) => a > b)", "[3,1,2]"],
  ["[10, 9, 8, 1, 2, 100].sort((a, b) => a > b)", "[10,9,8,1,2,100]"],
  ["[10, 9, 8, 1, 2, 100].sort((a, b) => a < b)", "[10,9,8,1,2,100]"],
  ["[5, 1, 4].sort(() => 0)", "[5,1,4]"],
  ["[5, 1, 4].sort(() => -1)", "[4,1,5]"],
  ["[5, 1, 4].sort(() => 1)", "[5,1,4]"],
  ["[1, 2, 3, 4, 5, 6, 7].sort(() => -1)", "[7,6,5,4,3,2,1]"],
  ["[1, 2, 3, 4, 5, 6, 7].sort(() => 1)", "[1,2,3,4,5,6,7]"],
  ["[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].sort((a, b) => b > a)", "[1,2,3,4,5,6,7,8,9,10]"],
  ["[4, 2, 7, 1, 9, 3, 8, 6, 5].sort((a, b) => a > b)", "[4,2,7,1,9,3,8,6,5]"],
  ["[4, 2, 7, 1, 9, 3, 8, 6, 5].sort((a, b) => b > a ? 1 : -1)", "[9,8,7,6,5,4,3,2,1]"],
  ["[4, 2, 7, 1, 9, 3, 8, 6, 5].sort((a, b) => a < b ? -1 : 0)", "[1,2,3,4,5,6,7,8,9]"],
  ["[4, 2, 7, 1, 9, 3, 8, 6, 5].sort((a, b) => a > b ? 1 : 0)", "[4,2,7,1,9,3,8,6,5]"],
  ["[3, undefined, 1, , 2].sort((a, b) => a > b)", "[3,1,2,null,null]"],
  ["[3, undefined, 1, , 2].sort((a, b) => b - a)", "[3,2,1,null,null]"],
  ["[\"b\", \"a\", \"c\", \"d\"].sort((a, b) => a > b)", "[\"b\",\"a\",\"c\",\"d\"]"],
  ["[\"b\", \"a\", \"c\", \"d\"].sort((a, b) => a < b)", "[\"b\",\"a\",\"c\",\"d\"]"],
  ["[{ k: 2 }, { k: 1 }, { k: 3 }, { k: 1 }].sort((a, b) => a.k > b.k).map((o) => o.k)", "[2,1,3,1]"],
  ["[3, 1, 2].sort((a, b) => NaN)", "[3,1,2]"],
  ["[3, 1, 2].sort((a, b) => \"x\")", "[3,1,2]"],
  ["[3, 1, 2].sort((a, b) => undefined)", "[3,1,2]"],
  ["[3, 1, 2, 5, 4].sort((a, b) => (a > b ? true : false))", "[3,1,2,5,4]"],
  ["[3, 1, 2].toSorted((a, b) => a > b)", "[3,1,2]"],
  ["Array.from({ length: 30 }, (_, i) => (i * 7) % 11).sort((a, b) => a > b)", "[0,7,3,10,6,2,9,5,1,8,4,0,7,3,10,6,2,9,5,1,8,4,0,7,3,10,6,2,9,5]"],
  ["Array.from({ length: 30 }, (_, i) => (i * 7) % 11).sort((a, b) => a < b)", "[0,7,3,10,6,2,9,5,1,8,4,0,7,3,10,6,2,9,5,1,8,4,0,7,3,10,6,2,9,5]"],
  ["Array.from({ length: 63 }, (_, i) => (i * 37) % 17).sort((a, b) => b > a)", "[0,3,6,9,12,15,1,4,7,10,13,16,2,5,8,11,14,0,3,6,9,12,15,1,4,7,10,13,16,2,5,8,11,14,0,3,6,9,12,15,1,4,7,10,13,16,2,5,8,11,14,0,3,6,9,12,15,1,4,7,10,13,16]"],
  ["Array.from({ length: 40 }, (_, i) => 40 - i).sort((a, b) => a > b)", "[40,39,38,37,36,35,34,33,32,31,30,29,28,27,26,25,24,23,22,21,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1]"],
  ["Array.from({ length: 40 }, (_, i) => i).sort((a, b) => a < b)", "[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39]"],
  ["(() => { const calls = []; [3, 1, 2, 5, 4].sort((a, b) => { calls.push(a + \">\" + b); return a - b; }); return calls.join(\" \") })()", "\"1>3 2>3 2>1 5>2 5>3 4>3 4>5\""],
  ["(() => { const calls = []; [1, 2, 3, 4].sort((a, b) => { calls.push(a + \">\" + b); return b - a; }); return calls.join(\" \") })()", "\"2>1 3>1 3>2 4>2 4>3\""],
  ["(() => { const calls = []; [5, 4, 3, 2, 1].sort((a, b) => { calls.push(a + \">\" + b); return a - b; }); return calls.join(\" \") })()", "\"4>5 3>5 3>4 2>4 2>3 1>4 1>3 1>2\""],
];

describe("Array.prototype.sort with a comparator", () => {
  for (const [code, expected] of CASES) {
    test(code.length > 70 ? code.slice(0, 67) + "..." : code, async () => {
      const result = await sandbox.execute(`console.log(JSON.stringify(${code}))`);
      expect(result.logs).toEqual([expected]);
    });
  }

  test("sorts as before when the comparator is consistent", async () => {
    const result = await sandbox.execute(
      "const a = Array.from({ length: 200 }, (_, i) => (i * 7919) % 211); a.sort((x, y) => x - y); const ok = a.every((v, i) => i === 0 || a[i - 1] <= v); const w = [\"b\", \"a\", \"c\"].sort(); console.log(ok, w, [3, 1, 2].sort((x, y) => y - x), [1, 2, 3].sort().length)",
    );
    expect(result.logs).toEqual(["true [ 'a', 'b', 'c' ] [ 3, 2, 1 ] 3"]);
  });

  test("keeps the length, the name, the identity of the array and what the comparator is called with", async () => {
    const result = await sandbox.execute(
      "const a = [2, 1]; const self = a.sort((x, y) => x - y) === a; const seen = []; [1, 2].sort(function (x, y) { seen.push(this === undefined || this === globalThis, arguments.length); return 0 }); console.log(Array.prototype.sort.length, Array.prototype.sort.name, self, seen)",
    );
    expect(result.logs).toEqual(["1 sort true [ true, 2 ]"]);
  });

  test("still refuses a comparator that is not a function, and reads array-likes", async () => {
    const result = await sandbox.execute(
      "try { [1, 2].sort(5) } catch (e) { console.log(e.name) } const o = { 0: 3, 1: 1, 2: 2, length: 3 }; Array.prototype.sort.call(o, (a, b) => a - b); console.log(Array.from(o))",
    );
    expect(result.logs).toEqual(["TypeError", "[ 1, 2, 3 ]"]);
  });
});
