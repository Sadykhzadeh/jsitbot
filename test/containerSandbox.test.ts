import { afterAll, beforeAll, describe, expect, setDefaultTimeout, spyOn, test as bunTest } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadEnv } from "../src/config/env";
import { ContainerSandboxService } from "../src/services/sandbox/container/client";
import { createSandbox } from "../src/services/sandbox/createSandbox";
import { DEFAULT_SANDBOX_OPTIONS } from "../src/services/sandbox/types";
import { CONTAINER_PLATFORM, TestContainer } from "./helpers/sandboxContainer";

// Processes start, die and are replaced here, on a machine that may be busy.
setDefaultTimeout(40_000);
const test = (name: string, run: () => void | Promise<void>) => bunTest.skipIf(!CONTAINER_PLATFORM)(name, run, 40_000);

const UNAVAILABLE = /^The sandbox is unavailable, so the code was not run/;
// One native loop, which the engine's interrupt handler never gets to stop.
const STUCK = `new Array(2 ** 32 - 1).join("ab").length`;

function quiet<T>(run: () => Promise<T>): Promise<T> {
  const spy = spyOn(console, "error").mockImplementation(() => undefined);
  return run().finally(() => spy.mockRestore());
}

/** Processes of the workers of a container. */
function workerPids(container: TestContainer): number[] {
  const out = Bun.spawnSync(["sh", "-c", `for d in /proc/[0-9]*; do awk -v d="$d" '{ sub(/.*\\) /, ""); print substr(d, 7), $2 }' "$d/stat" 2>/dev/null; done`]);
  return out.stdout
    .toString()
    .split("\n")
    .map((line) => line.split(" ").map(Number))
    .filter(([, parent]) => parent === container.process!.pid)
    .map(([pid]) => pid);
}

describe("the sandbox container", () => {
  const container = new TestContainer({ options: { timeoutMs: 3_000 } });
  let sandbox: ContainerSandboxService;

  beforeAll(() => {
    if (CONTAINER_PLATFORM) {
      container.start();
      sandbox = container.client({ restartGraceMs: 30_000, turnMs: 30_000 });
    }
  });
  afterAll(() => container.dispose());

  test("runs code and gives back what it came to", async () => {
    expect(await sandbox.execute(`console.log("hi"); [1, 2].map((n) => n * 2)`, "a")).toMatchObject({
      ok: true,
      logs: ["hi"],
      result: "[ 2, 4 ]",
      timedOut: false,
    });
    expect(await sandbox.execute("const n: number = 1;\nn.x.y", "a")).toMatchObject({ ok: false, timedOut: false });
    expect(await sandbox.execute("let a = 1;\nlet b = ;", "a")).toMatchObject({ ok: false, line: 2 });
  });

  test("carries the biggest answer a run can give", async () => {
    const wide = await sandbox.execute(`for (let i = 0; i < 60; i++) console.log("\\u4e00".repeat(3000)); "\\u4e00".repeat(5000)`, "a");

    expect(wide.ok && wide.result.length).toBe(4_000);
    expect(wide.logs).toHaveLength(50);
    expect(wide.logs.every((line) => line.length === 2_000)).toBe(true);
  });

  test("keeps the time and memory limits", async () => {
    expect(await sandbox.execute("while (true) {}", "a")).toMatchObject({ ok: false, timedOut: true, error: "Sandbox execution timed out." });
    expect(await sandbox.execute(`const k = []; while (true) k.push("x".repeat(1024 * 1024))`, "a")).toMatchObject({
      ok: false,
      timedOut: false,
      error: "Sandbox exceeded its memory limit.",
    });
  });

  test("reads the clock, the time zones and the locales after the worker gave up its files", async () => {
    const date = await sandbox.execute(`new Date(0).toLocaleString("en-US", { timeZone: "Asia/Tokyo" })`, "a");
    expect(date.ok && date.result).toBe("1/1/1970, 9:00:00 AM");
    const waited = await sandbox.execute(`await new Promise((done) => setTimeout(done, 60_000)); crypto.randomUUID().length`, "a");
    expect(waited.ok && waited.result).toBe("36");
  });

  test("answers many users at once, each with their own result", async () => {
    const answers = await Promise.all(Array.from({ length: 12 }, (_, n) => sandbox.execute(`${n} * 10`, `user ${n}`)));
    expect(answers.map((answer) => answer.ok && answer.result)).toEqual(Array.from({ length: 12 }, (_, n) => String(n * 10)));
  });

  test("leaves no file behind once an answer was taken", async () => {
    await sandbox.execute("1", "a");
    expect(readdirSync(join(container.directory, "requests"))).toEqual([]);
    for (let waited = 0; readdirSync(join(container.directory, "responses")).length > 1 && waited < 10_000; waited += 20) {
      await Bun.sleep(20);
    }
    expect(readdirSync(join(container.directory, "responses"))).toEqual(["status.json"]);
  });
});

