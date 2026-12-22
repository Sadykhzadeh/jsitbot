// The health check of the sandbox container: healthy while the sandbox renews
// its status and does not refuse to run code.
import { join } from "node:path";

import { RESPONSES, SANDBOX_DIRECTORY, STATUS_STALE_MS, readStatus } from "./protocol";

const status = readStatus(join(SANDBOX_DIRECTORY, RESPONSES));
const problem =
  status === undefined
    ? "no status"
    : Math.abs(Date.now() - status.at) > STATUS_STALE_MS
      ? "the status is old"
      : status.refusal;

if (problem !== null) {
  console.error(problem);
  process.exit(1);
}
