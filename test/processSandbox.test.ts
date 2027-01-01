import { afterAll, describe, expect, setDefaultTimeout, spyOn, test as bunTest } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createSandbox } from "../src/services/sandbox/createSandbox";
import { ProcessSandboxService, childCommand, childEnvironment } from "../src/services/sandbox/processSandbox";

// These wait for child processes to start, be killed and be replaced.
setDefaultTimeout(30_000);

// Starting, killing and replacing processes takes a loaded machine a good while,
// and the default of five seconds a test is not about how long that takes.
const test = (name: string, run: () => void | Promise<void>) => bunTest(name, run, 30_000);

// The clock of a run counts real time, so a run that has to give an answer gets
// one that a machine busy with other work does not run out for it.
const options = {
  timeoutMs: 3_000,
  memoryLimitBytes: 64 * 1024 * 1024,
};
const sandbox = new ProcessSandboxService(options);
// For runs that are there to run out of time.
const quickOptions = { ...options, timeoutMs: 300 };
const quick = new ProcessSandboxService(quickOptions);

afterAll(async () => {
  await sandbox.dispose();
  await quick.dispose();
});

// One native loop: QuickJS never gets a chance to interrupt it, and on its own
// it holds the thread for minutes.
const STUCK = `new Array(2 ** 32 - 1).join("ab").length`;

async function childOf(service: ProcessSandboxService): Promise<Bun.Subprocess> {
  return (await (service as unknown as { child: Promise<{ process: Bun.Subprocess }> }).child).process;
}

describe("ProcessSandboxService", () => {
  test("runs code in the child process and returns the result with its logs", async () => {
    const result = await sandbox.execute(`
      console.log("from the child");
      return [1, 2, 3].map((n) => n * 2).join(",");
    `);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.result).toBe("2,4,6");
      expect(result.logs).toEqual(["from the child"]);
    }
  });

  test("answers requests that arrive together, in order", async () => {
    const results = await Promise.all([
      sandbox.execute("1"),
      sandbox.execute("2"),
      sandbox.execute("3"),
      sandbox.execute("while (true) {}"),
      sandbox.execute("4"),
    ]);

    expect(results.map((r) => (r.ok ? r.result : r.error))).toEqual([
      "1",
      "2",
      "3",
      "Sandbox execution timed out.",
      "4",
    ]);
  });

  test("keeps the limits that hold in-process", async () => {
    const loop = await quick.execute("while (true) {}");
    expect(loop.ok).toBe(false);
    expect(loop.timedOut).toBe(true);

    const bomb = await sandbox.execute(`
      const kept = [];
      while (true) kept.push("x".repeat(1024 * 1024));
    `);
    expect(bomb.ok).toBe(false);
    if (!bomb.ok) {
      expect(bomb.error).toBe("Sandbox exceeded its memory limit.");
    }
  });

  test("does not freeze the bot while guest code spins", async () => {
    // A guest that spun in this process would leave the event loop no turn at all.
    let turns = 0;
    const interval = setInterval(() => turns++, 5);
    const result = await sandbox.execute("while (true) {}");
    clearInterval(interval);

    expect(result.timedOut).toBe(true);
    expect(turns).toBeGreaterThan(5);
  });

  test("kills a native call that ignores the interrupt handler, then recovers", async () => {
    await sandbox.warmUp();
    const child = await childOf(sandbox);

    const result = await sandbox.execute(STUCK);
    expect(result.ok).toBe(false);
    expect(result.timedOut).toBe(true);
    if (!result.ok) {
      expect(result.error).toBe("Sandbox execution timed out.");
    }
    await child.exited;
    expect(child.signalCode).toBe("SIGKILL");

    const next = await sandbox.execute("21 * 2");
    expect(next.ok).toBe(true);
    if (next.ok) {
      expect(next.result).toBe("42");
    }
  });

  test("gives up on a stuck native call soon after the guest's clock ran out", async () => {
    // The bot waits 400 ms past the timeout from the moment it sent the run, and once
    // the child has said that the guest's clock started, 150 ms past it from there. How
    // late a timer fires is up to the machine, so this looks at which of the two waits
    // ended the run and how long it was. The first is held back, so that a child that is
    // slow to say it started cannot lose to it.
    await quick.warmUp();
    const setTimer = globalThis.setTimeout;
    const waits: number[] = [];
    let endedBy: number | undefined;
    const schedule = spyOn(globalThis, "setTimeout").mockImplementation(((wake: () => void, ms: number) => {
      const isFirst = waits.push(ms) === 1;
      return setTimer(() => {
        endedBy = ms;
        wake();
      }, isFirst ? 20_000 : ms);
    }) as typeof setTimeout);

    try {
      const result = await quick.execute(STUCK);

      expect(result.timedOut).toBe(true);
      expect(waits.slice(0, 2)).toEqual([quickOptions.timeoutMs + 400, quickOptions.timeoutMs + 150]);
      expect(endedBy).toBe(quickOptions.timeoutMs + 150);
    } finally {
      schedule.mockRestore();
    }
  });

  test("killed runs do not eat into the budget of the next one", async () => {
    // Two of them take longer than the next run may wait for its answer.
    const service = new ProcessSandboxService({ ...options, timeoutMs: 1_500 });
    const killed = [service.execute(STUCK), service.execute(STUCK)];
    const next = service.execute("6 * 7");

    try {
      for (const run of killed) {
        expect((await run).timedOut).toBe(true);
      }
      const result = await next;
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.result).toBe("42");
      }
    } finally {
      await service.dispose();
    }
  });
});

