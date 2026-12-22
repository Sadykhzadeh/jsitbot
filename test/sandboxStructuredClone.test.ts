import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each line is one call to structuredClone, with what it returned or how it threw,
// as Node 26.13 printed it for the same program.
describe("structuredClone, checked against Node 26.13", () => {
  test("transfers buffers, refuses what cannot be cloned, and copies the rest", async () => {
    const result = await sandbox.execute("const out = [];\nconst show = (label, f) => { try { const r = f(); out.push(label + \" => \" + r); } catch (e) { out.push(label + \" THROWS \" + e.name + \" \" + e.code + \" \" + JSON.stringify(e.message) + \" \" + (e instanceof DOMException) + \" \" + e.constructor.name); } };\nshow(\"transfer ok\", () => { const b = new ArrayBuffer(4); const c = structuredClone(b, { transfer: [b] }); return [c.byteLength, b.byteLength, b.detached, c instanceof ArrayBuffer].join(); });\nshow(\"transfer typed\", () => { const b = new ArrayBuffer(4); const v = new Uint8Array(b, 1, 2); const c = structuredClone({ v, b }, { transfer: [b] }); return [c.v.buffer === c.b, c.b.byteLength, c.v.byteOffset, c.v.length, b.detached, v.length].join(); });\nshow(\"transfer number\", () => structuredClone(1, { transfer: [1] }));\nshow(\"transfer obj\", () => structuredClone({}, { transfer: [{}] }));\nshow(\"transfer 5\", () => structuredClone(1, { transfer: 5 }));\nshow(\"transfer null\", () => structuredClone(1, { transfer: null }));\nshow(\"opts 5\", () => structuredClone(1, 5));\nshow(\"opts null\", () => structuredClone(1, null));\nshow(\"transfer same twice\", () => { const b = new ArrayBuffer(4); return structuredClone(b, { transfer: [b, b] }).byteLength; });\nshow(\"transfer detached\", () => { const b = new ArrayBuffer(4); b.transfer(); return structuredClone(b, { transfer: [b] }).byteLength; });\nshow(\"transfer not in value\", () => { const b = new ArrayBuffer(4); const c = structuredClone(1, { transfer: [b] }); return [c, b.byteLength, b.detached].join(); });\nshow(\"transfer sab\", () => structuredClone(new SharedArrayBuffer(4), { transfer: [new SharedArrayBuffer(4)] }));\nshow(\"transfer empty\", () => structuredClone(new ArrayBuffer(3), { transfer: [] }).byteLength);\nshow(\"transfer with no arg\", () => structuredClone());\nshow(\"proxy\", () => structuredClone(new Proxy({a:1}, {})));\nshow(\"proxy nested\", () => structuredClone({ p: new Proxy([], {}) }));\nshow(\"detached in value\", () => { const b = new ArrayBuffer(4); b.transfer(); return structuredClone(new Uint8Array(4).buffer.transfer(), {}).byteLength; });\nshow(\"detached source\", () => { const b = new ArrayBuffer(4); const u = new Uint8Array(b); b.transfer(); return structuredClone(u); });\nshow(\"weakref\", () => structuredClone(new WeakRef({})));\nshow(\"fn in arr\", () => structuredClone([() => 1]));\nshow(\"err stack\", () => { const e = structuredClone(new Error(\"m\")); return typeof e.stack + \" \" + e.name; });\nshow(\"dv\", () => structuredClone(new DataView(new ArrayBuffer(4), 1, 2)).byteLength);\nshow(\"sab copy\", () => { const s = new SharedArrayBuffer(2); const c = structuredClone(s); return [c instanceof SharedArrayBuffer, c === s].join(); });\nshow(\"date extra\", () => { const d = new Date(1); d.x = 2; const c = structuredClone(d); return [c.getTime(), c.x].join(); });\nshow(\"array holes\", () => { const c = structuredClone([1,,3]); return [c.length, 1 in c].join(); });\nshow(\"array extra\", () => { const a = [1]; a.x = 2; const c = structuredClone(a); return [c.x, c.length].join(); });\nshow(\"class\", () => { class K { constructor(){ this.a = 1; } } const c = structuredClone(new K()); return [c.constructor.name, c instanceof K].join(); });\nshow(\"symbol key\", () => { const c = structuredClone({ [Symbol(\"s\")]: 1, n: 2 }); return JSON.stringify(c) + Object.getOwnPropertySymbols(c).length; });\nshow(\"getter\", () => { const o = { get x() { return 5; } }; return structuredClone(o).x; });\nshow(\"nonenum\", () => { const o = {}; Object.defineProperty(o, \"h\", { value: 1, enumerable: false }); return Object.keys(structuredClone(o)).length + \":\" + structuredClone(o).h; });\nshow(\"boxed\", () => { const c = structuredClone(Object(\"ab\")); return typeof c + c.length; });\nshow(\"error name\", () => { const e = new TypeError(\"t\"); e.name = \"Custom\"; const c = structuredClone(e); return [c.name, c instanceof TypeError].join(); });\nshow(\"error props\", () => { const e = new RangeError(\"r\"); e.code = 7; const c = structuredClone(e); return [c.code, Object.keys(c).join()].join(); });\nshow(\"aggregate\", () => { const c = structuredClone(new AggregateError([1], \"agg\")); return [c.name, c.message, c.errors && c.errors.length].join(); });\n\nreturn out.join(\"\\n\");");

    expect(result.ok ? result.result : result.error).toBe("transfer ok => 4,0,true,true\ntransfer typed => true,4,1,2,true,0\ntransfer number THROWS TypeError ERR_INVALID_ARG_TYPE \"Failed to execute 'structuredClone': transfer in Options[0] is not an object.\" false TypeError\ntransfer obj THROWS DataCloneError 25 \"Found invalid value in transferList.\" true DOMException\ntransfer 5 THROWS TypeError ERR_INVALID_ARG_TYPE \"Failed to execute 'structuredClone': transfer in Options cannot be converted to sequence.\" false TypeError\ntransfer null THROWS TypeError ERR_INVALID_ARG_TYPE \"Failed to execute 'structuredClone': transfer in Options cannot be converted to sequence.\" false TypeError\nopts 5 THROWS TypeError ERR_INVALID_ARG_TYPE \"Failed to execute 'structuredClone': Options cannot be converted to a dictionary\" false TypeError\nopts null => 1\ntransfer same twice THROWS DataCloneError 25 \"Transfer list contains duplicate ArrayBuffer\" true DOMException\ntransfer detached THROWS DataCloneError 25 \"Cannot transfer object of unsupported type.\" true DOMException\ntransfer not in value => 1,0,true\ntransfer sab THROWS DataCloneError 25 \"Found invalid value in transferList.\" true DOMException\ntransfer empty => 3\ntransfer with no arg THROWS TypeError ERR_MISSING_ARGS \"The \\\"The value argument must be specified\\\" argument must be specified\" false TypeError\nproxy THROWS DataCloneError 25 \"#<Object> could not be cloned.\" true DOMException\nproxy nested THROWS DataCloneError 25 \"[object Array] could not be cloned.\" true DOMException\ndetached in value => 4\ndetached source THROWS DataCloneError 25 \"An ArrayBuffer is detached and could not be cloned.\" true DOMException\nweakref THROWS DataCloneError 25 \"#<WeakRef> could not be cloned.\" true DOMException\nfn in arr THROWS DataCloneError 25 \"() => 1 could not be cloned.\" true DOMException\nerr stack => string Error\ndv => 2\nsab copy => true,false\ndate extra => 1,\narray holes => 3,false\narray extra => 2,1\nclass => Object,false\nsymbol key => {\"n\":2}0\ngetter => 5\nnonenum => 0:undefined\nboxed => object2\nerror name => Error,false\nerror props => ,\naggregate => Error,agg,");
  });
});

