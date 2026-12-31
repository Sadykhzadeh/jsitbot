// String repeat, the digits of toFixed, toPrecision and toExponential, and the radix of
// Number toString, for the guest. The engine words their range errors in a few words
// ("invalid repeat count", "radix must be between 2 and 36") and leaves the value out;
// Node says "Invalid count value: -1" and "toString() radix argument must be between 2
// and 36". Each method converts its argument once, checks it with Node's message and
// passes the converted number on, so the error a program catches has Node's text too.
// The URI functions are here for the same reason: the engine says "expecting hex digit"
// where Node says "URI malformed".
// Evaluated the first time one of them is called; see lazyMethod in guest.js.
(function (original, owner, zoneInfo, builtins) {
  "use strict";

  function isNumber(value) {
    if (typeof value === "number") return true;
    try {
      builtins.numberValueOf(value);
      return true;
    } catch (ignored) {
      return false;
    }
  }

  // ToIntegerOrInfinity: NaN is 0, and an infinity stays infinite. A BigInt or a symbol is
  // refused, which Number() would not do for a BigInt.
  function integer(value) {
    if (typeof value === "bigint") throw new TypeError("Cannot convert a BigInt value to a number");
    if (typeof value === "symbol") throw new TypeError("Cannot convert a Symbol value to a number");
    return builtins.trunc(+value) || 0;
  }

  function repeat(count) {
    if (this === null || this === undefined) return builtins.apply(original, this, [count]);
    const n = integer(count);
    if (n < 0 || n === Infinity) throw new RangeError("Invalid count value: " + builtins.string(n));
    // V8 does not make a string longer than 2 ** 29 - 24 characters, and any count of nothing is nothing.
    if (typeof this === "string") {
      if (this.length === 0) return "";
      if (this.length * n > 536870888) throw new RangeError("Invalid string length");
    }
    return builtins.apply(original, this, [n]);
  }

  // A number that is NaN or an infinity is written as it is by toPrecision and
  // toExponential before the digits are looked at, so its digits are never out of range.
  function ranged(name, min, max, message, optional, finiteFirst) {
    return function (digits) {
      if (!isNumber(this)) throw new TypeError("Number.prototype." + name + " requires that 'this' be a Number");
      if (optional && digits === undefined) return builtins.apply(original, this, [digits]);
      const d = integer(digits);
      if (finiteFirst && !builtins.numberIsFinite(builtins.numberValueOf(this))) return builtins.apply(original, this, [1]);
      if (d < min || d > max) throw new RangeError(message);
      return builtins.apply(original, this, [d]);
    };
  }

  const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
  const TWO_TO_53 = 9007199254740992;
  const SMALLEST = 5e-324;

  // The digits of a number that is not a whole number below 2 to the power of 53, in a
  // radix that is not 10, the way V8 writes them: the fraction stops when the digits
  // that are left are less than half the gap to the next number, and a whole number is
  // divided by the radix, writing a zero each time, while the result is still at least
  // 2 to the power of 53. The engine ends the
  // digits one place off for many of them, such as (0.3).toString(36).
  function radixDigits(value, radix) {
    const negative = value < 0;
    if (negative) value = -value;
    let integer = builtins.floor(value);
    let fraction = value - integer;
    let exponent = builtins.floor(builtins.log2(value));
    if (2 ** exponent > value) exponent--;
    else if (2 ** (exponent + 1) <= value) exponent++;
    let delta = 0.5 * 2 ** (exponent - 52);
    if (delta < SMALLEST) delta = SMALLEST;
    const digits = [];
    if (fraction >= delta) {
      do {
        fraction *= radix;
        delta *= radix;
        const digit = builtins.trunc(fraction);
        digits[digits.length] = digit;
        fraction -= digit;
        if (fraction > 0.5 || (fraction === 0.5 && (digit & 1))) {
          if (fraction + delta > 1) {
            for (;;) {
              if (digits.length === 0) {
                integer += 1;
                break;
              }
              const last = digits[digits.length - 1];
              if (last + 1 < radix) {
                digits[digits.length - 1] = last + 1;
                break;
              }
              digits.length--;
            }
            break;
          }
        }
      } while (fraction >= delta);
    }
    let text = "";
    while (integer / radix >= TWO_TO_53) {
      integer /= radix;
      text = "0" + text;
    }
    do {
      const remainder = integer % radix;
      text = DIGITS[builtins.trunc(remainder)] + text;
      integer = (integer - remainder) / radix;
    } while (integer > 0);
    if (digits.length > 0) {
      text += ".";
      for (let i = 0; i < digits.length; i++) text += DIGITS[digits[i]];
    }
    return (negative ? "-" : "") + text;
  }

  function toRadix(radix) {
    if (!isNumber(this)) throw new TypeError("Number.prototype.toString requires that 'this' be a Number");
    if (radix === undefined) return builtins.apply(original, this, [radix]);
    const r = integer(radix);
    if (r < 2 || r > 36) throw new RangeError("toString() radix argument must be between 2 and 36");
    const value = builtins.numberValueOf(this);
    if (r !== 10 && builtins.numberIsFinite(value) && (!builtins.numberIsInteger(value) || value >= TWO_TO_53 || value <= -TWO_TO_53)) return radixDigits(value, r);
    return builtins.apply(original, this, [r]);
  }

  // The argument is turned into text before the call, so an error of its own toString
  // is not taken for one of the function's.
  function uri(text) {
    const string = `${text}`;
    try {
      return builtins.apply(original, undefined, [string]);
    } catch (error) {
      if (error.name !== "URIError") throw error;
      throw new URIError("URI malformed");
    }
  }

  const methods = {
    decodeURI: uri,
    decodeURIComponent: uri,
    encodeURI: uri,
    encodeURIComponent: uri,
    repeat,
    toFixed: ranged("toFixed", 0, 100, "toFixed() digits argument must be between 0 and 100", false),
    toPrecision: ranged("toPrecision", 1, 100, "toPrecision() argument must be between 1 and 100", true, true),
    toExponential: ranged("toExponential", 0, 100, "toExponential() argument must be between 0 and 100", true, true),
    toString: toRadix,
  };

  const method = methods[original.name];
  builtins.defineProperty(method, "name", { value: original.name, configurable: true });
  builtins.defineProperty(method, "length", { value: original.length, configurable: true });
  return { [original.name]: method };
})
