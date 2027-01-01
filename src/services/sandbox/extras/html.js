// The HTML methods of strings, anchor to sup, for the guest. The engine refuses an
// argument left out, as in "".anchor(), where Node writes "undefined". Evaluated the
// first time a program calls one of them; see lazyMethods in guest.js.
(function (register, seed, host, builtins) {
  "use strict";

  // The tag of each method, and the attribute its argument goes into.
  const tags = {
    anchor: ["a", "name"],
    big: ["big"],
    blink: ["blink"],
    bold: ["b"],
    fixed: ["tt"],
    fontcolor: ["font", "color"],
    fontsize: ["font", "size"],
    italics: ["i"],
    link: ["a", "href"],
    small: ["small"],
    strike: ["strike"],
    sub: ["sub"],
    sup: ["sup"],
  };

  // Not a template literal, which the engine reads through String.prototype.concat.
  function asText(value) {
    if (typeof value === "symbol") throw new builtins.TypeError("Cannot convert a Symbol value to a string");
    return builtins.string(value);
  }

  function wrap(text, method, value) {
    if (text === null || text === undefined) {
      throw new builtins.TypeError("String.prototype." + method + " called on null or undefined");
    }
    const [tag, attribute] = tags[method];
    const inside = asText(text);
    const quoted = attribute === undefined ? "" : " " + attribute + '="' + builtins.join(builtins.split(asText(value), '"'), "&quot;") + '"';
    return "<" + tag + quoted + ">" + inside + "</" + tag + ">";
  }

  const methods = {};
  for (const name in tags) {
    // The one parameter of a method with an attribute gives it the length Node gives it.
    methods[name] = tags[name][1] === undefined
      ? { [name]() { return wrap(this, name); } }[name]
      : { [name](value) { return wrap(this, name, value); } }[name];
  }
  return methods;
})
