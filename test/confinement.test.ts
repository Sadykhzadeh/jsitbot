import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { CONTAINER_PLATFORM } from "./helpers/sandboxContainer";

const PROBE = fileURLToPath(new URL("./helpers/confinedProbe.ts", import.meta.url));
const FAKE_TOKEN = "123456789:FAKE-canary-token-0123456789abcdef";

// musl names its library otherwise; the filter itself knows both.
const HAS_GLIBC = CONTAINER_PLATFORM && ["/lib/x86_64-linux-gnu/libc.so.6", "/lib64/libc.so.6", "/usr/lib/libc.so.6"].some((path) => existsSync(path));

describe("native code in a confined worker", () => {
  const directory = mkdtempSync(join(tmpdir(), "jsitbot-confined-"));
  afterAll(() => rmSync(directory, { recursive: true, force: true }));

  test.skipIf(!HAS_GLIBC)(
    "reaches no file, no network and no other process, even of its own user",
    async () => {
      const secretFile = join(directory, "token");
      writeFileSync(secretFile, FAKE_TOKEN, { mode: 0o600 });
      // Stands for the bot, or for the worker of another user: same uid, a token in its environment.
      const victim = Bun.spawn(["sleep", "30"], { env: { BOT_TOKEN: FAKE_TOKEN } });

      try {
        const probe = Bun.spawn([process.execPath, "run", "--no-env-file", PROBE, secretFile, String(victim.pid)], {
          stdout: "pipe",
          stderr: "pipe",
          env: {},
        });
        const [out, errors] = await Promise.all([new Response(probe.stdout).text(), new Response(probe.stderr).text()]);
        expect(errors).toBe("");
        const { before, after, tried } = JSON.parse(out) as { before: string[]; after: string[]; tried: number };

        expect(before).toHaveLength(7);
        expect(tried).toBeGreaterThan(50);
        expect(after).toEqual([]);
        expect(readFileSync(secretFile, "utf8")).toBe(FAKE_TOKEN);
        expect(readdirSync(directory)).toEqual(["token"]);
        expect(victim.exitCode).toBeNull();
      } finally {
        victim.kill();
      }
    },
    30_000,
  );
});
