import { spyOn } from "bun:test";

/**
 * Runs `work` with the real clock standing still. The guest reads the time from
 * Date.now of this process, and the time its timers skip is added to that, so
 * what is left for a program to see is the time it slept: exact, however long a
 * busy machine took over the run. The time limit does not stop with it.
 */
export async function withFrozenClock<T>(work: () => Promise<T>): Promise<T> {
  const clock = spyOn(Date, "now").mockReturnValue(Date.now());

  try {
    return await work();
  } finally {
    clock.mockRestore();
  }
}
