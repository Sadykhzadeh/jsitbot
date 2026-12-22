import { GrammyError, HttpError, type Transformer } from "grammy";

import { describeAnyError } from "./logError";

export interface ApiPolicy {
  /** Messages the bot may send per second, over all chats. Telegram's own limit is about 30. */
  sendsPerSecond: number;
  /** Tries per call, the first one included. */
  attempts: number;
  /** The longest "retry after" the bot will sit out. A longer one is given back as the error. */
  maxWaitMs: number;
  /**
   * How long past a long poll's own timeout to wait for its answer. A connection
   * that died without closing would otherwise leave the bot deaf until grammY's
   * default of 500 s runs out.
   */
  pollSlackMs: number;
  /**
   * How long one call other than a poll or an upload may take before the bot gives it
   * up. A message is answered in a fraction of a second when Telegram is healthy, and a
   * reply that stalls would otherwise hold a place in the bot's queue for as long as
   * grammY's default of 500 s.
   */
  callTimeoutMs: number;
  /** How long an upload (sendDocument) may take before the bot gives it up, since a file takes longer to send than a message. */
  uploadTimeoutMs: number;
}

export type ApiGuard = ReturnType<typeof createApiGuard>;

export interface Clock {
  now(): number;
  sleep(ms: number): Promise<void>;
}

