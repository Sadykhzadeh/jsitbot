import type { MessageEntity } from "grammy/types";

// Code pasted from a chat, a README or an answer on a forum usually comes in a
// fence, with a language name after the opening one. As JavaScript that is a
// pair of empty template literals around the real program, and it fails with
// "not a function", so the fence is taken off first.
// A closing fence on a line of its own may be longer than the opening one, as in Markdown.
const FENCED_BLOCK = /^(([`~])\2{2,})[ \t]*[A-Za-z0-9_+#-]*[ \t]*\r?\n([\s\S]*?)(?:\r?\n\1\2*|\1)$/;
const FENCED_ONE_LINER = /^```([^`\n][^\n]*?)```$/;
// The name of a language that may stand before the code of a fence on one line.
// Only these, and only before something that can start code: any other word, or
// an operator after it, may be part of the code.
const LANGUAGE_NAME = /^(?:js|javascript|mjs|node|ts|typescript)[ \t]+(?=[A-Za-z0-9_$"'`([{!~])/i;

export function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const block = FENCED_BLOCK.exec(trimmed);
  if (block) {
    return block[3];
  }

  const oneLiner = FENCED_ONE_LINER.exec(trimmed);

  return oneLiner ? oneLiner[1].replace(LANGUAGE_NAME, "") : text;
}

/**
 * The text with the backticks that a client took out of it. Typing `text` in
 * backticks sends the bare text marked as a `code` entity, so a template literal
 * loses its quotes on the way. When everything is marked, the backticks were
 * around the code and not a part of it, so they stay out, unless what is marked
 * has a `${` that no template literal in it explains.
 */
function withBackticks(text: string, entities: readonly MessageEntity[]): string {
  let outside = "";
  let restored = "";
  let end = 0;
  for (const { type, offset, length } of entities) {
    if (type !== "code") {
      continue;
    }
    const before = text.slice(end, offset);
    end = offset + length;
    outside += before;
    restored += `${before}\`${text.slice(offset, end)}\``;
  }
  const rest = text.slice(end);
  const isAllCode = (outside + rest).trim() === "" && (text.includes("`") || !text.includes("${"));

  return isAllCode ? text : restored + rest;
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
 * one piece.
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

  return block ? part.slice(block.offset, block.offset + block.length) : stripCodeFence(withBackticks(part, marks));
}
