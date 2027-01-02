import type { Bot } from "grammy";
import type { Document, ExternalReplyInfo, Message, MessageEntity, TextQuote } from "grammy/types";

import { createRunner, rateKey, type RunnerOptions } from "../runner";
import { codeInMessage, codeWritten } from "../codeInput";
import { ReplyTracker } from "../replyTracker";
import {
  type CodeFileOptions,
  createPrivateAnswerer,
  isCodeFile,
  readCodeFile,
  refuseFile,
  USAGE,
} from "./privateMessage";

interface RunCommandOptions extends RunnerOptions, CodeFileOptions {
  botUsername: string;
  /** Shared with the private handler, so that an edit of a command finds the answer it made. */
  replies: ReplyTracker;
}

interface AddressedCode {
  code: string;
  /** A code file that was replied to, which is the code when the command has none of its own. */
  file?: Document;
}

const COMMAND = /^\/run(?:@([A-Za-z0-9_]+))?(?=\s|$)/;
// What may stand between the bot's name and the code, as in "@bot, 1 + 1".
const AFTER_NAME = /^[,:]?(?=\s|$)/;

/** The text a message shows, with its marks: its own or the caption of what it carries. */
function shownText(message: Message): { text: string; entities?: MessageEntity[] } {
  return message.text !== undefined
    ? { text: message.text, entities: message.entities }
    : { text: message.caption ?? "", entities: message.caption_entities };
}

/**
 * Where the code of a request starts, after "/run" or the bot's name, and the
 * bot the command names. Undefined for a text that is not addressed this way.
 */
function addressedStart(text: string, botUsername: string): { start: number; commandFor?: string } | undefined {
  const command = COMMAND.exec(text);
  if (command) {
    return { start: command[0].length, commandFor: command[1] };
  }
  if (text.slice(0, botUsername.length + 1).toLowerCase() !== `@${botUsername.toLowerCase()}`) {
    return undefined;
  }
  const start = botUsername.length + 1;
  const separator = AFTER_NAME.exec(text.slice(start));

  return separator ? { start: start + separator[0].length } : undefined;
}

/**
 * The code in a message that is being replied to: its first code block if it has
 * one, the whole text if not. A message that was itself a request to run code,
 * for this bot or another, is run without the command or the name before it.
 */
function codeIn(message: Message, botUsername: string): string {
  const { text, entities } = shownText(message);
  const request = addressedStart(text, botUsername);

  return codeInMessage(text, entities, request?.start).trim();
}

/**
 * The code in the part of a message that was selected as a quote. Telegram
 * leaves the marks for code out of a quote, so they are read from the message
 * itself, at the place the quote says it is from or, since that is approximate,
 * wherever its text is.
 */
function codeInQuote(quote: TextQuote, quoted: Message, botUsername: string): string {
  const { text, entities } = shownText(quoted);
  const start = text.startsWith(quote.text, quote.position) ? quote.position : text.indexOf(quote.text);
  if (start === -1) {
    return codeInMessage(quote.text, quote.entities);
  }
  // A quote that takes in the command of a request starts after it.
  const from = Math.max(start, addressedStart(text, botUsername)?.start ?? 0);

  return codeInMessage(text, entities, from, start + quote.text.length).trim();
}

/**
 * What a reply to a message of another chat holds. Telegram does not give that
 * message, only its file and the part of its text that the reply quotes.
 */
function codeFromAnotherChat({ origin, document }: ExternalReplyInfo, quote: TextQuote | undefined): AddressedCode {
  if (origin.type === "user" && origin.sender_user.is_bot) {
    return { code: "" };
  }
  if (document && isCodeFile(document)) {
    return { code: "", file: document };
  }
  return { code: quote ? codeInMessage(quote.text, quote.entities) : "" };
}

/**
 * Finds out whether a message asks the bot to run something, and what. A chat
 * with many people in it is not a place to run every message that looks like
 * code, so the bot only reacts when it is addressed: `/run code`, `@bot code`,
 * either of them as the caption of a file, or either of them as a reply to a
 * message that holds the code or a code file, or to the part of one that was
 * selected. Returns undefined for any other message, and an empty code for a
 * request that names nothing to run.
 */
