import { describe, expect, test } from "bun:test";
import type { MessageEntity } from "grammy/types";

import { codeInMessage, codeWritten, stripCodeFence } from "../src/bot/codeInput";

/** What a chat sends for a text typed with backticks, or other markup: the marks are gone and what was in them is marked. */
function asSent(typed: string, mark = "`", type: "code" | "spoiler" | "bold" | "strikethrough" | "italic" = "code"): { sent: string; entities: MessageEntity[] } {
  const entities: MessageEntity[] = [];
  let sent = "";
  const parts = typed.split(mark);
  parts.forEach((part, index) => {
    if (index % 2 === 1 && index < parts.length - 1) {
      entities.push({ type, offset: sent.length, length: part.length });
      sent += part;
    } else {
      // An opening mark that nothing closes stays in the text.
      sent += (index % 2 === 1 ? mark : "") + part;
    }
  });
  return { sent, entities };
}

describe("stripCodeFence", () => {
  test("removes a fence with a language name", () => {
    expect(stripCodeFence("```js\n1 + 1\n```")).toBe("1 + 1");
    expect(stripCodeFence("```typescript\nconst a: number = 1;\na\n```")).toBe("const a: number = 1;\na");
  });

  test("removes a fence with a space before the language name, and fences of four backticks or tildes", () => {
    expect(stripCodeFence("``` js\n1 + 1\n```")).toBe("1 + 1");
    expect(stripCodeFence("````js\n1 + 1\n````")).toBe("1 + 1");
    expect(stripCodeFence("~~~js\n1 + 1\n~~~")).toBe("1 + 1");
    expect(stripCodeFence("~~~\nconsole.log(1)\n~~~")).toBe("console.log(1)");
    expect(stripCodeFence("````\nconst s = '```';\ns\n````")).toBe("const s = '```';\ns");
  });

  test("removes a closing fence that is longer than the opening one", () => {
    expect(stripCodeFence("```js\n1 + 1\n````")).toBe("1 + 1");
    expect(stripCodeFence("~~~\n1 + 1\n~~~~~")).toBe("1 + 1");
    expect(stripCodeFence("```\nconst s = `a`;\ns\n```")).toBe("const s = `a`;\ns");
    expect(stripCodeFence("```\nconst s = `a````")).toBe("const s = `a`");
  });

  test("removes a fence without a language and with Windows line endings", () => {
    expect(stripCodeFence("```\n1 + 1\n```")).toBe("1 + 1");
    expect(stripCodeFence("```js\r\n1 + 1\r\n```")).toBe("1 + 1");
  });

  test("removes what a page adds to the language of a fence, and nothing that may be code", () => {
    for (const info of ['js title="a b.js"', "js {1,3-5}", "ts showLineNumbers", "js title='x' {2} showLineNumbers", "jsx filename={x}"]) {
      expect(stripCodeFence(`\`\`\`${info}\n1 + 1\n\`\`\``)).toBe("1 + 1");
    }
    expect(stripCodeFence("```js const a = 1;\na\n```")).toContain("const a = 1;");
  });

  test("removes a fence whose code starts on its line and goes on after it", () => {
    expect(stripCodeFence("```const a = 1;\na + 1```")).toBe("const a = 1;\na + 1");
    expect(stripCodeFence("```js const a = 1;\na + 1\n```")).toBe("const a = 1;\na + 1");
    expect(stripCodeFence("```a; b\n``` + ```\nc```")).toBe("```a; b\n``` + ```\nc```");
  });

  test("ignores whitespace around the fence", () => {
    expect(stripCodeFence("\n  ```js\nfoo()\n```  \n")).toBe("foo()");
  });

  test("removes a fence written on one line", () => {
    expect(stripCodeFence("```1 + 1```")).toBe("1 + 1");
  });

  test("removes the language name of a fence written on one line", () => {
    expect(stripCodeFence("```js console.log(1)```")).toBe("console.log(1)");
    expect(stripCodeFence("```typescript const a: number = 1; a```")).toBe("const a: number = 1; a");
  });

  test("keeps a word that starts a one-line fence when it is part of the code", () => {
    expect(stripCodeFence("```typeof x```")).toBe("typeof x");
    expect(stripCodeFence("```js```")).toBe("js");
    expect(stripCodeFence("```js + 1```")).toBe("js + 1");
  });

  test("keeps blank lines inside the code", () => {
    expect(stripCodeFence("```js\na();\n\nb();\n```")).toBe("a();\n\nb();");
  });

  test("leaves code that is not wrapped in a fence alone", () => {
    for (const code of ["1 + 1", "`a${1}`", "console.log(`x`)", "```js\n1 + 1", "x = ```", "// ```\n1"]) {
      expect(stripCodeFence(code)).toBe(code);
    }
  });
});

