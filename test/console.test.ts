import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

async function logs(code: string): Promise<string[]> {
  const result = await sandbox.execute(code);
  expect(result.ok).toBe(true);

  return result.logs;
}

describe("console.table", () => {
  test("lays out rows of objects, with a column for every key", async () => {
    const [table] = await logs(`console.table([{ a: 1, b: "x" }, { a: 2, c: [1, 2] }])`);

    expect(table.split("\n")).toEqual([
      "┌─────────┬───┬─────┬──────────┐",
      "│ (index) │ a │ b   │ c        │",
      "├─────────┼───┼─────┼──────────┤",
      "│ 0       │ 1 │ 'x' │          │",
      "│ 1       │ 2 │     │ [ 1, 2 ] │",
      "└─────────┴───┴─────┴──────────┘",
    ]);
  });

  test("orders the columns as the keys of an object are, so a number-like key comes first", async () => {
    const [table] = await logs(`console.table([{ b: 1, 2: "x" }, { c: 3, 0: "y" }])`);

    expect(table.split("\n")).toEqual([
      "┌─────────┬─────┬─────┬───┬───┐",
      "│ (index) │ 0   │ 2   │ b │ c │",
      "├─────────┼─────┼─────┼───┼───┤",
      "│ 0       │     │ 'x' │ 1 │   │",
      "│ 1       │ 'y' │     │   │ 3 │",
      "└─────────┴─────┴─────┴───┴───┘",
    ]);
  });

  test("puts primitive rows under Values and names the rows of an object by key", async () => {
    const [table] = await logs(`console.table({ x: { n: 1 }, y: 5 })`);

    expect(table.split("\n")).toEqual([
      "┌─────────┬───┬────────┐",
      "│ (index) │ n │ Values │",
      "├─────────┼───┼────────┤",
      "│ x       │ 1 │        │",
      "│ y       │   │ 5      │",
      "└─────────┴───┴────────┘",
    ]);
  });

  test("prints anything that is not an object the way console.log does", async () => {
    expect(await logs(`console.table("text"); console.table(null); console.table(3)`)).toEqual(["text", "null", "3"]);
  });

  test("counts wide characters as two columns and combining marks as none", async () => {
    const [wide, narrow] = await Promise.all([
      logs(`console.table([{ name: "日本語", mood: "😀" }, { name: "Ada", mood: "e\u0301" }, { name: "Хасан", mood: "🇦🇿" }])`),
      logs(`console.table([["한글", "✅", "👍🏽"]])`),
    ]);

    expect(wide[0].split("\n")).toEqual([
      "┌─────────┬──────────┬────────┐",
      "│ (index) │ name     │ mood   │",
      "├─────────┼──────────┼────────┤",
      "│ 0       │ '日本語' │ '😀'   │",
      "│ 1       │ 'Ada'    │ 'é'    │",
      "│ 2       │ 'Хасан'  │ '🇦🇿' │",
      "└─────────┴──────────┴────────┘",
    ]);
    expect(narrow[0].split("\n")).toEqual([
      "┌─────────┬────────┬──────┬────────┐",
      "│ (index) │ 0      │ 1    │ 2      │",
      "├─────────┼────────┼──────┼────────┤",
      "│ 0       │ '한글' │ '✅' │ '👍🏽' │",
      "└─────────┴────────┴──────┴────────┘",
    ]);
  });

  test("keeps cells short and says when rows or columns were left out", async () => {
    const wide = await sandbox.execute(`console.table([{ text: "x".repeat(100) }])`);
    expect(wide.logs[0]).toContain("'xxxxxxxxxxxxxxxxxxxx...");
    expect(wide.logs[0].split("\n")[1].length).toBeLessThan(40);

    const tall = await sandbox.execute(`console.table(Array.from({ length: 80 }, (_, i) => ({ i })))`);
    expect(tall.logs[0].split("\n").length).toBeLessThan(60);
    expect(tall.truncated).toBe(true);

    const manyColumns = await sandbox.execute(`
      const row = {};
      for (let i = 0; i < 20; i++) row["c" + i] = i;
      console.table([row]);
    `);
    expect(manyColumns.logs[0]).not.toContain("c9");
    expect(manyColumns.truncated).toBe(true);
  });

  test("survives a getter that throws and a key called __proto__", async () => {
    const [table] = await logs(`
      const row = JSON.parse('{"__proto__": 1}');
      Object.defineProperty(row, "bad", { enumerable: true, get() { throw new Error("no"); } });
      console.table([row]);
    `);

    expect(table).toContain("__proto__");
    expect(table).toContain("[Unreadable]");
  });
});

