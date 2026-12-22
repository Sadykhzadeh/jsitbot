import { DEFAULT_SANDBOX_OPTIONS, type SandboxOptions } from "../types";
import { findWeakness, lookAround, readBootId } from "./isolation";
import { Supervisor } from "./supervisor";

/**
 * Serves the bot from `directory` until the process is told to stop. In a
 * container that is not shut in as it should be it runs nothing and says why
 * in its status, where the bot and the health check read it.
 */
export async function serveSandbox(directory: string, options: SandboxOptions = DEFAULT_SANDBOX_OPTIONS): Promise<void> {
  const refusal = findWeakness(lookAround());
  const supervisor = new Supervisor({ directory, options, bootId: readBootId(), refusal });

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.on(signal, () => void supervisor.stop().then(() => process.exit(0)));
  }

  if (refusal === undefined) {
    console.log("Sandbox started");
  } else {
    console.error(`This sandbox runs nothing: ${refusal}.`);
  }
  await supervisor.serve();
}
