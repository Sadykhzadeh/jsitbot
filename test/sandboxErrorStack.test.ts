import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";
import type { SandboxExecution } from "../src/services/sandbox/types";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

function lineOf(result: SandboxExecution): number {
  return result.ok ? 0 : (result.line ?? 0);
}

const APP_ERROR = `class AppError extends Error {
  constructor(message) {
    super(message);
    this.name = "AppError";
    Error.captureStackTrace(this, AppError);
  }
}
`;

describe("an error whose class calls Error.captureStackTrace", () => {
  test("still says which line it came from", async () => {
    const plain = await sandbox.execute(`${APP_ERROR.replace(/    Error.capture.*\n/, "\n")}\nthrow new AppError("bad");`);
    const captured = await sandbox.execute(`${APP_ERROR}\nthrow new AppError("bad");`);

    expect(captured.ok ? "ok" : captured.error).toBe("AppError: bad");
    expect(lineOf(captured)).toBeGreaterThan(0);
    expect(lineOf(captured)).toBe(lineOf(plain));
  });

  test("has its name and message, and then where it was made, in its stack", async () => {
    const result = await sandbox.execute(`${APP_ERROR}const lines = new AppError("bad").stack.split("\\n");
      [lines[0], lines.length > 1, lines.slice(1).every((line) => line.startsWith("    at "))].join()`);

    expect(result.ok ? result.result : result.error).toBe("AppError: bad,true,true");
  });

  test("is not located by what its message says", async () => {
    const result = await sandbox.execute(`${APP_ERROR}\n\nthrow new AppError("see input.js:77:1");`);

    expect(lineOf(result)).toBeLessThan(12);
    expect(lineOf(result)).toBeGreaterThan(0);
  });
});
