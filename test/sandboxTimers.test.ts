import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import { withFrozenClock } from "./helpers/frozenClock";
import { measure } from "./helpers/measure";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
const quickSandbox = new QuickJsSandboxService({ timeoutMs: 250 });
// Twenty thousand timers take a third of a second of CPU time, and a scheduler that went quadratic takes far longer
// than this. The clock says less: a busy machine stretches it past the time limit.
const MANY_TIMERS_CPU_MS = 1_500;

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("setTimeout", () => {
  test("a sleep finishes at once, however long it asks for", async () => {
    // Longer than the time limit, so a sleep that took real time could not finish.
    expect(await value(`await new Promise((resolve) => setTimeout(resolve, 60_000)); return "woke"`)).toBe("woke");
  });

  test("fires timers by delay, then in the order they were set", async () => {
    const order = await value(`
      const seen = [];
      setTimeout(() => seen.push("c"), 20);
      setTimeout(() => seen.push("a"), 10);
      setTimeout(() => seen.push("d"), 20);
      setTimeout(() => seen.push("b"), 10);
      await new Promise((resolve) => setTimeout(resolve, 30));
      return seen.join("");
    `);

    expect(order).toBe("abcd");
  });

  test("a delay is a whole number of milliseconds, as in Node", async () => {
    const order = await value(`
      const seen = [];
      setTimeout(() => seen.push("a"), 2.9);
      setTimeout(() => seen.push("b"), 2.1);
      setTimeout(() => seen.push("c"), "3.5");
      setTimeout(() => seen.push("d"), 3);
      await new Promise((resolve) => setTimeout(resolve, 10));
      return seen.join("");
    `);

    expect(order).toBe("abcd");
  });

  test("a timer set inside a timer counts from when its parent fired", async () => {
    const order = await value(`
      const seen = [];
      setTimeout(() => {
        seen.push("outer");
        setTimeout(() => seen.push("inner"), 5);
      }, 10);
      setTimeout(() => seen.push("between"), 12);
      await new Promise((resolve) => setTimeout(resolve, 30));
      return seen.join(" ");
    `);

    expect(order).toBe("outer between inner");
  });

  test("passes extra arguments to the callback", async () => {
    const result = await sandbox.execute(`setTimeout((a, b) => console.log(a + b), 1, 2, 3)`);

    expect(result.ok && result.logs).toEqual(["5"]);
  });

  test("timers left over when the code finishes still run", async () => {
    const result = await sandbox.execute(`setTimeout(() => console.log("later"), 10); "now"`);

    expect(result.ok && result.result).toBe("now");
    expect(result.logs).toEqual(["later"]);
  });

  test("clearTimeout stops a timer and ignores ids it does not know", async () => {
    const result = await sandbox.execute(`
      const id = setTimeout(() => console.log("never"), 1);
      clearTimeout(id);
      clearTimeout(12345);
      clearTimeout(undefined);
      await new Promise((resolve) => setTimeout(resolve, 5));
      return "done";
    `);

    expect(result.ok && result.result).toBe("done");
    expect(result.logs).toEqual([]);
  });

  test("a missing or odd delay counts as 1 ms", async () => {
    const order = await value(`
      const seen = [];
      setTimeout(() => seen.push("late"), 2);
      setTimeout(() => seen.push("none"));
      setTimeout(() => seen.push("nan"), NaN);
      setTimeout(() => seen.push("negative"), -50);
      await new Promise((resolve) => setTimeout(resolve, 10));
      return seen.join(" ");
    `);

    expect(order).toBe("none nan negative late");
  });

  test("rejects a callback that is not a function", async () => {
    expect(await value(`setTimeout("1 + 1", 1)`)).toContain("TypeError");
  });

  test("an error thrown in a timer ends the run with that error", async () => {
    const result = await sandbox.execute(`
      setTimeout(() => { throw new Error("from a timer"); }, 1);
      await new Promise((resolve) => setTimeout(resolve, 5));
      return "unreachable";
    `);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain("from a timer");
  });

  test("an error the code itself throws ends the run before the timers still waiting fire", async () => {
    const awaited = await sandbox.execute(`
      setInterval(() => console.log("tick"), 10);
      await new Promise((resolve) => setTimeout(resolve, 25));
      throw new Error("after a sleep");
    `);

    expect(!awaited.ok && awaited.error).toContain("after a sleep");
    expect(awaited.logs).toEqual(["tick", "tick"]);

    const jobs = await sandbox.execute(`
      setTimeout(() => console.log("late"), 1);
      Promise.resolve().then(() => console.log("job"));
      await null;
      throw new Error("from the code");
    `);

    expect(!jobs.ok && jobs.error).toContain("from the code");
    expect(jobs.logs).toEqual(["job"]);
  });

  test("still reports a promise that nothing will settle", async () => {
    const result = await sandbox.execute(`await new Promise(() => {}); return 1`);

    expect(!result.ok && result.error).toContain("can never settle");
  });

  test("a timer that keeps rescheduling itself hits the time limit", async () => {
    const { value: result, cpuMs } = await measure(() => quickSandbox.execute(`(function again() { setTimeout(again, 1); })()`));

    expect(result.ok).toBe(false);
    expect(result.timedOut).toBe(true);
    expect(cpuMs).toBeLessThan(1_000);
  });

  test("a thousand timers are fine", async () => {
    const result = await value(`
      let fired = 0;
      for (let i = 0; i < 1000; i++) setTimeout(() => fired++, i % 50);
      await new Promise((resolve) => setTimeout(resolve, 100));
      return fired;
    `);

    expect(result).toBe("1000");
  });

  test("nothing survives into the next run", async () => {
    await sandbox.execute(`setTimeout(() => console.log("leak"), 1000); 1`);
    const next = await sandbox.execute(`await new Promise((resolve) => setTimeout(resolve, 2000)); return typeof globalThis.leak`);

    expect(next.logs).toEqual([]);
    expect(next.ok && next.result).toBe("undefined");
  });

  test("replacing Array.prototype.splice does not break timers", async () => {
    const result = await sandbox.execute(`
      Array.prototype.splice = () => { throw new Error("hijacked"); };
      setTimeout(() => console.log("ran"), 1);
      1
    `);

    expect(result.ok).toBe(true);
    expect(result.logs).toEqual(["ran"]);
  });
});

