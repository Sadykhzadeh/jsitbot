const MARKDOWN_V2_SPECIAL_CHARS = /[_*[\]()~`>#+\-=|{}.!]/g;
const CODE_BLOCK_SPECIAL_CHARS = /[`\\]/g;

export function escapeMarkdownV2(text: string): string {
  return text.replaceAll("\\", "\\\\").replace(MARKDOWN_V2_SPECIAL_CHARS, "\\$&");
}

export function escapeMarkdownV2Code(text: string): string {
  return text.replace(CODE_BLOCK_SPECIAL_CHARS, "\\$&");
}

const GRAPHEMES = new Intl.Segmenter();
// A character made of more units than this, a letter under a pile of marks, is cut inside:
// dropping the whole of it could drop all the text there is.
const LONGEST_WHOLE_CHARACTER = 32;

// How far before a cut the text is first read to find where its characters begin.
const LOOKBACK = 128;

/** Whether a regional indicator, half of a flag, is at a place in the text: it takes two units. */
function isFlagHalf(text: string, at: number): boolean {
  const second = text.charCodeAt(at + 1);
  return text.charCodeAt(at) === 0xd83c && second >= 0xdde6 && second <= 0xddff;
}

/** A place at or a little before `at` from which the text reads as it does from its start. */
function readableFrom(text: string, at: number): number {
  const unit = text.charCodeAt(at);
  const from = unit >= 0xdc00 && unit <= 0xdfff ? at - 1 : at;
  if (!isFlagHalf(text, from)) {
    return from;
  }

  // Flags pair up from the first of a run, so a reading must not start at the second half of one.
  let first = from;
  while (first >= 2 && isFlagHalf(text, first - 2)) {
    first -= 2;
  }
  return from - ((from - first) % 4);
}

/** Where the character that holds the unit at `end` begins, reading no more of the text than that takes. */
function characterStart(text: string, end: number): number {
  // Below U+0300 nothing joins what is before it, apart from the two halves of a Windows line break.
  const before = text.charCodeAt(end - 1);
  const after = text.charCodeAt(end);
  if (before < 0x300 && after < 0x300 && !(before === 0x0d && after === 0x0a)) {
    return end;
  }

  for (let lookback = LOOKBACK; ; lookback *= 2) {
    const from = lookback < end ? readableFrom(text, end - lookback) : 0;
    const characters = GRAPHEMES.segment(text.slice(from, end + 2));
    const start = characters.containing(end - from)?.index ?? 0;
    // The first break after `from` may be one that what stands before `from` would rule out,
    // as between the two emoji of a joined pair. Any later break is a real one.
    if (from === 0 || start === 0 || characters.containing(start - 1)?.index !== 0) {
      return from + start;
    }
  }
}

/** How much of the text to keep when at most `end` units fit, so that no character is cut in two. */
function cutBefore(text: string, end: number): number {
  const start = end > 0 ? characterStart(text, end) : 0;
  if (end - start <= LONGEST_WHOLE_CHARACTER) {
    return start;
  }

  const lastUnit = text.charCodeAt(end - 1);
  return lastUnit >= 0xd800 && lastUnit <= 0xdbff ? end - 1 : end;
}

export function truncateText(text: string, maxLength: number): { value: string; truncated: boolean } {
  if (text.length <= maxLength) {
    return { value: text, truncated: false };
  }

  return {
    value: `${text.slice(0, cutBefore(text, Math.max(0, maxLength - 3)))}...`,
    truncated: true,
  };
}

export function toMarkdownV2CodeBlock(text: string): string {
  return `\`\`\`\n${escapeMarkdownV2Code(text)}\n\`\`\``;
}