describe("console.table of collections and columns", () => {
  test("a map has a row for each entry, with its key and value", async () => {
    const [table] = await logs(`console.table(new Map([["k", 1], ["j", { x: 1 }]]))`);

    expect(table.split("\n")).toEqual([
      "┌───────────────────┬─────┬──────────┐",
      "│ (iteration index) │ Key │ Values   │",
      "├───────────────────┼─────┼──────────┤",
      "│ 0                 │ 'k' │ 1        │",
      "│ 1                 │ 'j' │ { x: 1 } │",
      "└───────────────────┴─────┴──────────┘",
    ]);
  });

  test("a set has a row for each value", async () => {
    const [table] = await logs(`console.table(new Set([1, "b"]))`);

    expect(table.split("\n")).toEqual([
      "┌───────────────────┬────────┐",
      "│ (iteration index) │ Values │",
      "├───────────────────┼────────┤",
      "│ 0                 │ 1      │",
      "│ 1                 │ 'b'    │",
      "└───────────────────┴────────┘",
    ]);
  });

  test("the second argument picks the columns, in its order, even when no row has one", async () => {
    const [table] = await logs(`console.table([{ a: 1, b: 2, c: 3 }], ["c", "a", "z"])`);

    expect(table.split("\n")).toEqual([
      "┌─────────┬───┬───┬───┐",
      "│ (index) │ c │ a │ z │",
      "├─────────┼───┼───┼───┤",
      "│ 0       │ 3 │ 1 │   │",
      "└─────────┴───┴───┴───┘",
    ]);
  });

  test("a primitive row under a column list is left empty, with no Values column", async () => {
    const [table] = await logs(`console.table([{ a: 1 }, 5], ["a"])`);

    expect(table.split("\n")).toEqual([
      "┌─────────┬───┐",
      "│ (index) │ a │",
      "├─────────┼───┤",
      "│ 0       │ 1 │",
      "│ 1       │   │",
      "└─────────┴───┘",
    ]);
  });

  test("a column list reads the own properties it names, functions included, in the order of object keys", async () => {
    const [table] = await logs(`console.table([() => 1, [5, 6]], ["name", "length", "0"])`);

    expect(table.split("\n")).toEqual([
      "┌─────────┬───┬──────┬────────┐",
      "│ (index) │ 0 │ name │ length │",
      "├─────────┼───┼──────┼────────┤",
      "│ 0       │   │ ''   │ 0      │",
      "│ 1       │ 5 │      │ 2      │",
      "└─────────┴───┴──────┴────────┘",
    ]);
  });

  test("a column list with no rows to print prints no columns", async () => {
    expect(await logs(`console.table([], ["x"])`)).toEqual([
      ["┌─────────┐", "│ (index) │", "├─────────┤", "└─────────┘"].join("\n"),
    ]);
  });
});

describe("console.assert", () => {
  test("prints only when the condition is false", async () => {
    expect(await logs(`console.assert(true, "quiet"); console.assert(1 === 2, "bad", { a: 1 }); console.assert(false)`)).toEqual([
      "Assertion failed: bad { a: 1 }",
      "Assertion failed",
    ]);
  });

  test("fills the specifiers of its message, and shows a message that is not a string after the words", async () => {
    expect(
      await logs(`
        console.assert(false, "%s is %d", "x", 5);
        console.assert(false, { a: 1 });
        console.assert(false, 5, "six");
      `),
    ).toEqual(["Assertion failed: x is 5", "Assertion failed { a: 1 }", "Assertion failed 5 six"]);
  });
});

describe("console.count", () => {
  test("counts per label and starts over after countReset", async () => {
    expect(
      await logs(`console.count(); console.count(); console.count("x"); console.countReset(); console.count(); console.count("x")`),
    ).toEqual(["default: 1", "default: 2", "x: 1", "default: 1", "x: 2"]);
  });
});