describe("setInterval", () => {
  test("repeats until it is cleared, on the virtual clock", async () => {
    // The sleep at the end is longer than the time limit, so none of it can have been real.
    const result = await sandbox.execute(`
      let runs = 0;
      const id = setInterval(() => {
        console.log("tick", ++runs);
        if (runs === 3) clearInterval(id);
      }, 1000);
      await new Promise((resolve) => setTimeout(resolve, 60_000));
      return runs;
    `);

    expect(result.ok && result.result).toBe("3");
    expect(result.logs).toEqual(["tick 1", "tick 2", "tick 3"]);
  });

  test("interleaves with timeouts by time", async () => {
    const result = await sandbox.execute(`
      const seen = [];
      const id = setInterval(() => seen.push("i"), 10);
      setTimeout(() => seen.push("t"), 25);
      setTimeout(() => clearInterval(id), 35);
      await new Promise((resolve) => setTimeout(resolve, 50));
      return seen.join("");
    `);

    expect(result.ok && result.result).toBe("iiti");
  });

  test("passes extra arguments and ignores ids it does not know", async () => {
    const result = await sandbox.execute(`
      const id = setInterval((a, b) => {
        console.log(a + b);
        clearInterval(id);
      }, 5, 2, 3);
      clearInterval(12345);
      clearInterval(undefined);
    `);

    expect(result.logs).toEqual(["5"]);
  });

  test("one that is never cleared runs into the time limit, with what it printed kept", async () => {
    const result = await quickSandbox.execute(`setInterval(() => console.log("again"), 10); 1`);

    expect(result.ok).toBe(false);
    expect(result.timedOut).toBe(true);
    expect(result.logs.length).toBeGreaterThan(0);
  });

  test("an error in the callback ends the run with that error", async () => {
    expect(await value(`setInterval(() => { throw new RangeError("stop") }, 5)`)).toBe("error: RangeError: stop");
  });

  test("rejects a callback that is not a function", async () => {
    expect(await value(`setInterval("code", 5)`)).toBe(`error: TypeError [ERR_INVALID_ARG_TYPE]: The "callback" argument must be of type function. Received type string ('code')`);
  });
});

