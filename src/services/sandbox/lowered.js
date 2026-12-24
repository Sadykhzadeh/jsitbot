// The functions the transpiler calls where a program uses syntax the engine has not got,
// under the names it calls them by: a `using` declaration and an `accessor` are turned into
// plain JavaScript that leans on these. They are evaluated before the program runs, so the built-ins they
// need are taken here. The messages and the order are Node's where Node has the syntax.
(function () {
  "use strict";

  const TypeError = globalThis.TypeError;
  const symbolDispose = Symbol.dispose;
  const symbolAsyncDispose = Symbol.asyncDispose;
  const toText = String;
  const { apply, getOwnPropertyDescriptor, getPrototypeOf } = Reflect;
  const { create, defineProperty } = Object;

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

  // What a program's `accessor` holds is kept in a WeakMap by instance, and the instances that
  // have a decorated private method in a WeakSet: the lowered code passes that one as the member.
  const weakSetPrototype = WeakSet.prototype;
  const { has: setHas, add: setAdd } = weakSetPrototype;
  const { has: mapHas, get: mapGet, set: mapSet } = WeakMap.prototype;

  const isSet = (member) => getPrototypeOf(member) === weakSetPrototype;
  const has = (member, object) => apply(isSet(member) ? setHas : mapHas, member, [object]);

  function checkMember(member, object, doing) {
    if (!has(member, object)) throw new TypeError("Cannot " + doing + " an object whose class did not declare it");
  }

  function __privateAdd(object, member, value) {
    if (has(member, object)) throw new TypeError("Cannot initialize a private member twice on the same object");
    if (isSet(member)) apply(setAdd, member, [object]);
    else apply(mapSet, member, [object, value]);
  }

  function __privateGet(object, member, getter) {
    checkMember(member, object, "read private member from");
    return getter ? apply(getter, object, []) : apply(mapGet, member, [object]);
  }

  function __privateSet(object, member, value, setter) {
    checkMember(member, object, "write private member to");
    if (setter) apply(setter, object, [value]);
    else apply(mapSet, member, [object, value]);
    return value;
  }

  // What the decorators of a class leave to do. At 0 are the initializers that those of the class
  // added, at 1 those of its static members, at 2 those of its methods, getters and setters, and
  // at 3 the metadata. Each field and accessor then adds two lists: the functions that change its
  // first value, and the initializers that run once it is set. Before Bun 1.4 a class that has an
  // accessor gets one even without decorators.
  function __decoratorStart(base) {
    // The engine has no Symbol.metadata, but a program may define it.
    const inherited = base && Symbol.metadata ? base[Symbol.metadata] : undefined;
    return [undefined, undefined, undefined, create(inherited === undefined ? null : inherited)];
  }

  function __decoratorMetadata(state, target) {
    if (Symbol.metadata) defineProperty(target, Symbol.metadata, { __proto__: null, value: state[3], writable: true, enumerable: true, configurable: true });
  }

  return { __using, __callDispose, __privateAdd, __privateGet, __privateSet, __decoratorStart, __decoratorMetadata };
})()