export function addressedCode(message: Message, botUsername: string): AddressedCode | undefined {
  const text = message.text ?? (message.document && isCodeFile(message.document) ? message.caption : undefined);
  if (text === undefined) {
    return undefined;
  }

  const request = addressedStart(text, botUsername);
  // "/run@other_bot" is meant for another bot.
  if (!request || (request.commandFor && request.commandFor.toLowerCase() !== botUsername.toLowerCase())) {
    return undefined;
  }
  const { start } = request;

  // What the message marks as blocks of code is the code, with text around it, as in a private chat.
  const entities = message.text !== undefined ? message.entities : message.caption_entities;
  const own = codeWritten(text, entities, start).trim();
  if (own !== "") {
    return { code: own };
  }

  if (message.document && isCodeFile(message.document)) {
    return { code: "", file: message.document };
  }
  if (message.external_reply) {
    return codeFromAnotherChat(message.external_reply, message.quote);
  }
  const quoted = message.reply_to_message;
  // An anonymous admin and a channel write under the name of a bot, with the chat as the sender.
  if (!quoted || (quoted.from?.is_bot && !quoted.sender_chat)) {
    return { code: "" };
  }
  // The file is the code, and whatever was written with it is not.
  if (quoted.document && isCodeFile(quoted.document)) {
    return { code: "", file: quoted.document };
  }
  // A part of the message that the user selected before replying is what they mean, not the whole of it.
  if (message.quote?.is_manual && message.quote.text.trim() !== "") {
    return { code: codeInQuote(message.quote, quoted, botUsername) };
  }
  return { code: codeIn(quoted, botUsername) };
}

export function registerRunCommandHandler(bot: Bot, options: RunCommandOptions): void {
  const runCode = createRunner(options);
  const answerer = createPrivateAnswerer(options);

  // In a private chat the answer is handled like the answer to any message, so
  // that editing the command updates it. A file's caption is read only in a
  // group: a file sent to the bot in private is run by the private handler as it always was.
  bot.on(["message:text", "message:document"], async (ctx, next) => {
    if (ctx.chat.type === "private" && ctx.message.text === undefined) {
      await next();
      return;
    }
    const request = addressedCode(ctx.message, options.botUsername);
    // An anonymous admin and a channel write under the name of a bot; the chat they post as is who they are.
    const senderChat = ctx.message.sender_chat;
    if (!request || !ctx.from || (ctx.from.is_bot && !senderChat)) {
      await next();
      return;
    }

    const userId = senderChat?.id ?? ctx.from.id;
    const ids = { chatId: ctx.chat.id, userId, messageId: ctx.message.message_id };
    if (ctx.chat.type === "private") {
      if (request.file) {
        await answerer.sendFile(ctx.api, ids, request.file);
      } else {
        await answerer.send(ctx.api, { ...ids, code: request.code });
      }
      return;
    }

    let code = request.code;
    if (request.file) {
      // A user over the limit gets no answer in a group, and the file is not downloaded for them.
      if (!options.rateLimiter.check(rateKey(userId), options.rateLimitPolicy).allowed) {
        return;
      }
      const read = await readCodeFile(ctx.api, request.file, options);
      if ("refusal" in read) {
        await refuseFile(ctx.api, ids, options, read.refusal);
        return;
      }
      code = read.code;
    }

    if (code.trim() === "") {
      // Nothing to run, but a reply costs the chat a message all the same.
      if (options.rateLimiter.consume(rateKey(userId), options.rateLimitPolicy).allowed) {
        const sent = await ctx.reply(USAGE, {
          parse_mode: "MarkdownV2",
          reply_parameters: { message_id: ctx.message.message_id, allow_sending_without_reply: true },
        });
        options.replies.remember(ctx.chat.id, ctx.message.message_id, { replyId: sent.message_id, userId });
      }
      return;
    }

    const outcome = await runCode(userId, code);
    // In a group, a user who is over a limit is not worth a message everybody reads.
    if (!outcome.ran && outcome.refusal !== "too-long") {
      return;
    }

    const sent = await ctx.reply(outcome.message.text, {
      parse_mode: "MarkdownV2",
      reply_parameters: { message_id: ctx.message.message_id, allow_sending_without_reply: true },
    });
    // So that /del can tell whose answer it is.
    options.replies.remember(ctx.chat.id, ctx.message.message_id, { replyId: sent.message_id, userId });
  });

  bot.on("edited_message:text", async (ctx, next) => {
    const request = addressedCode(ctx.editedMessage, options.botUsername);
    if (!request || ctx.chat.type !== "private" || !ctx.from || ctx.from.is_bot) {
      await next();
      return;
    }

    const ids = { chatId: ctx.chat.id, userId: ctx.from.id, messageId: ctx.editedMessage.message_id };
    if (request.file) {
      await answerer.editFile(ctx.api, ids, request.file);
    } else {
      await answerer.edit(ctx.api, { ...ids, code: request.code });
    }
  });
}
