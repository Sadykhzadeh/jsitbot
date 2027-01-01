import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints, without the stack frames.
test("an error whose name is not a string shows it before the class", async () => {
  const result = await sandbox.execute(`
    class Foo extends Error {}
    for (const name of [5, false, { a: 1 }, [1, 2], 10n]) {
      const e = new TypeError("x");
      e.name = name;
      console.log([e]);
    }
    const bare = new Foo();
    bare.name = 0;
    console.log([bare]);
    const empty = new Error("x");
    empty.name = [];
    console.log(empty);
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "[ [5 [TypeError]: x] ]",
    "[ [false [TypeError]: x] ]",
    "[ [[object Object] [TypeError]: x] ]",
    "[ [1,2 [TypeError]: x] ]",
    "[ [10 [TypeError]: x] ]",
    "[ [0 [Foo]] ]",
    " [Error]x",
  ]);
});

test("a name of null is written out, and one of undefined leaves the class to name the error", async () => {
  const result = await sandbox.execute(`
    class Foo extends Error {}
    for (const e of [new TypeError("x"), new Foo("x"), new Error()]) {
      e.name = null;
      console.log([e]);
    }
    for (const e of [new TypeError("x"), new Foo("x"), new Error("x")]) {
      e.name = undefined;
      console.log([e]);
    }
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "[ [null: x] ]",
    "[ [null: x] ]",
    "[ [null] ]",
    "[ [TypeError: x] ]",
    "[ [Foo [Error]: x] ]",
    "[ [Error: x] ]",
  ]);
});

test("an uncaught error whose name is a number is shown with it", async () => {
  const result = await sandbox.execute(`const e = new Error("x"); e.name = 5; throw e`);

  expect(result.ok ? "" : result.error).toBe("5 [Error]: x");
});

test("a name that cannot be turned into text keeps the message", async () => {
  const result = await sandbox.execute(`
    for (const name of [{ toString() { throw new RangeError("no") } }, Object.create(null)]) {
      const e = new Error("msg");
      e.name = name;
      console.log([e]);
    }
  `);

  expect(result.ok ? result.logs : result.error).toEqual(["[ [Error: msg] ]", "[ [Error: msg] ]"]);
});
