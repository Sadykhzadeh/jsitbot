import { describe, expect, test } from "bun:test";
import type { Update } from "grammy/types";

import { BOT_ID, createHarness } from "./helpers/botHarness";

const GROUP = { id: -100500, type: "supergroup" as const, title: "Chat" };
const OWNER = 42;
const OTHER = 43;

function createChat(options: Parameters<typeof createHarness>[0] = {}) {
  const harness = createHarness({ runCommand: true, ...options });
  let nextId = 1;

  async function say(text: string, userId = OWNER, repliedTo?: { messageId: number; fromId: number }): Promise<number> {
    const id = nextId++;
    const chat = GROUP;
    await harness.bot.handleUpdate({
      update_id: id,
      message: {
        message_id: id,
        date: 0,
        chat,
        from: { id: userId, is_bot: false, first_name: "T" },
        text,
        ...(repliedTo
          ? {
              reply_to_message: {
                message_id: repliedTo.messageId,
                date: 0,
                chat,
                from: { id: repliedTo.fromId, is_bot: repliedTo.fromId === BOT_ID, first_name: "X" },
                text: "earlier",
              },
            }
          : {}),
      },
    } as Update);
    return id;
  }

  const deleted = () => harness.callsTo("deleteMessage").map((call) => call.payload.message_id);
  const sent = () => harness.callsTo("sendMessage").map((call) => call.payload.text as string);

  return { harness, say, deleted, sent };
}

// The harness numbers what the bot sends from 1000.
const ANSWER = { messageId: 1_000, fromId: BOT_ID };

describe("/del", () => {
  test("deletes the answer it replies to, and itself, for the user who ran the code", async () => {
    const { say, deleted, sent } = createChat();

    await say("/run 6 * 7");
    const command = await say("/del", OWNER, ANSWER);

    expect(deleted()).toEqual([1_000, command]);
    expect(sent()).toHaveLength(1);
  });

  test("takes the bot's name, and leaves a command for another bot alone", async () => {
    const { say, deleted, sent } = createChat();

    await say("/run 6 * 7");
    await say("/del@other_bot", OWNER, ANSWER);
    expect(deleted()).toEqual([]);
    await say("/del@JSitBot", OWNER, ANSWER);
    expect(deleted()[0]).toBe(1_000);
    expect(sent()).toHaveLength(1);
  });

  test("does not delete the answer to another user's code, and says who can", async () => {
    const { say, deleted, sent } = createChat();

    await say("/run 6 * 7");
    await say("/del", OTHER, ANSWER);

    expect(deleted()).toEqual([]);
    expect(sent()[1]).toContain("your own");
  });

  test("says how to use it for an answer it no longer remembers", async () => {
    const { say, deleted, sent } = createChat();

    await say("/del", OWNER, { messageId: 555, fromId: BOT_ID });

    expect(deleted()).toEqual([]);
    expect(sent()[0]).toContain("/del");
  });

  test("says nothing in a group to /del that is not a reply to the bot, which is meant for another bot", async () => {
    const { say, deleted, sent } = createChat();

    await say("/del");
    await say("/del", OWNER, { messageId: 7, fromId: OTHER });

    expect(deleted()).toEqual([]);
    expect(sent()).toEqual([]);
  });

  test("stops answering a user who repeats it past the limit", async () => {
    const { say, sent } = createChat({ maxRequests: 2 });

    for (let i = 0; i < 5; i++) {
      await say("/del", OWNER, { messageId: 555, fromId: BOT_ID });
    }

    expect(sent()).toHaveLength(2);
  });

  test("in a private chat deletes the answer and the file of the whole output, replying to either", async () => {
    for (const repliedId of [1_000, 1_001]) {
      const harness = createHarness({ runCommand: true });
      await harness.sendMessage('for (let i = 0; i < 3; i++) console.log(String(i).repeat(1500)); "done"', 7);
      expect(harness.callsTo("sendDocument")).toHaveLength(1);

      const person = { id: OWNER, is_bot: false, first_name: "T" };
      const chat = { id: OWNER, type: "private" as const, first_name: "T" };
      await harness.bot.handleUpdate({
        update_id: 99,
        message: {
          message_id: 8,
          date: 0,
          chat,
          from: person,
          text: "/del",
          reply_to_message: { message_id: repliedId, date: 0, chat, from: { ...person, id: BOT_ID, is_bot: true }, text: "x" },
        },
      } as Update);

      expect(harness.callsTo("deleteMessage").map((call) => call.payload.message_id)).toEqual([1_000, 1_001, 8]);
      // The message can be edited into a new run afterwards, which is answered anew.
      await harness.editMessage("1 + 1", 7);
      expect(harness.callsTo("sendMessage")).toHaveLength(2);
      expect(harness.callsTo("editMessageText")).toHaveLength(0);
    }
  });

  test("in a private chat says how to use it when it replies to nothing", async () => {
    const harness = createHarness({ runCommand: true });

    await harness.sendMessage("/del");

    expect(harness.callsTo("sendMessage")[0].payload.text).toContain("/del");
    expect(harness.callsTo("deleteMessage")).toHaveLength(0);
  });
});
