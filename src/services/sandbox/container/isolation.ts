import { readFileSync } from "node:fs";

// What gVisor's kernel calls itself, in the releases before and after it began to say its name.
const GVISOR_KERNEL = /gvisor|#1 SMP Sun Jan 10 15:06:54 PST 2016/i;
const SECRET_NAME = /TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|PRIVATE|API_?KEY/i;

/** What the sandbox can see of the container it is in. */
export interface Surroundings {
  /** /proc/version */
  kernel: string;
  /** /proc/self/status */
  status: string;
  /** /proc/net/dev */
  interfaces: string;
  /** Names of the environment variables. */
  environment: string[];
}

export function lookAround(): Surroundings {
  return {
    kernel: readFileSync("/proc/version", "utf8"),
    status: readFileSync("/proc/self/status", "utf8"),
    interfaces: readFileSync("/proc/net/dev", "utf8"),
    environment: Object.keys(process.env),
  };
}

export function readBootId(): string {
  return readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim();
}

/**
 * Why nothing may be run in these surroundings, or undefined when it may. This
 * is here for a container that was started the wrong way, say without
 * `runtime: runsc`. It proves nothing about a sandbox that somebody has taken
 * over; the bot's own checks and gVisor itself are for that.
 */
export function findWeakness(surroundings: Surroundings): string | undefined {
  if (!GVISOR_KERNEL.test(surroundings.kernel)) {
    return "it is not running under gVisor";
  }

  const field = (name: string) => surroundings.status.match(new RegExp(`^${name}:\\s*(.*)$`, "m"))?.[1];
  const uids = field("Uid")?.trim().split(/\s+/);
  if (!uids || uids.includes("0")) {
    return "it is running as root";
  }
  for (const set of ["CapInh", "CapPrm", "CapEff", "CapAmb"]) {
    if (!/^0+$/.test(field(set) ?? "")) {
      return `it has capabilities (${set})`;
    }
  }

  const interfaces = [...surroundings.interfaces.matchAll(/^\s*([^\s:|]+):/gm)].map((match) => match[1]);
  if (interfaces.some((name) => name !== "lo")) {
    return "it has a network interface";
  }

  if (surroundings.environment.some((name) => SECRET_NAME.test(name))) {
    return "its environment holds something named like a secret";
  }

  return undefined;
}