describe("the workers of the container", () => {
  test("are never shared by two users, and one that ran is gone before long", async () => {
    const container = new TestContainer({ workers: 1, keepMs: 500, options: { timeoutMs: 5_000 } });
    container.start();
    const sandbox = container.client({ restartGraceMs: 30_000, turnMs: 30_000 });

    try {
      await sandbox.execute("1", "first");
      const [first] = workerPids(container);
      await sandbox.execute("1", "first");
      expect(workerPids(container)).toContain(first);

      await sandbox.execute("1", "second");
      const [second] = workerPids(container);
      expect(second).not.toBe(first);

      for (let waited = 0; workerPids(container).includes(second) && waited < 10_000; waited += 50) {
        await Bun.sleep(50);
      }
      expect(workerPids(container)).not.toContain(second);

      // A run that names no owner shares its worker with nobody.
      await sandbox.execute("1");
      const [unnamed] = workerPids(container);
      await sandbox.execute("1");
      expect(workerPids(container)).not.toContain(unnamed);
    } finally {
      await container.dispose();
    }
  });

  test("are killed when they do not stop at the time limit, and do not hold up another user", async () => {
    const container = new TestContainer({ options: { timeoutMs: 1_500 } });
    container.start();
    const sandbox = container.client({ restartGraceMs: 30_000, turnMs: 30_000 });

    try {
      await sandbox.execute("1", "warm");
      const stuck = sandbox.execute(STUCK, "stuck");
      const order: string[] = [];
      const other = sandbox.execute("6 * 7", "other");
      await Promise.all([stuck.then(() => order.push("stuck")), other.then(() => order.push("other"))]);

      expect(order).toEqual(["other", "stuck"]);
      expect(await other).toMatchObject({ ok: true, result: "42" });
      expect(await stuck).toMatchObject({ ok: false, timedOut: true, error: "Sandbox execution timed out." });
      expect(await sandbox.execute("6 * 7", "stuck")).toMatchObject({ ok: true, result: "42" });
    } finally {
      await container.dispose();
    }
  });

  test("have nothing in their environment, and none of the supervisor's files", async () => {
    const container = new TestContainer({ workers: 1 });
    container.start();
    const sandbox = container.client({ restartGraceMs: 30_000 });

    try {
      await sandbox.execute("1", "a");
      const [pid] = workerPids(container);
      const read = (command: string) => Bun.spawnSync(["sh", "-c", command]).stdout.toString();
      expect(read(`tr '\\0' '\\n' < /proc/${pid}/environ`).trim()).toBe("");
      expect(read(`ls -l /proc/${pid}/fd`)).not.toContain(container.directory);
    } finally {
      await container.dispose();
    }
  });
});

describe("a sandbox that fails", () => {
  test("in the middle of a run ends that run, and is used again once it is back", async () => {
    const container = new TestContainer({ options: { timeoutMs: 3_000 } });
    container.start();
    const sandbox = container.client({ restartGraceMs: 30_000, turnMs: 30_000 });

    try {
      await sandbox.execute("1", "a");
      const running = sandbox.execute("while (true) {}", "a");
      await Bun.sleep(200);
      await container.kill();
      container.start();

      expect(await running).toMatchObject({ ok: false, timedOut: false, error: "The sandbox crashed while running this code." });
      expect(await sandbox.execute("6 * 7", "a")).toMatchObject({ ok: true, result: "42" });
    } finally {
      await container.dispose();
    }
  });

  test("to answer does not hold a run for ever", async () => {
    const container = new TestContainer();
    const sandbox = container.client({ turnMs: 300 });
    const status = () => JSON.stringify({ instance: "a".repeat(32), at: Date.now(), bootId: "x", refusal: null });
    writeFileSync(join(container.directory, "responses/status.json"), status());

    try {
      const answer = await quiet(() => sandbox.execute("1", "a"));
      expect(answer).toMatchObject({ ok: false, timedOut: true, error: "The sandbox did not answer in time." });
      expect(readdirSync(join(container.directory, "requests"))).toEqual([]);
    } finally {
      await container.dispose();
    }
  });

  test("with an answer that is no answer gets it thrown away", async () => {
    const container = new TestContainer();
    const responses = join(container.directory, "responses");
    const requests = join(container.directory, "requests");
    writeFileSync(join(container.directory, "private"), JSON.stringify({ ok: true, logs: [], result: "private", durationMs: 1, timedOut: false, truncated: false }));

    try {
      for (const forge of [
        (name: string) => symlinkSync("../private", join(responses, name)),
        (name: string) => writeFileSync(join(responses, name), "x".repeat(600 * 1024)),
        (name: string) => writeFileSync(join(responses, name), "[]"),
      ]) {
        writeFileSync(join(responses, "status.json"), JSON.stringify({ instance: "a".repeat(32), at: Date.now(), bootId: "x", refusal: null }));
        const sandbox = container.client();
        const answer = quiet(() => sandbox.execute("1", "a"));
        let name: string | undefined;
        while (!(name = readdirSync(requests).find((entry) => entry.endsWith(".json")))) {
          await Bun.sleep(1);
        }
        forge(name);
        expect(await answer).toMatchObject({ ok: false, error: "The sandbox gave an answer that could not be read." });
      }
    } finally {
      await container.dispose();
    }
  });
});

