import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// Each row is a program and the message Node 26.15 has for it.
const NOTHING: Array<[string, string]> = [
  // A search, a list or a Map that had nothing.
  [`const users = [{ id: 1 }];\nconst { a } = users.find((u) => u.id === 1);\nconst { b } = users.find((u) => u.id === 7)`, "Cannot destructure property 'b' of 'users.find(...)' as it is undefined."],
  [`const users = [{ id: 1 }];\nconst { b } = users.find((u) => u.id === 7);\nconst { a } = users.find((u) => u.id === 1)`, "Cannot destructure property 'b' of 'users.find(...)' as it is undefined."],
  [`const byId = (list, id) => {\n  const user = list.find((u) => u.id === id);\n  const { name } = user;\n};\nbyId([], 9)`, "Cannot destructure property 'name' of 'user' as it is undefined."],
  [`const { x } = new Map([["a", { x: 1 }]]).get("b")`, "Cannot destructure property 'x' of '(intermediate value).get(...)' as it is undefined."],
  [`const { x } = [].pop()`, "Cannot destructure property 'x' of '[].pop(...)' as it is undefined."],
  [`const { v = 1 } = new Map().get("a")`, "Cannot read properties of undefined (reading 'v')"],
  [`const { groups } = "abc".match(/x/)`, `Cannot destructure property 'groups' of '"abc".match(...)' as it is null.`],
  [`const { index, 0: first } = /x/.exec("abc")`, "Cannot destructure property 'index' of '/x/.exec(...)' as it is null."],
  // A function that returns nothing.
  [`function getUser() { console.log("hi"); }\nconst { name } = getUser()`, "Cannot destructure property 'name' of 'getUser(...)' as it is undefined."],
  [`const getUser = (id) => { [1].find((x) => { return x === id }) };\nconst { name } = getUser(1)`, "Cannot destructure property 'name' of 'getUser(...)' as it is undefined."],
  [`function load(x) { if (x) { return { data: 1 }; } }\nconst { data } = load(0)`, "Cannot destructure property 'data' of 'load(...)' as it is undefined."],
  [`async function getUser() { }\nconst { name } = await getUser()`, "Cannot destructure property 'name' of '(intermediate value)' as it is undefined."],
  // A value that a program looks up by a key, and one that is handed on.
  [`const byId = { 1: { n: 1 } };\n[1, 2].map((id) => { const { n } = byId[id]; })`, "Cannot destructure property 'n' of 'byId[id]' as it is undefined."],
  [`const list = [{ a: 1 }, null];\nlist.forEach((x) => { const { a } = x; })`, "Cannot destructure property 'a' of 'x' as it is null."],
  [`const show = ({ name }) => name;\nshow([].find((x) => x))`, "Cannot destructure property 'name' of 'undefined' as it is undefined."],
  [`const show = (user) => { const { name } = user; };\nshow([].find((x) => x))`, "Cannot destructure property 'name' of 'user' as it is undefined."],
  [`const add = (a) => (b) => { const { x } = b; };\nadd(1)(null)`, "Cannot destructure property 'x' of 'b' as it is null."],
  // A property that one of the elements does not have, in a loop or in a callback.
  [`const users = [{ address: { city: "Rome" } }, {}];\nfor (const user of users) {\n  const { city } = user.address;\n}`, "Cannot destructure property 'city' of 'user.address' as it is undefined."],
  [`const users = [{ address: { city: "Rome" } }, { address: null }];\nusers.map((user) => {\n  const { city } = user.address;\n  return city;\n})`, "Cannot destructure property 'city' of 'user.address' as it is null."],
  [`const users = [{ name: "Ann" }, null];\nfor (const user of users) { const { name } = user; }`, "Cannot destructure property 'name' of 'user' as it is null."],
  [`const byId = { 1: { n: 1 } };\nfor (const id of [1, 2]) { const { n } = byId[id]; }`, "Cannot destructure property 'n' of 'byId[id]' as it is undefined."],
];

describe("a pattern that a call gave nothing names the call", () => {
  for (const [code, message] of NOTHING) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("keeps the engine's wording when the call can have given either of null and undefined", async () => {
  expect(await failure(`const { x } = [null].find((x) => x === null)`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`class Repo { find() { return JSON.parse("null"); } }\nconst { x } = new Repo().find(1)`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const parse = (text) => JSON.parse(text);\nconst { x } = parse("null")`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const byId = { 1: null };\n[1, 2].map((id) => { const { n } = byId[id]; })`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const { x } = new URLSearchParams("a=1").get("b")`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const users = [{ address: null }, {}];\nfor (const user of users) { const { city } = user.address; }`)).toBe("TypeError: cannot convert to object");
  expect(await failure(`const { x: { y } } = [{}].at(0)`)).toBe("TypeError: cannot convert to object");
});
