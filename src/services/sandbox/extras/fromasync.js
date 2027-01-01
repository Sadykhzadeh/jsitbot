// Array.fromAsync, which the engine does not have, for the guest. Evaluated the first
// time a program calls it; see lazyMethods in guest.js. Like Array.from it builds with
// the constructor it is called on. The engine's own `for await` calls return() on a
// source that has run out, so the sources are read by hand. The messages are Node's.
(function (register, seed, host, builtins) {
  "use strict";

  const asyncIteratorKey = Symbol.asyncIterator;
  const iteratorKey = builtins.symbolIterator;
  const LONGEST_ARRAY = 4294967295;

  const isObject = (value) => value !== null && (typeof value === "object" || typeof value === "function");

  function described(value) {
    if (typeof value === "function") return builtins.functionText(value);
    if (!isObject(value)) return builtins.string(value);
    const name = builtins.constructorName(value);
    return "#<" + (name === null ? "Object" : name) + ">";
  }

  function methodOf(items, key, text) {
    const method = items[key];
    if (method === undefined || method === null) return undefined;
    if (typeof method !== "function") {
      throw new builtins.TypeError("Array.fromAsync requires that the property of the first argument, items[" + text + "], when exists, be a function");
    }
    return method;
  }

  // Whether `new value()` is allowed, found without running the function.
  function isConstructor(value) {
    if (typeof value !== "function") return false;
    try {
      builtins.reflectConstruct(builtins.string, [], value);
      return true;
    } catch (ignored) {
      return false;
    }
  }

  function define(target, key, value) {
    builtins.defineProperty(target, key, { __proto__: null, value, writable: true, enumerable: true, configurable: true });
  }

  function objectFrom(result) {
    if (!isObject(result)) throw new builtins.TypeError("Iterator result " + described(result) + " is not an object");
    return result;
  }

  // Closes a source that a failure cut short; that failure is the one to report.
  async function close(iterator, waits) {
    try {
      const method = iterator.return;
      if (method !== undefined && method !== null) {
        const result = builtins.apply(method, iterator, []);
        if (waits) await result;
      }
    } catch (ignored) {}
  }

  async function collect(Constructor, items, mapfn, thisArg) {
    if (mapfn !== undefined && typeof mapfn !== "function") {
      throw new builtins.TypeError(described(mapfn) + " is not a function");
    }
    if (items === null || items === undefined) {
      throw new builtins.TypeError("Cannot read properties of " + items + " (reading 'Symbol(Symbol.asyncIterator)')");
    }

    const asyncMethod = methodOf(items, asyncIteratorKey, "Symbol.asyncIterator");
    const syncMethod = asyncMethod === undefined ? methodOf(items, iteratorKey, "Symbol.iterator") : undefined;
    const builds = Constructor !== builtins.Array && isConstructor(Constructor);

    if (asyncMethod === undefined && syncMethod === undefined) {
      const source = builtins.object(items);
      const count = builtins.trunc(+source.length) || 0;
      const length = count < 0 ? 0 : count;
      if (!builds && length > LONGEST_ARRAY) throw new builtins.RangeError("Invalid array length");
      const result = builds ? builtins.reflectConstruct(Constructor, [length]) : [];
      for (let k = 0; k < length; k++) {
        let value = await source[k];
        if (mapfn !== undefined) value = await builtins.apply(mapfn, thisArg, [value, k]);
        if (builds) define(result, k, value);
        else result[k] = value;
      }
      result.length = length;
      return result;
    }

    const waits = asyncMethod !== undefined;
    const iterator = builtins.apply(waits ? asyncMethod : syncMethod, items, []);
    if (!isObject(iterator)) {
      throw new builtins.TypeError("Result of the Symbol." + (waits ? "asyncIterator" : "iterator") + " method is not an object");
    }
    const next = iterator.next;
    const result = builds ? builtins.reflectConstruct(Constructor, []) : [];

    for (let k = 0; ; k++) {
      let step = builtins.apply(next, iterator, []);
      if (waits) step = await step;
      const done = objectFrom(step).done;
      if (done && waits) {
        result.length = k;
        return result;
      }
      try {
        // A value from a source that is not async is waited for; one from an async source is taken as it is.
        // Node takes two turns of the promise queue for it, which decides what else runs in between.
        let value = step.value;
        if (!waits) {
          value = await value;
          await undefined;
        }
        if (done) {
          result.length = k;
          return result;
        }
        if (mapfn !== undefined) value = await builtins.apply(mapfn, thisArg, [value, k]);
        if (builds) define(result, k, value);
        else result[k] = value;
      } catch (error) {
        if (!done) await close(iterator, waits);
        throw error;
      }
    }
  }

  // A plain function that returns the promise, since the engine would call an async one an AsyncFunction.
  const { fromAsync } = {
    fromAsync(items, mapfn = undefined, thisArg = undefined) {
      return collect(this, items, mapfn, thisArg);
    },
  };

  return { fromAsync };
})
