// BigInt, for the guest: the same function as the engine's, with the errors of a
// conversion worded as Node words them. It keeps the engine's prototype, asIntN and
// asUintN, so BigInt.prototype and instanceof work as before. Evaluated the first time
// the code reads BigInt; see lazyGlobals in guest.js.
(function (register, seed, host, builtins) {
  "use strict";

  const native = builtins.BigInt;

  function BigInt(value) {
    if (new.target !== undefined) throw new builtins.TypeError("BigInt is not a constructor");
    if (typeof value === "number") {
      if (!builtins.numberIsInteger(value)) {
        throw new builtins.RangeError("The number " + builtins.string(value) + " cannot be converted to a BigInt because it is not an integer");
      }
    } else if (typeof value === "string") {
      try {
        return native(value);
      } catch (error) {
        throw new builtins.SyntaxError("Cannot convert " + value + " to a BigInt");
      }
    } else if (value === undefined || value === null) {
      throw new builtins.TypeError("Cannot convert " + builtins.string(value) + " to a BigInt");
    }
    return native(value);
  }

  builtins.defineProperty(BigInt, "length", { value: 1, configurable: true });
  BigInt.prototype = native.prototype;
  builtins.defineProperty(native.prototype, "constructor", { value: BigInt, writable: true, configurable: true, enumerable: false });
  builtins.defineProperty(BigInt, "asIntN", { value: native.asIntN, writable: true, configurable: true, enumerable: false });
  // The engine's asUintN gives the right value only up to 32 bits, and a number that is
  // below zero but not above the width for the ones after it: it is the value Node gives,
  // less 2 to the power of the width. The engine checks the arguments, and a result that is
  // not negative is right.
  const asUintN = {
    asUintN(bits, bigint) {
      const result = native.asUintN(bits, bigint);
      return result >= 0n ? result : result + (1n << native(builtins.trunc(builtins.number(bits))));
    },
  }.asUintN;
  builtins.defineProperty(BigInt, "asUintN", { value: asUintN, writable: true, configurable: true, enumerable: false });

  return { BigInt };
})
