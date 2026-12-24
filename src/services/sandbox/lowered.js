// The functions the transpiler calls where a program uses syntax the engine has not got,
// under the names it calls them by: a `using` declaration is turned into plain JavaScript
// that leans on these. They are evaluated before the program runs, so the built-ins they
// need are taken here. The messages and the order are Node's.
(function () {
  "use strict";

  const TypeError = globalThis.TypeError;
  const symbolDispose = Symbol.dispose;
  const symbolAsyncDispose = Symbol.asyncDispose;
  const toText = String;
  const { apply, getOwnPropertyDescriptor } = Reflect;

  // The global is a getter that loads it, so it is only read when there is an error to suppress.
  const suppressedError = getOwnPropertyDescriptor(globalThis, "SuppressedError");

  function suppress(error, suppressed) {
    const SuppressedError = suppressedError.get ? suppressedError.get() : suppressedError.value;
    return new SuppressedError(error, suppressed, "An error was suppressed during disposal");
  }

  // Remembers how to close a resource. A null has nothing to close, but an `await using` still waits for it.
  function __using(stack, value, isAsync) {
    if (value === null || value === undefined) {
      if (isAsync) stack[stack.length] = { isAsync };
      return value;
    }
    if (typeof value !== "object" && typeof value !== "function") {
      throw new TypeError("An object is expected with `using` declarations");
    }

    let symbol = isAsync ? symbolAsyncDispose : symbolDispose;
    let method = value[symbol];
    if (isAsync && (method === undefined || method === null)) {
      symbol = symbolDispose;
      method = value[symbol];
    }
    if (typeof method !== "function") throw new TypeError(toText(symbol) + " is not a function");

    // What Symbol.dispose returns is not waited for, even in an `await using`.
    const returnsPromise = symbol === symbolAsyncDispose;
    stack[stack.length] = { isAsync, value, method, returnsPromise };
    return value;
  }

  function disposeAll(stack, error, failed) {
    for (let i = stack.length - 1; i >= 0; i--) {
      try {
        apply(stack[i].method, stack[i].value, []);
      } catch (thrown) {
        error = failed ? suppress(thrown, error) : thrown;
        failed = true;
      }
    }
    if (failed) throw error;
  }

  // Each resource is waited for before the one declared ahead of it is closed. The nulls
  // are waited for together, and only when nothing else was.
  async function disposeAllAsync(stack, error, failed) {
    let owesWait = false;
    let waited = false;
    for (let i = stack.length - 1; i >= 0; i--) {
      const { isAsync, value, method, returnsPromise } = stack[i];
      if (method === undefined) {
        owesWait = true;
        continue;
      }
      if (!isAsync && owesWait && !waited) {
        await undefined;
        owesWait = false;
      }
      try {
        const result = apply(method, value, []);
        if (isAsync) {
          waited = true;
          await (returnsPromise ? result : undefined);
        }
      } catch (thrown) {
        error = failed ? suppress(thrown, error) : thrown;
        failed = true;
      }
    }
    if (owesWait && !waited) await undefined;
    if (failed) throw error;
  }

  // Closes the resources of a block, the last one first. The caller awaits what this returns.
  function __callDispose(stack, error, failed) {
    for (let i = 0; i < stack.length; i++) {
      if (stack[i].isAsync) return disposeAllAsync(stack, error, failed);
    }
    disposeAll(stack, error, failed);
  }

  return { __using, __callDispose };
})()
