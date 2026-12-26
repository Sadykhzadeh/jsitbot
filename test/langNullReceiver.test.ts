import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const RECEIVERS: Array<[string, string]> = [
  [`const { map } = [1];\nmap((x) => x)`, "Array.prototype.map called on null or undefined"],
  [`Array.prototype.forEach.call(undefined, (x) => x)`, "Array.prototype.forEach called on null or undefined"],
  [`Array.prototype.reduce.apply(null, [(x) => x])`, "Array.prototype.reduce called on null or undefined"],
  [`const { trim } = "abc";\ntrim()`, "String.prototype.trim called on null or undefined"],
  [`String.prototype.trimEnd.call(null)`, "String.prototype.trimRight called on null or undefined"],
  [`String.prototype.split.call(null, "")`, "String.prototype.split called on null or undefined"],
  [`const run = (s) => "".at.call(s, 1);\nrun()`, "String.prototype.at called on null or undefined"],
  [`Array.prototype.push.call(null, 1)`, "Cannot convert undefined or null to object"],
  [`const { keys } = Object;\nkeys(null)`, "Cannot convert undefined or null to object"],
  [`const { a } = Object.assign(undefined, {});`, "Cannot convert undefined or null to object"],
  [`Object.entries(\n  null,\n)`, "Cannot convert undefined or null to object"],
];

describe("a built-in called on null or undefined says which one it is", () => {
  for (const [code, message] of RECEIVERS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});
