import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { findWeakness, type Surroundings } from "../src/services/sandbox/container/isolation";
import { parseExecution, parseStatus, readPlainFile, writeWhole } from "../src/services/sandbox/container/protocol";
import { DEFAULT_SANDBOX_OPTIONS } from "../src/services/sandbox/types";

const bytes = (value: unknown) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value));
const parse = (value: unknown) => parseExecution(bytes(value), DEFAULT_SANDBOX_OPTIONS, 50);

const success = { ok: true, logs: ["a"], result: "1", durationMs: 3, timedOut: false, truncated: false };
const failure = { ok: false, logs: [], error: "Error: no", line: 2, column: 5, durationMs: 3, timedOut: false, truncated: false };

describe("an answer of the sandbox", () => {
  test("is read when it is what a run gives", () => {
    expect(parse(success)).toEqual(success as never);
    expect(parse(failure)).toEqual(failure as never);
  });

  test("cannot say that a run took longer than the bot waited", () => {
    expect(parse({ ...success, durationMs: 1e12 }).durationMs).toBe(50);
  });

  const wrong: Array<[string, unknown]> = [
    ["no JSON", "{"],
    ["not an object", "[]"],
    ["null", "null"],
    ["a field too many", { ...success, extra: 1 }],
    ["an own __proto__", `{"__proto__":{"x":1},${JSON.stringify(success).slice(1)}`],
    ["a field missing", { ...success, logs: undefined }],
    ["an error in a success", { ...success, error: "x" }],
    ["a result that is no string", { ...success, result: { toString: "x" } }],
    ["a result over the limit", { ...success, result: "x".repeat(4_001) }],
    ["an error over the limit", { ...failure, error: "x".repeat(4_001) }],
    ["too many lines", { ...success, logs: Array(51).fill("x") }],
    ["a line over the limit", { ...success, logs: ["x".repeat(2_001)] }],
    ["a line that is no string", { ...success, logs: [1] }],
    ["logs that are no list", { ...success, logs: { length: 1 } }],
    ["a negative duration", { ...success, durationMs: -1 }],
    ["a duration that is no number", { ...success, durationMs: null }],
    ["a success that timed out", { ...success, timedOut: true }],
    ["a line number that is none", { ...failure, line: 0 }],
    ["a column that is none", { ...failure, column: 1.5 }],
    ["a flag that is none", { ...failure, truncated: "yes" }],
  ];
  for (const [name, value] of wrong) {
    test(`is refused with ${name}`, () => {
      expect(() => parse(value)).toThrow();
    });
  }

  test("is not quoted by the error that refuses it", () => {
    expect(() => parse("made_up_by_the_sandbox")).toThrow(/^it is not JSON$/);
  });

  test("is refused when it is not UTF-8", () => {
    expect(() => parseExecution(new Uint8Array([0x22, 0xff, 0x22]), DEFAULT_SANDBOX_OPTIONS, 1)).toThrow();
  });
});

describe("a status of the sandbox", () => {
  const status = { instance: "0".repeat(32), at: 1, bootId: "x", refusal: null };

  test("is read, and refused when it is anything else", () => {
    expect(parseStatus(bytes(status))).toEqual(status);
    expect(() => parseStatus(bytes({ ...status, instance: "../x" }))).toThrow();
    expect(() => parseStatus(bytes({ ...status, at: "now" }))).toThrow();
    expect(() => parseStatus(bytes({ ...status, refusal: undefined }))).toThrow();
    expect(() => parseStatus(bytes({ ...status, refusal: "x".repeat(501) }))).toThrow();
  });
});

describe("a file the other side wrote", () => {
  const directory = mkdtempSync(join(tmpdir(), "jsitbot-files-"));
  afterAll(() => rmSync(directory, { recursive: true, force: true }));
  const at = (name: string) => join(directory, name);

  test("is read whole, and a missing one is no error", () => {
    writeWhole(directory, "whole", "text");
    expect(Buffer.from(readPlainFile(at("whole"), 10)!).toString()).toBe("text");
    expect(readPlainFile(at("missing"), 10)).toBeUndefined();
  });

  test("is not followed when it is a link", () => {
    writeFileSync(at("private"), "private");
    symlinkSync(at("private"), at("link"));
    expect(() => readPlainFile(at("link"), 100)).toThrow();
  });

  test("is refused when it is a directory, or too big", () => {
    mkdirSync(at("directory"));
    writeFileSync(at("big"), "x".repeat(101));
    expect(() => readPlainFile(at("directory"), 100)).toThrow();
    expect(() => readPlainFile(at("big"), 100)).toThrow(/more than 100 bytes/);
  });

  test.skipIf(process.platform === "win32")("is refused, without waiting, when it is a pipe", () => {
    expect(Bun.spawnSync(["mkfifo", at("pipe")]).exitCode).toBe(0);
    expect(() => readPlainFile(at("pipe"), 100)).toThrow(/not a plain file/);
  });

  test.skipIf(process.platform === "win32")("is refused when the user who wrote it is the one to refuse", () => {
    writeFileSync(at("own"), "x");
    expect(() => readPlainFile(at("own"), 100, process.getuid!())).toThrow(/own user/);
  });
});

describe("the surroundings of the sandbox", () => {
  const good: Surroundings = {
    kernel: "Linux version 4.19.0-gvisor #1 SMP Sun Jan 10 15:06:54 PST 2016\n",
    status: "Name:\tbun\nUid:\t2011\t2011\t2011\t2011\nCapInh:\t0000000000000000\nCapPrm:\t0000000000000000\nCapEff:\t0000000000000000\nCapBnd:\t0000000000000000\nCapAmb:\t0000000000000000\n",
    interfaces: "Inter-|   Receive\n face |bytes\n    lo:       0       0\n",
    environment: ["PATH", "HOME", "HOSTNAME", "BUN_INSTALL_BIN"],
  };

  test("are accepted when the container is shut in", () => {
    expect(findWeakness(good)).toBeUndefined();
    expect(findWeakness({ ...good, kernel: "Linux version 4.4.0 #1 SMP Sun Jan 10 15:06:54 PST 2016" })).toBeUndefined();
  });

  const weak: Array<[string, Partial<Surroundings>, RegExp]> = [
    ["an ordinary kernel", { kernel: "Linux version 6.12.122+deb13-amd64 (gcc) #1 SMP PREEMPT_DYNAMIC Debian" }, /gVisor/],
    ["root", { status: good.status.replace("Uid:\t2011", "Uid:\t0") }, /root/],
    ["no uid to read", { status: "" }, /root/],
    ["a capability", { status: good.status.replace(/CapEff:\t0+/, "CapEff:\t0000000000000400") }, /capabilities/],
    ["a network", { interfaces: `${good.interfaces}  eth0:    1 1\n` }, /network/],
    ["a token in the environment", { environment: ["PATH", "BOT_TOKEN"] }, /secret/],
  ];
  for (const [name, change, reason] of weak) {
    test(`are refused with ${name}`, () => {
      expect(findWeakness({ ...good, ...change })).toMatch(reason);
    });
  }
});
