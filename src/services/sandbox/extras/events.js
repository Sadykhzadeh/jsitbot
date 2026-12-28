// DOMException, Event, CustomEvent, EventTarget, AbortController and
// AbortSignal, for the guest. Evaluated the first time the code asks for one of
// them; see lazyGlobals in guest.js. Returns the globals it defines.
//
// There is no tree to bubble through, so an event is only ever delivered to the
// target it is dispatched on, and `capture` is only part of a listener's
// identity, as it is in Node. AbortSignal.timeout counts on the sandbox clock,
// like setTimeout, and holds the run open until it fires.
(function (register, seed, host, builtins) {
  "use strict";

  const setTimeout = host.setTimeout;
  const queueMicrotask = host.queueMicrotask;
  const now = host.now;
  const defineProperty = host.defineProperty;

  function define(object, name, value) {
    defineProperty(object, name, { value, writable: true, configurable: true, enumerable: false });
  }

  // An error of the kind Node throws, with the code it sets on it.
  function nodeError(Type, code, message) {
    const error = new Type(message);
    error.code = code;
    return error;
  }

  // What Node says about the value it refused, as in "Received type string ('x')".
  function describe(value) {
    if (value === undefined || value === null) return builtins.string(value);
    if (typeof value === "function") return "function " + value.name;
    if (typeof value === "object") {
      const name = value.constructor && value.constructor.name;
      return "an instance of " + (name ? name : "Object");
    }
    if (typeof value === "string") return "type string ('" + (value.length > 25 ? builtins.slice(value, 0, 25) + "..." : value) + "')";
    return "type " + typeof value + " (" + (value === 0 && 1 / value < 0 ? "-0" : builtins.string(value)) + (typeof value === "bigint" ? "n" : "") + ")";
  }

  // A number the way Node prints it in a range error: thousands set apart by underscores above 2 ** 32.
  function grouped(number) {
    let text = builtins.string(number < 0 ? -number : number);
    if (number > 4294967296 || number < -4294967296) {
      let out = "";
      for (let i = 0; i < text.length; i++) {
        if (i > 0 && (text.length - i) % 3 === 0) out += "_";
        out += text[i];
      }
      text = out;
    }
    return (number < 0 ? "-" : "") + text;
  }

  function invalidThis(name) {
    return nodeError(builtins.TypeError, "ERR_INVALID_THIS", 'Value of "this" must be of type ' + name);
  }

  // String() describes a symbol, where the types and names Node reads refuse one with a TypeError.
  function toText(value) {
    if (typeof value === "symbol") throw new builtins.TypeError("Cannot convert a Symbol value to a string");
    return `${value}`;
  }

  function isObject(value) {
    return value !== null && (typeof value === "object" || typeof value === "function");
  }

  function checkListener(callback) {
    if (callback !== null && callback !== undefined && typeof callback !== "function" && typeof callback !== "object") {
      throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "listener" argument must be an instance of EventListener. Received ' + describe(callback));
    }
  }

  function checkInit(init) {
    if (init !== undefined && init !== null && (typeof init !== "object" || builtins.isArray(init))) {
      throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "options" argument must be of type object. Received ' + describe(init));
    }
  }

  function tag(Class, name) {
    defineProperty(Class.prototype, builtins.symbolToStringTag, { value: name, configurable: true });
  }

  let domStateOf;

  const CODES = [
    ["IndexSizeError", 1, "INDEX_SIZE_ERR"],
    ["", 2, "DOMSTRING_SIZE_ERR"],
    ["HierarchyRequestError", 3, "HIERARCHY_REQUEST_ERR"],
    ["WrongDocumentError", 4, "WRONG_DOCUMENT_ERR"],
    ["InvalidCharacterError", 5, "INVALID_CHARACTER_ERR"],
    ["", 6, "NO_DATA_ALLOWED_ERR"],
    ["NoModificationAllowedError", 7, "NO_MODIFICATION_ALLOWED_ERR"],
    ["NotFoundError", 8, "NOT_FOUND_ERR"],
    ["NotSupportedError", 9, "NOT_SUPPORTED_ERR"],
    ["InUseAttributeError", 10, "INUSE_ATTRIBUTE_ERR"],
    ["InvalidStateError", 11, "INVALID_STATE_ERR"],
    ["SyntaxError", 12, "SYNTAX_ERR"],
    ["InvalidModificationError", 13, "INVALID_MODIFICATION_ERR"],
    ["NamespaceError", 14, "NAMESPACE_ERR"],
    ["InvalidAccessError", 15, "INVALID_ACCESS_ERR"],
    ["", 16, "VALIDATION_ERR"],
    ["TypeMismatchError", 17, "TYPE_MISMATCH_ERR"],
    ["SecurityError", 18, "SECURITY_ERR"],
    ["NetworkError", 19, "NETWORK_ERR"],
    ["AbortError", 20, "ABORT_ERR"],
    ["URLMismatchError", 21, "URL_MISMATCH_ERR"],
    ["QuotaExceededError", 22, "QUOTA_EXCEEDED_ERR"],
    ["TimeoutError", 23, "TIMEOUT_ERR"],
    ["InvalidNodeTypeError", 24, "INVALID_NODE_TYPE_ERR"],
    ["DataCloneError", 25, "DATA_CLONE_ERR"],
  ];

  class DOMException extends builtins.Error {
    #name;
    #message;
    #code;

    constructor(message = "", options = "Error") {
      const detailed = typeof options === "object" && options !== null;
      const name = toText(detailed ? options.name : options);
      super(toText(message), detailed && "cause" in options ? { cause: options.cause } : undefined);

      let code = 0;
      for (let i = 0; i < CODES.length; i++) {
        if (CODES[i][0] === name && name !== "") code = CODES[i][1];
      }
      // Node keeps these on the prototype, so only the stack (and the cause) are the error's own.
      this.#message = this.message;
      delete this.message;
      this.#name = name;
      this.#code = code;
    }

    get name() {
      return domState(this)[0];
    }

    get message() {
      return domState(this)[1];
    }

    get code() {
      return domState(this)[2];
    }

    static {
      domStateOf = (error) => (isObject(error) && #name in error ? [error.#name, error.#message, error.#code] : undefined);
    }
  }

  function domState(error) {
    const state = domStateOf(error);
    if (state === undefined) throw nodeError(builtins.TypeError, "ERR_INVALID_THIS", 'Value of "this" must be of DOMException');
    return state;
  }

  tag(DOMException, "DOMException");
  defineProperty(DOMException.prototype, "name", { enumerable: true });
  defineProperty(DOMException.prototype, "message", { enumerable: true });
  defineProperty(DOMException.prototype, "code", { enumerable: true });
  for (let i = 0; i < CODES.length; i++) {
    const constant = { value: CODES[i][1], enumerable: true };
    defineProperty(DOMException, CODES[i][2], constant);
    defineProperty(DOMException.prototype, CODES[i][2], constant);
  }

  // Reads and changes what an Event or an EventTarget keeps to itself. Each is
  // handed out by the class that owns the private field, and throws a
  // TypeError for anything that is not one of its instances.
  let eventState;
  let listenersOf;
  let signalAbort;
  let signalIsAborted;

  class Event {
    #state;

    static {
      eventState = (event) => {
        if (isObject(event) && #state in event) return event.#state;
        throw invalidThis("Event");
      };
    }

    constructor(type, init) {
      if (arguments.length === 0) {
        throw nodeError(builtins.TypeError, "ERR_MISSING_ARGS", 'The "type" argument must be specified');
      }
      checkInit(init);
      this.#state = {
        type: toText(type),
        bubbles: !!(init && init.bubbles),
        cancelable: !!(init && init.cancelable),
        composed: !!(init && init.composed),
        target: null,
        currentTarget: null,
        phase: 0,
        canceled: false,
        stopped: false,
        halted: false,
        passive: false,
        dispatching: false,
        timeStamp: now(),
      };
    }

    get type() {
      return eventState(this).type;
    }

    get target() {
      return eventState(this).target;
    }

    get srcElement() {
      return eventState(this).target;
    }

    get currentTarget() {
      return eventState(this).currentTarget;
    }

    get eventPhase() {
      return eventState(this).phase;
    }

    get bubbles() {
      return eventState(this).bubbles;
    }

    get cancelable() {
      return eventState(this).cancelable;
    }

    get composed() {
      return eventState(this).composed;
    }

    get defaultPrevented() {
      return eventState(this).canceled;
    }

    get isTrusted() {
      return false;
    }

    get timeStamp() {
      return eventState(this).timeStamp;
    }

    composedPath() {
      const state = eventState(this);
      return state.dispatching ? [state.currentTarget] : [];
    }

    preventDefault() {
      const state = eventState(this);
      if (state.cancelable && !state.passive) state.canceled = true;
    }

    stopPropagation() {
      eventState(this).halted = true;
    }

    stopImmediatePropagation() {
      const state = eventState(this);
      state.stopped = true;
      state.halted = true;
    }

    get cancelBubble() {
      return eventState(this).halted;
    }

    set cancelBubble(value) {
      const state = eventState(this);
      if (value) state.halted = true;
    }

    get returnValue() {
      return !eventState(this).canceled;
    }

    set returnValue(value) {
      if (!value) this.preventDefault();
    }

    initEvent(type, bubbles = false, cancelable = false) {
      const state = eventState(this);
      if (arguments.length === 0) throw nodeError(builtins.TypeError, "ERR_MISSING_ARGS", 'The "type" argument must be specified');
      if (state.dispatching) return;
      state.type = toText(type);
      state.bubbles = !!bubbles;
      state.cancelable = !!cancelable;
      state.canceled = false;
    }
  }

  tag(Event, "Event");
  const PHASES = ["NONE", "CAPTURING_PHASE", "AT_TARGET", "BUBBLING_PHASE"];
  for (let value = 0; value < PHASES.length; value++) {
    defineProperty(Event, PHASES[value], { value, enumerable: true });
  }

  class CustomEvent extends Event {
    #detail;

    constructor(type, init) {
      if (arguments.length === 0) super();
      else super(type, init);
      this.#detail = init && init.detail !== undefined ? init.detail : null;
    }

    get detail() {
      if (!(isObject(this) && #detail in this)) throw invalidThis("CustomEvent");
      return this.#detail;
    }
  }

  tag(CustomEvent, "CustomEvent");

  function normalize(options) {
    if (typeof options === "object" && options !== null) {
      return {
        capture: !!options.capture,
        once: !!options.once,
        passive: !!options.passive,
        signal: options.signal,
      };
    }
    return { capture: !!options, once: false, passive: false, signal: undefined };
  }

  function find(list, callback, capture) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].callback === callback && list[i].capture === capture) return i;
    }
    return -1;
  }

  function addListener(target, type, callback, capture, once, passive) {
    const listeners = listenersOf(target);
    const list = builtins.mapGet(listeners, type);
    if (list === undefined) {
      builtins.mapSet(listeners, type, [{ callback, capture, once, passive, removed: false, next: undefined }]);
    } else if (find(list, callback, capture) === -1) {
      const record = { callback, capture, once, passive, removed: false, next: undefined };
      if (list.length > 0) list[list.length - 1].next = record;
      list[list.length] = record;
    }
  }

  function removeListener(target, type, callback, capture) {
    const list = builtins.mapGet(listenersOf(target), type);
    if (list === undefined) return;
    const at = find(list, callback, capture);
    if (at === -1) return;
    const record = list[at];
    record.removed = true;
    if (at > 0) list[at - 1].next = record.next;
    builtins.splice(list, at, 1);
  }

  function report(error) {
    queueMicrotask(() => {
      throw error;
    });
  }

  function dispatch(target, event) {
    const state = eventState(event);
    if (state.dispatching) {
      throw nodeError(builtins.Error, "ERR_EVENT_RECURSION", 'The event "' + state.type + '" is already being dispatched');
    }

    state.dispatching = true;
    state.target = target;
    state.currentTarget = target;
    state.phase = 2;
    state.stopped = false;

    const list = builtins.mapGet(listenersOf(target), state.type);
    // The list is walked as it is while the listeners run, as Node does: one added by a listener
    // that is not the last is run in this dispatch, and the next one is read before each runs.
    let listener = list === undefined || list.length === 0 ? undefined : list[0];
    let following;
    for (; listener !== undefined && !state.stopped; listener = following) {
      following = listener.next;
      if (listener.removed) continue;
      if (listener.once) removeListener(target, state.type, listener.callback, listener.capture);

      state.passive = listener.passive;
      try {
        const callback = listener.callback;
        if (typeof callback === "function") {
          builtins.apply(callback, target, [event]);
        } else {
          const handle = callback.handleEvent;
          if (typeof handle !== "function") throw new builtins.TypeError("The \"handleEvent\" property must be a function");
          builtins.apply(handle, callback, [event]);
        }
      } catch (error) {
        report(error);
      }
    }

    state.passive = false;
    state.dispatching = false;
    state.currentTarget = null;
    state.phase = 0;
    return !state.canceled;
  }

  class EventTarget {
    #listeners = new builtins.SafeMap();

    static {
      listenersOf = (target) => {
        if (isObject(target) && #listeners in target) return target.#listeners;
        throw invalidThis("EventTarget");
      };
    }

    addEventListener(type, callback, options) {
      listenersOf(this);
      if (arguments.length < 2) {
        throw nodeError(builtins.TypeError, "ERR_MISSING_ARGS", 'The "type" and "listener" arguments must be specified');
      }
      checkListener(callback);
      if (callback === null || callback === undefined) return;

      // A boolean is the capture flag and any object holds the options; Node refuses the rest.
      if (options !== undefined && typeof options !== "boolean" && options !== null && !isObject(options)) {
        throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "options" argument must be of type object. Received ' + describe(options));
      }
      const { capture, once, passive, signal } = normalize(options);
      if (signal !== undefined) {
        let aborted;
        try {
          aborted = signalIsAborted(signal);
        } catch (ignored) {
          throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "options.signal" property must be an instance of AbortSignal. Received ' + describe(signal));
        }
        if (aborted) return;
        const name = toText(type);
        addListener(this, name, callback, capture, once, passive);
        addListener(signal, "abort", () => removeListener(this, name, callback, capture), false, true, false);
        return;
      }
      addListener(this, toText(type), callback, capture, once, passive);
    }

    removeEventListener(type, callback, options) {
      listenersOf(this);
      if (arguments.length < 2) {
        throw nodeError(builtins.TypeError, "ERR_MISSING_ARGS", 'The "type" and "listener" arguments must be specified');
      }
      checkListener(callback);
      if (callback === null || callback === undefined) return;
      removeListener(this, toText(type), callback, normalize(options).capture);
    }

    dispatchEvent(event) {
      listenersOf(this);
      if (arguments.length === 0) throw nodeError(builtins.TypeError, "ERR_MISSING_ARGS", 'The "event" argument must be specified');
      if (!(event instanceof Event)) {
        throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "event" argument must be an instance of Event. Received ' + describe(event));
      }
      return dispatch(this, event);
    }
  }

  tag(EventTarget, "EventTarget");

  let constructing = false;

  class AbortSignal extends EventTarget {
    #aborted = false;
    #reason = undefined;
    #handler = null;
    #wrapped = false;
    #dependents = [];

    static {
      signalIsAborted = (signal) => signal.#aborted;
      signalAbort = (signal, reason) => {
        if (signal.#aborted) return;
        signal.#aborted = true;
        signal.#reason = reason;
        dispatch(signal, new Event("abort"));
        const dependents = signal.#dependents;
        for (let i = 0; i < dependents.length; i++) signalAbort(dependents[i], reason);
      };
    }

    constructor() {
      if (!constructing) throw nodeError(builtins.TypeError, "ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
      super();
    }

    get aborted() {
      if (!(isObject(this) && #aborted in this)) throw invalidThis("AbortSignal");
      return this.#aborted;
    }

    get reason() {
      if (!(isObject(this) && #aborted in this)) throw invalidThis("AbortSignal");
      return this.#reason;
    }

    get onabort() {
      if (!(isObject(this) && #aborted in this)) throw invalidThis("EventTarget");
      return this.#handler;
    }

    set onabort(handler) {
      if (!(isObject(this) && #aborted in this)) throw invalidThis("EventTarget");
      this.#handler = typeof handler === "function" ? handler : null;
      if (this.#handler !== null && !this.#wrapped) {
        this.#wrapped = true;
        addListener(
          this,
          "abort",
          (event) => {
            const current = this.#handler;
            if (current !== null) builtins.apply(current, this, [event]);
          },
          false,
          false,
          false,
        );
      }
    }

    throwIfAborted() {
      if (!(isObject(this) && #aborted in this)) throw invalidThis("AbortSignal");
      if (this.#aborted) throw this.#reason;
    }

    static abort(reason) {
      const signal = newSignal();
      signalAbort(signal, arguments.length === 0 || reason === undefined ? abortError() : reason);
      return signal;
    }

    static timeout(delay) {
      if (typeof delay !== "number") {
        throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", 'The "delay" argument must be of type number. Received ' + describe(delay));
      }
      const milliseconds = delay;
      if (!builtins.numberIsInteger(milliseconds)) {
        throw nodeError(builtins.RangeError, "ERR_OUT_OF_RANGE", 'The value of "delay" is out of range. It must be an integer. Received ' + builtins.string(milliseconds));
      }
      if (milliseconds < 0 || milliseconds > 4294967295) {
        throw nodeError(builtins.RangeError, "ERR_OUT_OF_RANGE", 'The value of "delay" is out of range. It must be >= 0 && <= 4294967295. Received ' + grouped(milliseconds));
      }
      const signal = newSignal();
      setTimeout(
        () => signalAbort(signal, new DOMException("The operation was aborted due to timeout", "TimeoutError")),
        milliseconds,
      );
      return signal;
    }

    static any(signals) {
      if (signals === null || typeof signals !== "object" || typeof signals[builtins.symbolIterator] !== "function") {
        throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", "signals cannot be converted to sequence.");
      }
      const list = [];
      for (const signal of signals) {
        try {
          signalIsAborted(signal);
        } catch (ignored) {
          throw nodeError(builtins.TypeError, "ERR_INVALID_ARG_TYPE", "signals[" + list.length + "] is not of type AbortSignal.");
        }
        list[list.length] = signal;
      }

      const result = newSignal();
      for (let i = 0; i < list.length; i++) {
        if (list[i].aborted) {
          signalAbort(result, list[i].reason);
          return result;
        }
      }
      for (let i = 0; i < list.length; i++) {
        list[i].#dependents[list[i].#dependents.length] = result;
      }
      return result;
    }
  }

  tag(AbortSignal, "AbortSignal");

  function abortError() {
    return new DOMException("This operation was aborted", "AbortError");
  }

  function newSignal() {
    constructing = true;
    try {
      return new AbortSignal();
    } finally {
      constructing = false;
    }
  }

  class AbortController {
    #signal = newSignal();

    get signal() {
      return this.#signal;
    }

    abort(reason) {
      signalAbort(this.#signal, reason === undefined ? abortError() : reason);
    }
  }

  tag(AbortController, "AbortController");

  // Node lists the members of these classes when a program loops over them.
  function expose(Class, names) {
    for (let i = 0; i < names.length; i++) defineProperty(Class.prototype, names[i], { enumerable: true });
  }
  expose(Event, ["type", "target", "srcElement", "currentTarget", "eventPhase", "bubbles", "cancelable", "composed", "defaultPrevented", "isTrusted", "timeStamp", "composedPath", "preventDefault", "stopPropagation", "stopImmediatePropagation", "cancelBubble", "returnValue", "initEvent"]);
  expose(CustomEvent, ["detail"]);
  expose(EventTarget, ["addEventListener", "removeEventListener", "dispatchEvent"]);
  expose(AbortSignal, ["aborted", "onabort"]);
  expose(AbortController, ["signal", "abort"]);

  register(Event, function (event) {
    return {
      entries: [
        ["type", event.type],
        ["defaultPrevented", event.defaultPrevented],
        ["cancelable", event.cancelable],
        ["timeStamp", event.timeStamp],
      ],
      map: false,
    };
  }, true, false, "name");

  register(CustomEvent, function (event) {
    return {
      entries: [
        ["type", event.type],
        ["defaultPrevented", event.defaultPrevented],
        ["cancelable", event.cancelable],
        ["timeStamp", event.timeStamp],
        ["detail", event.detail],
      ],
      map: false,
    };
  }, true, false, "name");

  register(AbortSignal, function (signal) {
    return { entries: [["aborted", signal.aborted]], map: false };
  }, false, false, "tag");

  register(AbortController, function (controller) {
    return { entries: [["signal", controller.signal]], map: false };
  }, true, false, "empty");

  // Node shows the listeners of a target, and nothing of its properties.
  register(EventTarget, function () {
    return { entries: [], map: false };
  }, true, false, "name");

  return { DOMException, Event, CustomEvent, EventTarget, AbortController, AbortSignal };
})
