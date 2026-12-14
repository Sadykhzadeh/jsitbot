import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

async function logged(code: string): Promise<string> {
  const execution = await sandbox.execute(code);

  return execution.logs.join("\n");
}

// Only the keys that are array indexes are left to the items. A key made of
// digits that is not an index, such as one past 4294967294, is a property, and
// so is a key of a String object past the end of its text. The expected lines
// are what Node 24 prints for the same code.
describe("digit keys that are not shown by their position", () => {
  test("an array shows a key past the largest array index as a property", async () => {
    expect(await logged(`console.log(Object.assign([1, 2, 3], { "4294967296": 7 }))`)).toBe("[ 1, 2, 3, '4294967296': 7 ]");
  });

  test("an array shows the key that is one past its largest index", async () => {
    expect(await logged(`console.log(Object.assign([1, 2, 3], { "4294967295": 7, "9007199254740993": 1 }))`)).toBe(
      "[ 1, 2, 3, '4294967295': 7, '9007199254740993': 1 ]",
    );
  });

  test("a String object shows a key past the end of its text", async () => {
    expect(await logged(`const s = new String("abc"); s[5] = 1; console.log(s)`)).toBe("[String: 'abc'] { '5': 1 }");
  });
});
