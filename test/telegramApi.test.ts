import { describe, expect, test } from "bun:test";
import { Bot, HttpError } from "grammy";

import { createApiGuard, type ApiPolicy } from "../src/runtime/telegramApi";
import { FakeClock, settle } from "./fakeClock";

const POLICY: ApiPolicy = { sendsPerSecond: 10, attempts: 3, maxWaitMs: 5_000, pollSlackMs: 50, callTimeoutMs: 60_000, uploadTimeoutMs: 60_000 };

const ok = { ok: true, result: true } as const;
const tooMany = (seconds: number) =>
  ({
    ok: false,
    error_code: 429,
    description: `Too Many Requests: retry after ${seconds}`,
    parameters: { retry_after: seconds },
  }) as const;
const failed = (code: number) => ({ ok: false, error_code: code, description: "boom" }) as const;

/** Runs `method` through the guard, with `answers` as what Telegram says to each try in turn. */
function setup(answers: Array<unknown> = []) {
  const clock = new FakeClock();
  const guard = createApiGuard(POLICY, clock, () => {});
  const tries: Array<{ method: string; at: number; chat?: unknown }> = [];

  const previous = async (method: string, payload: { chat_id?: unknown }) => {
    tries.push({ method, at: clock.now(), chat: payload.chat_id });
    const answer = answers.length > 0 ? answers.shift() : ok;
    if (answer instanceof Error) {
      throw answer;
    }
    return answer as never;
  };

  const call = (method: string, signal?: AbortSignal, chat?: number): Promise<unknown> =>
    guard.transformer(previous as never, method as never, { chat_id: chat } as never, signal as never);

  return { clock, guard, tries, call };
}

describe("pacing", () => {
  test("spaces out calls that send messages", async () => {
    const { clock, tries, call } = setup();

    const all = Promise.all([1, 2, 3, 4, 5].map(() => call("sendMessage")));
    await clock.advance(1_000);
    await all;

    expect(tries.map((t) => t.at)).toEqual([0, 100, 200, 300, 400]);
  });

  test("paces edits, reactions and files together with sends", async () => {
    const { clock, tries, call } = setup();

    const all = Promise.all([
      call("sendMessage"),
      call("editMessageText"),
      call("setMessageReaction"),
      call("sendDocument"),
    ]);
    await clock.advance(1_000);
    await all;

    expect(tries.map((t) => t.at)).toEqual([0, 100, 200, 300]);
  });

  test("lets a quiet bot send at once", async () => {
    const { clock, tries, call } = setup();

    await call("sendMessage");
    await clock.advance(5_000);
    await call("sendMessage");

    expect(tries.map((t) => t.at)).toEqual([0, 5_000]);
  });

  test("does not hold up inline answers or polling", async () => {
    const { tries, call } = setup();

    await Promise.all([call("answerInlineQuery"), call("answerInlineQuery"), call("getUpdates")]);

    expect(tries.map((t) => t.at)).toEqual([0, 0, 0]);
  });
});

describe("when Telegram says to wait", () => {
  test("makes the call again after the wait", async () => {
    const { clock, guard, tries, call } = setup([tooMany(2), ok]);

    const result = call("sendMessage");
    await clock.advance(1_999);
    expect(tries).toHaveLength(1);
    await clock.advance(1);

    expect(await result).toEqual(ok);
    expect(tries.map((t) => t.at)).toEqual([0, 2_000]);
    expect(guard.stats.rateLimited).toBe(1);
  });

  test("holds back the other sends to that chat, and only that chat", async () => {
    const { clock, tries, call } = setup([tooMany(2)]);

    const first = call("sendMessage", undefined, 1);
    await clock.advance(500);
    const sameChat = call("sendMessage", undefined, 1);
    const otherChat = call("sendMessage", undefined, 2);
    await clock.advance(5_000);
    await Promise.all([first, sameChat, otherChat]);

    // The refused chat is left alone for the two seconds Telegram named; the
    // other chat's answer did not have to wait for them.
    expect(tries.map((t) => [t.chat, t.at])).toEqual([
      [1, 0],
      [2, 500],
      [1, 2_000],
      [1, 2_100],
    ]);
  });

  test("gives the error back when the wait is longer than the bot will sit out", async () => {
    const { clock, tries, call } = setup([tooMany(60)]);

    const result = await call("sendMessage");
    await clock.advance(120_000);

    expect(result).toEqual(tooMany(60));
    expect(tries).toHaveLength(1);
  });

  test("gives up after the allowed number of tries", async () => {
    const { clock, tries, call } = setup([tooMany(1), tooMany(1), tooMany(1), ok]);

    const result = call("sendMessage");
    await clock.advance(10_000);

    expect(await result).toEqual(tooMany(1));
    expect(tries).toHaveLength(3);
  });

  test("waits for inline answers as well", async () => {
    const { clock, tries, call } = setup([tooMany(1), ok]);

    const result = call("answerInlineQuery");
    await clock.advance(1_000);

    expect(await result).toEqual(ok);
    expect(tries).toHaveLength(2);
  });
});