describe("console.group", () => {
  test("indents what is printed inside, line by line", async () => {
    expect(
      await logs(`
        console.group("outer");
        console.log("a\\nb");
        console.group();
        console.log("c");
        console.groupEnd();
        console.groupEnd();
        console.groupEnd();
        console.log("d");
      `),
    ).toEqual(["outer", "  a\n  b", "    c", "d"]);
  });

  test("groupCollapsed behaves the same", async () => {
    expect(await logs(`console.groupCollapsed("g"); console.log("in")`)).toEqual(["g", "  in"]);
  });
});

describe("console.dir", () => {
  test("prints the value and leaves out the options", async () => {
    expect(await logs(`console.dir({ a: 1 }, { depth: 0 })`)).toEqual(["{ a: 1 }"]);
  });

  test("quotes a string, which console.log prints as it is", async () => {
    expect(await logs(`console.dir("str"); console.dir("a\\nb", { depth: 0 }); console.dir("it's"); console.log("str")`)).toEqual([
      "'str'",
      "'a\\nb'",
      '"it\'s"',
      "str",
    ]);
  });

  test("shows the other primitives as console.log does", async () => {
    expect(await logs(`console.dir(5); console.dir(-0); console.dir(10n); console.dir(true); console.dir(null); console.dir(undefined); console.dir(Symbol("s"))`)).toEqual([
      "5",
      "-0",
      "10n",
      "true",
      "null",
      "undefined",
      "Symbol(s)",
    ]);
  });

  test("quotes the strings inside an object as well, and cuts a long one", async () => {
    expect(await logs(`console.dir(["a"])`)).toEqual(["[ 'a' ]"]);

    const [long] = await logs(`console.dir("x".repeat(5000))`);
    expect(long.length).toBeLessThan(1100);
    expect(long.startsWith("'xxx")).toBe(true);
    expect(long.endsWith("'...")).toBe(true);
  });
});

describe("console methods that print nothing or the same as log", () => {
  test("clear, timeStamp, profile and profileEnd do nothing", async () => {
    expect(await logs(`console.clear(); console.timeStamp("x"); console.profile(); console.profileEnd(); console.log("after")`)).toEqual(["after"]);
  });

  test("dirxml prints like log", async () => {
    expect(await logs(`console.dirxml({ a: 1 }, "b")`)).toEqual(["{ a: 1 } b"]);
  });
});

describe("console.dir depth", () => {
  const nested = "({ a: { b: { c: { d: { e: { f: 1 } } } } } })";

  test("a depth of 0 shows nested objects as [Object]", async () => {
    expect(await logs(`console.dir(${nested}, { depth: 0 })`)).toEqual(["{ a: [Object] }"]);
  });

  test("a depth of null shows everything", async () => {
    expect(await logs(`console.dir(${nested}, { depth: null })`)).toEqual(["{\n  a: {\n    b: {\n      c: { d: { e: { f: 1 } } }\n    }\n  }\n}"]);
  });

  test("a depth that is not a number is no limit, and a negative one cuts the top level, as Node does", async () => {
    expect(await logs(`console.dir({ a: { b: { c: { d: { e: 1 } } } } }, { depth: NaN })`)).toEqual([
      "{\n  a: {\n    b: { c: { d: { e: 1 } } }\n  }\n}",
    ]);
    expect(await logs(`console.dir({ a: { b: { c: { d: { e: 1 } } } } }, { depth: "x" })`)).toEqual([
      "{\n  a: {\n    b: { c: { d: { e: 1 } } }\n  }\n}",
    ]);
    expect(await logs(`console.dir(${nested}, { depth: -1 })`)).toEqual(["[Object]"]);
  });

  test("a fraction of a depth counts levels as Node does", async () => {
    expect(await logs(`console.dir(${nested}, { depth: 1.5 })`)).toEqual(["{ a: { b: [Object] } }"]);
  });

  test("the depth belongs to that call only", async () => {
    const [first, second] = await logs(`console.dir(${nested}, { depth: 1 }); console.log(${nested})`);

    expect(first).toBe("{ a: { b: [Object] } }");
    expect(second).toBe("{\n  a: { b: { c: { d: [Object] } } }\n}");
  });
});

