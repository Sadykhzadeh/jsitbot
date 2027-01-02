export interface TrackedReply {
  /** Id of the message the bot answered with. */
  replyId: number;
  /** The code that answer was produced from; none when the answer is a refusal for a limit. */
  code?: string;
  /** Id of the file with the whole output that was sent after the answer, when there is one. */
  documentId?: number;
  /** Who asked for the answer, the only one who may delete it. */
  userId?: number;
}

/**
 * Remembers which bot message answers which user message, so that editing the
 * user's message can update the answer instead of adding a new one. Kept in
 * memory and bounded: the oldest entries are dropped first, and a bot that
 * restarted simply answers an edit as if it were a new message.
 */
export class ReplyTracker {
  private readonly entries = new Map<string, TrackedReply>();

  constructor(private readonly capacity = 500) {}

  remember(chatId: number, messageId: number, reply: TrackedReply): void {
    const key = `${chatId}:${messageId}`;

    // Re-inserting moves the entry to the back, which is where the newest live.
    this.entries.delete(key);
    this.entries.set(key, reply);

    if (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) {
        this.entries.delete(oldest);
      }
    }
  }

  find(chatId: number, messageId: number): TrackedReply | undefined {
    return this.entries.get(`${chatId}:${messageId}`);
  }

  /** The entry whose answer, or file of the whole output, is the given message of the bot. */
  findAnswer(chatId: number, botMessageId: number): { messageId: number; reply: TrackedReply } | undefined {
    const prefix = `${chatId}:`;
    for (const [key, reply] of this.entries) {
      if (key.startsWith(prefix) && (reply.replyId === botMessageId || reply.documentId === botMessageId)) {
        return { messageId: Number(key.slice(prefix.length)), reply };
      }
    }
    return undefined;
  }

  forget(chatId: number, messageId: number): void {
    this.entries.delete(`${chatId}:${messageId}`);
  }
}
