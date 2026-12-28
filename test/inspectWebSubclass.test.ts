import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// The lines are what Node 26 prints.
test("an instance of a subclass of a web class is shown as the class it extends shows itself", async () => {
  const result = await sandbox.execute(`
    class Ping extends Event { constructor() { super("p"); this.data = 1 } }
    console.log(Object.keys(new Ping()).join(), String(new Ping().type));
    console.log([new Ping()].map((e) => e.constructor.name).join());
    class Ask extends AbortController { constructor() { super(); this.z = 2 } }
    console.log(new Ask());
    class Home extends URL {}
    console.log(new Home("http://a/").href, new Home("http://a/").toString());
    class Query extends URLSearchParams { constructor() { super("a=1"); this.z = 1 } }
    console.log(new Query());
    class Store extends EventTarget { constructor() { super(); this.items = [1] } }
    console.log([new Store()], new Store().items);
    class Note extends Blob {}
    class Doc extends File {}
    console.log([new Note(["a"])], new Doc([], "n").name);
  `);

  expect(result.logs).toEqual([
    "data p",
    "Ping",
    "Ask { signal: AbortSignal { aborted: false } }",
    "http://a/ http://a/",
    "Query { 'a' => '1' }",
    "[ Store {} ] [ 1 ]",
    "[ Blob { size: 1, type: '' } ] n",
  ]);
});

test("an event of a subclass is shown with the fields of an event", async () => {
  const result = await sandbox.execute(`class Ping extends Event {} console.log(new Ping("p"))`);

  expect(result.logs[0]).toStartWith("Ping {\n  type: 'p',\n  defaultPrevented: false,\n  cancelable: false,\n  timeStamp: ");
});

test("the prototype of such a subclass can still be printed", async () => {
  const result = await sandbox.execute(`
    for (const Base of [Event, URLSearchParams, Blob, AbortController, EventTarget]) console.log(class Sub extends Base {}.prototype);
  `);

  expect(result.logs).toEqual(["Event {}", "URLSearchParams {}", "Blob {}", "AbortController {}", "EventTarget {}"]);
});
