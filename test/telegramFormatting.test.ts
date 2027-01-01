import { describe, expect, setDefaultTimeout, test } from "bun:test";

import {
  formatCompactExecution,
  formatExecutionDocument,
  formatExecutionMessage,
  formatInlineExecutionPreview,
} from "../src/bot/formatters/telegramExecutionMessage";
import { truncateText } from "../src/utils/markdownV2";
import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

// A test here runs many programs, each in a runtime of its own, or fills the memory of one.
setDefaultTimeout(30_000);

describe("telegramExecutionMessage", () => {
  test("formats execution results with code and console", () => {
    const message = formatExecutionMessage(
      {
        ok: true,
        logs: ["hello_world", "`value`"],
        result: "2 + 2 = 4",
        durationMs: 12,
        timedOut: false,
        truncated: false,
      },
      "console.log('x');\n2 + 2",
    );

    expect(message.parseMode).toBe("MarkdownV2");
    expect(message.text).toContain("*Code*");
    expect(message.text).toContain("*Console*");
    expect(message.text).toContain("*Result*");
    expect(message.text).toContain("hello_world");
    expect(message.text).toContain("\\`value\\`");
  });

  test("omits empty console section", () => {
    const message = formatExecutionMessage(
      {
        ok: true,
        logs: [],
        result: "7",
        durationMs: 30,
        timedOut: false,
        truncated: false,
      },
      "3 + 4",
    );

    expect(message.text).toContain("*Code*");
    expect(message.text).toContain("*Result*");
    expect(message.text).not.toContain("*Console*");
    expect(message.text).toContain("_Duration: 30ms_");
  });

  test("marks truncated output", () => {
    const message = formatExecutionMessage(
      {
        ok: false,
        logs: [],
        error: "x".repeat(6_000),
        durationMs: 50,
        timedOut: false,
        truncated: false,
      },
      "x".repeat(4_000),
    );

    expect(message.text.length).toBeLessThan(4096);
    expect(message.text).toContain("truncated");
  });

  test("formats errors with code block", () => {
    const message = formatExecutionMessage(
      {
        ok: false,
        logs: [],
        error: "ReferenceError: x is not defined",
        durationMs: 15,
        timedOut: false,
        truncated: false,
      },
      "x + 1",
    );

    expect(message.text).toContain("*Code*");
    expect(message.text).toContain("*Error*");
  });

  test("prioritizes showing long user code when error is short", () => {
    const code = `${"a".repeat(1700)}END_MARKER`;
    const message = formatExecutionMessage(
      {
        ok: false,
        logs: [],
        error: "SyntaxError: unexpected token",
        durationMs: 3,
        timedOut: false,
        truncated: false,
      },
      code,
    );

    expect(message.text).toContain("END_MARKER");
    expect(message.text).not.toContain("truncated");
  });

  test("builds inline preview from result and logs", () => {
    const preview = formatInlineExecutionPreview({
      ok: true,
      logs: ["hello", "world"],
      result: "2",
      durationMs: 8,
      timedOut: false,
      truncated: false,
    });

    expect(preview.title).toBe("Result: 2");
    expect(preview.description).toContain("console: hello | world");
  });

  test("builds inline preview from errors", () => {
    const preview = formatInlineExecutionPreview({
      ok: false,
      logs: [],
      error: "ReferenceError: x is not defined",
      durationMs: 15,
      timedOut: false,
      truncated: false,
    });

    expect(preview.title).toContain("Error:");
    expect(preview.description).toContain("failed in 15ms");
  });

  test("says where a syntax error is, since the list shows it before the user picks", () => {
    const preview = formatInlineExecutionPreview({
      ok: false,
      logs: [],
      error: "SyntaxError: expecting ';'",
      line: 3,
      column: 17,
      durationMs: 2,
      timedOut: false,
      truncated: false,
    });

    expect(preview.title).toBe("Error: SyntaxError: expecting ';'");
    expect(preview.description).toBe("at line 3, column 17");
  });

  test("says a run that timed out timed out, and how long it ran", () => {
    const preview = formatInlineExecutionPreview({
      ok: false,
      logs: [],
      error: "Sandbox execution timed out.",
      durationMs: 701,
      timedOut: true,
      truncated: false,
    });

    expect(preview.title).toBe("Error: Sandbox execution timed out.");
    expect(preview.description).toBe("failed in 701ms");
  });
});

