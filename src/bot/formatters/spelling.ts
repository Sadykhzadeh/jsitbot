// Date, Map, Error and the like are not here, nor are the classes of the program: `date` that is not
// defined is more likely a variable that was forgotten than the type.
const GLOBALS =
  "console Math JSON Intl undefined null true false NaN Infinity parseInt parseFloat isNaN isFinite setTimeout setInterval structuredClone".split(" ");
const KEYWORDS =
  "async await break case catch class const continue delete do else export for function if import let new return switch throw try typeof var while".split(" ");
const METHODS = [
  ...[Object, Array, String, Number, Date, Promise, Math, JSON, console],
  ...[Object, Array, String, Number, Date, Promise, Map, Set, RegExp, Function].map((type) => type.prototype),
].flatMap((owner) => Object.getOwnPropertyNames(owner));
// What strings and arrays are asked for in the words of Python, Java or C#.
const FOREIGN_METHODS: ReadonlyMap<string, string> = new Map([
  ["contains", "includes"],
  ["append", "push for an array and + for a string"],
  ["upper", "toUpperCase"],
  ["toUpper", "toUpperCase"],
  ["lower", "toLowerCase"],
  ["toLower", "toLowerCase"],
  ["strip", "trim"],
]);
const PLAIN_PROPERTY = /^(?:length|size)$/;
const UNDEFINED_NAME = /^ReferenceError: '?([\p{L}\d$_]+)'? is not defined$/u;
// The engine names what was called unless it is a method of a literal or of a result.
const NOT_A_FUNCTION = /^TypeError: (?:.*\.([\p{L}\d$_]+) is )?.*not a function$/u;
const CALLED_METHOD = /\.([\p{L}\d$_]+)\s*\(/gu;
const DECLARED_NAME = /(?<![\p{L}\d$_.])(?:const|let|var|function)\s+([\p{L}\d$_]+)/gu;
const FIRST_WORD = /(?:^|[;{}])[ \t]*(\p{L}+)/gu;

// A word right before another or a string, which code has only after a keyword.
const FIRST_OF_TWO = /(?:^|[;{}])[ \t]*(\p{L}+)(?=[ \t]+[\p{L}\d$_"'`])/gu;

// The Cyrillic letters that look like Latin ones, and those, in the same order.
const CYRILLIC = "\u0430\u0435\u043E\u0440\u0441\u0443\u0445\u0456\u0458\u0455\u0410\u0412\u0415\u041A\u041C\u041D\u041E\u0420\u0421\u0422\u0423\u0425\u0406\u0408\u0405";
const LATIN = "aeopcyxijsABEKMHOPCTYXIJS";

function inLatin(name: string): string {
  return Array.from(name, (letter) => LATIN[CYRILLIC.indexOf(letter)] ?? letter).join("");
}

/** The form in which names that differ only in their capital or Cyrillic letters are the same. */
function folded(name: string): string {
  return inLatin(name).toLowerCase();
}

function byFolded(names: Iterable<string>): Map<string, string> {
  return new Map(Array.from(names, (name) => [folded(name), name]));
}

const SHORTEST_SLIP = 4;

/** Whether one letter more, one less, one other or two that changed places make `written` into `meant`. */
function isOneSlipAway(written: string, meant: string): boolean {
  let at = 0;
  while (at < written.length && written[at] === meant[at]) {
    at++;
  }
  if (at === written.length && at === meant.length) {
    return false;
  }
  const hasSwapped =
    written[at] === meant[at + 1] && written[at + 1] === meant[at] && written.slice(at + 2) === meant.slice(at + 2);
  if (written.length < SHORTEST_SLIP) {
    // A short name is one letter away from many others.
    return hasSwapped && written.length > 2;
  }
  return (
    hasSwapped ||
    written.slice(at + 1) === meant.slice(at) ||
    written.slice(at) === meant.slice(at + 1) ||
    // data1 and data2 are two names and no slip.
    (written.slice(at + 1) === meant.slice(at + 1) && !/\d/.test(written[at] + meant[at]))
  );
}

const KNOWN_KEYWORDS = byFolded(KEYWORDS);
const KNOWN_METHODS = byFolded(METHODS);

/**
 * A hint for an error that comes from letters that are almost right. A phone
 * starts a message with a capital one, so `const` is sent as `Const`, a name is
 * written in one way where it is declared and in another where it is used, and
 * on a keyboard with two alphabets some letters of both look the same. `source`
 * is the line the error is on.
 */
export function spellingHint(error: string, code: string, source: string): string | undefined {
  let words: string[] = [];
  let known = KNOWN_KEYWORDS;
  const name = UNDEFINED_NAME.exec(error)?.[1];
  const call = NOT_A_FUNCTION.exec(error);
  if (name) {
    words = [name];
    known = byFolded([...GLOBALS, ...Array.from(code.matchAll(DECLARED_NAME), (match) => match[1])]);
  } else if (call) {
    words = call[1] ? [call[1]] : Array.from(source.matchAll(CALLED_METHOD), (match) => match[1]);
    known = KNOWN_METHODS;
    const property = words.find((word) => PLAIN_PROPERTY.test(word));
    if (property) {
      return `Hint: ${property} is a value and not a function. Read it without the ().`;
    }
    const foreign = words.find((word) => FOREIGN_METHODS.has(word));
    if (foreign) {
      return `Hint: in JavaScript ${foreign} is ${FOREIGN_METHODS.get(foreign)}.`;
    }
  } else if (error.startsWith("SyntaxError: ")) {
    words = Array.from(source.matchAll(FIRST_WORD), (match) => match[1]);
  }

  for (const word of words) {
    const meant = known.get(folded(word));
    if (!meant || meant === word) {
      continue;
    }
    if (inLatin(meant) === inLatin(word)) {
      return `Hint: a letter in ${word} is Cyrillic in one place and Latin in another. They look the same and make two names.`;
    }
    return `Hint: capital letters matter in JavaScript: it is ${meant}, not ${word}.`;
  }

  if (!name && !call) {
    words = Array.from(source.matchAll(FIRST_OF_TWO), (match) => match[1]);
  }
  const forms = Array.from(known.keys());
  for (const written of new Set(words.map(folded))) {
    const meant = known.has(written) ? undefined : forms.find((form) => isOneSlipAway(written, form));
    if (meant) {
      return `Hint: did you mean ${known.get(meant)}?`;
    }
  }
  return undefined;
}