describe("the bot refuses to run code", () => {
  const directory = mkdtempSync(join(tmpdir(), "jsitbot-refuse-"));
  afterAll(() => rmSync(directory, { recursive: true, force: true }));

  test("when there is no sandbox, and says so in the log once", async () => {
    const lines: string[] = [];
    const spy = spyOn(console, "error").mockImplementation((line: string) => void lines.push(line));
    try {
      const sandbox = new ContainerSandboxService({ directory: join(directory, "missing"), restartGraceMs: 0 });
      expect(await sandbox.execute("1", "a")).toMatchObject({ ok: false, timedOut: false, error: expect.stringMatching(UNAVAILABLE) });
      expect(await sandbox.execute("1", "b")).toMatchObject({ ok: false, error: expect.stringMatching(UNAVAILABLE) });
    } finally {
      spy.mockRestore();
    }
    expect(lines).toEqual(["Code is not being run: no sandbox is running"]);
  });

  test("when the sandbox is not under gVisor", async () => {
    // Started as the container starts it, on a kernel that may or may not be gVisor's.
    const container = new TestContainer({ checked: true });
    container.start();
    try {
      // The bot of this test shares its kernel with the sandbox, as it would with a container run by runc.
      const sandbox = container.client({ allowSameKernel: false, restartGraceMs: 30_000 });
      expect(await quiet(() => sandbox.execute("1", "a"))).toMatchObject({ ok: false, error: expect.stringMatching(UNAVAILABLE) });
      const sameUser = container.client({ allowSameUser: false, restartGraceMs: 30_000 });
      expect(await quiet(() => sameUser.execute("1", "a"))).toMatchObject({ ok: false, error: expect.stringMatching(UNAVAILABLE) });
      expect(readdirSync(join(container.directory, "requests"))).toEqual([]);
    } finally {
      await container.dispose();
    }
  });

  test("when the sandbox itself says it is not shut in", async () => {
    const container = new TestContainer({ refusal: "it has a network interface" });
    container.start();
    try {
      const sandbox = container.client({ restartGraceMs: 30_000 });
      expect(await quiet(() => sandbox.execute("1", "a"))).toMatchObject({ ok: false, error: expect.stringMatching(UNAVAILABLE) });
    } finally {
      await container.dispose();
    }
  });

  test("when the status is old, or is a link", async () => {
    const responses = join(directory, "responses");
    mkdirSync(responses);
    mkdirSync(join(directory, "requests"));
    const sandbox = new ContainerSandboxService({ directory, restartGraceMs: 0, allowSameUser: true, allowSameKernel: true });

    writeFileSync(join(responses, "status.json"), JSON.stringify({ instance: "a".repeat(32), at: Date.now() - 60_000, bootId: "x", refusal: null }));
    expect(await quiet(() => sandbox.execute("1", "a"))).toMatchObject({ ok: false, error: expect.stringMatching(UNAVAILABLE) });

    rmSync(join(responses, "status.json"));
    writeFileSync(join(directory, "elsewhere"), JSON.stringify({ instance: "a".repeat(32), at: Date.now(), bootId: "x", refusal: null }));
    symlinkSync("../elsewhere", join(responses, "status.json"));
    expect(await quiet(() => sandbox.execute("1", "a"))).toMatchObject({ ok: false, error: expect.stringMatching(UNAVAILABLE) });
  });

  bunTest("unless a setting for development says otherwise", async () => {
    const token = "123456789:AAH-valid_token0123456789abcdefghijk";
    expect(loadEnv({ BOT_TOKEN: token }).unsafeLocalSandbox).toBe(false);
    expect(loadEnv({ BOT_TOKEN: token, UNSAFE_LOCAL_SANDBOX: "" }).unsafeLocalSandbox).toBe(false);
    expect(loadEnv({ BOT_TOKEN: token, UNSAFE_LOCAL_SANDBOX: "1" }).unsafeLocalSandbox).toBe(true);
    expect(() => loadEnv({ BOT_TOKEN: token, UNSAFE_LOCAL_SANDBOX: "true" })).toThrow(/UNSAFE_LOCAL_SANDBOX/);

    expect(await createSandbox({})).toBeInstanceOf(ContainerSandboxService);
  });

  bunTest("and the container runs with the limits the bot is configured with", () => {
    const { sandbox } = loadEnv({ BOT_TOKEN: "123456789:AAH-valid_token0123456789abcdefghijk" });
    expect(DEFAULT_SANDBOX_OPTIONS).toMatchObject(sandbox);
  });
});
