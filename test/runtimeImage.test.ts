import { describe, expect, spyOn, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import * as images from "../src/services/sandbox/runtimeImage";
import { createCappedModule } from "../src/services/sandbox/wasmHeap";

// The first runtime is evaluated and every later one is a copy of its memory, so
// whatever is in the image is in every run.
const create = () => new QuickJsSandboxService({ timeoutMs: 10_000 });

async function output(sandbox: QuickJsSandboxService, code: string): Promise<string> {
  const execution = await sandbox.execute(code);
  return execution.ok ? execution.result : execution.error;
}

describe("runtimes copied from the first one", () => {
  test("the guest runtime is evaluated once and copied after that", async () => {
    const take = spyOn(images, "takeImage");
    const restore = spyOn(images, "restoreImage");
    try {
      const sandbox = create();
      for (let run = 1; run <= 4; run++) {
        expect(await output(sandbox, `${run} * 2`)).toBe(String(run * 2));
      }
      await sandbox.warmUp();

      expect(take).toHaveBeenCalledTimes(1);
      expect(restore.mock.calls.length).toBeGreaterThanOrEqual(3);
    } finally {
      take.mockRestore();
      restore.mockRestore();
    }
  });

  test("no two runs get the same random numbers", async () => {
    const sandbox = create();
    const seen = new Set<string>();
    for (let run = 0; run < 6; run++) {
      const result = await output(sandbox, `[Math.random(), Math.random(), crypto.randomUUID()].join()`);
      result.split(",").forEach((value) => seen.add(value));
    }

    expect(seen.size).toBe(18);
  });

  test("Math.random stays within its range and spreads over it", async () => {
    const sandbox = create();
    await sandbox.execute("1");

    expect(
      await output(
        sandbox,
        `const n = Array.from({ length: 2000 }, Math.random);
         [n.every((x) => x >= 0 && x < 1), new Set(n).size, new Set(n.map((x) => Math.floor(x * 10))).size]`,
      ),
    ).toBe("[ true, 2000, 10 ]");
  });

  test("what a program changes in its world is not in the next copy", async () => {
    const sandbox = create();
    for (let run = 0; run < 3; run++) {
      const code = `
        const before = [typeof leaked, [].extra, Object.keys(globalThis).includes("leaked"), Array.prototype.map.name];
        globalThis.leaked = 1;
        Array.prototype.extra = 2;
        Array.prototype.map = () => "broken";
        JSON.stringify = null;
        before.join();`;
      expect(await output(sandbox, code)).toBe("undefined,,false,map");
    }
  });

  test("a copy has the whole environment: timers, errors with their lines, parts loaded on demand", async () => {
    const sandbox = create();
    await sandbox.execute("1");

    const slept = await sandbox.execute(`await new Promise((r) => setTimeout(r, 500)); console.log("woke"); 1`);
    expect(slept.logs).toEqual(["woke"]);
    const failed = await sandbox.execute(`const user = null;\nuser.name`);
    expect(failed.ok ? failed.result : [failed.line, failed.error]).toEqual([
      2,
      "TypeError: Cannot read properties of null (reading 'name')",
    ]);
    expect(await output(sandbox, `new URL("/b", "https://a.az/x").href + new Intl.NumberFormat("de").format(1234.5)`)).toBe(
      "https://a.az/b1.234,5",
    );
  });

  test("the memory and stack limits hold in a copy", async () => {
    const sandbox = create();
    await sandbox.execute("1");

    const bomb = await sandbox.execute(`const kept = []; while (true) kept.push("x".repeat(1024 * 1024))`);
    expect(bomb.ok ? bomb.result : bomb.error).toContain("memory limit");
    expect(await output(sandbox, `(function f() { return f() + 1 })()`)).toContain("Maximum call stack size exceeded");
  });

  test("runtimes are evaluated in full when the state of Math.random is not found", async () => {
    const find = spyOn(images, "findRandomState").mockReturnValue(undefined);
    const restore = spyOn(images, "restoreImage");
    try {
      const sandbox = create();
      const first = await output(sandbox, "Math.random()");
      const second = await output(sandbox, "Math.random()");

      expect(Number(first)).toBeWithin(0, 1);
      expect(second).not.toBe(first);
      expect(restore).not.toHaveBeenCalled();
    } finally {
      find.mockRestore();
      restore.mockRestore();
    }
  });
});

describe("the image of a runtime", () => {
  const LIMIT = 64 * 1024 * 1024;

  test("makes the memory of another instance the same, and leaves out what neither has touched", async () => {
    const first = await createCappedModule(LIMIT);
    first.newRuntime().newContext();
    const before = images.pagesInUse(first);
    const memory = new Uint8Array(first.getWasmMemory().buffer);
    // The work after the first look clears a page that was in use and starts one that was not.
    const cleared = before.at(-1)! * 4096;
    memory.fill(0, cleared, cleared + 4096);
    memory.fill(7, memory.length - 4096);
    const image = images.takeImage(first, 0, before);

    const second = await createCappedModule(LIMIT);
    second.newRuntime().newContext();
    images.restoreImage(second, image);

    expect(Buffer.compare(new Uint8Array(second.getWasmMemory().buffer), memory)).toBe(0);
    expect(image.parts.reduce((size, part) => size + part.bytes.length, 0)).toBeLessThan(memory.length / 4);
  });
});

describe("the state of Math.random", () => {
  test("is found in a context that has not used it, and is what decides the numbers", async () => {
    const numbers = async () => {
      const from = Date.now();
      const module = await createCappedModule(64 * 1024 * 1024);
      const context = module.newRuntime().newContext();
      const at = images.findRandomState(module, from, Date.now());
      new BigUint64Array(module.getWasmMemory().buffer)[at! / 8] = 42n;
      return context.unwrapResult(context.evalCode("[Math.random(), Math.random()].join()")).consume(context.getString);
    };

    expect(await numbers()).toBe(await numbers());
  });

  test("is not guessed when more than one place could be it", async () => {
    const from = Date.now();
    const module = await createCappedModule(64 * 1024 * 1024);
    module.newRuntime().newContext();
    const words = new BigUint64Array(module.getWasmMemory().buffer);
    words[words.length - 1] = BigInt(from) * 1000n;
    words[words.length - 2] = BigInt(from) * 1000n;

    expect(images.findRandomState(module, from, Date.now())).toBeUndefined();
  });
});
