// The names V8 gives the engine's errors where the engine words them differently. Only
// the messages that cannot be anything else are changed. Evaluated the first time an error
// is printed; see nodeWording in guest.js.
(function (startsWith, endsWith, stringSlice) {
  "use strict";
  return function nodeWording(name, message) {
    if (name === "TypeError") {
      if (message === "cannot convert symbol to string") return "Cannot convert a Symbol value to a string";
      if (message === "cannot convert symbol to number") return "Cannot convert a Symbol value to a number";
      if (message === "empty array") return "Reduce of empty array with no initial value";
      if (message === "bigint argument with unary +") return "Cannot convert a BigInt value to a number";
      if (message === "invalid value used as WeakMap key") return "Invalid value used as weak map key";
      if (message === "invalid value used as WeakSet key") return "Invalid value used in weak set";
      if (message === "object needs toISOString method") return "toISOString is not a function";
      if (message === "derived class constructor must return an object or undefined") return "Derived constructors may only return object or undefined";
      if (message === "invalid property access") return "'caller', 'callee', and 'arguments' properties may not be accessed on strict mode functions or the arguments objects for calls to them";
      if (message === "cannot have setter/getter and value or writable") return "Invalid property descriptor. Cannot both specify accessors and a value or writable attribute, #<Object>";
      if (message === "not a object") return "CreateListFromArrayLike called on non-object";
      if (message === "circular prototype chain") return "Cyclic __proto__ value";
      if (message === "toPrimitive") return "Cannot convert object to primitive value";
      if (message === "bigint operands are forbidden for >>>") return "BigInts have no unsigned right shift, use >> instead";
      const read = startsWith(message, "cannot read property '");
      if (read || startsWith(message, "cannot set property '")) {
        const head = read ? "cannot read property '" : "cannot set property '";
        const nothings = [" of undefined", " of null"];
        for (let n = 0; n < nothings.length; n++) {
          const nothing = nothings[n];
          if (endsWith(message, "'" + nothing)) {
            const key = stringSlice(message, head.length, message.length - nothing.length - 1);
            // Spread, for-of and array destructuring read the iterator of a value, and Node says what is not iterable.
            if (read && key === "Symbol.iterator") return stringSlice(nothing, 4) + " is not iterable";
            return (read ? "Cannot read properties" : "Cannot set properties") + nothing + (read ? " (reading '" : " (setting '") + key + "')";
          }
        }
      }
    } else if (name === "RangeError") {
      if (message === "invalid array length") return "Invalid array length";
      if (message === "invalid string length") return "Invalid string length";
      if (message === "Date value is NaN") return "Invalid time value";
      if (message === "BigInt division by zero") return "Division by zero";
      if (message === "BigInt negative exponent") return "Exponent must be positive";
    } else if (name === "SyntaxError") {
      const inExpression = "unexpected token in expression: '";
      if (startsWith(message, inExpression) && endsWith(message, "'")) {
        const token = stringSlice(message, inExpression.length, message.length - 1);
        return token === "" ? "Unexpected end of input" : "Unexpected token '" + token + "'";
      }
      switch (message) {
        case "missing initializer for const variable": return "Missing initializer in const declaration";
        case "invalid assignment left-hand side": return "Invalid left-hand side in assignment";
        case "duplicate argument names not allowed in this context": return "Duplicate parameter name not allowed in this context";
        case "property constructor appears more than once": return "A class may only have one constructor";
        case "duplicate default": return "More than one default clause in switch statement";
        case "new.target only allowed within functions": return "new.target expression is not allowed here";
        case "super() is only valid in a derived class constructor":
        case "'super' is only valid in a method": return "'super' keyword unexpected here";
        case "'let' is not a valid lexical identifier": return "let is disallowed as a lexically bound name";
        case "invalid number literal": return "Invalid or unexpected token";
        case "unexpected line terminator in regexp": return "Invalid regular expression: missing /";
        case "unsupported keyword: export": return "Unexpected token 'export'";
      }
      if (startsWith(message, "Duplicate flag ")) return "Invalid regular expression flags";
    } else if (name === "URIError") {
      if (message === "expecting hex digit" || message === "expecting %" || message === "malformed UTF-8" || message === "expecting surrogate pair") return "URI malformed";
    } else if (name === "ReferenceError") {
      if (startsWith(message, "'") && endsWith(message, "' is not defined")) {
        return stringSlice(message, 1, message.length - "' is not defined".length) + " is not defined";
      }
      if (message === "'this' can be initialized only once") return "Super constructor may only be called once";
      if (endsWith(message, " is not initialized")) {
        const variable = stringSlice(message, 0, message.length - " is not initialized".length);
        return variable === "this"
          ? "Must call super constructor in derived class before accessing 'this' or returning from derived constructor"
          : "Cannot access '" + variable + "' before initialization";
      }
    }
    return message;
  };
})
