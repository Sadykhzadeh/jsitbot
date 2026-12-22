// What the container itself has to guarantee, whatever happens to the confined
// workers in it: run by `bun test test/gvisor` in a container started the way
// the sandbox is. README.md has the command. Anywhere else it is skipped, and
// says so; with REQUIRE_GVISOR=1 being skipped is a failure.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createSocket } from "node:dgram";
import { lookup } from "node:dns/promises";
import { readFileSync, readdirSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";

import type { ContainerSandboxService } from "../../src/services/sandbox/container/client";
import { findWeakness, lookAround } from "../../src/services/sandbox/container/isolation";
import { readStatus } from "../../src/services/sandbox/container/protocol";
import { TestContainer, UNDER_GVISOR } from "../helpers/sandboxContainer";

const REQUIRED = process.env.REQUIRE_GVISOR === "1";
if (!UNDER_GVISOR && !REQUIRED) {
  console.warn("SKIPPED: test/gvisor needs a container run by gVisor without a network. See \"The sandbox container\" in README.md");
}

/** Resolves to what came of it: "reached", or the reason why not. */
function tcp(options: { host?: string; port?: number; path?: string }): Promise<string> {
  return new Promise((resolve) => {
    const socket = connect(options as never);
    const end = (outcome: string) => {
      socket.destroy();
      resolve(outcome);
    };
    socket.setTimeout(2_000, () => end("no answer"));
    socket.on("connect", () => end("reached"));
    socket.on("error", (error: NodeJS.ErrnoException) => end(error.code ?? "error"));
  });
}

function udp(host: string, port: number): Promise<string> {
  return new Promise((resolve) => {
    const socket = createSocket("udp4");
    const end = (outcome: string) => {
      clearTimeout(timer);
      socket.close();
      resolve(outcome);
    };
    const timer = setTimeout(() => end("no answer"), 2_000);
    socket.on("message", () => end("reached"));
    socket.on("error", (error: NodeJS.ErrnoException) => end(error.code ?? "error"));
    // A DNS query for the root.
    socket.send(Buffer.from("00010100000100000000000000000200 01".replace(" ", ""), "hex"), port, host, (error) => {
      if (error) end((error as NodeJS.ErrnoException).code ?? "error");
    });
  });
}

describe.skipIf(!UNDER_GVISOR && !REQUIRED)("a process in the sandbox container that nothing else confines", () => {
  test("is in surroundings the sandbox accepts", () => {
    expect(findWeakness(lookAround())).toBeUndefined();
  });

  test("reaches nothing over the network", async () => {
    const outcomes = await Promise.all([
      tcp({ host: "1.1.1.1", port: 443 }),
      tcp({ host: "149.154.167.220", port: 443 }),
      tcp({ host: "172.17.0.1", port: 22 }),
      tcp({ host: "172.20.0.1", port: 443 }),
      tcp({ host: "169.254.169.254", port: 80 }),
      tcp({ host: "2606:4700:4700::1111", port: 443 }),
      udp("1.1.1.1", 53),
      udp("127.0.0.11", 53),
      lookup("api.telegram.org").then(() => "reached", (error) => error.code ?? "error"),
    ]);

    expect(outcomes).not.toContain("reached");
    expect(readFileSync("/proc/net/route", "utf8").trim().split("\n")).toHaveLength(1);
  });

  test("finds no unix socket of the host, neither by path nor by name", async () => {
    for (const path of ["/var/run/docker.sock", "/run/docker.sock", "/run/containerd/containerd.sock", "/run/dbus/system_bus_socket"]) {
      expect(await tcp({ path })).not.toBe("reached");
    }
    const names = readFileSync("/proc/net/unix", "utf8").split("\n").slice(1).map((line) => line.trim().split(/\s+/)[7]).filter(Boolean);
    expect(names).toEqual([]);
  });

  test("sees only processes of its own container, and no token in any of them", () => {
    const pids = readdirSync("/proc").filter((name) => /^\d+$/.test(name));
    // The host has hundreds; this container has a shell, an init and the tests.
    expect(pids.length).toBeLessThan(40);
    for (const pid of pids) {
      let environ = "";
      try {
        environ = readFileSync(`/proc/${pid}/environ`, "utf8");
      } catch {
        continue;
      }
      expect(environ).not.toMatch(/\d{6,}:[A-Za-z0-9_-]{20,}|BOT_TOKEN=/);
    }
  });
});

describe.skipIf(!UNDER_GVISOR && !REQUIRED)("the sandbox under gVisor", () => {
  const container = new TestContainer({ checked: true });
  let sandbox: ContainerSandboxService;

  beforeAll(() => {
    container.start();
    sandbox = container.client({ restartGraceMs: 30_000 });
  });
  afterAll(() => container.dispose());

  test("passes its own checks and runs code", async () => {
    expect(await sandbox.execute("6 * 7", "a")).toMatchObject({ ok: true, result: "42" });
    expect(readStatus(join(container.directory, "responses"))?.refusal).toBeNull();
  }, 40_000);

  test("holds the limits of a run", async () => {
    const started = performance.now();
    expect(await sandbox.execute(`new Array(2 ** 32 - 1).join("ab").length`, "a")).toMatchObject({ ok: false, timedOut: true });
    expect(performance.now() - started).toBeLessThan(5_000);
    expect(await sandbox.execute(`const k = []; while (true) k.push("x".repeat(1024 * 1024))`, "a")).toMatchObject({
      ok: false,
      error: "Sandbox exceeded its memory limit.",
    });
    expect(await sandbox.execute("6 * 7", "a")).toMatchObject({ ok: true, result: "42" });
  }, 40_000);
});
