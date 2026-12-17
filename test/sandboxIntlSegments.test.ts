import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function logged(code: string): Promise<string> {
  const result = await sandbox.execute(code);
  return result.logs.join("\n");
}

// What Node 26.13.0 printed for the same lines.
describe("the segments of Intl.Segmenter", () => {
  test("print as an empty object, and have only containing of their own", async () => {
    const code = `const s = new Intl.Segmenter("en").segment("ab"); console.log(s, [s], { s }, Object.getOwnPropertyNames(Object.getPrototypeOf(s)), Object.getPrototypeOf(s).constructor === Object, String(s), s.containing)`;
    expect(await logged(code)).toBe("{} [ {} ] { s: {} } [ 'containing' ] true [object Object] [Function: containing]");
  });

  test("iterate with a Segmenter String Iterator", async () => {
    const code = `const s = new Intl.Segmenter("en").segment("ab"); const it = s[Symbol.iterator](); console.log(Object.prototype.toString.call(it), it, Object.getOwnPropertyNames(Object.getPrototypeOf(it)), Object.getPrototypeOf(Object.getPrototypeOf(it)) === Iterator.prototype, it.next(), [...it], it.next())`;
    expect(await logged(code)).toBe(
      "[object Segmenter String Iterator] Object [Segmenter String Iterator] {} [ 'next' ] true { value: { segment: 'a', index: 0, input: 'ab' }, done: false } [ { segment: 'b', index: 1, input: 'ab' } ] { value: undefined, done: true }",
    );
  });

  test("still split a text, and can be looped over twice", async () => {
    const code = `const s = new Intl.Segmenter("en", { granularity: "word" }).segment("hi you"); console.log([...s].map((x) => x.segment).join("|"), [...s].length, s.containing(4).segment); for (const x of s) { console.log(x.segment, x.isWordLike); break }`;
    expect(await logged(code)).toBe("hi| |you 3 you\nhi true");
  });
});
