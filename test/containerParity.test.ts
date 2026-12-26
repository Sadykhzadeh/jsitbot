import { afterAll, beforeAll, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { ContainerSandboxService } from "../src/services/sandbox/container/client";
import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import { CONTAINER_PLATFORM, TestContainer } from "./helpers/sandboxContainer";

// A confined worker can read no file, so a part of the environment that is
// loaded late, or a call the filter forgot, shows only when a program uses it.
// The programs of the comparison with Node use all of them. Every fourth is
// enough for each run of the tests; ALL_PROGRAMS=1 runs them all.
const CORPUS = fileURLToPath(new URL("../scripts/node-diff/corpus/", import.meta.url));
const programs = readdirSync(CORPUS).flatMap((file) => readFileSync(CORPUS + file, "utf8").split(/^---8<---$/m));

const options = { timeoutMs: 20_000 };
const container = new TestContainer({ options });
let sandbox: ContainerSandboxService;

beforeAll(() => {
  if (CONTAINER_PLATFORM) {
    container.start();
    sandbox = container.client({ restartGraceMs: 30_000, turnMs: 60_000 });
  }
});
afterAll(() => container.dispose());

// Syntax that is turned into plain JavaScript leans on helpers of its own, which
// no program of the comparison with Node uses.
const LOWERED = [
  "{ using file = { [Symbol.dispose]() { console.log('closed') } }; console.log('open') }",
  "function twice(method) { return function () { return 2 * method.call(this) } }\nclass A { @twice four() { return 4 } }\nnew A().four()",
];

/** What differs from run to run: the clock, the random numbers and how long it took. */
const settled = (code: string) => !/Date\.now|new Date\(\)|Date\(\)|random|performance|console\.time|getRandomValues/.test(code);

test.skipIf(!CONTAINER_PLATFORM)(
  "programs give in the container what they give in the engine",
  async () => {
    const engine = new QuickJsSandboxService(options);
    const chosen = programs.filter(settled).filter((_, index) => index % 4 === 0 || process.env.ALL_PROGRAMS === "1");
    expect(chosen.length).toBeGreaterThan(300);

    const different: string[] = [];
    for (const code of chosen) {
      const [here, there] = await Promise.all([engine.execute(code), sandbox.execute(code, "a")]);
      if (JSON.stringify({ ...here, durationMs: 0 }) !== JSON.stringify({ ...there, durationMs: 0 })) {
        different.push(`${code}\n=> ${JSON.stringify(here)}\n=> ${JSON.stringify(there)}`);
      }
    }
    expect(different).toEqual([]);
  },
  180_000,
);

test.skipIf(!CONTAINER_PLATFORM)("syntax the engine has not got runs in the container", async () => {
  const engine = new QuickJsSandboxService(options);
  for (const code of LOWERED) {
    const [here, there] = await Promise.all([engine.execute(code), sandbox.execute(code, "a")]);

    expect(here.ok).toBe(true);
    expect({ ...there, durationMs: 0 }).toEqual({ ...here, durationMs: 0 });
  }
});
