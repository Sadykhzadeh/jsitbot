// What stands in for the sandbox container in tests: its supervisor, in a
// process of its own, on two directories in a temporary one.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { ContainerSandboxService, type ContainerSandboxSettings } from "../../src/services/sandbox/container/client";
import type { SandboxOptions } from "../../src/services/sandbox/types";

/** The system call filter of a worker is written for this platform, so the container runs on no other. */
export const CONTAINER_PLATFORM = process.platform === "linux" && process.arch === "x64";
if (!CONTAINER_PLATFORM) {
  console.warn("SKIPPED: the sandbox container needs linux x64, so its tests are not run on this machine");
}

export const UNDER_GVISOR = CONTAINER_PLATFORM && /gvisor|Sun Jan 10 15:06:54 PST 2016/i.test(readFileSync("/proc/version", "utf8"));

const ENTRY = fileURLToPath(new URL("./sandboxContainerChild.ts", import.meta.url));

export interface ContainerSettings {
  options?: Partial<SandboxOptions>;
  workers?: number;
  keepMs?: number;
  refusal?: string;
  /** Starts it as the container does, with the checks of its surroundings. */
  checked?: boolean;
}

export class TestContainer {
  readonly directory = mkdtempSync(join(tmpdir(), "jsitbot-container-"));
  process: Bun.Subprocess | undefined;

  constructor(private readonly settings: ContainerSettings = {}) {
    mkdirSync(join(this.directory, "requests"));
    mkdirSync(join(this.directory, "responses"));
  }

  start(): void {
    this.process = Bun.spawn([process.execPath, "run", "--no-env-file", ENTRY, this.directory, JSON.stringify(this.settings)], {
      stdout: "ignore",
      stderr: "ignore",
    });
  }

  async kill(): Promise<void> {
    this.process?.kill("SIGKILL");
    await this.process?.exited;
  }

  client(settings: ContainerSandboxSettings = {}): ContainerSandboxService {
    return new ContainerSandboxService({ directory: this.directory, options: this.settings.options, allowSameUser: true, allowSameKernel: true, ...settings });
  }

  async dispose(): Promise<void> {
    await this.kill();
    rmSync(this.directory, { recursive: true, force: true });
  }
}