describe("error locations", () => {
  const failure = (line?: number) => ({
    ok: false as const,
    logs: [],
    error: "ReferenceError: 'total' is not defined",
    ...(line ? { line } : {}),
    durationMs: 4,
    timedOut: false,
    truncated: false,
  });
  const code = "const items = [1, 2];\nconst sum = items.length;\nconsole.log(total);\nsum";

  test("names the line and shows what is on it", () => {
    const message = formatExecutionMessage(failure(3), code);

    expect(message.text).toContain("ReferenceError: 'total' is not defined\n    at line 3: console.log(total);");
  });

  test("cuts a long source line", () => {
    const longLine = `const x = ${"1 + ".repeat(40)}1;`;
    const message = formatExecutionMessage(failure(2), `first();\n${longLine}\nlast();`);

    const errorSection = message.text.slice(message.text.indexOf("*Error*"));

    expect(errorSection).toContain("at line 2: const x = 1 + 1 + 1");
    expect(errorSection).toContain("...");
    expect(errorSection).not.toContain(longLine);
  });

  test("leaves one-line code alone, since the location is obvious", () => {
    const message = formatExecutionMessage(failure(1), "console.log(total)");

    expect(message.text).not.toContain("at line");
  });

  test("ignores a line the code does not have", () => {
    const message = formatExecutionMessage(failure(40), code);

    expect(message.text).not.toContain("at line");
  });

  test("shows nothing extra when the line is unknown", () => {
    const message = formatExecutionMessage(failure(), code);

    expect(message.text).not.toContain("at line");
  });
});

describe("syntax error carets", () => {
  const syntaxFailure = (line: number, column: number, error: string) => ({
    ok: false as const,
    logs: [],
    error,
    line,
    column,
    durationMs: 1,
    timedOut: false,
    truncated: false,
  });

  test("shows the line, a caret under the column, then the message", () => {
    const message = formatExecutionMessage(
      syntaxFailure(2, 9, "SyntaxError: unexpected token in expression: ';'"),
      "const a = 1;\nlet b = ;\nconst c = 3;",
    );

    expect(message.text).toContain("let b = ;\n        ^\nSyntaxError: unexpected token in expression: ';'");
  });

  test("keeps a tab before the error so the caret lines up under it", () => {
    const message = formatExecutionMessage(syntaxFailure(2, 10, "SyntaxError: unexpected token in expression: ';'"), "const a = 1;\n\tlet b = ;");

    expect(message.text).toContain("\tlet b = ;\n\t        ^\n");
  });

  test("places a caret after the last character of a line with no line break", () => {
    const message = formatExecutionMessage(syntaxFailure(2, 12, "SyntaxError: Unexpected end of input"), "const a = 1;\nlet b = 2 +");

    expect(message.text).toContain("let b = 2 +\n           ^\n");
  });

  test("counts characters outside ASCII by code point", () => {
    const message = formatExecutionMessage(syntaxFailure(1, 25, "SyntaxError: unexpected token in expression: ';'"), 'const s = "é😀"; let z = ;');

    // The column is 25 in code points; the emoji before it takes two cells, so the caret is 25 cells in.
    expect(message.text).toContain(`const s = "é😀"; let z = ;\n${" ".repeat(25)}^\n`);
  });

  test("counts East Asian wide characters as two cells", () => {
    const message = formatExecutionMessage(syntaxFailure(1, 19, "SyntaxError: unexpected token in expression: ';'"), 'let s = "中文"; x = ;');

    // The column is 19 in code points; 中 and 文 take two cells each, so the caret is 20 cells in.
    expect(message.text).toContain(`let s = "中文"; x = ;\n${" ".repeat(20)}^\n`);
  });
});

describe("syntax error carets after characters that are not one cell wide", () => {
  /** How many cells the caret line has before its caret, for a line that has `before` ahead of the error. */
  function cellsBefore(before: string): number {
    const line = `${before};`;
    const message = formatExecutionMessage(
      {
        ok: false,
        logs: [],
        error: "SyntaxError: unexpected token",
        line: 1,
        column: Array.from(line).length,
        durationMs: 1,
        timedOut: false,
        truncated: false,
      },
      line,
    );

    return message.text.split("\n").find((text) => text.endsWith("^"))!.length - 1;
  }

  test("an emoji of the BMP takes two cells, as the other emoji do", () => {
    expect(cellsBefore("✅❌⭐")).toBe(6);
    // A sign that is text by itself is drawn as an emoji when the variation selector follows it.
    expect(cellsBefore("\u26A0\uFE0F \u2764\uFE0F")).toBe(5);
    expect(cellsBefore("\u26A0 \u2764")).toBe(3);
  });

  test("a combining mark, a joiner and a zero width space take no cell of their own", () => {
    expect(cellsBefore("и\u0306e\u0301")).toBe(2);
    expect(cellsBefore("a\u200Bb")).toBe(2);
    // Two emoji joined into one picture.
    expect(cellsBefore("\u{1F469}\u200D\u{1F4BB}")).toBe(2);
    expect(cellsBefore("\u{1F44D}\u{1F3FD}\u{1F1E6}\u{1F1FF}")).toBe(4);
  });
});