describe("server errors and lost connections", () => {
  test("tries a call that is safe to repeat again", async () => {
    const { clock, guard, tries, call } = setup([failed(502), ok]);

    const result = call("editMessageText");
    await clock.advance(1_000);

    expect(await result).toEqual(ok);
    expect(tries).toHaveLength(2);
    expect(guard.stats.failedOver).toBe(1);
  });

  test("tries such a call again after a network error, then rethrows", async () => {
    const { clock, tries, call } = setup([new Error("reset"), new Error("reset"), new Error("reset")]);

    const result = call("answerInlineQuery").catch((error: Error) => error.message);
    await clock.advance(5_000);

    expect(await result).toBe("reset");
    expect(tries).toHaveLength(3);
  });

  test("does not send a message twice because the first try may have gone through", async () => {
    const { tries, call } = setup([failed(502)]);

    expect(await call("sendMessage")).toEqual(failed(502));
    expect(tries).toHaveLength(1);

    const lost = setup([new Error("reset")]);
    await expect(lost.call("sendMessage")).rejects.toThrow("reset");
    expect(lost.tries).toHaveLength(1);
  });

  test("sends a message again when there was no connection to send it on", async () => {
    const guard = createApiGuard(POLICY, undefined, () => {});
    // Nothing listens on port 1, so the error is the one the runtime gives for a refused connection.
    const bot = new Bot("1:test", { client: { apiRoot: "http://127.0.0.1:1" } });
    const tries: string[] = [];
    bot.api.config.use((previous, method, payload, signal) => {
      tries.push(method);
      return previous(method, payload, signal);
    });
    bot.api.config.use(guard.transformer);

    await expect(bot.api.sendMessage(1, "answer")).rejects.toBeInstanceOf(HttpError);
    expect(tries).toEqual(["sendMessage", "sendMessage", "sendMessage"]);
    expect(guard.stats.failedOver).toBe(2);
  });

  test("hands back an error that retrying cannot fix", async () => {
    const { tries, call } = setup([failed(400)]);

    expect(await call("editMessageText")).toEqual(failed(400));
    expect(tries).toHaveLength(1);
  });

  test("does not try again once the call was cancelled", async () => {
    const { tries, call } = setup([new Error("aborted")]);
    const controller = new AbortController();
    controller.abort();

    await expect(call("editMessageText", controller.signal)).rejects.toThrow("aborted");
    expect(tries).toHaveLength(1);
  });
});

describe("calls Telegram leaves unanswered", () => {
  test("gives up on a send after the call timeout, and does not send it again", async () => {
    const guard = createApiGuard({ ...POLICY, callTimeoutMs: 50 }, undefined, () => {});
    const tries: string[] = [];
    const previous = (method: string, _payload: unknown, given: AbortSignal) => {
      tries.push(method);
      return new Promise((_resolve, reject) => given.addEventListener("abort", () => reject(new Error("aborted"))));
    };

    await expect(guard.transformer(previous as never, "sendMessage", { chat_id: 1 } as never, undefined)).rejects.toThrow(
      "aborted",
    );
    expect(tries).toEqual(["sendMessage"]);
    expect(guard.stats.pending).toBe(0);
  });

  test("gives an upload the upload timeout instead of the call timeout", async () => {
    const guard = createApiGuard({ ...POLICY, callTimeoutMs: 50, uploadTimeoutMs: 1_000 }, undefined, () => {});
    const previous = (_method: string, _payload: unknown, given: AbortSignal) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(ok), 150);
        given.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new Error("aborted"));
        });
      });

    expect(await guard.transformer(previous as never, "sendDocument", { chat_id: 1 } as never, undefined)).toEqual(
      ok as never,
    );
    await expect(guard.transformer(previous as never, "sendMessage", { chat_id: 1 } as never, undefined)).rejects.toThrow(
      "aborted",
    );
  });

  test("tries an edit again after the call timeout", async () => {
    const guard = createApiGuard({ ...POLICY, callTimeoutMs: 50 }, undefined, () => {});
    let tries = 0;
    let firstTry: AbortSignal | undefined;
    const previous = (_method: string, _payload: unknown, given: AbortSignal) => {
      tries++;
      if (tries > 1) {
        return Promise.resolve(ok as never);
      }
      firstTry = given;
      return new Promise((_resolve, reject) => given.addEventListener("abort", () => reject(new Error("aborted"))));
    };

    expect(await guard.transformer(previous as never, "editMessageText", { chat_id: 1 } as never, undefined)).toEqual(ok as never);
    expect(firstTry?.aborted).toBe(true);
    expect(tries).toBe(2);
  });
});

