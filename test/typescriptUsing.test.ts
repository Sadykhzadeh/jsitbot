import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// What a program logged, and then its result or its error, one to a line.
async function output(code: string): Promise<string[]> {
  const execution = await sandbox.execute(code);

  return [...execution.logs, execution.ok ? execution.result : `error: ${execution.error}`];
}

// A resource that logs its name when it is closed, sync and async.
const RESOURCES = [
  "const open = (name) => ({ name, [Symbol.dispose]() { console.log('close ' + name); } });",
  "const connect = (name) => ({ name, async [Symbol.asyncDispose]() { console.log('closing ' + name); await null; console.log('closed ' + name); } });",
].join("\n");

// Each row is a program and the lines Node 26.15.1 prints for it, with the value of the program last.
type Row = [string, string, string[]];

describe("using", () => {
  const rows: Row[] = [
    ["closes the resource at the end of the block", "{ using a = open('a'); console.log('body ' + a.name); }\n'after'", ["body a", "close a", "after"]],
    ["closes in reverse order", "{ using a = open('a'), b = open('b'); using c = open('c'); }\n0", ["close c", "close b", "close a", "0"]],
    ["closes after the value to return is computed", "function f() { using r = { v: 1, [Symbol.dispose]() { this.v = 0; } }; return r.v; }\nf()", ["1"]],
    ["closes on a throw, before the catch", "try { using a = open('a'); throw new Error('no'); } catch (e) { console.log(e.message); }\n0", ["close a", "no", "0"]],
    ["closes once for each turn of a loop", "for (using r of [open('a'), open('b')]) console.log(r.name);\n0", ["a", "close a", "b", "close b", "0"]],
    ["leaves a null and an undefined alone", "{ using a = null, b = undefined; console.log(a, b); }\n0", ["null undefined", "0"]],
    ["reads the method where the resource is declared", "{ using r = { get [Symbol.dispose]() { console.log('read'); return () => console.log('called'); } }; console.log('body'); }\n0", ["read", "body", "called", "0"]],
    ["refuses an object without the method", "{ using a = {}; }", ["error: TypeError: Symbol(Symbol.dispose) is not a function"]],
    ["refuses a number", "{ using a = 5; }", ["error: TypeError: An object is expected with `using` declarations"]],
    ["does not let the name be assigned", "{ using a = null; a = 1; }", ["error: TypeError: Assignment to constant variable."]],
  ];

  for (const [name, code, lines] of rows) {
    test(name, async () => {
      expect(await output(`${RESOURCES}\n${code}`)).toEqual(lines);
    });
  }
});

describe("await using", () => {
  const rows: Row[] = [
    ["waits for each resource before it closes the next", "async function f() { await using a = connect('a'), b = connect('b'); console.log('body'); }\nawait f();\n'after'", ["body", "closing b", "closed b", "closing a", "closed a", "after"]],
    ["takes a resource that closes at once", "async function f() { await using a = open('a'), b = connect('b'); }\nawait f();\n0", ["closing b", "closed b", "close a", "0"]],
    ["does not wait for what Symbol.dispose returns", "async function f() { await using a = { [Symbol.dispose]() { return new Promise(() => {}); } }; }\nawait f();\n0", ["0"]],
    ["stands next to a using", "async function f() { using a = open('a'); await using b = connect('b'); using c = open('c'); }\nawait f();\n0", ["close c", "closing b", "closed b", "close a", "0"]],
    ["waits even for a null", "const log = [];\nasync function f() { { await using a = null; log.push('body'); } log.push('after'); }\nconst done = f();\nlog.push('caller');\nawait done;\nlog.join()", ["body,caller,after"]],
    ["passes over an asyncDispose that is null", "async function f() { await using a = { [Symbol.asyncDispose]: null, [Symbol.dispose]() { console.log('sync'); } }; }\nawait f();\n0", ["sync", "0"]],
    ["refuses an object without either method", "async function f() { await using a = {}; }\nawait f()", ["error: TypeError: Symbol(Symbol.dispose) is not a function"]],
    ["refuses an asyncDispose that is not a function", "async function f() { await using a = { [Symbol.asyncDispose]: 1 }; }\nawait f()", ["error: TypeError: Symbol(Symbol.asyncDispose) is not a function"]],
    ["works in for await", "async function* all() { yield connect('a'); yield connect('b'); }\nfor await (await using r of all()) console.log(r.name);\n0", ["a", "closing a", "closed a", "b", "closing b", "closed b", "0"]],
  ];

  for (const [name, code, lines] of rows) {
    test(name, async () => {
      expect(await output(`${RESOURCES}\n${code}`)).toEqual(lines);
    });
  }
});

