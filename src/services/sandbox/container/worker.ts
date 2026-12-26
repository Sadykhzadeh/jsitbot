// The process that holds one user's program. The supervisor starts it, gives it
// its limits on the first line of its input and code on each line after that.
// It builds its engine, gives up every system call it no longer needs, and only
// then says that it is ready. It ends when its input does.
import { QuickJsSandboxService } from "../quickjsSandbox";
import type { SandboxOptions } from "../types";
import { prepareToLoseFiles } from "../executionWrapper";
import { zoneInfo } from "../timeZone";
import { readHelpers } from "../typescript";
import { confineProcess } from "./confine";

const output = Bun.stdout.writer();

async function say(line: string): Promise<void> {
  output.write(`${line}\n`);
  await output.flush();
}

async function* lines(): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let pending = "";
  for await (const chunk of Bun.stdin.stream()) {
    pending += decoder.decode(chunk, { stream: true });
    for (let end = pending.indexOf("\n"); end >= 0; end = pending.indexOf("\n")) {
      yield pending.slice(0, end);
      pending = pending.slice(end + 1);
    }
  }
}

let sandbox: QuickJsSandboxService | undefined;

for await (const line of lines()) {
  if (!sandbox) {
    sandbox = new QuickJsSandboxService(JSON.parse(line) as SandboxOptions);
    // Everything that has to be read from a file is read now: the engine, the
    // parts of the guest's environment, what the transpilers look at and the
    // time zone of the process.
    prepareToLoseFiles();
    readHelpers();
    await sandbox.warmUp();
    zoneInfo("", Date.now(), "short");
    new Date().toString();
    confineProcess();
    // A runtime that needs a call the filter does not know would otherwise fail
    // in the middle of somebody's run.
    const check = await sandbox.execute("console.log([1]); 6 * 7");
    Bun.gc(true);
    if (!check.ok || check.result !== "42") {
      throw new Error("the engine does not work in a confined process");
    }
    await say("ready");
    continue;
  }

  const execution = await sandbox.execute(JSON.parse(line) as string, undefined, () => void say("started"));
  await say(JSON.stringify(execution));
}

process.exit(0);