describe("console.dir showHidden", () => {
  test("shows the non-enumerable properties in brackets, as Node does", async () => {
    expect(await logs(`console.dir(Object.defineProperty({}, "h", { value: 1 }), { showHidden: true })`)).toEqual(["{ [h]: 1 }"]);
    expect(await logs(`console.dir([1, 2], { showHidden: true })`)).toEqual(["[ 1, 2, [length]: 2 ]"]);
    expect(await logs(`console.dir(Object.assign([1], { tag: "t" }), { showHidden: true })`)).toEqual(["[ 1, [length]: 1, tag: 't' ]"]);
  });

  test("shows the hidden fields of a typed array after its items", async () => {
    expect(await logs(`console.dir(new Uint8Array([1]), { showHidden: true })`)).toEqual([
      "Uint8Array(1) [\n  1,\n  [BYTES_PER_ELEMENT]: 1,\n  [length]: 1,\n  [byteLength]: 1,\n  [byteOffset]: 0,\n  [buffer]: ArrayBuffer { [byteLength]: 1 }\n]",
    ]);
  });

  test("applies to that call only", async () => {
    expect(await logs(`console.dir([1], { showHidden: true }); console.log([1])`)).toEqual(["[ 1, [length]: 1 ]", "[ 1 ]"]);
  });
});

describe("console.time", () => {
  test("prints the time since console.time on the sandbox clock, so a sleep shows", async () => {
    const [short, long] = await logs(`
      console.time("a");
      console.time();
      await new Promise((resolve) => setTimeout(resolve, 250));
      console.timeEnd("a");
      await new Promise((resolve) => setTimeout(resolve, 1500));
      console.timeEnd();
    `);

    expect(short).toMatch(/^a: 25\d\.\d{3}ms$/);
    expect(long).toMatch(/^default: 1\.7\d\ds$/);
  });

  test("timeLog keeps the timer running and adds the values after the time", async () => {
    const lines = await logs(`console.time("t"); console.timeLog("t", "so far", 1); console.timeEnd("t")`);

    expect(lines[0]).toMatch(/^t: \d+\.\d{3}ms so far 1$/);
    expect(lines[1]).toMatch(/^t: \d+\.\d{3}ms$/);
  });

  test("a timer that was never started or is already ended prints nothing", async () => {
    expect(await logs(`console.timeEnd("none"); console.timeLog("none"); console.time("x"); console.timeEnd("x"); console.timeEnd("x")`)).toHaveLength(1);
  });

  test("starting a timer again does not restart it", async () => {
    const [line] = await logs(`
      console.time("t");
      await new Promise((resolve) => setTimeout(resolve, 100));
      console.time("t");
      console.timeEnd("t");
    `);

    // A restart would show a few milliseconds; the upper bound only has to rule out a hang.
    const [, ms] = line.match(/^t: (\d+)\.\d{3}ms$/) ?? [];
    expect(Number(ms)).toBeGreaterThanOrEqual(100);
    expect(Number(ms)).toBeLessThan(1000);
  });
});

describe("console.trace", () => {
  test("prints its arguments after a Trace label", async () => {
    expect(await logs(`console.trace("here", 1); console.trace()`)).toEqual(["Trace: here 1", "Trace"]);
  });
});

