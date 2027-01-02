import { Bot, type Context } from "grammy";

import type { AppEnv } from "../config/env";
import { describeAnyError, logBotError } from "../runtime/logError";
import { publishCommandMenus } from "./commandMenu";
import { type ConcurrentMiddleware, handleConcurrently } from "./concurrency";
import { registerDeleteCommandHandler } from "./handlers/deleteCommand";
import { registerInlineQueryHandler } from "./handlers/inlineQuery";
import { registerPrivateMessageHandler } from "./handlers/privateMessage";
import { registerRunCommandHandler } from "./handlers/runCommand";
import { ReplyTracker } from "./replyTracker";
import { registerStartHelpHandlers } from "./handlers/startHelp";
import { SandboxTimeBudget, SlidingWindowRateLimiter } from "../security/rateLimiter";
import { createSandbox } from "../services/sandbox/createSandbox";
import type { SandboxService } from "../services/sandbox/types";
import { countRuns, type RunStats } from "../runtime/stats";
import type { ApiGuard } from "../runtime/telegramApi";

export async function createBot(
  config: AppEnv,
  runStats: RunStats,
  apiGuard: Pick<ApiGuard, "transformer">,
  apiRoot = "https://api.telegram.org",
  startSandbox: typeof createSandbox = createSandbox,
): Promise<{ bot: Bot; concurrency: ConcurrentMiddleware<Context>; sandboxReady: Promise<SandboxService> }> {
  const bot = new Bot(config.botToken, { client: { apiRoot } });
  // Installed before the first call, so the check of the token is bounded like every other call.
  bot.api.config.use(apiGuard.transformer);
  // The sandbox starts while the token is checked, and the bot takes updates
  // before it is ready: a run waits for it. Its failure is for the caller to
  // act on, since the bot is already polling when it happens.
  const sandboxReady = startSandbox({
    timeoutMs: config.sandbox.timeoutMs,
    memoryLimitBytes: config.sandbox.memoryLimitBytes,
    maxStackSizeBytes: config.sandbox.maxStackSizeBytes,
    maxLogs: 50,
    maxLogLength: 2_000,
    maxResultLength: 4_000,
  }).then((service) => countRuns(service, runStats));
  // A failure while the token is checked is not an unhandled rejection: the
  // caller still gets it from sandboxReady.
  sandboxReady.catch(() => undefined);
  const me = await bot.api.getMe();
  const botUsername = me.username ?? "jsitbot";

  const sandbox: SandboxService = {
    execute: async (code) => (await sandboxReady).execute(code),
  };
  const rateLimiter = new SlidingWindowRateLimiter();
  const timeBudget = new SandboxTimeBudget();

  // The menu is a convenience: starting must not wait for it or fail without it.
  publishCommandMenus(bot.api).catch((error) =>
    console.error(`Could not publish the command menu: ${describeAnyError(error)}`),
  );

  const concurrency = handleConcurrently(bot, config.limits.concurrency);
  bot.use(concurrency);

  const helpLimits = {
    timeoutMs: config.sandbox.timeoutMs,
    memoryLimitBytes: config.sandbox.memoryLimitBytes,
    maxCodeLength: config.limits.maxCodeLength,
  };
  registerStartHelpHandlers(bot, botUsername, helpLimits, {
    rateLimiter,
    rateLimitPolicy: config.limits.privateRateLimit,
  });
  // Both answer through the same reply tracker, so an edit of a /run finds its answer.
  const replies = new ReplyTracker();
  registerDeleteCommandHandler(bot, {
    botUsername,
    botUserId: me.id,
    replies,
    rateLimiter,
    rateLimitPolicy: config.limits.privateRateLimit,
  });
  // Before the private handler, so that "/run" and "@bot" are taken out of the
  // messages it would otherwise run as code.
  registerRunCommandHandler(bot, {
    botUsername,
    replies,
    sandbox,
    rateLimiter,
    rateLimitPolicy: config.limits.privateRateLimit,
    timeBudget,
    timeBudgetPolicy: config.limits.sandboxTimeBudget,
    maxCodeLength: config.limits.maxCodeLength,
  });
  registerPrivateMessageHandler(bot, {
    botUserId: me.id,
    replies,
    sandbox,
    rateLimiter,
    rateLimitPolicy: config.limits.privateRateLimit,
    timeBudget,
    timeBudgetPolicy: config.limits.sandboxTimeBudget,
    maxCodeLength: config.limits.maxCodeLength,
  });
  registerInlineQueryHandler(bot, {
    sandbox,
    rateLimiter,
    rateLimitPolicy: config.limits.inlineRateLimit,
    timeBudget,
    timeBudgetPolicy: config.limits.sandboxTimeBudget,
    maxCodeLength: config.limits.maxCodeLength,
    minCodeLength: config.limits.inlineMinLength,
    botUsername,
    helpLimits,
  });

  bot.catch(logBotError);

  return { bot, concurrency, sandboxReady };
}
