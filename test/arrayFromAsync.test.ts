import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("Array.fromAsync", () => {
  test("collects an async generator", async () => {
    expect(
      await value(`
        async function* numbers() { yield 1; yield 2; yield 3 }
        const list = await Array.fromAsync(numbers());
        return [Array.isArray(list), list.join()].join();
      `),
    ).toBe("true,1,2,3");
  });

  test("waits for the values of a plain iterable that are promises", async () => {
    expect(
      await value(`
        const list = await Array.fromAsync(new Set([Promise.resolve("a"), "b", new Promise((r) => setTimeout(r, 5, "c"))]));
        return list.join();
      `),
    ).toBe("a,b,c");
  });

  test("reads an array-like and waits for its elements", async () => {
    expect(
      await value(`
        const list = await Array.fromAsync({ length: 2, 0: Promise.resolve("x"), 1: "y" });
        return list.join();
      `),
    ).toBe("x,y");
  });

  test("maps with the index, awaiting the result, and passes thisArg", async () => {
    expect(
      await value(`
        const list = await Array.fromAsync([10, 20], async function (item, index) { return item + index + this.add }, { add: 1 });
        return list.join();
      `),
    ).toBe("11,22");
  });

  test("returns a promise that rejects with what the source throws", async () => {
    expect(
      await value(`
        async function* broken() { yield 1; throw new RangeError("bad") }
        const promise = Array.fromAsync(broken());
        try { await promise } catch (e) { return [promise instanceof Promise, e.name].join() }
      `),
    ).toBe("true,RangeError");
  });

  test("rejects for a missing source or a mapper that is not a function", async () => {
    expect(await value(`try { await Array.fromAsync() } catch (e) { return e.name }`)).toBe("TypeError");
    expect(await value(`try { await Array.fromAsync([1], 5) } catch (e) { return e.name }`)).toBe("TypeError");
  });

  test("an empty source gives an empty array, and the function looks like the built-ins", async () => {
    expect(
      await value(`
        return [(await Array.fromAsync([])).length, Array.fromAsync.name, Array.fromAsync.length,
          Object.keys(Array).includes("fromAsync")].join();
      `),
    ).toBe("0,fromAsync,1,false");
  });

  test("is a plain function that prints as one, and returns a promise that rejects for a bad argument", async () => {
    expect(
      await value(`
        const rejected = await Array.fromAsync(null).then(() => "no", (e) => e.name);
        return [Object.prototype.toString.call(Array.fromAsync), String(Array.fromAsync), rejected].join("|");
      `),
    ).toBe("[object Function]|function fromAsync() { [native code] }|TypeError");
  });

  test("prints as a function in the log", async () => {
    const result = await sandbox.execute("console.log(Array.fromAsync, [Array.fromAsync])");

    expect(result.ok ? result.logs.join("\n") : result.error).toBe("[Function: fromAsync] [ [Function: fromAsync] ]");
  });
});

// The expected lines are what Node 26.13 prints.
describe("Array.fromAsync as Node has it", () => {
  test("builds with the constructor it is called on", async () => {
    expect(
      await value(`
        class List extends Array {}
        class Bag { constructor(...args) { this.args = args.length } }
        const list = await Array.fromAsync.call(List, [1, 2]);
        const bag = await Array.fromAsync.call(Bag, [3]);
        const like = await Array.fromAsync.call(Bag, { length: 1, 0: Promise.resolve(4) });
        const plain = await Array.fromAsync.call({}, [5]);
        return JSON.stringify([list instanceof List, list.length, bag, bag instanceof Bag, like, Array.isArray(plain)]);
      `),
    ).toBe('[true,2,{"0":3,"args":0,"length":1},true,{"0":4,"args":1,"length":1},true]');
  });

  test("closes a source cut short and does not call return on one that ran out", async () => {
    expect(
      await value(`
        const log = [];
        const source = (key) => {
          let i = 0;
          return { [key]() { return this }, next() { log.push("next"); return i < 1 ? { value: ++i } : { done: true } }, return() { log.push("return"); return {} } };
        };
        await Array.fromAsync(source(Symbol.asyncIterator));
        await Array.fromAsync(source(Symbol.iterator));
        await Array.fromAsync(source(Symbol.iterator), () => { throw new Error("mapper") }).catch((error) => log.push(error.message));
        await Array.fromAsync(source(Symbol.asyncIterator), async () => { throw new Error("later") }).catch((error) => log.push(error.message));
        return log.join();
      `),
    ).toBe("next,next,next,next,next,return,mapper,next,return,later");
  });

  test("refuses in Node's words", async () => {
    expect(
      await value(`
        const said = [];
        for (const args of [[[1], 5], [[1], {}], [null], [{ [Symbol.iterator]: 1 }], [{ length: 2 ** 53 }]]) {
          await Array.fromAsync(...args).catch((error) => said.push(error.name + ": " + error.message));
        }
        return said.join("\\n");
      `),
    ).toBe(
      [
        "TypeError: 5 is not a function",
        "TypeError: #<Object> is not a function",
        "TypeError: Cannot read properties of null (reading 'Symbol(Symbol.asyncIterator)')",
        "TypeError: Array.fromAsync requires that the property of the first argument, items[Symbol.iterator], when exists, be a function",
        "RangeError: Invalid array length",
      ].join("\n"),
    );
  });
});

// The counts are Node 26.13's: a value of a source that is not async takes two turns of the queue.
test("settles after as many turns of the promise queue as in Node for an array", async () => {
  const result = await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(`
    for (const start of [() => Array.fromAsync([1, 2]), () => Array.fromAsync([]), () => Array.fromAsync([1, 2], async (x) => x)]) {
      let turns = 0;
      let done = false;
      const count = () => { if (!done) { turns++; Promise.resolve().then(count) } };
      Promise.resolve().then(count);
      await start().then(() => { done = true });
      console.log(turns);
    }
  `);

  expect(result.ok ? result.logs : result.error).toEqual(["7", "3", "9"]);
});
