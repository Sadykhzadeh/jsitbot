import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logs(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.logs.join("\n") : `error: ${result.error}`;
}

// The expected lines are what Node 26.13 prints.
describe("using an iterator", () => {
  test("closes a generator when the block is left", async () => {
    expect(
      await logs(`
        function* rows() { try { yield 1; yield 2 } finally { console.log("closed") } }
        { using it = rows(); console.log(it.next().value) }
        { using values = [3, 4].values(); console.log(values.next().value) }
        console.log("after")
      `),
    ).toBe("1\nclosed\n3\nafter");
  });

  test("closes an async generator with await using", async () => {
    expect(
      await logs(`
        async function* rows() { try { yield 1 } finally { console.log("closed") } }
        { await using it = rows(); console.log((await it.next()).value) }
        console.log("after")
      `),
    ).toBe("1\nclosed\nafter");
  });

  test("has the two methods Node has", async () => {
    expect(
      await logs(`
        const asyncProto = Object.getPrototypeOf(Object.getPrototypeOf(async function* () {}).prototype);
        const dispose = Iterator.prototype[Symbol.dispose];
        const asyncDispose = asyncProto[Symbol.asyncDispose];
        console.log(dispose.name, dispose.length, asyncDispose.name, asyncDispose.length);
        console.log(String(dispose.call({ return() { console.log("return", arguments.length); return 5 } })));
        console.log(await asyncDispose.call({ return(value) { console.log("return", arguments.length, value); return 5 } }));
        console.log(await asyncDispose.call({}));
        await asyncDispose.call({ get return() { throw new Error("boom") } }).catch((error) => console.log(error.message));
        console.log(Object.keys(Iterator.prototype).length, Object.keys(asyncProto).length)
      `),
    ).toBe("[Symbol.dispose] 0 [Symbol.asyncDispose] 0\nreturn 0\nundefined\nreturn 1 undefined\nundefined\nundefined\nboom\n0 0");
  });
});