describe("long polling", () => {
  test("gives up on a poll that nobody answers once its own timeout and the slack are over", async () => {
    const lines: string[] = [];
    const guard = createApiGuard(POLICY, new FakeClock(), (line) => lines.push(line));
    let signal: AbortSignal | undefined;
    const previous = (_method: string, _payload: unknown, given: AbortSignal) =>
      new Promise((_resolve, reject) => {
        signal = given;
        given.addEventListener("abort", () => reject(new Error("deadline")));
      });

    const result = guard.transformer(previous as never, "getUpdates", { timeout: 0 } as never, undefined);

    await expect(result).rejects.toThrow("deadline");
    expect(signal?.aborted).toBe(true);
    expect(lines).toEqual(["Telegram did not answer the poll in time, retrying"]);
  });

  test("still stops when the bot is stopped", async () => {
    const guard = createApiGuard({ ...POLICY, pollSlackMs: 60_000 }, new FakeClock(), () => {});
    const stop = new AbortController();
    const previous = (_method: string, _payload: unknown, given: AbortSignal) =>
      new Promise((_resolve, reject) => given.addEventListener("abort", () => reject(new Error("stopped"))));

    const result = guard.transformer(previous as never, "getUpdates", { timeout: 30 } as never, stop.signal as never);
    stop.abort();

    await expect(result).rejects.toThrow("stopped");
  });

  test("is not paced or retried", async () => {
    const { tries, call } = setup([failed(502)]);

    expect(await call("getUpdates")).toEqual(failed(502));
    expect(tries).toHaveLength(1);
  });
});

describe("pending calls", () => {
  test("counts the calls that are waiting or in progress", async () => {
    const { clock, guard, call } = setup();

    const all = Promise.all([call("sendMessage"), call("sendMessage"), call("sendMessage")]);
    await settle();
    // The first went out at once; the other two wait for their turn.
    expect(guard.stats.pending).toBe(2);

    await clock.advance(1_000);
    await all;
    expect(guard.stats.pending).toBe(0);
  });

  test("does not leak a count when a call throws", async () => {
    const { guard, call } = setup([new Error("reset")]);

    await call("sendMessage").catch(() => undefined);

    expect(guard.stats.pending).toBe(0);
  });
});

describe("polling during an outage", () => {
  const noUpdates = { ok: true, result: [] };

  function polling(answers: unknown[]) {
    const lines: string[] = [];
    const guard = createApiGuard(POLICY, new FakeClock(), (line) => lines.push(line));
    const previous = async () => {
      const answer = answers.shift();
      if (answer instanceof Error) {
        throw answer;
      }
      return answer as never;
    };
    const poll = (signal?: AbortSignal) =>
      guard.transformer(previous as never, "getUpdates" as never, { timeout: 0 } as never, signal as never);

    return { lines, poll };
  }

  test("is reported once, and once more when Telegram answers again", async () => {
    const outage = () => new HttpError("Network request for 'getUpdates' failed!", new Error("fetch failed"));
    const { lines, poll } = polling([outage(), outage(), noUpdates, noUpdates]);

    await expect(poll()).rejects.toThrow();
    await expect(poll()).rejects.toThrow();
    await poll();
    await poll();

    expect(lines).toEqual([
      "Could not get updates from Telegram, retrying: no answer from Telegram for the call (fetch failed)",
      "Telegram answers again",
    ]);
  });

  test("is reported when Telegram answers the poll with an error, which is not thrown", async () => {
    const serverError = { ok: false as const, error_code: 500, description: "Internal Server Error" };
    const { lines, poll } = polling([serverError, serverError, noUpdates]);

    expect(await poll()).toEqual(serverError);
    expect(await poll()).toEqual(serverError);
    await poll();

    expect(lines).toEqual([
      "Could not get updates from Telegram, retrying: getUpdates failed with 500: Internal Server Error",
      "Telegram answers again",
    ]);
  });

  test("is not reported for an error that ends polling, which the crash line names", async () => {
    const { lines, poll } = polling([{ ok: false, error_code: 409, description: "Conflict: terminated by other getUpdates request" }]);

    await poll();

    expect(lines).toEqual([]);
  });

  test("is not reported when the poll is stopped", async () => {
    const { lines, poll } = polling([new HttpError("Network request for 'getUpdates' failed!", new Error("aborted"))]);
    const stop = new AbortController();
    stop.abort();

    await expect(poll(stop.signal)).rejects.toThrow();
    expect(lines).toEqual([]);
  });
});
