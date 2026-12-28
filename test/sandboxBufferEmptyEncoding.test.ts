import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("a search for a string refuses an empty name of an encoding", async () => {
  const result = await sandbox.execute(`
    const b = Buffer.from("abc");
    for (const search of [() => b.indexOf("a", ""), () => b.includes("a", ""), () => b.lastIndexOf("a", ""), () => b.indexOf("a", 0, ""), () => b.indexOf(97, ""), () => b.indexOf(b, "")]) {
      try { console.log(search()) } catch (e) { console.log(e.message) }
    }
  `);

  expect(result.logs).toEqual(["Unknown encoding: ", "Unknown encoding: ", "Unknown encoding: ", "Unknown encoding: ", "0", "0"]);
});

test("write takes an empty encoding for UTF-8", async () => {
  const result = await sandbox.execute(`
    for (const write of [(b) => b.write("xy", ""), (b) => b.write("xy", 1, ""), (b) => b.write("xy", 0, 1, ""), (b) => b.write("xy", 0, 2, null)]) {
      const b = Buffer.from("abc");
      console.log(write(b), b.toString());
    }
  `);

  expect(result.logs).toEqual(["2 xyc", "2 axy", "1 xbc", "2 xyc"]);
});
