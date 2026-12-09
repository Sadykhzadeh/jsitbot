import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

// What Node 26.13.0 prints for the same program.
const NODE_KEYS = "log,info,debug,warn,error,dir,time,timeEnd,timeLog,trace,assert,clear,count,countReset,group,groupEnd,table,dirxml,groupCollapsed";

describe("the shape of console", () => {
  test("lists its methods in the order Node defines them", async () => {
    const result = await sandbox.execute(`console.log(Object.keys(console).slice(0, 19).join())`);
    expect(result.logs).toEqual([NODE_KEYS]);
  });
});
