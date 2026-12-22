import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What Node 26.13.0 prints for the same programs.
const NODE_KEYS = "log,info,debug,warn,error,dir,time,timeEnd,timeLog,trace,assert,clear,count,countReset,group,groupEnd,table,dirxml,groupCollapsed";

describe("the shape of console", () => {
  test("is tagged console, so it converts to [object console]", async () => {
    const result = await sandbox.execute(`console.log(String(console), Object.prototype.toString.call(console), \`\${console}\`, console[Symbol.toStringTag])`);
    expect(result.logs).toEqual(["[object console] [object console] [object console] console"]);
  });

  test("lists its methods in the order Node defines them", async () => {
    const result = await sandbox.execute(`console.log(Object.keys(console).slice(0, 19).join())`);
    expect(result.logs).toEqual([NODE_KEYS]);
  });

  test("keeps the tag out of the keys and shows it as the name when printed", async () => {
    const result = await sandbox.execute(`console.log(Object.getOwnPropertySymbols(console).length, Object.entries(console).length > 18); console.log(console)`);
    expect(result.logs[0]).toBe("1 true");
    expect(result.logs[1]?.startsWith("Object [console] {\n  log: [Function: log],\n  info: [Function: info],")).toBe(true);
  });
});
