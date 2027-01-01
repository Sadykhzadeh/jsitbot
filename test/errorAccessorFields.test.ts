import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints, without the stack frames.
test("a cause that is an accessor is shown as one, without running it", async () => {
  const result = await sandbox.execute(`
    const e = new Error("m");
    Object.defineProperty(e, "cause", { get() { throw new RangeError("boom") }, configurable: true });
    console.log([e]);
    for (const key of ["error", "suppressed"]) {
      const held = new Error("m");
      Object.defineProperty(held, key, { get() { console.log("ran") } });
      console.log([held]);
    }
    const set = new Error("m");
    Object.defineProperty(set, "cause", { set(value) {} });
    console.log([set]);
  `);

  expect(result.ok ? result.logs : result.error).toEqual([
    "[ [Error: m] { [cause]: [Getter] } ]",
    "[ [Error: m] { [error]: [Getter] } ]",
    "[ [Error: m] { [suppressed]: [Getter] } ]",
    "[ [Error: m] { [cause]: [Setter] } ]",
  ]);
});

test("an errors accessor is shown when it gives a list, and left out when it does not or throws", async () => {
  const result = await sandbox.execute(`
    for (const get of [() => [1], () => "v", () => { throw new RangeError("boom") }]) {
      const e = new Error("m");
      Object.defineProperty(e, "errors", { get });
      console.log([e]);
    }
  `);

  expect(result.ok ? result.logs : result.error).toEqual(["[ [Error: m] { [errors]: [Getter] } ]", "[ [Error: m] ]", "[ [Error: m] ]"]);
});

test("an uncaught error with such an accessor keeps its properties", async () => {
  const result = await sandbox.execute(`const e = new Error("m"); e.code = 1; Object.defineProperty(e, "cause", { get() { throw 1 } }); throw e`);

  expect(result.ok ? "" : result.error).toBe("Error: m { code: 1, [cause]: [Getter] }");
});
