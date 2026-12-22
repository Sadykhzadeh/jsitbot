import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function run(code: string) {
  return sandbox.execute(code);
}

async function show(code: string): Promise<string> {
  const execution = await run(code);

  return execution.ok ? execution.result : `error: ${execution.error}`;
}

// A script gets the value of its last statement, but a script cannot await, so
// code that does is read as the body of a function, which has no such value
// unless it says return. The last expression is its result all the same.
describe("the value of the last statement of code that awaits", () => {
  test("the example of the help text", async () => {
    expect(await show(`console.log("hi"); await Promise.resolve(42)`)).toBe("42");
  });

  test("an expression after an await", async () => {
    expect(await show(`const a = await Promise.resolve(1); a + 1`)).toBe("2");
  });

  test("lines, with comments and a semicolon after the last one", async () => {
    expect(await show(`await null;\nconst out = [];\n// fill it\nout.push(1);\nout; // done`)).toEqual("[ 1 ]");
  });

  test("a last statement that goes on over several lines is not cut in two", async () => {
    expect(await show(`await null;\nlet y = 1;\ny\n+ 2`)).toBe("3");
    expect(await show(`await null;\nawait Promise.all([\n  1,\n  2,\n])`)).toBe("[ 1, 2 ]");
  });

  test("a block comment in front of the last statement on its line", async () => {
    expect(await show(`await null; /* total */ 8`)).toBe("8");
    expect(await show(`const n = await Promise.resolve(2);\n/** doubled */ n * 2 /* end */`)).toBe("4");
  });

  test("a last statement of a hundred lines is still the result", async () => {
    const rows = Array.from({ length: 100 }, (_, i) => `  { n: ${i} },`).join("\n");
    const execution = await run(`await null;\n[\n${rows}\n].length`);

    expect(execution.ok && execution.result).toBe("100");
    expect(await show(`await null;\n[\n${rows}\n]`)).toContain("{ n: 99 }");
  });

  test("a last statement that is a call with a body", async () => {
    expect(await show(`await null;\n[1, 2, 3].map((n) => {\n  const m = n * 2;\n  return m;\n})`)).toBe("[ 2, 4, 6 ]");
  });

  test("a semicolon inside a function or a string is not the start of the last statement", async () => {
    expect(await show(`await null;\nconst f = () => {\n  const a = 1;\n  return a;\n};\nf()`)).toBe("1");
    expect(await show("await null;\n`one;\ntwo`")).toBe("one;\ntwo");
  });

  test("a last statement on the line of a block that ends before it", async () => {
    expect(await show(`const out = []; for (const n of [1, 2]) { out.push(await Promise.resolve(n)) } out`)).toBe("[ 1, 2 ]");
    expect(await show(`async function f() { return 3 } await f()`)).toBe("3");
    expect(await show(`await null; const o = { a: 1 }; o`)).toBe("{ a: 1 }");
    expect(await show(`let x = 1; x = { a: 1 } + 1; await x`)).toBe("[object Object]1");
  });

  test("a statement that has nothing before it", async () => {
    expect(await show(`await 1`)).toBe("1");
    expect(await show(`await 1;`)).toBe("1");
  });

  test("nothing when the last statement is not an expression", async () => {
    expect(await show(`const a = await Promise.resolve(1)`)).toBe("undefined");
    expect(await show(`await null;\nif (true) { 1 }`)).toBe("undefined");
  });

  test("an explicit return still wins", async () => {
    expect(await show(`await null; return 5`)).toBe("5");
    expect(await show(`await null; if (true) return "early"; 7`)).toBe("early");
  });

  test("an error keeps the line it came from", async () => {
    const execution = await run(`const a = await Promise.resolve(1);\nconst b = 2;\nnull.x`);

    expect(execution.ok).toBe(false);
    if (!execution.ok) {
      expect(execution.line).toBe(3);
    }
  });

  test("the code runs once", async () => {
    const execution = await run(`console.log("once"); await null; 1`);

    expect(execution.logs).toEqual(["once"]);
  });

  // `await (x)` is also a call of something named await, which a script allows.
  test("an await in front of a bracket or a template is not a call of await", async () => {
    expect(await show(`const x = await (Promise.resolve(1)); x`)).toBe("1");
    expect(await show(`const [a] = await [1]; a`)).toBe("1");
    expect(await show("var s = await `x`; s")).toBe("x");
    expect(await show(`const x: number = await (Promise.resolve(1)); x`)).toBe("1");

    const execution = await run(`const r = await (async () => 5)();\nconsole.log(r)`);
    expect(execution.ok).toBe(true);
    expect(execution.logs).toEqual(["5"]);
  });

  test("such code runs once, and an error in it keeps its line", async () => {
    const execution = await run(`console.log("once");\nconst x = await (Promise.resolve(1));\nnull.x`);

    expect(execution.logs).toEqual(["once"]);
    expect(execution.ok).toBe(false);
    if (!execution.ok) {
      expect(execution.error).toStartWith("TypeError");
      expect(execution.line).toBe(3);
    }
  });

  test("code that names something of its own await still calls it", async () => {
    expect(await show(`var await = (x) => x * 2; await(3)`)).toBe("6");
    expect(await show(`function await(x) { return x * 2 }\nawait(3)`)).toBe("6");
  });

  test("the word in a string, a comment or an async function leaves a script a script", async () => {
    expect(await show(`const s = "await (1)"; if (s) { 2 }`)).toBe("2");
    expect(await show(`// await (1)\nif (true) { 2 }`)).toBe("2");
    expect(await show(`async function f() { return await (1) }\nif (f) { 2 }`)).toBe("2");
  });

  test("it works on TypeScript too", async () => {
    expect(await show(`const n: number = await Promise.resolve(2);\nn * 3`)).toBe("6");
  });
});
