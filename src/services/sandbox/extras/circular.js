// The message of the error JSON.stringify throws for a value that holds itself, in
// Node's words: where the circle starts, the properties on the way round, and the one
// that closes it. The engine only says "circular reference", so when it does, the
// value is walked once more in the order JSON.stringify walks it, to find the circle
// it ran into. Evaluated the first time that happens; see stringifyGuard in guest.js.
(function (builtins) {
  "use strict";

  const PREFIX = 2;
  const POSTFIX = 1;

  function constructorName(object) {
    let name;
    try {
      const constructor = object.constructor;
      name = typeof constructor === "function" ? constructor.name : undefined;
    } catch (error) {
      name = undefined;
    }
    return typeof name === "string" && name !== "" ? name : "Object";
  }

  function keyText(holder, key) {
    return builtins.isArray(holder) ? "index " + key : "property '" + key + "'";
  }

  function keysOf(object) {
    if (builtins.isArray(object)) {
      const indexes = [];
      for (let i = 0; i < object.length; i++) indexes[i] = builtins.string(i);
      return indexes;
    }
    return builtins.keys(object);
  }

  function isWalked(value) {
    return typeof value === "object" && value !== null && typeof value.toJSON !== "function";
  }

  // Walks `value` the way JSON.stringify does and returns the message for the first
  // circle, or null when there is none to be found.
  function describe(value) {
    const objects = [];
    const keys = [];
    const done = [];

    function visit(object) {
      objects[objects.length] = object;
      const names = keysOf(object);
      for (let i = 0; i < names.length; i++) {
        const child = object[names[i]];
        if (!isWalked(child)) continue;
        const at = builtins.indexOfIn(objects, child);
        if (at !== -1) return message(at, object, names[i]);
        if (builtins.indexOfIn(done, child) !== -1) continue;
        keys[objects.length - 1] = names[i];
        const found = visit(child);
        if (found !== null) return found;
      }
      objects.length -= 1;
      done[done.length] = object;
      return null;
    }

    function message(start, holder, key) {
      let text = "Converting circular structure to JSON\n    --> starting at object with constructor '" + constructorName(objects[start]) + "'";
      const lines = [];
      for (let i = start; i < objects.length - 1; i++) {
        lines[lines.length] = "    |     " + keyText(objects[i], keys[i]) + " -> object with constructor '" + constructorName(objects[i + 1]) + "'";
      }
      const cut = lines.length > PREFIX + POSTFIX;
      for (let i = 0; i < lines.length; i++) {
        if (cut && i >= PREFIX && i < lines.length - POSTFIX) {
          if (i === PREFIX) text += "\n    |     ...";
        } else {
          text += "\n" + lines[i];
        }
      }
      return text + "\n    --- " + keyText(holder, key) + " closes the circle";
    }

    return isWalked(value) ? visit(value) : null;
  }

  return { describe };
})