describe("console.log format specifiers", () => {
  test("%o shows the hidden properties of arrays and functions, as Node does", async () => {
    expect(
      await logs(`
        console.log("%o", [1, 2]);
        console.log("%o", function f(a) {});
        console.log("%o", [1, [2, [3, [4]]]]);
        console.log("%o", [1, 2, 3, 4, 5, 6, 7]);
        console.log("%o", Math.max);
        console.log("%o", Object.defineProperty([], "hidden", { value: 1 }));
        console.log("%o", { a: [1, 2], f() {} });
        console.log("%O", [1, 2]);
      `),
    ).toEqual([
      "[ 1, 2, [length]: 2 ]",
      "<ref *1> [Function: f] {\n  [length]: 1,\n  [name]: 'f',\n  [prototype]: { [constructor]: [Circular *1] }\n}",
      "[\n  1,\n  [ 2, [ 3, [ 4, [length]: 1 ], [length]: 2 ], [length]: 2 ],\n  [length]: 2\n]",
      "[ 1, 2, 3, 4, 5, 6, 7, [length]: 7 ]",
      "[Function: max] { [length]: 2, [name]: 'max' }",
      "[ [length]: 0, [hidden]: 1 ]",
      "{\n  a: [ 1, 2, [length]: 2 ],\n  f: [Function: f] { [length]: 0, [name]: 'f' }\n}",
      "[ 1, 2 ]",
    ]);
  });

  test("%o shows the hidden fields of a typed array after its items, as Node does", async () => {
    expect(
      await logs(`
        console.log("%o", new Uint8Array([1, 2, 3]));
        console.log("%o", Object.assign(new Uint8Array(2), { tag: "x" }));
        console.log("%o", new Float64Array(1));
        console.log("%o", new BigInt64Array(0));
      `),
    ).toEqual([
      "Uint8Array(3) [\n  1,\n  2,\n  3,\n  [BYTES_PER_ELEMENT]: 1,\n  [length]: 3,\n  [byteLength]: 3,\n  [byteOffset]: 0,\n  [buffer]: ArrayBuffer { [byteLength]: 3 }\n]",
      "Uint8Array(2) [\n  0,\n  0,\n  [BYTES_PER_ELEMENT]: 1,\n  [length]: 2,\n  [byteLength]: 2,\n  [byteOffset]: 0,\n  [buffer]: ArrayBuffer { [byteLength]: 2 },\n  tag: 'x'\n]",
      "Float64Array(1) [\n  0,\n  [BYTES_PER_ELEMENT]: 8,\n  [length]: 1,\n  [byteLength]: 8,\n  [byteOffset]: 0,\n  [buffer]: ArrayBuffer { [byteLength]: 8 }\n]",
      "BigInt64Array(0) [\n  [BYTES_PER_ELEMENT]: 8,\n  [length]: 0,\n  [byteLength]: 0,\n  [byteOffset]: 0,\n  [buffer]: ArrayBuffer { [byteLength]: 0 }\n]",
    ]);
  });

  test("each console method is named after itself, as Node names them", async () => {
    const [listed] = await logs(
      `console.log(JSON.stringify(Object.getOwnPropertyNames(console).filter((k) => typeof console[k] === "function").map((k) => [k, console[k].name])))`,
    );
    const pairs: Array<[string, string]> = JSON.parse(listed);

    expect(pairs.length).toBeGreaterThan(20);
    expect(pairs.filter(([key, name]) => key !== name)).toEqual([]);
  });

  test("fills %s, %d, %i, %f, %j and %o from the arguments that follow", async () => {
    expect(
      await logs(`
        console.log("%s is %d years, %i whole, %f exact", "Ada", 36.5, 36.5, "36.5abc");
        console.log("%j and %o", { a: [1] }, { b: 2 });
        console.log("%s", 5n, "%d", 7);
      `),
    ).toEqual(["Ada is 36.5 years, 36 whole, 36.5 exact", '{"a":[1]} and { b: 2 }', "5n %d 7"]);
  });

  test("%c takes its argument and prints nothing, %% is a percent sign", async () => {
    expect(await logs(`console.log("%cstyled 100%%", "color: red", "after")`)).toEqual(["styled 100% after"]);
  });

  test("leaves a specifier with no argument left, and a single string, as it is", async () => {
    expect(await logs(`console.log("%s and %s", "one"); console.log("100%% %s"); console.log("%d%", 5)`)).toEqual([
      "one and %s",
      "100%% %s",
      "5%",
    ]);
  });

  test("%s shows an object one level deep, as Node does", async () => {
    expect(
      await logs(`
        console.log("%s", { a: { b: 1 }, c: [1, [2]] });
        console.log("%s|%s", [[1, [2]]], new Map([[1, { a: 1 }]]));
        console.log("%s", { a: 1 }, { d: { e: 1 } });
        console.log("%o", { a: { b: { c: 1 } } });
      `),
    ).toEqual([
      "{ a: [Object], c: [Array] }",
      "[ [Array] ]|Map(1) { 1 => [Object] }",
      "{ a: 1 } { d: { e: 1 } }",
      "{ a: { b: { c: 1 } } }",
    ]);
  });

  test("%s calls the toString that the program wrote, and shows everything else", async () => {
    expect(
      await logs(`
        class Point { constructor(x) { this.x = x } toString() { return "Point(" + this.x + ")" } }
        console.log("%s", new Point(3));
        console.log("%s|%s", { toString() { return "own" } }, { [Symbol.toPrimitive]() { return "prim" } });
        console.log("%s", Object.assign(Object.create({ toString() { return "inherited" } }), { a: 1 }));
        console.log("%s", { toString() { throw new Error("no") }, a: 1 });
        console.log("%s", { toString() { return Symbol("s") }, a: 1 });
        console.log("%s", new Date(0), new Error("e").message);
        console.log("%s", [1, 2], new Map([[1, 2]]), { a: 1 });
        console.log("%s", Object.create(null));
      `),
    ).toEqual([
      "Point(3)",
      "own|prim",
      "inherited",
      "{ toString: [Function: toString], a: 1 }",
      "{ toString: [Function: toString], a: 1 }",
      "1970-01-01T00:00:00.000Z e",
      "[ 1, 2 ] Map(1) { 1 => 2 } { a: 1 }",
      "[Object: null prototype] {}",
    ]);
  });

  test("does not look for specifiers when the first argument is not a string", async () => {
    expect(await logs(`console.log(1, "%s", "x"); console.log(["%s"], "x")`)).toEqual(["1 %s x", "[ '%s' ] x"]);
  });

  test("shows objects, symbols and unparsable numbers the way Node does", async () => {
    expect(
      await logs(`
        console.log("%s %s %s", { a: 1 }, Symbol("s"), -0);
        console.log("%d %d %i %f", "x", {}, Symbol("s"), "z");
        const loop = {}; loop.self = loop;
        console.log("%j", loop);
      `),
    ).toEqual(["{ a: 1 } Symbol(s) -0", "NaN NaN NaN NaN", "[Circular]"]);
  });

  test("%j throws for a value JSON cannot hold, as Node does, and writes a circular one as text", async () => {
    const result = await sandbox.execute(`
      console.log("before");
      try { console.log("%j", { a: 1n }); } catch (e) { console.log(e.name, e.message); }
      console.log("%j", { toJSON() { throw new RangeError("from toJSON"); } });
      console.log("after");
    `);
    expect(result.ok).toBe(false);
    expect(result.logs).toEqual(["before", "TypeError Do not know how to serialize a BigInt"]);
  });

  test("%f writes a bigint as a number and %d and %i keep its suffix, as Node does", async () => {
    expect(await logs(`console.log("%f|%d|%i|%f", 10n, 10n, -5n, -(2n ** 70n))`)).toEqual(["10|10n|-5n|-1.1805916207174113e+21"]);
  });

  test("%d, %i and %f turn an object into a number when it can be one, as Node does", async () => {
    expect(await logs(`console.log("%d|%i|%f", new Date(0), [1, 2], [7]); console.log("%i %d %f", {}, "x", "3.5z")`)).toEqual([
      "0|1|7",
      "NaN NaN 3.5",
    ]);
  });

  test("%s shows a function or a class as its source text, as Node does", async () => {
    expect(await logs(`console.log("%s|%s", function foo() {}, class Q {}); console.log("%s", () => 1)`)).toEqual([
      "function foo() {}|class Q {}",
      "() => 1",
    ]);
  });
});