describe("queueMicrotask", () => {
  test("runs after the current code and before the next timer", async () => {
    const result = await sandbox.execute(`
      setTimeout(() => console.log("timer"), 0);
      queueMicrotask(() => console.log("microtask"));
      console.log("sync");
    `);

    expect(result.logs).toEqual(["sync", "microtask", "timer"]);
  });

  test("logs an error from the callback instead of dropping it", async () => {
    const result = await sandbox.execute(`
      queueMicrotask(() => { throw new TypeError("bad") });
      await null;
      return "done";
    `);

    expect(result.ok && result.result).toBe("done");
    expect(result.logs).toEqual(["Uncaught TypeError: bad"]);
  });

  test("rejects a callback that is not a function", async () => {
    expect(await value(`queueMicrotask(1)`)).toBe(`error: TypeError [ERR_INVALID_ARG_TYPE]: The "callback" argument must be of type function. Received type number (1)`);
  });
});

// The engine runs the callback of a FinalizationRegistry as a job of its own,
// between the promise jobs, once the collector has found the object gone.
describe("a FinalizationRegistry callback that throws", () => {
  const collected = (callback: string) => `
    const registry = new FinalizationRegistry(${callback});
    (() => { const gone = {}; gone.self = gone; registry.register(gone, 1); })();
    const junk = [];
    for (let i = 0; i < 200000; i++) junk.push({ i });
    await new Promise((resolve) => setTimeout(resolve, 10));
    5
  `;

  test("is logged and leaves the result of the code alone", async () => {
    const result = await sandbox.execute(collected(`(held) => { console.log("gone", held); throw new Error("boom") }`));

    expect(result.ok && result.result).toBe("5");
    expect(result.logs).toEqual(["gone 1", "Uncaught Error: boom"]);
  });

  test("does not keep the host busy past the time limit with what it throws", async () => {
    const { cpuMs } = await measure(() => quickSandbox.execute(`
      const big = [];
      for (let i = 0; i < 300000; i++) big.push(i);
      ${collected(`() => { throw { name: "N", message: "M", a: big, b: big, c: big, d: big, e: big, f: big } }`)}
    `));

    // Whether the run was over in time or was stopped for taking too long. Reading what
    // the callback throws, a few megabytes, would take seconds.
    expect(cpuMs).toBeLessThan(1_000);
  });
});

describe("performance.now", () => {
  test("includes the time a sleep skipped", async () => {
    const elapsed = await withFrozenClock(() =>
      value(`
        const before = performance.now();
        await new Promise((resolve) => setTimeout(resolve, 500));
        return performance.now() - before;
      `),
    );

    expect(elapsed).toBe("500");
  });

  test("moves with real time while code is running, and never goes back", async () => {
    expect(await value(`
      const first = performance.now();
      let last = first;
      for (let i = 0; i < 100000; i++) {
        const now = performance.now();
        if (now < last) return "went back";
        last = now;
      }
      return first >= 0 && typeof performance.timeOrigin === "number";
    `)).toBe("true");
  });
});

describe("Timeout", () => {
  test("setTimeout returns a Timeout that clears by itself, by its number, or with close", async () => {
    const logs = await sandbox.execute(`
      const t = setTimeout(() => console.log("never"), 10);
      console.log(typeof t, t.constructor.name);
      clearTimeout(t);
      const u = setTimeout(() => console.log("cleared by number"), 5);
      clearTimeout(+u);
      setTimeout(() => console.log("closed"), 5).close();
      await new Promise((resolve) => setTimeout(resolve, 20));
      console.log("done");
    `);

    expect(logs.logs).toEqual(["object Timeout", "done"]);
  });

  test("an unreferenced timer does not keep the run going, and a referenced one does", async () => {
    const logs = await sandbox.execute(`
      setTimeout(() => console.log("unreferenced, never"), 10).unref();
      console.log("sync");
    `);
    expect(logs.logs).toEqual(["sync"]);

    const both = await sandbox.execute(`
      setTimeout(() => console.log("unreferenced fires"), 10).unref();
      setTimeout(() => console.log("referenced fires"), 20);
      console.log("ok");
    `);
    expect(both.logs).toEqual(["ok", "unreferenced fires", "referenced fires"]);
  });

  test("hasRef reports the reference, and ref restores it", async () => {
    expect(await value(`
      const t = setTimeout(() => {}, 5);
      const seen = [t.hasRef(), t.unref().hasRef(), t.ref().hasRef()];
      clearTimeout(t);
      return seen.join(" ");
    `)).toBe("true false true");
  });

  test("refresh starts a pending timer again from now", async () => {
    const logs = await sandbox.execute(`
      const late = setTimeout(() => console.log("refreshed fires"), 50);
      setTimeout(() => console.log("at 60"), 60);
      await new Promise((resolve) => setTimeout(resolve, 30));
      late.refresh();
    `);

    expect(logs.logs).toEqual(["at 60", "refreshed fires"]);
  });
});

