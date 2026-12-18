// "/start", "/help me", "/start@jsitbot": the command word, an optional bot
// name, then a space or the end of the message. Anything else that happens to
// begin with a slash, such as a regular expression literal, is code.
const COMMAND_PATTERN = /^\/[A-Za-z0-9_]{1,64}(@[A-Za-z0-9_]{1,64})?(\s|$)/;
const KNOWN_COMMANDS = /^\/(start|help|run)(@|\s|$)/;
// A regular expression literal at the start of the message: a body that may
// hold spaces, closed on the same line, then flags and a character that ends it.
const LEADING_REGEX = /^\/(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[dgimsuvy]*(?![\w$])/;

export function isBotCommand(text: string): boolean {
  if (!COMMAND_PATTERN.test(text)) {
    return false;
  }
  if (KNOWN_COMMANDS.test(text) || !/^\/\S*\s/.test(text)) {
    return true;
  }
  return !LEADING_REGEX.test(text);
}
