import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService();

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

describe("String.prototype.localeCompare", () => {
  test("refuses a symbol on either side, as Node does", async () => {
    expect(await value(`try { String.prototype.localeCompare.call(Symbol("a"), "b") } catch (e) { return e.name }`)).toBe("TypeError");
    expect(await value(`try { "a".localeCompare(Symbol("b")) } catch (e) { return e.name }`)).toBe("TypeError");
  });

  test("compares the text of a global object receiver, as Node does", async () => {
    expect(await value(`return String.prototype.localeCompare.call(globalThis, "x")`)).toBe("-1");
  });

  test("sets the letters of Swedish and Finnish after z, and those of Danish and Norwegian, as Node does", async () => {
    expect(await value(`return ["ö", "å", "ä", "z", "a"].sort((x, y) => x.localeCompare(y, "sv")).join("")`)).toBe("azåäö");
    expect(await value(`return ["ö", "å", "ä", "z", "a"].sort((x, y) => x.localeCompare(y, "fi")).join("")`)).toBe("azåäö");
    expect(await value(`return ["å", "ø", "æ", "z", "a"].sort((x, y) => x.localeCompare(y, "da")).join("")`)).toBe("azæøå");
    expect(await value(`return ["å", "ø", "æ", "z", "a"].sort((x, y) => x.localeCompare(y, "nb")).join("")`)).toBe("azæøå");
    expect(await value(`return ["Ä", "ä", "z", "a"].map((x) => x.localeCompare("z", "sv")).join()`)).toBe("1,1,0,-1");
  });

  test("keeps the root order for the same letters in other languages", async () => {
    expect(await value(`return ["ö", "z"].sort((x, y) => x.localeCompare(y, "de")).join("")`)).toBe("öz");
    expect(await value(`return "ö".localeCompare("p", "de")`)).toBe("-1");
  });

  test("answers -1, 0 or 1", async () => {
    expect(await value(`return ["a".localeCompare("b"), "b".localeCompare("a"), "a".localeCompare("a")].join()`)).toBe(
      "-1,1,0",
    );
  });

  test("puts a small letter before a capital one, and letters before the next letter", async () => {
    expect(await value(`return ["b", "a", "C", "A", "c", "B"].sort((x, y) => x.localeCompare(y)).join("")`)).toBe(
      "aAbBcC",
    );
  });

  test("compares letters before accents", async () => {
    expect(
      await value(`return ["z", "ä", "a", "Z", "A", "resume", "résumé", "Resume"].sort((x, y) => x.localeCompare(y)).join(" ")`),
    ).toBe("a A ä resume Resume résumé z Z");
  });

  test("puts white space and punctuation before digits and digits before letters", async () => {
    expect(await value(`return ["ab", "a-b", "a b", "a1", "a_b"].sort((x, y) => x.localeCompare(y)).join("|")`)).toBe(
      "a b|a_b|a-b|a1|ab",
    );
  });

  test("sorts numbers by their value with numeric", async () => {
    expect(
      await value(
        `return ["item10", "item2", "Item1"].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).join()`,
      ),
    ).toBe("Item1,item2,item10");
    expect(await value(`return "a02".localeCompare("a2", undefined, { numeric: true })`)).toBe("0");
    expect(await value(`return "a10".localeCompare("a9")`)).toBe("-1");
  });

  test("leaves out what the sensitivity says does not count", async () => {
    expect(await value(`return "a".localeCompare("A", "en", { sensitivity: "base" })`)).toBe("0");
    expect(await value(`return "a".localeCompare("á", "en", { sensitivity: "base" })`)).toBe("0");
    expect(await value(`return "a".localeCompare("A", "en", { sensitivity: "accent" })`)).toBe("0");
    expect(await value(`return "a".localeCompare("á", "en", { sensitivity: "accent" })`)).toBe("-1");
    expect(await value(`return "a".localeCompare("á", "en", { sensitivity: "case" })`)).toBe("0");
    expect(await value(`return "a".localeCompare("A", "en", { sensitivity: "case" })`)).toBe("-1");
  });

  test("puts capitals first with caseFirst upper", async () => {
    expect(await value(`return "a".localeCompare("A", undefined, { caseFirst: "upper" })`)).toBe("1");
  });

  test("can leave punctuation out", async () => {
    expect(await value(`return "a-b".localeCompare("ab", undefined, { ignorePunctuation: true })`)).toBe("0");
  });

  test("takes the text it is called on and the one it is given as strings", async () => {
    expect(await value(`return String.prototype.localeCompare.call(12, 9, undefined, { numeric: true })`)).toBe("1");
    expect(await value(`return "undefined".localeCompare()`)).toBe("0");
  });

  test("throws for null or undefined as any string method does", async () => {
    expect(await value(`String.prototype.localeCompare.call(null, "a")`)).toContain("TypeError");
  });

  test("keeps the name and length of the built-in", async () => {
    expect(await value(`return [String.prototype.localeCompare.name, String.prototype.localeCompare.length].join()`)).toBe(
      "localeCompare,1",
    );
  });

  test("keeps the options apart for a string that is compared more than once", async () => {
    expect(
      await value(`return ["item10", "item9"].map((x) => [x.localeCompare("item9"), x.localeCompare("item9", undefined, { numeric: true }), x.localeCompare("item9")].join("/")).join(" ")`),
    ).toBe("-1/1/-1 0/0/0");
  });

  test("sorts more strings than it keeps apart, in the same order as before", async () => {
    // The sort takes a few hundred milliseconds, more on a busy machine, so it gets a longer limit than the default.
    const patient = new QuickJsSandboxService({ timeoutMs: 10_000 });
    const result = await patient.execute(`
        const words = Array.from({ length: 1_200 }, (_, i) => "w" + ((i * 7919) % 1_200));
        const sorted = words.slice().sort((x, y) => x.localeCompare(y));
        return sorted.every((word, i) => i === 0 || sorted[i - 1].localeCompare(word) < 0) ? sorted[0] + " " + sorted[1199] : "unsorted";
      `);

    expect(result.ok ? result.result : result.error).toBe("w0 w999");
  });

  test("is not carried into the next run", async () => {
    await sandbox.execute(`String.prototype.localeCompare = () => 7`);

    expect(await value(`return "a".localeCompare("b")`)).toBe("-1");
  });
});
