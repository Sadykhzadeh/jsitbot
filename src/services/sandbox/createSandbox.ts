import { existsSync } from "node:fs";

import { ContainerSandboxService } from "./container/client";
import { SANDBOX_DIRECTORY } from "./container/protocol";
import { ProcessSandboxService } from "./processSandbox";
import type { SandboxOptions, SandboxService } from "./types";

/**
 * The sandbox container, which this neither starts nor waits for: while it is
 * missing or not shut in as it should be, the bot answers that code cannot be
 * run. `unsafeLocal` runs code in a child process of the bot instead, which is
 * for development and tests. Nothing falls back to it.
 */
export async function createSandbox(options: Partial<SandboxOptions>, unsafeLocal = false): Promise<SandboxService> {
  if (unsafeLocal && existsSync(SANDBOX_DIRECTORY)) {
    throw new Error(`UNSAFE_LOCAL_SANDBOX is set although there is a sandbox container at ${SANDBOX_DIRECTORY}`);
  }
  if (unsafeLocal) {
    console.warn("UNSAFE_LOCAL_SANDBOX is set: code runs in a child process of the bot. Do not serve other people like this.");
  }

  const sandbox: SandboxService = unsafeLocal ? new ProcessSandboxService(options) : new ContainerSandboxService({ options });
  try {
    await sandbox.warmUp?.();
  } catch (error) {
    await sandbox.dispose?.();
    throw error;
  }

  return sandbox;
}