describe("cutting text that holds characters outside the BMP", () => {
  test("a cut that would split a pair drops the whole pair", () => {
    expect(truncateText("ab\u{1F600}cdef", 6)).toEqual({ value: "ab...", truncated: true });
  });

  test("a cut leaves a letter with its marks, a flag and a joined emoji whole or out", () => {
    const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
    for (const character of ["e\u0301", "\u{1F1E6}\u{1F1FF}", "\u{1F44D}\u{1F3FD}", family]) {
      for (let kept = 1; kept < character.length; kept++) {
        expect(truncateText(`ab${character}cdefghijklmnop`, 2 + kept + 3).value).toBe("ab...");
      }
      expect(truncateText(`ab${character}cdefghijklmnop`, 2 + character.length + 3).value).toBe(`ab${character}...`);
    }
  });

  test("a letter with more marks than a reader could tell apart is cut among them", () => {
    expect(truncateText(`a${"\u0301".repeat(500)}`, 103).value).toBe(`a${"\u0301".repeat(99)}...`);
  });

  test("a cut far into a long text is where reading the whole text would put it", () => {
    const graphemes = new Intl.Segmenter();
    const wholeCut = (text: string, end: number) => {
      const start = graphemes.segment(text).containing(end)!.index;
      if (end - start <= 32) {
        return start;
      }
      return /[\ud800-\udbff]/.test(text[end - 1]) ? end - 1 : end;
    };
    const family = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}";
    const texts = [
      "\u{1F1E6}\u{1F1FF}".repeat(300),
      `a${"\u{1F1E6}\u{1F1FF}".repeat(300)}`,
      `\u{1F469}${"\u200D\u{1F469}".repeat(300)}`,
      `${"x".repeat(300)}${family.repeat(40)}`,
      `\u{1F469}${"\u0301".repeat(400)}\u200D\u{1F469}${"y".repeat(20)}`,
      `\u0915${"\u094D".repeat(400)}\u0937${"y".repeat(20)}`,
      "\r\n\u00e9".repeat(200),
    ];

    for (const text of texts) {
      for (let end = 1; end < text.length - 3; end++) {
        expect(truncateText(text, end + 3).value).toBe(`${text.slice(0, wholeCut(text, end))}...`);
      }
    }
  });

  const loneSurrogate = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

  test("never leaves half of a pair in the message or the inline preview", () => {
    for (const prefix of ["", "a"]) {
      const execution = {
        ok: true as const,
        logs: [prefix + "😀".repeat(1500)],
        result: prefix + "😀".repeat(1500),
        durationMs: 1,
        timedOut: false as const,
        truncated: false,
      };
      const message = formatExecutionMessage(execution, prefix + "😀".repeat(3000));
      const preview = formatInlineExecutionPreview(execution);

      expect(loneSurrogate.test(message.text)).toBe(false);
      expect(loneSurrogate.test(preview.title)).toBe(false);
      expect(loneSurrogate.test(preview.description)).toBe(false);
    }
  });
});

describe("sharing the room in one message", () => {
  const run = (overrides: { logs?: string[]; result?: string }) => ({
    ok: true as const,
    logs: overrides.logs ?? [],
    result: overrides.result ?? "1",
    durationMs: 2,
    timedOut: false as const,
    truncated: false,
  });
  const count = (text: string, char: string) => text.split(char).length - 1;

  test("shows a long result in full when the code is short", () => {
    const message = formatExecutionMessage(run({ result: "r".repeat(3_000) }), "bigString()");

    expect(count(message.text, "r")).toBeGreaterThanOrEqual(3_000);
    expect(message.text).not.toContain("truncated");
  });

  test("shows a long console log in full when the rest is short", () => {
    const logs = Array.from({ length: 20 }, (_, index) => `line ${index} ${"l".repeat(90)}`);
    const message = formatExecutionMessage(run({ logs }), "print()");

    expect(message.text).toContain(logs[19]);
    expect(message.text).not.toContain("truncated");
  });

  test("gives a result and a console log of the same size the same room", () => {
    const message = formatExecutionMessage(
      run({ logs: ["c".repeat(3_000)], result: "r".repeat(3_000) }),
      "x",
    );

    const console = count(message.text, "c");
    const result = count(message.text, "r");
    expect(Math.abs(console - result)).toBeLessThan(10);
    expect(console).toBeGreaterThan(1_500);
    expect(message.text).toContain("truncated");
  });

  test("keeps a short result whole next to a long console log", () => {
    const message = formatExecutionMessage(run({ logs: ["c".repeat(5_000)], result: "the answer" }), "x");

    expect(message.text).toContain("the answer");
    expect(message.text.length).toBeLessThanOrEqual(4_000);
  });

  test("fills the message but stays within it when escaping doubles the text", () => {
    const message = formatExecutionMessage(run({ result: "`".repeat(4_000) }), "`".repeat(2_000));

    expect(message.text.length).toBeLessThanOrEqual(4_000);
    expect(message.text.length).toBeGreaterThan(3_800);
  });
});

