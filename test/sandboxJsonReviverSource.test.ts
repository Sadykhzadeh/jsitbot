import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.logs.join("\n") : `error: ${result.error}`;
}

const trace = (text: string, body = "return v") =>
  `const seen = []; const out = JSON.parse(${JSON.stringify(text)}, function (k, v, c) { seen.push([k, typeof v === "object" && v ? "obj" : v, c && c.source, Object.keys(c)]); ${body} }); console.log(JSON.stringify(seen), JSON.stringify(out))`;

// The lines are Node 26.13.0's.
describe("JSON.parse reviver context", () => {
  test("names the source text of primitives and nothing for containers", async () => {
    const out = await logged(trace('[1,2.50,"a\\u0041",true,null,{"a":-0,"b":1e3}]'));
    expect(out).toBe(
      '[["0",1,"1",["source"]],["1",2.5,"2.50",["source"]],["2","aA","\\"a\\\\u0041\\"",["source"]],["3",true,"true",["source"]],["4",null,"null",["source"]],["a",0,"-0",["source"]],["b",1000,"1e3",["source"]],["5","obj",null,[]],["","obj",null,[]]] [1,2.5,"aA",true,null,{"a":0,"b":1000}]',
    );
  });

  test("gives a duplicate key the last source, and reads a top-level primitive", async () => {
    expect(await logged(trace('{"a":1,"a":2}'))).toBe('[["a",2,"2",["source"]],["","obj",null,[]]] {"a":2}');
    expect(await logged(trace('  "x" '))).toBe('[["","x","\\"x\\"",["source"]]] "x"');
  });

  test("drops the source of a value the reviver has changed, and honours deletions and additions", async () => {
    expect(await logged(trace("[1,2]", 'if (k === "0") this[1] = 9; return v'))).toBe(
      '[["0",1,"1",["source"]],["1",9,null,[]],["","obj",null,[]]] [1,9]',
    );
    expect(await logged(trace("[1,2]", 'if (k === "0") this[1] = 2; return v'))).toBe(
      '[["0",1,"1",["source"]],["1",2,"2",["source"]],["","obj",null,[]]] [1,2]',
    );
    expect(await logged(trace('{"a":1,"b":2}', 'return k === "a" ? undefined : v'))).toBe(
      '[["a",1,"1",["source"]],["b",2,"2",["source"]],["","obj",null,[]]] {"b":2}',
    );
    expect(await logged(trace("[1,2]", 'if (k === "0") this.push(3); return v'))).toBe(
      '[["0",1,"1",["source"]],["1",2,"2",["source"]],["","obj",null,[]]] [1,2,3]',
    );
  });

  test("lets a reviver keep a number the engine would round", async () => {
    expect(await logged('console.log(JSON.parse("[12345678901234567890]", (k, v, c) => (c.source ? BigInt(c.source) : v)))')).toBe("[ 12345678901234567890n ]");
    expect(await logged('console.log(JSON.parse("[1]", function () { return arguments.length }), JSON.parse.length)')).toBe("3 2");
  });
});
