// Blob and File, for the guest: data in memory, with no network and no files. Evaluated
// the first time the code asks for either; see lazyGlobals in guest.js. Stream()
// is not here, since the sandbox has no streams: it throws a plain Error that says so.
// Line endings follow Linux, where Node's "native" is a line feed.
(function (register, seed, host, builtins) {
  "use strict";

  const bytesOf = new builtins.SafeWeakMap();
  const types = new builtins.SafeWeakMap();

  function nodeError(Type, code, message) {
    const error = new Type(message);
    error.code = code;
    return error;
  }

  function describe(value) {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (typeof value === "function") return "function " + value.name;
    if (typeof value === "object") {
      const name = value.constructor && value.constructor.name;
      return "an instance of " + (name ? name : "Object");
    }
    if (typeof value === "string") return "type string ('" + (value.length > 25 ? builtins.slice(value, 0, 25) + "..." : value) + "')";
    return "type " + typeof value + " (" + (value === 0 && 1 / value < 0 ? "-0" : builtins.string(value)) + (typeof value === "bigint" ? "n" : "") + ")";
  }

  // The text of a value, refusing a symbol as the language does.
  function textOf(value) {
    if (typeof value === "symbol") throw new builtins.TypeError("Cannot convert a Symbol value to a string");
    return builtins.string(value);
  }

  // The number of a slice index, refusing a bigint or a symbol in Node's words.
  function indexOf(value, name) {
    if (typeof value === "bigint" || typeof value === "symbol") {
      throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", name + " is a " + (typeof value === "bigint" ? "BigInt" : "Symbol") + " and cannot be converted to a number.");
    }
    return value;
  }

  function isBlob(value) {
    return value !== null && (typeof value === "object" || typeof value === "function") && bytesOf.has(value);
  }

  function invalidThis(type = "Blob") {
    return nodeError(builtins.TypeError, "ERR_INVALID_THIS", 'Value of "this" must be of type ' + type);
  }

  // The type of a blob: the text, lower case, when every character is printable ASCII.
  function normalizeType(value) {
    const text = textOf(value);
    for (let i = 0; i < text.length; i++) {
      const code = builtins.charCodeAt(text, i);
      if (code < 0x20 || code > 0x7e) return "";
    }
    return builtins.toLowerCase(text);
  }

  function encodeText(text, endings) {
    const lineFeed = endings === "native" ? builtins.replace(text, /\r\n?/g, "\n") : text;
    return new (builtins.textEncoderClass())().encode(lineFeed);
  }

  function concatenate(chunks, total) {
    const out = new builtins.Uint8Array(total);
    let at = 0;
    for (let i = 0; i < chunks.length; i++) {
      builtins.typedArraySet(out, chunks[i], at);
      at += chunks[i].length;
    }
    return out;
  }

  function create(Type, parts, options) {
    if (options !== undefined && options !== null && typeof options !== "object" && typeof options !== "function") {
      throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "options" argument must be a dictionary. Received ' + describe(options));
    }
    const settings = options || { __proto__: null };
    let endings = "transparent";
    if (settings.endings !== undefined) {
      endings = textOf(settings.endings);
      if (endings !== "transparent" && endings !== "native") {
        throw nodeError(
          builtins.TypeError,
          "ERR_INVALID_ARG_VALUE",
          "The property 'options.endings' is invalid. Received '" + endings + "'",
        );
      }
    }

    let items = [];
    if (parts !== undefined) {
      if (parts === null || (typeof parts !== "object" && typeof parts !== "function") || typeof parts[builtins.symbolIterator] !== "function") {
        throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", "Value cannot be converted to sequence.");
      }
      items = builtins.arrayFrom(parts);
    }

    const chunks = [];
    let total = 0;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      let chunk;
      if (isBlob(item)) {
        chunk = bytesOf.get(item);
      } else if (builtins.isInstance(item, builtins.ArrayBuffer) || (typeof builtins.SharedArrayBuffer === "function" && builtins.isInstance(item, builtins.SharedArrayBuffer))) {
        chunk = new builtins.Uint8Array(item.slice(0));
      } else if (builtins.arrayBufferIsView(item)) {
        chunk = new builtins.Uint8Array(item.buffer.slice(item.byteOffset, item.byteOffset + item.byteLength));
      } else {
        if (typeof item === "symbol") throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", "Value[" + i + "] is a Symbol and cannot be converted to a string.");
        chunk = encodeText(builtins.string(item), endings);
      }
      builtins.push(chunks, chunk);
      total += chunk.length;
    }

    const self = builtins.reflectConstruct(builtins.object, [], Type);
    bytesOf.set(self, concatenate(chunks, total));
    types.set(self, settings.type === undefined ? "" : normalizeType(settings.type));
    return self;
  }

  function Blob(parts, options) {
    if (new.target === undefined) throw new builtins.TypeError("Class constructor Blob cannot be invoked without 'new'");
    return create(new.target, parts, options);
  }

  function File(parts, name, options) {
    if (new.target === undefined) throw new builtins.TypeError("Class constructor File cannot be invoked without 'new'");
    if (arguments.length < 2) {
      throw nodeError(builtins.TypeError, "ERR_MISSING_ARGS", 'The "fileBits" and "fileName" arguments must be specified');
    }
    if (options !== undefined && options !== null && typeof options !== "object" && typeof options !== "function") {
      throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "options" argument must be a dictionary. Received ' + describe(options));
    }
    const file = create(new.target, parts, options);
    const settings = options || { __proto__: null };
    names.set(file, textOf(name));
    const modified = settings.lastModified === undefined ? builtins.dateNow() : builtins.number(settings.lastModified);
    lastModified.set(file, modified === modified ? modified : 0);
    return file;
  }

  const names = new builtins.SafeWeakMap();
  const lastModified = new builtins.SafeWeakMap();

  builtins.setPrototypeOf(File.prototype, Blob.prototype);
  builtins.setPrototypeOf(File, Blob);

  function define(target, name, value) {
    builtins.defineProperty(target, name, { value, writable: true, configurable: true, enumerable: false });
  }

  function getter(target, name, read, brand = bytesOf, type = "Blob") {
    builtins.defineProperty(target, name, {
      get() {
        if (!brand.has(this)) throw invalidThis(type);
        return read(this);
      },
      configurable: true,
      enumerable: false,
    });
  }

  getter(Blob.prototype, "size", (blob) => bytesOf.get(blob).length);
  getter(Blob.prototype, "type", (blob) => types.get(blob));
  getter(File.prototype, "name", (file) => names.get(file), names, "File");
  getter(File.prototype, "lastModified", (file) => lastModified.get(file), lastModified, "File");

  define(Blob.prototype, "slice", function slice(start, end, contentType) {
    if (!bytesOf.has(this)) throw invalidThis();
    const bytes = bytesOf.get(this);
    const size = bytes.length;
    const from = start === undefined ? 0 : relative(indexOf(start, "start"), size);
    const to = end === undefined ? size : relative(indexOf(end, "end"), size);
    const span = builtins.max(to - from, 0);
    const copy = new builtins.Uint8Array(span);
    builtins.typedArraySet(copy, builtins.typedArrayView(bytes, from, from + span));
    const blob = builtins.reflectConstruct(builtins.object, [], Blob);
    bytesOf.set(blob, copy);
    types.set(blob, contentType === undefined ? "" : normalizeType(contentType));
    return blob;
  });

  // A slice index: negative counts from the end, and the result stays in the blob.
  function relative(index, size) {
    const number = builtins.trunc(+index) || 0;
    return number < 0 ? builtins.max(size + number, 0) : builtins.min(number, size);
  }

  // Node reads a blob in the background, so the reads settle a few steps of the promise queue
  // after the call: one for arrayBuffer, two for text and bytes. A program that races a read
  // against its own promises sees the same order.
  define(Blob.prototype, "text", async function text() {
    if (!bytesOf.has(this)) throw invalidThis();
    await undefined;
    await undefined;
    return new TextDecoder().decode(bytesOf.get(this));
  });

  define(Blob.prototype, "arrayBuffer", async function arrayBuffer() {
    if (!bytesOf.has(this)) throw invalidThis();
    await undefined;
    return builtins.typedArraySlice(bytesOf.get(this), 0).buffer;
  });

  define(Blob.prototype, "bytes", async function bytes() {
    if (!bytesOf.has(this)) throw invalidThis();
    await undefined;
    await undefined;
    return builtins.typedArraySlice(bytesOf.get(this), 0);
  });

  define(Blob.prototype, "stream", function stream() {
    throw new Error("Blob.stream() is not supported here: the sandbox has no streams");
  });

  builtins.defineProperty(Blob.prototype, builtins.symbolToStringTag, { value: "Blob", configurable: true });
  builtins.defineProperty(File.prototype, builtins.symbolToStringTag, { value: "File", configurable: true });
  builtins.defineProperty(Blob, "length", { value: 0, configurable: true });
  builtins.defineProperty(Blob.prototype.slice, "length", { value: 0, configurable: true });
  builtins.defineProperty(File, "length", { value: 2, configurable: true });

  // Node prints a blob as its size and type, and a file with its name and time too.
  register(Blob, function (blob) {
    return { entries: [["size", bytesOf.get(blob).length], ["type", types.get(blob)]], map: false, name: "Blob" };
  }, true, false, "tag");
  register(File, function (file) {
    return {
      entries: [
        ["size", bytesOf.get(file).length],
        ["type", types.get(file)],
        ["name", names.get(file)],
        ["lastModified", lastModified.get(file)],
      ],
      map: false,
      name: "File",
    };
  }, true, false, "tag");

  return { Blob, File, isBlob };
})
