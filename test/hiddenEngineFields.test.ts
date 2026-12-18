import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.logs.join("\n") : `error: ${result.error}`;
}

// The lines are Node 26.13.0's.
describe("what the engine adds is not visible", () => {
  test("Function.prototype has the usual names only", async () => {
    expect(await logged("console.log(Object.getOwnPropertyNames(Function.prototype).sort().join())")).toBe("apply,arguments,bind,call,caller,constructor,length,name,toString");
  });

  test("there is no InternalError global", async () => {
    expect(await logged("console.log(typeof InternalError)")).toBe("undefined");
  });

  test("a SyntaxError printed with %o shows no source position", async () => {
    expect(await logged('try { eval("1+") } catch (e) { console.log("%o", e) }')).not.toContain("lineNumber");
  });

  test("a stack overflow is still a RangeError", async () => {
    expect(await logged("function f() { f() } try { f() } catch (e) { console.log(e.name, e instanceof RangeError) }")).toBe("RangeError true");
  });
});
