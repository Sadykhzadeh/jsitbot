// Entry point of the sandbox container. It takes no arguments and no settings:
// how it is shut in is up to whoever starts the container.
import { SANDBOX_DIRECTORY } from "./protocol";
import { serveSandbox } from "./serve";

await serveSandbox(SANDBOX_DIRECTORY);
