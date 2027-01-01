// Runs inside the QuickJS context before any user code. It owns everything that
// has to cross the sandbox boundary: console output and the final result are
// turned into short, bounded strings here, so the host never receives (or has
// to walk) a structure the guest controls.
//
// Everything the formatter relies on is captured up front, so user code that
// replaces Array.prototype.push, Object.keys, JSON and the like cannot change
// how its own output is produced or make the formatter throw.
//
// Puts its entry points on the object it is given. Among them, finish and fail
// produce a packed string:
//   <status: o|e> \n <line> \n <flags> \n <text>
// where line is the line of the user's code an error came from (0 if unknown)
// and flags is a bit set: 1 = result was cut short, 2 = console output was.
(function setup(api, hostLog, loadExtra, maxLogs, maxLogLength, maxResultLength, promiseState, zoneInfo) {
  "use strict";

  const FILE = "input.js";
  // What the engine says when the code recurses too deep.
  const STACK_OVERFLOW = "stack overflow";
  const MAX_DEPTH = 3;
  // What objects are shown down to: MAX_DEPTH, except during console.dir with a depth.
  let depthLimit = MAX_DEPTH;
  // Whether non-enumerable properties are shown in brackets, as %o shows them.
  let showHidden = false;
  // Whether the inspect.custom method of a value is called. console.dir does not call it unless customInspect is asked for.
  let customInspect = true;
  // Node's showProxy, which %o turns on: a proxy is shown with its target and its handler.
  let showProxy = false;
  // The options object given to console.dir or to the inspect of a custom inspector.
  let userOptions;
  // Whether console.dir groups the digits of numbers with underscores.
  let separateDigits = false;
  // Whether console.dir runs getters: true for all, "get" or "set" for those without or with a setter.
  let runGetters = false;
  // Whether a string given to write on its own is quoted, as console.dir shows it.
  let quoteStrings = false;
  const MAX_ENTRIES = 100;
  const MAX_SCAN = 100000;
  const MAX_TYPED_KEYS = 100000;
  const LINE_WIDTH = 80;
  // Objects with more levels than this in them are not put on one line.
  const COMPACT = 3;
  // The same three, and the length a string is cut at, as console.dir can change them for one call:
  // maxArrayLength, breakLength, compact and maxStringLength.
  let maxEntries = MAX_ENTRIES;
  let lineWidth = LINE_WIDTH;
  let compactLevel = COMPACT;
  let maxStringLength = -1;
  // The sorted option of console.dir: the entries of an object, map or set are sorted by their text.
  let sortOutput = false;
  let sortComparator;
  // A sort refused for its comparator: the error is kept so that the call that asked for it throws it, and logs nothing.
  let sortRefusal;
  const ARRAY = 1;
  const BASE = 2;
  const MAX_TIMER_DELAY = 2147483647;

  const uncurry = Function.prototype.call.bind.bind(Function.prototype.call);
  const toText = String;

  const getPrototypeOf = Object.getPrototypeOf;
  const getOwnPropertyNames = Object.getOwnPropertyNames;
  const getOwnPropertySymbols = Object.getOwnPropertySymbols;
  const setPrototypeOf = Object.setPrototypeOf;
  const nativeDefineOwn = Object.defineProperty;
  // The well-known symbols and the few globals the runtime reads while a program runs, as they were before it did.
  const symbolToStringTag = Symbol.toStringTag;
  const symbolToPrimitive = Symbol.toPrimitive;
  const symbolIterator = Symbol.iterator;
  const symbolAsyncIterator = Symbol.asyncIterator;
  const toObject = Object;
  const NativeArray = Array;
  const NativeMap = Map;
  const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
  const nativeGetOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  // A descriptor is made fresh for each call, so it can lose its prototype: a get, set or value
  // the program put on Object.prototype is then not read as one of the property.
  const getOwnPropertyDescriptor = function getOwnPropertyDescriptor(object, key) {
    const descriptor = nativeGetOwnPropertyDescriptor(object, key);
    if (descriptor !== undefined) setPrototypeOf(descriptor, null);
    return descriptor;
  };
  const isArray = Array.isArray;
  const isExtensible = Object.isExtensible;
  const preventExtensions = Object.preventExtensions;
  const freeze = Object.freeze;
  const functionPrototype = Function.prototype;
  const getKeys = Object.keys;
  const reflectApply = Reflect.apply;
  const mathSqrt = Math.sqrt;
  const mathRound = Math.round;
  const mathFloor = Math.floor;
  const mathTrunc = Math.trunc;
  const mathMin = Math.min;
  const mathMax = Math.max;

  const arraySplice = uncurry(Array.prototype.splice);
  const arraySort = uncurry(Array.prototype.sort);
  const objectToString = uncurry(Object.prototype.toString);
  const hasOwn = uncurry(Object.prototype.hasOwnProperty);
  const isEnumerable = uncurry(Object.prototype.propertyIsEnumerable);
  const stringSlice = uncurry(String.prototype.slice);
  const stringToUpper = uncurry(String.prototype.toUpperCase);
  const stringIndexOf = uncurry(String.prototype.indexOf);
  const stringCodePointAt = uncurry(String.prototype.codePointAt);
  const stringFromCodePoint = String.fromCodePoint;
  const stringMatch = uncurry(String.prototype.match);
  const stringSearch = uncurry(String.prototype.search);
  const stringCharCodeAt = uncurry(String.prototype.charCodeAt);
  const numberToString = uncurry(Number.prototype.toString);
  const numberToFixed = uncurry(Number.prototype.toFixed);
  const functionToString = uncurry(Function.prototype.toString);
  const symbolToString = uncurry(Symbol.prototype.toString);
  const bigintToString = uncurry(BigInt.prototype.toString);
  const dateToISOString = uncurry(Date.prototype.toISOString);
  const regExpToString = uncurry(RegExp.prototype.toString);
  const mapForEach = uncurry(Map.prototype.forEach);
  const mapGet = uncurry(Map.prototype.get);
  const mapSet = uncurry(Map.prototype.set);
  const mapDelete = uncurry(Map.prototype.delete);
  const weakMapGet = uncurry(WeakMap.prototype.get);
  const weakMapHas = uncurry(WeakMap.prototype.has);
  const weakMapSet = uncurry(WeakMap.prototype.set);

  // The first line that this runtime has put before the frames of a stack, by its error. It is
  // not a frame, and what it says can look like one.
  const stackHeads = new WeakMap();
  // The errors that the program made, whose messages are its own even where the engine has the same words.
  const programErrors = new WeakMap();
  // The engine leaves that line out: the stack of an error is only its frames. In Node it opens
  // with the name and the message, which is what a program that prints error.stack is after, so
  // each class of errors is put behind a function that adds them. An error the engine throws
  // itself does not come through here and has only its frames.
  const errorTextOf = uncurry(Error.prototype.toString);
  const reflectConstruct = Reflect.construct;
  const errorClasses = [];
  function openStack(error, name) {
    let stack = error.stack;
    if (typeof stack !== "string") return error;
    // The frames of the function that made the error, which is the first that is not a built-in, are not the program's.
    let end = 0;
    for (let native = true; native; ) {
      const next = stringIndexOf(stack, "\n", end);
      const frame = stringSlice(stack, end, next === -1 ? stack.length : next);
      native = next !== -1 && stringIndexOf(frame, "(native)") !== -1;
      end = next === -1 ? stack.length : next + 1;
    }
    let to = stack.length;
    if (to > end && stack[to - 1] === "\n") to--;
    let head = name;
    try {
      head = errorTextOf(error);
    } catch (ignored) {
      // The name of a class can be a getter that wants more than what is there yet.
    }
    head += "\n";
    stack = stringSlice(stack, end, to);
    weakMapSet(stackHeads, error, head);
    const place = stringIndexOf(stack, "(" + FILE + ":");
    if (place !== -1 && place < stringIndexOf(stack + "\n", "\n")) weakMapSet(programErrors, error, true);
    error.stack = head + stack;
    return error;
  }
  function wrapErrorClass(name) {
    const Native = globalThis[name];
    const Wrapped = {
      [name]: function () {
        return openStack(new.target === undefined ? reflectApply(Native, undefined, arguments) : reflectConstruct(Native, arguments, new.target), name);
      },
    }[name];
    nativeDefineOwn(Wrapped, "length", { value: Native.length, configurable: true });
    nativeDefineOwn(Wrapped, "prototype", { value: Native.prototype, writable: false, enumerable: false, configurable: false });
    nativeDefineOwn(Native.prototype, "constructor", { value: Wrapped, writable: true, enumerable: false, configurable: true });
    nativeDefineOwn(globalThis, name, { value: Wrapped, writable: true, enumerable: false, configurable: true });
    if (name !== "Error") setPrototypeOf(Wrapped, errorClasses[0]);
    errorClasses[errorClasses.length] = Wrapped;
  }
  wrapErrorClass("Error");
  wrapErrorClass("AggregateError");
  wrapErrorClass("EvalError");
  wrapErrorClass("RangeError");
  wrapErrorClass("ReferenceError");
  wrapErrorClass("SyntaxError");
  wrapErrorClass("TypeError");
  wrapErrorClass("URIError");
  const NativeError = Error;
  const NativeTypeError = TypeError;
  const NativeSyntaxError = SyntaxError;

  const setForEach = uncurry(Set.prototype.forEach);
  const mapSize = uncurry(getOwnPropertyDescriptor(Map.prototype, "size").get);
  const setSize = uncurry(getOwnPropertyDescriptor(Set.prototype, "size").get);
  const errorPrototype = Error.prototype;
  const arrayBufferPrototype = ArrayBuffer.prototype;
  const dataViewPrototype = DataView.prototype;
  const mapIteratorPrototype = getPrototypeOf(new Map().keys());
  const setIteratorPrototype = getPrototypeOf(new Set().values());
  const iteratorPrototype = getPrototypeOf(getPrototypeOf([][Symbol.iterator]()));
  const mapEntries = uncurry(Map.prototype.entries);
  const setValues = uncurry(Set.prototype.values);
  const mapIteratorNext = uncurry(mapIteratorPrototype.next);
  const setIteratorNext = uncurry(setIteratorPrototype.next);
  const TypedArray = getPrototypeOf(Uint8Array);
  const typedArrayLength = uncurry(getOwnPropertyDescriptor(TypedArray.prototype, "length").get);
  const typedArrayByteLength = uncurry(getOwnPropertyDescriptor(TypedArray.prototype, "byteLength").get);
  const typedArrayByteOffset = uncurry(getOwnPropertyDescriptor(TypedArray.prototype, "byteOffset").get);
  const typedArrayBuffer = uncurry(getOwnPropertyDescriptor(TypedArray.prototype, "buffer").get);
  const arrayBufferLength = uncurry(getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength").get);
  const arrayBufferDetached = uncurry(getOwnPropertyDescriptor(ArrayBuffer.prototype, "detached").get);
  const sharedArrayBufferLength = uncurry(getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength").get);
  const dataViewLength = uncurry(getOwnPropertyDescriptor(DataView.prototype, "byteLength").get);
  const dataViewOffset = uncurry(getOwnPropertyDescriptor(DataView.prototype, "byteOffset").get);
  const dataViewBuffer = uncurry(getOwnPropertyDescriptor(DataView.prototype, "buffer").get);
  const NativeUint8Array = Uint8Array;
  const NativeArrayBuffer = ArrayBuffer;
  const NativeRegExp = RegExp;
  const regExpPrototype = RegExp.prototype;
  const regExpSourceOf = uncurry(getOwnPropertyDescriptor(RegExp.prototype, "source").get);
  const numberValueOf = uncurry(Number.prototype.valueOf);
  const stringValueOf = uncurry(String.prototype.valueOf);
  const booleanValueOf = uncurry(Boolean.prototype.valueOf);
  const bigintValueOf = uncurry(BigInt.prototype.valueOf);
  const symbolValueOf = uncurry(Symbol.prototype.valueOf);
  const inspectCustomSymbol = Symbol.for("nodejs.util.inspect.custom");

  // The tag of an object whose prototype was taken away is only Object, though
  // what it is still shows in its internal slots: each of these throws for
  // anything else.
  const mapSizeOf = uncurry(getOwnPropertyDescriptor(Map.prototype, "size").get);
  const setSizeOf = uncurry(getOwnPropertyDescriptor(Set.prototype, "size").get);
  const dateTimeOf = uncurry(Date.prototype.getTime);
  const typedArrayNameOf = uncurry(getOwnPropertyDescriptor(getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag).get);

  const TYPED_ARRAYS = [
    "Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array", "Uint16Array",
    "Int32Array", "Uint32Array", "Float16Array", "Float32Array", "Float64Array",
    "BigInt64Array", "BigUint64Array",
  ];

  // What the internal slots of a value say it is, for the tags that name one.
  // A program can give any object a tag, so the tag alone is not trusted: each
  // of these reads a slot and throws for anything else. The prototypes of the
  // wrappers have the slots and are not counted, as Node does not count them.
  const knownTags = new Map();
  const knownNames = ["Object", "Map", "Set", "WeakMap", "WeakSet", "Promise", "Array", "Function", "Error", "Arguments",
    "Number", "String", "Boolean", "BigInt", "Symbol", "ArrayBuffer", "SharedArrayBuffer", "DataView"].concat(TYPED_ARRAYS);
  for (let i = 0; i < knownNames.length; i++) mapSet(knownTags, "[object " + knownNames[i] + "]", true);
  const numberPrototype = Number.prototype;
  const stringPrototype = String.prototype;
  const booleanPrototype = Boolean.prototype;
  const weakSetHas = uncurry(WeakSet.prototype.has);
  const isPrototypeOfObject = uncurry(Object.prototype.isPrototypeOf);
  const reflectOwnKeys = Reflect.ownKeys;
  const brandProbe = {};

  function hasSlotsOf(value, tag) {
    try {
      switch (tag) {
        case "[object Map]": mapSizeOf(value); return true;
        case "[object Set]": setSizeOf(value); return true;
        case "[object WeakMap]": weakMapHas(value, brandProbe); return true;
        case "[object WeakSet]": weakSetHas(value, brandProbe); return true;
        case "[object Date]": dateTimeOf(value); return true;
        case "[object RegExp]": regExpSourceOf(value); return value !== regExpPrototype;
        case "[object Error]": return isPrototypeOfObject(errorPrototype, value);
        case "[object Number]": numberValueOf(value); return value !== numberPrototype;
        case "[object String]": stringValueOf(value); return value !== stringPrototype;
        case "[object Boolean]": booleanValueOf(value); return value !== booleanPrototype;
        case "[object BigInt]": bigintValueOf(value); return true;
        case "[object Symbol]": symbolValueOf(value); return true;
        case "[object ArrayBuffer]": arrayBufferLength(value); return true;
        case "[object SharedArrayBuffer]": sharedArrayBufferLength(value); return true;
        case "[object DataView]": dataViewBuffer(value); return true;
        case "[object Promise]": {
          // The host reports a value that is not a promise as settled with itself.
          const settled = promiseState(value);
          return !(settled[0] === "fulfilled" && settled[1] === value);
        }
      }
      for (let i = 0; i < TYPED_ARRAYS.length; i++) {
        if (tag === "[object " + TYPED_ARRAYS[i] + "]") return typedArrayNameOf(value) === TYPED_ARRAYS[i];
      }
    } catch (ignored) {
      return false;
    }
    return true;
  }

  // The tag an object is treated as having: the one it reports when its slots
  // back it up, and Object otherwise. An object without a prototype that is a
  // collection, a date or a typed array does not report its tag, so those are
  // looked for too.
  function kindOf(value, tag) {
    if (tag === "[object Object]") {
      if (getPrototypeOf(value) !== null) return tag;
      if (hasSlotsOf(value, "[object Map]")) return "[object Map]";
      if (hasSlotsOf(value, "[object Set]")) return "[object Set]";
      if (hasSlotsOf(value, "[object Date]")) return "[object Date]";
      const typed = typedArrayNameOf(value);
      return typed === undefined ? tag : "[object " + typed + "]";
    }
    if (hasSlotsOf(value, tag)) return tag;
    // An error whose prototype was removed still reports its class, which no tag of the program can fake without being an own property.
    if (tag === "[object Error]" && getPrototypeOf(value) === null && getOwnPropertyDescriptor(value, Symbol.toStringTag) === undefined) return tag;
    return "[object Object]";
  }
  const ELEMENT_BYTES = {
    Int8Array: 1, Uint8Array: 1, Uint8ClampedArray: 1, Int16Array: 2, Uint16Array: 2,
    Int32Array: 4, Uint32Array: 4, Float16Array: 2, Float32Array: 4, Float64Array: 8, BigInt64Array: 8, BigUint64Array: 8,
  };

  let logCount = 0;
  let logsCutShort = false;
  let groupIndent = "";
  // The depth of the object whose entries were started on last, which is how
  // deep what is being laid out goes (an empty object has no entries to start).
  let currentDepth = 0;
  // The column the value being formatted starts at, as Node counts it under compact true:
  // three more for an object's property, two more for an array item or a map or set entry.
  let indentLevel = 0;
  // Node's own count of the indentation, two more for every level whatever the kind, which
  // decides where a long string with line breaks is cut into lines.
  let stringIndent = 0;

  function enter(depth) {
    const before = currentDepth;
    currentDepth = depth;
    return before;
  }

  function spaces(depth) {
    let out = "";
    for (let i = 0; i < depth; i++) out += "  ";
    return out;
  }

  // The first `end` characters, without half of a surrogate pair at the end.
  function head(text, end) {
    const last = end > 0 ? stringCharCodeAt(text, end - 1) : 0;
    return stringSlice(text, 0, last >= 0xd800 && last <= 0xdbff ? end - 1 : end);
  }

  function cut(text, limit, state) {
    if (text.length <= limit) return text;
    state.cut = true;
    return head(text, limit > 3 ? limit - 3 : 0) + "...";
  }

  function hexByte(code) {
    return (code < 16 ? "0" : "") + numberToString(code, 16);
  }

  // Text leaves the guest as a C string. A NUL character would end it there, so
  // "a\0b" came back as "a", and a lone surrogate has no UTF-8 form and came
  // back as three replacement characters. Control characters other than tab,
  // newline and carriage return are shown as \xNN, since Telegram would not.
  function visible(text) {
    let out = "";
    let from = 0;
    for (let i = 0; i < text.length; i++) {
      const c = stringCharCodeAt(text, i);
      if (c >= 32 && c < 127) continue;

      let replacement;
      if (c < 32) {
        if (c === 9 || c === 10 || c === 13) continue;
        replacement = "\\x" + hexByte(c);
      } else if (c >= 127 && c <= 0x9f) {
        replacement = "\\x" + hexByte(c);
      } else if (c >= 0xd800 && c <= 0xdfff) {
        if (c <= 0xdbff && i + 1 < text.length) {
          const next = stringCharCodeAt(text, i + 1);
          if (next >= 0xdc00 && next <= 0xdfff) {
            i++;
            continue;
          }
        }
        replacement = "�";
      } else {
        continue;
      }
      out += stringSlice(text, from, i) + replacement;
      from = i + 1;
    }
    return from === 0 ? text : out + stringSlice(text, from);
  }

  // Shortens text that is too long, then makes what is left safe to hand over.
  // Looking at the first `limit` characters only keeps a huge string cheap.
  function bound(text, limit, state) {
    const clipped = text.length > limit;
    let out = visible(clipped ? head(text, limit) : text);
    if (clipped || out.length > limit) {
      state.cut = true;
      out = head(out, limit > 3 ? limit - 3 : 0) + "...";
    }
    return out;
  }

  function isIdentifier(key) {
    if (key.length === 0) return false;
    for (let i = 0; i < key.length; i++) {
      const c = key[i];
      const letter = (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || c === "_";
      const digit = c >= "0" && c <= "9";
      if (!(letter || (digit && i > 0))) return false;
    }
    return true;
  }

  // A string wider than the line is cut after each line break into quoted lines joined with +,
  // as Node writes it, unless compact is true. Text that is cut short anyway is left whole.
  function quoteLong(text, state) {
    if (compactLevel === true || text.length > 1000 || (maxStringLength >= 0 && text.length > maxStringLength)) return quote(text, state);
    const join = " +\n" + blanks(stringIndent + 2);
    let out = "";
    let from = 0;
    for (;;) {
      const at = stringIndexOf(text, "\n", from);
      const end = at === -1 || at === text.length - 1 ? text.length : at + 1;
      out += (from === 0 ? "" : join) + quote(stringSlice(text, from, end), state);
      if (end === text.length) return out;
      from = end;
    }
  }

  function quote(text, state) {
    let source = text;
    let clipped = false;
    let trailer = "";
    if (maxStringLength >= 0 && source.length > maxStringLength) {
      const rest = source.length - maxStringLength;
      trailer = "... " + rest + " more character" + (rest > 1 ? "s" : "");
      source = stringSlice(source, 0, maxStringLength);
    } else if (maxStringLength < 0 && source.length > 1000) {
      source = head(source, 1000);
      clipped = true;
      state.cut = true;
    }

    let mark = "'";
    if (stringIndexOf(source, "'") !== -1) {
      if (stringIndexOf(source, '"') === -1) mark = '"';
      else if (stringIndexOf(source, "`") === -1) mark = "`";
    }

    return mark + escapeBody(source, mark) + mark + (clipped ? "..." : trailer);
  }

  // The characters of a quoted text, with the quote mark, a backslash and
  // control characters escaped the way Node writes them.
  function escapeBody(source, mark) {
    let out = "";
    // Text is copied in runs, from the end of the last escape to the next one.
    let from = 0;
    for (let i = 0; i < source.length; i++) {
      const c = source[i];
      if (c >= " " && c < "\x7f" && c !== mark && c !== "\\") continue;

      let escaped;
      if (c === mark || c === "\\") escaped = "\\" + c;
      else if (c === "\n") escaped = "\\n";
      else if (c === "\r") escaped = "\\r";
      else if (c === "\t") escaped = "\\t";
      else if (c === "\b") escaped = "\\b";
      else if (c === "\f") escaped = "\\f";
      else if (c < " " || (c >= "\x7f" && c <= "\x9f")) escaped = "\\x" + (stringCharCodeAt(c, 0) < 16 ? "0" : "") + stringToUpper(numberToString(stringCharCodeAt(c, 0), 16));
      else if (c >= "\ud800" && c <= "\udfff") {
        // A pair stays whole; a half has no UTF-8 form, so Node writes its code unit.
        const code = stringCharCodeAt(c, 0);
        const next = i + 1 < source.length ? stringCharCodeAt(source, i + 1) : 0;
        if (code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
          i++;
          continue;
        }
        escaped = "\\u" + numberToString(code, 16);
      } else continue;

      out += stringSlice(source, from, i) + escaped;
      from = i + 1;
    }
    return from === 0 ? source : out + stringSlice(source, from);
  }

  function groupDigits(digits) {
    const start = digits[0] === "-" ? 1 : 0;
    let i = digits.length;
    let grouped = "";
    for (; i >= start + 4; i -= 3) grouped = "_" + stringSlice(digits, i - 3, i) + grouped;
    return i === digits.length ? digits : stringSlice(digits, 0, i) + grouped;
  }

  function formatNumber(n) {
    if (n === 0 && 1 / n < 0) return "-0";
    const text = toText(n);
    if (!separateDigits || n !== n || n === Infinity || n === -Infinity || stringIndexOf(text, "e") !== -1) return text;
    const dot = stringIndexOf(text, ".");
    if (dot === -1) return groupDigits(text);
    const fraction = stringSlice(text, dot + 1);
    let i = 0;
    let grouped = "";
    for (; i < fraction.length - 3; i += 3) grouped += stringSlice(fraction, i, i + 3) + "_";
    return groupDigits(stringSlice(text, 0, dot)) + "." + (i === 0 ? fraction : grouped + stringSlice(fraction, i));
  }

  // The name of the constructor an object is an instance of, found along its
  // prototype chain: the first named constructor that the object is an instance
  // of, so the prototype of a class is not named after its own class.
  // The built-in prototypes are named without reading their constructor property, which a
  // program may have replaced, as Node names them.
  const wellKnownPrototypes = new Map();
  const wellKnownClasses = [Array, ArrayBuffer, Function, Map, Set, Object, RegExp, Date, DataView, Error, AggregateError, RangeError, TypeError, Boolean, Number, String, Promise, WeakMap, WeakSet, getPrototypeOf(Uint8Array)];
  const wellKnownNames = ["Array", "ArrayBuffer", "Function", "Map", "Set", "Object", "RegExp", "Date", "DataView", "Error", "AggregateError", "RangeError", "TypeError", "Boolean", "Number", "String", "Promise", "WeakMap", "WeakSet", "TypedArray"];
  for (let i = 0; i < wellKnownClasses.length; i++) mapSet(wellKnownPrototypes, wellKnownClasses[i].prototype, wellKnownNames[i]);

  function constructorName(value) {
    let proto = value;
    for (let hops = 0; hops < 20 && proto !== null; hops++) {
      const known = mapGet(wellKnownPrototypes, proto);
      if (known !== undefined && isPrototypeOfObject(proto, value)) return known;
      const descriptor = getOwnPropertyDescriptor(proto, "constructor");
      if (descriptor && typeof descriptor.value === "function") {
        const nameDescriptor = getOwnPropertyDescriptor(descriptor.value, "name");
        if (nameDescriptor && typeof nameDescriptor.value === "string" && nameDescriptor.value && isInstanceOf(value, descriptor.value)) {
          return stringSlice(nameDescriptor.value, 0, 100);
        }
      }
      proto = getPrototypeOf(proto);
    }
    return null;
  }

  function isInstanceOf(value, Class) {
    try {
      return Class.prototype !== undefined && isPrototypeOfObject(Class.prototype, value);
    } catch (ignored) {
      return false;
    }
  }

  // What Node shows for the first prototype of an object whose chain has no constructor.
  function describeBareChain(proto) {
    const next = getPrototypeOf(proto);
    if (next !== null) return chainName(proto) + " <" + describeBareChain(next) + ">";
    const tag = tagOf(proto);
    const label = "[" + nullPrototypeName(proto) + ": null prototype]" + (tag !== "" ? " [" + tag + "]" : "");
    if (getKeys(proto).length > 0) return label;
    const symbols = getOwnPropertySymbols(proto);
    for (let i = 0; i < symbols.length; i++) {
      if (isEnumerable(proto, symbols[i])) return label;
    }
    return label + " {}";
  }

  // What such an object is called: the first Symbol.toStringTag along its chain, when
  // that is a string held as a value, as Node reads it.
  function chainName(value) {
    let holder = value;
    while (holder !== null && !hasOwn(holder, symbolToStringTag)) holder = getPrototypeOf(holder);
    const tag = holder === null ? undefined : getOwnPropertyDescriptor(holder, symbolToStringTag).value;
    return typeof tag === "string" ? tag : "Object";
  }

  // The kind of a boxed primitive, with the class that stands in for it when that is another one.
  // The tag of a boxed primitive follows its brackets, as in [Number: 1] [Tag].
  function boxedTag(value) {
    const named = tagOf(value);
    return named !== "" && named !== constructorName(value) ? " [" + named + "]" : "";
  }

  function boxedName(kind, value) {
    const name = constructorName(value);
    return name === kind ? kind : name === null ? kind + " (null prototype)" : kind + " (" + name + ")";
  }

  // The name a prefix gives an object without a prototype: its own tag when it
  // has one, as V8 names it, and Object otherwise.
  function nullPrototypeName(value) {
    const descriptor = getOwnPropertyDescriptor(value, Symbol.toStringTag);
    return descriptor !== undefined && descriptor.enumerable && typeof descriptor.value === "string" ? descriptor.value : "Object";
  }

  // Node tells a class from a function by its source. The head of a class has no
  // parenthesis before its body, unless it matches a plain head once comments are
  // taken out, so `class A extends (B) {}` and `class A extends f() {}` are functions.
  const classHeadRegExp = /^(\s+[^(]*?)\s*{/;
  const commentRegExp = /(\/\/.*?\n)|(\/\*(.|\n)*?\*\/)/g;
  // test calls whatever exec the program left on RegExp.prototype, so it is exec itself that is called here.
  const regExpTest = (pattern, text) => regExpExec(pattern, text) !== null;
  const stringReplace = uncurry(String.prototype.replace);

  function isClassSource(source) {
    if (!startsWith(source, "class") || !endsWith(source, "}")) return false;
    const head = stringSlice(source, 5, source.length - 1);
    const bracket = stringIndexOf(head, "{");
    if (bracket === -1) return false;
    if (stringIndexOf(stringSlice(head, 0, bracket), "(") === -1) return true;
    return regExpTest(classHeadRegExp, stringReplace(head, commentRegExp, ""));
  }

  // A function's name as Node shows it: a string as it is, a symbol as its
  // description, and a number, boolean, bigint, null or undefined as it reads.
  // Anything else is no name, and an empty name is anonymous.
  function functionNameText(value) {
    if (typeof value === "string") return stringSlice(value, 0, 100);
    if (typeof value === "symbol") return stringSlice(symbolToString(value), 0, 100);
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint" || value === null || value === undefined) {
      return toText(value);
    }
    return "";
  }

  function formatFunction(fn) {
    const nameDescriptor = getOwnPropertyDescriptor(fn, "name");
    const name = nameDescriptor === undefined ? "" : functionNameText(nameDescriptor.value);
    const constructor = constructorName(fn);

    if (isClassSource(functionToString(fn))) {
      const parent = getPrototypeOf(fn);
      let extended = "";
      if (constructor === null) {
        extended = " extends [null prototype]";
      } else if (typeof parent === "function" && parent !== functionPrototype) {
        const parentName = getOwnPropertyDescriptor(parent, "name");
        if (parentName && typeof parentName.value === "string" && parentName.value) {
          extended = " extends " + stringSlice(parentName.value, 0, 100);
        }
      }
      const named = tagOf(fn);
      const tagged = named !== "" && named !== constructor ? " [" + named + "]" : "";
      return "[class " + (name || "(anonymous)") + tagged + extended + "]";
    }

    let tag;
    try {
      tag = objectToString(fn);
    } catch (ignored) {
      tag = "[object Function]";
    }
    const kind = tag === "[object AsyncFunction]" ? "AsyncFunction"
      : tag === "[object GeneratorFunction]" ? "GeneratorFunction"
      : tag === "[object AsyncGeneratorFunction]" ? "AsyncGeneratorFunction"
      : "Function";
    let text = "[" + kind + (constructor === null ? " (null prototype)" : "") + (name ? ": " + name : " (anonymous)") + "]";
    // A function whose constructor is not its kind names that constructor after it.
    if (constructor !== null && constructor !== kind) text += " " + constructor;
    const named = tagOf(fn);
    if (named !== "" && named !== constructor) text += " [" + named + "]";
    return text;
  }

  function startsWith(text, prefix) {
    return stringSlice(text, 0, prefix.length) === prefix;
  }

  function endsWith(text, suffix) {
    return text.length >= suffix.length && stringSlice(text, text.length - suffix.length) === suffix;
  }

  // The engine words a few of its errors differently from V8, and what V8 says
  // is what programs and the people reading their output know. Only the messages
  // that cannot be anything else are changed.
  let nodeWordingOf;
  function nodeWording(name, message) {
    if (nodeWordingOf === undefined) nodeWordingOf = evalExtra("nodewording")(startsWith, endsWith, stringSlice);
    return nodeWordingOf(name, message);
  }

  // Whether prototype is somewhere on the chain of value, found without running anything of the program's.
  function inherits(value, prototype) {
    let proto = value;
    for (let hops = 0; hops < 100; hops++) {
      proto = getPrototypeOf(proto);
      if (proto === null) return false;
      if (proto === prototype) return true;
    }
    return false;
  }

  // The code the engine is running, given by the host before each reading of it, so
  // that the columns of a stack can be read back to the text they point at. The clock
  // of the program starts there: this runtime may have been built hours before.
  let sourceText = "";
  function setSource(code) {
    sourceText = code;
    clockStart = dateNow();
    performance.timeOrigin = clockStart;
  }

  // The names that Node gives an error from the code it was thrown from are in an extra,
  // which is loaded for the errors that take one.
  let codeWording;
  const regExpExec = uncurry(RegExp.prototype.exec);
  const toCharacters = Array.from;
  // Node prints a copy that structuredClone made with the header of the original's stack, so
  // it keeps the name the original had there, by its copy.
  const clonedNames = new WeakMap();
  // The stack of an error from its first frame on, as the engine writes it.
  function framesOf(error) {
    const stack = error.stack;
    if (typeof stack !== "string") return "";
    const head = weakMapGet(stackHeads, error);
    return head !== undefined && startsWith(stack, head) ? stringSlice(stack, head.length) : stack;
  }

  // The first frame of an error's stack: "    at max (native)" for an error a built-in threw.
  function firstFrame(error) {
    const stack = framesOf(error);
    const end = stringIndexOf(stack, "\n");
    return end === -1 ? stack : stringSlice(stack, 0, end);
  }

  // The name of the function the first frame is in, which is the constructor for the errors
  // that complain about a call without new.
  function firstFrameName(error) {
    const frame = firstFrame(error);
    const from = stringIndexOf(frame, "at ") + 3;
    const to = stringIndexOf(frame, " (", from);
    const named = from >= 3 && to !== -1 ? stringSlice(frame, from, to) : "";
    return named === "<anonymous>" ? "" : named;
  }

  // The messages of the engine that the code of the program says more about, with the name of the error each has.
  const CODE_WORDED = {
    __proto__: null,
    "not a function": "TypeError",
    "not a constructor": "TypeError",
    "value is not iterable": "TypeError",
    "cannot convert to object": "TypeError",
    "null or undefined are forbidden": "TypeError",
    "invalid 'in' operand": "TypeError",
    "invalid 'instanceof' right operand": "TypeError",
    "operand 'prototype' property is not an object": "TypeError",
    "parent class must be constructor": "TypeError",
    "parent prototype must be an object or null": "TypeError",
    "cannot read property of undefined": "TypeError",
    "cannot read property of null": "TypeError",
    "invalid brand on object": "TypeError",
    "object is not extensible": "TypeError",
    "no setter for property": "TypeError",
    "could not delete property": "TypeError",
    "not an object": "TypeError",
    "not a prototype": "TypeError",
    "invalid getter": "TypeError",
    "invalid setter": "TypeError",
    "property is not configurable": "TypeError",
    "invalid code point": "RangeError",
    "expecting ')'": "SyntaxError",
    "extraneous characters at the end": "SyntaxError",
    "invalid group": "SyntaxError",
    "invalid group name": "SyntaxError",
    "duplicate group name": "SyntaxError",
    "nothing to repeat": "SyntaxError",
    "invalid repetition count": "SyntaxError",
    "invalid class range": "SyntaxError",
    "unexpected end": "SyntaxError",
    "invalid regular expression flags": "SyntaxError",
    "must be positive": "RangeError",
    "invalid array index": "RangeError",
    "invalid length": "RangeError",
    "invalid offset": "RangeError",
    "invalid byteOffset": "RangeError",
  };
  function isCodeWorded(message) {
    return endsWith(message, " is not a constructor") || endsWith(message, " object expected") || startsWith(message, "cannot read property 'Symbol.iterator' of ") || endsWith(message, "' is read-only") || (startsWith(message, "private class field '") && endsWith(message, "' does not exist"));
  }

  function wordingOf(error, name, message) {
    if (weakMapHas(programErrors, error)) return message;
    // A program that throws these words itself has its own function in the first frame.
    if (name === "TypeError" && (message === "must be called with new" || message === "class constructors must be invoked with 'new'")) {
      const native = stringIndexOf(firstFrame(error), "(native)") !== -1;
      const constructor = firstFrameName(error);
      if (message === "must be called with new" && native) return constructor === "Promise" ? "Promise constructor cannot be invoked without 'new'" : "Constructor " + constructor + " requires 'new'";
      if (message !== "must be called with new" && !native) return constructor === "" ? "Class constructors cannot be invoked without 'new'" : "Class constructor " + constructor + " cannot be invoked without 'new'";
    }
    // A string looked for in a string, and a regular expression given for it.
    if (name === "TypeError" && message === "regexp not supported") {
      const method = firstFrameName(error);
      if (method === "startsWith" || method === "endsWith" || method === "includes") return "First argument to String.prototype." + method + " must not be a regular expression";
    }
    // The method that wants a global expression is the function in the first frame.
    if (name === "TypeError" && message === "regexp must have the 'g' flag") {
      const method = firstFrameName(error);
      if (method === "replaceAll" || method === "matchAll") return "String.prototype." + method + " called with a non-global RegExp argument";
    }
    // A view reading or writing past its end, and a buffer given a length it cannot have: the built-in in the first frame says which.
    if (name === "RangeError" && stringIndexOf(firstFrame(error), "(native)") !== -1) {
      const method = firstFrameName(error);
      if ((message === "out of bound" || message === "invalid array index") && (startsWith(method, "get") || startsWith(method, "set"))) return "Offset is outside the bounds of the DataView";
      if (message === "invalid array index" && method === "ArrayBuffer") return "Invalid array buffer length";
      if (method === "with" && startsWith(message, "invalid array index: ")) return "Invalid index : " + stringSlice(message, "invalid array index: ".length);
    }
    // A method of Symbol.prototype called on a value that is not a symbol says which method it was.
    if (name === "TypeError" && message === "not a symbol" && stringIndexOf(firstFrame(error), "(native)") !== -1) {
      const method = firstFrameName(error);
      if (method === "toString" || method === "valueOf") return "Symbol.prototype." + method + " requires that 'this' be a Symbol";
      if (method === "get description") return "Symbol.prototype.description requires that 'this' be a Symbol";
    }
    // Built-ins whose message the engine words differently from V8, named by the built-in in the first frame.
    if ((message === "not an object" || message === "empty iterator" || message === "bad normalization form" || message === "invalid target" || message === "argument must be a function" || message === "held value cannot be the target") && stringIndexOf(firstFrame(error), "(native)") !== -1) {
      const method = firstFrameName(error);
      if (message === "not an object" && method === "withResolvers") return "Promise.withResolvers called on non-object";
      if (message === "empty iterator" && method === "reduce") return "Reduce of a done iterator with no initial value";
      if (message === "invalid target" && method === "WeakRef") return "WeakRef: invalid target";
      if (message === "argument must be a function" && method === "FinalizationRegistry") return "FinalizationRegistry: cleanup must be callable";
      if (message === "held value cannot be the target" && method === "register") return "FinalizationRegistry.prototype.register: target and holdings must not be same";
      if (message === "bad normalization form" && method === "normalize") return "The normalization form should be one of NFC, NFD, NFKC, NFKD.";
    }
    // Constructors that cannot be called, and a typed array that cannot be frozen, named by the built-in in the first frame.
    if (name === "TypeError" && stringIndexOf(firstFrame(error), "(native)") !== -1) {
      const method = firstFrameName(error);
      if ((message === "abstract class not constructable" || message === "cannot be called") && (method === "Iterator" || method === "TypedArray")) return "Abstract class " + method + " not directly constructable";
      if (message === "constructor requires 'new'" && method === "Iterator") return "Constructor Iterator requires 'new'";
      if (message === "ArrayBuffer object expected" && method === "DataView") return "First argument to DataView constructor must be an ArrayBuffer";
      if (message === "invalid descriptor flags" && method === "freeze") return "Cannot freeze array buffer views with elements";
      if (message === "not a Date object" && stringIndexOf(" getDate getDay getFullYear getHours getMilliseconds getMinutes getMonth getSeconds getTime getTimezoneOffset getUTCDate getUTCDay getUTCFullYear getUTCHours getUTCMilliseconds getUTCMinutes getUTCMonth getUTCSeconds valueOf ", " " + method + " ") !== -1) return "this is not a Date object.";
    }
    // A Set method given a value that is not a set reads its size, and Node names the method and says the argument must be an object.
    if (name === "TypeError" && message === ".size is not a number" && stringIndexOf(firstFrame(error), "(native)") !== -1) {
      const method = firstFrameName(error);
      if (stringIndexOf(" union intersection difference symmetricDifference isSubsetOf isSupersetOf isDisjointFrom ", " " + method + " ") !== -1) return "Set.prototype." + method + " argument must be an object";
    }
    // A BigInt in arithmetic is mixed with another type; one given to a built-in that wants a number is converted.
    if (name === "TypeError" && message === "cannot convert bigint to number") {
      return stringIndexOf(firstFrame(error), "(native)") === -1 ? "Cannot mix BigInt and other types, use explicit conversions" : "Cannot convert a BigInt value to a number";
    }
    if (CODE_WORDED[message] === name || (name === "TypeError" && isCodeWorded(message))) {
      if (codeWording === undefined) codeWording = evalExtra("wording")(registerInspector, seeds, {
        file: FILE,
        frames: framesOf,
        where: whereOf,
        source: () => sourceText,
        read: indirectEval,
        global: globalThis,
        indexOf: stringIndexOf,
        slice: stringSlice,
        exec: regExpExec,
        characters: toCharacters,
        object: toObject,
        descriptor: getOwnPropertyDescriptor,
        prototypeOf: getPrototypeOf,
        isProxy: (value) => weakMapHas(proxyTargets, value),
        create: objectCreate,
        isExtensible,
        preventExtensions,
        define: (object, key, value) => defineProperty(object, key, { value, writable: true, enumerable: true, configurable: true }),
        symbolText: symbolToString,
        iterator: symbolIterator,
        // As the program itself sees a function: a built-in has no body, so an error about one
        // does not hand out the source of this runtime.
        functionText: (value) => reflectApply(functionSource, value, []),
        isArray,
        constructorName,
        keys: getKeys,
        objectToString: captured.objectProtoToString,
        errorClass: NativeError,
      });
      const named = codeWording(error, message);
      if (named !== undefined) return named;
    }
    return nodeWording(name, message);
  }

  // The codes of the errors that the sandbox makes the way Node makes them. A program's own
  // error with a code of its own is not one of them. ERR_INVALID_URL and
  // ERR_ENCODING_INVALID_ENCODED_DATA are not here: Node leaves their code out of the first line.
  const NODE_CODES = " ERR_BUFFER_OUT_OF_BOUNDS ERR_ENCODING_NOT_SUPPORTED ERR_EVENT_RECURSION ERR_ILLEGAL_CONSTRUCTOR ERR_INVALID_ARG_TYPE ERR_INVALID_ARG_VALUE ERR_INVALID_BUFFER_SIZE ERR_INVALID_THIS ERR_INVALID_TUPLE ERR_MISSING_ARGS ERR_OUT_OF_RANGE ERR_PERFORMANCE_INVALID_TIMESTAMP ERR_UNKNOWN_ENCODING ";

  function errorText(error, state) {
    let name = "Error";
    let message = "";
    // A name that is neither a string nor nullish, as text.
    let spelled;
    try {
      const n = error.name;
      if (typeof n === "string") name = stringSlice(n, 0, 100);
      else if (n === null) name = "null";
      else if (n !== undefined && typeof n !== "symbol") {
        // One that cannot be turned into text is left as Error, and the message is still read.
        try {
          spelled = stringSlice(`${n}`, 0, 100);
        } catch (ignored) {}
      }
      const original = weakMapGet(clonedNames, error);
      if (original !== undefined) name = original;
      const m = error.message;
      if (typeof m === "string") {
        message = cut(wordingOf(error, name, m), maxResultLength, state);
      } else if (m !== undefined) {
        // Node writes a message of another type as text, as in "Error: 404". One
        // that cannot be turned into text is left out.
        try {
          message = cut(`${m}`, maxResultLength, state);
        } catch (ignored) {}
      }
      if (name === "RangeError" && message === STACK_OVERFLOW && getPrototypeOf(error) === internalErrorPrototype) {
        message = "Maximum call stack size exceeded";
      } else if (spelled !== undefined) {
        // Node puts the class after such a name, as in "5 [TypeError]: x".
        const own = constructorName(error);
        name = own === null ? spelled : spelled + " [" + own + "]";
        if (spelled === "") return name + message;
      } else if (original === undefined && endsWith(name, "Error") && inherits(error, errorPrototype)) {
        // A subclass that did not name itself is shown by its class, as Node does:
        // ValidationError, or Foo [Error] when the class name does not hold the name.
        // A DOMException always names itself, and is shown as DOMException [AbortError].
        const own = constructorName(error);
        if (own !== null && own !== name && (own === "DOMException" || !hasOwn(error, "name") || n === undefined)) {
          name = stringIndexOf(own, name) !== -1 ? own : own + " [" + name + "]";
        }
      }
      // The errors Node makes itself carry their code in the first line of the stack. The ones
      // its Web API checks make, such as "Failed to execute 'getRandomValues'", get the code afterwards.
      const code = getOwnPropertyDescriptor(error, "code");
      if (code !== undefined && typeof code.value === "string" && stringIndexOf(NODE_CODES, " " + code.value + " ") !== -1 && !startsWith(message, "Failed to execute ")) name += " [" + code.value + "]";
    } catch (ignored) {}
    // An error with an empty name is its message, as in Node.
    return message && name ? name + ": " + message : message || name;
  }

  function blanks(count) {
    let out = "";
    for (let i = 0; i < count; i++) out += " ";
    return out;
  }

  function padStartTo(text, width) {
    return text.length >= width ? text : blanks(width - text.length) + text;
  }

  function padEndTo(text, width) {
    return text.length >= width ? text : text + blanks(width - text.length);
  }

  // Sets out the entries of a long array in columns, the way Node does: as
  // many as make the block roughly square, the numbers lined up on the right
  // and anything else on the left. Returns the rows, or the entries unchanged
  // when they are too uneven in length to be worth it.
  // cutAt is how many items there are when the array was cut for want of room.
  function columnize(parts, indentation, numeric, cutAt) {
    let count = parts.length;
    // The "... n more items" entry of an array cut by its length is not part of the table. After a cut
    // for want of room, neither is that entry nor any property that follows it.
    if (cutAt !== undefined) count = cutAt;
    else if (count > maxEntries) count--;

    const lengths = [];
    let total = 0;
    let longest = 0;
    for (let i = 0; i < count; i++) {
      const length = columns(parts[i]);
      lengths[i] = length;
      total += length + 2;
      if (length > longest) longest = length;
    }

    const cell = longest + 2;
    if (cell * 3 + indentation >= lineWidth || (total / cell <= 5 && longest > 6)) return parts;

    const bias = mathSqrt(cell - total / parts.length);
    const biased = mathMax(cell - 3 - bias, 1);
    const perRow = mathMin(
      mathRound(mathSqrt(2.5 * biased * count) / biased),
      mathFloor((lineWidth - indentation) / cell),
      compactLevel * 4,
      15,
    );
    if (perRow <= 1) return parts;

    const widths = [];
    for (let column = 0; column < perRow; column++) {
      let widest = 0;
      for (let i = column; i < count; i += perRow) {
        if (lengths[i] > widest) widest = lengths[i];
      }
      widths[column] = widest + 2;
    }

    const rows = [];
    for (let from = 0; from < count; from += perRow) {
      const to = mathMin(from + perRow, count);
      let row = "";
      for (let i = from; i < to - 1; i++) {
        const cellText = parts[i] + ", ";
        const room = widths[i - from] + parts[i].length - lengths[i];
        row += numeric ? padStartTo(cellText, room) : padEndTo(cellText, room);
      }
      row += numeric ? padStartTo(parts[to - 1], widths[to - 1 - from] - 2 + parts[to - 1].length - lengths[to - 1]) : parts[to - 1];
      rows[rows.length] = row;
    }
    for (let i = count; i < parts.length; i++) rows[rows.length] = parts[i];
    return rows;
  }

  // Lays out already formatted entries as Node does: on one line when they are
  // few enough for that and fit in 80 columns, otherwise one per line, with a
  // long array's entries set out in columns. `kind` is ARRAY for the lists
  // that are grouped (`numeric` when all their items are numbers) and BASE
  // when the braces follow a text of their own, as in `[Function: f] { a: 1 }`.
  // The marker in front of an object that something inside it refers back to.
  function reference(value, state) {
    const index = state.circular === undefined ? undefined : mapGet(state.circular, value);
    return index === undefined ? "" : "<ref *" + index + "> ";
  }

  // compact: true, as Node lays out: on one line while the entries fit in the line width, otherwise one
  // entry to a line, the first one after the opening brace when nothing stands in front of the brace.
  function layoutCompact(prefix, open, parts, close, depth, kind) {
    const count = parts.length;
    let total = count;
    let fits = count + count <= lineWidth;
    for (let i = 0; fits && i < count; i++) {
      total += parts[i].length;
      if (total > lineWidth) fits = false;
    }
    const base = kind === BASE ? stringSlice(prefix, 0, prefix.length - 1) : "";
    const head = kind === BASE ? (base === "" ? open : open + " " + base) : prefix + open;
    let out;
    if (fits) {
      out = head + " ";
      for (let i = 0; i < count; i++) out += (i > 0 ? ", " : "") + parts[i];
      return out + " " + close;
    }
    const inner = blanks(indentLevel + 2);
    out = base === "" && head.length === 1 ? head + " " : head + "\n" + inner;
    for (let i = 0; i < count; i++) out += (i > 0 ? ",\n" + inner : "") + parts[i];
    return out + " " + close;
  }

  function layout(prefix, open, parts, close, depth, kind, numeric, cutAt) {
    if (parts.length === 0) return prefix + open + close;
    if (sortOutput && kind !== ARRAY) sortEntries(parts);
    if (compactLevel === true) return layoutCompact(prefix, open, parts, close, depth, kind);

    const indentation = depth * 2;
    let rows = parts;
    if (kind === ARRAY && parts.length > 6 && compactLevel >= 1) rows = columnize(parts, indentation, numeric, cutAt);

    // Only an object that does not hold more than three levels of its own fits on one line.
    if (rows === parts && currentDepth - depth < compactLevel) {
      const count = parts.length;
      let used = count + indentation + prefix.length + open.length - (kind === BASE || stringIndexOf(prefix, "<ref *") === 0 ? 1 : 0) + 10;
      let fits = used + count <= lineWidth;
      // Text in front of the braces that has lines of its own, such as an error, keeps them apart.
      let multiline = kind === BASE && stringIndexOf(prefix, "\n") !== -1;
      for (let i = 0; fits && i < count; i++) {
        used += parts[i].length + 1;
        if (stringIndexOf(parts[i], "\n") !== -1) multiline = true;
      }
      if (fits && !multiline && used <= lineWidth) {
        let line = prefix + open + " ";
        for (let i = 0; i < count; i++) line += (i > 0 ? ", " : "") + parts[i];
        return line + " " + close;
      }
    }

    const inner = spaces(depth + 1);
    let out = prefix + open + "\n";
    for (let i = 0; i < rows.length; i++) {
      out += inner + rows[i] + (i < rows.length - 1 ? "," : "") + "\n";
    }
    return out + spaces(depth) + close;
  }

  function more(count, singular, plural) {
    return "... " + count + " more " + (count === 1 ? singular : plural);
  }

  // What comes before the items of a collection of a class that extends Array, Map or Set.
  function subclassPrefix(value, base, size) {
    const name = constructorName(value);
    if (name === null) return "[" + base + "(" + size + "): null prototype] ";
    // The tag is printed when it is another name than the class, as Node prints it.
    const tag = tagOf(value);
    if (tag !== "" && (tag !== name || base === "Array")) return prefixFor(name, tag, base, "(" + size + ")");
    if (name === base) return base === "Array" ? "" : base + "(" + size + ") ";
    return name + "(" + size + ") " + (base === "Array" ? "" : "[" + base + "] ");
  }

  // An accessor is shown as what it is, without running it; a data property as its value.
  function accessorText(descriptor) {
    return descriptor.get ? (descriptor.set ? "[Getter/Setter]" : "[Getter]") : "[Setter]";
  }

  // With the getters option, the getter that is asked for is run and what it returns is shown after its label.
  function runGetter(descriptor, holder, depth, state) {
    const label = accessorText(descriptor);
    const kind = descriptor.set ? "set" : "get";
    if (!descriptor.get || (runGetters !== true && runGetters !== kind)) return label;
    const outer = indentLevel;
    indentLevel = outer + 2;
    try {
      const result = reflectApply(descriptor.get, holder, []);
      if ((typeof result === "object" && result !== null) || typeof result === "function") return label + " " + nested(result, depth, state);
      return stringSlice(label, 0, -1) + ": " + nested(result, depth, state) + "]";
    } catch (thrown) {
      return stringSlice(label, 0, -1) + ": <Inspection threw (" + nested(thrown, depth, state) + ")>]";
    } finally {
      indentLevel = outer;
    }
  }

  function propertyText(descriptor, depth, state, holder) {
    if (descriptor.get || descriptor.set) return runGetters === false ? accessorText(descriptor) : runGetter(descriptor, holder, depth, state);
    return nested(descriptor.value, depth, state);
  }

  // An element of an array, read from its descriptor so that an accessor is not run.
  function elementText(array, index, depth, state) {
    const outer = indentLevel;
    indentLevel = outer + 2;
    stringIndent += 2;
    const text = propertyText(getOwnPropertyDescriptor(array, index), depth, state);
    stringIndent -= 2;
    indentLevel = outer;
    return text;
  }

  // Sorts entries by their text, as the sorted option asks. A comparator that is neither a function nor
  // undefined is refused when a sort is made, with the words V8 uses for it.
  function sortEntries(entries) {
    if (sortComparator !== undefined && typeof sortComparator !== "function") {
      const shown = isArray(sortComparator) ? "[object Array]" : typeof sortComparator === "object" ? "#<" + (constructorName(sortComparator) ?? "Object") + ">" : toText(sortComparator);
      sortRefusal = new NativeTypeError("The comparison function must be either a function or undefined: " + shown);
      throw sortRefusal;
    }
    arraySort(entries, sortComparator);
  }

  // With the sorted option, the keys an array lists after its items are sorted among themselves, as Node does.
  function sortKeys(parts, from) {
    if (!sortOutput || parts.length - from < 2) return;
    const keys = arraySplice(parts, from, parts.length - from);
    sortEntries(keys);
    for (let i = 0; i < keys.length; i++) parts[parts.length] = keys[i];
  }

  function formatArray(array, depth, state) {
    const parts = [];
    const length = array.length;
    const before = enter(depth);
    let index = 0;
    let scanned = 0;

    // An array that runs out of room keeps a tenth of the budget for its "more items" line and its bracket.
    while (index < length && parts.length < maxEntries && state.left > state.room) {
      if (hasOwn(array, index)) {
        const part = elementText(array, index, depth + 1, state);
        parts[parts.length] = part;
        state.left -= part.length;
        index++;
        continue;
      }

      let end = index;
      while (end < length && !hasOwn(array, end) && scanned < MAX_SCAN) {
        end++;
        scanned++;
      }
      if (end === index) break;
      parts[parts.length] = "<" + (end - index) + " empty item" + (end - index === 1 ? "" : "s") + ">";
      index = end;
    }

    let cutAt;
    if (index < length) {
      state.cut = true;
      if (parts.length < maxEntries) cutAt = parts.length;
      parts[parts.length] = more(length - index, "item", "items");
    }
    const items = parts.length;
    // Listing the own keys of an array makes one key for each item, so the
    // properties added to a long one are not shown, as for a typed array.
    if (length <= MAX_TYPED_KEYS) addProperties(array, parts, depth, state, length, false, true);
    sortKeys(parts, items);
    if (parts.length === 0) currentDepth = before;

    let numeric = true;
    for (let i = 0, n = parts.length > 6 ? parts.length : 0; numeric && i < n; i++) {
      const descriptor = getOwnPropertyDescriptor(array, i);
      const value = descriptor !== undefined && hasOwn(descriptor, "value") ? descriptor.value : undefined;
      numeric = typeof value === "number" || typeof value === "bigint";
    }
    return layout(reference(array, state) + subclassPrefix(array, "Array", length), "[", parts, "]", depth, ARRAY, numeric, cutAt);
  }

  function formatTypedArray(array, name, depth, state) {
    const length = typedArrayLength(array);
    const parts = [];
    const before = enter(depth);
    for (let i = 0; i < length && i < maxEntries && state.left > 0; i++) {
      const part = format(array[i], depth + 1, state);
      parts[parts.length] = part;
      state.left -= part.length;
    }
    let cutAt;
    if (length > parts.length) {
      state.cut = true;
      if (parts.length < maxEntries) cutAt = parts.length;
      parts[parts.length] = more(length - parts.length, "item", "items");
    }
    // With %o the hidden fields come after the items, as Node lists them.
    if (showHidden) {
      const buffer = typedArrayBuffer(array);
      const bufferName = isSharedBuffer(buffer) ? "SharedArrayBuffer" : "ArrayBuffer";
      const hidden = [
        "[BYTES_PER_ELEMENT]: " + ELEMENT_BYTES[name],
        "[length]: " + length,
        "[byteLength]: " + typedArrayByteLength(array),
        "[byteOffset]: " + typedArrayByteOffset(array),
        "[buffer]: " + bufferName + " { [byteLength]: " + (bufferName === "SharedArrayBuffer" ? sharedArrayBufferLength(buffer) : arrayBufferLength(buffer)) + " }",
      ];
      for (let i = 0; i < hidden.length; i++) {
        parts[parts.length] = hidden[i];
        state.left -= hidden[i].length;
      }
    }
    const items = parts.length;
    // Listing the own keys of a typed array makes one key for each item, so
    // the properties added to a long one are not shown.
    if (length <= MAX_TYPED_KEYS) addProperties(array, parts, depth, state, length, false, true);
    sortKeys(parts, items);
    if (parts.length === 0) currentDepth = before;
    let numeric = true;
    for (let i = 0; numeric && i < parts.length; i++) {
      numeric = typeof array[i] === "number" || typeof array[i] === "bigint";
    }
    const prefix = prefixFor(constructorName(array), tagOf(array) || name, name, "(" + length + ")");
    return layout(reference(array, state) + prefix, "[", parts, "]", depth, ARRAY, numeric, cutAt);
  }

  // Whether a buffer is a SharedArrayBuffer, which is told by its length getter
  // throwing for anything else. A tag set by the program does not count.
  function isSharedBuffer(buffer) {
    try {
      sharedArrayBufferLength(buffer);
      return true;
    } catch (ignored) {
      return false;
    }
  }

  // The first bytes of a buffer, then the length of it and what was added to it.
  function formatArrayBuffer(buffer, depth, state) {
    const shared = isSharedBuffer(buffer);
    if (!shared && arrayBufferDetached(buffer)) {
      const parts = ["(detached)", "[byteLength]: 0"];
      enter(depth);
      addProperties(buffer, parts, depth, state, false);
      const name = constructorName(buffer);
      const prefix = name === "ArrayBuffer" || name === null ? "ArrayBuffer " : name + " [ArrayBuffer] ";
      return layout(reference(buffer, state) + prefix, "{", parts, "}", depth);
    }
    const length = shared ? sharedArrayBufferLength(buffer) : arrayBufferLength(buffer);
    const shown = length < maxEntries ? length : maxEntries;
    const bytes = new NativeUint8Array(buffer, 0, shown);
    let hex = "";
    for (let i = 0; i < shown; i++) hex += (i > 0 ? " " : "") + hexByte(bytes[i]);
    if (length > shown) {
      state.cut = true;
      hex += " ... " + (length - shown) + " more byte" + (length - shown === 1 ? "" : "s");
    }

    const parts = ["[Uint8Contents]: <" + hex + ">", "[byteLength]: " + length];
    enter(depth);
    addProperties(buffer, parts, depth, state, false);
    const name = constructorName(buffer);
    const kind = shared ? "SharedArrayBuffer" : "ArrayBuffer";
    const prefix = name === kind || name === null ? kind + " " : name + " [" + kind + "] ";
    return layout(reference(buffer, state) + prefix, "{", parts, "}", depth);
  }

  function formatDataView(view, depth, state) {
    const viewBuffer = dataViewBuffer(view);
    const detached = !isSharedBuffer(viewBuffer) && arrayBufferDetached(viewBuffer);
    const parts = ["[byteLength]: " + (detached ? 0 : dataViewLength(view)), "[byteOffset]: " + (detached ? "undefined" : dataViewOffset(view))];
    enter(depth);
    parts[parts.length] = "[buffer]: " + format(dataViewBuffer(view), depth + 1, state);
    addProperties(view, parts, depth, state, false);
    const name = constructorName(view);
    const prefix = name === "DataView" || name === null ? "DataView " : name + " [DataView] ";
    return layout(reference(view, state) + prefix, "{", parts, "}", depth);
  }

  function formatMap(map, depth, state) {
    const size = mapSize(map);
    const parts = [];
    const before = enter(depth);
    // Entries past the room left are not read, so a large map costs no more than what is shown.
    const entries = mapEntries(map);
    const outer = indentLevel;
    indentLevel = outer + 2;
    stringIndent += 2;
    for (let step = mapIteratorNext(entries); !step.done && parts.length < maxEntries && state.left > 0; step = mapIteratorNext(entries)) {
      const part = nested(step.value[0], depth + 1, state) + " => " + nested(step.value[1], depth + 1, state);
      parts[parts.length] = part;
      state.left -= part.length;
    }
    stringIndent -= 2;
    indentLevel = outer;
    if (size > parts.length) {
      state.cut = true;
      parts[parts.length] = more(size - parts.length, "item", "items");
    }
    addProperties(map, parts, depth, state, false);
    if (parts.length === 0) currentDepth = before;
    return layout(reference(map, state) + subclassPrefix(map, "Map", size), "{", parts, "}", depth);
  }

  function formatSet(set, depth, state) {
    const size = setSize(set);
    const parts = [];
    const before = enter(depth);
    const values = setValues(set);
    const outer = indentLevel;
    indentLevel = outer + 2;
    stringIndent += 2;
    for (let step = setIteratorNext(values); !step.done && parts.length < maxEntries && state.left > 0; step = setIteratorNext(values)) {
      const part = nested(step.value, depth + 1, state);
      parts[parts.length] = part;
      state.left -= part.length;
    }
    stringIndent -= 2;
    indentLevel = outer;
    if (size > parts.length) {
      state.cut = true;
      parts[parts.length] = more(size - parts.length, "item", "items");
    }
    addProperties(set, parts, depth, state, false);
    if (parts.length === 0) currentDepth = before;
    return layout(reference(set, state) + subclassPrefix(set, "Set", size), "{", parts, "}", depth);
  }

  // Prototype -> function that lists what to show of an instance of a class the
  // extras define (URL and the like), whose state is not in visible properties.
  const inspectors = new Map();
  // The classes whose subclasses are shown the same way, such as Buffer.
  const inheritedInspectors = new Map();
  // The classes whose instances %s turns into text with their own toString, as Node
  // does for a Buffer.
  const textClasses = new Map();
  let anyInherited = false;

  // What Node prints of an instance past the depth shown: "object" is [Object], "tag"
  // is the class in brackets, "name" the class alone, "empty" the class with braces.
  const deepForms = new Map();

  function deepText(value, label) {
    const own = getPrototypeOf(value);
    for (let proto = own; proto !== null; proto = getPrototypeOf(proto)) {
      const form = mapGet(deepForms, proto);
      if (form === "object") return "[Object]";
      if (form === "name") return label;
      if (form === undefined) continue;
      if (hasEnumerableKeys(value)) return undefined;
      // An instance of a subclass is named with the class it extends, as any other object is.
      if (proto === own) return form === "tag" ? "[" + label + "]" : label + " {}";
      return form === "tag" ? cutName(value, "Object") : label + " [" + tagOf(value) + "] {}";
    }
    return undefined;
  }

  function registerInspector(Class, inspect, inherit, asText, deep) {
    if (deep) mapSet(deepForms, Class.prototype, deep);
    mapSet(inspectors, Class.prototype, inspect);
    if (inherit) {
      mapSet(inheritedInspectors, Class.prototype, inspect);
      anyInherited = true;
    }
    if (asText) mapSet(textClasses, Class.prototype, true);
  }

  function isTextClass(value) {
    if (!anyInherited) return false;
    for (let proto = getPrototypeOf(value); proto !== null; proto = getPrototypeOf(proto)) {
      if (mapGet(textClasses, proto) === true) return true;
    }
    return false;
  }

  // The inspector of an object: the one of its own class, or of a class it
  // inherits from when that one was registered for its subclasses.
  function findInspector(value) {
    // The prototype of a subclass is not an instance, and has none of what one holds.
    const made = getOwnPropertyDescriptor(value, "constructor");
    if (made !== undefined && typeof made.value === "function" && getOwnPropertyDescriptor(made.value, "prototype")?.value === value) return undefined;
    const own = getPrototypeOf(value);
    const inspect = mapGet(inspectors, own);
    if (inspect !== undefined || !anyInherited) return inspect;
    for (let proto = own; proto !== null; proto = getPrototypeOf(proto)) {
      const inherited = mapGet(inheritedInspectors, proto);
      if (inherited !== undefined) return inherited;
    }
    return undefined;
  }

  function formatInspected(inspect, name, value, depth, state) {
    const described = inspect(value);
    // What the program put on Object.prototype is not part of the description.
    setPrototypeOf(described, null);
    if (described.text !== undefined) return described.text;
    const entries = described.entries;
    const parts = [];
    const before = enter(depth);
    if (described.name !== undefined) name = described.name;
    // A URL is printed by Node's own inspect method, which starts the depth over inside it.
    const outerLimit = depthLimit;
    if (described.restart) depthLimit += depth;

    // The inspect methods of URLSearchParams show every entry, each formatted from the margin with the depth left there.
    const most = described.ownLines ? entries.length : maxEntries;
    const format = described.ownLines ? fromMargin : nested;
    for (let i = 0; i < entries.length && i < most && state.left > 0; i++) {
      const shown = format(described.list ? entries[i] : entries[i][1], depth + 1, state);
      const part = described.list
        ? shown
        : described.map
          ? format(entries[i][0], depth + 1, state) + " => " + shown
          : entries[i][0] + ": " + shown;
      parts[parts.length] = part;
      state.left -= part.length;
    }
    depthLimit = outerLimit;
    if (entries.length > parts.length) {
      state.cut = true;
      parts[parts.length] = more(entries.length - parts.length, "item", "items");
    }
    if (parts.length === 0) currentDepth = before;
    // Node leaves two spaces between the braces of an iterator with nothing left.
    if (described.list && parts.length === 0) return reference(value, state) + name + " {  }";
    const text = described.ownLines && parts.length > 0 ? ownLines(reference(value, state) + name, described, parts, depth, state) : layout(reference(value, state) + name + " ", "{", parts, "}", depth);
    // Node prints these through their own inspect method, so what they hold is not a level of the object around them.
    currentDepth = before;
    return text;
  }

  // A value as inspect formats it on its own, with what is left of the depth at `depth`.
  function fromMargin(value, depth, state) {
    const limit = depthLimit;
    const outer = indentLevel;
    const outerString = stringIndent;
    depthLimit -= depth;
    indentLevel = 0;
    stringIndent = 0;
    try {
      return nested(value, 0, state);
    } finally {
      depthLimit = limit;
      indentLevel = outer;
      stringIndent = outerString;
    }
  }

  // The layout of the inspect methods of URLSearchParams and its iterators: one line, or one entry on each with the
  // closing brace after the last. The entries of the params break when they are longer than a line together, those of
  // an iterator when an array of them would not fit on one.
  function ownLines(head, described, parts, depth, state) {
    let broken;
    if (described.list) {
      broken = stringIndexOf(fromMargin(described.entries, depth + 1, state), "\n") !== -1;
    } else {
      let length = -2;
      for (let i = 0; i < parts.length; i++) length += parts[i].length + 2;
      broken = length > lineWidth;
    }
    const gap = broken ? "\n  " : " ";
    let out = head + " {" + gap + parts[0];
    for (let i = 1; i < parts.length; i++) out += "," + gap + parts[i];
    out += " }";
    // The whole is indented to where it stands, so the inner lines of an entry get no more than that.
    return depth === 0 ? out : ownReplace(out, /\n/g, "\n" + spaces(depth));
  }

  // An index such as "0" or "12" below `limit`, which the items of an array, a
  // typed array or a String object already show. A key of the same digits that
  // is not an index, such as "4294967296", is a property like any other.
  function isIndexKey(key, limit) {
    const length = key.length;
    if (length === 0 || length > 10 || (length > 1 && stringCharCodeAt(key, 0) === 48)) return false;
    let value = 0;
    for (let i = 0; i < length; i++) {
      const c = stringCharCodeAt(key, i);
      if (c < 48 || c > 57) return false;
      value = value * 10 + (c - 48);
    }
    return value < limit;
  }

  // The text of one property: its label, then its value or accessor. The key is shown in brackets when it is hidden.
  function propertyPart(holder, object, key, isSymbol, hidden, diff, depth, state) {
    const descriptor = getOwnPropertyDescriptor(holder, key);
    const label = isSymbol ? escapeBody(symbolToString(key), "'")
      : key === "__proto__" ? "['__proto__']"
      : isIdentifier(key) ? key
      : quote(key, state);
    // An object's property is indented three places more than the object, an array's extra key two.
    const outer = indentLevel;
    indentLevel = outer + diff;
    stringIndent += 2;
    const value = propertyText(descriptor, depth + 1, state, object);
    stringIndent -= 2;
    indentLevel = outer;
    const shownLabel = hidden ? "[" + label + "]" : label;
    // Under compact true, Node takes a property value wider than the line to the line after its key,
    // indented three places more than the key. Only the properties of an object do this, not an array's.
    if (compactLevel === true && diff === 3 && value.length > lineWidth) return shownLabel + ":\n" + blanks(outer + 3) + value;
    return shownLabel + ": " + value;
  }

  // With showHidden, the data properties and accessors the prototypes of an object hold, up to three
  // layers and not past a built-in one, follow its own, as Node lists them. Methods are left out.
  function addInheritedProperties(object, parts, depth, state) {
    let current = object;
    let first;
    let from;
    while (current !== null) {
      const descriptor = getOwnPropertyDescriptor(current, "constructor");
      if (descriptor !== undefined && typeof descriptor.value === "function" && descriptor.value.name !== "" && isPrototypeOfObject(descriptor.value.prototype, object)) {
        if (first !== current || mapGet(builtInNames, descriptor.value.name) !== true) from = first || object;
        break;
      }
      current = getPrototypeOf(current);
      if (first === undefined) first = current;
    }
    if (from === undefined) return;
    // Node formats these values one level shallower than the properties of the object itself.
    depthLimit++;
    try {
      listInherited(object, from, parts, depth, state);
    } finally {
      depthLimit--;
    }
  }

  function listInherited(object, from, parts, depth, state) {
    let layer = from;
    let keys;
    let seenKeys;
    for (let level = 0; level < 3; level++) {
      if (level !== 0 || layer === object) {
        layer = getPrototypeOf(layer);
        if (layer === null) return;
        const own = getOwnPropertyDescriptor(layer, "constructor");
        if (own !== undefined && typeof own.value === "function" && mapGet(builtInNames, own.value.name) === true) return;
      }
      if (level === 0) seenKeys = new Set();
      else for (let i = 0; i < keys.length; i++) seenKeys.add(keys[i]);
      keys = reflectOwnKeys(layer);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (key === "constructor" || hasOwn(object, key) || (level !== 0 && seenKeys.has(key))) continue;
        const descriptor = getOwnPropertyDescriptor(layer, key);
        if (typeof descriptor.value === "function") continue;
        parts[parts.length] = propertyPart(layer, object, key, typeof key === "symbol", !descriptor.enumerable, 3, depth, state);
      }
    }
  }

  // Adds "key: value" for each enumerable own property to parts, and says how
  // many it left out for want of room. The indexes below `indexLimit` are
  // skipped for the objects that list their items on their own.
  function addProperties(object, parts, depth, state, indexLimit, skipErrorFields, uncapped) {
    const names = getOwnPropertyNames(object);
    const symbols = getOwnPropertySymbols(object);
    let seen = 0;
    // The indexes come first in the names, in ascending order, so a run of "0", "1", "2"... at the
    // start is passed over without checking each one: when the name at the end of the run reads as
    // its own position, every name before it is that index too.
    let afterIndexes = 0;
    if (indexLimit) {
      const run = indexLimit < names.length ? indexLimit : names.length;
      if (run > 0 && names[run - 1] === toText(run - 1)) {
        afterIndexes = run;
      } else {
        while (afterIndexes < names.length && afterIndexes < indexLimit && names[afterIndexes] === toText(afterIndexes)) afterIndexes++;
      }
    }

    for (let pass = 0; pass < 2; pass++) {
      const keys = pass === 0 ? names : symbols;
      for (let i = pass === 0 ? afterIndexes : 0; i < keys.length; i++) {
        const key = keys[i];
        const hidden = !isEnumerable(object, key);
        if (hidden && !showHidden) continue;
        if (indexLimit && pass === 0 && isIndexKey(key, indexLimit)) continue;
        if (skipErrorFields && pass === 0 && (key === "name" || key === "message" || key === "stack" || (hidden && (key === "fileName" || key === "lineNumber" || key === "columnNumber")))) continue;
        if ((parts.length >= MAX_ENTRIES && !uncapped) || state.left <= 0) {
          seen++;
          continue;
        }

        const part = propertyPart(object, object, key, pass === 1, hidden, typeof indexLimit === "number" ? 2 : 3, depth, state);
        parts[parts.length] = part;
        state.left -= part.length;
      }
    }

    if (seen > 0) {
      state.cut = true;
      parts[parts.length] = more(seen, "property", "properties");
    }
    if (showHidden && depth <= depthLimit) addInheritedProperties(object, parts, depth, state);
  }

  function formatProperties(object, prefix, depth, state) {
    const parts = [];
    const before = enter(depth);
    addProperties(object, parts, depth, state, false);
    if (parts.length === 0) currentDepth = before;
    return layout(reference(object, state) + prefix, "{", parts, "}", depth);
  }

  // Text that stands for the whole value, followed by the properties that were
  // added to it, as in `[Function: f] { calls: 2 }`.
  function withProperties(text, object, depth, state, indexLimit) {
    // A regular expression past that depth is its own text.
    if (depth > depthLimit && typeof object === "object" && hasSlotsOf(object, "[object RegExp]")) return text;
    const parts = [];
    const before = enter(depth);
    addProperties(object, parts, depth, state, indexLimit);
    if (parts.length === 0) currentDepth = before;
    // Past the depth shown, a value that has properties is only named by its constructor.
    const kind = parts.length > 0 && depth > depthLimit ? constructorName(object) : null;
    if (kind !== null) {
      currentDepth = before;
      return "[" + kind + "]";
    }
    return parts.length === 0 ? text : layout(reference(object, state) + text + " ", "{", parts, "}", depth, BASE);
  }

  // What an error holds under a key it does not list, shown as any property is: an
  // accessor as what it is, without running it.
  function heldText(error, key, depth, state) {
    return propertyText(getOwnPropertyDescriptor(error, key), depth + 1, state, error);
  }

  // Whether the errors of an error are a list. Node leaves them out otherwise, and
  // when reading them throws.
  function isList(error, key) {
    try {
      return isArray(error[key]);
    } catch (ignored) {
      return false;
    }
  }

  // An error shows as its name and message, and the properties added to it,
  // such as a code, the error that caused it or the errors an AggregateError
  // holds, follow.
  function formatError(error, depth, state) {
    let text = errorText(error, state);
    if (getPrototypeOf(error) === null) text = "[Error: null prototype]" + stringSlice(text, 5);
    const parts = [];
    const before = enter(depth);
    addProperties(error, parts, depth, state, false, true);
    // With showHidden the loop above has already listed the fields that follow.
    if (!showHidden && hasOwn(error, "cause") && !isEnumerable(error, "cause")) {
      parts[parts.length] = "[cause]: " + heldText(error, "cause", depth, state);
    }
    if (!showHidden && hasOwn(error, "errors") && !isEnumerable(error, "errors") && isList(error, "errors")) {
      parts[parts.length] = "[errors]: " + heldText(error, "errors", depth, state);
    }
    // What a SuppressedError holds.
    if (!showHidden && hasOwn(error, "error") && !isEnumerable(error, "error")) {
      parts[parts.length] = "[error]: " + heldText(error, "error", depth, state);
    }
    if (!showHidden && hasOwn(error, "suppressed") && !isEnumerable(error, "suppressed")) {
      parts[parts.length] = "[suppressed]: " + heldText(error, "suppressed", depth, state);
    }

    if (parts.length === 0) currentDepth = before;
    const kind = parts.length > 0 && depth > depthLimit ? constructorName(error) : null;
    if (kind !== null) {
      currentDepth = before;
      return "[" + kind + "]";
    }
    // Inside a container the lines after the first are indented to the depth, as Node does.
    const shown = depth === 0 ? text : "[" + text.split("\n").join("\n" + spaces(depth)) + "]";
    return parts.length === 0 ? shown : layout(reference(error, state) + shown + " ", "{", parts, "}", depth, BASE);
  }

  // A promise shows what it was settled with, or that it has not been. The
  // host reads that off it: the guest has no way to.
  function formatPromise(promise, depth, state) {
    if (depth > depthLimit) return cutName(promise, "Promise");

    const name = constructorName(promise);
    const tag = tagOf(promise);
    const prefix = tag !== "" && tag !== "Promise" && tag !== name ? prefixFor(name, tag, "Promise", "") : name === "Promise" || name === null ? "Promise " : name + " [Promise] ";
    enter(depth);
    const settled = promiseState(promise);
    let part = "<pending>";
    if (settled[0] !== "pending") {
      part = (settled[0] === "rejected" ? "<rejected> " : "") + format(settled[1], depth + 1, state);
    }
    const parts = [part];
    addProperties(promise, parts, depth, state, false);
    return layout(reference(promise, state) + prefix, "{", parts, "}", depth);
  }

  // The prefix Node puts before an object: its constructor name, then its tag when
  // the tag is another name, then the size. A null prototype is said so.
  // A tag that ends in ".Name" stands for the class Name, as Intl.Locale does.
  function namesClass(name, tag) {
    return name !== null && tag.length > name.length && stringSlice(tag, tag.length - name.length - 1) === "." + name;
  }

  function prefixFor(name, tag, fallback, size) {
    if (name === null) {
      return "[" + fallback + size + ": null prototype] " + (tag !== "" && tag !== fallback ? "[" + tag + "] " : "");
    }
    if (tag !== "" && name !== tag) return (namesClass(name, tag) ? tag + size : name + size + " [" + tag + "]") + " ";
    return name + size + " ";
  }

  // What an object past the depth limit shows in place of its items: its class, and
  // its tag when that is another name, as in [Stack], [Cache [Map]] or [Foo [Tag]].
  function cutName(value, fallback) {
    const prefix = prefixFor(constructorName(value), tagOf(value), fallback, "");
    return "[" + stringSlice(prefix, 0, prefix.length - 1) + "]";
  }

  // The tag an object shows after its name: its Symbol.toStringTag, unless the
  // program made it an own enumerable property, which is shown as a property.
  function tagOf(value) {
    try {
      const tag = value[symbolToStringTag];
      // With hidden properties shown, Node counts any property of the object as shown, not only an enumerable one.
      if (typeof tag !== "string" || (showHidden ? hasOwn(value, symbolToStringTag) : isEnumerable(value, symbolToStringTag))) return "";
      return tag;
    } catch (ignored) {
      return "";
    }
  }

  // Whether a value is a Date or a RegExp by its internal slots, which a tag
  // the program sets cannot change. The RegExp prototype is not one of them.
  // A date or a regular expression reports its own tag unless the program changed
  // it. Only those and tags nothing else reports are looked at: the checks throw
  // for anything else, and a throw is slow to make.
  function slotKindOf(value, reported) {
    if (reported !== "[object Date]" && reported !== "[object RegExp]" && mapGet(knownTags, reported) !== undefined) return "";
    try {
      dateTimeOf(value);
      return "Date";
    } catch (ignored) {}
    if (value !== regExpPrototype) {
      try {
        regExpSourceOf(value);
        return "RegExp";
      } catch (ignored) {}
    }
    return "";
  }

  function formatDate(value, depth, state) {
    let text = "Invalid Date";
    try { text = dateToISOString(value); } catch (ignored) {}
    const prefix = prefixFor(constructorName(value), tagOf(value), "Date", "");
    return withProperties(prefix === "Date " ? text : prefix + text, value, depth, state);
  }

  // A RegExp without a prototype has no source or flags to read through one, so
  // it is printed from a copy made with the same pattern and flags.
  function formatRegExp(value, depth, state) {
    const name = constructorName(value);
    const text = regExpToString(name === null ? new NativeRegExp(value) : value);
    const prefix = prefixFor(name, tagOf(value), "RegExp", "");
    return withProperties(prefix === "RegExp " ? text : prefix + text, value, depth, state);
  }

  // An empty object, array, map, set or typed array is shown as it is even past
  // the depth limit, since there is nothing in it to go down into.
  function hasEnumerableKeys(value) {
    if (getKeys(value).length !== 0) return true;
    if (showHidden && (getOwnPropertyNames(value).length !== 0 || getOwnPropertySymbols(value).length !== 0)) return true;
    const symbols = getOwnPropertySymbols(value);
    for (let i = 0; i < symbols.length; i++) {
      if (isEnumerable(value, symbols[i])) return true;
    }
    return false;
  }

  function isEmptyContainer(value, tag) {
    if (hasEnumerableKeys(value)) return false;
    if (isArray(value)) return value.length === 0;
    if (tag === "[object Map]") return mapSize(value) === 0;
    if (tag === "[object Set]") return setSize(value) === 0;
    for (let i = 0; i < TYPED_ARRAYS.length; i++) {
      if (tag === "[object " + TYPED_ARRAYS[i] + "]") return typedArrayLength(value) === 0;
    }
    return true;
  }

  function formatObject(value, depth, state) {
    // What is left to read from these cannot be seen without taking it, so only
    // the kind is shown. Its prototype tells what it is, without running a tag.
    const prototype = getPrototypeOf(value);
    // Buffers are told apart before their tag is read, since a program can make
    // reading that run its code.
    if (prototype === arrayBufferPrototype && hasSlotsOf(value, "[object ArrayBuffer]")) {
      return depth > depthLimit ? "[ArrayBuffer]" : formatArrayBuffer(value, depth, state);
    }
    if (prototype === dataViewPrototype && hasSlotsOf(value, "[object DataView]")) {
      return depth > depthLimit ? "[DataView]" : formatDataView(value, depth, state);
    }
    if (prototype === mapIteratorPrototype) return depth > depthLimit ? "[Object [Map Iterator]]" : "[Map Iterator] { <items unknown> }";
    if (prototype === setIteratorPrototype) return depth > depthLimit ? "[Object [Set Iterator]]" : "[Set Iterator] { <items unknown> }";

    let reported;
    try {
      reported = objectToString(value);
    } catch (error) {
      // Node reads the tag without letting a getter that throws stop the printing, so the slots tell what the value is.
      reported = slotKind(value);
    }
    // A tag a program put on an object does not change what the object is.
    if (mapGet(knownTags, reported) !== true && reported !== "[object Date]" && reported !== "[object RegExp]") {
      const bySlots = slotKind(value);
      if (bySlots !== "[object Object]") reported = bySlots;
      else if (hasSlotsOf(value, "[object Promise]")) reported = "[object Promise]";
      else if (hasSlotsOf(value, "[object Error]")) reported = "[object Error]";
    }
    const tag = kindOf(value, reported);

    const slot = slotKindOf(value, reported);
    if (slot === "Date") return formatDate(value, depth, state);
    if (slot === "RegExp") return formatRegExp(value, depth, state);
    if (tag === "[object Error]" || tag === "[object DOMException]") return formatError(value, depth, state);
    if (tag === "[object Number]") return withProperties("[" + boxedName("Number", value) + ": " + formatNumber(numberValueOf(value)) + "]" + boxedTag(value), value, depth, state);
    if (tag === "[object String]") {
      const text = stringValueOf(value);
      return withProperties("[" + boxedName("String", value) + ": " + quote(text, state) + "]" + boxedTag(value), value, depth, state, text.length);
    }
    if (tag === "[object Boolean]") return withProperties("[" + boxedName("Boolean", value) + ": " + booleanValueOf(value) + "]" + boxedTag(value), value, depth, state);
    if (tag === "[object BigInt]") return withProperties("[BigInt: " + bigintToString(bigintValueOf(value)) + "n]" + boxedTag(value), value, depth, state);
    if (tag === "[object Symbol]") return withProperties("[Symbol: " + symbolToString(symbolValueOf(value)) + "]", value, depth, state);
    if (tag === "[object Promise]") return formatPromise(value, depth, state);
    if (tag === "[object WeakMap]" || tag === "[object WeakSet]") {
      const kind = tag === "[object WeakMap]" ? "WeakMap" : "WeakSet";
      if (depth > depthLimit) return cutName(value, kind);
      enter(depth);
      const parts = ["<items unknown>"];
      addProperties(value, parts, depth, state, false);
      return layout(reference(value, state) + prefixFor(constructorName(value), tagOf(value), kind, ""), "{", parts, "}", depth);
    }
    if (tag === "[object ArrayBuffer]") return depth > depthLimit ? cutName(value, "ArrayBuffer") : formatArrayBuffer(value, depth, state);
    if (tag === "[object SharedArrayBuffer]" && isSharedBuffer(value)) return depth > depthLimit ? cutName(value, "SharedArrayBuffer") : formatArrayBuffer(value, depth, state);
    if (tag === "[object DataView]") return depth > depthLimit ? cutName(value, "DataView") : formatDataView(value, depth, state);

    const name = constructorName(value);
    const label = name === null ? "[" + (tag === "[object Object]" || (!isArray(value) && getOwnPropertyDescriptor(value, Symbol.toStringTag) !== undefined) ? nullPrototypeName(value) : stringSlice(tag, 8, tag.length - 1)) + ": null prototype]" : name;

    if (depth > depthLimit && customInspect) {
      const deep = deepText(value, label);
      if (deep !== undefined) return deep;
    }

    if (depth > depthLimit && !isEmptyContainer(value, tag) && !isTextClass(value)) {
      if (name === null) return isArray(value) ? "[Array: null prototype]" : label;
      return cutName(value, "Object");
    }

    // console.dir leaves the inspect method of a Buffer uncalled, as it does any other, and shows the bytes as a typed array.
    const inspect = customInspect || !isTextClass(value) ? findInspector(value) : undefined;
    if (inspect !== undefined) return formatInspected(inspect, label, value, depth, state);

    if (isArray(value)) return formatArray(value, depth, state);
    if (tag === "[object Map]") return formatMap(value, depth, state);
    if (tag === "[object Set]") return formatSet(value, depth, state);
    for (let i = 0; i < TYPED_ARRAYS.length; i++) {
      if (tag === "[object " + TYPED_ARRAYS[i] + "]") return formatTypedArray(value, TYPED_ARRAYS[i], depth, state);
    }

    // A tag the object has as an own property is shown as a property already.
    const tagName = tagOf(value);
    let prefix = (name === null ? label : name) + " ";
    if (name === null && getPrototypeOf(value) !== null) {
      const kind = slotKind(value);
      // A built-in that Object.prototype.toString no longer knows is named by what it is.
      if (kind === "[object Object]" || tag === "[object Object]") prefix = (kind === "[object Object]" ? chainName(value) : stringSlice(kind, 8, -1)) + " <" + describeBareChain(getPrototypeOf(value)) + "> ";
    }
    if (reported === "[object Arguments]" && name === "Object") prefix = "[Arguments] ";
    else if (tagName !== "" && tagName !== name) prefix = namesClass(name, tagName) ? tagName + " " : prefix + "[" + tagName + "] ";
    else if (name === "Object") prefix = "";
    return formatProperties(value, prefix, depth, state);
  }

  // The text of a value that sits inside a container. The budget the value spends
  // on its own parts is given back, because the container spends the whole text
  // once, when it adds the value to its parts; spending it at every level counts
  // nested text two or more times and cuts a log short.
  function nested(value, depth, state) {
    const left = state.left;
    const text = format(value, depth, state);
    state.left = left;
    return text;
  }

  // A failure in a custom inspector is not a formatting problem: it ends the run,
  // as it ends the console call in Node.
  function rethrowFailure(state) {
    if (state.failure !== undefined) throw state.failure.error;
  }

  function identityStylize(text) {
    return text;
  }

  // A value whose inspect.custom method (under Symbol.for) is a function is shown
  // as that method returns it: a string as it is, anything else formatted in turn.
  // The method gets the depth left, the options and an inspect function, as in Node.
  function customText(value, depth, state) {
    if (value === null || !customInspect) return undefined;
    let custom;
    try {
      custom = value[inspectCustomSymbol];
    } catch (error) {
      state.failure = { error };
      throw error;
    }
    if (typeof custom !== "function") return undefined;

    const remaining = depthLimit - depth;
    // Every option Node passes, in Node's order. 10000 is its own limit for a string.
    const options = {
      stylize: identityStylize, showHidden, depth: depthLimit, colors: false, customInspect: true, showProxy,
      maxArrayLength: maxEntries, maxStringLength: maxStringLength < 0 ? 10000 : maxStringLength, breakLength: lineWidth, compact: compactLevel,
      sorted: sortComparator !== undefined ? sortComparator : sortOutput, getters: runGetters, numericSeparator: separateDigits,
    };
    addUserOptions(options);
    // Formats on its own, from the margin, with the options asked for.
    const inspectValue = function inspect(item, asked) {
      return withOptions(asked, true, function () {
        const outer = currentDepth;
        const level = indentLevel;
        const indent = stringIndent;
        indentLevel = 0;
        stringIndent = 0;
        try {
          return format(item, 0, { left: maxLogLength, room: maxLogLength / 10, cut: false, stack: [] });
        } finally {
          currentDepth = outer;
          indentLevel = level;
          stringIndent = indent;
        }
      });
    };
    let result;
    try {
      result = reflectApply(custom, value, [remaining, options, inspectValue]);
    } catch (error) {
      state.failure = { error };
      throw error;
    }
    if (result === value) return undefined;
    if (typeof result === "string") return result.split("\n").join("\n" + spaces(depth));
    return format(result, depth, state);
  }

  // Node hands on what console.dir or inspect was given as soon as one key of it is not an option of
  // inspect's own: all of it then, as it was written.
  function addUserOptions(options) {
    if (userOptions === undefined) return;
    try {
      const keys = getKeys(userOptions);
      let unknown = false;
      for (let i = 0; i < keys.length; i++) unknown = unknown || !hasOwn(options, keys[i]);
      if (!unknown) return;
      for (let i = 0; i < keys.length; i++) options[keys[i]] = userOptions[keys[i]];
    } catch (ignored) {}
  }

  // A proxy as showProxy has it: what it stands for and what traps it, neither of which runs one.
  function formatProxy(proxy, target, depth, state) {
    if (depth > depthLimit) return "Proxy [Array]";
    const parts = [format(target, depth + 1, state), format(weakMapGet(proxyHandlers, proxy), depth + 1, state)];
    // Node decides what fits on one line as for a value one level further down.
    const deepest = currentDepth;
    currentDepth = deepest - 1;
    const text = layout("Proxy ", "[", parts, "]", depth);
    currentDepth = deepest;
    return text;
  }

  // The one entry point for turning any value into text. state.left is the
  // remaining character budget; state.cut records that something was dropped.
  function format(value, depth, state) {
    if (depth === 0) {
      state.circular = undefined;
      currentDepth = 0;
    }
    switch (typeof value) {
      case "string": return value.length > 16 && value.length > lineWidth - stringIndent - 4 ? quoteLong(value, state) : quote(value, state);
      case "number": return formatNumber(value);
      case "bigint": return (separateDigits ? groupDigits(bigintToString(value)) : bigintToString(value)) + "n";
      case "boolean": return value ? "true" : "false";
      case "undefined": return "undefined";
      case "symbol": return symbolToString(value);
    }
    if (value === null) return "null";

    if (proxiesMade) {
      // A proxy is shown as its target inside Proxy(...), as Node shows it, and none of its traps run.
      const target = weakMapGet(proxyTargets, value);
      if (target === null) return "<Revoked Proxy>";
      if (target !== undefined) return showProxy ? formatProxy(value, target, depth, state) : "Proxy(" + format(target, depth, state) + ")";
    }

    for (let i = 0; i < state.stack.length; i++) {
      if (state.stack[i] === value) {
        if (state.circular === undefined) state.circular = new NativeMap();
        let index = mapGet(state.circular, value);
        if (index === undefined) {
          index = mapSize(state.circular) + 1;
          mapSet(state.circular, value, index);
        }
        return "[Circular *" + index + "]";
      }
    }
    state.stack[state.stack.length] = value;
    try {
      const custom = customText(value, depth, state);
      if (custom !== undefined) return custom;
      if (typeof value === "function") {
        const text = formatFunction(value);
        return withProperties(text, value, depth, state);
      }
      return formatObject(value, depth, state);
    } catch (ignored) {
      rethrowFailure(state);
      return "[Unformattable object]";
    } finally {
      state.stack.length = state.stack.length - 1;
    }
  }

  function render(value, limit, raw) {
    const state = { left: limit, room: limit / 10, cut: false, stack: [] };
    const outer = indentLevel;
    const outerString = stringIndent;
    indentLevel = 0;
    stringIndent = 0;
    let text;
    try {
      text = raw && typeof value === "string" ? value : format(value, 0, state);
    } catch (ignored) {
      rethrowFailure(state);
      text = "[Unformattable value]";
    } finally {
      indentLevel = outer;
      stringIndent = outerString;
    }
    return { text: bound(text, limit, state), cut: state.cut };
  }

  // Where an error came from in the user's code, read off its stack: "line" or
  // "line:column", and "0" when the stack does not say. The column is counted in
  // code points from 1, as the engine counts it.
  function whereOf(error) {
    try {
      const stack = framesOf(error);
      const at = stringIndexOf(stack, FILE + ":");
      if (at === -1) return "0";

      const numbers = [0, 0];
      let field = 0;
      for (let i = at + FILE.length + 1; i < stack.length && i < at + FILE.length + 20; i++) {
        const c = stack[i];
        if (c === ":" && field === 0) {
          field = 1;
          continue;
        }
        if (c < "0" || c > "9") break;
        numbers[field] = numbers[field] * 10 + (stringCharCodeAt(c, 0) - 48);
      }
      if (numbers[0] === 0) return "0";

      return numbers[1] > 0 ? numbers[0] + ":" + numbers[1] : "" + numbers[0];
    } catch (ignored) {
      return "0";
    }
  }

  function isErrorLike(value) {
    try {
      if (typeof value !== "object" || value === null) return false;
      const tag = objectToString(value);
      return tag === "[object Error]" || tag === "[object DOMException]" || inherits(value, errorPrototype);
    } catch (ignored) {
      return false;
    }
  }

  function flags(resultCut) {
    return (resultCut ? 1 : 0) + (logsCutShort ? 2 : 0);
  }

  function packOk(value) {
    const rendered = render(value, maxResultLength, true);
    return "o\n0\n" + flags(rendered.cut) + "\n" + rendered.text;
  }

  // Whether an error holds nothing but what the built-ins give theirs: the code of
  // Node's, with what goes with it, or an empty list of errors.
  function hasOnlyBuiltInProperties(error) {
    if (hasOwn(error, "cause") || hasOwn(error, "error") || hasOwn(error, "suppressed")) return false;
    const held = getOwnPropertyDescriptor(error, "errors");
    if (held !== undefined && !(isArray(held.value) && held.value.length === 0)) return false;
    const keys = getKeys(error);
    if (keys.length === 0) return true;
    const code = getOwnPropertyDescriptor(error, "code");
    if (code === undefined || typeof code.value !== "string" || stringIndexOf(NODE_CODES + "ERR_INVALID_URL ERR_ENCODING_INVALID_ENCODED_DATA ", " " + code.value + " ") === -1) return false;
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] !== "code" && keys[i] !== "input" && keys[i] !== "base" && keys[i] !== "errno") return false;
    }
    return true;
  }

  // An error nothing caught, shown with its properties, its cause and the errors it
  // holds, as Node shows it. A built-in's own error is its name and message, and so
  // is a proxy, so that no trap runs.
  function uncaughtText(error, state) {
    if (!proxiesMade || weakMapGet(proxyTargets, error) === undefined) {
      try {
        if (hasOnlyBuiltInProperties(error)) return errorText(error, state);
        state.stack[0] = error;
        state.circular = undefined;
        currentDepth = 0;
        return formatError(error, 0, state);
      } catch (ignored) {
        // What cannot be shown whole, such as with the memory full, is its name and message.
      } finally {
        state.stack.length = 0;
      }
    }
    return errorText(error, state);
  }

  // Node shows what nothing caught five levels deep, and calls no custom inspector for it.
  function asUncaught(run) {
    const depthBefore = depthLimit;
    const customBefore = customInspect;
    depthLimit = 5;
    customInspect = false;
    try {
      return run();
    } finally {
      depthLimit = depthBefore;
      customInspect = customBefore;
    }
  }

  function packError(error) {
    let text;
    let where = "0";
    let cutShort = false;

    if (isErrorLike(error)) {
      const state = { left: maxResultLength, room: maxResultLength / 10, cut: false, stack: [] };
      text = bound(asUncaught(() => uncaughtText(error, state)), maxResultLength, state);
      cutShort = state.cut;
      where = whereOf(error);
    } else {
      const rendered = asUncaught(() => render(error, maxResultLength, false));
      text = "Uncaught " + rendered.text;
      cutShort = rendered.cut;
    }
    return "e\n" + where + "\n" + flags(cutShort) + "\n" + text;
  }

  // The host reports a value that is not a promise as settled with itself, so only a promise has its constructor set.
  function isGenuinePromise(value) {
    const settled = promiseState(value);
    return !(settled[0] === "fulfilled" && settled[1] === value);
  }

  // The class as it was before the program ran, which may give the global another value.
  const EnginePromise = Promise;

  // Settles with a packed string whether the code returned or threw.
  async function finish(pending) {
    let value;
    let failed = false;
    // Awaiting a promise whose constructor is not the engine's own looks that constructor up, so one the
    // program changed on Promise.prototype would end the run; the promise gets the engine's own.
    if (typeof pending === "object" && pending !== null && isGenuinePromise(pending)) {
      nativeDefineOwn(pending, "constructor", { __proto__: null, value: EnginePromise, writable: true, configurable: true });
    }
    try {
      value = await pending;
    } catch (error) {
      value = error;
      failed = true;
    }
    return failed ? packError(value) : packOk(value);
  }

  function fail(error) {
    return packError(error);
  }

  // Stops once the line is longer than a log line may be, since the rest is cut off.
  function indent(text) {
    let out = groupIndent;
    for (let i = 0; i < text.length && out.length <= maxLogLength; i++) {
      out += text[i];
      if (text[i] === "\n") out += groupIndent;
    }
    return out;
  }

  const toNumber = Number;
  const parseInteger = parseInt;
  const parseDecimal = parseFloat;
  const toJson = JSON.stringify;

  // The names of the constructors the engine and this runtime put on the
  // global object, which are the ones Node counts as built in: a name that
  // starts with a capital letter, then letters and digits.
  const builtInNames = new Map();
  function collectBuiltInNames() {
    const names = getOwnPropertyNames(globalThis);
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      let plain = name.length > 1 && name[0] >= "A" && name[0] <= "Z";
      for (let j = 1; plain && j < name.length; j++) {
        const c = name[j];
        plain = (c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || (c >= "0" && c <= "9");
      }
      if (plain) mapSet(builtInNames, name, true);
    }
  }

  // Whether the program, rather than the engine, gave `value` the property
  // `key`: on the object itself, or on a prototype of a class of its own.
  function programDefined(value, key) {
    let holder = value;
    while (holder !== null && !hasOwn(holder, key)) holder = getPrototypeOf(holder);
    if (holder === null) return false;
    if (holder === value) return true;
    const descriptor = getOwnPropertyDescriptor(holder, "constructor");
    return !(descriptor !== undefined && typeof descriptor.value === "function" && mapGet(builtInNames, descriptor.value.name) === true);
  }

  // Whether %s should show an object as it would be printed rather than turn
  // it into text, which is so unless the program wrote its toString or
  // Symbol.toPrimitive (Node's rule).
  function hasBuiltInToString(value) {
    try {
      if (typeof value[symbolToPrimitive] === "function" && programDefined(value, symbolToPrimitive)) return false;
      return typeof value.toString !== "function" || !programDefined(value, "toString");
    } catch (ignored) {
      return true;
    }
  }

  // The failure of %j that is not a circular reference, which console.log lets through as Node does.
  let jsonFailure;

  // Whether JSON.stringify gave up on a value for referring to itself, which is the only
  // failure %j writes as text; the engine's wording of it is the one matched.
  function isCircularError(error) {
    try {
      return typeof error === "object" && error !== null && error.message === "circular reference" && inherits(error, TypeError.prototype);
    } catch (ignored) {
      return false;
    }
  }

  // What a % specifier of console.log stands for. Objects are shown, and only
  // those with a toString of the program's own are converted by it.
  function substitute(code, argument, state) {
    switch (code) {
      case "s": {
        if (typeof argument === "string") return argument;
        if (typeof argument === "function") return toText(argument);
        if (typeof argument !== "object" || argument === null) return format(argument, 0, state);

        if (!hasBuiltInToString(argument) || isTextClass(argument)) {
          try {
            return toText(argument);
          } catch (ignored) {}
        }

        // Node shows an object one level deep here, whatever it would be shown to otherwise.
        const limit = depthLimit;
        depthLimit = 0;
        try {
          return format(argument, 0, state);
        } finally {
          depthLimit = limit;
        }
      }
      case "o": {
        // Node's %o shows hidden properties and goes four levels down.
        const limit = depthLimit;
        const hiddenBefore = showHidden;
        const proxyBefore = showProxy;
        depthLimit = 4;
        showHidden = true;
        showProxy = true;
        try {
          return format(argument, 0, state);
        } finally {
          depthLimit = limit;
          showHidden = hiddenBefore;
          showProxy = proxyBefore;
        }
      }
      case "d":
      case "i":
      case "f":
        if (typeof argument === "bigint" && code !== "f") return bigintToString(argument) + "n";
        if (typeof argument === "symbol") return "NaN";
        try {
          return formatNumber(code === "d" ? toNumber(argument) : code === "i" ? parseInteger(argument) : parseDecimal(argument));
        } catch (error) {
          // The conversion failed, which console.log lets out as Node does.
          state.failure = { error };
          throw error;
        }
      case "j":
        try {
          const json = toJson(argument);
          return json === undefined ? "undefined" : json;
        } catch (thrown) {
          if (isCircularError(thrown)) return "[Circular]";
          jsonFailure = { error: thrown };
          throw thrown;
        }
      case "c":
        return "";
      default:
        return format(argument, 0, state);
    }
  }

  // The arguments of console.log with its specifiers filled in from the ones
  // after the first. Returns the text, and how many arguments were used.
  function fill(args, state) {
    const template = args[0];
    let out = "";
    let from = 0;
    let used = 1;

    for (let i = 0; i < template.length - 1; i++) {
      if (stringCharCodeAt(template, i) !== 37) continue;

      const code = template[i + 1];
      if (code === "%") {
        out += stringSlice(template, from, i + 1);
        from = i + 2;
        i++;
      } else if (used < args.length && stringIndexOf("sdifjoOc", code) >= 0) {
        out += stringSlice(template, from, i) + substitute(code, args[used++], state);
        from = i + 2;
        i++;
      }
    }

    return { text: out + stringSlice(template, from), used };
  }

  // How many console calls are being written out. One made while another is, by a custom inspector
  // or a getter, takes its own options, not those of the value around it.
  let printing = 0;

  // Runs `run` with the options of console.log, whatever those in use are.
  function apart(run) {
    if (printing === 0) return run();
    return withOptions(undefined, true, function () {
      quoteStrings = false;
      return run();
    });
  }

  function write() {
    if (logCount >= maxLogs) {
      logsCutShort = true;
      return;
    }
    const args = arguments;
    apart(function () {
      reflectApply(emit, undefined, args);
    });
  }

  // Writes one line with the options in use, and leaves the layout of a value around it as it was.
  function emit() {
    const depthBefore = currentDepth;
    const levelBefore = indentLevel;
    const indentBefore = stringIndent;
    indentLevel = 0;
    stringIndent = 0;
    printing++;
    try {
      reflectApply(writeLine, undefined, arguments);
    } finally {
      printing--;
      currentDepth = depthBefore;
      indentLevel = levelBefore;
      stringIndent = indentBefore;
    }
  }

  function writeLine() {
    if (logCount >= maxLogs) {
      logsCutShort = true;
      return;
    }
    logCount++;

    const state = { left: maxLogLength, room: maxLogLength / 10, cut: false, stack: [] };
    let line = "";
    let first = 0;
    if (arguments.length > 1 && typeof arguments[0] === "string" && stringIndexOf(arguments[0], "%") >= 0) {
      try {
        const filled = fill(arguments, state);
        line = filled.text;
        first = filled.used;
      } catch (thrown) {
        if (jsonFailure !== undefined && jsonFailure.error === thrown) {
          jsonFailure = undefined;
          throw thrown;
        }
        rethrowFailure(state);
        line = "";
      }
    }
    for (let i = first; i < arguments.length; i++) {
      const argument = arguments[i];
      let piece;
      try {
        piece = typeof argument === "string" && !quoteStrings ? argument : format(argument, 0, state);
      } catch (ignored) {
        rethrowFailure(state);
        piece = "[Unformattable value]";
      }
      line += (i > 0 ? " " : "") + piece;
      if (line.length > maxLogLength) break;
    }
    if (groupIndent) line = indent(line);
    line = bound(line, maxLogLength, state);
    if (state.cut) logsCutShort = true;
    if (sortRefusal !== undefined) throw sortRefusal;
    hostLog(line);
  }

  function assert(condition) {
    if (condition) return;
    if (arguments.length < 2) {
      write("Assertion failed");
      return;
    }

    // A message that is a string continues the words, so its specifiers are filled.
    const details = typeof arguments[1] === "string" ? ["Assertion failed: " + arguments[1]] : ["Assertion failed", arguments[1]];
    for (let i = 2; i < arguments.length; i++) details[details.length] = arguments[i];
    reflectApply(write, undefined, details);
  }

  const counts = Object.create(null);

  function count(label) {
    const key = label === undefined ? "default" : `${label}`;
    counts[key] = (counts[key] || 0) + 1;
    write(key + ": " + counts[key]);
  }

  function countReset(label) {
    // Node looks the label up as it was given, so a number or null never matches the string it was counted under.
    if (label === undefined) label = "default";
    if (typeof label === "string" && counts[label]) counts[label] = 0;
  }

  function group() {
    if (arguments.length > 0) reflectApply(write, undefined, arguments);
    groupIndent += "  ";
  }

  function groupEnd() {
    groupIndent = stringSlice(groupIndent, 2);
  }

  let tableOf;
  function table(data, only) {
    if (only !== undefined && !isArray(only)) {
      const error = new NativeTypeError('The "properties" argument must be an instance of Array. Received ' + receivedText(only));
      error.code = "ERR_INVALID_ARG_TYPE";
      throw error;
    }
    if (tableOf === undefined) {
      tableOf = evalExtra("table")({
        render, write, getKeys, objectToString, hasSlotsOf, isArray, toText, hasOwn, numberToString, mapForEach, setForEach,
        columns, cut: () => { logsCutShort = true; },
      });
    }
    return apart(function () {
      return tableOf(data, only);
    });
  }

  let measure;

  // How many columns text takes in a monospace font, which is not always its
  // length. The table of wide characters is only read when the text needs it.
  function columns(text) {
    let width = 0;
    for (let i = 0; i < text.length; i++) {
      const code = stringCharCodeAt(text, i);
      if (code >= 0x300) {
        if (measure === undefined) measure = evalExtra("width")();
        return measure(text);
      }
      if (code >= 0x20 && (code < 0x7f || code > 0x9f)) width++;
    }
    return width;
  }

  function trace() {
    if (arguments.length === 0) {
      write("Trace");
      return;
    }

    // A first argument that is a string is a format, as for console.log, so the label joins it.
    const format = typeof arguments[0] === "string";
    const details = [format ? "Trace: " + arguments[0] : "Trace:"];
    for (let i = format ? 1 : 0; i < arguments.length; i++) details[details.length] = arguments[i];
    reflectApply(write, undefined, details);
  }

  // Started timers by label, with the moment each began on the sandbox clock.
  const timersStarted = Object.create(null);

  function time(label) {
    const key = label === undefined ? "default" : toText(label);
    if (timersStarted[key] === undefined) timersStarted[key] = performance.now();
  }

  function elapsed(key) {
    const ms = performance.now() - timersStarted[key];
    return key + ": " + (ms >= 1000 ? numberToFixed(ms / 1000, 3) + "s" : numberToFixed(ms, 3) + "ms");
  }

  function timeLog(label) {
    const key = label === undefined ? "default" : toText(label);
    if (timersStarted[key] === undefined) return;

    const details = [elapsed(key)];
    for (let i = 1; i < arguments.length; i++) details[i] = arguments[i];
    reflectApply(write, undefined, details);
  }

  function timeEnd(label) {
    const key = label === undefined ? "default" : toText(label);
    if (timersStarted[key] === undefined) return;

    write(elapsed(key));
    delete timersStarted[key];
  }

  // Node's second argument is options for the inspector, not another value to print.
  // Its depth, when it has one, is how far down objects are shown.
  // Node reads the depth as a number: null is no limit, and so is anything that
  // is not a number, since a comparison with it is never true; a negative depth
  // cuts the top level. showHidden shows the non-enumerable properties, for this call.
  // A count that an option of console.dir gives, as Node reads it: null and Infinity are no limit, a negative number is 0.
  function limitOf(asked, fallback) {
    if (asked === undefined) return fallback;
    if (asked === null) return Infinity;
    const number = toNumber(asked);
    return number !== number ? fallback : number < 0 ? 0 : number;
  }

  // Runs `run` with the options of console.dir, or with those of the function a custom
  // inspector is given, which is util.inspect and calls custom inspectors unless told
  // otherwise.
  function withOptions(options, inspecting, run) {
    let depth = MAX_DEPTH;
    let hidden = false;
    let entries = MAX_ENTRIES;
    let width = LINE_WIDTH;
    let compact = COMPACT;
    let stringLength = -1;
    let sorted = false;
    let comparator;
    let custom = inspecting;
    let getters = false;
    let digits = false;
    let proxies = false;
    try {
      if (typeof options === "object" && options !== null) {
        custom = options.customInspect === undefined ? inspecting : !!options.customInspect;
        getters = options.getters === "get" || options.getters === "set" ? options.getters : !!options.getters;
        digits = !!options.numericSeparator;
        proxies = !!options.showProxy;
        if (options.sorted) {
          sorted = true;
          comparator = options.sorted === true ? undefined : options.sorted;
        }
        if (options.depth !== undefined) {
          const asked = options.depth === null ? Infinity : toNumber(options.depth);
          depth = asked === asked ? asked : Infinity;
        }
        hidden = !!options.showHidden;
        entries = limitOf(options.maxArrayLength, MAX_ENTRIES);
        // A breakLength that is undefined on purpose or not a number never breaks a line, as every comparison with it is false.
        width = options.breakLength === undefined ? (hasOwn(options, "breakLength") ? Infinity : width) : options.breakLength === null ? 0 : limitOf(options.breakLength, Infinity);
        if (options.compact === false) compact = 0;
        else if (typeof options.compact === "number") compact = options.compact;
        else if (options.compact === true) compact = true;
        else if (options.compact !== undefined || hasOwn(options, "compact")) compact = 0;
        if (options.maxStringLength === null) stringLength = Infinity;
        else if (options.maxStringLength !== undefined) stringLength = limitOf(options.maxStringLength, -1);
      }
    } catch (ignored) {}

    const depthBefore = depthLimit;
    const quoteBefore = quoteStrings;
    const hiddenBefore = showHidden;
    const customBefore = customInspect;
    const gettersBefore = runGetters;
    const digitsBefore = separateDigits;
    const entriesBefore = maxEntries;
    const widthBefore = lineWidth;
    const compactBefore = compactLevel;
    const stringLengthBefore = maxStringLength;
    const sortedBefore = sortOutput;
    const comparatorBefore = sortComparator;
    const proxyBefore = showProxy;
    showProxy = false;
    const userBefore = userOptions;
    userOptions = typeof options === "object" && options !== null ? options : undefined;
    maxEntries = entries;
    lineWidth = width;
    compactLevel = compact;
    maxStringLength = stringLength;
    sortOutput = sorted;
    sortComparator = comparator;
    sortRefusal = undefined;
    depthLimit = depth < MAX_NESTING ? depth : MAX_NESTING;
    showHidden = hidden;
    customInspect = custom;
    runGetters = getters;
    separateDigits = digits;
    showProxy = proxies;
    quoteStrings = true;
    try {
      return run();
    } finally {
      depthLimit = depthBefore;
      showHidden = hiddenBefore;
      customInspect = customBefore;
      runGetters = gettersBefore;
      separateDigits = digitsBefore;
      quoteStrings = quoteBefore;
      maxEntries = entriesBefore;
      lineWidth = widthBefore;
      compactLevel = compactBefore;
      maxStringLength = stringLengthBefore;
      sortOutput = sortedBefore;
      sortComparator = comparatorBefore;
      showProxy = proxyBefore;
      userOptions = userBefore;
      sortRefusal = undefined;
    }
  }

  function dir(value, options) {
    withOptions(options, false, function () {
      emit(value);
    });
  }

  // Objects nested deeper than this are cut even when console.dir asks for all of them.
  const MAX_NESTING = 30;

  function clear() {}

  function timeStamp() {}

  function profile() {}

  function profileEnd() {}

  function groupCollapsed() {
    reflectApply(group, undefined, arguments);
  }

  function dirxml() {
    reflectApply(write, undefined, arguments);
  }

  // Each printing method is a function of its own, so it has its own name.
  function printer(name) {
    return {
      [name]() {
        return reflectApply(write, undefined, arguments);
      },
    }[name];
  }

  // What a built-in prints as, where the engine would show the source of the sandbox. The
  // console methods are bound functions in Node, so they are anonymous there.
  const builtInText = new WeakMap();
  function markBuiltIn(fn, anonymous) {
    weakMapSet(builtInText, fn, anonymous ? "function () { [native code] }" : "function " + fn.name + "() { [native code] }");
  }

  // In the order Node defines them, which is the order Object.keys and console.log show.
  const console = Object.defineProperty({
    log: printer("log"),
    info: printer("info"),
    debug: printer("debug"),
    warn: printer("warn"),
    error: printer("error"),
    dir,
    time,
    timeEnd,
    timeLog,
    trace,
    assert,
    clear,
    count,
    countReset,
    group,
    groupEnd,
    table,
    dirxml,
    groupCollapsed,
  }, Symbol.toStringTag, { value: "console", configurable: true });
  for (const [name, method] of [["profile", profile], ["profileEnd", profileEnd], ["timeStamp", timeStamp]]) {
    Object.defineProperty(console, name, { value: method, writable: true, configurable: true, enumerable: false });
  }
  freeze(console);
  Object.defineProperty(globalThis, "console", { value: console, writable: false, configurable: false, enumerable: false });
  for (const name of getOwnPropertyNames(console)) markBuiltIn(console[name], true);

  // Timers run on a virtual clock. The host calls tick() once the promise queue
  // is empty, and each call fires the earliest timer, so a sleep costs no real
  // time and a run never holds the sandbox while it waits.
  // The timers that are waiting, as a binary heap ordered by when they are due and then by when
  // they were set, so that a program with thousands of them costs no more than it should.
  const timers = [];
  const timersById = new Map();
  let timerSeq = 0;
  // How many of the waiting timers are referenced.
  let referencedTimers = 0;
  let timerClock = 0;
  let lastTimerId = 0;
  // The interval whose callback is running, so that it can clear itself.
  let firing = null;

  function dueBefore(a, b) {
    return a.at < b.at || (a.at === b.at && a.seq < b.seq);
  }

  function siftUp(index) {
    const timer = timers[index];
    while (index > 0) {
      const parent = (index - 1) >>> 1;
      if (!dueBefore(timer, timers[parent])) break;
      timers[index] = timers[parent];
      timers[index].index = index;
      index = parent;
    }
    timers[index] = timer;
    timer.index = index;
  }

  function siftDown(index) {
    const timer = timers[index];
    const count = timers.length;
    for (;;) {
      let child = 2 * index + 1;
      if (child >= count) break;
      if (child + 1 < count && dueBefore(timers[child + 1], timers[child])) child++;
      if (!dueBefore(timers[child], timer)) break;
      timers[index] = timers[child];
      timers[index].index = index;
      index = child;
    }
    timers[index] = timer;
    timer.index = index;
  }

  function schedule(timer) {
    timer.seq = ++timerSeq;
    timers[timers.length] = timer;
    siftUp(timers.length - 1);
    mapSet(timersById, timer.id, timer);
    if (timer.ref) referencedTimers++;
  }

  // Takes a timer out of the queue, if it is in it.
  function unschedule(timer) {
    const index = timer.index;
    if (index < 0) return;
    const last = timers[timers.length - 1];
    timers.length = timers.length - 1;
    timer.index = -1;
    mapDelete(timersById, timer.id);
    if (timer.ref) referencedTimers--;
    if (last !== timer) {
      timers[index] = last;
      last.index = index;
      siftDown(index);
      siftUp(last.index);
    }
  }

  // What setTimeout and setInterval return: a Timeout, as in Node, whose methods work
  // on the timer. The timer is kept in a WeakMap, out of the program's reach.
  const timerHandles = new WeakMap();
  function Timeout() {}
  function timerOf(handle) {
    return weakMapHas(timerHandles, handle) ? weakMapGet(timerHandles, handle) : undefined;
  }
  const timeoutMethods = {
    ref() {
      const timer = timerOf(this);
      if (timer !== undefined && !timer.ref) {
        timer.ref = true;
        if (timer.index >= 0) referencedTimers++;
      }
      return this;
    },
    unref() {
      const timer = timerOf(this);
      if (timer !== undefined && timer.ref) {
        timer.ref = false;
        if (timer.index >= 0) referencedTimers--;
      }
      return this;
    },
    hasRef() {
      const timer = timerOf(this);
      return timer !== undefined && timer.ref;
    },
    refresh() {
      const timer = timerOf(this);
      // A timer that was cleared stays cleared, as in Node.
      if (timer !== undefined && !timer.closed) {
        unschedule(timer);
        timer.at = timerClock + timer.wait;
        schedule(timer);
      }
      return this;
    },
    close() {
      clearTimeout(this);
      return this;
    },
    [Symbol.toPrimitive]() {
      const timer = timerOf(this);
      return timer === undefined ? NaN : timer.id;
    },
  };
  for (const name of Reflect.ownKeys(timeoutMethods)) {
    Object.defineProperty(Timeout.prototype, name, { value: timeoutMethods[name], writable: true, configurable: true, enumerable: false });
  }

  // What setImmediate returns: like a Timeout, but with no refresh or close.
  function Immediate() {}
  for (const name of ["ref", "unref", "hasRef"]) {
    Object.defineProperty(Immediate.prototype, name, { value: timeoutMethods[name], writable: true, configurable: true, enumerable: false });
  }

  // The error Node throws for a callback that is not a function, with its message and code.
  function receivedText(value) {
    if (value === undefined || value === null) return toText(value);
    if (typeof value === "function") return "function " + (value.name || "");
    if (typeof value === "string") {
      const shown = value.length > 28 ? stringSlice(value, 0, 25) + "..." : value;
      return "type string (" + (stringIndexOf(shown, "'") === -1 ? "'" + shown + "'" : toJson(shown)) + ")";
    }
    if (typeof value === "object") {
      const name = value.constructor?.name;
      if (name) return "an instance of " + toText(name);
      // What is left is shown as inspect shows it with no depth at all.
      const limit = depthLimit;
      depthLimit = -1;
      try {
        return render(value, 1000, false).text;
      } finally {
        depthLimit = limit;
      }
    }
    return "type " + typeof value + " (" + (value === 0 && 1 / value < 0 ? "-0" : toText(value)) + (typeof value === "bigint" ? "n" : "") + ")";
  }
  function callbackError(value) {
    const error = new NativeTypeError('The "callback" argument must be of type function. Received ' + receivedText(value));
    error.code = "ERR_INVALID_ARG_TYPE";
    return error;
  }

  function addTimer(callback, delay, args, repeat, immediate) {
    if (typeof callback !== "function") {
      throw callbackError(callback);
    }

    const wait = delay >= 1 && delay <= MAX_TIMER_DELAY ? mathFloor(+delay) : 1;
    const timer = {
      id: ++lastTimerId,
      // Once the loop is running, an immediate comes before the timers that are set after it is due, as in Node.
      at: immediate && timerClock > 0 ? timerClock : timerClock + wait,
      wait,
      callback,
      args,
      every: repeat ? wait : 0,
      ref: true,
      seq: 0,
      index: -1,
      handle: undefined,
      closed: false,
      immediate: !!immediate,
    };
    schedule(timer);

    const handle = immediate ? new Immediate() : new Timeout();
    timer.handle = handle;
    weakMapSet(timerHandles, handle, timer);
    return handle;
  }

  function setTimeout(callback, delay, ...args) {
    return addTimer(callback, delay, args, false);
  }

  // An interval that is never cleared runs until the time limit, like any loop.
  function setInterval(callback, delay, ...args) {
    return addTimer(callback, delay, args, true);
  }

  // Node takes a Timeout, or the number it turns into or that number written out; an Immediate is not a timer.
  function clearTimeout(handle) {
    let id = handle;
    if (weakMapHas(timerHandles, handle)) {
      const own = weakMapGet(timerHandles, handle);
      if (own.immediate) return;
      id = own.id;
    } else if (typeof handle === "string") {
      id = +handle;
      if (toText(id) !== handle) return;
    } else if (typeof handle !== "number") {
      return;
    }
    const timer = mapGet(timersById, id);
    if (timer !== undefined && timer.immediate) return;
    clearById(id);
  }

  function clearById(id) {
    if (firing !== null && firing.id === id) {
      firing.every = 0;
      firing.closed = true;
    }

    const timer = mapGet(timersById, id);
    if (timer !== undefined) {
      timer.closed = true;
      unschedule(timer);
    }
  }

  function clearInterval(id) {
    clearTimeout(id);
  }

  // Runs after the code that is running, like a timer of no delay.
  function setImmediate(callback, ...args) {
    return addTimer(callback, 0, args, false, true);
  }

  function clearImmediate(handle) {
    if (weakMapHas(timerHandles, handle) && weakMapGet(timerHandles, handle).immediate) clearById(weakMapGet(timerHandles, handle).id);
  }

  // Only timers that were not unreferenced keep the run going: once the rest are
  // unreferenced, the run ends without them, as Node's event loop does.
  // The host moves the clock the program reads to the time of the timer (advance) before
  // the timer fires (fire), since Date reads the host's clock and not one of the guest's.
  let due = null;
  function advance() {
    if (referencedTimers === 0) return -1;

    due = timers[0];
    unschedule(due);
    timerClock = due.at;
    return timerClock;
  }

  function fire() {
    const timer = due;
    due = null;
    firing = timer;
    try {
      reflectApply(timer.callback, timer.handle, timer.args);
    } finally {
      firing = null;
    }
    if (timer.every > 0) {
      // A refresh in the callback has put the timer back already, and it must not be there twice.
      unschedule(timer);
      timer.at = timerClock + timer.every;
      schedule(timer);
    }
  }

  const resolved = Promise.resolve();
  // then asks the promise for the constructor of the one it returns, which the program may have changed on
  // Promise.prototype, so this one answers for itself.
  nativeDefineOwn(resolved, "constructor", { __proto__: null, value: undefined });
  const promiseThen = uncurry(Promise.prototype.then);

  // An error in a callback that runs as a job is not the run's result, since by
  // then the code has moved on; it is logged the way a browser logs it.
  function uncaught(error) {
    write("Uncaught " + asUncaught(() => (isErrorLike(error) ? uncaughtText(error, { left: maxLogLength, room: maxLogLength / 10, cut: false, stack: [] }) : render(error, maxLogLength, false).text)));
  }

  function queueMicrotask(callback) {
    if (typeof callback !== "function") {
      throw callbackError(callback);
    }

    promiseThen(resolved, function () {
      try {
        callback();
      } catch (error) {
        uncaught(error);
      }
    });
  }

  // Time on the virtual clock moves when a timer fires, so a sleep shows up in
  // a measurement even though it took none of the real time. The host adds the
  // time of the clock to what Date.now reads while the timers run, so this and
  // Date both move with it.
  const dateNow = Date.now;
  let clockStart = dateNow();
  const performance = {
    now() {
      return dateNow() - clockStart;
    },
    timeOrigin: clockStart,
    mark(name, options) {
      if (arguments.length === 0) {
        const error = new NativeTypeError('The "name" argument must be specified');
        error.code = "ERR_MISSING_ARGS";
        throw error;
      }
      if (typeof name === "symbol") throw new NativeTypeError("Cannot convert a Symbol value to a string");
      if (options !== undefined && options !== null && typeof options !== "object") {
        throw invalidPerformanceArgument("options", "object", options);
      }
      const asked = options === undefined || options === null ? undefined : (options.startTime ?? undefined);
      if (asked !== undefined && typeof asked !== "number") throw invalidPerformanceArgument("startTime", "number", asked);
      if (asked < 0) {
        const error = new NativeTypeError(asked + " is not a valid timestamp");
        error.code = "ERR_PERFORMANCE_INVALID_TIMESTAMP";
        throw error;
      }
      const at = asked === undefined ? performance.now() : asked;
      const detail = options !== undefined && options !== null && options.detail !== undefined ? options.detail : null;
      const entry = new PerformanceMark(toText(name), "mark", at, 0, detail);
      entries[entries.length] = entry;
      return entry;
    },
    measure(name, startOrOptions, endMark) {
      if (typeof name !== "string") throw invalidPerformanceArgument("name", "string", name);
      let start = startOrOptions;
      let end = endMark;
      let detail = null;
      if (typeof startOrOptions === "object" && startOrOptions !== null) {
        start = startOrOptions.start;
        end = startOrOptions.end;
        if (startOrOptions.detail !== undefined) detail = startOrOptions.detail;
      }
      const from = start === undefined ? 0 : markTime(start);
      const to = end === undefined ? performance.now() : markTime(end);
      const entry = new PerformanceMeasure(name, "measure", from, to - from, detail);
      entries[entries.length] = entry;
      return entry;
    },
    getEntries() {
      return sortedEntries(undefined, undefined);
    },
    getEntriesByName(name, type) {
      return sortedEntries(toText(name), type);
    },
    getEntriesByType(type) {
      return sortedEntries(undefined, type);
    },
    clearMarks(name) {
      clearEntries("mark", name);
    },
    clearMeasures(name) {
      clearEntries("measure", name);
    },
  };

  // Called once, just before the program: the runtime may be a copy of one, and the
  // random numbers are the program's.
  const seeds = [0, 0, 0, 0];
  function begin(seed0, seed1, seed2, seed3) {
    seeds[0] = seed0;
    seeds[1] = seed1;
    seeds[2] = seed2;
    seeds[3] = seed3;
  }

  // The marks and measures of the run, for performance.
  const entries = [];

  // As in Node, an entry has no properties of its own: its fields are read from its prototype, so a
  // copy of one has none of them, and JSON and console.log are told what they are.
  class PerformanceEntry {
    #fields;
    constructor(name, entryType, startTime, duration, detail) {
      this.#fields = [name, entryType, startTime, duration, detail];
    }
    get name() {
      return this.#fields[0];
    }
    get entryType() {
      return this.#fields[1];
    }
    get startTime() {
      return this.#fields[2];
    }
    get duration() {
      return this.#fields[3];
    }
    get detail() {
      return this.#fields[4];
    }
    toJSON() {
      const fields = this.#fields;
      return { name: fields[0], entryType: fields[1], startTime: fields[2], duration: fields[3], detail: fields[4] };
    }
  }
  class PerformanceMark extends PerformanceEntry {}
  class PerformanceMeasure extends PerformanceEntry {}
  const entryJson = uncurry(PerformanceEntry.prototype.toJSON);
  for (const Class of [PerformanceMark, PerformanceMeasure]) {
    nativeDefineOwn(Class.prototype, symbolToStringTag, { value: Class.name, configurable: true });
    registerInspector(Class, (entry) => {
      const fields = entryJson(entry);
      return { entries: [["name", fields.name], ["entryType", fields.entryType], ["startTime", fields.startTime], ["duration", fields.duration], ["detail", fields.detail]], map: false };
    }, false, false, "tag");
  }

  function invalidPerformanceArgument(name, type, value) {
    const error = new NativeTypeError('The "' + name + '" argument must be of type ' + type + ". Received " + receivedText(value));
    error.code = "ERR_INVALID_ARG_TYPE";
    return error;
  }

  function markTime(value) {
    if (typeof value === "number") return value;
    const wanted = toText(value);
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].entryType === "mark" && entries[i].name === wanted) return entries[i].startTime;
    }
    throw new NativeSyntaxError('The "' + wanted + '" performance mark has not been set');
  }

  function sortedEntries(name, type) {
    const found = [];
    for (let i = 0; i < entries.length; i++) {
      if ((name === undefined || entries[i].name === name) && (type === undefined || entries[i].entryType === type)) {
        found[found.length] = entries[i];
      }
    }
    arraySort(found, (a, b) => a.startTime - b.startTime);
    return found;
  }

  function clearEntries(type, name) {
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].entryType === type && (name === undefined || entries[i].name === toText(name))) arraySplice(entries, i, 1);
    }
  }

  // Globals whose code is only evaluated, from source the host hands over by
  // name, when the program first reads one of them. Assigning to the global
  // replaces it as it would any other.
  const indirectEval = eval;
  // The extras are evaluated by the first call that needs them, after the program may have replaced the globals
  // they read, so each is evaluated with these names bound to the values they had before the program ran.
  const SHADOWED = ["Array", "Object", "Math", "Number", "BigInt", "String", "Symbol", "Boolean", "Map", "Set", "WeakMap", "WeakSet", "Promise", "Proxy", "Reflect", "JSON", "RegExp", "Date", "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "ArrayBuffer", "DataView", "Uint8Array", "Int8Array", "Uint16Array", "Int16Array", "Uint32Array", "Int32Array", "Float32Array", "Float64Array", "BigInt64Array", "BigUint64Array", "parseInt", "parseFloat", "isNaN", "isFinite"];
  const SHADOWED_NAMES = SHADOWED.join(",");
  const SHADOWED_VALUES = SHADOWED.map((name) => globalThis[name]);
  const EngineInternalError = InternalError;
  const syntaxErrorPrototype = SyntaxError.prototype;
  function evalExtra(name) {
    try {
      return reflectApply(indirectEval("(function (" + SHADOWED_NAMES + ") { return (" + loadExtra(name) + "\n); })"), undefined, SHADOWED_VALUES);
    } catch (error) {
      // With the stack nearly full the parser reports that as a fault of the source it was reading, which has none.
      if (getPrototypeOf(error) === syntaxErrorPrototype) throw new EngineInternalError(STACK_OVERFLOW);
      throw error;
    }
  }
  const nativeDefineProperty = Object.defineProperty;
  const objectCreate = Object.create;
  const DESCRIPTOR_FIELDS = ["value", "writable", "get", "set", "enumerable", "configurable"];
  // Only what the descriptor holds itself is defined: a get, set or value on Object.prototype is not part of it.
  function defineProperty(object, key, descriptor) {
    const own = objectCreate(null);
    for (let i = 0; i < DESCRIPTOR_FIELDS.length; i++) {
      const field = DESCRIPTOR_FIELDS[i];
      if (hasOwn(descriptor, field)) own[field] = descriptor[field];
    }
    return nativeDefineProperty(object, key, own);
  }

  // The timers and the clock as they are now, for extras that need them even
  // after the program has replaced the globals.
  // `extra` hands out what another extra exports, evaluating it if need be, so
  // that an extra does not depend on a global the program may have replaced.
  const loaders = Object.create(null);
  // The target of each proxy the program made, null once it is revoked. The
  // formatter only looks proxies up after the first one was made.
  const proxyTargets = new WeakMap();
  let proxiesMade = false;
  const proxyHandlers = new WeakMap();
  // A map, set or weak map the runtime keeps for itself. Its methods are its own, the engine's, so a program that
  // replaces Map.prototype.set or the like does not change what the runtime stores in it.
  function ownMethods(Base) {
    class Own extends Base {
      constructor() {
        super();
      }
    }
    const names = getOwnPropertyNames(Base.prototype);
    for (let i = 0; i < names.length; i++) {
      if (names[i] !== "constructor") nativeDefineOwn(Own.prototype, names[i], getOwnPropertyDescriptor(Base.prototype, names[i]));
    }
    nativeDefineOwn(Own.prototype, Symbol.iterator, getOwnPropertyDescriptor(Base.prototype, Symbol.iterator) || { __proto__: null, value: undefined });
    return Own;
  }
  const SafeMap = ownMethods(Map);
  const SafeSet = ownMethods(Set);
  const SafeWeakMap = ownMethods(WeakMap);

  // slice, map, filter, concat and splice ask the array they are called on for the constructor of the array they
  // return, which a program can change on Array.prototype or through Array[Symbol.species]. The runtime uses these
  // versions on its own arrays, which build the result themselves and ask nobody.
  function ownIndex(index, length, fallback) {
    let at = index === undefined ? fallback : mathTrunc(index) || 0;
    if (at < 0) at += length;
    return at < 0 ? 0 : at > length ? length : at;
  }
  // Views and copies of bytes that do not ask the constructor of the array or the buffer which one to make.
  const typedArrayProto = getPrototypeOf(Uint8Array.prototype);
  const typedArrayBufferOf = uncurry(getOwnPropertyDescriptor(typedArrayProto, "buffer").get);
  const typedArrayOffsetOf = uncurry(getOwnPropertyDescriptor(typedArrayProto, "byteOffset").get);
  const typedArrayLengthOf = uncurry(getOwnPropertyDescriptor(typedArrayProto, "length").get);
  const arrayBufferLengthOf = uncurry(getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength").get);
  const typedArraySetOwn = uncurry(Uint8Array.prototype.set);
  function ownTypedView(array, start, end) {
    const length = typedArrayLengthOf(array);
    const from = ownIndex(start, length, 0);
    const to = ownIndex(end, length, length);
    return new NativeUint8Array(typedArrayBufferOf(array), typedArrayOffsetOf(array) + from, to > from ? to - from : 0);
  }
  function ownTypedSlice(array, start, end) {
    const view = ownTypedView(array, start, end);
    const out = new NativeUint8Array(typedArrayLengthOf(view));
    typedArraySetOwn(out, view);
    return out;
  }
  function ownBufferSlice(buffer, start) {
    const length = arrayBufferLengthOf(buffer);
    const from = ownIndex(start, length, 0);
    const out = new NativeArrayBuffer(length - from);
    typedArraySetOwn(new NativeUint8Array(out), new NativeUint8Array(buffer, from, length - from));
    return out;
  }
  function ownSlice(array, start, end) {
    const length = array.length;
    const from = ownIndex(start, length, 0);
    const to = ownIndex(end, length, length);
    const out = new NativeArray(to > from ? to - from : 0);
    for (let i = from; i < to; i++) {
      if (i in array) out[i - from] = array[i];
    }
    return out;
  }
  function ownMap(array, callback, thisArg) {
    const length = array.length;
    const out = new NativeArray(length);
    for (let i = 0; i < length; i++) {
      if (i in array) out[i] = reflectApply(callback, thisArg, [array[i], i, array]);
    }
    return out;
  }
  function ownFilter(array, callback, thisArg) {
    const length = array.length;
    const out = [];
    for (let i = 0; i < length; i++) {
      if (i in array && reflectApply(callback, thisArg, [array[i], i, array])) out[out.length] = array[i];
    }
    return out;
  }
  // replace, match and search with a regular expression read its flags and call exec through the object, which a
  // program can change on RegExp.prototype. These run the same steps with the exec and the flag readers the engine has.
  const regExpGlobalOf = uncurry(getOwnPropertyDescriptor(RegExp.prototype, "global").get);
  // The flags in the order the flags getter writes them, read through the getters of each, which the flags getter itself would look up on the program's object.
  const regExpFlagGetters = [["hasIndices", "d"], ["global", "g"], ["ignoreCase", "i"], ["multiline", "m"], ["dotAll", "s"], ["unicode", "u"], ["unicodeSets", "v"], ["sticky", "y"]].map((pair) => [uncurry(getOwnPropertyDescriptor(RegExp.prototype, pair[0]).get), pair[1]]);
  function regExpFlagsOf(pattern) {
    let flags = "";
    for (let i = 0; i < regExpFlagGetters.length; i++) if (regExpFlagGetters[i][0](pattern)) flags += regExpFlagGetters[i][1];
    return flags;
  }
  const regExpUnicodeOf = uncurry(getOwnPropertyDescriptor(RegExp.prototype, "unicode").get);
  const regExpUnicodeSetsOf = uncurry(getOwnPropertyDescriptor(RegExp.prototype, "unicodeSets").get);
  function isDigit(c) {
    return c >= "0" && c <= "9";
  }
  function expand(template, matched, text, position, captures, groups) {
    let out = "";
    const length = template.length;
    for (let i = 0; i < length; i++) {
      const c = template[i];
      if (c !== "$" || i + 1 >= length) {
        out += c;
        continue;
      }
      const d = template[i + 1];
      if (d === "$") {
        out += "$";
        i++;
      } else if (d === "&") {
        out += matched;
        i++;
      } else if (d === "`") {
        out += stringSlice(text, 0, position);
        i++;
      } else if (d === "'") {
        out += stringSlice(text, position + matched.length);
        i++;
      } else if (isDigit(d)) {
        let digits = 1;
        let index = +d;
        if (i + 2 < length && isDigit(template[i + 2]) && index * 10 + +template[i + 2] >= 1 && index * 10 + +template[i + 2] <= captures.length) {
          index = index * 10 + +template[i + 2];
          digits = 2;
        }
        if (index >= 1 && index <= captures.length) {
          const capture = captures[index - 1];
          if (capture !== undefined) out += toText(capture);
          i += digits;
        } else {
          out += "$";
        }
      } else if (d === "<" && groups !== undefined) {
        const close = stringIndexOf(template, ">", i + 2);
        if (close === -1) {
          out += "$";
        } else {
          const value = groups[stringSlice(template, i + 2, close)];
          if (value !== undefined) out += toText(value);
          i = close;
        }
      } else {
        out += "$";
      }
    }
    return out;
  }
  function ownReplace(text, pattern, replacement) {
    if (typeof pattern !== "object" || pattern === null) return stringReplace(text, pattern, replacement);
    text = toText(text);
    const global = regExpGlobalOf(pattern);
    const functional = typeof replacement === "function";
    if (!functional) replacement = toText(replacement);
    if (global) pattern.lastIndex = 0;
    const results = [];
    for (;;) {
      const found = regExpExec(pattern, text);
      if (found === null) break;
      results[results.length] = found;
      if (!global) break;
      if (found[0] === "") {
        let at = pattern.lastIndex;
        const unicode = regExpUnicodeOf(pattern) || regExpUnicodeSetsOf(pattern);
        const code = unicode ? stringCodePointAt(text, at) : 0;
        pattern.lastIndex = at + (code > 0xffff ? 2 : 1);
      }
    }
    let out = "";
    let next = 0;
    for (let i = 0; i < results.length; i++) {
      const found = results[i];
      const matched = toText(found[0]);
      let position = mathTrunc(found.index) || 0;
      if (position < 0) position = 0;
      if (position > text.length) position = text.length;
      const captures = [];
      for (let k = 1; k < found.length; k++) captures[k - 1] = found[k];
      const groups = found.groups;
      let replaced;
      if (functional) {
        const args = [matched];
        for (let k = 0; k < captures.length; k++) args[args.length] = captures[k];
        args[args.length] = position;
        args[args.length] = text;
        if (groups !== undefined) args[args.length] = groups;
        replaced = toText(reflectApply(replacement, undefined, args));
      } else {
        replaced = expand(replacement, matched, text, position, captures, groups === undefined ? undefined : toObject(groups));
      }
      if (position >= next) {
        out += stringSlice(text, next, position) + replaced;
        next = position + matched.length;
      }
    }
    return next >= text.length ? out : out + stringSlice(text, next);
  }
  function ownMatch(text, pattern) {
    if (typeof pattern !== "object" || pattern === null) return stringMatch(text, pattern);
    text = toText(text);
    if (!regExpGlobalOf(pattern)) return regExpExec(pattern, text);
    pattern.lastIndex = 0;
    const matches = [];
    for (;;) {
      const found = regExpExec(pattern, text);
      if (found === null) break;
      const matched = toText(found[0]);
      matches[matches.length] = matched;
      if (matched === "") {
        const unicode = regExpUnicodeOf(pattern) || regExpUnicodeSetsOf(pattern);
        const code = unicode ? stringCodePointAt(text, pattern.lastIndex) : 0;
        pattern.lastIndex = pattern.lastIndex + (code > 0xffff ? 2 : 1);
      }
    }
    return matches.length === 0 ? null : matches;
  }
  function ownSearch(text, pattern) {
    if (typeof pattern !== "object" || pattern === null) return stringSearch(text, pattern);
    const before = pattern.lastIndex;
    pattern.lastIndex = 0;
    const found = regExpExec(pattern, toText(text));
    pattern.lastIndex = before;
    return found === null ? -1 : found.index;
  }
  // The characters of a string by code point, as Array.from gives them, without the string iterator.
  function ownCharacters(text) {
    text = toText(text);
    const out = [];
    for (let at = 0; at < text.length; ) {
      const piece = stringFromCodePoint(stringCodePointAt(text, at));
      out[out.length] = piece;
      at += piece.length;
    }
    return out;
  }
  function ownConcat(array) {
    const out = ownSlice(array);
    for (let i = 1; i < arguments.length; i++) {
      const item = arguments[i];
      if (isArray(item)) {
        const base = out.length;
        out.length = base + item.length;
        for (let k = 0; k < item.length; k++) {
          if (k in item) out[base + k] = item[k];
        }
      } else {
        out[out.length] = item;
      }
    }
    return out;
  }
  function ownSplice(array, start, count) {
    const length = array.length;
    const from = ownIndex(start, length, 0);
    let remove = arguments.length < 2 ? 0 : arguments.length < 3 ? length - from : mathTrunc(count) || 0;
    if (remove < 0) remove = 0;
    if (remove > length - from) remove = length - from;
    const added = arguments.length > 2 ? arguments.length - 3 : 0;
    const removed = ownSlice(array, from, from + remove);
    const tail = ownSlice(array, from + remove);
    const items = ownSlice(arguments, 3);
    array.length = from;
    for (let i = 0; i < added; i++) array[from + i] = items[i];
    for (let i = 0; i < tail.length; i++) {
      if (i in tail) array[from + added + i] = tail[i];
    }
    array.length = length - remove + added;
    return removed;
  }

  // The date fields the extras read, by the name of the Date method that reads them.
  const dateFields = { __proto__: null };
  for (const name of ["getUTCFullYear", "getUTCMonth", "getUTCDate", "getUTCDay", "getUTCHours", "getUTCMinutes", "getUTCSeconds", "getUTCMilliseconds", "getFullYear", "getMonth", "getDate", "getDay", "getHours", "getMinutes", "getSeconds", "getMilliseconds"]) {
    dateFields[name] = uncurry(Date.prototype[name]);
  }

  // Built-ins the extras use, captured before any program ran. An extra is
  // evaluated the first time the program touches it, by which point the program
  // may have replaced the prototypes these come from, so each extra reads them
  // here instead of through a prototype the program can change.
  const captured = {
    slice: stringSlice,
    split: uncurry(String.prototype.split),
    replace: ownReplace,
    toLowerCase: uncurry(String.prototype.toLowerCase),
    toUpperCase: stringToUpper,
    indexOf: stringIndexOf,
    includes: uncurry(String.prototype.includes),
    charCodeAt: stringCharCodeAt,
    charAt: uncurry(String.prototype.charAt),
    codePointAt: uncurry(String.prototype.codePointAt),
    normalize: uncurry(String.prototype.normalize),
    toWellFormed: uncurry(String.prototype.toWellFormed),
    lastIndexOf: uncurry(String.prototype.lastIndexOf),
    startsWith: uncurry(String.prototype.startsWith),
    endsWith: uncurry(String.prototype.endsWith),
    repeat: uncurry(String.prototype.repeat),
    trim: uncurry(String.prototype.trim),
    padStart: uncurry(String.prototype.padStart),
    padEnd: uncurry(String.prototype.padEnd),
    match: ownMatch,
    search: ownSearch,
    fromCharCode: String.fromCharCode,
    fromCodePoint: String.fromCodePoint,
    encodeURIComponent,
    decodeURIComponent,
    apply: reflectApply,
    join: uncurry(Array.prototype.join),
    indexOfIn: uncurry(Array.prototype.indexOf),
    lastIndexOfIn: uncurry(Array.prototype.lastIndexOf),
    sliceOf: ownSlice,
    map: ownMap,
    filter: ownFilter,
    forEach: uncurry(Array.prototype.forEach),
    push: uncurry(Array.prototype.push),
    pop: uncurry(Array.prototype.pop),
    unshift: uncurry(Array.prototype.unshift),
    shift: uncurry(Array.prototype.shift),
    splice: ownSplice,
    concat: ownConcat,
    includesIn: uncurry(Array.prototype.includes),
    sort: uncurry(Array.prototype.sort),
    some: uncurry(Array.prototype.some),
    findIndex: uncurry(Array.prototype.findIndex),
    find: uncurry(Array.prototype.find),
    flatMap: uncurry(Array.prototype.flatMap),
    isArray,
    freeze,
    arrayFrom: Array.from.bind(Array),
    from: toCharacters,
    functionText: functionToString,
    objectProtoToString: Object.prototype.toString,
    constructorName,
    numberValueOf,
    hasSlots: hasSlotsOf,
    typedArrayName: typedArrayNameOf,
    isInstance: (value, Class) => isPrototypeOfObject(Class.prototype, value),
    regExpSource: regExpSourceOf,
    regExpFlags: regExpFlagsOf,
    iteratorPrototype,
    characters: ownCharacters,
    keys: getKeys,
    ownSymbols: getOwnPropertySymbols,
    isEnumerable,
    values: Object.values,
    assign: Object.assign,
    getOwnPropertyDescriptor,
    is: Object.is,
    hasOwn,
    tag: objectToString,
    defineProperty,
    setPrototypeOf: Object.setPrototypeOf,
    getPrototypeOf,
    test: regExpTest,
    exec: regExpExec,
    floor: mathFloor,
    log2: Math.log2,
    ceil: Math.ceil,
    round: mathRound,
    trunc: Math.trunc,
    abs: Math.abs,
    imul: Math.imul,
    min: mathMin,
    max: mathMax,
    number: Number,
    numberToString,
    numberValueOf: uncurry(Number.prototype.valueOf),
    bigintValueOf: uncurry(BigInt.prototype.valueOf),
    object: Object,
    objectCreate: Object.create,
    reflectConstruct: Reflect.construct,
    deleteProperty: Reflect.deleteProperty,
    symbolDispose: undefined,
    symbolAsyncDispose: undefined,
    string: String,
    boolean: Boolean,
    symbolIterator,
    symbolToPrimitive,
    symbolToStringTag,
    RangeError,
    TypeError,
    Error,
    EvalError,
    ReferenceError,
    SyntaxError,
    URIError,
    Array,
    DataView,
    Int8Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt64Array,
    BigUint64Array,
    WeakMap,
    numberIsFinite: Number.isFinite,
    numberIsNaN: Number.isNaN,
    numberIsInteger: Number.isInteger,
    parseInteger,
    parseDecimal,
    mapGet: uncurry(Map.prototype.get),
    mapSet: uncurry(Map.prototype.set),
    mapHas: uncurry(Map.prototype.has),
    mapForEach: uncurry(Map.prototype.forEach),
    setForEach: uncurry(Set.prototype.forEach),
    arrayBufferSlice: ownBufferSlice,
    sharedArrayBufferSlice: uncurry(SharedArrayBuffer.prototype.slice),
    weakMapGet,
    weakMapSet,
    setAdd: uncurry(Set.prototype.add),
    typedArrayFrom: Uint8Array.from.bind(Uint8Array),
    typedArrayOf: Uint8Array.of.bind(Uint8Array),
    typedArraySlice: ownTypedSlice,
    typedArraySet: uncurry(Uint8Array.prototype.set),
    typedArraySubarray: uncurry(Uint8Array.prototype.subarray),
    typedArrayView: ownTypedView,
    dataViewGetBigInt64: uncurry(DataView.prototype.getBigInt64),
    dataViewGetBigUint64: uncurry(DataView.prototype.getBigUint64),
    dataViewSetBigInt64: uncurry(DataView.prototype.setBigInt64),
    dataViewSetBigUint64: uncurry(DataView.prototype.setBigUint64),
    BigInt,
    Map,
    Set,
    SafeMap,
    SafeSet,
    SafeWeakMap,
    Date,
    dateNow: Date.now,
    getTime: uncurry(Date.prototype.getTime),
    dateField: dateFields,
    dateSetFullYear: uncurry(Date.prototype.setFullYear),
    dateSetHours: uncurry(Date.prototype.setHours),
    RegExp,
    ArrayBuffer,
    arrayBufferIsView: ArrayBuffer.isView,
    DataView,
    SharedArrayBuffer: typeof SharedArrayBuffer === "function" ? SharedArrayBuffer : undefined,
  };
  // What structuredClone treats an object as. A tag the program set on an object is
  // not believed, so what the internal slots say it is wins, and Object when they
  // say nothing, as it does for the engine's own Math and JSON.
  function slotKind(value) {
    if (isArray(value)) return "[object Array]";
    const tags = ["[object Map]", "[object Set]", "[object Date]", "[object RegExp]", "[object Number]", "[object String]", "[object Boolean]", "[object BigInt]", "[object ArrayBuffer]", "[object SharedArrayBuffer]", "[object DataView]"];
    for (let i = 0; i < tags.length; i++) {
      if (hasSlotsOf(value, tags[i])) return tags[i];
    }
    const typed = typedArrayNameOf(value);
    return typed === undefined ? "[object Object]" : "[object " + typed + "]";
  }

  // The tag of a built-in class or of Object.prototype can be replaced too, and does not make
  // a Map or a plain object into something else: a tag that no built-in class has is believed
  // only while the slots say nothing and the tag is not the one Object.prototype hands out.
  // Generators, iterators and Intl objects hold state that cannot be cloned. Their tag is the
  // read-only, configurable one of a built-in, which one the program set is not.
  function refusedTag(value, tag) {
    if (!/^\[object (Intl\.|(Async)?Generator\]|Iterator Helper\]|.* Iterator\])/.test(tag)) return false;
    let holder = value;
    while (holder !== null && !hasOwn(holder, symbolToStringTag)) holder = getPrototypeOf(holder);
    if (holder === null || holder === value) return false;
    const descriptor = getOwnPropertyDescriptor(holder, symbolToStringTag);
    return descriptor.writable === false && descriptor.enumerable === false && descriptor.configurable === true;
  }

  function cloneKind(value) {
    let tag;
    try {
      tag = objectToString(value);
    } catch (ignored) {
      return slotKind(value);
    }
    const kind = programDefined(value, symbolToStringTag) ? slotKind(value) : kindOf(value, tag);
    if (tag !== "[object Object]" && kind === "[object Object]" && refusedTag(value, tag)) return tag;
    if (mapGet(knownTags, kind) === true) return kind;
    const bySlots = slotKind(value);
    if (bySlots !== "[object Object]") return bySlots;
    let holder = value;
    while (holder !== null && !hasOwn(holder, symbolToStringTag)) holder = getPrototypeOf(holder);
    return holder === Object.prototype ? bySlots : kind;
  }

  const hostFunctions = {
    setTimeout,
    queueMicrotask,
    defineProperty,
    Proxy,
    WeakRef,
    rememberProxy(proxy, target, handler) {
      proxiesMade = true;
      weakMapSet(proxyTargets, proxy, target);
      weakMapSet(proxyHandlers, proxy, handler);
    },
    now: performance.now,
    isProxy: (value) => weakMapHas(proxyTargets, value),
    cloneKind,
    nameOfClone(error, name) {
      weakMapSet(clonedNames, error, name === undefined ? "Error" : stringSlice(toText(name), 0, 100));
    },
    nameInCopy: (error) => weakMapGet(clonedNames, error),
    receivedText,
    extra: (module) => loaders[module](),
  };

  // The functions an extra exports, and those its classes own, print as built-ins.
  function markBuiltIns(exported) {
    const names = getOwnPropertyNames(exported);
    for (let i = 0; i < names.length; i++) {
      const value = exported[names[i]];
      markOwnFunctions(value);
      if (typeof value === "function") markOwnFunctions(value.prototype);
    }
  }

  function markOwnFunctions(object) {
    if (object === null || (typeof object !== "object" && typeof object !== "function")) return;
    const names = getOwnPropertyNames(object);
    for (let i = 0; i < names.length; i++) {
      const descriptor = getOwnPropertyDescriptor(object, names[i]);
      if (typeof descriptor.value === "function") markBuiltIn(descriptor.value, false);
    }
  }

  function lazyGlobals(module, names, builtIns) {
    let exported;

    function load() {
      if (exported === undefined) {
        exported = evalExtra(module)(registerInspector, seeds, hostFunctions, captured);
        if (builtIns) markBuiltIns(exported);
      }
      return exported;
    }

    loaders[module] = load;

    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      // A program that froze or sealed the global object has left the getter in place: it hands out the value each time.
      const settle = function (value) {
        try {
          defineProperty(globalThis, name, { value, writable: true, configurable: true, enumerable: false });
        } catch (ignored) {}
        return value;
      };
      defineProperty(globalThis, name, {
        get() {
          return settle(load()[name]);
        },
        set: settle,
        configurable: true,
        enumerable: false,
      });
    }
  }

  // Methods the engine does not have, each taken from an extra. Each one is a stub
  // until the program calls one of them: then the extra is evaluated once and
  // every method it returns takes the place of its stub.
  function lazyMethods(module, entries) {
    let exported;

    function load() {
      if (exported === undefined) {
        exported = evalExtra(module)(registerInspector, seeds, hostFunctions, captured);
        for (let i = 0; i < entries.length; i++) {
          const owner = entries[i][0];
          const name = entries[i][1];
          markBuiltIn(exported[name], false);
          // A frozen owner keeps its stub, which hands the call on to the method of the extra.
          try {
            defineProperty(owner, name, { value: exported[name], writable: true, configurable: true, enumerable: false });
          } catch (ignored) {}
        }
      }
      return exported;
    }

    for (let i = 0; i < entries.length; i++) {
      const [owner, name, length] = entries[i];
      const stub = {
        [name]() {
          return reflectApply(load()[name], this, arguments);
        },
      }[name];
      defineProperty(stub, "length", { value: length, configurable: true });
      markBuiltIn(stub, false);
      defineProperty(owner, name, { value: stub, writable: true, configurable: true, enumerable: false });
    }
  }

  // A built-in method that is replaced by one from an extra, evaluated the
  // first time the method is called. A call that `plain` accepts is one the engine
  // answers as the extra would, so it goes to the engine and the extra is not
  // evaluated for it; should the engine throw, the extra gets the call to word the error.
  function lazyMethod(module, owner, name, plain) {
    const original = owner[name];
    let everything;
    // The extra is evaluated once, and what it exports besides the method is handed to the other extras.
    const load = () => {
      if (everything === undefined) everything = evalExtra(module)(original, owner, zoneInfo, captured);
      return everything;
    };
    if (loaders[module] === undefined) loaders[module] = load;
    const stub = {
      [name]() {
        if (plain !== undefined && plain(this, arguments[0], arguments[1])) {
          try {
            return reflectApply(original, this, arguments);
          } catch (ignored) {}
        }
        return reflectApply(load()[name], this, arguments);
      },
    }[name];
    defineProperty(stub, "length", { value: original.length, configurable: true });
    markBuiltIn(stub, false);

    defineProperty(owner, name, { value: stub, writable: true, configurable: true, enumerable: false });
  }

  // The engine reports a stack overflow as an InternalError. Node has a RangeError
  // for it, which is what programs test for, so the engine's errors are made to
  // look like one in that case.
  const internalErrorPrototype = InternalError.prototype;
  Object.setPrototypeOf(internalErrorPrototype, RangeError.prototype);
  defineProperty(internalErrorPrototype, "name", {
    get() {
      return this.message === STACK_OVERFLOW ? "RangeError" : "InternalError";
    },
    set(value) {
      defineProperty(this, "name", { value, writable: true, configurable: true, enumerable: false });
    },
    configurable: true,
    enumerable: false,
  });
  // Node has no InternalError, and no source position on every function.
  delete globalThis.InternalError;
  delete Function.prototype.fileName;
  delete Function.prototype.lineNumber;
  delete Function.prototype.columnNumber;
  // In Node what Iterator.concat returns is an iterator helper like any other.
  if (typeof Iterator.concat === "function") {
    Object.defineProperty(getPrototypeOf(Iterator.concat()), Symbol.toStringTag, { value: "Iterator Helper", configurable: true });
  }

  // A program that turns an error into text, with String(error), a template or +,
  // reaches the engine's words through this method. It gives the ones Node gives, as
  // printing the error does.
  const engineErrorToString = Error.prototype.toString;
  const errorToString = {
    toString() {
      const text = reflectApply(engineErrorToString, this, []);
      try {
        const own = getOwnPropertyDescriptor(this, "message");
        if (own === undefined || typeof own.value !== "string" || own.value === "" || !endsWith(text, own.value)) return text;
        const message = own.value;
        const prefix = stringSlice(text, 0, text.length - message.length);
        const name = prefix === "" ? "" : stringSlice(prefix, 0, prefix.length - 2);
        const words = name === "RangeError" && message === STACK_OVERFLOW && getPrototypeOf(this) === internalErrorPrototype
          ? "Maximum call stack size exceeded"
          : wordingOf(this, name, message);
        return words === message ? text : prefix + words;
      } catch (ignored) {
        return text;
      }
    },
  }.toString;
  defineProperty(Error.prototype, "toString", { value: errorToString, writable: true, configurable: true, enumerable: false });
  markBuiltIn(errorToString, false);

  // Custom error classes call this in their constructors. An error has the frames
  // the engine gave it when it was made, and keeps them under a new first line. The
  // engine has none to hand over for another object, which gets only that line.
  defineProperty(Error, "captureStackTrace", {
    value: function captureStackTrace(target) {
      if ((typeof target !== "object" || target === null) && typeof target !== "function") {
        throw new NativeTypeError("Invalid argument");
      }
      let stack = errorText(target, { cut: false });
      if (isErrorLike(target)) {
        const frames = framesOf(target);
        if (frames !== "") {
          stack += "\n";
          weakMapSet(stackHeads, target, stack);
          stack += endsWith(frames, "\n") ? stringSlice(frames, 0, frames.length - 1) : frames;
        }
      }
      defineProperty(target, "stack", { value: stack, writable: true, configurable: true, enumerable: false });
    },
    writable: true,
    configurable: true,
    enumerable: false,
  });

  // Closing an iterator helper (map, filter, drop and the others) whose source is
  // an Array, Map, Set or String iterator throws "not a function" in the engine,
  // because those have no return method. some, find, every, break and
  // destructuring all close the helper, so they failed unless the whole iterator
  // was read. A source without return has nothing to close.
  {
    const helperPrototype = getPrototypeOf([].values().map((value) => value));
    const helperReturn = helperPrototype.return;
    defineProperty(helperPrototype, "return", {
      value: {
        return() {
          try {
            return reflectApply(helperReturn, this, []);
          } catch (error) {
            if (isPrototypeOfObject(TypeError.prototype, error) && error.message === "not a function") return { value: undefined, done: true };
            throw error;
          }
        },
      }.return,
      writable: true,
      configurable: true,
      enumerable: false,
    });
  }

  // The error that Promise.any rejects with has no message in the engine. Only
  // that method is wrapped, so ordinary promises cost what they did.
  const promiseAny = Promise.any;
  const AggregateErrorClass = AggregateError;
  defineProperty(Promise, "any", {
    value: {
      any(values) {
        return promiseThen(reflectApply(promiseAny, this, [values]), undefined, function (error) {
          if (isPrototypeOfObject(AggregateErrorClass.prototype, error) && !hasOwn(error, "message") && hasOwn(error, "errors")) {
            defineProperty(error, "message", { value: "All promises were rejected", writable: true, configurable: true, enumerable: false });
          }
          throw error;
        });
      },
    }.any,
    writable: true,
    configurable: true,
    enumerable: false,
  });

  lazyMethod("collate", String.prototype, "localeCompare");
  lazyMethod("casing", String.prototype, "toLocaleUpperCase");
  lazyMethod("casing", String.prototype, "toLocaleLowerCase");
  // The date extra writes the three locale methods of Date.prototype, and the parts
  // Intl.DateTimeFormat uses, so it is evaluated once, by the first call of any of them.
  const engineDate = {
    toLocaleString: Date.prototype.toLocaleString,
    toLocaleDateString: Date.prototype.toLocaleDateString,
    toLocaleTimeString: Date.prototype.toLocaleTimeString,
  };
  let dateExtra;
  function loadDate() {
    if (dateExtra === undefined) dateExtra = evalExtra("date")(engineDate, zoneInfo, captured);
    return dateExtra;
  }
  loaders.date = loadDate;
  for (const name of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]) {
    const stub = {
      [name]() {
        return reflectApply(loadDate()[name], this, arguments);
      },
    }[name];
    defineProperty(stub, "length", { value: engineDate[name].length, configurable: true });
    defineProperty(Date.prototype, name, { value: stub, writable: true, configurable: true, enumerable: false });
  }
  lazyMethod("datestring", Date.prototype, "toString");
  lazyMethod("datestring", Date.prototype, "toTimeString");
  lazyMethod("number", Number.prototype, "toLocaleString");
  lazyMethod("number", BigInt.prototype, "toLocaleString");
  // The calls that cannot end in a message the engine words differently.
  const whole = (value, min, max) => typeof value === "number" && value >= min && value <= max && value % 1 === 0;
  const digitsFrom = (min) => (self, digits) => typeof self === "number" && (digits === undefined || whole(digits, min, 100));
  lazyMethod("ranges", String.prototype, "repeat", (self, count) =>
    typeof self === "string" && self.length > 0 && whole(count, 0, 536870888 / self.length));
  lazyMethod("ranges", Number.prototype, "toFixed", digitsFrom(0));
  lazyMethod("ranges", Number.prototype, "toPrecision", digitsFrom(1));
  lazyMethod("ranges", Number.prototype, "toExponential", digitsFrom(0));
  // In a radix other than 10 the engine's digits are right only for whole numbers a double holds exactly.
  lazyMethod("ranges", Number.prototype, "toString", (self, radix) =>
    typeof self === "number" && (radix === undefined || radix === 10 || (whole(radix, 2, 36) && whole(self, -MAX_SAFE_INTEGER, MAX_SAFE_INTEGER))));
  // The engine says "expecting hex digit" where Node says "URI malformed", so the message of
  // its own error is changed. Programs call these in loops, so they are wrapped here rather
  // than in an extra. The argument is turned into text first, so that an error of its own
  // toString keeps its message.
  for (const native of [decodeURI, decodeURIComponent, encodeURI, encodeURIComponent]) {
    const name = native.name;
    const wrapper = {
      [name](text) {
        // Not a template literal, which the engine reads through String.prototype.concat. A
        // symbol goes to the function as it is, which refuses it.
        const string = typeof text === "symbol" ? text : toText(text);
        try {
          return native(string);
        } catch (error) {
          if (error.name === "URIError") error.message = "URI malformed";
          throw error;
        }
      },
    }[name];
    markBuiltIn(wrapper, false);
    defineProperty(globalThis, name, { value: wrapper, writable: true, configurable: true, enumerable: false });
  }
  // A reviver is given the source text of each value, which the extra finds.
  lazyMethod("jsonparse", JSON, "parse", (self, text, reviver) => typeof text === "string" && typeof reviver !== "function");
  lazyMethods("rawjson", [
    [JSON, "rawJSON", 1],
    [JSON, "isRawJSON", 1],
  ]);
  // JSON.stringify says "circular reference" and no more. When it does, the value is
  // walked again by an extra that finds the circle and words it as Node does. The
  // call itself goes straight to the engine's method.
  const engineStringify = JSON.stringify;
  let circular;
  const stringify = {
    stringify(value) {
      try {
        if (captured.rawJsonStringify !== undefined) return captured.rawJsonStringify(engineStringify, this, arguments);
        return reflectApply(engineStringify, this, arguments);
      } catch (error) {
        if (isPrototypeOfObject(TypeError.prototype, error) && error.message === "circular reference") {
          if (circular === undefined) circular = evalExtra("circular")(captured);
          let text = null;
          try {
            text = circular.describe(value);
          } catch (ignored) {}
          if (text !== null) throw new NativeTypeError(text);
        }
        throw error;
      }
    },
  }.stringify;
  defineProperty(stringify, "length", { value: 3, configurable: true });
  markBuiltIn(stringify, false);
  defineProperty(JSON, "stringify", { value: stringify, writable: true, configurable: true, enumerable: false });

  // Array.prototype.sort and toSorted with a comparator, for arrays of fewer than 64
  // elements, done the way V8 does them. The engine's sort is a merge sort, V8's an
  // insertion sort that starts from the run the array already has, and the two give
  // the same result only for a comparator that is consistent. A comparator such as
  // (a, b) => a > b is not, and what people see from it in Node is what V8's order of
  // comparisons makes of it. Longer arrays, array-likes and calls without a comparator
  // go to the engine.
  const SHORT_SORT = 64;
  // Below this length sort in place does not look for a run first: V8 inserts every element, starting with the second. toSorted always looks.
  const RUN_SORT = 8;

  // The comparator's answer as a number, with NaN taken as 0, as V8 takes it.
  function sortOrder(compare, a, b) {
    const answer = +compare(a, b);
    return answer !== answer ? 0 : answer;
  }

  function insertionSort(items, compare, minimumRun) {
    const length = items.length;
    // The run the array starts with, which is reversed in place when it goes down.
    let run = 1;
    if (length >= minimumRun) {
      run = 2;
      let previous = items[1];
      const descending = sortOrder(compare, previous, items[0]) < 0;
      for (let i = 2; i < length; i++) {
        const current = items[i];
        const answer = sortOrder(compare, current, previous);
        if (descending ? answer >= 0 : answer < 0) break;
        previous = current;
        run++;
      }
      if (descending) {
        for (let from = 0, to = run - 1; from < to; from++, to--) {
          const swap = items[from];
          items[from] = items[to];
          items[to] = swap;
        }
      }
    }
    // The rest is put in by binary insertion.
    for (let start = run; start < length; start++) {
      const pivot = items[start];
      let left = 0;
      let right = start;
      while (left < right) {
        const middle = left + ((right - left) >> 1);
        if (sortOrder(compare, pivot, items[middle]) < 0) right = middle;
        else left = middle + 1;
      }
      for (let at = start; at > left; at--) items[at] = items[at - 1];
      items[left] = pivot;
    }
  }

  const engineSort = Array.prototype.sort;
  const engineToSorted = Array.prototype.toSorted;

  const sortedInPlace = {
    sort(compare) {
      if (typeof compare !== "function" || !isArray(this) || this.length < 2 || this.length >= SHORT_SORT) {
        // V8 writes the elements back even when they are in order, so a frozen array or a string throws; the engine only writes what moved.
        if ((typeof this === "string" || (isArray(this) && !isExtensible(this))) && this.length >= 2) this[0] = this[0];
        return reflectApply(engineSort, this, arguments);
      }
      const length = this.length;
      const items = [];
      let undefineds = 0;
      for (let i = 0; i < length; i++) {
        if (!(i in this)) continue;
        const value = this[i];
        if (value === undefined) undefineds++;
        else items[items.length] = value;
      }
      insertionSort(items, compare, RUN_SORT);
      let at = 0;
      for (; at < items.length; at++) this[at] = items[at];
      for (let end = at + undefineds; at < end; at++) this[at] = undefined;
      for (; at < length; at++) delete this[at];
      return this;
    },
  }.sort;

  const sortedCopy = {
    toSorted(compare) {
      if (typeof compare !== "function" || !isArray(this) || this.length < 2 || this.length >= SHORT_SORT) {
        return reflectApply(engineToSorted, this, arguments);
      }
      const length = this.length;
      const items = [];
      let undefineds = 0;
      for (let i = 0; i < length; i++) {
        const value = this[i];
        if (value === undefined) undefineds++;
        else items[items.length] = value;
      }
      insertionSort(items, compare, 2);
      for (let i = 0; i < undefineds; i++) items[items.length] = undefined;
      return items;
    },
  }.toSorted;

  for (const [name, replacement, original] of [["sort", sortedInPlace, engineSort], ["toSorted", sortedCopy, engineToSorted]]) {
    defineProperty(replacement, "length", { value: original.length, configurable: true });
    markBuiltIn(replacement, false);
    defineProperty(Array.prototype, name, { value: replacement, writable: true, configurable: true, enumerable: false });
  }
  // A typed array of fewer than 64 elements sorted with a comparator is merged from the left halves, the way V8 does it,
  // so a comparator that logs its arguments sees V8's calls. The engine's order of comparisons is a different one, and
  // it is quicker for a long array, which is left to it.
  function mergeSort(items, from, to, compare) {
    const middle = from + ((to - from) >>> 1);
    if (middle - from > 1) mergeSort(items, from, middle, compare);
    if (to - middle > 1) mergeSort(items, middle, to, compare);
    const merged = [];
    let left = from;
    let right = middle;
    while (left < middle || right < to) {
      if (left < middle && right >= to) merged[merged.length] = items[left++];
      else if (left < middle) {
        if (sortOrder(compare, items[left], items[right]) <= 0) merged[merged.length] = items[left++];
        else merged[merged.length] = items[right++];
      } else merged[merged.length] = items[right++];
    }
    for (let i = 0; i < merged.length; i++) items[from + i] = merged[i];
  }

  function isShortTypedArray(value) {
    try {
      return typedArrayLength(value) < SHORT_SORT;
    } catch (ignored) {
      return false;
    }
  }

  function typedItems(array, compare) {
    const length = typedArrayLength(array);
    const items = [];
    for (let i = 0; i < length; i++) items[i] = array[i];
    if (length > 1) mergeSort(items, 0, length, compare);
    return items;
  }

  const engineTypedSort = TypedArray.prototype.sort;
  const engineTypedToSorted = TypedArray.prototype.toSorted;
  const typedSorted = {
    sort(compare) {
      if (typeof compare !== "function" || !isShortTypedArray(this)) return reflectApply(engineTypedSort, this, arguments);
      const items = typedItems(this, compare);
      for (let i = 0; i < items.length; i++) this[i] = items[i];
      return this;
    },
  }.sort;
  const typedCopy = {
    toSorted(compare) {
      if (typeof compare !== "function" || !isShortTypedArray(this)) return reflectApply(engineTypedToSorted, this, arguments);
      const items = typedItems(this, compare);
      const copy = reflectApply(engineTypedToSorted, this, []);
      for (let i = 0; i < items.length; i++) copy[i] = items[i];
      return copy;
    },
  }.toSorted;
  for (const [name, replacement, original] of [["sort", typedSorted, engineTypedSort], ["toSorted", typedCopy, engineTypedToSorted]]) {
    defineProperty(replacement, "length", { value: original.length, configurable: true });
    markBuiltIn(replacement, false);
    defineProperty(TypedArray.prototype, name, { value: replacement, writable: true, configurable: true, enumerable: false });
  }
  // RegExp.escape as the specification has it. The engine's escapes every character above
  // U+007F, where only white space, line terminators and half of a surrogate pair are escaped.
  const hexDigits = "0123456789abcdef";
  const hexOf = (code, width) => {
    let out = "";
    for (let shift = (width - 1) * 4; shift >= 0; shift -= 4) out += hexDigits[(code >> shift) & 15];
    return out;
  };
  if (typeof RegExp.escape === "function") {
    const escapeRegExp = {
      escape(text) {
        if (typeof text !== "string") throw new NativeTypeError("input argument must be a string");
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const c = text[i];
          const code = stringCharCodeAt(c, 0);
          if (i === 0 && ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || (c >= "0" && c <= "9"))) out += "\\x" + hexOf(code, 2);
          else if (stringIndexOf("^$\\.*+?()[]{}|/", c) !== -1) out += "\\" + c;
          else if (c === "\t") out += "\\t";
          else if (c === "\n") out += "\\n";
          else if (c === "\v") out += "\\v";
          else if (c === "\f") out += "\\f";
          else if (c === "\r") out += "\\r";
          else if (stringIndexOf(",-=<>#&!%:;@~'`\"", c) !== -1 || regExpTest(/\s/, c)) out += code <= 255 ? "\\x" + hexOf(code, 2) : "\\u" + hexOf(code, 4);
          else if (code >= 0xd800 && code <= 0xdfff) {
            const next = i + 1 < text.length ? stringCharCodeAt(text, i + 1) : 0;
            if (code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) out += c + text[++i];
            else out += "\\u" + hexOf(code, 4);
          } else out += c;
        }
        return out;
      },
    }.escape;
    defineProperty(escapeRegExp, "length", { value: 1, configurable: true });
    markBuiltIn(escapeRegExp, false);
    defineProperty(RegExp, "escape", { value: escapeRegExp, writable: true, configurable: true, enumerable: false });
  }
  lazyMethod("arrays", Array.prototype, "join");
  lazyMethod("arrays", Array.prototype, "toLocaleString");
  lazyMethod("arrays", Object.getPrototypeOf(Uint8Array.prototype), "toLocaleString");
  // The formatters the extras install are read once they are in place, so these
  // reach the extras and not the engine's own methods.
  captured.localeCompare = uncurry(String.prototype.localeCompare);
  captured.collationPart = (name, root) => evalExtra(name)(captured, root);
  captured.numberToLocaleString = uncurry(Number.prototype.toLocaleString);
  captured.numberToFixed = numberToFixed;
  captured.bigintToLocaleString = uncurry(BigInt.prototype.toLocaleString);
  captured.dateToLocaleString = uncurry(Date.prototype.toLocaleString);
  captured.dateToLocaleDateString = uncurry(Date.prototype.toLocaleDateString);
  captured.dateToLocaleTimeString = uncurry(Date.prototype.toLocaleTimeString);
  lazyGlobals("clone", ["structuredClone"]);
  lazyGlobals("proxy", ["Proxy"]);
  lazyGlobals("digest", []);
  lazyGlobals("encoding", ["TextEncoder", "TextDecoder", "atob", "btoa"]);
  // The class is read through the getter lazyGlobals defined, so the first call loads the
  // extra and later calls return the same class whatever the program has done to the global.
  const textEncoderGetter = getOwnPropertyDescriptor(globalThis, "TextEncoder").get;
  captured.textEncoderClass = function () {
    return reflectApply(textEncoderGetter, globalThis, []);
  };
  lazyGlobals("url", ["URL", "URLSearchParams"]);
  lazyGlobals("crypto", ["crypto"]);
  lazyGlobals("intl", ["Intl"]);
  lazyGlobals("relativetime", []);
  lazyGlobals("events", ["DOMException", "Event", "CustomEvent", "EventTarget", "AbortController", "AbortSignal"]);
  lazyGlobals("weakref", ["WeakRef"]);
  lazyGlobals("bigint", ["BigInt"], true);
  lazyGlobals("buffer", ["Buffer"], true);
  lazyGlobals("disposable", ["DisposableStack", "AsyncDisposableStack", "SuppressedError"]);
  lazyGlobals("blob", ["Blob", "File"]);
  lazyMethods("bytes", [
    [Uint8Array, "fromBase64", 1],
    [Uint8Array, "fromHex", 1],
    [Uint8Array.prototype, "toBase64", 0],
    [Uint8Array.prototype, "toHex", 0],
    [Uint8Array.prototype, "setFromBase64", 1],
    [Uint8Array.prototype, "setFromHex", 1],
  ]);
  lazyMethods("fromasync", [[Array, "fromAsync", 1]]);
  lazyMethods("html", [
    ...["anchor", "fontcolor", "fontsize", "link"].map((name) => [String.prototype, name, 1]),
    ...["big", "blink", "bold", "fixed", "italics", "small", "strike", "sub", "sup"].map((name) => [String.prototype, name, 0]),
  ]);

  // The symbols for explicit resource management, which the engine has not got.
  for (const name of ["dispose", "asyncDispose"]) {
    if (Symbol[name] === undefined) {
      Object.defineProperty(Symbol, name, { value: Symbol("Symbol." + name), writable: false, configurable: false, enumerable: false });
    }
  }
  captured.symbolDispose = Symbol.dispose;
  captured.symbolAsyncDispose = Symbol.asyncDispose;
  // Node gives iterators these, so that leaving a `using` block closes a generator.
  {
    const asyncIteratorPrototype = Object.getPrototypeOf(Object.getPrototypeOf(async function* () {}).prototype);
    const methods = {
      [Symbol.dispose]() {
        const close = this.return;
        if (close !== undefined && close !== null) reflectApply(close, this, []);
      },
      async [Symbol.asyncDispose]() {
        const close = this.return;
        if (close !== undefined && close !== null) await reflectApply(close, this, [undefined]);
      },
    };
    for (const [prototype, symbol] of [[Iterator.prototype, Symbol.dispose], [asyncIteratorPrototype, Symbol.asyncDispose]]) {
      Object.defineProperty(prototype, symbol, { value: methods[symbol], writable: true, configurable: true, enumerable: false });
      markBuiltIn(methods[symbol], false);
    }
  }
  // A timer is disposable in Node: leaving a `using` block clears it.
  for (const [handles, clear] of [[Timeout, clearTimeout], [Immediate, clearImmediate]]) {
    const dispose = { [Symbol.dispose]() { clear(this); } }[Symbol.dispose];
    Object.defineProperty(handles.prototype, Symbol.dispose, { value: dispose, writable: true, configurable: true, enumerable: false });
    markBuiltIn(dispose, false);
  }

  for (const [name, value] of [
    ["setTimeout", setTimeout],
    ["clearTimeout", clearTimeout],
    ["setInterval", setInterval],
    ["clearInterval", clearInterval],
    ["setImmediate", setImmediate],
    ["clearImmediate", clearImmediate],
    ["queueMicrotask", queueMicrotask],
    ["performance", performance],
    ["global", globalThis],
  ]) {
    Object.defineProperty(globalThis, name, { value, writable: true, configurable: true, enumerable: false });
    if (typeof value === "function") markBuiltIn(value, false);
  }

  // A built-in prints as Node prints it, on one line with no body: function max() { [native code] }.
  // A bound function is anonymous there, whatever its target was called. A program's own
  // functions keep their source as they are.
  const engineFunctionSource = Function.prototype.toString;
  const nativeBody = /\{\n    \[native code\]\n\}$/;
  const boundHead = /^function bound [^\n]*\(\)(?= \{\n)/;
  const functionSource = {
    toString() {
      if (weakMapHas(builtInText, this)) return weakMapGet(builtInText, this);
      if (typeof this !== "function") throw new TypeError("Function.prototype.toString requires that 'this' be a Function");
      const text = reflectApply(engineFunctionSource, this, []);
      return regExpTest(nativeBody, text) ? ownReplace(ownReplace(text, boundHead, "function ()"), nativeBody, "{ [native code] }") : text;
    },
  }.toString;
  Object.defineProperty(Function.prototype, "toString", { value: functionSource, writable: true, configurable: true, enumerable: false });

  for (let i = 0; i < errorClasses.length; i++) markBuiltIn(errorClasses[i], false);
  collectBuiltInNames();

  api.begin = begin;
  api.finish = finish;
  api.fail = fail;
  api.advance = advance;
  api.fire = fire;
  api.uncaught = uncaught;
  api.source = setSource;
})
