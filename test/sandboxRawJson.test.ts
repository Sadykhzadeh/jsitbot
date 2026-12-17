import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.ok ? result.logs.join("\n") : `error: ${result.error}`;
}

const attempt = (expression: string) => `try { console.log(${expression}) } catch (e) { console.log(e.name + ": " + e.message) }`;

// The lines are Node 26.13.0's.
describe("JSON.rawJSON and JSON.isRawJSON", () => {
  test("stringify writes the raw text as it is", async () => {
    const out = await logged(
      `console.log(JSON.stringify({ a: JSON.rawJSON("1e1000"), b: [JSON.rawJSON('"x"'), JSON.rawJSON("null")] }), JSON.stringify(JSON.rawJSON("123456789012345678901")), JSON.stringify({ a: JSON.rawJSON("1") }, null, 2).split("\\n").length, JSON.stringify({ a: 1 }, (k, v) => (k === "a" ? JSON.rawJSON("9007199254740993") : v)), JSON.stringify({ a: JSON.rawJSON("1"), b: 2 }, ["a"]))`,
    );
    expect(out).toBe('{"a":1e1000,"b":["x",null]} 123456789012345678901 3 {"a":9007199254740993} {"a":1}');
  });

  test("makes a frozen object without a prototype that isRawJSON knows", async () => {
    const out = await logged(
      `const r = JSON.rawJSON("1"); console.log(Object.isFrozen(r), Object.getPrototypeOf(r), Object.keys(r), JSON.isRawJSON(r), JSON.isRawJSON({ rawJSON: "1" }), JSON.isRawJSON(1), JSON.isRawJSON(), JSON.rawJSON.length, JSON.rawJSON.name, JSON.isRawJSON.length); console.log(r, [JSON.rawJSON('"s"')], JSON.rawJSON(null), JSON.rawJSON(12), JSON.rawJSON({ toString() { return "7" } }).rawJSON)`,
    );
    expect(out).toBe(
      "true null [ 'rawJSON' ] true false false false 1 rawJSON 1\n[Object: null prototype] { rawJSON: '1' } [ [Object: null prototype] { rawJSON: '\"s\"' } ] [Object: null prototype] { rawJSON: 'null' } [Object: null prototype] { rawJSON: '12' } 7",
    );
  });

  test("refuses text that is not a JSON primitive without spaces around it, with Node's messages", async () => {
    const out = await logged(
      [
        attempt(`JSON.rawJSON(" 1")`),
        attempt(`JSON.rawJSON("1 ")`),
        attempt(`JSON.rawJSON("")`),
        attempt(`JSON.rawJSON("{}")`),
        attempt(`JSON.rawJSON("[1]")`),
        attempt(`JSON.rawJSON("abc")`),
        attempt(`JSON.rawJSON(undefined)`),
        attempt(`JSON.rawJSON("01")`),
        attempt(`JSON.rawJSON('"a')`),
        attempt(`JSON.rawJSON('{"aaaaaaaaaaaaaaaaaaaaaaaa":1}')`),
      ].join("\n"),
    );
    expect(out).toBe(
      [
        `SyntaxError: Unexpected token ' ', " 1" is not valid JSON`,
        `SyntaxError: Invalid value for JSON.rawJSON`,
        `SyntaxError: Invalid value for JSON.rawJSON`,
        `SyntaxError: Unexpected token '{', "{}" is not valid JSON`,
        `SyntaxError: Unexpected token '[', "[1]" is not valid JSON`,
        `SyntaxError: Unexpected token 'a', "abc" is not valid JSON`,
        `SyntaxError: "undefined" is not valid JSON`,
        `SyntaxError: Unexpected number in JSON at position 1 (line 1 column 2)`,
        `SyntaxError: Unterminated string in JSON at position 2 (line 1 column 3)`,
        `SyntaxError: Unexpected token '{', "{"aaaaaaaa"... is not valid JSON`,
      ].join("\n"),
    );
  });
});