describe("console methods", () => {
  test("each method is named after itself, as in Node", async () => {
    expect(
      await logs(
        `console.log([console.log, console.info, console.warn, console.error, console.debug, console.dir, console.table].map((f) => f.name).join(" "))`,
      ),
    ).toEqual(["log info warn error debug dir table"]);
  });

  test("the methods that print the same way are still different functions", async () => {
    expect(await logs(`console.log(console.log === console.error, console.log.length)`)).toEqual(["false 0"]);
  });

  test("a method still prints what it is given", async () => {
    expect(await logs(`console.log(); console.info("a", 1); console.warn({ b: 2 })`)).toEqual(["", "a 1", "{ b: 2 }"]);
  });
});

describe("console.dir and custom inspect methods", () => {
  const custom = `const o = { [Symbol.for("nodejs.util.inspect.custom")]() { return "CUSTOM" }, a: 1 };`;

  test("does not call the method, as Node does, unless customInspect is asked for", async () => {
    expect(await logs(`${custom} console.dir(o); console.dir([o]); console.dir(o, { customInspect: false }); console.dir(o, { depth: 0 })`)).toEqual([
      "{\n  a: 1,\n  Symbol(nodejs.util.inspect.custom): [Function: [nodejs.util.inspect.custom]]\n}",
      "[\n  {\n    a: 1,\n    Symbol(nodejs.util.inspect.custom): [Function: [nodejs.util.inspect.custom]]\n  }\n]",
      "{\n  a: 1,\n  Symbol(nodejs.util.inspect.custom): [Function: [nodejs.util.inspect.custom]]\n}",
      "{\n  a: 1,\n  Symbol(nodejs.util.inspect.custom): [Function: [nodejs.util.inspect.custom]]\n}",
    ]);
  });

  test("calls it with customInspect: true, and console.log still calls it", async () => {
    expect(await logs(`${custom} console.dir(o, { customInspect: true }); console.log(o); console.dir(o, { customInspect: false }); console.log([o])`)).toEqual([
      "CUSTOM",
      "CUSTOM",
      "{\n  a: 1,\n  Symbol(nodejs.util.inspect.custom): [Function: [nodejs.util.inspect.custom]]\n}",
      "[ CUSTOM ]",
    ]);
  });
});