describe("using at the top level of the program", () => {
  // Node takes the declaration there only in a module, which has no value: the last line is the bot's.
  const rows: Row[] = [
    ["closes when the program ends, and gives the last value", "using a = open('a');\nconsole.log('body');\na.name + '!'", ["body", "close a", "a!"]],
    ["does not reach a class that is declared further down", "using r = make();\nfunction make() { return new Resource(); }\nclass Resource { v = 3; [Symbol.dispose]() { console.log('closed'); } }\nr.v", ["error: ReferenceError: Cannot access 'Resource' before initialization"]],
    ["lets a function make a resource of a class", "class Resource { v = 3; [Symbol.dispose]() { console.log('closed'); } }\nfunction make() { return new Resource(); }\nusing r = make();\nr.v", ["closed", "3"]],
    ["waits, and gives the last value", "await using a = connect('a');\nconst n = await Promise.resolve(2);\nn + 1", ["closing a", "closed a", "3"]],
    ["gives the last value when the program awaits something else", "using a = open('a');\nconst n = await Promise.resolve(2);\n[n, a.name]", ["close a", "[ 2, 'a' ]"]],
    ["gives what the program returns", "using a = open('a');\nreturn a.name;", ["close a", "a"]],
    ["has no value when the last statement has none", "await using a = connect('a');\nconst n = 1;", ["closing a", "closed a", "undefined"]],
    ["runs a program that ends with a comment", "using a = open('a');\na.name // the name", ["close a", "a"]],
    ["takes types", "using a: { name: string } = open('a');\nconst n: string = a.name;\nn", ["close a", "a"]],
  ];

  for (const [name, code, lines] of rows) {
    test(name, async () => {
      expect(await output(`${RESOURCES}\n${code}`)).toEqual(lines);
    });
  }

  test("reports an error the program throws after the resource is closed", async () => {
    expect(await output(`${RESOURCES}\nusing a = open('a');\nthrow new RangeError('no');`)).toEqual(["close a", "error: RangeError: no"]);
  });
});

describe("errors while closing", () => {
  const FAILING = "const fail = (name) => ({ [Symbol.dispose]() { throw new Error(name); }, async [Symbol.asyncDispose]() { await null; throw new Error(name); } });";
  const CHAIN = "console.log([e.name, e.message, e.error.message, e.suppressed.error.message, e.suppressed.suppressed.message].join(' | '));";
  const chained = "SuppressedError | An error was suppressed during disposal | a | b | body";

  test("each one holds the error before it", async () => {
    expect(await output(`${FAILING}\ntry { using a = fail('a'), b = fail('b'); throw new Error('body'); } catch (e) { ${CHAIN} }\n0`)).toEqual([chained, "0"]);
    expect(await output(`${FAILING}\nasync function f() { await using a = fail('a'), b = fail('b'); throw new Error('body'); }\nawait f().catch((e) => { ${CHAIN} });\n0`)).toEqual([chained, "0"]);
  });

  test("a single one is thrown as it is", async () => {
    expect(await output(`${FAILING}\n{ using a = fail('a'); }`)).toEqual(["error: Error: a"]);
  });

  test("the resources left are closed all the same", async () => {
    expect(await output(`${RESOURCES}\n${FAILING}\ntry { using a = open('a'), b = fail('b'); } catch (e) { console.log(e.message); }\n0`)).toEqual(["close a", "b", "0"]);
  });

  test("an error in one turn of a loop is over in the next", async () => {
    const attempts = "for (let i = 0; i < 3; i++) { try { using a = open(i); if (i === 0) throw new Error('once'); console.log('fine ' + i); } catch (e) { console.log(e.message); } }";

    expect(await output(`${RESOURCES}\n${attempts}\n0`)).toEqual(["close 0", "once", "fine 1", "close 1", "fine 2", "close 2", "0"]);
  });

  test("a thrown undefined is an error like any other", async () => {
    expect(await output("try { using a = { [Symbol.dispose]() {} }; throw undefined; } catch (e) { console.log('caught ' + e); }\n0")).toEqual(["caught undefined", "0"]);
  });
});

describe("the functions behind using", () => {
  test("are not globals", async () => {
    expect(await output("const before = Object.getOwnPropertyNames(globalThis).filter((name) => /using|dispose$/i.test(name));\n{ using a = null; }\nbefore")).toEqual(["[]"]);
  });

  test("do not depend on built-ins the program replaced", async () => {
    const tampered = "Array.prototype.push = Array.prototype.pop = Function.prototype.call = Function.prototype.apply = Reflect.apply = () => { throw new Error('tampered'); };";

    expect(await output(`${RESOURCES}\n${tampered}\n{ using a = open('a'), b = open('b'); }\n0`)).toEqual(["close b", "close a", "0"]);
  });
});
