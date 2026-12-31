import type { Bot } from "grammy";

import type { RunnerOptions } from "../runner";
import { formatHelpMessage, type HelpLimits } from "../formatters/telegramExecutionMessage";

export function registerStartHelpHandlers(
  bot: Bot,
  botUsername: string,
  limits: HelpLimits,
  { rateLimiter, rateLimitPolicy }: Pick<RunnerOptions, "rateLimiter" | "rateLimitPolicy">,
): void {
  const help = formatHelpMessage(botUsername, limits);

  bot.command(["start", "help"], async (ctx) => {
    // Counted apart from runs, so that reading the help costs none. Past the limit nothing is
    // said: a user who repeats the command would otherwise take up the messages the bot may send.
    const userId = ctx.message?.sender_chat?.id ?? ctx.from?.id;
    if (!rateLimiter.consume(`help:${userId}`, rateLimitPolicy).allowed) {
      return;
    }
    await ctx.reply(help.text, {
      parse_mode: help.parseMode,
    });
  });
}
