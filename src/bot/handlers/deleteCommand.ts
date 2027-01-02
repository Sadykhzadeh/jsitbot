import type { Bot } from "grammy";

import type { ReplyTracker } from "../replyTracker";
import type { RunnerOptions } from "../runner";

interface DeleteCommandOptions extends Pick<RunnerOptions, "rateLimiter" | "rateLimitPolicy"> {
  botUsername: string;
  botUserId: number;
  replies: ReplyTracker;
}

const COMMAND = /^\/del(?:@([A-Za-z0-9_]+))?\s*$/;

const USAGE = "Reply to an answer to your own code with /del to delete it\\. Only recent answers are remembered\\.";

/**
 * "/del" as a reply to an answer takes it out of the chat, with the file of the
 * whole output, for the user whose code it answers: a group member cannot
 * delete what a bot wrote.
 */
export function registerDeleteCommandHandler(bot: Bot, options: DeleteCommandOptions): void {
  bot.on("message:text", async (ctx, next) => {
    const command = COMMAND.exec(ctx.message.text);
    const name = command?.[1];
    if (!command || (name && name.toLowerCase() !== options.botUsername.toLowerCase())) {
      await next();
      return;
    }

    const replied = ctx.message.reply_to_message;
    const isToBot = replied?.from?.id === options.botUserId;
    // Other bots in a group have a /del of their own, so a bare one that is not a reply to this bot is theirs.
    if (ctx.chat.type !== "private" && !isToBot && !name) {
      return;
    }

    const userId = ctx.message.sender_chat?.id ?? ctx.from.id;
    if (!options.rateLimiter.consume(`del:${userId}`, options.rateLimitPolicy).allowed) {
      return;
    }

    const answer = replied && isToBot ? options.replies.findAnswer(ctx.chat.id, replied.message_id) : undefined;
    if (!answer || answer.reply.userId !== userId) {
      await ctx.reply(USAGE, {
        parse_mode: "MarkdownV2",
        reply_parameters: { message_id: ctx.message.message_id, allow_sending_without_reply: true },
      });
      return;
    }

    options.replies.forget(ctx.chat.id, answer.messageId);
    const ids = [answer.reply.replyId, answer.reply.documentId, ctx.message.message_id];
    // The command goes too where the bot may delete it: in a group that takes an admin.
    for (const id of ids) {
      if (id !== undefined) {
        await ctx.api.deleteMessage(ctx.chat.id, id).catch(() => undefined);
      }
    }
  });
}
