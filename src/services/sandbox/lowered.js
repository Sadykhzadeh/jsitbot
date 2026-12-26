// The functions the transpiler calls where a program uses syntax the engine has not got,
// under the names it calls them by: a `using` declaration, an `accessor` and decorators
// become plain JavaScript that leans on these. They are evaluated before the program runs,
// so the built-ins they need are taken here. The messages and the order are Node's where
// Node has the syntax, and otherwise those of tsc's output.
(function () {
  "use strict";

  const { String: toText, Symbol, TypeError } = globalThis;
  const symbolDispose = Symbol.dispose;
  const symbolAsyncDispose = Symbol.asyncDispose;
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

  // `this.#x += 1` on a decorated member needs something that can be assigned to.
  __privateGet.reference = (object, member, getter, setter) => ({
    get value() {
      return __privateGet(object, member, getter);
    },
    set value(value) {
      __privateSet(object, member, value, setter);
    },
  });

  function __privateMethod(object, member, method) {
    checkMember(member, object, "read private member from");
    return method;
  }

  function __privateIn(member, object) {
    if ((typeof object !== "object" && typeof object !== "function") || object === null) {
      throw new TypeError("Cannot use 'in' operator to search for a private member in " + toText(object));
    }
    return has(member, object);
  }

  const KINDS = ["class", "method", "getter", "setter", "accessor", "field"];
  const STATIC = 8;
  const PRIVATE = 16;

  // An odd flag runs the initializers of the list, an even one passes the first value through it.
  function __runInitializers(state, flags, object, value) {
    const list = state[flags >> 1];
    for (let i = 0; list !== undefined && i < list.length; i++) {
      if (flags & 1) apply(list[i], object, []);
      else value = apply(list[i], object, [value]);
    }
    return value;
  }

  // What a decorator gives back in place of what it was given: a function, or nothing.
  function replacement(value, otherwise) {
    if (value === undefined) return otherwise;
    if (typeof value !== "function") throw new TypeError("Function expected");
    return value;
  }

  function setName(target, name) {
    defineProperty(target, "name", { __proto__: null, value: name, configurable: true });
  }

  // The getter and the setter of an accessor, which are named after it.
  function storageAccess(name, member) {
    const { get, set } = getOwnPropertyDescriptor(
      {
        get [name]() {
          return __privateGet(this, member);
        },
        set [name](value) {
          __privateSet(this, member, value);
        },
      },
      name,
    );
    return { get, set };
  }

  // How the decorators of a member reach it on an object. `current` holds what they made of it so far.
  function accessTo(kind, name, member, current) {
    const access = { has: member ? (object) => has(member, object) : (object) => name in object };
    if (kind !== "setter") {
      access.get = !member
        ? (object) => object[name]
        : kind === "method"
          ? (object) => __privateMethod(object, member, current.value)
          : (object) => __privateGet(object, member, current.get);
    }
    if (kind === "setter" || kind === "accessor" || kind === "field") {
      access.set = member
        ? (object, value) => void __privateSet(object, member, value, current.set)
        : (object, value) => {
            object[name] = value;
          };
    }
    return access;
  }

  // Runs the decorators of a class or of one member, the last one first. `target` is the class or,
  // for a private member, its WeakMap or WeakSet; `extra` is the storage of an accessor, or the
  // function of a private method. Gives back what the class or the private member became.
  function __decorateElement(state, flags, name, decorators, target, extra) {
    const kind = KINDS[flags & 7];
    const isStatic = (flags & STATIC) !== 0;
    const isPrivate = (flags & PRIVATE) !== 0;
    const isMember = kind !== "class";
    const hasValue = kind === "accessor" || kind === "field";
    const slot = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    if (typeof name !== "symbol") name = toText(name);

    // The property of the class or of its prototype that the decorators change.
    const holder = isMember && !isPrivate ? (isStatic ? target : target.prototype) : undefined;
    let current;
    if (kind === "accessor") {
      current = storageAccess(name, extra);
    } else if (kind === "field") {
      current = {};
    } else if (kind === "class") {
      current = { value: target };
      const own = getOwnPropertyDescriptor(target, "name");
      if (own === undefined || own.value === "") setName(target, name);
    } else if (isPrivate) {
      current = { [slot]: extra };
      setName(extra, (kind === "method" ? "" : slot + " ") + name);
    } else {
      current = getOwnPropertyDescriptor(holder, name);
    }

    const changes = [];
    const added = hasValue ? [] : (state[isMember ? (isStatic ? 1 : 2) : 0] ??= []);
    if (hasValue) {
      state[state.length] = changes;
      state[state.length] = added;
    }

    let changed = 0;
    for (let i = decorators.length - 1; i >= 0; i--) {
      const decorator = decorators[i];
      if (typeof decorator !== "function") throw new TypeError("The decorator of " + toText(name) + " is not a function");

      let finished = false;
      const context = isMember
        ? { kind, name, static: isStatic, private: isPrivate, access: accessTo(kind, name, isPrivate ? target : undefined, current), metadata: state[3] }
        : { kind, name, metadata: state[3] };
      context.addInitializer = function addInitializer(initializer) {
        if (finished) throw new TypeError("Cannot add initializers after decoration has completed");
        if (typeof initializer !== "function") throw new TypeError("Function expected");
        added[added.length] = initializer;
      };

      const result = decorator(kind === "accessor" ? { get: current.get, set: current.set } : current[slot], context);
      finished = true;

      if (kind === "accessor") {
        if (result === undefined) continue;
        if (typeof result !== "object" || result === null) throw new TypeError("Object expected");
        current.get = replacement(result.get, current.get);
        current.set = replacement(result.set, current.set);
        const init = replacement(result.init, undefined);
        if (init !== undefined) changes[changed++] = init;
      } else if (kind === "field") {
        const init = replacement(result, undefined);
        if (init !== undefined) changes[changed++] = init;
      } else {
        current[slot] = replacement(result, current[slot]);
      }
    }

    // The first value goes through the decorators in the order they are written.
    for (let i = 0, j = changed - 1; i < j; i++, j--) {
      const first = changes[i];
      changes[i] = changes[j];
      changes[j] = first;
    }

    if (!isMember) {
      __decoratorMetadata(state, current.value);
      return current.value;
    }
    if (isPrivate) return kind === "accessor" ? current : current[slot];
    if (kind === "accessor") {
      defineProperty(holder, name, { __proto__: null, get: current.get, set: current.set, enumerable: false, configurable: true });
    } else if (kind !== "field") {
      defineProperty(holder, name, current);
    }
    return target;
  }

  return {
    __using,
    __callDispose,
    __privateAdd,
    __privateGet,
    __privateSet,
    __privateMethod,
    __privateIn,
    __decoratorStart,
    __decoratorMetadata,
    __runInitializers,
    __decorateElement,
  };
})()
