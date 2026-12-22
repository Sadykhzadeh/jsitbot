import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// A promise chain of four steps runs next to a read of a blob; the line says where the read
// settled among the steps. The expected lines are what Node 26.13.0 printed.
const chain = `Promise.resolve().then(() => log.push("p1")).then(() => log.push("p2")).then(() => log.push("p3")).then(() => log.push("p4"));`;
const settle = `await new Promise((r) => setTimeout(r, 30)); console.log(log.join());`;

describe("when the reads of a blob settle among the promises of the program", () => {
  test("text() settles after two steps", async () => {
    expect(await logged(`const log = []; new Blob(["q"]).text().then(() => log.push("T")); ${chain} ${settle}`)).toBe("p1,p2,T,p3,p4");
  });

  test("arrayBuffer() settles after one step", async () => {
    expect(await logged(`const log = []; new Blob(["q"]).arrayBuffer().then(() => log.push("A")); ${chain} ${settle}`)).toBe("p1,A,p2,p3,p4");
  });

  test("bytes() settles after two steps", async () => {
    expect(await logged(`const log = []; new Blob(["q"]).bytes().then(() => log.push("B")); ${chain} ${settle}`)).toBe("p1,p2,B,p3,p4");
  });

  test("the three of them together, and a slice", async () => {
    expect(
      await logged(`const log = []; const b = new Blob(["ab"]); b.text().then(() => log.push("text")); b.arrayBuffer().then(() => log.push("ab")); b.bytes().then(() => log.push("bytes")); b.slice(0).text().then(() => log.push("slicetext")); ${chain} ${settle}`),
    ).toBe("p1,ab,p2,text,bytes,slicetext,p3,p4");
  });

  test("awaited, they settle at the same steps", async () => {
    expect(
      await logged(`const log = []; (async () => { await new Blob(["q"]).text(); log.push("await-text") })(); (async () => { await new Blob(["q"]).arrayBuffer(); log.push("await-ab") })(); ${chain.slice(0, -1)}.then(() => log.push("p5")); ${settle}`),
    ).toBe("p1,await-ab,p2,await-text,p3,p4,p5");
  });

  test("a file reads the same way", async () => {
    expect(await logged(`const log = []; const f = new File(["z"], "n"); f.text().then(() => log.push("ftext")); f.arrayBuffer().then(() => log.push("fab")); ${settle}`)).toBe("fab,ftext");
  });

  test("a read of something that is not a blob still rejects", async () => {
    expect(await logged(`try { await Blob.prototype.text.call({}) } catch (e) { console.log(e.name, e.code) }`)).toBe("TypeError ERR_INVALID_THIS");
  });
});
