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
const UNDEFINED_NAME = /^ReferenceError: '?([\p{L}\d$_]+)'? is not defined$/u;
// The engine names what was called unless it is a method of a literal or of a result.
const NOT_A_FUNCTION = /^TypeError: (?:.*\.([\p{L}\d$_]+) is )?.*not a function$/u;
const CALLED_METHOD = /\.([\p{L}\d$_]+)\s*\(/gu;
const DECLARED_NAME = /(?<![\p{L}\d$_.])(?:const|let|var|function)\s+([\p{L}\d$_]+)/gu;
const FIRST_WORD = /(?:^|[;{}])[ \t]*(\p{L}+)/gu;

/** The form in which names that differ only in their capital letters are the same. */
function folded(name: string): string {
  return name.toLowerCase();
}

function byFolded(names: Iterable<string>): Map<string, string> {
  return new Map(Array.from(names, (name) => [folded(name), name]));
}

const KNOWN_KEYWORDS = byFolded(KEYWORDS);
const KNOWN_METHODS = byFolded(METHODS);

/**
 * A hint for an error that comes from capital letters: a phone starts a message
 * with one, so `const` is sent as `Const`, and a name is written in one way
 * where it is declared and in another where it is used. `source` is the line
 * the error is on.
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
  } else if (error.startsWith("SyntaxError: ")) {
    words = Array.from(source.matchAll(FIRST_WORD), (match) => match[1]);
  }

  for (const word of words) {
    const meant = known.get(folded(word));
    if (meant && meant !== word) {
      return `Hint: capital letters matter in JavaScript: it is ${meant}, not ${word}.`;
    }
  }
  return undefined;
}
