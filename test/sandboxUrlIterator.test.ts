import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// What Node 26.13.0 printed for the same lines.
describe("the iterators of URLSearchParams", () => {
  test("show what is left in them", async () => {
    const code = `const p = new URLSearchParams("a=1&b=2"); console.log(p.entries(), p.keys(), p.values()); const it = p.entries(); it.next(); console.log(it); it.next(); console.log(it)`;
    expect(await logged(code)).toBe(
      "URLSearchParams Iterator { [ 'a', '1' ], [ 'b', '2' ] } URLSearchParams Iterator { 'a', 'b' } URLSearchParams Iterator { '1', '2' }\nURLSearchParams Iterator { [ 'b', '2' ] }\nURLSearchParams Iterator {  }",
    );
  });

  test("are not used up by being printed", async () => {
    expect(await logged(`const it = new URLSearchParams("a=1&b=2").keys(); console.log(it); console.log([...it])`)).toBe("URLSearchParams Iterator { 'a', 'b' }\n[ 'a', 'b' ]");
  });

  test("sit inside other values", async () => {
    expect(await logged(`const p = new URLSearchParams("a=1"); console.log([p.entries()], { i: p.keys() })`)).toBe(
      "[ URLSearchParams Iterator { [ 'a', '1' ] } ] { i: URLSearchParams Iterator { 'a' } }",
    );
  });

  test("an empty one has two spaces in its braces, as in Node", async () => {
    expect(await logged(`console.log(new URLSearchParams().entries())`)).toBe("URLSearchParams Iterator {  }");
  });

  test("entries is the method that iterates", async () => {
    expect(await logged(`const p = new URLSearchParams(); console.log(p[Symbol.iterator] === p.entries, URLSearchParams.prototype[Symbol.iterator] === URLSearchParams.prototype.entries)`)).toBe("true true");
  });
});
