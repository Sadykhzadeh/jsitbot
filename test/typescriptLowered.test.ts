import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function answer(code: string): Promise<string> {
  const execution = await sandbox.execute(code);

  return execution.ok ? execution.result : `error: ${execution.error}`;
}

// A decorator, an accessor or a using declaration is lowered to code the sandbox
// patches, by the shape of what the transpiler printed. The same shape in a
// string, a template or a comment of the program is the program's own text: it
// is printed as it is, and the patch still reaches the code it was meant for.
describe("a program whose syntax is lowered keeps the text of its own strings", () => {
  const rows: Array<[string, string, string]> = [
    [
      "a call of a helper that is assigned to",
      "class A { accessor x = 1; }\nconst text = '__privateGet_h(a, b)++';\ntext",
      "__privateGet_h(a, b)++",
    ],
    [
      "the same in a template",
      "class A { accessor x = 1; }\nconst text = `__privateGet_h(this, _x, _x_acc.get) += 1`;\ntext",
      "__privateGet_h(this, _x, _x_acc.get) += 1",
    ],
    [
      "the names of the state of a class",
      "function d(value, ctx) { return value; }\nclass A { @d accessor #x = 1; show() { return '_x _init _dec _x_acc'; } }\nnew A().show()",
      "_x _init _dec _x_acc",
    ],
    [
      "a declaration of that state on a line of a template",
      "class A { accessor x = 1; }\nconst text = `\nvar _x$1, _init$2;\n`;\ntext.trim()",
      "var _x$1, _init$2;",
    ],
    [
      "the names of the state in a comment",
      "function d(value, ctx) { return value; }\nclass A {\n  @d accessor #x = 1;\n  // _x is the store, _init the initializers\n  get v() { return this.#x; }\n}\nnew A().v",
      "1",
    ],
  ];

  for (const [name, code, expected] of rows) {
    test(name, async () => {
      expect(await answer(code)).toBe(expected);
    });
  }

  test("the resources a using declaration keeps, named in a string of its own block", async () => {
    const code = [
      "const trap = 'let __bun_temp_ref_1$ = [];';",
      "for (let i = 0; i < 2; i++) {",
      "  try { using a = { [Symbol.dispose]() { if (i === 0) throw new Error('close ' + i); } }; } catch (e) { console.log('caught ' + e.message); }",
      "}",
      "trap.length",
    ].join("\n");
    const execution = await sandbox.execute(code);

    expect([execution.logs, execution.ok ? execution.result : `error: ${execution.error}`]).toEqual([["caught close 0"], "27"]);
  });
});
