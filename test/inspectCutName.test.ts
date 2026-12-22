import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// What a value shows in place of its items below the depth limit. The expected
// lines are what Node 26.13.0 printed with a depth of 3, the one the sandbox shows.
const nested = (value: string) => `console.log({ a: { b: { c: { d: ${value} } } } })`;

describe("a value below the depth limit shows its class, and its tag when that is another name", () => {
  const cases: Array<[string, string, string]> = [
    ["a subclass of Array", `class S extends Array {}; ${nested("new S(1)")}`, "[S]"],
    ["a subclass of Map", `class M extends Map {}; ${nested("new M([[1, 2]])")}`, "[M [Map]]"],
    ["a subclass of Set", `class T extends Set {}; ${nested("new T([1])")}`, "[T [Set]]"],
    ["a subclass of Uint8Array", `class U extends Uint8Array {}; ${nested("new U(2)")}`, "[U [Uint8Array]]"],
    ["a subclass of Promise", `class P extends Promise {}; ${nested("new P(() => {})")}`, "[P [Promise]]"],
    ["a subclass of ArrayBuffer", `class AB extends ArrayBuffer {}; ${nested("new AB(2)")}`, "[AB [ArrayBuffer]]"],
    ["a subclass of DataView", `class DV extends DataView {}; ${nested("new DV(new ArrayBuffer(1))")}`, "[DV [DataView]]"],
    ["a subclass of WeakSet", `class W extends WeakSet {}; ${nested("new W()")}`, "[W [WeakSet]]"],
    ["a subclass of WeakMap", `class W extends WeakMap {}; ${nested("new W()")}`, "[W [WeakMap]]"],
    ["a WeakMap", nested("new WeakMap()"), "[WeakMap]"],
    ["a WeakSet", nested("new WeakSet()"), "[WeakSet]"],
    ["a class with a tag of its own", `class O { x = 1; get [Symbol.toStringTag]() { return "Tag" } }; ${nested("new O()")}`, "[O [Tag]]"],
    ["a class whose prototype has a tag", `class Tagged { x = 1 }; Tagged.prototype[Symbol.toStringTag] = "Own"; ${nested("new Tagged()")}`, "[Tagged [Own]]"],
  ];

  for (const [name, code, shown] of cases) {
    test(name, async () => {
      expect(await logged(code)).toContain(`d: ${shown}`);
    });
  }

  test("plain values keep their short names", async () => {
    expect(await logged(nested("[1]"))).toBe("{\n  a: { b: { c: { d: [Array] } } }\n}");
    expect(await logged(nested("new Map([[1, 1]])"))).toBe("{\n  a: { b: { c: { d: [Map] } } }\n}");
    expect(await logged(nested("{ x: 1 }"))).toBe("{\n  a: { b: { c: { d: [Object] } } }\n}");
  });
});
