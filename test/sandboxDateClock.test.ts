import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

const sleep = "const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));";

// A sleep takes none of the real time in the sandbox, so the clock a program reads
// has to move with it, or a program that times a wait finds it took no time.
describe("Date moves with the timers", () => {
  test("Date.now() shows the time a sleep took", async () => {
    const out = await logged(`${sleep} (async () => { const start = Date.now(); await sleep(1000); const took = Date.now() - start; console.log(took >= 1000 && took < 1200, Number.isInteger(took)); })()`);
    expect(out).toBe("true true");
  });

  test("new Date() shows it too, as a difference and as a time", async () => {
    const out = await logged(`${sleep} (async () => { const start = new Date(); await sleep(500); const end = new Date(); console.log(end - start >= 500 && end - start < 700, end.getTime() >= start.getTime() + 500, end > start); })()`);
    expect(out).toBe("true true true");
  });

  test("Date() as a function does as well", async () => {
    const out = await logged(`${sleep} (async () => { const before = Date.parse(new Date(Date()).toISOString()); await sleep(5000); console.log(Date.parse(new Date(Date()).toISOString()) - before >= 4000); })()`);
    expect(out).toBe("true");
  });

  test("a timer callback reads the time it was set for", async () => {
    const out = await logged(`const start = Date.now(); const seen = []; setTimeout(() => seen.push(Date.now() - start), 100); setTimeout(() => { seen.push(Date.now() - start); console.log(seen.map((n) => Math.floor(n / 100)).join()); }, 300)`);
    expect(out).toBe("1,3");
  });

  test("a throttle that reads the clock lets calls through only when time has passed", async () => {
    const out = await logged(`${sleep}
      (async () => {
        let last = 0, passed = 0;
        const throttled = () => { const now = Date.now(); if (now - last >= 100) { last = now; passed++; } };
        for (let i = 0; i < 5; i++) { throttled(); throttled(); await sleep(60); }
        console.log(passed);
      })()`);
    expect(out).toBe("3");
  });

  test("the clock is the same one performance.timeOrigin and performance.now() give", async () => {
    const out = await logged(`${sleep} (async () => { await sleep(10000); const drift = Math.abs(Date.now() - (performance.timeOrigin + performance.now())); console.log(drift < 50); })()`);
    expect(out).toBe("true");
  });
});

// What the replacement of Date must keep, checked against Node 26.13.0.
describe("Date keeps its shape", () => {
  test("it prints and converts as a built-in", async () => {
    const out = await logged(`console.log(String(Date), String(Date.now), Date, Date.prototype.constructor === Date, Object.getOwnPropertyDescriptor(Date, "prototype").writable)`);
    expect(out).toBe("function Date() { [native code] } function now() { [native code] } [Function: Date] true false");
  });

  test("arguments are read as the engine reads them", async () => {
    const out = await logged(`console.log(String(new Date(undefined)), new Date(null).getTime(), new Date(2020, 0, 2, 3, 4, 5, 6).getMilliseconds(), new Date("2020-01-02T00:00:00Z").getTime(), Date.UTC(2020, 0), new Date(0, 0).getFullYear(), new Date(2020, 0, 1) instanceof Date, new Date(new Date(5)).getTime())`);
    expect(out).toBe("Invalid Date 0 6 1577923200000 1577836800000 1900 true 5");
  });

  test("a subclass is made with the right prototype, with and without arguments", async () => {
    const out = await logged(`
      class Stamp extends Date { label() { return "L" + (this.getTime() > 1e12); } }
      const now = new Stamp(); const fixed = new Stamp(86400000);
      console.log(now.label(), fixed.toISOString(), now instanceof Date, now instanceof Stamp, Object.getPrototypeOf(fixed) === Stamp.prototype, fixed);
      console.log(Reflect.construct(Date, [0], Object) instanceof Date, Reflect.construct(Date, [0], Object).constructor === Object);
    `);
    expect(out).toBe("Ltrue 1970-01-02T00:00:00.000Z true true true Stamp 1970-01-02T00:00:00.000Z\nfalse true");
  });

  test("calling it as a function gives text and ignores its arguments", async () => {
    const out = await logged(`console.log(typeof Date(), typeof Date(0), Date(1).length > 20)`);
    expect(out).toBe("string string true");
  });
});