describe("the methods of console that Node does not list", () => {
  test("profile, profileEnd and timeStamp stay callable but are not listed, as in Node", async () => {
    expect(await logs(`console.log(Object.keys(console).join(), Object.keys(console).length); console.profile(); console.profileEnd(); console.timeStamp(); console.log(typeof console.profile)`)).toEqual([
      "log,info,debug,warn,error,dir,time,timeEnd,timeLog,trace,assert,clear,count,countReset,group,groupEnd,table,dirxml,groupCollapsed 19",
      "function",
    ]);
  });
});

describe("console.dir and a Buffer", () => {
  test("shows the bytes as a typed array, as Node does, unless customInspect is asked for", async () => {
    expect(await logs(`console.dir(Buffer.from("ab")); console.dir([Buffer.alloc(2)]); console.dir(Buffer.from("ab"), { customInspect: true }); console.log(Buffer.from("ab"))`)).toEqual([
      "Buffer(2) [Uint8Array] [ 97, 98 ]",
      "[ Buffer(2) [Uint8Array] [ 0, 0 ] ]",
      "<Buffer 61 62>",
      "<Buffer 61 62>",
    ]);
  });
});

describe("console.dir and numericSeparator", () => {
  test("groups the digits of numbers and bigints with underscores, as Node does", async () => {
    expect(await logs(`console.dir([123456789n, -1234.5678, 1e21, 12345, 123, -1234567, 0.0001234, 1234.00001, 1e-7], { numericSeparator: true }); console.dir({ a: 1234567, b: [12345678n] }, { numericSeparator: true }); console.dir(1234567.891)`)).toEqual([
      "[\n  123_456_789n, -1_234.567_8,\n         1e+21,       12_345,\n           123,   -1_234_567,\n   0.000_123_4, 1_234.000_01,\n          1e-7\n]",
      "{ a: 1_234_567, b: [ 12_345_678n ] }",
      "1234567.891",
    ]);
  });
});

describe("console.dir and getters", () => {
  const object = `const o = { get a() { return 1 }, get b() { throw new Error("x") }, set c(v) {}, get d() { return { x: 1 } }, get e() { return "s" }, get f() { return () => {} } };`;
  test("runs the getters and shows what they return after the label, as Node does", async () => {
    expect(await logs(`${object} console.dir(o, { getters: true })`)).toEqual([
      "{\n  a: [Getter: 1],\n  b: [Getter: <Inspection threw ([Error: x])>],\n  c: [Setter],\n  d: [Getter] { x: 1 },\n  e: [Getter: 's'],\n  f: [Getter] [Function (anonymous)]\n}",
    ]);
  });

  test("runs only the getters without a setter for 'get' and only those with one for 'set'", async () => {
    const both = `const o = { get a() { return 1 }, set a(v) {}, get b() { return 2 } };`;
    expect(await logs(`${both} console.dir(o, { getters: "get" }); console.dir(o, { getters: "set" }); console.dir(o)`)).toEqual([
      "{ a: [Getter/Setter], b: [Getter: 2] }",
      "{ a: [Getter/Setter: 1], b: [Getter] }",
      "{ a: [Getter/Setter], b: [Getter] }",
    ]);
  });
});

describe("console.dir and a compact option that is not a number", () => {
  test("lays every object out over several lines for a string, null or an object, as Node does for 0", async () => {
    expect(await logs(`for (const compact of ["x", null, {}, -1, false]) console.dir({ a: [1] }, { compact }); console.dir({ a: [1] }, { compact: 2.5 })`)).toEqual([
      ...Array(5).fill("{\n  a: [\n    1\n  ]\n}"),
      "{ a: [ 1 ] }",
    ]);
  });
});

