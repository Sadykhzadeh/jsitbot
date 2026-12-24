import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and what Node 26.15 says could not be read in it.
const KEYS: Array<[string, string]> = [
  [`const grid = [[1]]; grid[5][0]`, "undefined (reading '0')"],
  [`const grid = [[1]]; grid[5][0]()`, "undefined (reading '0')"],
  [`const grid = [[1]]; grid[5][0]++`, "undefined (reading '0')"],
  [`const user = { address: null }; user["address"]["city"]`, "null (reading 'city')"],
  [`const user = {}; user["home address"]["it's"]`, "undefined (reading 'it's')"],
  [`undefined[Symbol.toStringTag]`, "undefined (reading 'Symbol(Symbol.toStringTag)')"],
  // The key is a name, or a property of one, at the top of the program.
  [`const grid = [[1]]; let i = 5, j = 2;\ngrid[i][j]`, "undefined (reading '2')"],
  [`const o = { key: "id" }; const list = [];\nlist[0][o.key]`, "undefined (reading 'id')"],
  [`const keys = ["a", "b"]; const o = {};\no.x[keys[1]]`, "undefined (reading 'b')"],
  // The key is a name of a function that is given one value.
  [`function f(o) {\n  const key = "id";\n  return o[key];\n}\nf()`, "undefined (reading 'id')"],
  [`const f = (o) => {\n  let none;\n  return o[none];\n};\nf()`, "undefined (reading 'undefined')"],
];

describe("reading undefined or null by index says which key it was", () => {
  for (const [code, text] of KEYS) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: Cannot read properties of ${text}`);
    });
  }

  test("leaves the key out when the program does not say what it was", async () => {
    // A parameter given the result of a call, a name that is declared twice, one that is given another value, a call and a getter.
    expect(await failure(`const f = (o, k) => o[k];\nf(undefined, ["id"].at(0))`)).toBe("TypeError: Cannot read properties of undefined");
    expect(await failure(`const k = "top"; const f = (o, k) => o[k];\nf(undefined, ["id"].at(0))`)).toBe("TypeError: Cannot read properties of undefined");
    expect(await failure(`let k = 1; const o = [];\ntry { o[k][k] } catch (e) { k = 2; throw e }`)).toBe("TypeError: Cannot read properties of undefined");
    expect(await failure(`const key = () => "id";\nnull[key()]`)).toBe("TypeError: Cannot read properties of null");
    expect(await failure(`const o = { get key() { console.log("read"); return "id" } };\nnull[o.key]`)).toBe("TypeError: Cannot read properties of null");
  });

  test("gives up on a key that takes too long to work out", async () => {
    const lists = ["a", "b", "c", "d", "e", "f", "g"].map((name, i, names) => `const ${name} = [${Array(9).fill(i === 0 ? 1 : names[i - 1])}];`);
    expect(await failure(`(() => { ${lists.join(" ")} null[g[0]] })()`)).toBe("TypeError: Cannot read properties of null");
  });

  test("runs nothing of the program to say it", async () => {
    const result = await sandbox.execute(`
      const o = { get key() { console.log("getter"); return "id" } };
      const p = new Proxy({}, { get() { console.log("trap"); return "id" } });
      const s = { toString() { console.log("toString"); return "id" } };
      for (const run of [() => null[o.key], () => null[p.key], () => null[s]]) {
        try { run() } catch (e) { console.log("caught"); String(e) }
      }
    `);
    expect(result.logs).toEqual(["getter", "caught", "trap", "caught", "caught"]);
  });
});