describe("curly quotes", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  test("an error caused by them says so", async () => {
    const code = "console.log(“hello”)";
    const message = formatExecutionMessage(await sandbox.execute(code), code);

    expect(message.text).toContain("SyntaxError: unexpected character");
    expect(message.text).toContain("Hint: the code has curly quotes");
  });

  test("low and reversed quotes are named as well", async () => {
    const code = "console.log(\u201Ehello\u201F)";
    const message = formatExecutionMessage(await sandbox.execute(code), code);

    expect(message.text).toContain("Hint: the code has curly quotes");
  });

  test("curly quotes inside a string that runs fine get no hint", async () => {
    const code = "'“hello”'";
    const message = formatExecutionMessage(await sandbox.execute(code), code);

    expect(message.text).not.toContain("Hint");
  });

  test("another error in code that has curly quotes gets no hint", () => {
    const message = formatExecutionMessage(
      { ok: false, logs: [], error: "SyntaxError: unexpected token in expression: ';'", durationMs: 1, timedOut: false, truncated: false },
      "'\u201Cx\u201D'; let b = ;",
    );

    expect(message.text).not.toContain("Hint");
  });
});

describe("look-alike characters", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  test("an error caused by a dash, a sign or a zero-width space says so", async () => {
    for (const code of ["2 \u2212 1", "let a = 3 \u00D7 4; a", "const s = 'a' \uFF0B 'b'; s", "const x\u200B= 5; x", "1 \u00AB 4", "16 \u00BB 2", "[\u2026[1, 2]]"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("SyntaxError: unexpected character");
      expect(message.text).toContain("Hint: the code has look-alike characters");
    }
  });

  test("a look-alike inside a string that runs fine gets no hint", async () => {
    const code = "'2 \u2212 1'";
    const message = formatExecutionMessage(await sandbox.execute(code), code);

    expect(message.text).not.toContain("Hint");
  });

  test("an unexpected character that is not a look-alike gets no hint", async () => {
    const code = "const c = \u2713;";
    const execution = await sandbox.execute(code);

    expect(execution.ok ? "" : execution.error).toContain("unexpected character");
    expect(formatExecutionMessage(execution, code).text).not.toContain("Hint");
  });
});

describe("import and export", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  test("a program that uses either is told it is not a module", async () => {
    for (const code of [
      'import fs from "fs";\nconsole.log(fs)',
      'import { a } from "b"',
      'import * as x from "x"',
      'import "side-effect"',
      "const a = 1\nexport default a",
      "export function f() {}",
      'import type { A } from "a";\nconst b: A = 1;\nb',
      "const a: number = 1;\nexport type T = number;\na",
      'import fs = require("fs");\nfs',
      "const a = 5;\nexport = a;",
    ]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Hint: this runs as a script");
    }
  });

  test("a program that loads a module with import() is told there are none", async () => {
    for (const code of ['await import("fs")', 'const { chunk } = await import("lodash");\nchunk([1, 2])']) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Hint: the sandbox has no modules or packages to import");
    }
  });

  test("other errors get no hint", async () => {
    for (const code of ["if (1 {", "const s = 'import a from b'; s.x.y"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).not.toContain("Hint");
    }
  });
});