const systemClock: Clock = {
  now: () => performance.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

// The calls Telegram counts against the limit on messages sent.
const PACED = new Set(["sendMessage", "sendDocument", "editMessageText", "setMessageReaction"]);

// Calls that do the same thing when they are made twice, so a server error or a
// lost connection can be tried again without answering a user twice. A
// sendMessage that failed with a 5xx may have been delivered.
const REPEATABLE = new Set([
  "editMessageText",
  "answerInlineQuery",
  "setMessageReaction",
  "setMyCommands",
  "getMe",
  "deleteWebhook",
]);

// What a failed connection is called, by the runtime or by the system.
const NOT_CONNECTED = new Set(["ConnectionRefused", "FailedToOpenSocket", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN"]);

/** Whether a call failed before there was a connection to send it on, so Telegram cannot have seen it. */
function neverSent(error: unknown): boolean {
  const cause = error instanceof HttpError ? error.error : error;
  const code = cause instanceof Error ? (cause as Error & { code?: unknown }).code : undefined;
  return typeof code === "string" && NOT_CONNECTED.has(code);
}

const SERVER_ERROR_BACKOFF_MS = 250;

export interface ApiStats {
  /** Calls started and not yet finished, waiting for a turn or a retry included. */
  pending: number;
  /** The most calls that were pending at once since this was last set to `pending`. */
  peakPending: number;
  /** Calls made again after Telegram said to wait. */
  rateLimited: number;
  /** Calls made again after a server error or a lost connection. */
  failedOver: number;
  /** When a call last started or finished, on the clock the guard was given. */
  lastActivityAt: number;
}

/**
 * Sits between the bot and Telegram. It spaces out the calls that send messages
 * so a burst cannot go over the limit and have most of its answers refused, and
 * it makes a call again when Telegram asks the bot to wait, once that wait is
 * over. The wait is kept for the chat that was refused: the limit that answers
 * with it is mostly the per-chat one (a busy group), and holding every chat for
 * one of them would let a single group slow down everybody's answers.
 */
export function createApiGuard(
  policy: ApiPolicy,
  clock: Clock = systemClock,
  log: (line: string) => void = (line) => console.error(line),
) {
  const interval = 1_000 / policy.sendsPerSecond;
  // Whether the last poll failed, so that an outage is reported once and not on every retry.
  let pollFailing = false;
  // The earliest moment the next paced call may go out.
  let nextSlot = 0;
  // Chats Telegram asked the bot to leave alone for a while, and until when.
  const holds = new Map<unknown, number>();
  const stats: ApiStats = { pending: 0, peakPending: 0, rateLimited: 0, failedOver: 0, lastActivityAt: clock.now() };

  async function waitOutHold(chat: unknown): Promise<void> {
    for (;;) {
      const until = chat === undefined ? undefined : holds.get(chat);
      const left = until === undefined ? 0 : until - clock.now();
      if (left <= 0) {
        holds.delete(chat);
        return;
      }
      await clock.sleep(left);
    }
  }

  function hold(chat: unknown, ms: number): void {
    if (chat === undefined) {
      return;
    }
    if (holds.size > 1_000) {
      for (const [key, until] of holds) {
        if (until <= clock.now()) {
          holds.delete(key);
        }
      }
    }
    holds.set(chat, Math.max(holds.get(chat) ?? 0, clock.now() + ms));
  }

  async function takeTurn(): Promise<void> {
    const now = clock.now();
    const at = Math.max(now, nextSlot);
    nextSlot = at + interval;

    if (at > now) {
      await clock.sleep(at - now);
    }
  }

  const transformer: Transformer = async (previous, method, payload, signal) => {
    if (method === "getUpdates") {
      const waitMs = ((payload as { timeout?: number }).timeout ?? 0) * 1_000 + policy.pollSlackMs;
      const deadline = new AbortController();
      const timer = setTimeout(() => deadline.abort(), waitMs);
      // grammY types its signal with the abort-controller package; the runtime one is the same thing.
      const combined = signal ? AbortSignal.any([signal as unknown as AbortSignal, deadline.signal]) : deadline.signal;
      // Reports the start of an outage once, and the end of it when a poll works again.
      const reportFailure = (line: string) => {
        if (!pollFailing && !signal?.aborted) {
          pollFailing = true;
          log(line);
        }
      };
      try {
        const updates = await previous(method, payload, combined as never);
        if (updates.ok) {
          if (pollFailing) {
            pollFailing = false;
            log("Telegram answers again");
          }
          return updates;
        }
        // An error that Telegram answered with comes back as a value, not as a throw. grammY ends
        // polling on 401 and 409 and the crash line says why, so only the errors it retries are reported here.
        if (updates.error_code !== 401 && updates.error_code !== 409) {
          reportFailure(
            `Could not get updates from Telegram, retrying: ${describeAnyError(new GrammyError(`Call to '${method}' failed!`, updates, method, payload as Record<string, unknown>))}`,
          );
        }
        return updates;
      } catch (error) {
        reportFailure(
          deadline.signal.aborted
            ? "Telegram did not answer the poll in time, retrying"
            : `Could not get updates from Telegram, retrying: ${describeAnyError(error)}`,
        );
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }

    const chat = (payload as { chat_id?: unknown }).chat_id;
    stats.pending++;
    stats.peakPending = Math.max(stats.peakPending, stats.pending);
    stats.lastActivityAt = clock.now();
    try {
      for (let attempt = 1; ; attempt++) {
        if (PACED.has(method)) {
          await waitOutHold(chat);
          await takeTurn();
        }

        let response;
        const deadline = new AbortController();
        const timer = setTimeout(
          () => deadline.abort(),
          method === "sendDocument" ? policy.uploadTimeoutMs : policy.callTimeoutMs,
        );
        const combined = signal ? AbortSignal.any([signal as unknown as AbortSignal, deadline.signal]) : deadline.signal;
        try {
          response = await previous(method, payload, combined as never);
        } catch (error) {
          if (attempt >= policy.attempts || !(REPEATABLE.has(method) || neverSent(error)) || signal?.aborted) {
            throw error;
          }
          stats.failedOver++;
          await clock.sleep(SERVER_ERROR_BACKOFF_MS * attempt);
          continue;
        } finally {
          clearTimeout(timer);
        }

        if (response.ok || attempt >= policy.attempts) {
          return response;
        }

        if (response.error_code === 429) {
          const waitMs = (response.parameters?.retry_after ?? 1) * 1_000;
          if (waitMs > policy.maxWaitMs) {
            return response;
          }
          stats.rateLimited++;
          hold(chat, waitMs);
          await clock.sleep(waitMs);
          continue;
        }

        if (response.error_code >= 500 && REPEATABLE.has(method)) {
          stats.failedOver++;
          await clock.sleep(SERVER_ERROR_BACKOFF_MS * attempt);
          continue;
        }

        return response;
      }
    } finally {
      stats.pending--;
      stats.lastActivityAt = clock.now();
    }
  };

  return { transformer, stats };
}