describe("this in a timer callback", () => {
  test("is the Timeout, so a function can clear the interval it runs in", async () => {
    expect(
      await value(`
        let runs = 0;
        const handle = setInterval(function () {
          runs++;
          if (this === handle && runs === 3) clearInterval(this);
        }, 5);
        await new Promise((resolve) => setTimeout(resolve, 100));
        const timeout = setTimeout(function () { runs = this === timeout ? "same" : "other"; }, 1);
        await new Promise((resolve) => setTimeout(resolve, 10));
        return runs;
      `),
    ).toBe("same");
  });

  test("is the handle for arguments too, and arrow functions keep their own this", async () => {
    expect(
      await value(`
        const seen = [];
        const handle = setTimeout(function (a, b) { seen.push(this === handle, a, b); }, 1, "x", "y");
        const outer = this;
        setTimeout(() => seen.push(this === outer), 2);
        await new Promise((resolve) => setTimeout(resolve, 10));
        return seen.join();
      `),
    ).toBe("true,x,y,true");
  });
});

describe("many timers", () => {
  test("twenty thousand timers all fire, in order, without the scheduler going quadratic", async () => {
    const { value: result, cpuMs } = await measure(() =>
      value(`
        const order = [];
        for (let i = 0; i < 20000; i++) setTimeout(() => order.push(i), ((i * 7) % 13) + 1);
        await new Promise((resolve) => setTimeout(resolve, 50));
        let sorted = true;
        for (let i = 1; i < order.length; i++) {
          const a = (order[i - 1] * 7) % 13, b = (order[i] * 7) % 13;
          if (a > b || (a === b && order[i - 1] > order[i])) sorted = false;
        }
        return order.length + " " + sorted;
      `),
    );

    expect(result).toBe("20000 true");
    expect(cpuMs).toBeLessThan(MANY_TIMERS_CPU_MS);
  });

  test("twenty thousand timers can be cleared by handle and by number", async () => {
    const { value: result, cpuMs } = await measure(() =>
      value(`
        let fired = 0;
        const handles = [];
        for (let i = 0; i < 20000; i++) handles.push(setTimeout(() => fired++, 10 + (i % 5)));
        for (let i = 0; i < 20000; i += 2) clearTimeout(handles[i]);
        for (let i = 1; i < 20000; i += 4) clearTimeout(+handles[i]);
        await new Promise((resolve) => setTimeout(resolve, 50));
        return fired;
      `),
    );

    expect(result).toBe("5000");
    expect(cpuMs).toBeLessThan(MANY_TIMERS_CPU_MS);
  });
});

describe("refresh inside an interval", () => {
  test("keeps one timer, so the interval still fires once a period and one clear stops it", async () => {
    expect(
      await value(`
        let fired = 0;
        const handle = setInterval(() => { fired++; handle.refresh(); }, 5);
        await new Promise((resolve) => setTimeout(resolve, 22));
        clearInterval(handle);
        const atClear = fired;
        await new Promise((resolve) => setTimeout(resolve, 50));
        return [atClear, fired].join();
      `),
    ).toBe("4,4");
  });
});