describe("host APIs the sandbox does not have", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  test("a program that calls require, process, fetch or module is told there is no host", async () => {
    for (const code of [
      "require('fs')",
      "const fs = require('fs'); fs.readFileSync('x')",
      "process.env.TOKEN",
      "fetch('https://example.com')",
      "module.exports = 1",
      "console.log(__dirname)",
      "new WebSocket('wss://example.com')",
      "new XMLHttpRequest()",
      "Deno.version",
      "await axios.get('https://example.com')",
    ]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Hint: the sandbox has no require, process, fetch or file system");
    }
  });

  test("a program for a web page is told there is no page", async () => {
    for (const code of [
      "document.title",
      "alert('hi')",
      "window.innerWidth",
      "localStorage.getItem('a')",
      "navigator.userAgent",
      "$('#a').hide()",
    ]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Hint: this is not a browser");
    }
  });

  test("a program that prints the way another language does is told about console.log", async () => {
    for (const code of ["print('hi')", "const a = 1;\nprintln(a)"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Hint: in JavaScript, console.log prints a value");
    }
  });

  test("a program that calls a function of Math by its name alone is told where it is", async () => {
    for (const [code, name] of [["sqrt(16)", "sqrt"], ["const a = 2;\npow (a, 3)", "pow"], ["2 * PI", "PI"], ["max(1, 2)", "max"]]) {
      expect(formatExecutionMessage(await sandbox.execute(code), code).text).toContain(`Hint: in JavaScript it is Math.${name}.`);
    }
    for (const code of ["const a = 1;\na > max", "log(5)"]) {
      expect(formatExecutionMessage(await sandbox.execute(code), code).text).not.toContain("Hint");
    }
  });

  test("a program that asks for a value is told to have it in the code", async () => {
    for (const code of ["const name = prompt('Your name?');\nname", "Number(input())"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Write the value in the code");
    }
  });

  test("a program that defines its own name, or reads one that is there, gets no hint", async () => {
    for (const code of ["const process = 1; process + 1", "const alert = (x) => x; alert(2)", "new Node(1)", "typeof window", "const require = (x) => x; require(2)", "typeof fetch"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).not.toContain("Hint");
    }
  });
});

describe("output that needs a file", () => {
  const run = (logs: string[], result = "1") => ({
    ok: true as const,
    logs,
    result,
    durationMs: 2,
    timedOut: false as const,
    truncated: false,
  });

  test("the message says whether it had to leave something out", () => {
    expect(formatExecutionMessage(run(["a"]), "x").cut).toBe(false);
    expect(formatExecutionMessage(run(["a".repeat(5_000)]), "x").cut).toBe(true);
  });

  test("a cut made by the sandbox alone is not one", () => {
    expect(formatExecutionMessage({ ...run(["a"]), truncated: true }, "x").cut).toBe(false);
  });

  test("the file holds every section whole and unescaped", () => {
    const text = formatExecutionDocument(run(["a`b", "c"], "d\\e"), "code()");

    expect(text).toBe(
      ["Code", "----", "code()", "", "Console", "-------", "a`b", "c", "", "Result", "------", "d\\e", ""].join("\n"),
    );
  });

  test("the file names the error and its line like the message does", () => {
    const text = formatExecutionDocument(
      { ok: false, logs: [], error: "ReferenceError: x is not defined", line: 2, durationMs: 1, timedOut: false, truncated: false },
      "a();\nx;",
    );

    expect(text).toContain("Error\n-----\nReferenceError: x is not defined\n    at line 2: x;\n");
  });
});

describe("lone surrogates in what a program printed", () => {
  const loneSurrogate = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

  test("are sent as U+FFFD in the message and the preview, so Telegram gets well-formed text", () => {
    const execution = {
      ok: true as const,
      logs: ["half \ud800 here"],
      result: "\udc00 result",
      durationMs: 1,
      timedOut: false as const,
      truncated: false,
    };
    const code = "'\ud800'";

    const message = formatExecutionMessage(execution, code);
    const preview = formatInlineExecutionPreview(execution);

    for (const text of [message.text, preview.title, preview.description]) {
      expect(loneSurrogate.test(text)).toBe(false);
    }
    expect(message.text).toContain("half � here");
    expect(message.text).toContain("� result");
  });

  test("a lone surrogate at the cut keeps the message within the limit", () => {
    const result = "a".repeat(3_990) + "\ud800" + "b".repeat(200);
    const message = formatExecutionMessage({
      ok: true,
      logs: [],
      result,
      durationMs: 1,
      timedOut: false,
      truncated: false,
    });

    expect(message.text.length).toBeLessThanOrEqual(4_096);
    expect(message.cut).toBe(true);
    expect(loneSurrogate.test(message.text)).toBe(false);
  });
});

describe("syntax error carets in a message, from a real run", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  /** The source line and the caret line above the message, as they are before escaping. */
  function caretPair(text: string): { source: string; caret: string } {
    const plain = text.replace(/\\([`\\])/g, "$1");
    const lines = plain.split("\n");
    const at = lines.findIndex((line) => line.trimEnd().endsWith("^"));
    expect(at).toBeGreaterThan(0);
    return { source: lines[at - 1], caret: lines[at] };
  }

  test("a long line is cut around the error, keeps the caret under it and stays within the limit", async () => {
    const code = `const total = ${"1 + ".repeat(70)}1 2;`;
    const message = formatExecutionMessage(await sandbox.execute(code), code);
    const { source, caret } = caretPair(message.text);

    expect(message.text.length).toBeLessThanOrEqual(4_096);
    expect(source.length).toBeLessThanOrEqual(100);
    expect(source).toContain("...");
    expect(caret.indexOf("^")).toBe(source.lastIndexOf("2"));
  });

  test("a character outside the BMP before the error takes two cells, as it does in a monospace font", async () => {
    // The `!` after a string is a non-null assertion as TypeScript reads it, so
    // the error is the `1` after it: three emoji before it take three extra cells.
    const code = '"😀😀😀" ! 1';
    const message = formatExecutionMessage(await sandbox.execute(code), code);
    const { caret } = caretPair(message.text);

    expect(caret.indexOf("^")).toBe(11);
  });

  test("the caret stays under the error when the source has backticks that are escaped in the message", async () => {
    const code = "const a_b = `x` 1;";
    const message = formatExecutionMessage(await sandbox.execute(code), code);
    const { source, caret } = caretPair(message.text);

    expect(message.text).toContain("\\`x\\`");
    expect(caret.indexOf("^")).toBe(source.indexOf("1"));
  });
});

describe("names that are spelled almost right", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
  const answerTo = async (code: string) => formatExecutionMessage(await sandbox.execute(code), code).text;

  test("a word that begins with a capital letter it should not have is named", async () => {
    for (const [code, meant, written] of [
      ["Const a = 5", "const", "Const"],
      ["let a = 1;\nIf (a) { a = 2 }", "if", "If"],
      ["function f() { Return 5 }", "return", "Return"],
      ["Console.log(1)", "console", "Console"],
      ["json.parse('1')", "JSON", "json"],
      ["const userName = 'Ada';\nusername", "userName", "username"],
      ["[1, 2].foreach((n) => n)", "forEach", "foreach"],
      ["'a'.trim().touppercase()", "toUpperCase", "touppercase"],
      ["const a = [1];\na.foreach((n) => n)", "forEach", "foreach"],
      ["Math.Random()", "random", "Random"],
      ["console.Log(1)", "log", "Log"],
    ]) {
      expect(await answerTo(code)).toContain(`Hint: capital letters matter in JavaScript: it is ${meant}, not ${written}.`);
    }
  });

  test("the word that was meant is named when one letter is wrong, missing, doubled or out of its place", async () => {
    for (const [code, meant] of [
      ["consol.log(1)", "console"],
      ["const total = 1;\ntotla + 1", "total"],
      ["fucntion f() {}", "function"],
      ["let a = 1;\nretrun a", "return"],
      ["cosnt a = 1", "const"],
      ["[1].filtr((n) => n)", "filter"],
      ["const s = 'a';\ns.toUppercasse()", "toUpperCase"],
      ["JSON.stringfy({})", "stringify"],
      ["Array.form([1])", "from"],
      ["[1].mpa((n) => n)", "map"],
    ]) {
      expect(await answerTo(code)).toContain(`Hint: did you mean ${meant}?`);
    }
  });

  test("a name that is far from every other, short or differs in a number is not guessed at", async () => {
    for (const code of ["const data1 = 1;\ndata2", "const a = 1;\nb", "const user = {};\nuser.run()", "{ const items = 1 }\nitems", "const count = 1;\ntotal"]) {
      expect(await answerTo(code)).not.toContain("Hint");
    }
  });

  test("a method of another language is told what it is in JavaScript", async () => {
    for (const [code, hint] of [
      ["[1, 2].contains(1)", "in JavaScript contains is includes."],
      ["const a = [1];\na.append(2)", "in JavaScript append is push for an array"],
      ["' a '.strip().upper()", "in JavaScript strip is trim."],
      ["'abc'.length()", "length is a value and not a function."],
      ["new Map().size()", "size is a value and not a function."],
    ]) {
      expect(await answerTo(code)).toContain(`Hint: ${hint}`);
    }
  });

  test("a word with a Cyrillic letter that looks like a Latin one is named", async () => {
    for (const [code, written] of [
      ["\u0441onsole.log(1)", "\u0441onsole"],
      ["\u0441onst a = 1", "\u0441onst"],
      ["const \u0430 = 1;\na", "a"],
      ["[1].m\u0430p((n) => n)", "m\u0430p"],
    ]) {
      expect(await answerTo(code)).toContain(`Hint: a letter in ${written} is Cyrillic in one place and Latin in another.`);
    }
  });

  test("another error in code that has such a word gets no hint", async () => {
    for (const code of ["const text = 'For you';\nlet b = ;", "nothing.like(it)", "({}).map((n) => n)", "[].nothing()", "class User {}\nuser", "try { null.a } catch (e) { error }", "let a = 1; let a = 2", "const Return = 1; Return.x.y"]) {
      expect(await answerTo(code)).not.toContain("Hint");
    }
  });
});

describe("brackets that do not match", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
  const answerTo = async (code: string) => formatExecutionMessage(await sandbox.execute(code), code).text;

  test("the one that is never closed is named, with its line", async () => {
    for (const [code, hint] of [
      ["function f() {\n  console.log(1)", "the { on line 1"],
      ["class A {\n  m() {\n    return 1\n\n}", "the { on line 1"],
      ["function f() {\n  if (1) {\n    g(\n}", "the ( on line 3"],
      ["const x = { a: 1, b: [1, 2, }", "the ["],
      ["console.log('hi'", "the ("],
      ["/* 1/2 { */ const constructor = {", "the {"],
      ["const s = \"(\"; // {\nconst re = /[(]/;\nconst half = 4 / 2;\nif (half) {", "the { on line 4"],
      ["const a = `x ${[1].map((n) => `<${n}>`)} {`;\nf(", "the ( on line 2"],
    ]) {
      // A backtick and a backslash would be escaped in the message, and none of these hints has one.
      expect(await answerTo(code)).toContain(`Hint: ${hint} is never closed.`);
    }
    expect(await answerTo("const a = `abc")).toContain("Hint: the \\` is never closed.");
  });

  test("the one that closes nothing is said to", async () => {
    expect(await answerTo("if (1) {\n  2\n}\n}")).toContain("Hint: this } closes nothing.");
    expect(await answerTo("console.log(1))")).toContain("Hint: this ) closes nothing.");
  });

  test("an error between brackets that match gets no hint", async () => {
    for (const code of ["f(1 +)", "[1, 2].map((n) => )", "2 +", "try { 1 }", "JSON.parse('{')", "const a = { b: }"]) {
      expect(await answerTo(code)).not.toContain("Hint");
    }
  });
});

describe("a program in another language", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
  const answerTo = async (code: string) => formatExecutionMessage(await sandbox.execute(code), code).text;

  test("is told that only JavaScript runs", async () => {
    for (const code of [
      "def f(x):\n    return x\nprint(f(1))",
      "for i in range(10):\n    print(i)",
      "import math\nprint(math.pi)",
      "from math import sqrt\nsqrt(4)",
      "print 'x'",
      "#include <stdio.h>\nint main() { return 0; }",
      'cout << "x" << endl;',
      'System.out.println("x");',
      'Console.WriteLine("x");',
      "package main\nfunc main() {}",
      "fn main() {}",
      "<?php echo 1;",
      "SELECT name FROM users WHERE id = 1",
    ]) {
      expect(await answerTo(code)).toContain("Hint: this looks like another language");
    }
  });

  test("JavaScript and TypeScript that fail are not", async () => {
    for (const code of [
      "import fs from 'fs'",
      "class A { int = 1; print = 'x' }\nlet b = ;",
      "label:\nfor (const x of [1]) { continue label }\nlet b = ;",
      "const f = (a: number): void => {}\nlet b = ;",
      "abstract class A { public static make(): A { return null! } }\nlet b = ;",
      "throw new SyntaxError('def f')",
    ]) {
      expect(await answerTo(code)).not.toContain("another language");
    }
  });
});

describe("a message that is no code", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
  const answerTo = async (code: string) => formatExecutionMessage(await sandbox.execute(code), code).text;

  test("is told what the bot is for", async () => {
    for (const text of ["hello", "Hi, how are you?", "привет", "Привет, как дела?", "salam necəsən", "Don't you speak English", "What does this bot do?", "npm install lodash"]) {
      expect(await answerTo(text)).toContain("Hint: this does not look like code");
    }
  });

  test("code that fails is not", async () => {
    for (const code of ["foo", "typeof foo.bar", "new Foo", "const имя = 1;\nдругое", "console.log hello world", "5 mod 2", "total, count"]) {
      expect(await answerTo(code)).not.toContain("does not look like code");
    }
  });
});

describe("an HTML page", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  test("is told to be one, and other JSX is not", async () => {
    for (const [code, hinted] of [
      ["<!DOCTYPE html>\n<html><body>hi</body></html>", true],
      ["<script>\nconsole.log(1)\n</script>", true],
      ["const a = <div>hi</div>;", false],
    ] as const) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text.includes("Hint: this is HTML")).toBe(hinted);
    }
  });
});

describe("await in a function that is not async", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
  const answerTo = async (code: string) => formatExecutionMessage(await sandbox.execute(code), code).text;

  test("is told where await works", async () => {
    for (const code of [
      "function f() {\n  const r = await g();\n}\nf()",
      "[1].map((n) => { await n })",
      "function f() { return await (1) }\nf()",
    ]) {
      expect(await answerTo(code)).toContain("Hint: await works at the top of the program and in functions that start with async");
    }
  });

  test("another error after an await that is right gets no hint", async () => {
    for (const code of ["await null.x", "const f = async () => { await 1; nothing };\nawait f()", "const o = {}; o.await (", "const f = async () => { await ; }"]) {
      expect(await answerTo(code)).not.toContain("Hint: await");
    }
  });
});

describe("a run that hits the time limit", () => {
  test("is told what usually takes that long", async () => {
    const code = "let i = 0;\nwhile (i < 10) {}";
    const message = formatExecutionMessage(await new QuickJsSandboxService({ timeoutMs: 100 }).execute(code), code);

    expect(message.text).toContain("Sandbox execution timed out.\nHint: the code ran longer than a run may take");
  });
});

describe("a run that hits the memory limit", () => {
  test("is told what usually takes that much", async () => {
    const code = "const a = [];\nwhile (true) a.push('x'.repeat(1e6).split(''));";
    const message = formatExecutionMessage(await new QuickJsSandboxService({ timeoutMs: 10_000 }).execute(code), code);

    expect(message.text).toContain("Hint: the code kept more in memory than a run may have");
  });
});

describe("code fences that are never closed", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

  test("a fence that is opened and not closed gets a hint", async () => {
    for (const code of ["```js\nconst a = 1;\na + 1", "```js 1 + 1", "```"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).toContain("Hint: the code starts with a code fence that is never closed");
    }
  });

  test("a fence that is closed, or code that does not start with one, gets no hint", async () => {
    for (const code of ["```js\n1 + 1\n``` + nope", "const a = 1; ```x", "1 +"]) {
      const message = formatExecutionMessage(await sandbox.execute(code), code);

      expect(message.text).not.toContain("Hint: the code starts with a code fence");
    }
  });
});

describe("inline preview and share cut-offs", () => {
  const run = (result: string, logs: string[] = []) => ({
    ok: true as const,
    logs,
    result,
    durationMs: 1,
    timedOut: false as const,
    truncated: false as const,
  });

  test("a title is cut to 64 characters, the ellipsis included", () => {
    const preview = formatInlineExecutionPreview(run("a".repeat(100)));

    expect(preview.title).toBe(`Result: ${"a".repeat(53)}...`);
  });

  test("a description is cut to 128 characters, the ellipsis included", () => {
    const preview = formatInlineExecutionPreview(run("1", ["b".repeat(200)]));

    expect(preview.description).toBe(`console: ${"b".repeat(116)}...`);
  });

  test("a share keeps code of up to 600 characters and a result of up to 300", () => {
    expect(formatCompactExecution(run("a".repeat(300)), "x".repeat(600))).toBeDefined();
    expect(formatCompactExecution(run("a".repeat(301)), "x")).toBeUndefined();
    expect(formatCompactExecution(run("1"), "x".repeat(601))).toBeUndefined();
  });

  test("a line of code longer than 80 characters is cut around the error", () => {
    const failure = {
      ok: false as const,
      logs: [],
      error: "SyntaxError: unexpected token in expression: ';'",
      line: 1,
      column: 81,
      durationMs: 1,
      timedOut: false,
      truncated: false,
    };
    const message = formatExecutionMessage(failure, "x".repeat(81));

    expect(message.text).toContain(`...${"x".repeat(80)}\n${" ".repeat(82)}^`);
  });
});

describe("a type argument in a program that reads as JavaScript", () => {
  const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
  const answerTo = async (code: string) => formatExecutionMessage(await sandbox.execute(code), code).text;
  const hint = "Hint: this line also reads as JavaScript";

  test("is told why the type is not defined", async () => {
    for (const code of [
      "console.log(new Set<number>([1]))",
      "const s = new Set<string>(['a']);",
      "const a = 1;\nnew Array<string>(3)",
      "Array.from<number, string>([1])",
    ]) {
      expect(await answerTo(code)).toContain(hint);
    }
  });

  test("a type name that is simply used as a value is not", async () => {
    for (const code of ["console.log(number)", "const a = 1 < 2;\nstring", "f(x > (1), number)"]) {
      expect(await answerTo(code)).not.toContain(hint);
    }
  });
});
