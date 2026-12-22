import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// What Node 26.13.0 printed for the same lines.
describe("URL.createObjectURL and URL.revokeObjectURL", () => {
  test("make a blob: URL of a blob or a file", async () => {
    const code = `const u = URL.createObjectURL(new Blob(["abc"])); const f = new File(["x"], "a.txt"); console.log(typeof u, /^blob:nodedata:[0-9a-f-]{36}$/.test(u), u.length, new URL(u).protocol, new URL(u).origin, URL.createObjectURL(f) !== URL.createObjectURL(f))`;
    expect(await logged(code)).toBe("string true 50 blob: null true");
  });

  test("revoke gives nothing back, whatever they are given", async () => {
    expect(await logged(`const u = URL.createObjectURL(new Blob([])); console.log(URL.revokeObjectURL(u), URL.revokeObjectURL("junk"), URL.createObjectURL.length, URL.revokeObjectURL.length)`)).toBe("undefined undefined 1 1");
  });

  for (const [argument, received] of [
    ["", "undefined"],
    ["{}", "an instance of Object"],
    ["'x'", "type string ('x')"],
  ]) {
    test(`createObjectURL(${argument}) says what it got`, async () => {
      expect(await logged(`try { URL.createObjectURL(${argument}) } catch (e) { console.log(e.name, e.code, e.message) }`)).toBe(
        `TypeError ERR_INVALID_ARG_TYPE The "obj" argument must be an instance of Blob. Received ${received}`,
      );
    });
  }

  test("revokeObjectURL needs an argument", async () => {
    expect(await logged(`try { URL.revokeObjectURL() } catch (e) { console.log(e.name, e.code, e.message) }`)).toBe('TypeError ERR_MISSING_ARGS The "url" argument must be specified');
  });
});