describe("createSandbox", () => {
  test("hands back a process-backed sandbox that is ready to answer", async () => {
    const created = await createSandbox(options);

    try {
      expect(created).toBeInstanceOf(ProcessSandboxService);

      const result = await created.execute("1 + 1");
      expect(result.ok).toBe(true);
    } finally {
      await created.dispose?.();
    }
  });
});

describe("the child process", () => {
  test("is a separate process that goes away when the service is disposed", async () => {
    const service = new ProcessSandboxService(options);
    await service.warmUp();
    const child = await childOf(service);

    expect(child.pid).not.toBe(process.pid);
    expect(child.killed).toBe(false);

    await service.dispose();
    expect(child.killed).toBe(true);
  });

  test("reports a crash and recovers", async () => {
    const service = new ProcessSandboxService(options);
    await service.warmUp();
    const child = await childOf(service);

    const running = service.execute("while (true) {}");
    await new Promise((resolve) => setTimeout(resolve, 100));
    child.kill("SIGKILL");
    const crashed = await running;

    expect(crashed.ok).toBe(false);
    expect(crashed.timedOut).toBe(false);
    if (!crashed.ok) {
      expect(crashed.error).toBe("The sandbox crashed while running this code.");
    }

    const next = await service.execute("20 + 22");
    expect(next.ok && next.result).toBe("42");
    await service.dispose();
  });

  test("is replaced as soon as it dies, not when the next run asks", async () => {
    const service = new ProcessSandboxService(options);
    await service.warmUp();
    const child = await childOf(service);

    // Only a process that has been running a while is replaced right away.
    await new Promise((resolve) => setTimeout(resolve, 2_100));
    child.kill("SIGKILL");
    await child.exited;

    // Nothing asks for a run, so a replacement shows up only if the service starts it. A loaded
    // machine takes a while to do that, which is why this waits for it instead of for a set time.
    let replacement: Bun.Subprocess | undefined;
    for (let waited = 0; waited < 20_000 && !replacement; waited += 50) {
      const current = (service as unknown as { child?: Promise<{ process: Bun.Subprocess }> }).child;
      const started = current && (await current.catch(() => undefined))?.process;
      if (started && started.pid !== child.pid) {
        replacement = started;
      } else {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }

    expect(replacement).toBeDefined();
    expect(replacement!.exitCode).toBeNull();
    await service.dispose();
  });

  test("is started again if it died while idle", async () => {
    const service = new ProcessSandboxService(options);
    await service.warmUp();
    const child = await childOf(service);

    child.kill("SIGKILL");
    await child.exited;

    const result = await service.execute("1 + 1");
    expect(result.ok && result.result).toBe("2");
    await service.dispose();
  });

  test("a child that cannot be spawned starts no timer that would fire later", async () => {
    const spawn = spyOn(Bun, "spawn").mockImplementation(() => {
      throw new Error("spawn EAGAIN");
    });
    const schedule = spyOn(globalThis, "setTimeout");

    try {
      const service = new ProcessSandboxService(options);
      await expect(service.warmUp()).rejects.toThrow("spawn EAGAIN");
      expect(schedule).not.toHaveBeenCalled();
    } finally {
      spawn.mockRestore();
      schedule.mockRestore();
    }
  });

  test("gets none of the bot's configuration", () => {
    const original = { token: process.env.BOT_TOKEN, other: process.env.SOME_SECRET };
    process.env.BOT_TOKEN = "123:secret";
    process.env.SOME_SECRET = "hunter2";

    try {
      const environment = childEnvironment();

      expect(Object.keys(environment)).not.toContain("BOT_TOKEN");
      expect(Object.keys(environment)).not.toContain("SOME_SECRET");
      expect(Object.values(environment).join(" ")).not.toContain("secret");
      expect(environment.PATH).toBe(process.env.PATH as string);
    } finally {
      if (original.token === undefined) delete process.env.BOT_TOKEN;
      else process.env.BOT_TOKEN = original.token;
      if (original.other === undefined) delete process.env.SOME_SECRET;
      else process.env.SOME_SECRET = original.other;
    }
  });

  test("a compiled bot starts the compiled child, not a source file it does not have", () => {
    const command = childCommand("/$bunfs/root/src/services/sandbox/sandboxChild.ts");

    expect(command.slice(0, 2)).toEqual([process.execPath, "--aot-program-file"]);
    expect(command[2]).toEndWith("sandboxChild.aot");
  });

  test("a .env file in the working directory does not reach the child", async () => {
    const directory = mkdtempSync(join(tmpdir(), "jsitbot-env-"));

    try {
      writeFileSync(join(directory, ".env"), "BOT_TOKEN=from-dotenv\n");
      writeFileSync(join(directory, "probe.ts"), "console.log(JSON.stringify(Bun.env.BOT_TOKEN ?? null));\n");

      const probe = Bun.spawn(childCommand(join(directory, "probe.ts")), {
        cwd: directory,
        env: childEnvironment(),
        stdout: "pipe",
        stderr: "ignore",
      });

      expect((await new Response(probe.stdout).text()).trim()).toBe("null");
      await probe.exited;
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  test("runs guest code in the time zone the bot was started with", async () => {
    const original = process.env.TZ;
    process.env.TZ = "Asia/Kathmandu";
    const service = new ProcessSandboxService(options);

    try {
      const result = await service.execute("new Date(2026, 0, 1).getTimezoneOffset()");
      expect(result.ok && result.result).toBe("-345");
    } finally {
      await service.dispose();
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });

  test("a killed native loop leaves nothing behind to eat the memory", async () => {
    const service = new ProcessSandboxService(quickOptions);
    await service.warmUp();
    const exits: Array<Promise<number>> = [];

    for (let round = 0; round < 3; round++) {
      const child = await childOf(service);
      exits.push(child.exited);

      const result = await service.execute(STUCK);
      expect(result.timedOut).toBe(true);
    }

    // Each killed process is gone as soon as it is killed, not seconds later.
    const settled = await Promise.race([
      Promise.all(exits).then(() => "exited"),
      new Promise((resolve) => setTimeout(() => resolve("still running"), 3_000)),
    ]);
    expect(settled).toBe("exited");
    await service.dispose();
  });
});