describe("structuredClone of a Blob and a File, checked against Node 26.13", () => {
  test("copies them with their content, type and name, and keeps one copy per value", async () => {
    const result = await sandbox.execute(`const b = structuredClone(new Blob(["hi", new Uint8Array([33])], { type: "Text/Plain" }));
const f = structuredClone(new File(["x"], "n.txt", { type: "text/plain", lastModified: 42 }));
const shared = new Blob(["s"]);
const pair = structuredClone({ a: shared, b: shared });
const empty = structuredClone(new Blob([]));
[b instanceof Blob, b.size, b.type, await b.text(), f instanceof File, f.name, f.size, f.type, f.lastModified, pair.a === pair.b, pair.a !== shared, empty.size, empty.type === ""].join(" ");`);

    expect(result.ok ? result.result : result.error).toBe("true 3 text/plain hi! true n.txt 1 text/plain 42 true true 0 true");
  });
});

describe("structuredClone of an object that only claims to be a Blob, checked against Node 26.13", () => {
  test("clones it as the ordinary object it is", async () => {
    const result = await sandbox.execute(`const fakeBlob = structuredClone({ [Symbol.toStringTag]: "Blob" });
const fakeFile = structuredClone({ [Symbol.toStringTag]: "File", a: 1 });
const fromPrototype = structuredClone(Object.create(Blob.prototype));
[JSON.stringify(fakeBlob), JSON.stringify(fakeFile), Object.getPrototypeOf(fromPrototype) === Object.prototype].join(" ");`);

    expect(result.ok ? result.result : result.error).toBe('{} {"a":1} true');
  });
});