describe("setImmediate", () => {
  test("runs its callback with the arguments after the code, and before a timer of 5 ms", async () => {
    expect(
      await value(`
        const seen = [];
        setTimeout(() => seen.push("timer"), 5);
        setImmediate((a, b) => seen.push("immediate " + a + b), 1, 2);
        seen.push("sync");
        await new Promise((resolve) => setTimeout(resolve, 10));
        return seen.join();
      `),
    ).toBe("sync,immediate 12,timer");
  });

  test("set inside a timer, runs before a timer of no delay set earlier in the same callback, as in Node", async () => {
    expect(
      await value(`
        const seen = [];
        setTimeout(() => {
          setTimeout(() => seen.push("timeout"), 0);
          setImmediate(() => seen.push("immediate"));
        }, 10);
        await new Promise((resolve) => setTimeout(resolve, 30));
        return seen.join();
      `),
    ).toBe("immediate,timeout");
  });

  test("set after a sleep, runs before a timer of no delay set before it", async () => {
    expect(
      await value(`
        const seen = [];
        await new Promise((resolve) => setTimeout(resolve, 10));
        setTimeout(() => seen.push("timeout"), 0);
        setImmediate(() => seen.push("immediate"));
        await new Promise((resolve) => setTimeout(resolve, 30));
        return seen.join();
      `),
    ).toBe("immediate,timeout");
  });

  test("keeps the order of a timer and an immediate set by the code itself", async () => {
    expect(
      await value(`
        const seen = [];
        setTimeout(() => seen.push("timeout"), 0);
        setImmediate(() => seen.push("immediate"));
        await new Promise((resolve) => setTimeout(resolve, 30));
        return seen.join();
      `),
    ).toBe("timeout,immediate");
  });

  test("returns an Immediate with ref, unref and hasRef only, as Node does", async () => {
    expect(
      await value(`
        const handle = setImmediate(() => {});
        const names = Object.getOwnPropertyNames(Object.getPrototypeOf(handle)).join();
        return [handle.constructor.name, names, typeof handle.refresh, typeof handle.close, handle.hasRef(), handle.unref().hasRef(), handle.ref().hasRef()].join("|");
      `),
    ).toBe("Immediate|constructor,ref,unref,hasRef|undefined|undefined|true|false|true");
  });

  test("gives its callback the Immediate as this", async () => {
    expect(
      await value(`
        let same = false;
        const handle = setImmediate(function () { same = this === handle; });
        await new Promise((resolve) => setTimeout(resolve, 5));
        return same;
      `),
    ).toBe("true");
  });

  test("an unreferenced immediate does not keep the run going", async () => {
    const result = await sandbox.execute(`const log = []; setImmediate(() => console.log("late")).unref(); console.log("now")`);

    expect(result.logs).toEqual(["now"]);
  });

  test("can be cancelled with clearImmediate", async () => {
    expect(
      await value(`
        let ran = false;
        clearImmediate(setImmediate(() => { ran = true }));
        await new Promise((resolve) => setTimeout(resolve, 5));
        return ran;
      `),
    ).toBe("false");
  });

  test("is not listed among the globals of a program", async () => {
    expect(await value(`return Object.keys(globalThis).includes("setImmediate")`)).toBe("false");
  });
});

describe("performance marks", () => {
  test("a measure between two marks shows the sleep between them", async () => {
    expect(
      await value(`
        performance.mark("a");
        await new Promise((resolve) => setTimeout(resolve, 1_000));
        performance.mark("b");
        const m = performance.measure("sleep", "a", "b");
        return [m.name, m.entryType, m.duration >= 1_000 && m.duration < 1_500].join();
      `),
    ).toBe("sleep,measure,true");
  });

  test("a mark is an entry with a name, a start time, no duration and the detail given", async () => {
    expect(
      await value(`
        const m = performance.mark("x", { detail: { n: 1 } });
        return [m.name, m.entryType, typeof m.startTime, m.duration, JSON.stringify(m.detail)].join();
      `),
    ).toBe("x,mark,number,0,{\"n\":1}");
    expect(await value(`return performance.mark("y").detail`)).toBe("null");
  });

  test("measure takes options, and a measure with no end runs to now", async () => {
    expect(
      await value(`
        performance.mark("a", { startTime: 10 });
        const upTo = performance.measure("one", { start: "a", end: 40 });
        const toNow = performance.measure("two", { start: 0 });
        return [upTo.startTime, upTo.duration, toNow.startTime, toNow.duration >= 0].join();
      `),
    ).toBe("10,30,0,true");
  });

  test("entries are listed by name and by type, and can be cleared", async () => {
    expect(
      await value(`
        performance.mark("a"); performance.mark("a"); performance.mark("b");
        performance.measure("m");
        const seen = [
          performance.getEntries().length,
          performance.getEntriesByName("a").length,
          performance.getEntriesByName("m", "mark").length,
          performance.getEntriesByType("mark").length,
        ];
        performance.clearMarks("a");
        seen.push(performance.getEntriesByType("mark").length);
        performance.clearMarks();
        performance.clearMeasures();
        seen.push(performance.getEntries().length);
        return seen.join();
      `),
    ).toBe("4,2,0,3,1,0");
  });

  test("measuring from a mark that was never set is an error", async () => {
    expect(await value(`performance.measure("z", "nope")`)).toBe(
      'error: SyntaxError: The "nope" performance mark has not been set',
    );
  });
});

