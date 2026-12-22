import { readBootId } from "../../src/services/sandbox/container/isolation";
import { serveSandbox } from "../../src/services/sandbox/container/serve";
import { Supervisor } from "../../src/services/sandbox/container/supervisor";
import { resolveSandboxOptions } from "../../src/services/sandbox/types";
import type { ContainerSettings } from "./sandboxContainer";

const [directory, text] = process.argv.slice(2);
const { options, checked, ...settings } = JSON.parse(text) as ContainerSettings;

if (checked) {
  await serveSandbox(directory, resolveSandboxOptions(options));
} else {
  await new Supervisor({ directory, options: resolveSandboxOptions(options), bootId: readBootId(), ...settings }).serve();
}
