import type { QuickJSWASMModule } from "quickjs-emscripten";

/**
 * The memory of an instance that has the guest runtime in it and has run no
 * user code. Everything QuickJS knows is in its linear memory, so writing this
 * over the memory of an instance that made the same calls up to the point where
 * the guest runtime goes in gives it the runtime without evaluating it, which is
 * by far the most expensive part of building one.
 */
export interface RuntimeImage {
  /**
   * The parts of the memory that hold something, which is about a quarter of its used
   * length: most of the rest is the stack of the engine, reserved and never touched.
   */
  parts: Array<{ at: number; bytes: Uint8Array }>;
  /** Where the state of Math.random is. It must not be the same in every copy. */
  randomStateAt: number;
}

const PAGE_BYTES = 4096;
const WORD_BYTES = 8;

/**
 * Finds the state of Math.random in a context that has not used it. QuickJS
 * starts it with the time in microseconds, which reads milliseconds here, so it
 * is the one word that holds a moment between `from` and `to`. Returns undefined
 * when there is not exactly one.
 */
export function findRandomState(module: QuickJSWASMModule, from: number, to: number): number | undefined {
  const words = new BigUint64Array(module.getWasmMemory().buffer);
  let found: number | undefined;

  for (let moment = Math.floor(from); moment <= to; moment++) {
    const wanted = BigInt(moment) * 1000n;
    for (let at = words.indexOf(wanted); at !== -1; at = words.indexOf(wanted, at + 1)) {
      if (found !== undefined) {
        return undefined;
      }
      found = at * WORD_BYTES;
    }
  }

  return found;
}

/** The numbers of the pages of an instance's memory that are not all zeros, in order. */
export function pagesInUse(module: QuickJSWASMModule): number[] {
  const words = new BigUint64Array(module.getWasmMemory().buffer);
  const wordsPerPage = PAGE_BYTES / WORD_BYTES;
  const pages: number[] = [];

  for (let page = 0; page < words.length / wordsPerPage; page++) {
    const end = (page + 1) * wordsPerPage;
    for (let at = page * wordsPerPage; at < end; at++) {
      if (words[at] !== 0n) {
        pages.push(page);
        break;
      }
    }
  }

  return pages;
}

/**
 * Copies the memory of an instance that has just been given the guest runtime.
 * `pagesBefore` are the pages that were in use before that: an instance the image
 * is written over has something in them, so they are in the image even when they
 * are empty by now.
 */
export function takeImage(module: QuickJSWASMModule, randomStateAt: number, pagesBefore: readonly number[]): RuntimeImage {
  const { buffer } = module.getWasmMemory();
  const pages = [...new Set([...pagesBefore, ...pagesInUse(module)])].sort((a, b) => a - b);
  const parts: RuntimeImage["parts"] = [];

  for (let first = 0; first < pages.length; ) {
    let next = first + 1;
    while (next < pages.length && pages[next] === pages[next - 1] + 1) {
      next++;
    }
    const at = pages[first] * PAGE_BYTES;
    parts.push({ at, bytes: new Uint8Array(buffer, at, (next - first) * PAGE_BYTES).slice() });
    first = next;
  }

  return { parts, randomStateAt };
}

/** Writes the image over the memory of an instance that is where the first one was before its runtime went in. */
export function restoreImage(module: QuickJSWASMModule, image: RuntimeImage): void {
  const memory = new Uint8Array(module.getWasmMemory().buffer);
  for (const { at, bytes } of image.parts) {
    memory.set(bytes, at);
  }
}

/** Gives Math.random a start of its own. The generator is stuck at zero if it starts there. */
export function reseed(module: QuickJSWASMModule, randomStateAt: number): void {
  const state = new Uint8Array(module.getWasmMemory().buffer, randomStateAt, WORD_BYTES);
  do {
    crypto.getRandomValues(state);
  } while (state.every((byte) => byte === 0));
}
