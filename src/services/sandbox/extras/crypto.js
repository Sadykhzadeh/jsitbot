// crypto.getRandomValues, crypto.randomUUID and crypto.subtle.digest, for the
// guest. Evaluated the first time the code asks for `crypto`; see lazyGlobals in
// guest.js.
//
// The numbers come from a small generator (xoshiro128**) that the guest runs
// itself, started from 128 bits the host picked for this run. They are well
// spread and different in every run, and they are not secure: anyone who sees
// enough of them can work out the rest. Nothing here reaches the host.
(function (register, seed, host, builtins) {
  "use strict";

  const HEX = "0123456789abcdef";
  let a = seed[0] | 0;
  let b = seed[1] | 0;
  let c = seed[2] | 0;
  let d = seed[3] | 0;
  if ((a | b | c | d) === 0) a = 1;

  function next() {
    const result = builtins.imul((builtins.imul(b, 5) << 7) | (builtins.imul(b, 5) >>> 25), 9) >>> 0;
    const t = b << 9;
    c ^= a;
    d ^= b;
    b ^= c;
    a ^= d;
    c ^= t;
    d = (d << 11) | (d >>> 21);
    return result;
  }

  const INTEGER_ARRAYS = [
    "[object Int8Array]", "[object Uint8Array]", "[object Uint8ClampedArray]",
    "[object Int16Array]", "[object Uint16Array]", "[object Int32Array]", "[object Uint32Array]",
    "[object BigInt64Array]", "[object BigUint64Array]",
  ];

  function fill(bytes) {
    for (let i = 0; i < bytes.length; ) {
      let word = next();
      for (let k = 0; k < 4 && i < bytes.length; k++, i++) {
        bytes[i] = word & 255;
        word >>>= 8;
      }
    }
  }

  function invalidThis(name) {
    const error = new builtins.TypeError('Value of "this" must be of type ' + name);
    error.code = "ERR_INVALID_THIS";
    return error;
  }

  class Crypto {
    #brand = true;

    static check(value) {
      if (value === null || (typeof value !== "object" && typeof value !== "function") || !(#brand in value)) throw invalidThis("Crypto");
    }

    getRandomValues(array) {
      Crypto.check(this);
      if (arguments.length === 0) {
        const error = new builtins.TypeError("Failed to execute 'getRandomValues' on 'Crypto': 1 argument required, but only 0 present.");
        error.code = "ERR_MISSING_ARGS";
        throw error;
      }
      if (!builtins.arrayBufferIsView(array)) {
        const error = new builtins.TypeError("Failed to execute 'getRandomValues' on 'Crypto': 1st argument is not an ArrayBufferView.");
        error.code = "ERR_INVALID_ARG_TYPE";
        throw error;
      }
      if (builtins.indexOfIn(INTEGER_ARRAYS, "[object " + builtins.typedArrayName(array) + "]") === -1) {
        throw new (host.extra("events").DOMException)("The data argument must be an integer-type TypedArray", "TypeMismatchError");
      }
      if (array.byteLength > 65536) {
        throw new (host.extra("events").DOMException)("The requested length exceeds 65,536 bytes", "QuotaExceededError");
      }
      fill(new builtins.Uint8Array(array.buffer, array.byteOffset, array.byteLength));
      return array;
    }

    randomUUID() {
      Crypto.check(this);
      const bytes = new builtins.Uint8Array(16);
      fill(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;

      let out = "";
      for (let i = 0; i < 16; i++) {
        if (i === 4 || i === 6 || i === 8 || i === 10) out += "-";
        out += HEX[bytes[i] >> 4] + HEX[bytes[i] & 15];
      }
      return out;
    }
  }

  // SHA-1, SHA-256, SHA-384 and SHA-512 are what it hashes with, from the part
  // that has them, which is only evaluated when a hash is asked for.
  class SubtleCrypto {
    #brand = true;

    digest(algorithm, data) {
      const given = arguments.length;
      return new Promise((resolve) => {
        if (this === null || (typeof this !== "object" && typeof this !== "function") || !(#brand in this)) throw invalidThis("SubtleCrypto");
        if (given < 2) {
          const error = new builtins.TypeError("Failed to execute 'digest' on 'SubtleCrypto': 2 arguments required, but only " + given + " present.");
          error.code = "ERR_MISSING_ARGS";
          throw error;
        }
        if (!builtins.hasSlots(data, "[object ArrayBuffer]") && !builtins.arrayBufferIsView(data)) {
          const error = new builtins.TypeError("Failed to execute 'digest' on 'SubtleCrypto': 2nd argument is not instance of ArrayBuffer, Buffer, TypedArray, or DataView.");
          error.code = "ERR_INVALID_ARG_TYPE";
          throw error;
        }
        const name = builtins.toUpperCase(builtins.string(algorithm !== null && typeof algorithm === "object" ? algorithm.name : algorithm));
        if (builtins.indexOfIn(["SHA-1", "SHA-256", "SHA-384", "SHA-512"], name) === -1) {
          throw new (host.extra("events").DOMException)("Unrecognized algorithm name", "NotSupportedError");
        }

        let bytes;
        if (builtins.hasSlots(data, "[object ArrayBuffer]")) bytes = new builtins.Uint8Array(data);
        else bytes = new builtins.Uint8Array(data.buffer, data.byteOffset, data.byteLength);

        resolve(host.extra("digest")(name, bytes).buffer);
      });
    }
  }

  builtins.defineProperty(SubtleCrypto.prototype, builtins.symbolToStringTag, { value: "SubtleCrypto", configurable: true });
  builtins.defineProperty(Crypto.prototype, builtins.symbolToStringTag, { value: "Crypto", configurable: true });

  const subtle = new SubtleCrypto();
  builtins.defineProperty(Crypto.prototype, "subtle", { get() { Crypto.check(this); return subtle; }, enumerable: true, configurable: true });

  return { crypto: new Crypto() };
})
