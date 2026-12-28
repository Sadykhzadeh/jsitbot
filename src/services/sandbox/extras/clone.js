// structuredClone, for the guest. Evaluated the first time the code asks for it;
// see lazyGlobals in guest.js. Returns the globals it defines.
(function (register, seed, host, builtins) {
  "use strict";

  function cloneError(what) {
    return new (host.extra("events").DOMException)(what + " could not be cloned.", "DataCloneError");
  }

  function dataCloneError(message) {
    return new (host.extra("events").DOMException)(message, "DataCloneError");
  }

  // The TypeErrors Node throws for bad arguments, with the code it sets on them.
  function argumentError(message, code) {
    const error = new builtins.TypeError("Failed to execute 'structuredClone': " + message);
    error.code = code;
    return error;
  }

  const typedArrays = {
    "[object Int8Array]": builtins.Int8Array,
    "[object Uint8Array]": builtins.Uint8Array,
    "[object Uint8ClampedArray]": builtins.Uint8ClampedArray,
    "[object Int16Array]": builtins.Int16Array,
    "[object Uint16Array]": builtins.Uint16Array,
    "[object Int32Array]": builtins.Int32Array,
    "[object Uint32Array]": builtins.Uint32Array,
    "[object Float32Array]": builtins.Float32Array,
    "[object Float64Array]": builtins.Float64Array,
    "[object BigInt64Array]": builtins.BigInt64Array,
    "[object BigUint64Array]": builtins.BigUint64Array,
  };

  const errorTypes = { EvalError: builtins.EvalError, RangeError: builtins.RangeError, ReferenceError: builtins.ReferenceError, SyntaxError: builtins.SyntaxError, TypeError: builtins.TypeError, URIError: builtins.URIError };

  // The buffers listed in the transfer option, each with the copy that stands for it.
  function transferList(options) {
    if (options === undefined || options === null) return [];
    if (typeof options !== "object" && typeof options !== "function") {
      throw argumentError("Options cannot be converted to a dictionary", "ERR_INVALID_ARG_TYPE");
    }
    const transfer = options.transfer;
    if (transfer === undefined) return [];
    if (transfer === null || typeof transfer[builtins.symbolIterator] !== "function") {
      throw argumentError("transfer in Options cannot be converted to sequence.", "ERR_INVALID_ARG_TYPE");
    }

    const buffers = [];
    let index = 0;
    for (const item of transfer) {
      if (item === null || (typeof item !== "object" && typeof item !== "function")) {
        throw argumentError("transfer in Options[" + index + "] is not an object.", "ERR_INVALID_ARG_TYPE");
      }
      if (!builtins.hasSlots(item, "[object ArrayBuffer]")) {
        throw dataCloneError("Found invalid value in transferList.");
      }
      if (builtins.indexOfIn(buffers, item) !== -1) {
        throw dataCloneError("Transfer list contains duplicate ArrayBuffer");
      }
      if (item.detached) {
        throw dataCloneError("Cannot transfer object of unsupported type.");
      }
      builtins.push(buffers, item);
      index++;
    }
    return buffers;
  }

  // A copy of an array buffer that is as resizable as the original, with the same maximum.
  function copyBuffer(source) {
    const copy = builtins.arrayBufferSlice(source, 0);
    if (!source.resizable) return copy;
    const out = new builtins.ArrayBuffer(source.byteLength, { maxByteLength: source.maxByteLength });
    builtins.typedArraySet(new builtins.Uint8Array(out), new builtins.Uint8Array(copy));
    return out;
  }

  const PLAIN_IN_NODE = ["[object Event]", "[object CustomEvent]", "[object EventTarget]", "[object AbortSignal]", "[object AbortController]", "[object TextEncoder]", "[object TextDecoder]"];

  function structuredClone(value, options) {
    if (arguments.length === 0) {
      const error = new builtins.TypeError("The \"The value argument must be specified\" argument must be specified");
      error.code = "ERR_MISSING_ARGS";
      throw error;
    }

    const buffers = transferList(options);
    const seen = new builtins.SafeMap();
    // A transferred buffer is copied here, and detached once the whole value has been copied.
    for (let i = 0; i < buffers.length; i++) builtins.mapSet(seen, buffers[i], copyBuffer(buffers[i]));

    function copy(source) {
      if (source === null || (typeof source !== "object" && typeof source !== "function")) {
        if (typeof source === "symbol") throw cloneError(builtins.string(source));
        return source;
      }
      if (typeof source === "function") throw cloneError(builtins.functionText(source));
      if (source === globalThis) throw cloneError("#<Object>");
      if (builtins.mapHas(seen, source)) return builtins.mapGet(seen, source);
      if (host.isProxy(source)) throw cloneError(builtins.isArray(source) ? "[object Array]" : "#<Object>");

      let tag = host.cloneKind(source);
      let out;

      // A Blob or a File is copied only when it holds data. An object that only claims the tag,
      // or has the prototype without the data, is cloned as an ordinary object, as Node does.
      if (tag === "[object Blob]" || tag === "[object File]") {
        const blob = host.extra("blob");
        if (blob.isBlob(source)) {
          out = source instanceof blob.File
            ? new blob.File([source], source.name, { type: source.type, lastModified: source.lastModified })
            : new blob.Blob([source], { type: source.type });
          builtins.mapSet(seen, source, out);
          return out;
        }
        tag = "[object Object]";
      }

      switch (tag) {
        case "[object Date]":
          out = new builtins.Date(builtins.getTime(source));
          builtins.mapSet(seen, source, out);
          return out;
        case "[object RegExp]":
          out = new builtins.RegExp(builtins.regExpSource(source), builtins.regExpFlags(source));
          builtins.mapSet(seen, source, out);
          return out;
        case "[object Boolean]":
        case "[object Number]":
        case "[object String]":
        case "[object BigInt]":
          out = builtins.object(source.valueOf());
          builtins.mapSet(seen, source, out);
          return out;
        case "[object ArrayBuffer]":
          if (source.detached) throw dataCloneError("An ArrayBuffer is detached and could not be cloned.");
          out = copyBuffer(source);
          builtins.mapSet(seen, source, out);
          return out;
        case "[object SharedArrayBuffer]":
          out = builtins.sharedArrayBufferSlice(source, 0);
          builtins.mapSet(seen, source, out);
          return out;
        case "[object Map]":
          out = new builtins.Map();
          builtins.mapSet(seen, source, out);
          builtins.mapForEach(source, function (item, key) {
            builtins.mapSet(out, copy(key), copy(item));
          });
          return out;
        case "[object Set]":
          out = new builtins.Set();
          builtins.mapSet(seen, source, out);
          builtins.setForEach(source, function (item) {
            builtins.setAdd(out, copy(item));
          });
          return out;
        case "[object Error]": {
          const name = source.name;
          const Type = typeof name === "string" && builtins.hasOwn(errorTypes, name) ? errorTypes[name] : builtins.Error;
          // Like V8, read the message and the cause only from own data properties.
          const messageProperty = builtins.getOwnPropertyDescriptor(source, "message");
          let message = "";
          if (messageProperty !== undefined && builtins.hasOwn(messageProperty, "value")) {
            if (typeof messageProperty.value === "symbol") throw new builtins.TypeError("Cannot convert a Symbol value to a string");
            message = builtins.string(messageProperty.value);
            if (messageProperty.value === 0 && 1 / messageProperty.value < 0) message = "0";
          }
          out = new Type(message === "" ? undefined : message);
          builtins.mapSet(seen, source, out);
          // A copy of a copy still has the header of the first original.
          const printed = host.nameInCopy(source) ?? name;
          if (printed !== Type.prototype.name && typeof printed !== "symbol") host.nameOfClone(out, printed);
          // The stack comes first and an empty message is left out, as in Node.
          if (message !== "") delete out.message;
          builtins.defineProperty(out, "stack", { value: typeof source.stack === "string" ? source.stack : undefined, writable: true, configurable: true });
          if (message !== "") builtins.defineProperty(out, "message", { value: message, writable: true, configurable: true });
          const causeProperty = builtins.getOwnPropertyDescriptor(source, "cause");
          if (causeProperty !== undefined && builtins.hasOwn(causeProperty, "value")) {
            builtins.defineProperty(out, "cause", { value: copy(causeProperty.value), writable: true, configurable: true });
          }
          return out;
        }
        case "[object DOMException]":
          out = new (host.extra("events").DOMException)(source.message, source.name);
          builtins.mapSet(seen, source, out);
          return out;
        case "[object Array]":
          out = new builtins.Array(source.length);
          builtins.mapSet(seen, source, out);
          copyProperties(source, out);
          return out;
        case "[object Arguments]":
          throw cloneError("#<Object>");
        case "[object Object]":
          out = {};
          builtins.mapSet(seen, source, out);
          copyProperties(source, out);
          return out;
      }

      const Typed = typedArrays[tag];
      if (Typed !== undefined) {
        out = new Typed(copy(source.buffer), source.byteOffset, source.length);
        builtins.mapSet(seen, source, out);
        return out;
      }
      if (tag === "[object DataView]") {
        out = new builtins.DataView(copy(source.buffer), source.byteOffset, source.byteLength);
        builtins.mapSet(seen, source, out);
        return out;
      }

      // Node keeps the state of these in objects of its own, so they come out as plain objects with only
      // their own properties, apart from the URL classes, which it refuses in words of its own.
      if (builtins.indexOfIn(PLAIN_IN_NODE, tag) !== -1) {
        out = {};
        builtins.mapSet(seen, source, out);
        copyProperties(source, out);
        return out;
      }
      if (tag === "[object URL]" || tag === "[object URLSearchParams]") throw dataCloneError("Cannot clone object of unsupported type.");
      throw cloneError(refusedName(source, tag));
    }

    // What V8 calls an object it cannot clone: the name of its constructor when its toString is
    // Object.prototype.toString, and its tag otherwise.
    function dataProperty(object, name) {
      for (let holder = object; holder !== null; holder = builtins.getPrototypeOf(holder)) {
        const descriptor = builtins.getOwnPropertyDescriptor(holder, name);
        if (descriptor !== undefined) return builtins.hasOwn(descriptor, "value") ? descriptor.value : undefined;
      }
      return undefined;
    }

    function refusedName(source, tag) {
      const constructor = dataProperty(source, "constructor");
      if (dataProperty(source, "toString") === builtins.objectProtoToString && typeof constructor === "function" && constructor.name !== "") {
        return "#<" + constructor.name + ">";
      }
      return tag;
    }

    function copyProperties(source, out) {
      const keys = builtins.keys(source);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (key === "__proto__") {
          builtins.defineProperty(out, key, { value: copy(source[key]), writable: true, enumerable: true, configurable: true });
        } else {
          out[key] = copy(source[key]);
        }
      }
    }

    const result = copy(value);
    for (let i = 0; i < buffers.length; i++) buffers[i].transfer();
    return result;
  }

  return { structuredClone };
})