describe("console.dir with showHidden and the prototypes of an object", () => {
  const classes = `class A { constructor() { this.x = 1 } m() {} get g() { return 1 } set s(v) {} } class B extends A { get h() { return 2 } get g() { return 3 } } function F() { this.a = 1 } F.prototype.v = 5; class M extends Map { get size2() { return this.size } };`;
  test("lists the accessors and plain values of the prototypes after the own ones, as Node does, and not the methods", async () => {
    expect(await logs(`${classes} console.dir(new B(), { showHidden: true }); console.dir(new F(), { showHidden: true }); console.dir(new M([[1, 2]]), { showHidden: true }); console.dir(Object.create({ p: 1, q() {} }), { showHidden: true }); console.dir({ a: 1 }, { showHidden: true })`)).toEqual([
      "B { x: 1, [h]: [Getter], [g]: [Getter], [s]: [Setter] }",
      "F { a: 1, v: 5 }",
      "M(1) [Map] { 1 => 2, [size2]: [Getter] }",
      "{ p: 1 }",
      "{ a: 1 }",
    ]);
  });

  test("runs the getters of the prototypes when asked, and leaves them out without showHidden", async () => {
    expect(await logs(`${classes} console.dir(new B(), { showHidden: true, getters: true }); console.dir(new B()); console.dir([new B()], { showHidden: true, depth: 0 })`)).toEqual([
      "B { x: 1, [h]: [Getter: 2], [g]: [Getter: 3], [s]: [Setter] }",
      "B { x: 1 }",
      "[ [B], [length]: 1 ]",
    ]);
  });
});

describe("console.dir with showHidden past the depth", () => {
  test("cuts an object that has only hidden properties, as Node does", async () => {
    expect(await logs(`console.dir(function f() {}, { showHidden: true, depth: 0 }); console.dir([function f() {}], { showHidden: true, depth: 0 }); console.dir({ a: {} }, { showHidden: true, depth: 0 })`)).toEqual([
      "[Function: f] { [length]: 0, [name]: 'f', [prototype]: [Object] }",
      "[ [Function], [length]: 1 ]",
      "{ a: {} }",
    ]);
  });
});

describe("console.dir and breakLength or compact set to undefined", () => {
  test("never breaks a line for a breakLength that is undefined or NaN and lays out like 0 for a compact that is undefined, as Node does", async () => {
    const wide = `const w = ["a".repeat(30), "b".repeat(30), "c".repeat(30)];`;
    expect(await logs(`${wide} console.dir(w, { breakLength: undefined }); console.dir(w, { breakLength: NaN }); console.dir(w, { breakLength: null }); console.dir({ a: [1] }, { compact: undefined }); console.dir({ a: [1] }, {})`)).toEqual([
      `[ '${"a".repeat(30)}', '${"b".repeat(30)}', '${"c".repeat(30)}' ]`,
      `[ '${"a".repeat(30)}', '${"b".repeat(30)}', '${"c".repeat(30)}' ]`,
      `[\n  '${"a".repeat(30)}',\n  '${"b".repeat(30)}',\n  '${"c".repeat(30)}'\n]`,
      "{\n  a: [\n    1\n  ]\n}",
      "{ a: [ 1 ] }",
    ]);
  });
});

describe("console.count and countReset with labels that are not strings", () => {
  test("a number or null label is not found again by countReset, and a symbol label is refused, as in Node", async () => {
    expect(await logs(`console.count(1); console.countReset(1); console.count(1); console.count(null); console.countReset(null); console.count("null"); console.count("x"); console.countReset("x"); console.count("x"); try { console.count(Symbol("s")) } catch (e) { console.log(e.name) }`)).toEqual([
      "1: 1", "1: 2", "null: 1", "null: 2", "x: 1", "x: 1", "TypeError",
    ]);
  });
});

describe("an error without a prototype", () => {
  test("is shown as an error that says so, and an object that only claims the tag is not one", async () => {
    expect(await logs(`const e = Object.setPrototypeOf(new TypeError("tp"), null); e.code = 1; console.log(Object.setPrototypeOf(new Error("np"), null)); console.log([e]); console.log(Object.create(null, { [Symbol.toStringTag]: { value: "Error" } }))`)).toEqual([
      "[Error: null prototype]: np",
      "[ [[Error: null prototype]: tp] { code: 1 } ]",
      "[Object: null prototype] [Error] {}",
    ]);
  });
});
