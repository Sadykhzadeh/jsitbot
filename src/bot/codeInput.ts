import type { MessageEntity } from "grammy/types";

// Code pasted from a chat, a README or an answer on a forum usually comes in a
// fence, with a language name after the opening one. As JavaScript that is a
// pair of empty template literals around the real program, and it fails with
// "not a function", so the fence is taken off first.
// A closing fence on a line of its own may be longer than the opening one, as in Markdown.
// Pages that render Markdown may add to the language: ```js title="a.js" {1,3} showLineNumbers.
const FENCED_BLOCK =
  /^(([`~])\2{2,})[ \t]*(?:[A-Za-z0-9_+#-]+(?:[ \t]+(?:[\w-]+=(?:"[^"\n]*"|'[^'\n]*'|\{[^}\n]*\})|\{[\d, -]+\}|showLineNumbers))*[ \t]*)?\r?\n([\s\S]*?)(?:\r?\n\1\2*|\1)$/;
// A fence with code right after it, on one line or on several.
const FENCED_FROM_ITS_LINE = /^```([^`\n](?:(?!```)[\s\S])*?)\s*```$/;
// The name of a language that may stand before the code on the line of its fence.
// Only these, and only before something that can start code: any other word, or
// an operator after it, may be part of the code.
const LANGUAGE_NAME = /^(?:js|javascript|mjs|node|ts|typescript)[ \t]+(?=[A-Za-z0-9_$"'`([{!~])/i;

export function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const block = FENCED_BLOCK.exec(trimmed);
  if (block) {
    return block[3];
  }

  const inline = FENCED_FROM_ITS_LINE.exec(trimmed);

  return inline ? inline[1].replace(LANGUAGE_NAME, "") : text;
}

// The words that stand where an operator could and are not what one works on.
const KEYWORD =
  "as|async|await|case|class|const|default|delete|do|else|export|extends|function|if|implements|import|in|instanceof|interface|let|new|of|return|satisfies|static|throw|typeof|var|void|while|yield";
const ENDS_IN_KEYWORD = new RegExp(`(?<![\\w$.])(?:${KEYWORD})$`);
const LONGEST_KEYWORD = 10;
const STARTS_WITH_KEYWORD = new RegExp(`^(?:${KEYWORD})(?![\\w$])`);

/** Whether the code before a place ends in a value, and the code after it on its line starts with one. */
function operandsAround(text: string, at: number): { before: boolean; after: boolean } {
  const before = text.slice(0, at).trimEnd();
  const after = text.slice(at).replace(/^[^\S\n]+/, "");

  return {
    before: /[\p{L}\d_$)\]}'"`]$/u.test(before) && !ENDS_IN_KEYWORD.test(before.slice(-LONGEST_KEYWORD - 1)),
    after: /^[\p{L}\d_$([{'"`!~+-]/u.test(after) && !STARTS_WITH_KEYWORD.test(after),
  };
}

// Words that TypeScript, or JavaScript in one place, has before or after a name, on top of the keywords.
const NAMELIKE_KEYWORD =
  "abstract|accessor|asserts|declare|enum|from|get|global|infer|is|keyof|module|namespace|out|override|private|protected|public|readonly|set|super|this|type|unique|using|with";
// At the start of a sentence they have a capital letter.
const IS_KEYWORD = new RegExp(`^(?:${KEYWORD}|${NAMELIKE_KEYWORD})$`, "i");
// The places in code that may hold any text: comments, strings, templates and regular expressions.
const FREE_TEXT =
  /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|(?<!\p{L})'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`|\/(?:[^/\\\n]|\\.)+\//gu;
const WORD_THEN_WORD = /(?<![\p{L}\p{M}\p{N}_$'’])([\p{L}_$][\p{L}\p{M}\p{N}_$'’]*)[^\S\n]+(?=([\p{L}_$][\p{L}\p{M}\p{N}_$]*))/gu;

/**
 * Whether a text has two words side by side that are no keywords, which people
 * write and no program has outside its strings and comments.
 */
export function hasSentence(text: string): boolean {
  return Array.from(text.replace(FREE_TEXT, '""').matchAll(WORD_THEN_WORD)).some(
    ([, first, second]) => !IS_KEYWORD.test(first) && !IS_KEYWORD.test(second),
  );
}

// What a client takes for the marks of each kind of text, and whether it stands between two values or before one.
const OPERATORS: Partial<Record<MessageEntity["type"], { operator: string; isBinary: boolean }>> = {
  spoiler: { operator: "||", isBinary: true },
  bold: { operator: "**", isBinary: true },
  strikethrough: { operator: "~~", isBinary: false },
};

/**
 * The operator that a client took for markup: `a || b || c` is sent with `b` as
 * a spoiler, `2 ** 3 ** 2` with `3` in bold and `~~a + ~~b` with `a +` struck
 * through, and none has its operators any more. The same marks also come from
 * the menu of a client or with text copied from a page, so the operator is put
 * back only where code can have it in both of its places.
 */
function lostOperator(text: string, { type, offset, length }: MessageEntity): string | undefined {
  const lost = OPERATORS[type];
  const fits = [offset, offset + length].every((at) => {
    const { before, after } = operandsAround(text, at);
    return after && before === lost?.isBinary;
  });

  return fits ? lost?.operator : undefined;
}

// The names in JavaScript that a client takes for italic text, without the underscores around them.
const UNDERSCORED_NAME = /^(?:proto|(?:define|lookup)[GS]etter)$/;

function isUnderscoredName(text: string, { type, offset, length }: MessageEntity): boolean {
  return type === "italic" && UNDERSCORED_NAME.test(text.slice(offset, offset + length));
}

/**
 * The text with what a client took out of it as markup. Typing `text` in
 * backticks sends the bare text marked as a `code` entity, so a template literal
 * loses its quotes on the way. When everything is marked, the backticks were
 * around the code and not a part of it, so they stay out, unless what is marked
 * has a `${` that no template literal in it explains.
 */
function withMarkup(text: string, entities: readonly MessageEntity[]): string {
  let outside = "";
  let end = 0;
  for (const { type, offset, length } of entities) {
    if (type === "code") {
      outside += text.slice(end, offset);
      end = offset + length;
    }
  }
  const isAllCode = (outside + text.slice(end)).trim() === "" && (text.includes("`") || !text.includes("${"));
  if (isAllCode) {
    return text;
  }

  const typed = entities.flatMap((entity) => {
    const mark =
      entity.type === "code" ? "`" : isUnderscoredName(text, entity) ? "__" : lostOperator(text, entity);
    return mark ? [{ at: entity.offset, mark }, { at: entity.offset + entity.length, mark }] : [];
  });
  let restored = "";
  let done = 0;
  for (const { at, mark } of typed.sort((a, b) => a.at - b.at)) {
    restored += text.slice(done, at) + mark;
    done = at;
  }

  return restored + text.slice(done);
}

/**
 * The first piece of code in a text that has words around it, as in "you can
 * use `[...new Set(a)]` for that". None when what is around is code too, and the
 * backticks belong to its template literals.
 */
function codeAmongWords(text: string, entities: readonly MessageEntity[]): string | undefined {
  const pieces = entities.filter((entity) => entity.type === "code");
  let around = "";
  let end = 0;
  for (const { offset, length } of pieces) {
    around += text.slice(end, offset) + "``";
    end = offset + length;
  }

  return pieces.length > 0 && hasSentence(around + text.slice(end))
    ? text.slice(pieces[0].offset, pieces[0].offset + pieces[0].length)
    : undefined;
}

/** The marks on a part of a text, counted from where the part starts. */
function marksWithin(entities: readonly MessageEntity[], start: number, end: number): MessageEntity[] {
  return entities.flatMap((entity) => {
    const from = Math.max(entity.offset, start);
    const to = Math.min(entity.offset + entity.length, end);
    return from < to ? [{ ...entity, offset: from - start, length: to - from }] : [];
  });
}

/**
 * The code in a message, or in the part of it from `start` to `end`. Telegram
 * marks a fenced block as a `pre` entity, so a message with text around its
 * block runs the block, as the text of a fence without entities is taken off in
 * one piece. Of several blocks it is the first one. Without a block it is the
 * first piece of code between words, if there is one.
 */
export function codeInMessage(
  text: string,
  entities: readonly MessageEntity[] = [],
  start = 0,
  end = text.length,
): string {
  const part = text.slice(start, end);
  const marks = marksWithin(entities, start, end);
  const block = marks.find((entity) => entity.type === "pre");

  return block
    ? part.slice(block.offset, block.offset + block.length)
    : (codeAmongWords(part, marks) ?? stripCodeFence(withMarkup(part, marks)));
}

/**
 * The code in a message that was written to be run, from `start` on. A program
 * may be written in several blocks with words between them, so all of them run
 * as one. A block in another language than the first, or in none when the first
 * names one, is more likely the output than a part of the program.
 */
export function codeWritten(text: string, entities: readonly MessageEntity[] = [], start = 0): string {
  const blocks = entities.flatMap((entity) => (entity.type === "pre" && entity.offset >= start ? [entity] : []));
  const parts = blocks.filter((block) => block.language === blocks[0].language);

  return parts.length > 1
    ? parts.map((block) => text.slice(block.offset, block.offset + block.length)).join("\n")
    : codeInMessage(text, entities, start);
}