describe("codeInMessage", () => {
  test("runs the block Telegram marked, and leaves out the text around it", () => {
    const text = "what is this?\n```js\n6 * 7\n```";

    expect(codeInMessage(text, [{ type: "pre", offset: text.indexOf("6"), length: 5, language: "js" }])).toBe("6 * 7");
  });

  test("takes the fence off a message without entities, as stripCodeFence does", () => {
    expect(codeInMessage("```js\n1 + 1\n```", undefined)).toBe("1 + 1");
    expect(codeInMessage("```js\n1 + 1\n```", [{ type: "bold", offset: 0, length: 3 }])).toBe("1 + 1");
  });

  test("puts back the backticks of a template literal, which a client sends as marked text", () => {
    const text = "const n = 2; `hi ${n}` + `!`";
    const { sent, entities } = asSent(text);

    expect(sent).toBe("const n = 2; hi ${n} + !");
    expect(codeInMessage(sent, entities)).toBe(text);
    // One that has another inside it is marked in two pieces.
    const nested = asSent("const a = [1]; `<${a.map((n) => `${n}`)}>`");
    expect(codeInMessage(nested.sent, nested.entities)).toBe("const a = [1]; `<${a.map((n) => `${n}`)}>`");
  });

  test("runs a message that is marked as code from end to end as it is", () => {
    expect(codeInMessage("6 * 7", [{ type: "code", offset: 0, length: 5 }])).toBe("6 * 7");
    expect(
      codeInMessage("let a = 2;\na * 3", [
        { type: "code", offset: 0, length: 10 },
        { type: "code", offset: 11, length: 5 },
      ]),
    ).toBe("let a = 2;\na * 3");
    // Marked from the menu of a client, which leaves the backticks in the code alone.
    expect(codeInMessage("`${6 * 7}!`", [{ type: "code", offset: 0, length: 11 }])).toBe("`${6 * 7}!`");
  });

  test("puts back the operators that a client takes for a spoiler, bold or struck through text", () => {
    for (const [code, mark, type] of [
      ["a || b || c", "||", "spoiler"],
      ["const x = f(1)||[2]||{}; x", "||", "spoiler"],
      ["type || b || c || d", "||", "spoiler"],
      ["2 ** 3 ** 2", "**", "bold"],
      ["(1 + 1)**x**-1", "**", "bold"],
      ["~~'7.9' + ~~'1.5'", "~~", "strikethrough"],
      ["Math.max(~~a, ~~b)", "~~", "strikethrough"],
      ["return ~~(a / 2) + ~~b", "~~", "strikethrough"],
    ] as const) {
      const { sent, entities } = asSent(code, mark, type);

      expect(sent).not.toBe(code);
      expect(codeInMessage(sent, entities)).toBe(code);
    }
  });

  test("leaves code alone that is bold, hidden or struck through for its looks", () => {
    const marked = (text: string, part: string, type: "bold" | "spoiler" | "strikethrough") =>
      codeInMessage(text, [{ type, offset: text.indexOf(part), length: part.length }]);

    for (const [text, part] of [
      ["const x = 1; x", "const"],
      ["const x = 1; x", "x"],
      ["x instanceof Map", "instanceof"],
      ["async function f() {}", "function"],
      ["function f(a) { return a }", "f"],
      ["return f(1)", "f"],
      ["new Map([[1, 2]])", "Map"],
      ["let a = 1\na + 1\na", "a + 1"],
      ["6 * 7", "6 * 7"],
    ]) {
      expect(marked(text, part, "bold")).toBe(text);
      expect(marked(text, part, "spoiler")).toBe(text);
      expect(marked(text, part, "strikethrough")).toBe(text);
    }
  });

  test("puts back the underscores of __proto__, and leaves other italic text alone", () => {
    const { sent, entities } = asSent("a.__proto__ === b.__proto__", "__", "italic");

    expect(sent).toBe("a.proto === b.proto");
    expect(codeInMessage(sent, entities)).toBe("a.__proto__ === b.__proto__");
    expect(codeInMessage("x + 1", [{ type: "italic", offset: 0, length: 1 }])).toBe("x + 1");
  });

  test("puts back the backticks of a message that is one template literal", () => {
    const { sent, entities } = asSent("`${6 * 7} is the answer`");

    expect(codeInMessage(sent, entities)).toBe("`${6 * 7} is the answer`");
  });
});

describe("code between the words of a message", () => {
  const codeOf = (typed: string) => {
    const { sent, entities } = asSent(typed);
    return codeInMessage(sent, entities);
  };

  test("runs the first piece of code of a message that explains it", () => {
    expect(codeOf("You can use `[...new Set([1, 1])].length` for that")).toBe("[...new Set([1, 1])].length");
    expect(codeOf("Don't sort it, reverse it: `[1, 2].reverse()`")).toBe("[1, 2].reverse()");
    expect(codeOf("попробуй вот так: `6 * 7`, это проще чем `7 * 6`")).toBe("6 * 7");
  });

  test("takes code around a template literal for code, whatever its strings and comments say", () => {
    for (const code of [
      "const who = 'my dear friend'; `hi ${who}`",
      "// call `f` before the other one\nconst f = 1;\nf",
      "/* two words */ const a = `b`; a",
      "abstract class A { static readonly b: string = `c` }",
      "const isText = (x: unknown): x is string => typeof x === `string`; isText(1)",
      "for (const x of [1]) console.log(`${x}`)",
      "const t = 'a b'.replace(/two words/, `c`); t",
      "a\nb = `c`",
    ]) {
      expect(codeOf(code)).toBe(code);
    }
  });
});

describe("codeWritten", () => {
  const text = "first\nlet a = 2;\nthen\na * 3\nis\n6";
  const block = (code: string, language?: string): MessageEntity => ({
    type: "pre",
    offset: text.indexOf(code),
    length: code.length,
    language,
  });

  test("joins the blocks of a program that is written in several", () => {
    expect(codeWritten(text, [block("let a = 2;", "js"), block("a * 3", "js")])).toBe("let a = 2;\na * 3");
    expect(codeWritten(text, [block("let a = 2;"), block("a * 3")])).toBe("let a = 2;\na * 3");
  });

  test("leaves out a block that is not in the language of the first", () => {
    expect(codeWritten(text, [block("let a = 2;", "js"), block("a * 3", "js"), block("6")])).toBe("let a = 2;\na * 3");
    expect(codeWritten(text, [block("a * 3", "js"), block("6", "text")])).toBe("a * 3");
  });
});
