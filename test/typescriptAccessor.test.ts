import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function answer(code: string): Promise<string> {
  const execution = await sandbox.execute(code);
  const text = execution.ok ? execution.result : `error: ${execution.error}`;

  // The slot an accessor keeps its value in belongs to whoever wrote the plain
  // code, which names it #x_accessor_storage in tsc and leaves it unnamed here.
  return text.replace(/(private member )#\w+ /, "$1");
}

// Node has no accessor. Each value is what Node 26.15.1 gives for the output of
// tsc 7.0.2 for the same program, but for the name of the slot.
describe("accessor", () => {
  const rows: Array<[string, string, string]> = [
    ["is read and written as a property", "class A { accessor x = 1; }\nconst a = new A();\na.x += 4;\na.x", "5"],
    ["belongs to the instance", "class A { accessor x = 1; }\nconst a = new A(), b = new A();\na.x = 2;\n[a.x, b.x]", "[ 2, 1 ]"],
    ["is undefined without a value", "class A { accessor x; }\nnew A().x", "undefined"],
    ["takes a type", "class A { accessor x: number = 1; }\nnew A().x", "1"],
    ["can be static", "class A { static accessor n = 2; }\nA.n++;\nA.n", "3"],
    ["can be private", "class A { accessor #x = 3; next() { return ++this.#x; } }\nnew A().next()", "4"],
    ["can have a computed name", "class A { accessor ['q' + 1] = 4; }\nnew A().q1", "4"],
    ["is a getter and a setter of the prototype", "class A { accessor x = 1; }\nconst d = Object.getOwnPropertyDescriptor(A.prototype, 'x');\n[typeof d.get, typeof d.set, d.enumerable, Object.keys(new A()).length]", "[ 'function', 'function', false, 0 ]"],
    ["can be overridden by a class that extends it", "class A { accessor x = 1; }\nclass B extends A { get x() { return super.x + 1; } set x(v) { super.x = v; } }\nconst b = new B();\nb.x = 10;\nb.x", "11"],
    ["sees this in its value", "class A { n = 2; accessor x = this.n * 2; }\nnew A().x", "4"],
    ["does not read an object of another class", "class A { accessor x = 1; }\nA.prototype.x", "error: TypeError: Cannot read private member from an object whose class did not declare it"],
    ["does not write to an object of another class", "class A { accessor x = 1; }\nA.prototype.x = 2;", "error: TypeError: Cannot write private member to an object whose class did not declare it"],
  ];

  for (const [name, code, expected] of rows) {
    test(name, async () => {
      expect(await answer(code)).toBe(expected);
    });
  }

  test("works after the program replaced the methods of WeakMap", async () => {
    expect(await answer("WeakMap.prototype.get = WeakMap.prototype.set = WeakMap.prototype.has = () => { throw new Error('tampered'); };\nclass A { accessor x = 1; }\nnew A().x")).toBe("1");
  });
});