describe("structuredClone of objects that carry a tag of their own", () => {
  test("copies them by what they are and not by what they say, as Node does", async () => {
    const result = await sandbox.execute(`
      class Tagged { constructor() { this.a = 1; } get [Symbol.toStringTag]() { return "Tagged"; } }
      class Rows extends Map { get [Symbol.toStringTag]() { return "Rows"; } }
      const out = [];
      for (const value of [new Tagged(), { [Symbol.toStringTag]: "Map", b: 2 }, { [Symbol.toStringTag]: "Date" }, Math, JSON, Object.create(Map.prototype), new Rows([[1, 2]])]) {
        const copy = structuredClone(value);
        out.push(Object.prototype.toString.call(copy) + " " + JSON.stringify(copy) + " " + (copy instanceof Map));
      }
      console.log(out.join("\\n"));
    `);

    expect(result.logs).toEqual([
      [
        '[object Object] {"a":1} false',
        '[object Object] {"b":2} false',
        "[object Object] {} false",
        "[object Object] {} false",
        "[object Object] {} false",
        "[object Object] {} false",
        "[object Map] {} true",
      ].join("\n"),
    ]);
  });
});

describe("structuredClone of an error with a cause, checked against Node 26.13", () => {
  test("keeps the cause as a property that does not show, as Node does", async () => {
    const result = await sandbox.execute(`const e = structuredClone(new RangeError("re", { cause: "c" })); console.log([e.cause, Object.keys(e).join(), Object.getOwnPropertyDescriptor(e, "cause").enumerable].join("|"))`);
    expect(result.logs).toEqual(["c||false"]);
  });
});

describe("structuredClone of a resizable array buffer, checked against Node 26.13", () => {
  test("stays resizable with its maximum and its bytes, whether copied or transferred", async () => {
    const result = await sandbox.execute(`const b = new ArrayBuffer(4, { maxByteLength: 16 });
new Uint8Array(b).set([1, 2, 3, 4]);
const c = structuredClone(b);
const t = structuredClone(b, { transfer: [b] });
c.resize(8);
[c.resizable, c.maxByteLength, c.byteLength, Array.from(new Uint8Array(c)).join(), t.resizable, t.maxByteLength, t.byteLength, b.detached].join(" ");`);

    expect(result.ok ? result.result : result.error).toBe("true 16 8 1,2,3,4,0,0,0,0 true 16 4 true");
  }, 30_000);
});
