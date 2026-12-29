import { expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Node prints a URL through its own inspect method, so the depth starts over inside it.
test("the searchParams of a URL are shown however deep the URL sits within the depth shown", async () => {
  const result = await sandbox.execute(`
    console.log({ a: { b: { u: new URL("http://a.com/?q=1") } } });
    console.log({ a: { b: { c: new URL("http://a.com/?q=1") } } });
  `);

  expect(result.logs[0]).toContain("searchParams: URLSearchParams { 'q' => '1' },");
  expect(result.logs[1]).toContain("searchParams: URLSearchParams { 'q' => '1' },");
});

// What Node 26.13.0 prints. Its own inspect method keeps the entries on one line until they are longer than 80 characters
// together, then puts one on each, with the closing brace after the last.
test("a URLSearchParams and its iterators break their lines where Node does", async () => {
  const result = await sandbox.execute(`
    const make = (n) => new URLSearchParams(Array.from({ length: n }, (_, i) => ["k" + i, "vvv"]));
    console.log(make(5));
    console.log({ params: make(6) });
    console.log(make(4).entries());
    console.log([make(5).entries()]);
    console.log(make(7).keys());
  `);
  const pairs = (n: number, indent: string) => Array.from({ length: n }, (_, i) => `${indent}[ 'k${i}', 'vvv' ]`).join(",\n");

  expect(result.logs).toEqual([
    "URLSearchParams { 'k0' => 'vvv', 'k1' => 'vvv', 'k2' => 'vvv', 'k3' => 'vvv', 'k4' => 'vvv' }",
    "{\n  params: URLSearchParams {\n    'k0' => 'vvv',\n    'k1' => 'vvv',\n    'k2' => 'vvv',\n    'k3' => 'vvv',\n    'k4' => 'vvv',\n    'k5' => 'vvv' }\n}",
    "URLSearchParams Iterator { [ 'k0', 'vvv' ], [ 'k1', 'vvv' ], [ 'k2', 'vvv' ], [ 'k3', 'vvv' ] }",
    `[\n  URLSearchParams Iterator {\n${pairs(5, "    ")} }\n]`,
    "URLSearchParams Iterator {\n  'k0',\n  'k1',\n  'k2',\n  'k3',\n  'k4',\n  'k5',\n  'k6' }",
  ]);
});

// Node prints every entry, and formats each from the margin, so only its first line takes the indentation of the list.
test("a URLSearchParams shows all of its entries, and a long pair is indented as Node indents it", async () => {
  const result = await sandbox.execute(`
    console.log(new URLSearchParams(Array.from({ length: 120 }, (_, i) => ["k" + i, "v"])));
    console.log(new URLSearchParams([["k", "v".repeat(80)]]).entries());
    console.log([new URLSearchParams([["k", "v".repeat(80)]]).entries()]);
  `);
  const all = Array.from({ length: 120 }, (_, i) => `  'k${i}' => 'v'`).join(",\n");
  const v = "v".repeat(80);

  expect(result.logs).toEqual([
    `URLSearchParams {\n${all} }`,
    `URLSearchParams Iterator {\n  [\n  'k',\n  '${v}'\n] }`,
    `[\n  URLSearchParams Iterator {\n    [\n    'k',\n    '${v}'\n  ] }\n]`,
  ]);
});
