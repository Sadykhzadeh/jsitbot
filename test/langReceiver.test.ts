import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says after "Method".
const RECEIVERS: Array<[string, string]> = [
  [`const get = new Map().get;\nget(1)`, "Map.prototype.get called on incompatible receiver undefined"],
  [`const { add } = new Set();\nadd(1)`, "Set.prototype.add called on incompatible receiver undefined"],
  [`Map.prototype.get.call({}, 1)`, "Map.prototype.get called on incompatible receiver #<Object>"],
  [`Map.prototype.set.call([], 1)`, "Map.prototype.set called on incompatible receiver [object Array]"],
  [`Set.prototype.has.call(null, 1)`, "Set.prototype.has called on incompatible receiver null"],
  [`Set.prototype.add.call(new Map(), 1)`, "Set.prototype.add called on incompatible receiver #<Map>"],
  [`WeakMap.prototype.get.call({}, 1)`, "WeakMap.prototype.get called on incompatible receiver #<Object>"],
  [`const cache = Object.create(new Map());\ncache.get(1)`, "Map.prototype.get called on incompatible receiver #<Map>"],
  [`Promise.prototype.then.call({}, 1)`, "Promise.prototype.then called on incompatible receiver #<Object>"],
  [`[1].values().next.call(5)`, "Array Iterator.prototype.next called on incompatible receiver 5"],
  [`RegExp.prototype.exec.call(5, 'a')`, "RegExp.prototype.exec called on incompatible receiver 5"],
];

describe("a method called on something it is not for says what that was", () => {
  for (const [code, message] of RECEIVERS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Method ${message}`);
    });
  }
});

test("keeps the engine's wording for a receiver the program does not show", async () => {
  expect(await failure(`const read = (map) => Map.prototype.get.call(map, 1);\nread([{}].at(0))`)).toBe("TypeError: Map object expected");
});
