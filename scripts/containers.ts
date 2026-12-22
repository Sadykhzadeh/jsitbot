// Two real containers and what lies between them: this script is started once
// as the bot and once as the sandbox, on the same directory, and says how long
// a run takes and that the sandbox finds nothing of the bot.
//
//   bun run scripts/containers.ts sandbox <directory>   under gVisor, without a network
//   bun run scripts/containers.ts bot <directory>       in an ordinary container
//   bun run scripts/containers.ts local                 the same runs in a child process, to compare with
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { ContainerSandboxService } from "../src/services/sandbox/container/client";
import { serveSandbox } from "../src/services/sandbox/container/serve";
import { ProcessSandboxService } from "../src/services/sandbox/processSandbox";
import type { SandboxService } from "../src/services/sandbox/types";

const FAKE_TOKEN = "123456789:FAKE-canary-token-0123456789abcdef";
const TOKEN_FILE = "/tmp/jsitbot-canary-token";
const WAIT_MS = 240_000;

const PROGRAMS: Array<[name: string, code: string]> = [
  ["simple", "1 + 1"],
  ["console and objects", `const xs = [1, 2, 3].map((n) => ({ n, square: n * n })); console.log(xs); xs.length`],
  ["heavier", `const xs = Array.from({ length: 20000 }, (_, i) => (i * 7919) % 20011).sort((a, b) => a - b); let t = 0; for (let i = 0; i < 300000; i++) t += xs[i % xs.length]; t`],
];
const WARM_RUNS = 100;
const COLD_RUNS = 25;

const [role, directory = ""] = process.argv.slice(2);

function summary(samples: number[]): string {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))].toFixed(1).padStart(7);
  return `median ${at(0.5)} ms   p95 ${at(0.95)} ms   (${samples.length} runs)`;
}

async function until(done: () => boolean, what: string): Promise<void> {
  const startedAt = Date.now();
  while (!done()) {
    if (Date.now() - startedAt > WAIT_MS) {
      console.error(`Gave up waiting for ${what}`);
      process.exit(1);
    }
    await Bun.sleep(20);
  }
}

async function measure(sandbox: SandboxService, freshUsers: boolean): Promise<void> {
  const timed = async (code: string, owner: string) => {
    const startedAt = performance.now();
    const execution = await sandbox.execute(code, owner);
    if (!execution.ok) {
      throw new Error(`A run failed: ${execution.error}`);
    }
    return performance.now() - startedAt;
  };

  console.log(`first run, sandbox ready: ${(await timed("1 + 1", "first")).toFixed(1)} ms`);
  for (const [name, code] of PROGRAMS) {
    if (freshUsers) {
      const cold: number[] = [];
      for (let run = 0; run < COLD_RUNS; run++) {
        // Long enough for a spare worker to be ready again, as between two people.
        await Bun.sleep(1_200);
        cold.push(await timed(code, `${name} ${run}`));
      }
      console.log(`  ${name.padEnd(20)} new user      ${summary(cold)}`);
    }
    const warm: number[] = [];
    await timed(code, "regular");
    for (let run = 0; run < WARM_RUNS; run++) {
      await Bun.sleep(30);
      warm.push(await timed(code, "regular"));
    }
    console.log(`  ${name.padEnd(20)} same user     ${summary(warm)}`);
  }
}

if (role === "local") {
  const startedAt = performance.now();
  const sandbox = new ProcessSandboxService();
  await sandbox.warmUp();
  console.log(`ready after ${(performance.now() - startedAt).toFixed(0)} ms`);
  await measure(sandbox, false);
  await sandbox.dispose();
} else if (role === "bot") {
  mkdirSync(join(directory, "requests"), { recursive: true });
  mkdirSync(join(directory, "responses"), { recursive: true });
  process.env.BOT_TOKEN = FAKE_TOKEN;
  writeFileSync(TOKEN_FILE, FAKE_TOKEN, { mode: 0o600 });
  // A process with the token in its environment, as the bot itself is in production.
  const holder = Bun.spawn(["sleep", "600"], { env: { BOT_TOKEN: FAKE_TOKEN, PATH: process.env.PATH ?? "" } });
  writeFileSync(join(directory, "bot"), String(holder.pid));
  await until(() => existsSync(join(directory, "sandbox")), "the sandbox container");

  // Both containers have one uid here, which the bot would refuse. The kernels are two, and that is checked.
  const sandbox = new ContainerSandboxService({ directory, allowSameUser: true, restartGraceMs: 30_000 });
  const strict = new ContainerSandboxService({ directory, restartGraceMs: 0 });
  await sandbox.warmUp();
  const refused = await strict.execute("1 + 1", "a");
  console.log(`a sandbox with the bot's own uid is refused: ${!refused.ok}`);
  await measure(sandbox, true);
  writeFileSync(join(directory, "measured"), "");
  await until(() => existsSync(join(directory, "searched")), "the search in the sandbox");
  console.log(readFileSync(join(directory, "searched"), "utf8"));
  holder.kill();
} else if (role === "sandbox") {
  await until(() => existsSync(join(directory, "bot")), "the bot container");
  writeFileSync(join(directory, "sandbox"), "");
  void serveSandbox(directory);
  await until(() => existsSync(join(directory, "measured")), "the measurements");

  // Everything this uid can read here, outside what the test itself brought along.
  const found: string[] = [];
  let files = 0;
  const look = (path: string, depth: number) => {
    for (const entry of (() => { try { return readdirSync(path, { withFileTypes: true }); } catch { return []; } })()) {
      const full = join(path, entry.name);
      if (["/w", "/c", "/sys", "/dev", "/usr"].includes(full) || (path === "/proc" && !/^\d+$/.test(entry.name))) {
        continue;
      }
      if (entry.isDirectory() && depth < 6 && !/^\/proc\/\d+\/(task|cwd|root|map_files)$/.test(full)) {
        look(full, depth + 1);
      } else if (entry.isFile() && !/\/(kmsg|mem|pagemap|clear_refs)$/.test(full)) {
        files++;
        try {
          if (readFileSync(full).includes(FAKE_TOKEN.slice(10))) found.push(full);
        } catch {
          // Not readable, so nothing to find.
        }
      }
    }
  };
  look("/", 0);
  const pids = readdirSync("/proc").filter((name) => /^\d+$/.test(name));
  const commands = pids.map((pid) => { try { return readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0").slice(0, 4).join(" ").slice(0, 60); } catch { return "?"; } });
  const own = found.filter((file) => !commands.length || !/^\/proc\/\d+\//.test(file) || !file.endsWith("cmdline"));
  writeFileSync(
    join(directory, "searched"),
    [
      `searched ${files} files from inside the sandbox; with the bot's token: ${own.length === 0 ? "none" : own.join(", ")}`,
      `the bot's token file is there: ${existsSync(TOKEN_FILE)}`,
      `processes in sight: ${commands.join(" | ")}`,
      `interfaces: ${readFileSync("/proc/net/dev", "utf8").split("\n").slice(2).map((line) => line.split(":")[0].trim()).filter(Boolean).join(", ")}`,
    ].join("\n"),
  );
  await Bun.sleep(500);
  process.exit(own.length === 0 ? 0 : 1);
} else {
  console.error("Usage: bun run scripts/containers.ts <sandbox|bot> <directory>, or local");
  process.exit(2);
}
