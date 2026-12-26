import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const REFLECT: Array<[string, string]> = [
  [`Reflect.apply(5, null, [])`, "Function.prototype.apply was called on 5, which is a number and not a function"],
  [`const run = {};\nReflect.apply(run, null, [])`, "Function.prototype.apply was called on #<Object>, which is an object and not a function"],
  [`Reflect.apply(Math.max, null, 5)`, "CreateListFromArrayLike called on non-object"],
  [`Reflect.apply(Math.max)`, "CreateListFromArrayLike called on non-object"],
  [`Math.max.apply(null, "ab")`, "CreateListFromArrayLike called on non-object"],
  [`const f = (list) => Math.max.apply(null, list);\nf(5)`, "CreateListFromArrayLike called on non-object"],
  [`Reflect.construct(5, [])`, "5 is not a constructor"],
  [`Reflect.construct({}, [])`, "#<Object> is not a constructor"],
  [`Reflect.construct(() => 1, [])`, "() => 1 is not a constructor"],
  [`Reflect.construct(Date, [], 5)`, "5 is not a constructor"],
  [`Reflect.construct(Date, 5)`, "CreateListFromArrayLike called on non-object"],
  [`new Proxy({}, 5)`, "Cannot create proxy with a non-object as target or handler"],
  [`new Proxy(5, {})`, "Cannot create proxy with a non-object as target or handler"],
  [`const watch = (target) => new Proxy(target);\nwatch({})`, "Cannot create proxy with a non-object as target or handler"],
  [`Object.groupBy([1], 5)`, "5 is not a function"],
  [`Map.groupBy([1], "x")`, "x is not a function"],
  [`const by = {};\nObject.groupBy([1], by.name)`, "undefined is not a function"],
];

describe("Reflect, Proxy and groupBy say what they were given", () => {
  for (const [code, message] of REFLECT) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});