describe("a timer as a disposable", () => {
  test("Symbol.dispose clears it, as in Node", async () => {
    const result = await sandbox.execute(`
      {
        using timeout = setTimeout(() => console.log("timeout"), 1);
        using interval = setInterval(() => console.log("interval"), 1);
        using immediate = setImmediate(() => console.log("immediate"));
      }
      setTimeout(() => console.log("kept"), 1)[Symbol.dispose].call({});
      await new Promise((resolve) => setTimeout(resolve, 5));
      console.log("done");
    `);

    expect(result.logs).toEqual(["kept", "done"]);
  });
});

// What Node 26.13 does with these arguments, and what it calls the entries.
describe("performance entries and arguments", () => {
  test("entries are named for their class", async () => {
    expect(
      await value(`
        const m = performance.mark("a", { startTime: 1 });
        const x = performance.measure("m", { start: 1, end: 3 });
        console.log(m);
        console.log(x);
        return [String(m), Object.prototype.toString.call(x), m.constructor.name, JSON.stringify(x)].join(" ");
      `),
    ).toBe('[object PerformanceMark] [object PerformanceMeasure] PerformanceMark {"name":"m","entryType":"measure","startTime":1,"duration":2,"detail":null}');
    const printed = await sandbox.execute(`console.log(performance.mark("a", { startTime: 1 }))`);
    expect(printed.logs.join("\n")).toBe("PerformanceMark {\n  name: 'a',\n  entryType: 'mark',\n  startTime: 1,\n  duration: 0,\n  detail: null\n}");
  });

  const refused: Array<[string, string]> = [
    [`performance.measure()`, `ERR_INVALID_ARG_TYPE The "name" argument must be of type string. Received undefined`],
    [`performance.measure(5)`, `ERR_INVALID_ARG_TYPE The "name" argument must be of type string. Received type number (5)`],
    [`performance.mark()`, `ERR_MISSING_ARGS The "name" argument must be specified`],
    [`performance.mark(Symbol())`, `undefined Cannot convert a Symbol value to a string`],
    [`performance.mark("q", function foo() {})`, `ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received function foo`],
    [`performance.mark("q", 1)`, `ERR_INVALID_ARG_TYPE The "options" argument must be of type object. Received type number (1)`],
    [`performance.mark("q", { startTime: "1" })`, `ERR_INVALID_ARG_TYPE The "startTime" argument must be of type number. Received type string ('1')`],
    [`performance.mark("q", { startTime: -1 })`, `ERR_PERFORMANCE_INVALID_TIMESTAMP -1 is not a valid timestamp`],
  ];
  for (const [code, expected] of refused) {
    test(code, async () => {
      expect(await value(`try { ${code}; return "no error" } catch (e) { return e.code + " " + e.message }`)).toBe(expected);
    });
  }
});

// Node takes a startTime of null as one that was not given.
test("a mark with a startTime of null is made at the present time", async () => {
  expect(await value(`typeof performance.mark("q", { startTime: null }).startTime`)).toBe("number");
});

// Node's entries have no properties of their own.
test("a performance entry has its fields on its prototype", async () => {
  expect(
    await value(`
      const m = performance.mark("a", { startTime: 1, detail: { deep: { er: [1] } } });
      return [Object.keys(m).length, JSON.stringify(structuredClone(m)), JSON.stringify({ ...m }), m.name, m.detail.deep.er[0]].join(" ");
    `),
  ).toBe("0 {} {} a 1");
});

test("an entry past the depth shown is named in brackets", async () => {
  const result = await sandbox.execute(`console.log({ a: { b: { c: { d: performance.mark("a") } } } })`);
  expect(result.logs.join("\n")).toBe("{\n  a: { b: { c: { d: [PerformanceMark] } } }\n}");
});
