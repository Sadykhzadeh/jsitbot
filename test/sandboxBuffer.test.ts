import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

// Each test runs a part of a probe of Buffer in the sandbox and compares the lines it
// returns with what Node 26.13.0 printed for the same calls, one line per call. The
// probes leave out what depends on Node's allocation pool (the size of the memory a
// small Buffer sits in) and the methods Buffer has in Node that this sandbox does not.
describe("Buffer, checked against Node 26.13", () => {
  test("from, toString, read and write, calls 1 to 40", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : typeof r === \"object\" && r !== null && !(r instanceof Uint8Array) ? JSON.stringify(r) : (r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"] \" + Object.prototype.toString.call(r) + \" \" + (r.constructor && r.constructor.name) : String(r))));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"from utf8 hi\", () => B.from(\"hi\").toString(\"hex\"));\nt(\"from empty\", () => B.from(\"\").length);\nt(\"from array\", () => B.from([1, 2, 255, 256, -1, 3.7]));\nt(\"from array strings\", () => B.from([\"7\", \"x\"]));\nt(\"from arraybuffer\", () => { const ab = new ArrayBuffer(4); const b = B.from(ab); b[0] = 9; return new Uint8Array(ab)[0] + \" \" + b.length; });\nt(\"from arraybuffer offset\", () => { const ab = new ArrayBuffer(8); const b = B.from(ab, 2, 3); return b.length + \" \" + b.byteOffset; });\nt(\"from arraybuffer offset bad\", () => B.from(new ArrayBuffer(4), 9));\nt(\"from buffer copy\", () => { const a = B.from([1, 2]); const b = B.from(a); b[0] = 7; return a[0]; });\nt(\"from typed array\", () => B.from(new Uint16Array([1, 256])));\nt(\"from hex\", () => B.from(\"68656c6c6f\", \"hex\").toString());\nt(\"from hex odd\", () => B.from(\"abc\", \"hex\").toString(\"hex\"));\nt(\"from hex bad char\", () => B.from(\"zz1\", \"hex\").length);\nt(\"from base64\", () => B.from(\"aGVsbG8=\", \"base64\").toString());\nt(\"from base64 nopad\", () => B.from(\"aGVsbG8\", \"base64\").toString());\nt(\"from base64 url\", () => B.from(\"-_8\", \"base64\").toString(\"hex\"));\nt(\"from base64url\", () => B.from(\"-_8=\", \"base64url\").toString(\"hex\"));\nt(\"from base64 ws\", () => B.from(\" aG Vs\\nbG8= \", \"base64\").toString());\nt(\"from latin1\", () => B.from(\"héÿ\", \"latin1\").toString(\"hex\"));\nt(\"from binary\", () => B.from(\"hé\", \"binary\").toString(\"hex\"));\nt(\"from ascii\", () => B.from(\"hé€\", \"ascii\").toString(\"hex\"));\nt(\"from utf16le\", () => B.from(\"hé\", \"utf16le\").toString(\"hex\"));\nt(\"from ucs2\", () => B.from(\"hi\", \"ucs2\").toString(\"hex\"));\nt(\"from ucs-2\", () => B.from(\"hi\", \"ucs-2\").length);\nt(\"from utf-16le\", () => B.from(\"hi\", \"utf-16le\").length);\nt(\"from UTF8 upper\", () => B.from(\"hi\", \"UTF8\").toString(\"hex\"));\nt(\"from utf-8\", () => B.from(\"€\", \"utf-8\").toString(\"hex\"));\nt(\"from bogus encoding\", () => B.from(\"x\", \"bogus\"));\nt(\"from empty encoding\", () => B.from(\"x\", \"\").toString(\"hex\"));\nt(\"from null encoding\", () => B.from(\"x\", null).toString(\"hex\"));\nt(\"from number\", () => B.from(1));\nt(\"from null\", () => B.from(null));\nt(\"from undefined\", () => B.from());\nt(\"from object\", () => B.from({}));\nt(\"from object length\", () => B.from({ length: 2, 0: 5, 1: 6 }));\nt(\"from emoji\", () => B.from(\"😀\").toString(\"hex\"));\nt(\"from lone surrogate\", () => B.from(\"\\ud800\").toString(\"hex\"));\nt(\"from latin1 high\", () => B.from(\"ĀA\", \"latin1\").toString(\"hex\"));\nt(\"alloc 3\", () => B.alloc(3));\nt(\"alloc fill num\", () => B.alloc(3, 7));\nt(\"alloc fill str\", () => B.alloc(5, \"ab\").toString());\nt(\"alloc fill hex\", () => B.alloc(4, \"0102\", \"hex\").toString(\"hex\"));\nt(\"alloc fill base64\", () => B.alloc(3, \"aGk=\", \"base64\").toString());\nt(\"alloc zero\", () => B.alloc(0).length);\nt(\"alloc negative\", () => B.alloc(-1));\nt(\"alloc noarg\", () => B.alloc());\nt(\"alloc non-number\", () => B.alloc(\"3\"));\nt(\"allocUnsafe\", () => B.allocUnsafe(2).length);\nt(\"concat\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")]).toString());\nt(\"concat totalLength\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")], 3).toString());\nt(\"concat totalLength longer\", () => B.concat([B.from(\"ab\")], 4).toString(\"hex\"));\nt(\"concat empty\", () => B.concat([]).length);\nt(\"concat not array\", () => B.concat(B.from(\"x\")));\nt(\"concat bad item\", () => B.concat([B.from(\"a\"), \"b\"]));\nt(\"concat uint8 items\", () => B.concat([new Uint8Array([1])]).toString(\"hex\"));\nt(\"byteLength utf8\", () => B.byteLength(\"€\"));\nt(\"byteLength hex\", () => B.byteLength(\"abc\", \"hex\"));\nt(\"byteLength base64\", () => B.byteLength(\"aGVsbG8=\"));\nt(\"byteLength buffer\", () => B.byteLength(B.from([1, 2])));\nt(\"byteLength arraybuffer\", () => B.byteLength(new ArrayBuffer(7)));\nt(\"byteLength number\", () => B.byteLength(5));\nt(\"byteLength utf16\", () => B.byteLength(\"ab\", \"utf16le\"));\nt(\"isBuffer\", () => B.isBuffer(B.from(\"a\")));\nt(\"isBuffer uint8\", () => B.isBuffer(new Uint8Array(1)));\nt(\"isBuffer no arg\", () => B.isBuffer());\nt(\"isEncoding hex\", () => B.isEncoding(\"hex\"));\nt(\"isEncoding bogus\", () => B.isEncoding(\"bogus\"));\nt(\"isEncoding utf8 upper\", () => B.isEncoding(\"UTF-8\"));\nt(\"instanceof Uint8Array\", () => B.from(\"a\") instanceof Uint8Array);\nt(\"constructor name\", () => B.from(\"a\").constructor.name);\nt(\"Buffer is Uint8Array subclass\", () => Object.getPrototypeOf(B) === Uint8Array);\nt(\"BYTES_PER_ELEMENT\", () => B.BYTES_PER_ELEMENT);\nt(\"toString default\", () => B.from([104, 105]).toString());\nt(\"toString utf8 range\", () => B.from(\"hello\").toString(\"utf8\", 1, 3));\nt(\"toString start only\", () => B.from(\"hello\").toString(\"utf8\", 2));\nt(\"toString end past\", () => B.from(\"hello\").toString(\"utf8\", 0, 99));\nt(\"toString neg start\", () => B.from(\"hello\").toString(\"utf8\", -3));\nt(\"toString start after end\", () => B.from(\"hello\").toString(\"utf8\", 3, 1));\nt(\"toString start nan\", () => B.from(\"hello\").toString(\"utf8\", \"x\"));\nt(\"toString hex\", () => B.from([0, 255, 16]).toString(\"hex\"));\nt(\"toString hex range\", () => B.from([0, 255, 16]).toString(\"hex\", 1));\nt(\"toString base64\", () => B.from(\"hello\").toString(\"base64\"));\nt(\"toString base64url\", () => B.from([251, 255]).toString(\"base64url\"));\nt(\"toString latin1\", () => B.from([233, 255]).toString(\"latin1\").charCodeAt(0));\nt(\"toString binary\", () => B.from([233]).toString(\"binary\").charCodeAt(0));\nt(\"toString ascii\", () => B.from([233, 65]).toString(\"ascii\").charCodeAt(0));\nt(\"toString utf16le\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\"));\nt(\"toString ucs2 odd\", () => B.from([104, 0, 105]).toString(\"ucs2\"));\nt(\"toString utf8 invalid\", () => B.from([0xff, 0x41]).toString().charCodeAt(0));\nt(\"toString utf8 truncated\", () => B.from([0xe2, 0x82]).toString().length);\nt(\"toString bogus\", () => B.from(\"a\").toString(\"bogus\"));\nt(\"toString empty encoding\", () => B.from(\"hi\").toString(\"\"));\nt(\"toString null encoding\", () => B.from(\"hi\").toString(null));\nt(\"toString empty buffer\", () => JSON.stringify(B.alloc(0).toString(\"hex\")));\nt(\"equals\", () => B.from(\"ab\").equals(B.from(\"ab\")));\nt(\"equals false\", () => B.from(\"ab\").equals(B.from(\"ac\")));\nt(\"equals diff length\", () => B.from(\"a\").equals(B.from(\"ab\")));\nt(\"equals uint8\", () => B.from([1]).equals(new Uint8Array([1])));\nt(\"equals string\", () => B.from(\"a\").equals(\"a\"));\nt(\"equals nothing\", () => B.from(\"a\").equals());\nt(\"slice\", () => B.from(\"hello\").slice(1, 3).toString());\nt(\"slice shares\", () => { const b = B.from(\"hello\"); const s = b.slice(0, 2); s[0] = 72; return b.toString(); });\nt(\"slice negative\", () => B.from(\"hello\").slice(-2).toString());\nt(\"subarray\", () => B.from(\"hello\").subarray(1).toString());\nt(\"subarray instance\", () => B.from(\"hello\").subarray(1) instanceof Buffer);\nt(\"length\", () => B.from(\"hello\").length);\nt(\"index\", () => B.from(\"hi\")[1]);\nt(\"index out of range\", () => B.from(\"hi\")[5]);\nt(\"index assign coerce\", () => { const b = B.alloc(1); b[0] = 300; return b[0]; });\nt(\"iterate\", () => [...B.from(\"ab\")].join());\nt(\"entries\", () => [...B.from(\"ab\").entries()].join(\"|\"));\nt(\"toJSON\", () => JSON.stringify(B.from(\"hi\").toJSON()));\nt(\"toJSON empty\", () => JSON.stringify(B.alloc(0).toJSON()));\nt(\"JSON.stringify\", () => JSON.stringify(B.from([1, 2])));\nt(\"write\", () => { const b = B.alloc(5); const n = b.write(\"hey\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset\", () => { const b = B.alloc(5); const n = b.write(\"hey\", 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset length\", () => { const b = B.alloc(5); const n = b.write(\"heyy\", 1, 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding\", () => { const b = B.alloc(4); const n = b.write(\"6869\", 0, \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding as offset\", () => { const b = B.alloc(4); const n = b.write(\"6869\", \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write truncates multi byte\", () => { const b = B.alloc(2); const n = b.write(\"€\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset out of range\", () => B.alloc(2).write(\"a\", 5));\nt(\"write non string\", () => B.alloc(2).write(5));\nt(\"write utf16le\", () => { const b = B.alloc(4); const n = b.write(\"ab\", \"utf16le\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"readUInt8\", () => B.from([1, 2]).readUInt8(1));\nt(\"readUInt8 out\", () => B.from([1, 2]).readUInt8(2));\nt(\"readUInt8 negative\", () => B.from([1, 2]).readUInt8(-1));\nt(\"readUInt8 no arg\", () => B.from([1, 2]).readUInt8());\nt(\"readUInt8 float\", () => B.from([1, 2]).readUInt8(0.5));\nt(\"readUInt16LE\", () => B.from([1, 2]).readUInt16LE(0));\nt(\"readUInt16BE\", () => B.from([1, 2]).readUInt16BE(0));\nt(\"readUInt16BE out\", () => B.from([1, 2]).readUInt16BE(1));\nt(\"readUInt32LE\", () => B.from([1, 2, 3, 4]).readUInt32LE(0));\nt(\"readUInt32BE\", () => B.from([1, 2, 3, 4]).readUInt32BE(0));\nt(\"readUInt32BE out\", () => B.from([1, 2, 3]).readUInt32BE(0));\nt(\"readUInt32BE max\", () => B.from([255, 255, 255, 255]).readUInt32BE(0));\nt(\"writeUInt8\", () => { const b = B.alloc(2); const n = b.writeUInt8(255, 1); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt8 overflow\", () => B.alloc(2).writeUInt8(256, 0));\nt(\"writeUInt8 negative\", () => B.alloc(2).writeUInt8(-1, 0));\nt(\"writeUInt8 float\", () => B.alloc(2).writeUInt8(1.5, 0));\nt(\"writeUInt16LE\", () => { const b = B.alloc(2); b.writeUInt16LE(0x1234, 0); return b.toString(\"hex\"); });\nt(\"writeUInt16BE\", () => { const b = B.alloc(2); const n = b.writeUInt16BE(0x1234, 0); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt16BE overflow\", () => B.alloc(2).writeUInt16BE(65536, 0));\nt(\"writeUInt16BE out of range\", () => B.alloc(2).writeUInt16BE(1, 1));\nt(\"writeUInt32LE\", () => { const b = B.alloc(4); b.writeUInt32LE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE\", () => { const b = B.alloc(4); b.writeUInt32BE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE neg\", () => B.alloc(4).writeUInt32BE(-5, 0));\nt(\"writeUInt32BE offset string\", () => B.alloc(4).writeUInt32BE(5, \"0\"));\nt(\"writeUInt8 offset too big\", () => B.alloc(1).writeUInt8(1, 1));\nt(\"readUInt8 on sliced\", () => B.from([9, 8, 7]).subarray(1).readUInt8(0));\nt(\"equals then concat\", () => B.concat([B.from(\"a\"), B.from(\"b\")]).equals(B.from(\"ab\")));\nt(\"from string then length\", () => B.from(\"€€\").length);\nt(\"alloc string fill empty\", () => B.alloc(3, \"\").toString(\"hex\"));\nt(\"compare\", () => B.compare ? typeof B.compare : \"none\");\nt(\"indexOf\", () => B.from(\"hello\").indexOf(\"l\"));\nt(\"includes\", () => B.from(\"hello\").includes(\"ell\"));\nt(\"fill\", () => B.alloc(3).fill(\"a\").toString());\nt(\"toString ascii high\", () => B.from([0xc3, 0xa9]).toString(\"ascii\"));\nt(\"toString latin1 utf8 pair\", () => B.from([0xc3, 0xa9]).toString(\"latin1\"));\nt(\"isBuffer subclass\", () => { class S extends Buffer {} return Buffer.isBuffer(new S(1)); });\nt(\"from string hex upper\", () => B.from(\"ABCD\", \"hex\").toString(\"hex\"));\nt(\"base64 decode invalid partial\", () => B.from(\"a\", \"base64\").length);\nt(\"hex write partial\", () => { const b = B.alloc(2); return b.write(\"abcd\", \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"length of hex odd string\", () => B.from(\"abc\", \"hex\").length);\n\nreturn out.slice(0,40).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("from utf8 hi => \"6869\"\nfrom empty => 0\nfrom array => [1,2,255,0,255,3] [object Uint8Array] Buffer\nfrom array strings => [7,0] [object Uint8Array] Buffer\nfrom arraybuffer => \"9 4\"\nfrom arraybuffer offset => \"3 2\"\nfrom arraybuffer offset bad THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS \"\\\"offset\\\" is outside of buffer bounds\"\nfrom buffer copy => 1\nfrom typed array => [1,0] [object Uint8Array] Buffer\nfrom hex => \"hello\"\nfrom hex odd => \"ab\"\nfrom hex bad char => 0\nfrom base64 => \"hello\"\nfrom base64 nopad => \"hello\"\nfrom base64 url => \"fbff\"\nfrom base64url => \"fbff\"\nfrom base64 ws => \"hello\"\nfrom latin1 => \"68e9ff\"\nfrom binary => \"68e9\"\nfrom ascii => \"68e9ac\"\nfrom utf16le => \"6800e900\"\nfrom ucs2 => \"68006900\"\nfrom ucs-2 => 4\nfrom utf-16le => 4\nfrom UTF8 upper => \"6869\"\nfrom utf-8 => \"e282ac\"\nfrom bogus encoding THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: bogus\"\nfrom empty encoding => \"78\"\nfrom null encoding => \"78\"\nfrom number THROWS TypeError ERR_INVALID_ARG_TYPE \"The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received type number (1)\"\nfrom null THROWS TypeError ERR_INVALID_ARG_TYPE \"The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received null\"\nfrom undefined THROWS TypeError ERR_INVALID_ARG_TYPE \"The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received undefined\"\nfrom object THROWS TypeError ERR_INVALID_ARG_TYPE \"The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received an instance of Object\"\nfrom object length => [5,6] [object Uint8Array] Buffer\nfrom emoji => \"f09f9880\"\nfrom lone surrogate => \"efbfbd\"\nfrom latin1 high => \"0041\"\nalloc 3 => [0,0,0] [object Uint8Array] Buffer\nalloc fill num => [7,7,7] [object Uint8Array] Buffer\nalloc fill str => \"ababa\"");
  });

  test("from, toString, read and write, calls 41 to 80", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : typeof r === \"object\" && r !== null && !(r instanceof Uint8Array) ? JSON.stringify(r) : (r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"] \" + Object.prototype.toString.call(r) + \" \" + (r.constructor && r.constructor.name) : String(r))));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"from utf8 hi\", () => B.from(\"hi\").toString(\"hex\"));\nt(\"from empty\", () => B.from(\"\").length);\nt(\"from array\", () => B.from([1, 2, 255, 256, -1, 3.7]));\nt(\"from array strings\", () => B.from([\"7\", \"x\"]));\nt(\"from arraybuffer\", () => { const ab = new ArrayBuffer(4); const b = B.from(ab); b[0] = 9; return new Uint8Array(ab)[0] + \" \" + b.length; });\nt(\"from arraybuffer offset\", () => { const ab = new ArrayBuffer(8); const b = B.from(ab, 2, 3); return b.length + \" \" + b.byteOffset; });\nt(\"from arraybuffer offset bad\", () => B.from(new ArrayBuffer(4), 9));\nt(\"from buffer copy\", () => { const a = B.from([1, 2]); const b = B.from(a); b[0] = 7; return a[0]; });\nt(\"from typed array\", () => B.from(new Uint16Array([1, 256])));\nt(\"from hex\", () => B.from(\"68656c6c6f\", \"hex\").toString());\nt(\"from hex odd\", () => B.from(\"abc\", \"hex\").toString(\"hex\"));\nt(\"from hex bad char\", () => B.from(\"zz1\", \"hex\").length);\nt(\"from base64\", () => B.from(\"aGVsbG8=\", \"base64\").toString());\nt(\"from base64 nopad\", () => B.from(\"aGVsbG8\", \"base64\").toString());\nt(\"from base64 url\", () => B.from(\"-_8\", \"base64\").toString(\"hex\"));\nt(\"from base64url\", () => B.from(\"-_8=\", \"base64url\").toString(\"hex\"));\nt(\"from base64 ws\", () => B.from(\" aG Vs\\nbG8= \", \"base64\").toString());\nt(\"from latin1\", () => B.from(\"héÿ\", \"latin1\").toString(\"hex\"));\nt(\"from binary\", () => B.from(\"hé\", \"binary\").toString(\"hex\"));\nt(\"from ascii\", () => B.from(\"hé€\", \"ascii\").toString(\"hex\"));\nt(\"from utf16le\", () => B.from(\"hé\", \"utf16le\").toString(\"hex\"));\nt(\"from ucs2\", () => B.from(\"hi\", \"ucs2\").toString(\"hex\"));\nt(\"from ucs-2\", () => B.from(\"hi\", \"ucs-2\").length);\nt(\"from utf-16le\", () => B.from(\"hi\", \"utf-16le\").length);\nt(\"from UTF8 upper\", () => B.from(\"hi\", \"UTF8\").toString(\"hex\"));\nt(\"from utf-8\", () => B.from(\"€\", \"utf-8\").toString(\"hex\"));\nt(\"from bogus encoding\", () => B.from(\"x\", \"bogus\"));\nt(\"from empty encoding\", () => B.from(\"x\", \"\").toString(\"hex\"));\nt(\"from null encoding\", () => B.from(\"x\", null).toString(\"hex\"));\nt(\"from number\", () => B.from(1));\nt(\"from null\", () => B.from(null));\nt(\"from undefined\", () => B.from());\nt(\"from object\", () => B.from({}));\nt(\"from object length\", () => B.from({ length: 2, 0: 5, 1: 6 }));\nt(\"from emoji\", () => B.from(\"😀\").toString(\"hex\"));\nt(\"from lone surrogate\", () => B.from(\"\\ud800\").toString(\"hex\"));\nt(\"from latin1 high\", () => B.from(\"ĀA\", \"latin1\").toString(\"hex\"));\nt(\"alloc 3\", () => B.alloc(3));\nt(\"alloc fill num\", () => B.alloc(3, 7));\nt(\"alloc fill str\", () => B.alloc(5, \"ab\").toString());\nt(\"alloc fill hex\", () => B.alloc(4, \"0102\", \"hex\").toString(\"hex\"));\nt(\"alloc fill base64\", () => B.alloc(3, \"aGk=\", \"base64\").toString());\nt(\"alloc zero\", () => B.alloc(0).length);\nt(\"alloc negative\", () => B.alloc(-1));\nt(\"alloc noarg\", () => B.alloc());\nt(\"alloc non-number\", () => B.alloc(\"3\"));\nt(\"allocUnsafe\", () => B.allocUnsafe(2).length);\nt(\"concat\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")]).toString());\nt(\"concat totalLength\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")], 3).toString());\nt(\"concat totalLength longer\", () => B.concat([B.from(\"ab\")], 4).toString(\"hex\"));\nt(\"concat empty\", () => B.concat([]).length);\nt(\"concat not array\", () => B.concat(B.from(\"x\")));\nt(\"concat bad item\", () => B.concat([B.from(\"a\"), \"b\"]));\nt(\"concat uint8 items\", () => B.concat([new Uint8Array([1])]).toString(\"hex\"));\nt(\"byteLength utf8\", () => B.byteLength(\"€\"));\nt(\"byteLength hex\", () => B.byteLength(\"abc\", \"hex\"));\nt(\"byteLength base64\", () => B.byteLength(\"aGVsbG8=\"));\nt(\"byteLength buffer\", () => B.byteLength(B.from([1, 2])));\nt(\"byteLength arraybuffer\", () => B.byteLength(new ArrayBuffer(7)));\nt(\"byteLength number\", () => B.byteLength(5));\nt(\"byteLength utf16\", () => B.byteLength(\"ab\", \"utf16le\"));\nt(\"isBuffer\", () => B.isBuffer(B.from(\"a\")));\nt(\"isBuffer uint8\", () => B.isBuffer(new Uint8Array(1)));\nt(\"isBuffer no arg\", () => B.isBuffer());\nt(\"isEncoding hex\", () => B.isEncoding(\"hex\"));\nt(\"isEncoding bogus\", () => B.isEncoding(\"bogus\"));\nt(\"isEncoding utf8 upper\", () => B.isEncoding(\"UTF-8\"));\nt(\"instanceof Uint8Array\", () => B.from(\"a\") instanceof Uint8Array);\nt(\"constructor name\", () => B.from(\"a\").constructor.name);\nt(\"Buffer is Uint8Array subclass\", () => Object.getPrototypeOf(B) === Uint8Array);\nt(\"BYTES_PER_ELEMENT\", () => B.BYTES_PER_ELEMENT);\nt(\"toString default\", () => B.from([104, 105]).toString());\nt(\"toString utf8 range\", () => B.from(\"hello\").toString(\"utf8\", 1, 3));\nt(\"toString start only\", () => B.from(\"hello\").toString(\"utf8\", 2));\nt(\"toString end past\", () => B.from(\"hello\").toString(\"utf8\", 0, 99));\nt(\"toString neg start\", () => B.from(\"hello\").toString(\"utf8\", -3));\nt(\"toString start after end\", () => B.from(\"hello\").toString(\"utf8\", 3, 1));\nt(\"toString start nan\", () => B.from(\"hello\").toString(\"utf8\", \"x\"));\nt(\"toString hex\", () => B.from([0, 255, 16]).toString(\"hex\"));\nt(\"toString hex range\", () => B.from([0, 255, 16]).toString(\"hex\", 1));\nt(\"toString base64\", () => B.from(\"hello\").toString(\"base64\"));\nt(\"toString base64url\", () => B.from([251, 255]).toString(\"base64url\"));\nt(\"toString latin1\", () => B.from([233, 255]).toString(\"latin1\").charCodeAt(0));\nt(\"toString binary\", () => B.from([233]).toString(\"binary\").charCodeAt(0));\nt(\"toString ascii\", () => B.from([233, 65]).toString(\"ascii\").charCodeAt(0));\nt(\"toString utf16le\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\"));\nt(\"toString ucs2 odd\", () => B.from([104, 0, 105]).toString(\"ucs2\"));\nt(\"toString utf8 invalid\", () => B.from([0xff, 0x41]).toString().charCodeAt(0));\nt(\"toString utf8 truncated\", () => B.from([0xe2, 0x82]).toString().length);\nt(\"toString bogus\", () => B.from(\"a\").toString(\"bogus\"));\nt(\"toString empty encoding\", () => B.from(\"hi\").toString(\"\"));\nt(\"toString null encoding\", () => B.from(\"hi\").toString(null));\nt(\"toString empty buffer\", () => JSON.stringify(B.alloc(0).toString(\"hex\")));\nt(\"equals\", () => B.from(\"ab\").equals(B.from(\"ab\")));\nt(\"equals false\", () => B.from(\"ab\").equals(B.from(\"ac\")));\nt(\"equals diff length\", () => B.from(\"a\").equals(B.from(\"ab\")));\nt(\"equals uint8\", () => B.from([1]).equals(new Uint8Array([1])));\nt(\"equals string\", () => B.from(\"a\").equals(\"a\"));\nt(\"equals nothing\", () => B.from(\"a\").equals());\nt(\"slice\", () => B.from(\"hello\").slice(1, 3).toString());\nt(\"slice shares\", () => { const b = B.from(\"hello\"); const s = b.slice(0, 2); s[0] = 72; return b.toString(); });\nt(\"slice negative\", () => B.from(\"hello\").slice(-2).toString());\nt(\"subarray\", () => B.from(\"hello\").subarray(1).toString());\nt(\"subarray instance\", () => B.from(\"hello\").subarray(1) instanceof Buffer);\nt(\"length\", () => B.from(\"hello\").length);\nt(\"index\", () => B.from(\"hi\")[1]);\nt(\"index out of range\", () => B.from(\"hi\")[5]);\nt(\"index assign coerce\", () => { const b = B.alloc(1); b[0] = 300; return b[0]; });\nt(\"iterate\", () => [...B.from(\"ab\")].join());\nt(\"entries\", () => [...B.from(\"ab\").entries()].join(\"|\"));\nt(\"toJSON\", () => JSON.stringify(B.from(\"hi\").toJSON()));\nt(\"toJSON empty\", () => JSON.stringify(B.alloc(0).toJSON()));\nt(\"JSON.stringify\", () => JSON.stringify(B.from([1, 2])));\nt(\"write\", () => { const b = B.alloc(5); const n = b.write(\"hey\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset\", () => { const b = B.alloc(5); const n = b.write(\"hey\", 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset length\", () => { const b = B.alloc(5); const n = b.write(\"heyy\", 1, 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding\", () => { const b = B.alloc(4); const n = b.write(\"6869\", 0, \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding as offset\", () => { const b = B.alloc(4); const n = b.write(\"6869\", \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write truncates multi byte\", () => { const b = B.alloc(2); const n = b.write(\"€\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset out of range\", () => B.alloc(2).write(\"a\", 5));\nt(\"write non string\", () => B.alloc(2).write(5));\nt(\"write utf16le\", () => { const b = B.alloc(4); const n = b.write(\"ab\", \"utf16le\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"readUInt8\", () => B.from([1, 2]).readUInt8(1));\nt(\"readUInt8 out\", () => B.from([1, 2]).readUInt8(2));\nt(\"readUInt8 negative\", () => B.from([1, 2]).readUInt8(-1));\nt(\"readUInt8 no arg\", () => B.from([1, 2]).readUInt8());\nt(\"readUInt8 float\", () => B.from([1, 2]).readUInt8(0.5));\nt(\"readUInt16LE\", () => B.from([1, 2]).readUInt16LE(0));\nt(\"readUInt16BE\", () => B.from([1, 2]).readUInt16BE(0));\nt(\"readUInt16BE out\", () => B.from([1, 2]).readUInt16BE(1));\nt(\"readUInt32LE\", () => B.from([1, 2, 3, 4]).readUInt32LE(0));\nt(\"readUInt32BE\", () => B.from([1, 2, 3, 4]).readUInt32BE(0));\nt(\"readUInt32BE out\", () => B.from([1, 2, 3]).readUInt32BE(0));\nt(\"readUInt32BE max\", () => B.from([255, 255, 255, 255]).readUInt32BE(0));\nt(\"writeUInt8\", () => { const b = B.alloc(2); const n = b.writeUInt8(255, 1); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt8 overflow\", () => B.alloc(2).writeUInt8(256, 0));\nt(\"writeUInt8 negative\", () => B.alloc(2).writeUInt8(-1, 0));\nt(\"writeUInt8 float\", () => B.alloc(2).writeUInt8(1.5, 0));\nt(\"writeUInt16LE\", () => { const b = B.alloc(2); b.writeUInt16LE(0x1234, 0); return b.toString(\"hex\"); });\nt(\"writeUInt16BE\", () => { const b = B.alloc(2); const n = b.writeUInt16BE(0x1234, 0); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt16BE overflow\", () => B.alloc(2).writeUInt16BE(65536, 0));\nt(\"writeUInt16BE out of range\", () => B.alloc(2).writeUInt16BE(1, 1));\nt(\"writeUInt32LE\", () => { const b = B.alloc(4); b.writeUInt32LE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE\", () => { const b = B.alloc(4); b.writeUInt32BE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE neg\", () => B.alloc(4).writeUInt32BE(-5, 0));\nt(\"writeUInt32BE offset string\", () => B.alloc(4).writeUInt32BE(5, \"0\"));\nt(\"writeUInt8 offset too big\", () => B.alloc(1).writeUInt8(1, 1));\nt(\"readUInt8 on sliced\", () => B.from([9, 8, 7]).subarray(1).readUInt8(0));\nt(\"equals then concat\", () => B.concat([B.from(\"a\"), B.from(\"b\")]).equals(B.from(\"ab\")));\nt(\"from string then length\", () => B.from(\"€€\").length);\nt(\"alloc string fill empty\", () => B.alloc(3, \"\").toString(\"hex\"));\nt(\"compare\", () => B.compare ? typeof B.compare : \"none\");\nt(\"indexOf\", () => B.from(\"hello\").indexOf(\"l\"));\nt(\"includes\", () => B.from(\"hello\").includes(\"ell\"));\nt(\"fill\", () => B.alloc(3).fill(\"a\").toString());\nt(\"toString ascii high\", () => B.from([0xc3, 0xa9]).toString(\"ascii\"));\nt(\"toString latin1 utf8 pair\", () => B.from([0xc3, 0xa9]).toString(\"latin1\"));\nt(\"isBuffer subclass\", () => { class S extends Buffer {} return Buffer.isBuffer(new S(1)); });\nt(\"from string hex upper\", () => B.from(\"ABCD\", \"hex\").toString(\"hex\"));\nt(\"base64 decode invalid partial\", () => B.from(\"a\", \"base64\").length);\nt(\"hex write partial\", () => { const b = B.alloc(2); return b.write(\"abcd\", \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"length of hex odd string\", () => B.from(\"abc\", \"hex\").length);\n\nreturn out.slice(40,80).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("alloc fill hex => \"01020102\"\nalloc fill base64 => \"hih\"\nalloc zero => 0\nalloc negative THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"size\\\" is out of range. It must be >= 0 && <= 9007199254740991. Received -1\"\nalloc noarg THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"size\\\" argument must be of type number. Received undefined\"\nalloc non-number THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"size\\\" argument must be of type number. Received type string ('3')\"\nallocUnsafe => 2\nconcat => \"abcd\"\nconcat totalLength => \"abc\"\nconcat totalLength longer => \"61620000\"\nconcat empty => 0\nconcat not array THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"list\\\" argument must be an instance of Array. Received an instance of Buffer\"\nconcat bad item THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"list[1]\\\" argument must be an instance of Buffer or Uint8Array. Received type string ('b')\"\nconcat uint8 items => \"01\"\nbyteLength utf8 => 3\nbyteLength hex => 1\nbyteLength base64 => 8\nbyteLength buffer => 2\nbyteLength arraybuffer => 7\nbyteLength number THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"string\\\" argument must be of type string or an instance of Buffer or ArrayBuffer. Received type number (5)\"\nbyteLength utf16 => 4\nisBuffer => true\nisBuffer uint8 => false\nisBuffer no arg => false\nisEncoding hex => true\nisEncoding bogus => false\nisEncoding utf8 upper => true\ninstanceof Uint8Array => true\nconstructor name => \"Buffer\"\nBuffer is Uint8Array subclass => true\nBYTES_PER_ELEMENT => 1\ntoString default => \"hi\"\ntoString utf8 range => \"el\"\ntoString start only => \"llo\"\ntoString end past => \"hello\"\ntoString neg start => \"hello\"\ntoString start after end => \"\"\ntoString start nan => \"hello\"\ntoString hex => \"00ff10\"\ntoString hex range => \"ff10\"");
  });

  test("from, toString, read and write, calls 81 to 120", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : typeof r === \"object\" && r !== null && !(r instanceof Uint8Array) ? JSON.stringify(r) : (r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"] \" + Object.prototype.toString.call(r) + \" \" + (r.constructor && r.constructor.name) : String(r))));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"from utf8 hi\", () => B.from(\"hi\").toString(\"hex\"));\nt(\"from empty\", () => B.from(\"\").length);\nt(\"from array\", () => B.from([1, 2, 255, 256, -1, 3.7]));\nt(\"from array strings\", () => B.from([\"7\", \"x\"]));\nt(\"from arraybuffer\", () => { const ab = new ArrayBuffer(4); const b = B.from(ab); b[0] = 9; return new Uint8Array(ab)[0] + \" \" + b.length; });\nt(\"from arraybuffer offset\", () => { const ab = new ArrayBuffer(8); const b = B.from(ab, 2, 3); return b.length + \" \" + b.byteOffset; });\nt(\"from arraybuffer offset bad\", () => B.from(new ArrayBuffer(4), 9));\nt(\"from buffer copy\", () => { const a = B.from([1, 2]); const b = B.from(a); b[0] = 7; return a[0]; });\nt(\"from typed array\", () => B.from(new Uint16Array([1, 256])));\nt(\"from hex\", () => B.from(\"68656c6c6f\", \"hex\").toString());\nt(\"from hex odd\", () => B.from(\"abc\", \"hex\").toString(\"hex\"));\nt(\"from hex bad char\", () => B.from(\"zz1\", \"hex\").length);\nt(\"from base64\", () => B.from(\"aGVsbG8=\", \"base64\").toString());\nt(\"from base64 nopad\", () => B.from(\"aGVsbG8\", \"base64\").toString());\nt(\"from base64 url\", () => B.from(\"-_8\", \"base64\").toString(\"hex\"));\nt(\"from base64url\", () => B.from(\"-_8=\", \"base64url\").toString(\"hex\"));\nt(\"from base64 ws\", () => B.from(\" aG Vs\\nbG8= \", \"base64\").toString());\nt(\"from latin1\", () => B.from(\"héÿ\", \"latin1\").toString(\"hex\"));\nt(\"from binary\", () => B.from(\"hé\", \"binary\").toString(\"hex\"));\nt(\"from ascii\", () => B.from(\"hé€\", \"ascii\").toString(\"hex\"));\nt(\"from utf16le\", () => B.from(\"hé\", \"utf16le\").toString(\"hex\"));\nt(\"from ucs2\", () => B.from(\"hi\", \"ucs2\").toString(\"hex\"));\nt(\"from ucs-2\", () => B.from(\"hi\", \"ucs-2\").length);\nt(\"from utf-16le\", () => B.from(\"hi\", \"utf-16le\").length);\nt(\"from UTF8 upper\", () => B.from(\"hi\", \"UTF8\").toString(\"hex\"));\nt(\"from utf-8\", () => B.from(\"€\", \"utf-8\").toString(\"hex\"));\nt(\"from bogus encoding\", () => B.from(\"x\", \"bogus\"));\nt(\"from empty encoding\", () => B.from(\"x\", \"\").toString(\"hex\"));\nt(\"from null encoding\", () => B.from(\"x\", null).toString(\"hex\"));\nt(\"from number\", () => B.from(1));\nt(\"from null\", () => B.from(null));\nt(\"from undefined\", () => B.from());\nt(\"from object\", () => B.from({}));\nt(\"from object length\", () => B.from({ length: 2, 0: 5, 1: 6 }));\nt(\"from emoji\", () => B.from(\"😀\").toString(\"hex\"));\nt(\"from lone surrogate\", () => B.from(\"\\ud800\").toString(\"hex\"));\nt(\"from latin1 high\", () => B.from(\"ĀA\", \"latin1\").toString(\"hex\"));\nt(\"alloc 3\", () => B.alloc(3));\nt(\"alloc fill num\", () => B.alloc(3, 7));\nt(\"alloc fill str\", () => B.alloc(5, \"ab\").toString());\nt(\"alloc fill hex\", () => B.alloc(4, \"0102\", \"hex\").toString(\"hex\"));\nt(\"alloc fill base64\", () => B.alloc(3, \"aGk=\", \"base64\").toString());\nt(\"alloc zero\", () => B.alloc(0).length);\nt(\"alloc negative\", () => B.alloc(-1));\nt(\"alloc noarg\", () => B.alloc());\nt(\"alloc non-number\", () => B.alloc(\"3\"));\nt(\"allocUnsafe\", () => B.allocUnsafe(2).length);\nt(\"concat\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")]).toString());\nt(\"concat totalLength\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")], 3).toString());\nt(\"concat totalLength longer\", () => B.concat([B.from(\"ab\")], 4).toString(\"hex\"));\nt(\"concat empty\", () => B.concat([]).length);\nt(\"concat not array\", () => B.concat(B.from(\"x\")));\nt(\"concat bad item\", () => B.concat([B.from(\"a\"), \"b\"]));\nt(\"concat uint8 items\", () => B.concat([new Uint8Array([1])]).toString(\"hex\"));\nt(\"byteLength utf8\", () => B.byteLength(\"€\"));\nt(\"byteLength hex\", () => B.byteLength(\"abc\", \"hex\"));\nt(\"byteLength base64\", () => B.byteLength(\"aGVsbG8=\"));\nt(\"byteLength buffer\", () => B.byteLength(B.from([1, 2])));\nt(\"byteLength arraybuffer\", () => B.byteLength(new ArrayBuffer(7)));\nt(\"byteLength number\", () => B.byteLength(5));\nt(\"byteLength utf16\", () => B.byteLength(\"ab\", \"utf16le\"));\nt(\"isBuffer\", () => B.isBuffer(B.from(\"a\")));\nt(\"isBuffer uint8\", () => B.isBuffer(new Uint8Array(1)));\nt(\"isBuffer no arg\", () => B.isBuffer());\nt(\"isEncoding hex\", () => B.isEncoding(\"hex\"));\nt(\"isEncoding bogus\", () => B.isEncoding(\"bogus\"));\nt(\"isEncoding utf8 upper\", () => B.isEncoding(\"UTF-8\"));\nt(\"instanceof Uint8Array\", () => B.from(\"a\") instanceof Uint8Array);\nt(\"constructor name\", () => B.from(\"a\").constructor.name);\nt(\"Buffer is Uint8Array subclass\", () => Object.getPrototypeOf(B) === Uint8Array);\nt(\"BYTES_PER_ELEMENT\", () => B.BYTES_PER_ELEMENT);\nt(\"toString default\", () => B.from([104, 105]).toString());\nt(\"toString utf8 range\", () => B.from(\"hello\").toString(\"utf8\", 1, 3));\nt(\"toString start only\", () => B.from(\"hello\").toString(\"utf8\", 2));\nt(\"toString end past\", () => B.from(\"hello\").toString(\"utf8\", 0, 99));\nt(\"toString neg start\", () => B.from(\"hello\").toString(\"utf8\", -3));\nt(\"toString start after end\", () => B.from(\"hello\").toString(\"utf8\", 3, 1));\nt(\"toString start nan\", () => B.from(\"hello\").toString(\"utf8\", \"x\"));\nt(\"toString hex\", () => B.from([0, 255, 16]).toString(\"hex\"));\nt(\"toString hex range\", () => B.from([0, 255, 16]).toString(\"hex\", 1));\nt(\"toString base64\", () => B.from(\"hello\").toString(\"base64\"));\nt(\"toString base64url\", () => B.from([251, 255]).toString(\"base64url\"));\nt(\"toString latin1\", () => B.from([233, 255]).toString(\"latin1\").charCodeAt(0));\nt(\"toString binary\", () => B.from([233]).toString(\"binary\").charCodeAt(0));\nt(\"toString ascii\", () => B.from([233, 65]).toString(\"ascii\").charCodeAt(0));\nt(\"toString utf16le\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\"));\nt(\"toString ucs2 odd\", () => B.from([104, 0, 105]).toString(\"ucs2\"));\nt(\"toString utf8 invalid\", () => B.from([0xff, 0x41]).toString().charCodeAt(0));\nt(\"toString utf8 truncated\", () => B.from([0xe2, 0x82]).toString().length);\nt(\"toString bogus\", () => B.from(\"a\").toString(\"bogus\"));\nt(\"toString empty encoding\", () => B.from(\"hi\").toString(\"\"));\nt(\"toString null encoding\", () => B.from(\"hi\").toString(null));\nt(\"toString empty buffer\", () => JSON.stringify(B.alloc(0).toString(\"hex\")));\nt(\"equals\", () => B.from(\"ab\").equals(B.from(\"ab\")));\nt(\"equals false\", () => B.from(\"ab\").equals(B.from(\"ac\")));\nt(\"equals diff length\", () => B.from(\"a\").equals(B.from(\"ab\")));\nt(\"equals uint8\", () => B.from([1]).equals(new Uint8Array([1])));\nt(\"equals string\", () => B.from(\"a\").equals(\"a\"));\nt(\"equals nothing\", () => B.from(\"a\").equals());\nt(\"slice\", () => B.from(\"hello\").slice(1, 3).toString());\nt(\"slice shares\", () => { const b = B.from(\"hello\"); const s = b.slice(0, 2); s[0] = 72; return b.toString(); });\nt(\"slice negative\", () => B.from(\"hello\").slice(-2).toString());\nt(\"subarray\", () => B.from(\"hello\").subarray(1).toString());\nt(\"subarray instance\", () => B.from(\"hello\").subarray(1) instanceof Buffer);\nt(\"length\", () => B.from(\"hello\").length);\nt(\"index\", () => B.from(\"hi\")[1]);\nt(\"index out of range\", () => B.from(\"hi\")[5]);\nt(\"index assign coerce\", () => { const b = B.alloc(1); b[0] = 300; return b[0]; });\nt(\"iterate\", () => [...B.from(\"ab\")].join());\nt(\"entries\", () => [...B.from(\"ab\").entries()].join(\"|\"));\nt(\"toJSON\", () => JSON.stringify(B.from(\"hi\").toJSON()));\nt(\"toJSON empty\", () => JSON.stringify(B.alloc(0).toJSON()));\nt(\"JSON.stringify\", () => JSON.stringify(B.from([1, 2])));\nt(\"write\", () => { const b = B.alloc(5); const n = b.write(\"hey\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset\", () => { const b = B.alloc(5); const n = b.write(\"hey\", 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset length\", () => { const b = B.alloc(5); const n = b.write(\"heyy\", 1, 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding\", () => { const b = B.alloc(4); const n = b.write(\"6869\", 0, \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding as offset\", () => { const b = B.alloc(4); const n = b.write(\"6869\", \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write truncates multi byte\", () => { const b = B.alloc(2); const n = b.write(\"€\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset out of range\", () => B.alloc(2).write(\"a\", 5));\nt(\"write non string\", () => B.alloc(2).write(5));\nt(\"write utf16le\", () => { const b = B.alloc(4); const n = b.write(\"ab\", \"utf16le\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"readUInt8\", () => B.from([1, 2]).readUInt8(1));\nt(\"readUInt8 out\", () => B.from([1, 2]).readUInt8(2));\nt(\"readUInt8 negative\", () => B.from([1, 2]).readUInt8(-1));\nt(\"readUInt8 no arg\", () => B.from([1, 2]).readUInt8());\nt(\"readUInt8 float\", () => B.from([1, 2]).readUInt8(0.5));\nt(\"readUInt16LE\", () => B.from([1, 2]).readUInt16LE(0));\nt(\"readUInt16BE\", () => B.from([1, 2]).readUInt16BE(0));\nt(\"readUInt16BE out\", () => B.from([1, 2]).readUInt16BE(1));\nt(\"readUInt32LE\", () => B.from([1, 2, 3, 4]).readUInt32LE(0));\nt(\"readUInt32BE\", () => B.from([1, 2, 3, 4]).readUInt32BE(0));\nt(\"readUInt32BE out\", () => B.from([1, 2, 3]).readUInt32BE(0));\nt(\"readUInt32BE max\", () => B.from([255, 255, 255, 255]).readUInt32BE(0));\nt(\"writeUInt8\", () => { const b = B.alloc(2); const n = b.writeUInt8(255, 1); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt8 overflow\", () => B.alloc(2).writeUInt8(256, 0));\nt(\"writeUInt8 negative\", () => B.alloc(2).writeUInt8(-1, 0));\nt(\"writeUInt8 float\", () => B.alloc(2).writeUInt8(1.5, 0));\nt(\"writeUInt16LE\", () => { const b = B.alloc(2); b.writeUInt16LE(0x1234, 0); return b.toString(\"hex\"); });\nt(\"writeUInt16BE\", () => { const b = B.alloc(2); const n = b.writeUInt16BE(0x1234, 0); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt16BE overflow\", () => B.alloc(2).writeUInt16BE(65536, 0));\nt(\"writeUInt16BE out of range\", () => B.alloc(2).writeUInt16BE(1, 1));\nt(\"writeUInt32LE\", () => { const b = B.alloc(4); b.writeUInt32LE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE\", () => { const b = B.alloc(4); b.writeUInt32BE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE neg\", () => B.alloc(4).writeUInt32BE(-5, 0));\nt(\"writeUInt32BE offset string\", () => B.alloc(4).writeUInt32BE(5, \"0\"));\nt(\"writeUInt8 offset too big\", () => B.alloc(1).writeUInt8(1, 1));\nt(\"readUInt8 on sliced\", () => B.from([9, 8, 7]).subarray(1).readUInt8(0));\nt(\"equals then concat\", () => B.concat([B.from(\"a\"), B.from(\"b\")]).equals(B.from(\"ab\")));\nt(\"from string then length\", () => B.from(\"€€\").length);\nt(\"alloc string fill empty\", () => B.alloc(3, \"\").toString(\"hex\"));\nt(\"compare\", () => B.compare ? typeof B.compare : \"none\");\nt(\"indexOf\", () => B.from(\"hello\").indexOf(\"l\"));\nt(\"includes\", () => B.from(\"hello\").includes(\"ell\"));\nt(\"fill\", () => B.alloc(3).fill(\"a\").toString());\nt(\"toString ascii high\", () => B.from([0xc3, 0xa9]).toString(\"ascii\"));\nt(\"toString latin1 utf8 pair\", () => B.from([0xc3, 0xa9]).toString(\"latin1\"));\nt(\"isBuffer subclass\", () => { class S extends Buffer {} return Buffer.isBuffer(new S(1)); });\nt(\"from string hex upper\", () => B.from(\"ABCD\", \"hex\").toString(\"hex\"));\nt(\"base64 decode invalid partial\", () => B.from(\"a\", \"base64\").length);\nt(\"hex write partial\", () => { const b = B.alloc(2); return b.write(\"abcd\", \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"length of hex odd string\", () => B.from(\"abc\", \"hex\").length);\n\nreturn out.slice(80,120).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("toString base64 => \"aGVsbG8=\"\ntoString base64url => \"-_8\"\ntoString latin1 => 233\ntoString binary => 233\ntoString ascii => 105\ntoString utf16le => \"hi\"\ntoString ucs2 odd => \"h\"\ntoString utf8 invalid => 65533\ntoString utf8 truncated => 1\ntoString bogus THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: bogus\"\ntoString empty encoding THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: \"\ntoString null encoding THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: null\"\ntoString empty buffer => \"\\\"\\\"\"\nequals => true\nequals false => false\nequals diff length => false\nequals uint8 => true\nequals string THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"otherBuffer\\\" argument must be an instance of Buffer or Uint8Array. Received type string ('a')\"\nequals nothing THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"otherBuffer\\\" argument must be an instance of Buffer or Uint8Array. Received undefined\"\nslice => \"el\"\nslice shares => \"Hello\"\nslice negative => \"lo\"\nsubarray => \"ello\"\nsubarray instance => true\nlength => 5\nindex => 105\nindex out of range => undefined\nindex assign coerce => 44\niterate => \"97,98\"\nentries => \"0,97|1,98\"\ntoJSON => \"{\\\"type\\\":\\\"Buffer\\\",\\\"data\\\":[104,105]}\"\ntoJSON empty => \"{\\\"type\\\":\\\"Buffer\\\",\\\"data\\\":[]}\"\nJSON.stringify => \"{\\\"type\\\":\\\"Buffer\\\",\\\"data\\\":[1,2]}\"\nwrite => \"3 6865790000\"\nwrite offset => \"3 0000686579\"\nwrite offset length => \"2 0068650000\"\nwrite encoding => \"2 68690000\"\nwrite encoding as offset => \"2 68690000\"\nwrite truncates multi byte => \"0 0000\"\nwrite offset out of range THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 && <= 2. Received 5\"");
  });

  test("from, toString, read and write, calls 121 to 160", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : typeof r === \"object\" && r !== null && !(r instanceof Uint8Array) ? JSON.stringify(r) : (r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"] \" + Object.prototype.toString.call(r) + \" \" + (r.constructor && r.constructor.name) : String(r))));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"from utf8 hi\", () => B.from(\"hi\").toString(\"hex\"));\nt(\"from empty\", () => B.from(\"\").length);\nt(\"from array\", () => B.from([1, 2, 255, 256, -1, 3.7]));\nt(\"from array strings\", () => B.from([\"7\", \"x\"]));\nt(\"from arraybuffer\", () => { const ab = new ArrayBuffer(4); const b = B.from(ab); b[0] = 9; return new Uint8Array(ab)[0] + \" \" + b.length; });\nt(\"from arraybuffer offset\", () => { const ab = new ArrayBuffer(8); const b = B.from(ab, 2, 3); return b.length + \" \" + b.byteOffset; });\nt(\"from arraybuffer offset bad\", () => B.from(new ArrayBuffer(4), 9));\nt(\"from buffer copy\", () => { const a = B.from([1, 2]); const b = B.from(a); b[0] = 7; return a[0]; });\nt(\"from typed array\", () => B.from(new Uint16Array([1, 256])));\nt(\"from hex\", () => B.from(\"68656c6c6f\", \"hex\").toString());\nt(\"from hex odd\", () => B.from(\"abc\", \"hex\").toString(\"hex\"));\nt(\"from hex bad char\", () => B.from(\"zz1\", \"hex\").length);\nt(\"from base64\", () => B.from(\"aGVsbG8=\", \"base64\").toString());\nt(\"from base64 nopad\", () => B.from(\"aGVsbG8\", \"base64\").toString());\nt(\"from base64 url\", () => B.from(\"-_8\", \"base64\").toString(\"hex\"));\nt(\"from base64url\", () => B.from(\"-_8=\", \"base64url\").toString(\"hex\"));\nt(\"from base64 ws\", () => B.from(\" aG Vs\\nbG8= \", \"base64\").toString());\nt(\"from latin1\", () => B.from(\"héÿ\", \"latin1\").toString(\"hex\"));\nt(\"from binary\", () => B.from(\"hé\", \"binary\").toString(\"hex\"));\nt(\"from ascii\", () => B.from(\"hé€\", \"ascii\").toString(\"hex\"));\nt(\"from utf16le\", () => B.from(\"hé\", \"utf16le\").toString(\"hex\"));\nt(\"from ucs2\", () => B.from(\"hi\", \"ucs2\").toString(\"hex\"));\nt(\"from ucs-2\", () => B.from(\"hi\", \"ucs-2\").length);\nt(\"from utf-16le\", () => B.from(\"hi\", \"utf-16le\").length);\nt(\"from UTF8 upper\", () => B.from(\"hi\", \"UTF8\").toString(\"hex\"));\nt(\"from utf-8\", () => B.from(\"€\", \"utf-8\").toString(\"hex\"));\nt(\"from bogus encoding\", () => B.from(\"x\", \"bogus\"));\nt(\"from empty encoding\", () => B.from(\"x\", \"\").toString(\"hex\"));\nt(\"from null encoding\", () => B.from(\"x\", null).toString(\"hex\"));\nt(\"from number\", () => B.from(1));\nt(\"from null\", () => B.from(null));\nt(\"from undefined\", () => B.from());\nt(\"from object\", () => B.from({}));\nt(\"from object length\", () => B.from({ length: 2, 0: 5, 1: 6 }));\nt(\"from emoji\", () => B.from(\"😀\").toString(\"hex\"));\nt(\"from lone surrogate\", () => B.from(\"\\ud800\").toString(\"hex\"));\nt(\"from latin1 high\", () => B.from(\"ĀA\", \"latin1\").toString(\"hex\"));\nt(\"alloc 3\", () => B.alloc(3));\nt(\"alloc fill num\", () => B.alloc(3, 7));\nt(\"alloc fill str\", () => B.alloc(5, \"ab\").toString());\nt(\"alloc fill hex\", () => B.alloc(4, \"0102\", \"hex\").toString(\"hex\"));\nt(\"alloc fill base64\", () => B.alloc(3, \"aGk=\", \"base64\").toString());\nt(\"alloc zero\", () => B.alloc(0).length);\nt(\"alloc negative\", () => B.alloc(-1));\nt(\"alloc noarg\", () => B.alloc());\nt(\"alloc non-number\", () => B.alloc(\"3\"));\nt(\"allocUnsafe\", () => B.allocUnsafe(2).length);\nt(\"concat\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")]).toString());\nt(\"concat totalLength\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")], 3).toString());\nt(\"concat totalLength longer\", () => B.concat([B.from(\"ab\")], 4).toString(\"hex\"));\nt(\"concat empty\", () => B.concat([]).length);\nt(\"concat not array\", () => B.concat(B.from(\"x\")));\nt(\"concat bad item\", () => B.concat([B.from(\"a\"), \"b\"]));\nt(\"concat uint8 items\", () => B.concat([new Uint8Array([1])]).toString(\"hex\"));\nt(\"byteLength utf8\", () => B.byteLength(\"€\"));\nt(\"byteLength hex\", () => B.byteLength(\"abc\", \"hex\"));\nt(\"byteLength base64\", () => B.byteLength(\"aGVsbG8=\"));\nt(\"byteLength buffer\", () => B.byteLength(B.from([1, 2])));\nt(\"byteLength arraybuffer\", () => B.byteLength(new ArrayBuffer(7)));\nt(\"byteLength number\", () => B.byteLength(5));\nt(\"byteLength utf16\", () => B.byteLength(\"ab\", \"utf16le\"));\nt(\"isBuffer\", () => B.isBuffer(B.from(\"a\")));\nt(\"isBuffer uint8\", () => B.isBuffer(new Uint8Array(1)));\nt(\"isBuffer no arg\", () => B.isBuffer());\nt(\"isEncoding hex\", () => B.isEncoding(\"hex\"));\nt(\"isEncoding bogus\", () => B.isEncoding(\"bogus\"));\nt(\"isEncoding utf8 upper\", () => B.isEncoding(\"UTF-8\"));\nt(\"instanceof Uint8Array\", () => B.from(\"a\") instanceof Uint8Array);\nt(\"constructor name\", () => B.from(\"a\").constructor.name);\nt(\"Buffer is Uint8Array subclass\", () => Object.getPrototypeOf(B) === Uint8Array);\nt(\"BYTES_PER_ELEMENT\", () => B.BYTES_PER_ELEMENT);\nt(\"toString default\", () => B.from([104, 105]).toString());\nt(\"toString utf8 range\", () => B.from(\"hello\").toString(\"utf8\", 1, 3));\nt(\"toString start only\", () => B.from(\"hello\").toString(\"utf8\", 2));\nt(\"toString end past\", () => B.from(\"hello\").toString(\"utf8\", 0, 99));\nt(\"toString neg start\", () => B.from(\"hello\").toString(\"utf8\", -3));\nt(\"toString start after end\", () => B.from(\"hello\").toString(\"utf8\", 3, 1));\nt(\"toString start nan\", () => B.from(\"hello\").toString(\"utf8\", \"x\"));\nt(\"toString hex\", () => B.from([0, 255, 16]).toString(\"hex\"));\nt(\"toString hex range\", () => B.from([0, 255, 16]).toString(\"hex\", 1));\nt(\"toString base64\", () => B.from(\"hello\").toString(\"base64\"));\nt(\"toString base64url\", () => B.from([251, 255]).toString(\"base64url\"));\nt(\"toString latin1\", () => B.from([233, 255]).toString(\"latin1\").charCodeAt(0));\nt(\"toString binary\", () => B.from([233]).toString(\"binary\").charCodeAt(0));\nt(\"toString ascii\", () => B.from([233, 65]).toString(\"ascii\").charCodeAt(0));\nt(\"toString utf16le\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\"));\nt(\"toString ucs2 odd\", () => B.from([104, 0, 105]).toString(\"ucs2\"));\nt(\"toString utf8 invalid\", () => B.from([0xff, 0x41]).toString().charCodeAt(0));\nt(\"toString utf8 truncated\", () => B.from([0xe2, 0x82]).toString().length);\nt(\"toString bogus\", () => B.from(\"a\").toString(\"bogus\"));\nt(\"toString empty encoding\", () => B.from(\"hi\").toString(\"\"));\nt(\"toString null encoding\", () => B.from(\"hi\").toString(null));\nt(\"toString empty buffer\", () => JSON.stringify(B.alloc(0).toString(\"hex\")));\nt(\"equals\", () => B.from(\"ab\").equals(B.from(\"ab\")));\nt(\"equals false\", () => B.from(\"ab\").equals(B.from(\"ac\")));\nt(\"equals diff length\", () => B.from(\"a\").equals(B.from(\"ab\")));\nt(\"equals uint8\", () => B.from([1]).equals(new Uint8Array([1])));\nt(\"equals string\", () => B.from(\"a\").equals(\"a\"));\nt(\"equals nothing\", () => B.from(\"a\").equals());\nt(\"slice\", () => B.from(\"hello\").slice(1, 3).toString());\nt(\"slice shares\", () => { const b = B.from(\"hello\"); const s = b.slice(0, 2); s[0] = 72; return b.toString(); });\nt(\"slice negative\", () => B.from(\"hello\").slice(-2).toString());\nt(\"subarray\", () => B.from(\"hello\").subarray(1).toString());\nt(\"subarray instance\", () => B.from(\"hello\").subarray(1) instanceof Buffer);\nt(\"length\", () => B.from(\"hello\").length);\nt(\"index\", () => B.from(\"hi\")[1]);\nt(\"index out of range\", () => B.from(\"hi\")[5]);\nt(\"index assign coerce\", () => { const b = B.alloc(1); b[0] = 300; return b[0]; });\nt(\"iterate\", () => [...B.from(\"ab\")].join());\nt(\"entries\", () => [...B.from(\"ab\").entries()].join(\"|\"));\nt(\"toJSON\", () => JSON.stringify(B.from(\"hi\").toJSON()));\nt(\"toJSON empty\", () => JSON.stringify(B.alloc(0).toJSON()));\nt(\"JSON.stringify\", () => JSON.stringify(B.from([1, 2])));\nt(\"write\", () => { const b = B.alloc(5); const n = b.write(\"hey\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset\", () => { const b = B.alloc(5); const n = b.write(\"hey\", 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset length\", () => { const b = B.alloc(5); const n = b.write(\"heyy\", 1, 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding\", () => { const b = B.alloc(4); const n = b.write(\"6869\", 0, \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding as offset\", () => { const b = B.alloc(4); const n = b.write(\"6869\", \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write truncates multi byte\", () => { const b = B.alloc(2); const n = b.write(\"€\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset out of range\", () => B.alloc(2).write(\"a\", 5));\nt(\"write non string\", () => B.alloc(2).write(5));\nt(\"write utf16le\", () => { const b = B.alloc(4); const n = b.write(\"ab\", \"utf16le\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"readUInt8\", () => B.from([1, 2]).readUInt8(1));\nt(\"readUInt8 out\", () => B.from([1, 2]).readUInt8(2));\nt(\"readUInt8 negative\", () => B.from([1, 2]).readUInt8(-1));\nt(\"readUInt8 no arg\", () => B.from([1, 2]).readUInt8());\nt(\"readUInt8 float\", () => B.from([1, 2]).readUInt8(0.5));\nt(\"readUInt16LE\", () => B.from([1, 2]).readUInt16LE(0));\nt(\"readUInt16BE\", () => B.from([1, 2]).readUInt16BE(0));\nt(\"readUInt16BE out\", () => B.from([1, 2]).readUInt16BE(1));\nt(\"readUInt32LE\", () => B.from([1, 2, 3, 4]).readUInt32LE(0));\nt(\"readUInt32BE\", () => B.from([1, 2, 3, 4]).readUInt32BE(0));\nt(\"readUInt32BE out\", () => B.from([1, 2, 3]).readUInt32BE(0));\nt(\"readUInt32BE max\", () => B.from([255, 255, 255, 255]).readUInt32BE(0));\nt(\"writeUInt8\", () => { const b = B.alloc(2); const n = b.writeUInt8(255, 1); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt8 overflow\", () => B.alloc(2).writeUInt8(256, 0));\nt(\"writeUInt8 negative\", () => B.alloc(2).writeUInt8(-1, 0));\nt(\"writeUInt8 float\", () => B.alloc(2).writeUInt8(1.5, 0));\nt(\"writeUInt16LE\", () => { const b = B.alloc(2); b.writeUInt16LE(0x1234, 0); return b.toString(\"hex\"); });\nt(\"writeUInt16BE\", () => { const b = B.alloc(2); const n = b.writeUInt16BE(0x1234, 0); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt16BE overflow\", () => B.alloc(2).writeUInt16BE(65536, 0));\nt(\"writeUInt16BE out of range\", () => B.alloc(2).writeUInt16BE(1, 1));\nt(\"writeUInt32LE\", () => { const b = B.alloc(4); b.writeUInt32LE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE\", () => { const b = B.alloc(4); b.writeUInt32BE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE neg\", () => B.alloc(4).writeUInt32BE(-5, 0));\nt(\"writeUInt32BE offset string\", () => B.alloc(4).writeUInt32BE(5, \"0\"));\nt(\"writeUInt8 offset too big\", () => B.alloc(1).writeUInt8(1, 1));\nt(\"readUInt8 on sliced\", () => B.from([9, 8, 7]).subarray(1).readUInt8(0));\nt(\"equals then concat\", () => B.concat([B.from(\"a\"), B.from(\"b\")]).equals(B.from(\"ab\")));\nt(\"from string then length\", () => B.from(\"€€\").length);\nt(\"alloc string fill empty\", () => B.alloc(3, \"\").toString(\"hex\"));\nt(\"compare\", () => B.compare ? typeof B.compare : \"none\");\nt(\"indexOf\", () => B.from(\"hello\").indexOf(\"l\"));\nt(\"includes\", () => B.from(\"hello\").includes(\"ell\"));\nt(\"fill\", () => B.alloc(3).fill(\"a\").toString());\nt(\"toString ascii high\", () => B.from([0xc3, 0xa9]).toString(\"ascii\"));\nt(\"toString latin1 utf8 pair\", () => B.from([0xc3, 0xa9]).toString(\"latin1\"));\nt(\"isBuffer subclass\", () => { class S extends Buffer {} return Buffer.isBuffer(new S(1)); });\nt(\"from string hex upper\", () => B.from(\"ABCD\", \"hex\").toString(\"hex\"));\nt(\"base64 decode invalid partial\", () => B.from(\"a\", \"base64\").length);\nt(\"hex write partial\", () => { const b = B.alloc(2); return b.write(\"abcd\", \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"length of hex odd string\", () => B.from(\"abc\", \"hex\").length);\n\nreturn out.slice(120,160).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("write non string THROWS TypeError ERR_INVALID_ARG_TYPE \"argument must be a string\"\nwrite utf16le => \"4 61006200\"\nreadUInt8 => 2\nreadUInt8 out THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 and <= 1. Received 2\"\nreadUInt8 negative THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 and <= 1. Received -1\"\nreadUInt8 no arg => 1\nreadUInt8 float THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be an integer. Received 0.5\"\nreadUInt16LE => 513\nreadUInt16BE => 258\nreadUInt16BE out THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 and <= 0. Received 1\"\nreadUInt32LE => 67305985\nreadUInt32BE => 16909060\nreadUInt32BE out THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS \"Attempt to access memory outside buffer bounds\"\nreadUInt32BE max => 4294967295\nwriteUInt8 => \"2 00ff\"\nwriteUInt8 overflow THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"value\\\" is out of range. It must be >= 0 and <= 255. Received 256\"\nwriteUInt8 negative THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"value\\\" is out of range. It must be >= 0 and <= 255. Received -1\"\nwriteUInt8 float => 1\nwriteUInt16LE => \"3412\"\nwriteUInt16BE => \"2 1234\"\nwriteUInt16BE overflow THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"value\\\" is out of range. It must be >= 0 and <= 65535. Received 65536\"\nwriteUInt16BE out of range THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 and <= 0. Received 1\"\nwriteUInt32LE => \"efbeadde\"\nwriteUInt32BE => \"deadbeef\"\nwriteUInt32BE neg THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"value\\\" is out of range. It must be >= 0 and <= 4294967295. Received -5\"\nwriteUInt32BE offset string THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"offset\\\" argument must be of type number. Received type string ('0')\"\nwriteUInt8 offset too big THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 and <= 0. Received 1\"\nreadUInt8 on sliced => 8\nequals then concat => true\nfrom string then length => 6\nalloc string fill empty => \"000000\"\ncompare => \"function\"\nindexOf => 2\nincludes => true\nfill => \"aaa\"\ntoString ascii high => \"C)\"\ntoString latin1 utf8 pair => \"Ã©\"\nisBuffer subclass => true\nfrom string hex upper => \"abcd\"\nbase64 decode invalid partial => 0");
  });

  test("from, toString, read and write, calls 161 to 162", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : typeof r === \"object\" && r !== null && !(r instanceof Uint8Array) ? JSON.stringify(r) : (r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"] \" + Object.prototype.toString.call(r) + \" \" + (r.constructor && r.constructor.name) : String(r))));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"from utf8 hi\", () => B.from(\"hi\").toString(\"hex\"));\nt(\"from empty\", () => B.from(\"\").length);\nt(\"from array\", () => B.from([1, 2, 255, 256, -1, 3.7]));\nt(\"from array strings\", () => B.from([\"7\", \"x\"]));\nt(\"from arraybuffer\", () => { const ab = new ArrayBuffer(4); const b = B.from(ab); b[0] = 9; return new Uint8Array(ab)[0] + \" \" + b.length; });\nt(\"from arraybuffer offset\", () => { const ab = new ArrayBuffer(8); const b = B.from(ab, 2, 3); return b.length + \" \" + b.byteOffset; });\nt(\"from arraybuffer offset bad\", () => B.from(new ArrayBuffer(4), 9));\nt(\"from buffer copy\", () => { const a = B.from([1, 2]); const b = B.from(a); b[0] = 7; return a[0]; });\nt(\"from typed array\", () => B.from(new Uint16Array([1, 256])));\nt(\"from hex\", () => B.from(\"68656c6c6f\", \"hex\").toString());\nt(\"from hex odd\", () => B.from(\"abc\", \"hex\").toString(\"hex\"));\nt(\"from hex bad char\", () => B.from(\"zz1\", \"hex\").length);\nt(\"from base64\", () => B.from(\"aGVsbG8=\", \"base64\").toString());\nt(\"from base64 nopad\", () => B.from(\"aGVsbG8\", \"base64\").toString());\nt(\"from base64 url\", () => B.from(\"-_8\", \"base64\").toString(\"hex\"));\nt(\"from base64url\", () => B.from(\"-_8=\", \"base64url\").toString(\"hex\"));\nt(\"from base64 ws\", () => B.from(\" aG Vs\\nbG8= \", \"base64\").toString());\nt(\"from latin1\", () => B.from(\"héÿ\", \"latin1\").toString(\"hex\"));\nt(\"from binary\", () => B.from(\"hé\", \"binary\").toString(\"hex\"));\nt(\"from ascii\", () => B.from(\"hé€\", \"ascii\").toString(\"hex\"));\nt(\"from utf16le\", () => B.from(\"hé\", \"utf16le\").toString(\"hex\"));\nt(\"from ucs2\", () => B.from(\"hi\", \"ucs2\").toString(\"hex\"));\nt(\"from ucs-2\", () => B.from(\"hi\", \"ucs-2\").length);\nt(\"from utf-16le\", () => B.from(\"hi\", \"utf-16le\").length);\nt(\"from UTF8 upper\", () => B.from(\"hi\", \"UTF8\").toString(\"hex\"));\nt(\"from utf-8\", () => B.from(\"€\", \"utf-8\").toString(\"hex\"));\nt(\"from bogus encoding\", () => B.from(\"x\", \"bogus\"));\nt(\"from empty encoding\", () => B.from(\"x\", \"\").toString(\"hex\"));\nt(\"from null encoding\", () => B.from(\"x\", null).toString(\"hex\"));\nt(\"from number\", () => B.from(1));\nt(\"from null\", () => B.from(null));\nt(\"from undefined\", () => B.from());\nt(\"from object\", () => B.from({}));\nt(\"from object length\", () => B.from({ length: 2, 0: 5, 1: 6 }));\nt(\"from emoji\", () => B.from(\"😀\").toString(\"hex\"));\nt(\"from lone surrogate\", () => B.from(\"\\ud800\").toString(\"hex\"));\nt(\"from latin1 high\", () => B.from(\"ĀA\", \"latin1\").toString(\"hex\"));\nt(\"alloc 3\", () => B.alloc(3));\nt(\"alloc fill num\", () => B.alloc(3, 7));\nt(\"alloc fill str\", () => B.alloc(5, \"ab\").toString());\nt(\"alloc fill hex\", () => B.alloc(4, \"0102\", \"hex\").toString(\"hex\"));\nt(\"alloc fill base64\", () => B.alloc(3, \"aGk=\", \"base64\").toString());\nt(\"alloc zero\", () => B.alloc(0).length);\nt(\"alloc negative\", () => B.alloc(-1));\nt(\"alloc noarg\", () => B.alloc());\nt(\"alloc non-number\", () => B.alloc(\"3\"));\nt(\"allocUnsafe\", () => B.allocUnsafe(2).length);\nt(\"concat\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")]).toString());\nt(\"concat totalLength\", () => B.concat([B.from(\"ab\"), B.from(\"cd\")], 3).toString());\nt(\"concat totalLength longer\", () => B.concat([B.from(\"ab\")], 4).toString(\"hex\"));\nt(\"concat empty\", () => B.concat([]).length);\nt(\"concat not array\", () => B.concat(B.from(\"x\")));\nt(\"concat bad item\", () => B.concat([B.from(\"a\"), \"b\"]));\nt(\"concat uint8 items\", () => B.concat([new Uint8Array([1])]).toString(\"hex\"));\nt(\"byteLength utf8\", () => B.byteLength(\"€\"));\nt(\"byteLength hex\", () => B.byteLength(\"abc\", \"hex\"));\nt(\"byteLength base64\", () => B.byteLength(\"aGVsbG8=\"));\nt(\"byteLength buffer\", () => B.byteLength(B.from([1, 2])));\nt(\"byteLength arraybuffer\", () => B.byteLength(new ArrayBuffer(7)));\nt(\"byteLength number\", () => B.byteLength(5));\nt(\"byteLength utf16\", () => B.byteLength(\"ab\", \"utf16le\"));\nt(\"isBuffer\", () => B.isBuffer(B.from(\"a\")));\nt(\"isBuffer uint8\", () => B.isBuffer(new Uint8Array(1)));\nt(\"isBuffer no arg\", () => B.isBuffer());\nt(\"isEncoding hex\", () => B.isEncoding(\"hex\"));\nt(\"isEncoding bogus\", () => B.isEncoding(\"bogus\"));\nt(\"isEncoding utf8 upper\", () => B.isEncoding(\"UTF-8\"));\nt(\"instanceof Uint8Array\", () => B.from(\"a\") instanceof Uint8Array);\nt(\"constructor name\", () => B.from(\"a\").constructor.name);\nt(\"Buffer is Uint8Array subclass\", () => Object.getPrototypeOf(B) === Uint8Array);\nt(\"BYTES_PER_ELEMENT\", () => B.BYTES_PER_ELEMENT);\nt(\"toString default\", () => B.from([104, 105]).toString());\nt(\"toString utf8 range\", () => B.from(\"hello\").toString(\"utf8\", 1, 3));\nt(\"toString start only\", () => B.from(\"hello\").toString(\"utf8\", 2));\nt(\"toString end past\", () => B.from(\"hello\").toString(\"utf8\", 0, 99));\nt(\"toString neg start\", () => B.from(\"hello\").toString(\"utf8\", -3));\nt(\"toString start after end\", () => B.from(\"hello\").toString(\"utf8\", 3, 1));\nt(\"toString start nan\", () => B.from(\"hello\").toString(\"utf8\", \"x\"));\nt(\"toString hex\", () => B.from([0, 255, 16]).toString(\"hex\"));\nt(\"toString hex range\", () => B.from([0, 255, 16]).toString(\"hex\", 1));\nt(\"toString base64\", () => B.from(\"hello\").toString(\"base64\"));\nt(\"toString base64url\", () => B.from([251, 255]).toString(\"base64url\"));\nt(\"toString latin1\", () => B.from([233, 255]).toString(\"latin1\").charCodeAt(0));\nt(\"toString binary\", () => B.from([233]).toString(\"binary\").charCodeAt(0));\nt(\"toString ascii\", () => B.from([233, 65]).toString(\"ascii\").charCodeAt(0));\nt(\"toString utf16le\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\"));\nt(\"toString ucs2 odd\", () => B.from([104, 0, 105]).toString(\"ucs2\"));\nt(\"toString utf8 invalid\", () => B.from([0xff, 0x41]).toString().charCodeAt(0));\nt(\"toString utf8 truncated\", () => B.from([0xe2, 0x82]).toString().length);\nt(\"toString bogus\", () => B.from(\"a\").toString(\"bogus\"));\nt(\"toString empty encoding\", () => B.from(\"hi\").toString(\"\"));\nt(\"toString null encoding\", () => B.from(\"hi\").toString(null));\nt(\"toString empty buffer\", () => JSON.stringify(B.alloc(0).toString(\"hex\")));\nt(\"equals\", () => B.from(\"ab\").equals(B.from(\"ab\")));\nt(\"equals false\", () => B.from(\"ab\").equals(B.from(\"ac\")));\nt(\"equals diff length\", () => B.from(\"a\").equals(B.from(\"ab\")));\nt(\"equals uint8\", () => B.from([1]).equals(new Uint8Array([1])));\nt(\"equals string\", () => B.from(\"a\").equals(\"a\"));\nt(\"equals nothing\", () => B.from(\"a\").equals());\nt(\"slice\", () => B.from(\"hello\").slice(1, 3).toString());\nt(\"slice shares\", () => { const b = B.from(\"hello\"); const s = b.slice(0, 2); s[0] = 72; return b.toString(); });\nt(\"slice negative\", () => B.from(\"hello\").slice(-2).toString());\nt(\"subarray\", () => B.from(\"hello\").subarray(1).toString());\nt(\"subarray instance\", () => B.from(\"hello\").subarray(1) instanceof Buffer);\nt(\"length\", () => B.from(\"hello\").length);\nt(\"index\", () => B.from(\"hi\")[1]);\nt(\"index out of range\", () => B.from(\"hi\")[5]);\nt(\"index assign coerce\", () => { const b = B.alloc(1); b[0] = 300; return b[0]; });\nt(\"iterate\", () => [...B.from(\"ab\")].join());\nt(\"entries\", () => [...B.from(\"ab\").entries()].join(\"|\"));\nt(\"toJSON\", () => JSON.stringify(B.from(\"hi\").toJSON()));\nt(\"toJSON empty\", () => JSON.stringify(B.alloc(0).toJSON()));\nt(\"JSON.stringify\", () => JSON.stringify(B.from([1, 2])));\nt(\"write\", () => { const b = B.alloc(5); const n = b.write(\"hey\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset\", () => { const b = B.alloc(5); const n = b.write(\"hey\", 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset length\", () => { const b = B.alloc(5); const n = b.write(\"heyy\", 1, 2); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding\", () => { const b = B.alloc(4); const n = b.write(\"6869\", 0, \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write encoding as offset\", () => { const b = B.alloc(4); const n = b.write(\"6869\", \"hex\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write truncates multi byte\", () => { const b = B.alloc(2); const n = b.write(\"€\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"write offset out of range\", () => B.alloc(2).write(\"a\", 5));\nt(\"write non string\", () => B.alloc(2).write(5));\nt(\"write utf16le\", () => { const b = B.alloc(4); const n = b.write(\"ab\", \"utf16le\"); return n + \" \" + b.toString(\"hex\"); });\nt(\"readUInt8\", () => B.from([1, 2]).readUInt8(1));\nt(\"readUInt8 out\", () => B.from([1, 2]).readUInt8(2));\nt(\"readUInt8 negative\", () => B.from([1, 2]).readUInt8(-1));\nt(\"readUInt8 no arg\", () => B.from([1, 2]).readUInt8());\nt(\"readUInt8 float\", () => B.from([1, 2]).readUInt8(0.5));\nt(\"readUInt16LE\", () => B.from([1, 2]).readUInt16LE(0));\nt(\"readUInt16BE\", () => B.from([1, 2]).readUInt16BE(0));\nt(\"readUInt16BE out\", () => B.from([1, 2]).readUInt16BE(1));\nt(\"readUInt32LE\", () => B.from([1, 2, 3, 4]).readUInt32LE(0));\nt(\"readUInt32BE\", () => B.from([1, 2, 3, 4]).readUInt32BE(0));\nt(\"readUInt32BE out\", () => B.from([1, 2, 3]).readUInt32BE(0));\nt(\"readUInt32BE max\", () => B.from([255, 255, 255, 255]).readUInt32BE(0));\nt(\"writeUInt8\", () => { const b = B.alloc(2); const n = b.writeUInt8(255, 1); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt8 overflow\", () => B.alloc(2).writeUInt8(256, 0));\nt(\"writeUInt8 negative\", () => B.alloc(2).writeUInt8(-1, 0));\nt(\"writeUInt8 float\", () => B.alloc(2).writeUInt8(1.5, 0));\nt(\"writeUInt16LE\", () => { const b = B.alloc(2); b.writeUInt16LE(0x1234, 0); return b.toString(\"hex\"); });\nt(\"writeUInt16BE\", () => { const b = B.alloc(2); const n = b.writeUInt16BE(0x1234, 0); return n + \" \" + b.toString(\"hex\"); });\nt(\"writeUInt16BE overflow\", () => B.alloc(2).writeUInt16BE(65536, 0));\nt(\"writeUInt16BE out of range\", () => B.alloc(2).writeUInt16BE(1, 1));\nt(\"writeUInt32LE\", () => { const b = B.alloc(4); b.writeUInt32LE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE\", () => { const b = B.alloc(4); b.writeUInt32BE(0xdeadbeef, 0); return b.toString(\"hex\"); });\nt(\"writeUInt32BE neg\", () => B.alloc(4).writeUInt32BE(-5, 0));\nt(\"writeUInt32BE offset string\", () => B.alloc(4).writeUInt32BE(5, \"0\"));\nt(\"writeUInt8 offset too big\", () => B.alloc(1).writeUInt8(1, 1));\nt(\"readUInt8 on sliced\", () => B.from([9, 8, 7]).subarray(1).readUInt8(0));\nt(\"equals then concat\", () => B.concat([B.from(\"a\"), B.from(\"b\")]).equals(B.from(\"ab\")));\nt(\"from string then length\", () => B.from(\"€€\").length);\nt(\"alloc string fill empty\", () => B.alloc(3, \"\").toString(\"hex\"));\nt(\"compare\", () => B.compare ? typeof B.compare : \"none\");\nt(\"indexOf\", () => B.from(\"hello\").indexOf(\"l\"));\nt(\"includes\", () => B.from(\"hello\").includes(\"ell\"));\nt(\"fill\", () => B.alloc(3).fill(\"a\").toString());\nt(\"toString ascii high\", () => B.from([0xc3, 0xa9]).toString(\"ascii\"));\nt(\"toString latin1 utf8 pair\", () => B.from([0xc3, 0xa9]).toString(\"latin1\"));\nt(\"isBuffer subclass\", () => { class S extends Buffer {} return Buffer.isBuffer(new S(1)); });\nt(\"from string hex upper\", () => B.from(\"ABCD\", \"hex\").toString(\"hex\"));\nt(\"base64 decode invalid partial\", () => B.from(\"a\", \"base64\").length);\nt(\"hex write partial\", () => { const b = B.alloc(2); return b.write(\"abcd\", \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"length of hex odd string\", () => B.from(\"abc\", \"hex\").length);\n\nreturn out.slice(160,162).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("hex write partial => \"2 abcd\"\nlength of hex odd string => 1");
  });

  test("more forms, offsets and errors, calls 1 to 40", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"]\" : String(r)));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"bl base64 aGk=\", () => B.byteLength(\"aGk=\"));\nt(\"bl base64 aGk\", () => B.byteLength(\"aGk\"));\nt(\"bl base64 a\", () => B.byteLength(\"a\"));\nt(\"bl base64 abcd\", () => B.byteLength(\"abcd\"));\nt(\"bl base64 YQ==\", () => B.byteLength(\"YQ==\"));\nt(\"bl base64 YWI=\", () => B.byteLength(\"YWI=\"));\nt(\"bl base64 abcdefgh\", () => B.byteLength(\"abcdefgh\", \"base64\"));\nt(\"bl base64 empty\", () => B.byteLength(\"\", \"base64\"));\nt(\"bl base64 with ws\", () => B.byteLength(\"aG Vs\", \"base64\"));\nt(\"bl base64url\", () => B.byteLength(\"-_8\", \"base64url\"));\nt(\"bl unknown enc\", () => B.byteLength(\"abc\", \"bogus\"));\nt(\"bl empty enc\", () => B.byteLength(\"abc\", \"\"));\nt(\"bl latin1\", () => B.byteLength(\"hé\", \"latin1\"));\nt(\"bl ucs2\", () => B.byteLength(\"abc\", \"ucs2\"));\nt(\"bl hex odd\", () => B.byteLength(\"abcde\", \"hex\"));\nt(\"bl hex bad\", () => B.byteLength(\"zz\", \"hex\"));\nt(\"bl ascii\", () => B.byteLength(\"€\", \"ascii\"));\nt(\"bl utf8 emoji\", () => B.byteLength(\"😀\"));\nt(\"bl empty\", () => B.byteLength(\"\"));\nt(\"bl typed\", () => B.byteLength(new Uint16Array(3)));\nt(\"from ab off+len over\", () => B.from(new ArrayBuffer(4), 1, 9).length);\nt(\"from ab len neg\", () => B.from(new ArrayBuffer(4), 0, -1).length);\nt(\"from ab offset neg\", () => B.from(new ArrayBuffer(4), -1).length);\nt(\"from ab offset str\", () => B.from(new ArrayBuffer(4), \"1\").length);\nt(\"from ab offset eq\", () => B.from(new ArrayBuffer(4), 4).length);\nt(\"from ab offset ok len0\", () => B.from(new ArrayBuffer(4), 2, 0).length);\nt(\"from ab len undefined offset\", () => B.from(new ArrayBuffer(4), undefined, 2).length);\nt(\"from ab share write\", () => { const ab = new ArrayBuffer(3); const b = B.from(ab); b.write(\"hi\"); return new Uint8Array(ab).join(); });\nt(\"from ab with length 1 shared\", () => { const ab = new ArrayBuffer(3); B.from(ab, 1, 1)[0] = 5; return new Uint8Array(ab).join(); });\nt(\"from base64 mid pad\", () => B.from(\"aG=sbG8=\", \"base64\").toString());\nt(\"from base64 pad then data\", () => B.from(\"aGVs=bG8=\", \"base64\").toString());\nt(\"from base64 only pad\", () => B.from(\"=\", \"base64\").length);\nt(\"from base64 invalid chars\", () => B.from(\"a!G#Vs\", \"base64\").toString());\nt(\"from base64 long\", () => B.from(\"aGVsbG8gd29ybGQgdGhpcyBpcyBhIGxvbmdlciBzdHJpbmc=\", \"base64\").toString());\nt(\"from hex mixed case\", () => B.from(\"aBcD\", \"hex\").toString(\"hex\"));\nt(\"from hex space\", () => B.from(\"a b c d\", \"hex\").toString(\"hex\"));\nt(\"from hex invalid at pos 2\", () => B.from(\"01zz23\", \"hex\").toString(\"hex\"));\nt(\"from empty hex\", () => B.from(\"\", \"hex\").length);\nt(\"from utf16le odd\", () => B.from(\"abc\", \"utf16le\").toString(\"hex\"));\nt(\"from latin1 wide\", () => B.from(\"Ł\", \"latin1\").toString(\"hex\"));\nt(\"from typed uint16\", () => B.from(new Uint16Array([0x1234])).toString(\"hex\"));\nt(\"from float32\", () => B.from(new Float32Array([1.5])).length);\nt(\"from Buffer subclass arg\", () => { class S extends B {} return B.from(new S([3, 4])).toString(\"hex\"); });\nt(\"Sub.from instance\", () => { class S extends B {} return S.from([1]) instanceof S; });\nt(\"Sub.alloc instance\", () => { class S extends B {} return S.alloc(2) instanceof S; });\nt(\"Sub.from string\", () => { class S extends B {} return S.from(\"a\") instanceof S; });\nt(\"Sub.from proto ok\", () => { class S extends B {} return Object.getPrototypeOf(S.from(\"a\")) === S.prototype; });\nt(\"new Buffer num\", () => new B(3).length);\nt(\"new Buffer str\", () => new B(\"ab\").toString(\"hex\"));\nt(\"new Buffer arr\", () => new B([1]).toString(\"hex\"));\nt(\"alloc hex fill odd\", () => B.alloc(3, \"abc\", \"hex\").toString(\"hex\"));\nt(\"alloc fill uint8\", () => B.alloc(4, new Uint8Array([1, 2, 3])).toString(\"hex\"));\nt(\"alloc fill bogus enc\", () => B.alloc(2, \"a\", \"bogus\"));\nt(\"alloc fill 256\", () => B.alloc(2, 256).toString(\"hex\"));\nt(\"alloc fill nan\", () => B.alloc(2, NaN).toString(\"hex\"));\nt(\"alloc fill obj\", () => B.alloc(2, {}).toString(\"hex\"));\nt(\"concat list uint8 mixed\", () => B.concat([new Uint8Array([9]), B.from([8])]).toString(\"hex\"));\nt(\"concat totalLength zero\", () => B.concat([B.from(\"a\")], 0).length);\nt(\"concat totalLength str\", () => B.concat([B.from(\"a\")], \"3\").length);\nt(\"concat nested buffer not array\", () => B.concat({ length: 1, 0: B.from(\"a\") }));\nt(\"toString latin1 range\", () => B.from([65, 66, 67]).toString(\"latin1\", 1));\nt(\"toString bom utf8\", () => B.from([0xef, 0xbb, 0xbf, 65]).toString().length);\nt(\"toString utf16le range\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\", 2));\nt(\"toString base64url no pad\", () => B.from([1, 2]).toString(\"base64url\"));\nt(\"toString base64 pad\", () => B.from([1, 2]).toString(\"base64\"));\nt(\"toString start float\", () => B.from(\"hello\").toString(\"utf8\", 1.9, 3.2));\nt(\"toString end negative\", () => B.from(\"hello\").toString(\"utf8\", 0, -1));\nt(\"toString end undefined start 0\", () => B.from(\"hello\").toString(\"utf8\", 0, undefined));\nt(\"toString start undefined end 2\", () => B.from(\"hello\").toString(\"utf8\", undefined, 2));\nt(\"toString with start NaN explicit\", () => B.from(\"hello\").toString(\"utf8\", NaN, 2));\nt(\"toString 3 args no enc\", () => B.from(\"hello\").toString(undefined, 1, 2));\nt(\"toString latin1 end past\", () => B.from([200]).toString(\"latin1\", 0, 10).charCodeAt(0));\nt(\"write offset float\", () => { const b = B.alloc(3); return b.write(\"a\", 1.7) + \" \" + b.toString(\"hex\"); });\nt(\"write offset negative\", () => B.alloc(3).write(\"a\", -1));\nt(\"write offset string enc\", () => { const b = B.alloc(3); return b.write(\"a\", 1, \"utf8\") + \" \" + b.toString(\"hex\"); });\nt(\"write length string enc\", () => { const b = B.alloc(3); return b.write(\"aa\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write length too big\", () => { const b = B.alloc(3); return b.write(\"abcdef\", 1, 99) + \" \" + b.toString(\"hex\"); });\nt(\"write length small\", () => { const b = B.alloc(4); return b.write(\"abcd\", 0, 2) + \" \" + b.toString(\"hex\"); });\nt(\"write bogus enc\", () => B.alloc(2).write(\"a\", \"bogus\"));\nt(\"write bogus enc at length\", () => B.alloc(2).write(\"a\", 0, \"bogus\"));\nt(\"write utf16 odd length\", () => { const b = B.alloc(4); return b.write(\"ab\", 0, 3, \"utf16le\") + \" \" + b.toString(\"hex\"); });\nt(\"write hex odd\", () => { const b = B.alloc(4); return b.write(\"abc\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write base64\", () => { const b = B.alloc(4); return b.write(\"aGk=\", \"base64\") + \" \" + b.toString(\"hex\"); });\nt(\"write offset eq length\", () => B.alloc(2).write(\"a\", 2));\nt(\"write utf8 4-byte fits\", () => { const b = B.alloc(4); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"write utf8 4-byte partial\", () => { const b = B.alloc(3); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"readUInt16LE out\", () => B.from([1]).readUInt16LE(0));\nt(\"readUInt16LE string offset\", () => B.from([1, 2]).readUInt16LE(\"0\"));\nt(\"readUInt8 offset NaN\", () => B.from([1, 2]).readUInt8(NaN));\nt(\"readUInt32LE with offset\", () => B.from([0, 1, 0, 0, 0]).readUInt32LE(1));\nt(\"readUInt16LE on 0\", () => B.alloc(0).readUInt16LE(0));\nt(\"readUInt8 on 0\", () => B.alloc(0).readUInt8(0));\nt(\"writeUInt16LE value neg\", () => B.alloc(2).writeUInt16LE(-1, 0));\nt(\"writeUInt16LE value str\", () => { const b = B.alloc(2); b.writeUInt16LE(\"258\", 0); return b.toString(\"hex\"); });\nt(\"writeUInt32LE value over\", () => B.alloc(4).writeUInt32LE(4294967296, 0));\nt(\"writeUInt32LE offset nan\", () => B.alloc(4).writeUInt32LE(1, NaN));\nt(\"writeUInt8 offset float\", () => B.alloc(2).writeUInt8(1, 0.5));\nt(\"writeUInt8 returns\", () => B.alloc(3).writeUInt8(1, 2));\nt(\"writeUInt32BE returns\", () => B.alloc(8).writeUInt32BE(1, 4));\nt(\"equals of subarray\", () => B.from(\"abc\").subarray(1).equals(B.from(\"bc\")));\nt(\"equals object arg null\", () => B.from(\"a\").equals(null));\nt(\"slice no args\", () => B.from(\"ab\").slice().toString());\nt(\"slice bad\", () => B.from(\"abc\").slice(2, 1).length);\nt(\"subarray neg end\", () => B.from(\"abcd\").subarray(1, -1).toString());\nt(\"toJSON in JSON nested\", () => JSON.stringify({ x: B.from([1]) }));\nt(\"byteLength of subarray\", () => B.byteLength(B.from(\"abc\").subarray(1)));\nt(\"isBuffer of subarray\", () => B.isBuffer(B.from(\"abc\").subarray(1)));\nt(\"isBuffer Sub\", () => { class S extends B {} return B.isBuffer(new S(1)); });\nt(\"isEncoding empty\", () => B.isEncoding(\"\"));\nt(\"isEncoding number\", () => B.isEncoding(5));\nt(\"isEncoding ucs2\", () => B.isEncoding(\"ucs2\"));\nt(\"isEncoding binary\", () => B.isEncoding(\"binary\"));\nt(\"isEncoding base64url\", () => B.isEncoding(\"base64url\"));\nt(\"isEncoding utf16\", () => B.isEncoding(\"utf16\"));\nt(\"isEncoding constructor\", () => B.isEncoding(\"constructor\"));\nt(\"from constructor enc\", () => B.from(\"a\", \"constructor\").toString(\"hex\"));\nt(\"toString constructor enc\", () => B.from(\"a\").toString(\"constructor\"));\nt(\"indexing negative\", () => B.from(\"a\")[-1]);\nt(\"indexing set oob\", () => { const b = B.alloc(1); b[5] = 1; return b.length; });\nt(\"buffer of alloc\", () => B.alloc(3).buffer.byteLength);\nt(\"entries of empty\", () => [...B.alloc(0)].length);\nt(\"keys\", () => [...B.from(\"ab\").keys()].join());\nt(\"map returns\", () => B.from(\"ab\").map((x) => x + 1).constructor.name);\nt(\"filter returns\", () => B.from(\"ab\").filter(() => true).constructor.name);\nt(\"slice constructor\", () => B.from(\"ab\").slice(0, 1).constructor.name);\nt(\"from ta constructor\", () => B.from(new Uint8Array(1)).constructor.name);\nt(\"Buffer name\", () => B.name + \" \" + B.length);\nt(\"Buffer.from length\", () => B.from.length + \" \" + B.alloc.length + \" \" + B.concat.length);\nt(\"toString length\", () => B.prototype.toString.length);\nt(\"write length\", () => B.prototype.write.length);\nt(\"readUInt8 length\", () => B.prototype.readUInt8.length);\n\nreturn out.slice(0,40).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("bl base64 aGk= => 4\nbl base64 aGk => 3\nbl base64 a => 1\nbl base64 abcd => 4\nbl base64 YQ== => 4\nbl base64 YWI= => 4\nbl base64 abcdefgh => 6\nbl base64 empty => 0\nbl base64 with ws => 3\nbl base64url => 2\nbl unknown enc => 3\nbl empty enc => 3\nbl latin1 => 2\nbl ucs2 => 6\nbl hex odd => 2\nbl hex bad => 1\nbl ascii => 1\nbl utf8 emoji => 4\nbl empty => 0\nbl typed => 6\nfrom ab off+len over THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS \"\\\"length\\\" is outside of buffer bounds\"\nfrom ab len neg => 0\nfrom ab offset neg THROWS RangeError - \"Start offset -1 is outside the bounds of the buffer\"\nfrom ab offset str => 3\nfrom ab offset eq => 0\nfrom ab offset ok len0 => 0\nfrom ab len undefined offset => 2\nfrom ab share write => \"104,105,0\"\nfrom ab with length 1 shared => \"0,5,0\"\nfrom base64 mid pad => \"h\"\nfrom base64 pad then data => \"hel\"\nfrom base64 only pad => 0\nfrom base64 invalid chars => \"hel\"\nfrom base64 long => \"hello world this is a longer string\"\nfrom hex mixed case => \"abcd\"\nfrom hex space => \"\"\nfrom hex invalid at pos 2 => \"01\"\nfrom empty hex => 0\nfrom utf16le odd => \"610062006300\"\nfrom latin1 wide => \"41\"");
  });

  test("more forms, offsets and errors, calls 41 to 80", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"]\" : String(r)));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"bl base64 aGk=\", () => B.byteLength(\"aGk=\"));\nt(\"bl base64 aGk\", () => B.byteLength(\"aGk\"));\nt(\"bl base64 a\", () => B.byteLength(\"a\"));\nt(\"bl base64 abcd\", () => B.byteLength(\"abcd\"));\nt(\"bl base64 YQ==\", () => B.byteLength(\"YQ==\"));\nt(\"bl base64 YWI=\", () => B.byteLength(\"YWI=\"));\nt(\"bl base64 abcdefgh\", () => B.byteLength(\"abcdefgh\", \"base64\"));\nt(\"bl base64 empty\", () => B.byteLength(\"\", \"base64\"));\nt(\"bl base64 with ws\", () => B.byteLength(\"aG Vs\", \"base64\"));\nt(\"bl base64url\", () => B.byteLength(\"-_8\", \"base64url\"));\nt(\"bl unknown enc\", () => B.byteLength(\"abc\", \"bogus\"));\nt(\"bl empty enc\", () => B.byteLength(\"abc\", \"\"));\nt(\"bl latin1\", () => B.byteLength(\"hé\", \"latin1\"));\nt(\"bl ucs2\", () => B.byteLength(\"abc\", \"ucs2\"));\nt(\"bl hex odd\", () => B.byteLength(\"abcde\", \"hex\"));\nt(\"bl hex bad\", () => B.byteLength(\"zz\", \"hex\"));\nt(\"bl ascii\", () => B.byteLength(\"€\", \"ascii\"));\nt(\"bl utf8 emoji\", () => B.byteLength(\"😀\"));\nt(\"bl empty\", () => B.byteLength(\"\"));\nt(\"bl typed\", () => B.byteLength(new Uint16Array(3)));\nt(\"from ab off+len over\", () => B.from(new ArrayBuffer(4), 1, 9).length);\nt(\"from ab len neg\", () => B.from(new ArrayBuffer(4), 0, -1).length);\nt(\"from ab offset neg\", () => B.from(new ArrayBuffer(4), -1).length);\nt(\"from ab offset str\", () => B.from(new ArrayBuffer(4), \"1\").length);\nt(\"from ab offset eq\", () => B.from(new ArrayBuffer(4), 4).length);\nt(\"from ab offset ok len0\", () => B.from(new ArrayBuffer(4), 2, 0).length);\nt(\"from ab len undefined offset\", () => B.from(new ArrayBuffer(4), undefined, 2).length);\nt(\"from ab share write\", () => { const ab = new ArrayBuffer(3); const b = B.from(ab); b.write(\"hi\"); return new Uint8Array(ab).join(); });\nt(\"from ab with length 1 shared\", () => { const ab = new ArrayBuffer(3); B.from(ab, 1, 1)[0] = 5; return new Uint8Array(ab).join(); });\nt(\"from base64 mid pad\", () => B.from(\"aG=sbG8=\", \"base64\").toString());\nt(\"from base64 pad then data\", () => B.from(\"aGVs=bG8=\", \"base64\").toString());\nt(\"from base64 only pad\", () => B.from(\"=\", \"base64\").length);\nt(\"from base64 invalid chars\", () => B.from(\"a!G#Vs\", \"base64\").toString());\nt(\"from base64 long\", () => B.from(\"aGVsbG8gd29ybGQgdGhpcyBpcyBhIGxvbmdlciBzdHJpbmc=\", \"base64\").toString());\nt(\"from hex mixed case\", () => B.from(\"aBcD\", \"hex\").toString(\"hex\"));\nt(\"from hex space\", () => B.from(\"a b c d\", \"hex\").toString(\"hex\"));\nt(\"from hex invalid at pos 2\", () => B.from(\"01zz23\", \"hex\").toString(\"hex\"));\nt(\"from empty hex\", () => B.from(\"\", \"hex\").length);\nt(\"from utf16le odd\", () => B.from(\"abc\", \"utf16le\").toString(\"hex\"));\nt(\"from latin1 wide\", () => B.from(\"Ł\", \"latin1\").toString(\"hex\"));\nt(\"from typed uint16\", () => B.from(new Uint16Array([0x1234])).toString(\"hex\"));\nt(\"from float32\", () => B.from(new Float32Array([1.5])).length);\nt(\"from Buffer subclass arg\", () => { class S extends B {} return B.from(new S([3, 4])).toString(\"hex\"); });\nt(\"Sub.from instance\", () => { class S extends B {} return S.from([1]) instanceof S; });\nt(\"Sub.alloc instance\", () => { class S extends B {} return S.alloc(2) instanceof S; });\nt(\"Sub.from string\", () => { class S extends B {} return S.from(\"a\") instanceof S; });\nt(\"Sub.from proto ok\", () => { class S extends B {} return Object.getPrototypeOf(S.from(\"a\")) === S.prototype; });\nt(\"new Buffer num\", () => new B(3).length);\nt(\"new Buffer str\", () => new B(\"ab\").toString(\"hex\"));\nt(\"new Buffer arr\", () => new B([1]).toString(\"hex\"));\nt(\"alloc hex fill odd\", () => B.alloc(3, \"abc\", \"hex\").toString(\"hex\"));\nt(\"alloc fill uint8\", () => B.alloc(4, new Uint8Array([1, 2, 3])).toString(\"hex\"));\nt(\"alloc fill bogus enc\", () => B.alloc(2, \"a\", \"bogus\"));\nt(\"alloc fill 256\", () => B.alloc(2, 256).toString(\"hex\"));\nt(\"alloc fill nan\", () => B.alloc(2, NaN).toString(\"hex\"));\nt(\"alloc fill obj\", () => B.alloc(2, {}).toString(\"hex\"));\nt(\"concat list uint8 mixed\", () => B.concat([new Uint8Array([9]), B.from([8])]).toString(\"hex\"));\nt(\"concat totalLength zero\", () => B.concat([B.from(\"a\")], 0).length);\nt(\"concat totalLength str\", () => B.concat([B.from(\"a\")], \"3\").length);\nt(\"concat nested buffer not array\", () => B.concat({ length: 1, 0: B.from(\"a\") }));\nt(\"toString latin1 range\", () => B.from([65, 66, 67]).toString(\"latin1\", 1));\nt(\"toString bom utf8\", () => B.from([0xef, 0xbb, 0xbf, 65]).toString().length);\nt(\"toString utf16le range\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\", 2));\nt(\"toString base64url no pad\", () => B.from([1, 2]).toString(\"base64url\"));\nt(\"toString base64 pad\", () => B.from([1, 2]).toString(\"base64\"));\nt(\"toString start float\", () => B.from(\"hello\").toString(\"utf8\", 1.9, 3.2));\nt(\"toString end negative\", () => B.from(\"hello\").toString(\"utf8\", 0, -1));\nt(\"toString end undefined start 0\", () => B.from(\"hello\").toString(\"utf8\", 0, undefined));\nt(\"toString start undefined end 2\", () => B.from(\"hello\").toString(\"utf8\", undefined, 2));\nt(\"toString with start NaN explicit\", () => B.from(\"hello\").toString(\"utf8\", NaN, 2));\nt(\"toString 3 args no enc\", () => B.from(\"hello\").toString(undefined, 1, 2));\nt(\"toString latin1 end past\", () => B.from([200]).toString(\"latin1\", 0, 10).charCodeAt(0));\nt(\"write offset float\", () => { const b = B.alloc(3); return b.write(\"a\", 1.7) + \" \" + b.toString(\"hex\"); });\nt(\"write offset negative\", () => B.alloc(3).write(\"a\", -1));\nt(\"write offset string enc\", () => { const b = B.alloc(3); return b.write(\"a\", 1, \"utf8\") + \" \" + b.toString(\"hex\"); });\nt(\"write length string enc\", () => { const b = B.alloc(3); return b.write(\"aa\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write length too big\", () => { const b = B.alloc(3); return b.write(\"abcdef\", 1, 99) + \" \" + b.toString(\"hex\"); });\nt(\"write length small\", () => { const b = B.alloc(4); return b.write(\"abcd\", 0, 2) + \" \" + b.toString(\"hex\"); });\nt(\"write bogus enc\", () => B.alloc(2).write(\"a\", \"bogus\"));\nt(\"write bogus enc at length\", () => B.alloc(2).write(\"a\", 0, \"bogus\"));\nt(\"write utf16 odd length\", () => { const b = B.alloc(4); return b.write(\"ab\", 0, 3, \"utf16le\") + \" \" + b.toString(\"hex\"); });\nt(\"write hex odd\", () => { const b = B.alloc(4); return b.write(\"abc\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write base64\", () => { const b = B.alloc(4); return b.write(\"aGk=\", \"base64\") + \" \" + b.toString(\"hex\"); });\nt(\"write offset eq length\", () => B.alloc(2).write(\"a\", 2));\nt(\"write utf8 4-byte fits\", () => { const b = B.alloc(4); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"write utf8 4-byte partial\", () => { const b = B.alloc(3); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"readUInt16LE out\", () => B.from([1]).readUInt16LE(0));\nt(\"readUInt16LE string offset\", () => B.from([1, 2]).readUInt16LE(\"0\"));\nt(\"readUInt8 offset NaN\", () => B.from([1, 2]).readUInt8(NaN));\nt(\"readUInt32LE with offset\", () => B.from([0, 1, 0, 0, 0]).readUInt32LE(1));\nt(\"readUInt16LE on 0\", () => B.alloc(0).readUInt16LE(0));\nt(\"readUInt8 on 0\", () => B.alloc(0).readUInt8(0));\nt(\"writeUInt16LE value neg\", () => B.alloc(2).writeUInt16LE(-1, 0));\nt(\"writeUInt16LE value str\", () => { const b = B.alloc(2); b.writeUInt16LE(\"258\", 0); return b.toString(\"hex\"); });\nt(\"writeUInt32LE value over\", () => B.alloc(4).writeUInt32LE(4294967296, 0));\nt(\"writeUInt32LE offset nan\", () => B.alloc(4).writeUInt32LE(1, NaN));\nt(\"writeUInt8 offset float\", () => B.alloc(2).writeUInt8(1, 0.5));\nt(\"writeUInt8 returns\", () => B.alloc(3).writeUInt8(1, 2));\nt(\"writeUInt32BE returns\", () => B.alloc(8).writeUInt32BE(1, 4));\nt(\"equals of subarray\", () => B.from(\"abc\").subarray(1).equals(B.from(\"bc\")));\nt(\"equals object arg null\", () => B.from(\"a\").equals(null));\nt(\"slice no args\", () => B.from(\"ab\").slice().toString());\nt(\"slice bad\", () => B.from(\"abc\").slice(2, 1).length);\nt(\"subarray neg end\", () => B.from(\"abcd\").subarray(1, -1).toString());\nt(\"toJSON in JSON nested\", () => JSON.stringify({ x: B.from([1]) }));\nt(\"byteLength of subarray\", () => B.byteLength(B.from(\"abc\").subarray(1)));\nt(\"isBuffer of subarray\", () => B.isBuffer(B.from(\"abc\").subarray(1)));\nt(\"isBuffer Sub\", () => { class S extends B {} return B.isBuffer(new S(1)); });\nt(\"isEncoding empty\", () => B.isEncoding(\"\"));\nt(\"isEncoding number\", () => B.isEncoding(5));\nt(\"isEncoding ucs2\", () => B.isEncoding(\"ucs2\"));\nt(\"isEncoding binary\", () => B.isEncoding(\"binary\"));\nt(\"isEncoding base64url\", () => B.isEncoding(\"base64url\"));\nt(\"isEncoding utf16\", () => B.isEncoding(\"utf16\"));\nt(\"isEncoding constructor\", () => B.isEncoding(\"constructor\"));\nt(\"from constructor enc\", () => B.from(\"a\", \"constructor\").toString(\"hex\"));\nt(\"toString constructor enc\", () => B.from(\"a\").toString(\"constructor\"));\nt(\"indexing negative\", () => B.from(\"a\")[-1]);\nt(\"indexing set oob\", () => { const b = B.alloc(1); b[5] = 1; return b.length; });\nt(\"buffer of alloc\", () => B.alloc(3).buffer.byteLength);\nt(\"entries of empty\", () => [...B.alloc(0)].length);\nt(\"keys\", () => [...B.from(\"ab\").keys()].join());\nt(\"map returns\", () => B.from(\"ab\").map((x) => x + 1).constructor.name);\nt(\"filter returns\", () => B.from(\"ab\").filter(() => true).constructor.name);\nt(\"slice constructor\", () => B.from(\"ab\").slice(0, 1).constructor.name);\nt(\"from ta constructor\", () => B.from(new Uint8Array(1)).constructor.name);\nt(\"Buffer name\", () => B.name + \" \" + B.length);\nt(\"Buffer.from length\", () => B.from.length + \" \" + B.alloc.length + \" \" + B.concat.length);\nt(\"toString length\", () => B.prototype.toString.length);\nt(\"write length\", () => B.prototype.write.length);\nt(\"readUInt8 length\", () => B.prototype.readUInt8.length);\n\nreturn out.slice(40,80).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("from typed uint16 => \"34\"\nfrom float32 => 1\nfrom Buffer subclass arg => \"0304\"\nSub.from instance => false\nSub.alloc instance => false\nSub.from string => false\nSub.from proto ok => false\nnew Buffer num => 3\nnew Buffer str => \"6162\"\nnew Buffer arr => \"01\"\nalloc hex fill odd => \"ababab\"\nalloc fill uint8 => \"01020301\"\nalloc fill bogus enc THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: bogus\"\nalloc fill 256 => \"0000\"\nalloc fill nan => \"0000\"\nalloc fill obj => \"0000\"\nconcat list uint8 mixed => \"0908\"\nconcat totalLength zero => 0\nconcat totalLength str THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"length\\\" argument must be of type number. Received type string ('3')\"\nconcat nested buffer not array THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"list\\\" argument must be an instance of Array. Received an instance of Object\"\ntoString latin1 range => \"BC\"\ntoString bom utf8 => 2\ntoString utf16le range => \"i\"\ntoString base64url no pad => \"AQI\"\ntoString base64 pad => \"AQI=\"\ntoString start float => \"el\"\ntoString end negative => \"\"\ntoString end undefined start 0 => \"hello\"\ntoString start undefined end 2 => \"he\"\ntoString with start NaN explicit => \"he\"\ntoString 3 args no enc => \"e\"\ntoString latin1 end past => 200\nwrite offset float THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be an integer. Received 1.7\"\nwrite offset negative THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be >= 0 && <= 3. Received -1\"\nwrite offset string enc => \"1 006100\"\nwrite length string enc => \"1 aa0000\"\nwrite length too big THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"length\\\" is out of range. It must be >= 0 && <= 3. Received 99\"\nwrite length small => \"2 61620000\"\nwrite bogus enc THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: bogus\"\nwrite bogus enc at length THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: bogus\"");
  });

  test("more forms, offsets and errors, calls 81 to 120", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"]\" : String(r)));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"bl base64 aGk=\", () => B.byteLength(\"aGk=\"));\nt(\"bl base64 aGk\", () => B.byteLength(\"aGk\"));\nt(\"bl base64 a\", () => B.byteLength(\"a\"));\nt(\"bl base64 abcd\", () => B.byteLength(\"abcd\"));\nt(\"bl base64 YQ==\", () => B.byteLength(\"YQ==\"));\nt(\"bl base64 YWI=\", () => B.byteLength(\"YWI=\"));\nt(\"bl base64 abcdefgh\", () => B.byteLength(\"abcdefgh\", \"base64\"));\nt(\"bl base64 empty\", () => B.byteLength(\"\", \"base64\"));\nt(\"bl base64 with ws\", () => B.byteLength(\"aG Vs\", \"base64\"));\nt(\"bl base64url\", () => B.byteLength(\"-_8\", \"base64url\"));\nt(\"bl unknown enc\", () => B.byteLength(\"abc\", \"bogus\"));\nt(\"bl empty enc\", () => B.byteLength(\"abc\", \"\"));\nt(\"bl latin1\", () => B.byteLength(\"hé\", \"latin1\"));\nt(\"bl ucs2\", () => B.byteLength(\"abc\", \"ucs2\"));\nt(\"bl hex odd\", () => B.byteLength(\"abcde\", \"hex\"));\nt(\"bl hex bad\", () => B.byteLength(\"zz\", \"hex\"));\nt(\"bl ascii\", () => B.byteLength(\"€\", \"ascii\"));\nt(\"bl utf8 emoji\", () => B.byteLength(\"😀\"));\nt(\"bl empty\", () => B.byteLength(\"\"));\nt(\"bl typed\", () => B.byteLength(new Uint16Array(3)));\nt(\"from ab off+len over\", () => B.from(new ArrayBuffer(4), 1, 9).length);\nt(\"from ab len neg\", () => B.from(new ArrayBuffer(4), 0, -1).length);\nt(\"from ab offset neg\", () => B.from(new ArrayBuffer(4), -1).length);\nt(\"from ab offset str\", () => B.from(new ArrayBuffer(4), \"1\").length);\nt(\"from ab offset eq\", () => B.from(new ArrayBuffer(4), 4).length);\nt(\"from ab offset ok len0\", () => B.from(new ArrayBuffer(4), 2, 0).length);\nt(\"from ab len undefined offset\", () => B.from(new ArrayBuffer(4), undefined, 2).length);\nt(\"from ab share write\", () => { const ab = new ArrayBuffer(3); const b = B.from(ab); b.write(\"hi\"); return new Uint8Array(ab).join(); });\nt(\"from ab with length 1 shared\", () => { const ab = new ArrayBuffer(3); B.from(ab, 1, 1)[0] = 5; return new Uint8Array(ab).join(); });\nt(\"from base64 mid pad\", () => B.from(\"aG=sbG8=\", \"base64\").toString());\nt(\"from base64 pad then data\", () => B.from(\"aGVs=bG8=\", \"base64\").toString());\nt(\"from base64 only pad\", () => B.from(\"=\", \"base64\").length);\nt(\"from base64 invalid chars\", () => B.from(\"a!G#Vs\", \"base64\").toString());\nt(\"from base64 long\", () => B.from(\"aGVsbG8gd29ybGQgdGhpcyBpcyBhIGxvbmdlciBzdHJpbmc=\", \"base64\").toString());\nt(\"from hex mixed case\", () => B.from(\"aBcD\", \"hex\").toString(\"hex\"));\nt(\"from hex space\", () => B.from(\"a b c d\", \"hex\").toString(\"hex\"));\nt(\"from hex invalid at pos 2\", () => B.from(\"01zz23\", \"hex\").toString(\"hex\"));\nt(\"from empty hex\", () => B.from(\"\", \"hex\").length);\nt(\"from utf16le odd\", () => B.from(\"abc\", \"utf16le\").toString(\"hex\"));\nt(\"from latin1 wide\", () => B.from(\"Ł\", \"latin1\").toString(\"hex\"));\nt(\"from typed uint16\", () => B.from(new Uint16Array([0x1234])).toString(\"hex\"));\nt(\"from float32\", () => B.from(new Float32Array([1.5])).length);\nt(\"from Buffer subclass arg\", () => { class S extends B {} return B.from(new S([3, 4])).toString(\"hex\"); });\nt(\"Sub.from instance\", () => { class S extends B {} return S.from([1]) instanceof S; });\nt(\"Sub.alloc instance\", () => { class S extends B {} return S.alloc(2) instanceof S; });\nt(\"Sub.from string\", () => { class S extends B {} return S.from(\"a\") instanceof S; });\nt(\"Sub.from proto ok\", () => { class S extends B {} return Object.getPrototypeOf(S.from(\"a\")) === S.prototype; });\nt(\"new Buffer num\", () => new B(3).length);\nt(\"new Buffer str\", () => new B(\"ab\").toString(\"hex\"));\nt(\"new Buffer arr\", () => new B([1]).toString(\"hex\"));\nt(\"alloc hex fill odd\", () => B.alloc(3, \"abc\", \"hex\").toString(\"hex\"));\nt(\"alloc fill uint8\", () => B.alloc(4, new Uint8Array([1, 2, 3])).toString(\"hex\"));\nt(\"alloc fill bogus enc\", () => B.alloc(2, \"a\", \"bogus\"));\nt(\"alloc fill 256\", () => B.alloc(2, 256).toString(\"hex\"));\nt(\"alloc fill nan\", () => B.alloc(2, NaN).toString(\"hex\"));\nt(\"alloc fill obj\", () => B.alloc(2, {}).toString(\"hex\"));\nt(\"concat list uint8 mixed\", () => B.concat([new Uint8Array([9]), B.from([8])]).toString(\"hex\"));\nt(\"concat totalLength zero\", () => B.concat([B.from(\"a\")], 0).length);\nt(\"concat totalLength str\", () => B.concat([B.from(\"a\")], \"3\").length);\nt(\"concat nested buffer not array\", () => B.concat({ length: 1, 0: B.from(\"a\") }));\nt(\"toString latin1 range\", () => B.from([65, 66, 67]).toString(\"latin1\", 1));\nt(\"toString bom utf8\", () => B.from([0xef, 0xbb, 0xbf, 65]).toString().length);\nt(\"toString utf16le range\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\", 2));\nt(\"toString base64url no pad\", () => B.from([1, 2]).toString(\"base64url\"));\nt(\"toString base64 pad\", () => B.from([1, 2]).toString(\"base64\"));\nt(\"toString start float\", () => B.from(\"hello\").toString(\"utf8\", 1.9, 3.2));\nt(\"toString end negative\", () => B.from(\"hello\").toString(\"utf8\", 0, -1));\nt(\"toString end undefined start 0\", () => B.from(\"hello\").toString(\"utf8\", 0, undefined));\nt(\"toString start undefined end 2\", () => B.from(\"hello\").toString(\"utf8\", undefined, 2));\nt(\"toString with start NaN explicit\", () => B.from(\"hello\").toString(\"utf8\", NaN, 2));\nt(\"toString 3 args no enc\", () => B.from(\"hello\").toString(undefined, 1, 2));\nt(\"toString latin1 end past\", () => B.from([200]).toString(\"latin1\", 0, 10).charCodeAt(0));\nt(\"write offset float\", () => { const b = B.alloc(3); return b.write(\"a\", 1.7) + \" \" + b.toString(\"hex\"); });\nt(\"write offset negative\", () => B.alloc(3).write(\"a\", -1));\nt(\"write offset string enc\", () => { const b = B.alloc(3); return b.write(\"a\", 1, \"utf8\") + \" \" + b.toString(\"hex\"); });\nt(\"write length string enc\", () => { const b = B.alloc(3); return b.write(\"aa\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write length too big\", () => { const b = B.alloc(3); return b.write(\"abcdef\", 1, 99) + \" \" + b.toString(\"hex\"); });\nt(\"write length small\", () => { const b = B.alloc(4); return b.write(\"abcd\", 0, 2) + \" \" + b.toString(\"hex\"); });\nt(\"write bogus enc\", () => B.alloc(2).write(\"a\", \"bogus\"));\nt(\"write bogus enc at length\", () => B.alloc(2).write(\"a\", 0, \"bogus\"));\nt(\"write utf16 odd length\", () => { const b = B.alloc(4); return b.write(\"ab\", 0, 3, \"utf16le\") + \" \" + b.toString(\"hex\"); });\nt(\"write hex odd\", () => { const b = B.alloc(4); return b.write(\"abc\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write base64\", () => { const b = B.alloc(4); return b.write(\"aGk=\", \"base64\") + \" \" + b.toString(\"hex\"); });\nt(\"write offset eq length\", () => B.alloc(2).write(\"a\", 2));\nt(\"write utf8 4-byte fits\", () => { const b = B.alloc(4); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"write utf8 4-byte partial\", () => { const b = B.alloc(3); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"readUInt16LE out\", () => B.from([1]).readUInt16LE(0));\nt(\"readUInt16LE string offset\", () => B.from([1, 2]).readUInt16LE(\"0\"));\nt(\"readUInt8 offset NaN\", () => B.from([1, 2]).readUInt8(NaN));\nt(\"readUInt32LE with offset\", () => B.from([0, 1, 0, 0, 0]).readUInt32LE(1));\nt(\"readUInt16LE on 0\", () => B.alloc(0).readUInt16LE(0));\nt(\"readUInt8 on 0\", () => B.alloc(0).readUInt8(0));\nt(\"writeUInt16LE value neg\", () => B.alloc(2).writeUInt16LE(-1, 0));\nt(\"writeUInt16LE value str\", () => { const b = B.alloc(2); b.writeUInt16LE(\"258\", 0); return b.toString(\"hex\"); });\nt(\"writeUInt32LE value over\", () => B.alloc(4).writeUInt32LE(4294967296, 0));\nt(\"writeUInt32LE offset nan\", () => B.alloc(4).writeUInt32LE(1, NaN));\nt(\"writeUInt8 offset float\", () => B.alloc(2).writeUInt8(1, 0.5));\nt(\"writeUInt8 returns\", () => B.alloc(3).writeUInt8(1, 2));\nt(\"writeUInt32BE returns\", () => B.alloc(8).writeUInt32BE(1, 4));\nt(\"equals of subarray\", () => B.from(\"abc\").subarray(1).equals(B.from(\"bc\")));\nt(\"equals object arg null\", () => B.from(\"a\").equals(null));\nt(\"slice no args\", () => B.from(\"ab\").slice().toString());\nt(\"slice bad\", () => B.from(\"abc\").slice(2, 1).length);\nt(\"subarray neg end\", () => B.from(\"abcd\").subarray(1, -1).toString());\nt(\"toJSON in JSON nested\", () => JSON.stringify({ x: B.from([1]) }));\nt(\"byteLength of subarray\", () => B.byteLength(B.from(\"abc\").subarray(1)));\nt(\"isBuffer of subarray\", () => B.isBuffer(B.from(\"abc\").subarray(1)));\nt(\"isBuffer Sub\", () => { class S extends B {} return B.isBuffer(new S(1)); });\nt(\"isEncoding empty\", () => B.isEncoding(\"\"));\nt(\"isEncoding number\", () => B.isEncoding(5));\nt(\"isEncoding ucs2\", () => B.isEncoding(\"ucs2\"));\nt(\"isEncoding binary\", () => B.isEncoding(\"binary\"));\nt(\"isEncoding base64url\", () => B.isEncoding(\"base64url\"));\nt(\"isEncoding utf16\", () => B.isEncoding(\"utf16\"));\nt(\"isEncoding constructor\", () => B.isEncoding(\"constructor\"));\nt(\"from constructor enc\", () => B.from(\"a\", \"constructor\").toString(\"hex\"));\nt(\"toString constructor enc\", () => B.from(\"a\").toString(\"constructor\"));\nt(\"indexing negative\", () => B.from(\"a\")[-1]);\nt(\"indexing set oob\", () => { const b = B.alloc(1); b[5] = 1; return b.length; });\nt(\"buffer of alloc\", () => B.alloc(3).buffer.byteLength);\nt(\"entries of empty\", () => [...B.alloc(0)].length);\nt(\"keys\", () => [...B.from(\"ab\").keys()].join());\nt(\"map returns\", () => B.from(\"ab\").map((x) => x + 1).constructor.name);\nt(\"filter returns\", () => B.from(\"ab\").filter(() => true).constructor.name);\nt(\"slice constructor\", () => B.from(\"ab\").slice(0, 1).constructor.name);\nt(\"from ta constructor\", () => B.from(new Uint8Array(1)).constructor.name);\nt(\"Buffer name\", () => B.name + \" \" + B.length);\nt(\"Buffer.from length\", () => B.from.length + \" \" + B.alloc.length + \" \" + B.concat.length);\nt(\"toString length\", () => B.prototype.toString.length);\nt(\"write length\", () => B.prototype.write.length);\nt(\"readUInt8 length\", () => B.prototype.readUInt8.length);\n\nreturn out.slice(80,120).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("write utf16 odd length => \"2 61000000\"\nwrite hex odd => \"1 ab000000\"\nwrite base64 => \"2 68690000\"\nwrite offset eq length => 0\nwrite utf8 4-byte fits => \"4 f09f9880\"\nwrite utf8 4-byte partial => \"0 000000\"\nreadUInt16LE out THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS \"Attempt to access memory outside buffer bounds\"\nreadUInt16LE string offset THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"offset\\\" argument must be of type number. Received type string ('0')\"\nreadUInt8 offset NaN THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be an integer. Received NaN\"\nreadUInt32LE with offset => 1\nreadUInt16LE on 0 THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS \"Attempt to access memory outside buffer bounds\"\nreadUInt8 on 0 THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS \"Attempt to access memory outside buffer bounds\"\nwriteUInt16LE value neg THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"value\\\" is out of range. It must be >= 0 and <= 65535. Received -1\"\nwriteUInt16LE value str => \"0201\"\nwriteUInt32LE value over THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"value\\\" is out of range. It must be >= 0 and <= 4294967295. Received 4294967296\"\nwriteUInt32LE offset nan THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be an integer. Received NaN\"\nwriteUInt8 offset float THROWS RangeError ERR_OUT_OF_RANGE \"The value of \\\"offset\\\" is out of range. It must be an integer. Received 0.5\"\nwriteUInt8 returns => 3\nwriteUInt32BE returns => 8\nequals of subarray => true\nequals object arg null THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"otherBuffer\\\" argument must be an instance of Buffer or Uint8Array. Received null\"\nslice no args => \"ab\"\nslice bad => 0\nsubarray neg end => \"bc\"\ntoJSON in JSON nested => \"{\\\"x\\\":{\\\"type\\\":\\\"Buffer\\\",\\\"data\\\":[1]}}\"\nbyteLength of subarray => 2\nisBuffer of subarray => true\nisBuffer Sub => true\nisEncoding empty => false\nisEncoding number => false\nisEncoding ucs2 => true\nisEncoding binary => true\nisEncoding base64url => true\nisEncoding utf16 => false\nisEncoding constructor => false\nfrom constructor enc THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: constructor\"\ntoString constructor enc THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: constructor\"\nindexing negative => undefined\nindexing set oob => 1\nbuffer of alloc => 3");
  });

  test("more forms, offsets and errors, calls 121 to 131", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"]\" : String(r)));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"bl base64 aGk=\", () => B.byteLength(\"aGk=\"));\nt(\"bl base64 aGk\", () => B.byteLength(\"aGk\"));\nt(\"bl base64 a\", () => B.byteLength(\"a\"));\nt(\"bl base64 abcd\", () => B.byteLength(\"abcd\"));\nt(\"bl base64 YQ==\", () => B.byteLength(\"YQ==\"));\nt(\"bl base64 YWI=\", () => B.byteLength(\"YWI=\"));\nt(\"bl base64 abcdefgh\", () => B.byteLength(\"abcdefgh\", \"base64\"));\nt(\"bl base64 empty\", () => B.byteLength(\"\", \"base64\"));\nt(\"bl base64 with ws\", () => B.byteLength(\"aG Vs\", \"base64\"));\nt(\"bl base64url\", () => B.byteLength(\"-_8\", \"base64url\"));\nt(\"bl unknown enc\", () => B.byteLength(\"abc\", \"bogus\"));\nt(\"bl empty enc\", () => B.byteLength(\"abc\", \"\"));\nt(\"bl latin1\", () => B.byteLength(\"hé\", \"latin1\"));\nt(\"bl ucs2\", () => B.byteLength(\"abc\", \"ucs2\"));\nt(\"bl hex odd\", () => B.byteLength(\"abcde\", \"hex\"));\nt(\"bl hex bad\", () => B.byteLength(\"zz\", \"hex\"));\nt(\"bl ascii\", () => B.byteLength(\"€\", \"ascii\"));\nt(\"bl utf8 emoji\", () => B.byteLength(\"😀\"));\nt(\"bl empty\", () => B.byteLength(\"\"));\nt(\"bl typed\", () => B.byteLength(new Uint16Array(3)));\nt(\"from ab off+len over\", () => B.from(new ArrayBuffer(4), 1, 9).length);\nt(\"from ab len neg\", () => B.from(new ArrayBuffer(4), 0, -1).length);\nt(\"from ab offset neg\", () => B.from(new ArrayBuffer(4), -1).length);\nt(\"from ab offset str\", () => B.from(new ArrayBuffer(4), \"1\").length);\nt(\"from ab offset eq\", () => B.from(new ArrayBuffer(4), 4).length);\nt(\"from ab offset ok len0\", () => B.from(new ArrayBuffer(4), 2, 0).length);\nt(\"from ab len undefined offset\", () => B.from(new ArrayBuffer(4), undefined, 2).length);\nt(\"from ab share write\", () => { const ab = new ArrayBuffer(3); const b = B.from(ab); b.write(\"hi\"); return new Uint8Array(ab).join(); });\nt(\"from ab with length 1 shared\", () => { const ab = new ArrayBuffer(3); B.from(ab, 1, 1)[0] = 5; return new Uint8Array(ab).join(); });\nt(\"from base64 mid pad\", () => B.from(\"aG=sbG8=\", \"base64\").toString());\nt(\"from base64 pad then data\", () => B.from(\"aGVs=bG8=\", \"base64\").toString());\nt(\"from base64 only pad\", () => B.from(\"=\", \"base64\").length);\nt(\"from base64 invalid chars\", () => B.from(\"a!G#Vs\", \"base64\").toString());\nt(\"from base64 long\", () => B.from(\"aGVsbG8gd29ybGQgdGhpcyBpcyBhIGxvbmdlciBzdHJpbmc=\", \"base64\").toString());\nt(\"from hex mixed case\", () => B.from(\"aBcD\", \"hex\").toString(\"hex\"));\nt(\"from hex space\", () => B.from(\"a b c d\", \"hex\").toString(\"hex\"));\nt(\"from hex invalid at pos 2\", () => B.from(\"01zz23\", \"hex\").toString(\"hex\"));\nt(\"from empty hex\", () => B.from(\"\", \"hex\").length);\nt(\"from utf16le odd\", () => B.from(\"abc\", \"utf16le\").toString(\"hex\"));\nt(\"from latin1 wide\", () => B.from(\"Ł\", \"latin1\").toString(\"hex\"));\nt(\"from typed uint16\", () => B.from(new Uint16Array([0x1234])).toString(\"hex\"));\nt(\"from float32\", () => B.from(new Float32Array([1.5])).length);\nt(\"from Buffer subclass arg\", () => { class S extends B {} return B.from(new S([3, 4])).toString(\"hex\"); });\nt(\"Sub.from instance\", () => { class S extends B {} return S.from([1]) instanceof S; });\nt(\"Sub.alloc instance\", () => { class S extends B {} return S.alloc(2) instanceof S; });\nt(\"Sub.from string\", () => { class S extends B {} return S.from(\"a\") instanceof S; });\nt(\"Sub.from proto ok\", () => { class S extends B {} return Object.getPrototypeOf(S.from(\"a\")) === S.prototype; });\nt(\"new Buffer num\", () => new B(3).length);\nt(\"new Buffer str\", () => new B(\"ab\").toString(\"hex\"));\nt(\"new Buffer arr\", () => new B([1]).toString(\"hex\"));\nt(\"alloc hex fill odd\", () => B.alloc(3, \"abc\", \"hex\").toString(\"hex\"));\nt(\"alloc fill uint8\", () => B.alloc(4, new Uint8Array([1, 2, 3])).toString(\"hex\"));\nt(\"alloc fill bogus enc\", () => B.alloc(2, \"a\", \"bogus\"));\nt(\"alloc fill 256\", () => B.alloc(2, 256).toString(\"hex\"));\nt(\"alloc fill nan\", () => B.alloc(2, NaN).toString(\"hex\"));\nt(\"alloc fill obj\", () => B.alloc(2, {}).toString(\"hex\"));\nt(\"concat list uint8 mixed\", () => B.concat([new Uint8Array([9]), B.from([8])]).toString(\"hex\"));\nt(\"concat totalLength zero\", () => B.concat([B.from(\"a\")], 0).length);\nt(\"concat totalLength str\", () => B.concat([B.from(\"a\")], \"3\").length);\nt(\"concat nested buffer not array\", () => B.concat({ length: 1, 0: B.from(\"a\") }));\nt(\"toString latin1 range\", () => B.from([65, 66, 67]).toString(\"latin1\", 1));\nt(\"toString bom utf8\", () => B.from([0xef, 0xbb, 0xbf, 65]).toString().length);\nt(\"toString utf16le range\", () => B.from([104, 0, 105, 0]).toString(\"utf16le\", 2));\nt(\"toString base64url no pad\", () => B.from([1, 2]).toString(\"base64url\"));\nt(\"toString base64 pad\", () => B.from([1, 2]).toString(\"base64\"));\nt(\"toString start float\", () => B.from(\"hello\").toString(\"utf8\", 1.9, 3.2));\nt(\"toString end negative\", () => B.from(\"hello\").toString(\"utf8\", 0, -1));\nt(\"toString end undefined start 0\", () => B.from(\"hello\").toString(\"utf8\", 0, undefined));\nt(\"toString start undefined end 2\", () => B.from(\"hello\").toString(\"utf8\", undefined, 2));\nt(\"toString with start NaN explicit\", () => B.from(\"hello\").toString(\"utf8\", NaN, 2));\nt(\"toString 3 args no enc\", () => B.from(\"hello\").toString(undefined, 1, 2));\nt(\"toString latin1 end past\", () => B.from([200]).toString(\"latin1\", 0, 10).charCodeAt(0));\nt(\"write offset float\", () => { const b = B.alloc(3); return b.write(\"a\", 1.7) + \" \" + b.toString(\"hex\"); });\nt(\"write offset negative\", () => B.alloc(3).write(\"a\", -1));\nt(\"write offset string enc\", () => { const b = B.alloc(3); return b.write(\"a\", 1, \"utf8\") + \" \" + b.toString(\"hex\"); });\nt(\"write length string enc\", () => { const b = B.alloc(3); return b.write(\"aa\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write length too big\", () => { const b = B.alloc(3); return b.write(\"abcdef\", 1, 99) + \" \" + b.toString(\"hex\"); });\nt(\"write length small\", () => { const b = B.alloc(4); return b.write(\"abcd\", 0, 2) + \" \" + b.toString(\"hex\"); });\nt(\"write bogus enc\", () => B.alloc(2).write(\"a\", \"bogus\"));\nt(\"write bogus enc at length\", () => B.alloc(2).write(\"a\", 0, \"bogus\"));\nt(\"write utf16 odd length\", () => { const b = B.alloc(4); return b.write(\"ab\", 0, 3, \"utf16le\") + \" \" + b.toString(\"hex\"); });\nt(\"write hex odd\", () => { const b = B.alloc(4); return b.write(\"abc\", 0, \"hex\") + \" \" + b.toString(\"hex\"); });\nt(\"write base64\", () => { const b = B.alloc(4); return b.write(\"aGk=\", \"base64\") + \" \" + b.toString(\"hex\"); });\nt(\"write offset eq length\", () => B.alloc(2).write(\"a\", 2));\nt(\"write utf8 4-byte fits\", () => { const b = B.alloc(4); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"write utf8 4-byte partial\", () => { const b = B.alloc(3); return b.write(\"😀\") + \" \" + b.toString(\"hex\"); });\nt(\"readUInt16LE out\", () => B.from([1]).readUInt16LE(0));\nt(\"readUInt16LE string offset\", () => B.from([1, 2]).readUInt16LE(\"0\"));\nt(\"readUInt8 offset NaN\", () => B.from([1, 2]).readUInt8(NaN));\nt(\"readUInt32LE with offset\", () => B.from([0, 1, 0, 0, 0]).readUInt32LE(1));\nt(\"readUInt16LE on 0\", () => B.alloc(0).readUInt16LE(0));\nt(\"readUInt8 on 0\", () => B.alloc(0).readUInt8(0));\nt(\"writeUInt16LE value neg\", () => B.alloc(2).writeUInt16LE(-1, 0));\nt(\"writeUInt16LE value str\", () => { const b = B.alloc(2); b.writeUInt16LE(\"258\", 0); return b.toString(\"hex\"); });\nt(\"writeUInt32LE value over\", () => B.alloc(4).writeUInt32LE(4294967296, 0));\nt(\"writeUInt32LE offset nan\", () => B.alloc(4).writeUInt32LE(1, NaN));\nt(\"writeUInt8 offset float\", () => B.alloc(2).writeUInt8(1, 0.5));\nt(\"writeUInt8 returns\", () => B.alloc(3).writeUInt8(1, 2));\nt(\"writeUInt32BE returns\", () => B.alloc(8).writeUInt32BE(1, 4));\nt(\"equals of subarray\", () => B.from(\"abc\").subarray(1).equals(B.from(\"bc\")));\nt(\"equals object arg null\", () => B.from(\"a\").equals(null));\nt(\"slice no args\", () => B.from(\"ab\").slice().toString());\nt(\"slice bad\", () => B.from(\"abc\").slice(2, 1).length);\nt(\"subarray neg end\", () => B.from(\"abcd\").subarray(1, -1).toString());\nt(\"toJSON in JSON nested\", () => JSON.stringify({ x: B.from([1]) }));\nt(\"byteLength of subarray\", () => B.byteLength(B.from(\"abc\").subarray(1)));\nt(\"isBuffer of subarray\", () => B.isBuffer(B.from(\"abc\").subarray(1)));\nt(\"isBuffer Sub\", () => { class S extends B {} return B.isBuffer(new S(1)); });\nt(\"isEncoding empty\", () => B.isEncoding(\"\"));\nt(\"isEncoding number\", () => B.isEncoding(5));\nt(\"isEncoding ucs2\", () => B.isEncoding(\"ucs2\"));\nt(\"isEncoding binary\", () => B.isEncoding(\"binary\"));\nt(\"isEncoding base64url\", () => B.isEncoding(\"base64url\"));\nt(\"isEncoding utf16\", () => B.isEncoding(\"utf16\"));\nt(\"isEncoding constructor\", () => B.isEncoding(\"constructor\"));\nt(\"from constructor enc\", () => B.from(\"a\", \"constructor\").toString(\"hex\"));\nt(\"toString constructor enc\", () => B.from(\"a\").toString(\"constructor\"));\nt(\"indexing negative\", () => B.from(\"a\")[-1]);\nt(\"indexing set oob\", () => { const b = B.alloc(1); b[5] = 1; return b.length; });\nt(\"buffer of alloc\", () => B.alloc(3).buffer.byteLength);\nt(\"entries of empty\", () => [...B.alloc(0)].length);\nt(\"keys\", () => [...B.from(\"ab\").keys()].join());\nt(\"map returns\", () => B.from(\"ab\").map((x) => x + 1).constructor.name);\nt(\"filter returns\", () => B.from(\"ab\").filter(() => true).constructor.name);\nt(\"slice constructor\", () => B.from(\"ab\").slice(0, 1).constructor.name);\nt(\"from ta constructor\", () => B.from(new Uint8Array(1)).constructor.name);\nt(\"Buffer name\", () => B.name + \" \" + B.length);\nt(\"Buffer.from length\", () => B.from.length + \" \" + B.alloc.length + \" \" + B.concat.length);\nt(\"toString length\", () => B.prototype.toString.length);\nt(\"write length\", () => B.prototype.write.length);\nt(\"readUInt8 length\", () => B.prototype.readUInt8.length);\n\nreturn out.slice(120,131).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("entries of empty => 0\nkeys => \"0,1\"\nmap returns => \"Buffer\"\nfilter returns => \"Buffer\"\nslice constructor => \"Buffer\"\nfrom ta constructor => \"Buffer\"\nBuffer name => \"Buffer 3\"\nBuffer.from length => \"3 3 2\"\ntoString length => 3\nwrite length => 4\nreadUInt8 length => 1");
  });

  test("fill, indexOf, includes and compare, calls 1 to 35", async () => {
    const result = await sandbox.execute("(function(){\nconst out = [];\nconst t = (label, f) => {\n  try {\n    const r = f();\n    out.push(label + \" => \" + (typeof r === \"string\" ? JSON.stringify(r) : r instanceof Uint8Array ? \"[\" + Array.from(r).join(\",\") + \"]\" : String(r)));\n  } catch (e) {\n    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + JSON.stringify(e.message));\n  }\n};\nconst B = Buffer;\nt(\"fill string\", () => B.alloc(3).fill(\"a\").toString());\nt(\"fill string range\", () => B.alloc(5).fill(\"ab\", 1, 4).toString(\"hex\"));\nt(\"fill number\", () => B.alloc(3).fill(256 + 7).toString(\"hex\"));\nt(\"fill hex\", () => B.alloc(4).fill(\"0102\", \"hex\").toString(\"hex\"));\nt(\"fill hex bad\", () => B.alloc(4).fill(\"zz\", \"hex\").toString(\"hex\"));\nt(\"fill buffer\", () => B.alloc(3).fill(B.from([1, 2])).toString(\"hex\"));\nt(\"fill empty string\", () => B.alloc(2).fill(\"\").toString(\"hex\"));\nt(\"fill returns same\", () => { const b = B.alloc(1); return b.fill(1) === b; });\nt(\"fill bogus enc\", () => B.alloc(2).fill(\"a\", 0, 2, \"bogus\"));\nt(\"fill offset past\", () => B.alloc(2).fill(1, 5).toString(\"hex\"));\nt(\"indexOf string\", () => B.from(\"hello\").indexOf(\"l\"));\nt(\"indexOf string missing\", () => B.from(\"hello\").indexOf(\"z\"));\nt(\"indexOf offset\", () => B.from(\"hello\").indexOf(\"l\", 3));\nt(\"indexOf negative offset\", () => B.from(\"hello\").indexOf(\"l\", -2));\nt(\"indexOf number\", () => B.from([1, 2, 3]).indexOf(2));\nt(\"indexOf number 256\", () => B.from([1, 2, 3]).indexOf(257));\nt(\"indexOf buffer\", () => B.from(\"hello\").indexOf(B.from(\"ll\")));\nt(\"indexOf empty string\", () => B.from(\"hello\").indexOf(\"\"));\nt(\"indexOf hex enc\", () => B.from([0xab, 0xcd]).indexOf(\"cd\", 0, \"hex\"));\nt(\"indexOf utf16\", () => B.from(\"h\\u0000i\\u0000\", \"latin1\").indexOf(\"i\", 0, \"latin1\"));\nt(\"indexOf float offset\", () => B.from(\"hello\").indexOf(\"l\", 2.9));\nt(\"indexOf nothing\", () => B.from(\"hello\").indexOf());\nt(\"includes\", () => B.from(\"hello\").includes(\"ell\"));\nt(\"includes missing\", () => B.from(\"hello\").includes(\"xyz\"));\nt(\"includes number\", () => B.from([5]).includes(5));\nt(\"includes offset\", () => B.from(\"hello\").includes(\"h\", 1));\nt(\"compare equal\", () => B.compare(B.from(\"a\"), B.from(\"a\")));\nt(\"compare less\", () => B.compare(B.from(\"a\"), B.from(\"b\")));\nt(\"compare greater\", () => B.from(\"b\").compare(B.from(\"a\")));\nt(\"compare prefix\", () => B.compare(B.from(\"ab\"), B.from(\"a\")));\nt(\"compare uint8\", () => B.from(\"a\").compare(new Uint8Array([97])));\nt(\"compare bad\", () => B.from(\"a\").compare(\"a\"));\nt(\"compare static bad\", () => B.compare(B.from(\"a\"), 1));\nt(\"compare range\", () => B.from(\"abcd\").compare(B.from(\"cd\"), 0, 2, 2, 4));\nt(\"compare empty\", () => B.compare(B.alloc(0), B.from(\"a\")));\n\nreturn out.slice(0,35).join(String.fromCharCode(10));\n})()");

    expect(result.ok ? result.result : result.error).toBe("fill string => \"aaa\"\nfill string range => \"0061626100\"\nfill number => \"070707\"\nfill hex => \"01020102\"\nfill hex bad THROWS TypeError ERR_INVALID_ARG_VALUE \"The argument 'value' is invalid. Received 'zz'\"\nfill buffer => \"010201\"\nfill empty string => \"0000\"\nfill returns same => true\nfill bogus enc THROWS TypeError ERR_UNKNOWN_ENCODING \"Unknown encoding: bogus\"\nfill offset past => \"0000\"\nindexOf string => 2\nindexOf string missing => -1\nindexOf offset => 3\nindexOf negative offset => 3\nindexOf number => 1\nindexOf number 256 => 0\nindexOf buffer => 2\nindexOf empty string => 0\nindexOf hex enc => 1\nindexOf utf16 => 2\nindexOf float offset => 2\nindexOf nothing THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"value\\\" argument must be one of type number or string or an instance of Buffer or Uint8Array. Received undefined\"\nincludes => true\nincludes missing => false\nincludes number => true\nincludes offset => false\ncompare equal => 0\ncompare less => -1\ncompare greater => 1\ncompare prefix => 1\ncompare uint8 => 0\ncompare bad THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"target\\\" argument must be an instance of Buffer or Uint8Array. Received type string ('a')\"\ncompare static bad THROWS TypeError ERR_INVALID_ARG_TYPE \"The \\\"buf2\\\" argument must be an instance of Buffer or Uint8Array. Received type number (1)\"\ncompare range => 0\ncompare empty => -1");
  });


  test("prints like Node: the bytes, the cut-off after 50, and in a list or an object", async () => {
    const result = await sandbox.execute("console.log(Buffer.from(\"hi\"));\nconsole.log(Buffer.alloc(0));\nconsole.log(Buffer.from([0, 255, 16]));\nconsole.log(Buffer.alloc(50, 1));\nconsole.log(Buffer.alloc(51, 1));\nconsole.log(Buffer.alloc(120, 0xab));\nconsole.log([Buffer.from(\"a\")]);\nconsole.log({ b: Buffer.from([1, 2]), n: 1 });\nclass Sub extends Buffer {}\nconsole.log(Sub.from([7]));\nconsole.log(Buffer.from(\"abc\").subarray(1));\nconsole.log(new Uint8Array([1, 2]));\nconsole.log(Buffer.from([1]).toJSON());\nconsole.log(String(Buffer.from(\"hi\")));\nconsole.log(Buffer.from(\"héllo wörld\"));\nconsole.log(Buffer.alloc(3).fill(0x7f));\nconsole.log(\"%o\", Buffer.from([1]));\nconsole.log(\"%s\", Buffer.from(\"hi\"));\nconsole.log(Buffer.from([1, 2]).buffer instanceof ArrayBuffer);\nconsole.log(Buffer.from([0x41, 0x42]).toString(\"latin1\"));\nconsole.log([Buffer.alloc(3)], Buffer.alloc(2));\nconsole.log(new Map([[\"k\", Buffer.from(\"v\")]]));\n");

    expect(result.ok ? result.logs.join("\n") : result.error).toBe("<Buffer 68 69>\n<Buffer >\n<Buffer 00 ff 10>\n<Buffer 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01>\n<Buffer 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 01 ... 1 more byte>\n<Buffer ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ab ... 70 more bytes>\n[ <Buffer 61> ]\n{ b: <Buffer 01 02>, n: 1 }\n<Buffer 07>\n<Buffer 62 63>\nUint8Array(2) [ 1, 2 ]\n{ type: 'Buffer', data: [ 1 ] }\nhi\n<Buffer 68 c3 a9 6c 6c 6f 20 77 c3 b6 72 6c 64>\n<Buffer 7f 7f 7f>\n<Buffer 01>\nhi\ntrue\nAB\n[ <Buffer 00 00 00> ] <Buffer 00 00>\nMap(1) { 'k' => <Buffer 76> }");
  });

  test("fixed-width writes take their offset as 0 when it is left out", async () => {
    const result = await sandbox.execute(`const a = Buffer.alloc(2);
console.log(a.writeUInt8(7), a);
const b = Buffer.alloc(4);
console.log(b.writeUInt16BE(258), b);
const c = Buffer.alloc(4);
console.log(c.writeUInt32LE(0x01020304, undefined), c);
console.log(Buffer.alloc(3).writeUInt16LE(1, 1));
try { Buffer.alloc(1).writeUInt16LE(1) } catch (e) { console.log(e.name, e.code, e.message) }
try { Buffer.alloc(1).writeUInt8(256) } catch (e) { console.log(e.name, e.code, e.message) }`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      "1 <Buffer 07 00>\n2 <Buffer 01 02 00 00>\n4 <Buffer 04 03 02 01>\n3\n" +
        "RangeError ERR_BUFFER_OUT_OF_BOUNDS Attempt to access memory outside buffer bounds\n" +
        'RangeError ERR_OUT_OF_RANGE The value of "value" is out of range. It must be >= 0 and <= 255. Received 256',
    );
  });

  test("signed, float and 64-bit reads and writes, checked against Node 26.13", async () => {
    const program = [
      "const out = [];",
      "const t = (label, f) => {",
      "  try {",
      "    const r = f();",
      "    out.push(label + \" => \" + (typeof r === \"bigint\" ? r + \"n\" : r instanceof Uint8Array ? \"<\" + Array.from(r).map((x) => x.toString(16).padStart(2, \"0\")).join(\" \") + \">\" : String(r)));",
      "  } catch (e) {",
      "    out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + e.message);",
      "  }",
      "};",
      "const sample = Buffer.from([0x80, 0xff, 0x7f, 0x01, 0xfe, 0x00, 0x12, 0x34]);",
      "for (const name of [\"Int8\", \"Int16LE\", \"Int16BE\", \"Int32LE\", \"Int32BE\", \"FloatLE\", \"FloatBE\", \"DoubleLE\", \"DoubleBE\", \"BigInt64LE\", \"BigInt64BE\", \"BigUInt64LE\", \"BigUInt64BE\"]) {",
      "  for (const off of [0, 1, 4]) t(\"read\" + name + \"(\" + off + \")\", () => sample[\"read\" + name](off));",
      "  t(\"read\" + name + \"()\", () => sample[\"read\" + name]());",
      "}",
      "const values = {",
      "  Int8: [0, 1, -1, 127, -128, 128, -129, 1.9, -1.9, NaN, \"5\", -0, Infinity],",
      "  Int16LE: [32767, -32768, 32768, -1, 300.5, NaN],",
      "  Int16BE: [-2, 0x1234, -32769],",
      "  Int32LE: [2147483647, -2147483648, 2147483648, -5, 4294967295],",
      "  Int32BE: [-123456789, NaN, -2147483649],",
      "  FloatLE: [1.5, -0.1, 3.4e39, NaN, Infinity, 1e-46, \"2.25\"],",
      "  FloatBE: [Math.PI, -0, 16777217],",
      "  DoubleLE: [Math.E, -1e308, 5e-324, NaN],",
      "  DoubleBE: [0.1, -Infinity],",
      "  BigInt64LE: [0n, -1n, 2n ** 63n - 1n, -(2n ** 63n), 2n ** 63n, -(2n ** 63n) - 1n, 1, \"3\"],",
      "  BigInt64BE: [-5n, 123456789012345678n],",
      "  BigUInt64LE: [0n, 2n ** 64n - 1n, 2n ** 64n, -1n, 7],",
      "  BigUInt64BE: [4294967296n, 5000000000n * 4n],",
      "};",
      "for (const [name, list] of Object.entries(values)) {",
      "  list.forEach((v, i) => {",
      "    t(\"write\" + name + \"(\" + String(v) + \")\", () => { const b = Buffer.alloc(8); const next = b[\"write\" + name](v, 0); return next + \" \" + b.toString(\"hex\"); });",
      "  });",
      "}",
      "t(\"writeInt16LE offset 1\", () => { const b = Buffer.alloc(4); return b.writeInt16LE(-2, 1) + \" \" + b.toString(\"hex\"); });",
      "t(\"writeInt8 default offset\", () => { const b = Buffer.alloc(2); return b.writeInt8(-1) + \" \" + b.toString(\"hex\"); });",
      "t(\"writeDoubleLE default offset\", () => { const b = Buffer.alloc(8); return b.writeDoubleLE(1.5) + \" \" + b.toString(\"hex\"); });",
      "t(\"writeBigInt64BE short\", () => Buffer.alloc(4).writeBigInt64BE(1n));",
      "t(\"writeBigInt64BE number\", () => Buffer.alloc(8).writeBigInt64BE(1));",
      "t(\"writeFloatLE short\", () => Buffer.alloc(3).writeFloatLE(1));",
      "t(\"writeDoubleLE offset past\", () => Buffer.alloc(8).writeDoubleLE(1, 1));",
      "t(\"readInt32LE short\", () => Buffer.alloc(3).readInt32LE());",
      "t(\"readBigUInt64LE short\", () => Buffer.alloc(7).readBigUInt64LE());",
      "t(\"readDoubleBE frac\", () => Buffer.alloc(16).readDoubleBE(1.5));",
      "t(\"readInt8 neg\", () => Buffer.alloc(1).readInt8(-1));",
      "t(\"writeInt8 at end\", () => Buffer.alloc(2).writeInt8(5, 2));",
      "t(\"writeInt32LE value 1.5 negative\", () => Buffer.alloc(4).writeInt32LE(-1.5));",
      "t(\"writeUInt32BE 2**33\", () => Buffer.alloc(4).writeUInt32BE(2 ** 33));",
      "t(\"writeInt32BE -(2**33)\", () => Buffer.alloc(4).writeInt32BE(-(2 ** 33)));",
      "t(\"writeBigUInt64BE 2**70\", () => Buffer.alloc(8).writeBigUInt64BE(2n ** 70n));",
      "t(\"writeUInt8 1e10\", () => Buffer.alloc(1).writeUInt8(1e10));",
      "t(\"writeFloatBE into subarray\", () => { const big = Buffer.alloc(8); const v = big.subarray(2); v.writeFloatBE(1.5, 0); return big.toString(\"hex\"); });",
      "t(\"readInt16BE subarray\", () => { const big = Buffer.from([0, 0, 0xff, 0xfe, 0]); return big.subarray(2).readInt16BE(0); });",
      "t(\"roundtrip\", () => { const b = Buffer.alloc(8); b.writeDoubleBE(-12.375); return b.readDoubleBE(); });",
      "for (let i = 0; i < out.length; i += 3) console.log(out.slice(i, i + 3).join(\"\\n\"));",
    ];
    const result = await sandbox.execute(program.join("\n"));

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
      "readInt8(0) => -128",
      "readInt8(1) => -1",
      "readInt8(4) => -2",
      "readInt8() => -128",
      "readInt16LE(0) => -128",
      "readInt16LE(1) => 32767",
      "readInt16LE(4) => 254",
      "readInt16LE() => -128",
      "readInt16BE(0) => -32513",
      "readInt16BE(1) => -129",
      "readInt16BE(4) => -512",
      "readInt16BE() => -32513",
      "readInt32LE(0) => 25165696",
      "readInt32LE(1) => -33456129",
      "readInt32LE(4) => 873595134",
      "readInt32LE() => 25165696",
      "readInt32BE(0) => -2130739455",
      "readInt32BE(1) => -8453634",
      "readInt32BE(4) => -33549772",
      "readInt32BE() => -2130739455",
      "readFloatLE(0) => 4.7019415300484633e-38",
      "readFloatLE(1) => -4.303375129293425e+37",
      "readFloatLE(4) => 1.3597670545095752e-7",
      "readFloatLE() => 4.7019415300484633e-38",
      "readFloatBE(0) => -2.3463611937258352e-38",
      "readFloatBE(1) => -3.389634829540514e+38",
      "readFloatBE(4) => -4.255892487230556e+37",
      "readFloatBE() => -2.3463611937258352e-38",
      "readDoubleLE(0) => 7.170457235196984e-58",
      "readDoubleLE(1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readDoubleLE(4) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 4",
      "readDoubleLE() => 7.170457235196984e-58",
      "readDoubleBE(0) => -7.17631513465546e-304",
      "readDoubleBE(1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readDoubleBE(4) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 4",
      "readDoubleBE() => -7.17631513465546e-304",
      "readBigInt64LE(0) => 3752062530499903360n",
      "readBigInt64LE(1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readBigInt64LE(4) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 4",
      "readBigInt64LE() => 3752062530499903360n",
      "readBigInt64BE(0) => -9151456271260446156n",
      "readBigInt64BE(1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readBigInt64BE(4) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 4",
      "readBigInt64BE() => -9151456271260446156n",
      "readBigUInt64LE(0) => 3752062530499903360n",
      "readBigUInt64LE(1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readBigUInt64LE(4) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 4",
      "readBigUInt64LE() => 3752062530499903360n",
      "readBigUInt64BE(0) => 9295287802449105460n",
      "readBigUInt64BE(1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readBigUInt64BE(4) THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 4",
      "readBigUInt64BE() => 9295287802449105460n",
      "writeInt8(0) => 1 0000000000000000",
      "writeInt8(1) => 1 0100000000000000",
      "writeInt8(-1) => 1 ff00000000000000",
      "writeInt8(127) => 1 7f00000000000000",
      "writeInt8(-128) => 1 8000000000000000",
      "writeInt8(128) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -128 and <= 127. Received 128",
      "writeInt8(-129) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -128 and <= 127. Received -129",
      "writeInt8(1.9) => 1 0100000000000000",
      "writeInt8(-1.9) => 1 ff00000000000000",
      "writeInt8(NaN) => 1 0000000000000000",
      "writeInt8(5) => 1 0500000000000000",
      "writeInt8(0) => 1 0000000000000000",
      "writeInt8(Infinity) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -128 and <= 127. Received Infinity",
      "writeInt16LE(32767) => 2 ff7f000000000000",
      "writeInt16LE(-32768) => 2 0080000000000000",
      "writeInt16LE(32768) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -32768 and <= 32767. Received 32768",
      "writeInt16LE(-1) => 2 ffff000000000000",
      "writeInt16LE(300.5) => 2 2c01000000000000",
      "writeInt16LE(NaN) => 2 0000000000000000",
      "writeInt16BE(-2) => 2 fffe000000000000",
      "writeInt16BE(4660) => 2 1234000000000000",
      "writeInt16BE(-32769) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -32768 and <= 32767. Received -32769",
      "writeInt32LE(2147483647) => 4 ffffff7f00000000",
      "writeInt32LE(-2147483648) => 4 0000008000000000",
      "writeInt32LE(2147483648) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -2147483648 and <= 2147483647. Received 2147483648",
      "writeInt32LE(-5) => 4 fbffffff00000000",
      "writeInt32LE(4294967295) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -2147483648 and <= 2147483647. Received 4294967295",
      "writeInt32BE(-123456789) => 4 f8a432eb00000000",
      "writeInt32BE(NaN) => 4 0000000000000000",
      "writeInt32BE(-2147483649) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -2147483648 and <= 2147483647. Received -2147483649",
      "writeFloatLE(1.5) => 4 0000c03f00000000",
      "writeFloatLE(-0.1) => 4 cdccccbd00000000",
      "writeFloatLE(3.4e+39) => 4 0000807f00000000",
      "writeFloatLE(NaN) => 4 0000c07f00000000",
      "writeFloatLE(Infinity) => 4 0000807f00000000",
      "writeFloatLE(1e-46) => 4 0000000000000000",
      "writeFloatLE(2.25) => 4 0000104000000000",
      "writeFloatBE(3.141592653589793) => 4 40490fdb00000000",
      "writeFloatBE(0) => 4 8000000000000000",
      "writeFloatBE(16777217) => 4 4b80000000000000",
      "writeDoubleLE(2.718281828459045) => 8 6957148b0abf0540",
      "writeDoubleLE(-1e+308) => 8 a0c8eb85f3cce1ff",
      "writeDoubleLE(5e-324) => 8 0100000000000000",
      "writeDoubleLE(NaN) => 8 000000000000f87f",
      "writeDoubleBE(0.1) => 8 3fb999999999999a",
      "writeDoubleBE(-Infinity) => 8 fff0000000000000",
      "writeBigInt64LE(0) => 8 0000000000000000",
      "writeBigInt64LE(-1) => 8 ffffffffffffffff",
      "writeBigInt64LE(9223372036854775807) => 8 ffffffffffffff7f",
      "writeBigInt64LE(-9223372036854775808) => 8 0000000000000080",
      "writeBigInt64LE(9223372036854775808) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -(2n ** 63n) and < 2n ** 63n. Received 9_223_372_036_854_775_808n",
      "writeBigInt64LE(-9223372036854775809) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -(2n ** 63n) and < 2n ** 63n. Received -9_223_372_036_854_775_809n",
      "writeBigInt64LE(1) THROWS TypeError - Cannot mix BigInt and other types, use explicit conversions",
      "writeBigInt64LE(3) THROWS TypeError - Cannot mix BigInt and other types, use explicit conversions",
      "writeBigInt64BE(-5) => 8 fffffffffffffffb",
      "writeBigInt64BE(123456789012345678) => 8 01b69b4ba630f34e",
      "writeBigUInt64LE(0) => 8 0000000000000000",
      "writeBigUInt64LE(18446744073709551615) => 8 ffffffffffffffff",
      "writeBigUInt64LE(18446744073709551616) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0n and < 2n ** 64n. Received 18_446_744_073_709_551_616n",
      "writeBigUInt64LE(-1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0n and < 2n ** 64n. Received -1n",
      "writeBigUInt64LE(7) THROWS TypeError - Cannot mix BigInt and other types, use explicit conversions",
      "writeBigUInt64BE(4294967296) => 8 0000000100000000",
      "writeBigUInt64BE(20000000000) => 8 00000004a817c800",
      "writeInt16LE offset 1 => 3 00feff00",
      "writeInt8 default offset => 1 ff00",
      "writeDoubleLE default offset => 8 000000000000f83f",
      "writeBigInt64BE short THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS Attempt to access memory outside buffer bounds",
      "writeBigInt64BE number THROWS TypeError - Cannot mix BigInt and other types, use explicit conversions",
      "writeFloatLE short THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS Attempt to access memory outside buffer bounds",
      "writeDoubleLE offset past THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received 1",
      "readInt32LE short THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS Attempt to access memory outside buffer bounds",
      "readBigUInt64LE short THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS Attempt to access memory outside buffer bounds",
      "readDoubleBE frac THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be an integer. Received 1.5",
      "readInt8 neg THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 0. Received -1",
      "writeInt8 at end THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 1. Received 2",
      "writeInt32LE value 1.5 negative => 4",
      "writeUInt32BE 2**33 THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0 and <= 4294967295. Received 8_589_934_592",
      "writeInt32BE -(2**33) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -2147483648 and <= 2147483647. Received -8_589_934_592",
      "writeBigUInt64BE 2**70 THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0n and < 2n ** 64n. Received 1_180_591_620_717_411_303_424n",
      "writeUInt8 1e10 THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0 and <= 255. Received 10_000_000_000",
      "writeFloatBE into subarray => 00003fc000000000",
      "readInt16BE subarray => -2",
      "roundtrip => -12.375",
    ].join("\n"),
    );
  });

  test("copy and the swap methods, checked against Node 26.13", async () => {
    const program = [
      "const out = [];",
      "const t = (label, f) => {",
      "  try { const r = f(); out.push(label + \" => \" + (r instanceof Uint8Array ? r.toString(\"hex\") + \" \" + Buffer.isBuffer(r) : typeof r === \"object\" ? JSON.stringify(r) : String(r))); }",
      "  catch (e) { out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + e.message); }",
      "};",
      "const src = () => Buffer.from(\"abcdef\");",
      "t(\"copy all\", () => { const d = Buffer.alloc(8, 0x2e); const n = src().copy(d); return n + \" \" + d.toString(); });",
      "t(\"copy target start\", () => { const d = Buffer.alloc(8, 0x2e); const n = src().copy(d, 2); return n + \" \" + d.toString(); });",
      "t(\"copy source range\", () => { const d = Buffer.alloc(8, 0x2e); const n = src().copy(d, 0, 2, 4); return n + \" \" + d.toString(); });",
      "t(\"copy source end past\", () => { const d = Buffer.alloc(8, 0x2e); const n = src().copy(d, 0, 4, 100); return n + \" \" + d.toString(); });",
      "t(\"copy truncated by target\", () => { const d = Buffer.alloc(3); const n = src().copy(d); return n + \" \" + d.toString(); });",
      "t(\"copy target start past\", () => { const d = Buffer.alloc(3); return src().copy(d, 5); });",
      "t(\"copy source start past\", () => { const d = Buffer.alloc(3); return src().copy(d, 0, 9); });",
      "t(\"copy end before start\", () => { const d = Buffer.alloc(3); return src().copy(d, 0, 4, 2); });",
      "t(\"copy negative target\", () => { const d = Buffer.alloc(3); return src().copy(d, -1); });",
      "t(\"copy negative source start\", () => { const d = Buffer.alloc(3); return src().copy(d, 0, -1); });",
      "t(\"copy overlap same buffer\", () => { const b = Buffer.from(\"abcdef\"); b.copy(b, 2, 0, 4); return b.toString(); });",
      "t(\"copy overlap reverse\", () => { const b = Buffer.from(\"abcdef\"); b.copy(b, 0, 2, 6); return b.toString(); });",
      "t(\"copy not a buffer\", () => { const d = Buffer.alloc(3); return src().copy([1, 2, 3]); });",
      "t(\"copy into Uint8Array\", () => { const d = new Uint8Array(3); const n = src().copy(d); return n + \" \" + Array.from(d); });",
      "t(\"copy shares nothing\", () => { const s = Buffer.from([1, 2]); const d = Buffer.alloc(2); s.copy(d); s[0] = 9; return d[0]; });",
      "t(\"copy fractional\", () => { const d = Buffer.alloc(8); return src().copy(d, 1.9, 0.5, 2.9) + \" \" + d.toString(\"hex\"); });",
      "t(\"copy string target start\", () => { const d = Buffer.alloc(8); return src().copy(d, \"2\"); });",
      "t(\"swap16 ok\", () => Buffer.from([1, 2, 3, 4]).swap16());",
      "t(\"swap16 odd\", () => Buffer.from([1, 2, 3]).swap16());",
      "t(\"swap32 ok\", () => Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]).swap32());",
      "t(\"swap32 bad\", () => Buffer.from([1, 2]).swap32());",
      "t(\"swap64 ok\", () => Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]).swap64());",
      "t(\"swap64 bad\", () => Buffer.from([1, 2, 3, 4]).swap64());",
      "t(\"swap empty\", () => Buffer.alloc(0).swap16());",
      "t(\"swap returns same\", () => { const b = Buffer.from([1, 2]); return b.swap16() === b; });",
      "t(\"swap16 on subarray\", () => { const b = Buffer.from([9, 1, 2, 3, 4]); b.subarray(1).swap16(); return b.toString(\"hex\"); });",
      "t(\"copy inf end\", () => { const d = Buffer.alloc(8); return src().copy(d, 0, 0, Infinity); });",
      "t(\"copy NaN start\", () => { const d = Buffer.alloc(8); return src().copy(d, NaN, NaN, NaN); });",
      "t(\"copy no args\", () => src().copy());",
      "t(\"copy null target\", () => src().copy(null));",
      "t(\"copy target 1 arg string\", () => { const d = Buffer.alloc(2); return src().copy(d, \"x\", \"1\"); });",
      "t(\"copy src end > len\", () => { const d = Buffer.alloc(2); return src().copy(d, 0, 5, 99); });",
      "t(\"copy target start equal length\", () => { const d = Buffer.alloc(2); return src().copy(d, 2); });",
      "t(\"copy source start == length\", () => { const d = Buffer.alloc(2); return src().copy(d, 0, 6); });",
      "t(\"copy target too big start\", () => { const d = Buffer.alloc(2); return src().copy(d, 1e20); });",
      "t(\"copy src start big\", () => { const d = Buffer.alloc(2); return src().copy(d, 0, 1e20); });",
      "t(\"copy src neg end\", () => { const d = Buffer.alloc(2); return src().copy(d, 0, 0, -1); });",
      "t(\"copy src start 1.5 end 3\", () => { const d = Buffer.alloc(8); return src().copy(d, 0, 1.5, 3); });",
      "for (const line of out) console.log(line);",
    ];
    const result = await sandbox.execute(program.join("\n"));

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
      "copy all => 6 abcdef..",
      "copy target start => 6 ..abcdef",
      "copy source range => 2 cd......",
      "copy source end past => 2 ef......",
      "copy truncated by target => 3 abc",
      "copy target start past => 0",
      "copy source start past THROWS RangeError ERR_OUT_OF_RANGE The value of \"sourceStart\" is out of range. It must be >= 0 && <= 6. Received 9",
      "copy end before start => 0",
      "copy negative target THROWS RangeError ERR_OUT_OF_RANGE The value of \"targetStart\" is out of range. It must be >= 0. Received -1",
      "copy negative source start THROWS RangeError ERR_OUT_OF_RANGE The value of \"sourceStart\" is out of range. It must be >= 0 && <= 6. Received -1",
      "copy overlap same buffer => ababcd",
      "copy overlap reverse => cdefef",
      "copy not a buffer THROWS TypeError ERR_INVALID_ARG_TYPE The \"target\" argument must be an instance of Buffer or Uint8Array. Received an instance of Array",
      "copy into Uint8Array => 3 97,98,99",
      "copy shares nothing => 1",
      "copy fractional => 2 0061620000000000",
      "copy string target start => 6",
      "swap16 ok => 02010403 true",
      "swap16 odd THROWS RangeError ERR_INVALID_BUFFER_SIZE Buffer size must be a multiple of 16-bits",
      "swap32 ok => 0403020108070605 true",
      "swap32 bad THROWS RangeError ERR_INVALID_BUFFER_SIZE Buffer size must be a multiple of 32-bits",
      "swap64 ok => 0807060504030201 true",
      "swap64 bad THROWS RangeError ERR_INVALID_BUFFER_SIZE Buffer size must be a multiple of 64-bits",
      "swap empty =>  true",
      "swap returns same => true",
      "swap16 on subarray => 0902010403",
      "copy inf end => 0",
      "copy NaN start => 0",
      "copy no args THROWS TypeError ERR_INVALID_ARG_TYPE The \"target\" argument must be an instance of Buffer or Uint8Array. Received undefined",
      "copy null target THROWS TypeError ERR_INVALID_ARG_TYPE The \"target\" argument must be an instance of Buffer or Uint8Array. Received null",
      "copy target 1 arg string => 2",
      "copy src end > len => 1",
      "copy target start equal length => 0",
      "copy source start == length => 0",
      "copy target too big start => 0",
      "copy src start big THROWS RangeError ERR_OUT_OF_RANGE The value of \"sourceStart\" is out of range. It must be >= 0 && <= 6. Received 100_000_000_000_000_000_000",
      "copy src neg end THROWS RangeError ERR_OUT_OF_RANGE The value of \"sourceEnd\" is out of range. It must be >= 0. Received -1",
      "copy src start 1.5 end 3 => 2",
    ].join("\n"),
    );
  });

  test("the lowercase names of the unsigned reads and writes are the same functions", async () => {
    const program = [
      "const P = Buffer.prototype; const names = [\"Uint8\",\"Uint16LE\",\"Uint16BE\",\"Uint32LE\",\"Uint32BE\",\"BigUint64LE\",\"BigUint64BE\"];",
      "console.log(names.map(n => [typeof P[\"read\"+n], P[\"read\"+n] === P[\"read\"+n.replace(\"Uint\",\"UInt\")], typeof P[\"write\"+n], P[\"write\"+n] === P[\"write\"+n.replace(\"Uint\",\"UInt\")]].join(\",\")).join(\" \"));",
      "const b = Buffer.from([1,2,3,4,5,6,7,8]); b.writeUint16BE(0x1234, 0); b.writeUint32LE(0xdeadbeef, 2); b.writeBigUint64BE(5n, 0);",
      "console.log(b.readUint8(0), b.readUint16LE(0), b.readUint32BE(0), b.readBigUint64LE(0), b.readBigUint64BE(0), b.writeUint8(9, 7), b);",
    ];
    const result = await sandbox.execute(program.join("\n"));

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
      "function,true,function,true function,true,function,true function,true,function,true function,true,function,true function,true,function,true function,true,function,true function,true,function,true",
      "0 0 0 360287970189639680n 5n 8 <Buffer 00 00 00 00 00 00 00 09>",
    ].join("\n"),
    );
  });

  test("reads and writes of 1 to 6 bytes, checked against Node 26.13", async () => {
    const program = [
      "const out = [];",
      "const t = (label, f) => {",
      "  try { const r = f(); out.push(label + \" => \" + (typeof r === \"bigint\" ? r + \"n\" : String(r))); }",
      "  catch (e) { out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + e.message); }",
      "};",
      "const b = Buffer.from([0x12, 0x34, 0x56, 0x80, 0xff, 0xfe]);",
      "for (const n of [1, 2, 3, 4, 5, 6]) {",
      "  t(\"readUIntBE(0,\" + n + \")\", () => b.readUIntBE(0, n));",
      "  t(\"readUIntLE(0,\" + n + \")\", () => b.readUIntLE(0, n));",
      "  t(\"readIntBE(0,\" + n + \")\", () => b.readIntBE(0, n));",
      "  t(\"readIntLE(0,\" + n + \")\", () => b.readIntLE(0, n));",
      "}",
      "t(\"readUIntBE byteLength 0\", () => b.readUIntBE(0, 0));",
      "t(\"readUIntBE byteLength 7\", () => b.readUIntBE(0, 7));",
      "t(\"readUIntBE byteLength 1.5\", () => b.readUIntBE(0, 1.5));",
      "t(\"readUIntBE byteLength string\", () => b.readUIntBE(0, \"2\"));",
      "t(\"readUIntBE short\", () => b.readUIntBE(5, 3));",
      "t(\"readUIntBE no byteLength\", () => b.readUIntBE(0));",
      "t(\"readUIntBE offset undefined\", () => b.readUIntBE(undefined, 2));",
      "t(\"readUIntBE offset neg\", () => b.readUIntBE(-1, 2));",
      "t(\"readUIntBE offset 1.5\", () => b.readUIntBE(1.5, 2));",
      "const w = Buffer.alloc(8);",
      "for (const n of [1, 3, 6]) {",
      "  t(\"writeUIntBE(0x123456,\" + n + \")\", () => { const c = Buffer.alloc(8); const r = c.writeUIntBE(0x123456, 1, n); return r + \" \" + c.toString(\"hex\"); });",
      "  t(\"writeUIntLE(0x123456,\" + n + \")\", () => { const c = Buffer.alloc(8); const r = c.writeUIntLE(0x123456, 1, n); return r + \" \" + c.toString(\"hex\"); });",
      "  t(\"writeIntBE(-2,\" + n + \")\", () => { const c = Buffer.alloc(8); const r = c.writeIntBE(-2, 0, n); return r + \" \" + c.toString(\"hex\"); });",
      "  t(\"writeIntLE(-2,\" + n + \")\", () => { const c = Buffer.alloc(8); const r = c.writeIntLE(-2, 0, n); return r + \" \" + c.toString(\"hex\"); });",
      "}",
      "t(\"writeUIntBE too big for 3\", () => Buffer.alloc(8).writeUIntBE(0x1000000, 0, 3));",
      "t(\"writeIntBE too small for 3\", () => Buffer.alloc(8).writeIntBE(-0x800001, 0, 3));",
      "t(\"writeIntBE too big for 3\", () => Buffer.alloc(8).writeIntBE(0x800000, 0, 3));",
      "t(\"writeUIntBE 6 max\", () => { const c = Buffer.alloc(6); c.writeUIntBE(2 ** 48 - 1, 0, 6); return c.toString(\"hex\"); });",
      "t(\"writeUIntBE 6 over\", () => Buffer.alloc(6).writeUIntBE(2 ** 48, 0, 6));",
      "t(\"writeIntLE 5 neg\", () => { const c = Buffer.alloc(5); c.writeIntLE(-(2 ** 39), 0, 5); return c.toString(\"hex\"); });",
      "t(\"writeUIntBE offset\", () => Buffer.alloc(2).writeUIntBE(1, 2, 1));",
      "t(\"writeUIntBE short\", () => Buffer.alloc(2).writeUIntBE(1, 0, 3));",
      "t(\"writeUIntBE nan\", () => { const c = Buffer.alloc(3); c.writeUIntBE(NaN, 0, 3); return c.toString(\"hex\"); });",
      "t(\"writeUIntBE default offset\", () => { const c = Buffer.alloc(3); return c.writeUIntBE(0x0102, undefined, 2) + \" \" + c.toString(\"hex\"); });",
      "t(\"writeUIntBE missing bl\", () => Buffer.alloc(3).writeUIntBE(1, 0));",
      "t(\"readUintLE alias\", () => Buffer.from([1,2]).readUintLE(0, 2));",
      "t(\"writeUintBE alias\", () => { const c = Buffer.alloc(2); c.writeUintBE(258, 0, 2); return c.toString(\"hex\"); });",
      "t(\"writeIntLE return\", () => Buffer.alloc(4).writeIntLE(5, 0, 2));",
      "for (let i = 0; i < out.length; i += 2) console.log(out.slice(i, i + 2).join(\"\\n\"));",
    ];
    const result = await sandbox.execute(program.join("\n"));

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
      "readUIntBE(0,1) => 18",
      "readUIntLE(0,1) => 18",
      "readIntBE(0,1) => 18",
      "readIntLE(0,1) => 18",
      "readUIntBE(0,2) => 4660",
      "readUIntLE(0,2) => 13330",
      "readIntBE(0,2) => 4660",
      "readIntLE(0,2) => 13330",
      "readUIntBE(0,3) => 1193046",
      "readUIntLE(0,3) => 5649426",
      "readIntBE(0,3) => 1193046",
      "readIntLE(0,3) => 5649426",
      "readUIntBE(0,4) => 305419904",
      "readUIntLE(0,4) => 2153133074",
      "readIntBE(0,4) => 305419904",
      "readIntLE(0,4) => -2141834222",
      "readUIntBE(0,5) => 78187495679",
      "readUIntLE(0,5) => 1097369793554",
      "readIntBE(0,5) => 78187495679",
      "readIntLE(0,5) => -2141834222",
      "readUIntBE(0,6) => 20015998894078",
      "readUIntLE(0,6) => 280373323248658",
      "readIntBE(0,6) => 20015998894078",
      "readIntLE(0,6) => -1101653461998",
      "readUIntBE byteLength 0 THROWS RangeError ERR_OUT_OF_RANGE The value of \"byteLength\" is out of range. It must be >= 1 and <= 6. Received 0",
      "readUIntBE byteLength 7 THROWS RangeError ERR_OUT_OF_RANGE The value of \"byteLength\" is out of range. It must be >= 1 and <= 6. Received 7",
      "readUIntBE byteLength 1.5 THROWS RangeError ERR_OUT_OF_RANGE The value of \"byteLength\" is out of range. It must be an integer. Received 1.5",
      "readUIntBE byteLength string THROWS TypeError ERR_INVALID_ARG_TYPE The \"byteLength\" argument must be of type number. Received type string ('2')",
      "readUIntBE short THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 3. Received 5",
      "readUIntBE no byteLength THROWS TypeError ERR_INVALID_ARG_TYPE The \"byteLength\" argument must be of type number. Received undefined",
      "readUIntBE offset undefined THROWS TypeError ERR_INVALID_ARG_TYPE The \"offset\" argument must be of type number. Received undefined",
      "readUIntBE offset neg THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 4. Received -1",
      "readUIntBE offset 1.5 THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be an integer. Received 1.5",
      "writeUIntBE(0x123456,1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0 and <= 255. Received 1193046",
      "writeUIntLE(0x123456,1) THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0 and <= 255. Received 1193046",
      "writeIntBE(-2,1) => 1 fe00000000000000",
      "writeIntLE(-2,1) => 1 fe00000000000000",
      "writeUIntBE(0x123456,3) => 4 0012345600000000",
      "writeUIntLE(0x123456,3) => 4 0056341200000000",
      "writeIntBE(-2,3) => 3 fffffe0000000000",
      "writeIntLE(-2,3) => 3 feffff0000000000",
      "writeUIntBE(0x123456,6) => 7 0000000012345600",
      "writeUIntLE(0x123456,6) => 7 0056341200000000",
      "writeIntBE(-2,6) => 6 fffffffffffe0000",
      "writeIntLE(-2,6) => 6 feffffffffff0000",
      "writeUIntBE too big for 3 THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0 and <= 16777215. Received 16777216",
      "writeIntBE too small for 3 THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -8388608 and <= 8388607. Received -8388609",
      "writeIntBE too big for 3 THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= -8388608 and <= 8388607. Received 8388608",
      "writeUIntBE 6 max => ffffffffffff",
      "writeUIntBE 6 over THROWS RangeError ERR_OUT_OF_RANGE The value of \"value\" is out of range. It must be >= 0 and < 2 ** 48. Received 281_474_976_710_656",
      "writeIntLE 5 neg => 0000000080",
      "writeUIntBE offset THROWS RangeError ERR_OUT_OF_RANGE The value of \"offset\" is out of range. It must be >= 0 and <= 1. Received 2",
      "writeUIntBE short THROWS RangeError ERR_BUFFER_OUT_OF_BOUNDS Attempt to access memory outside buffer bounds",
      "writeUIntBE nan => 000000",
      "writeUIntBE default offset THROWS TypeError ERR_INVALID_ARG_TYPE The \"offset\" argument must be of type number. Received undefined",
      "writeUIntBE missing bl THROWS TypeError ERR_INVALID_ARG_TYPE The \"byteLength\" argument must be of type number. Received undefined",
      "readUintLE alias => 513",
      "writeUintBE alias => 0102",
      "writeIntLE return => 2",
    ].join("\n"),
    );
  });

  test("lastIndexOf searches backwards from the offset, as Node does", async () => {
    const program = [
      "const out = []; const t = (label, f) => { try { out.push(label + \" => \" + String(f())); } catch (e) { out.push(label + \" THROWS \" + e.name + \" \" + (e.code ?? \"-\") + \" \" + e.message); } };",
      "const b = Buffer.from(\"abcabcab\");",
      "t(\"default\", () => b.lastIndexOf(\"ab\"));",
      "t(\"offset 4\", () => b.lastIndexOf(\"ab\", 4));",
      "t(\"offset 3\", () => b.lastIndexOf(\"ab\", 3));",
      "t(\"offset 2\", () => b.lastIndexOf(\"ab\", 2));",
      "t(\"offset 1\", () => b.lastIndexOf(\"ab\", 1));",
      "t(\"offset 0\", () => b.lastIndexOf(\"a\", 0));",
      "t(\"offset -1\", () => b.lastIndexOf(\"ab\", -1));",
      "t(\"offset -3\", () => b.lastIndexOf(\"ab\", -3));",
      "t(\"offset -100\", () => b.lastIndexOf(\"a\", -100));",
      "t(\"offset 100\", () => b.lastIndexOf(\"a\", 100));",
      "t(\"offset NaN\", () => b.lastIndexOf(\"a\", NaN));",
      "t(\"offset string enc\", () => b.lastIndexOf(\"a\", \"utf8\"));",
      "t(\"hex\", () => Buffer.from(\"00ff00ff\", \"hex\").lastIndexOf(\"ff\", undefined, \"hex\"));",
      "t(\"number\", () => b.lastIndexOf(97));",
      "t(\"number 256+97\", () => b.lastIndexOf(353));",
      "t(\"buffer needle\", () => b.lastIndexOf(Buffer.from(\"ca\")));",
      "t(\"empty string\", () => b.lastIndexOf(\"\"));",
      "t(\"empty string offset\", () => b.lastIndexOf(\"\", 3));",
      "t(\"empty buffer\", () => b.lastIndexOf(Buffer.alloc(0), 5));",
      "t(\"not found\", () => b.lastIndexOf(\"zz\"));",
      "t(\"needle longer\", () => Buffer.from(\"ab\").lastIndexOf(\"abc\"));",
      "t(\"bad type\", () => b.lastIndexOf({}));",
      "t(\"bad enc\", () => b.lastIndexOf(\"a\", 0, \"nope\"));",
      "t(\"offset 1.9\", () => b.lastIndexOf(\"a\", 5.9));",
      "t(\"empty buf empty needle\", () => Buffer.alloc(0).lastIndexOf(\"\"));",
      "t(\"empty buf needle\", () => Buffer.alloc(0).lastIndexOf(\"a\"));",
      "t(\"overlap aa\", () => Buffer.from(\"aaaa\").lastIndexOf(\"aa\"));",
      "t(\"overlap aa offset 1\", () => Buffer.from(\"aaaa\").lastIndexOf(\"aa\", 1));",
      "t(\"utf16 needle\", () => Buffer.from(\"héhé\").lastIndexOf(\"é\"));",
      "t(\"empty neg beyond\", () => Buffer.from(\"ab\").lastIndexOf(\"\", -5));",
      "t(\"empty neg -1\", () => Buffer.from(\"ab\").lastIndexOf(\"\", -1));",
      "t(\"empty neg -2\", () => Buffer.from(\"ab\").lastIndexOf(\"\", -2));",
      "t(\"neg fraction\", () => b.lastIndexOf(\"a\", -1.5));",
      "t(\"infinity\", () => b.lastIndexOf(\"a\", Infinity));",
      "t(\"neg infinity\", () => b.lastIndexOf(\"a\", -Infinity));",
      "t(\"null offset\", () => b.lastIndexOf(\"a\", null));",
      "t(\"string number offset\", () => b.lastIndexOf(\"a\", \"3\"));",
      "t(\"bool offset\", () => b.lastIndexOf(\"a\", false));",
      "t(\"uint8 needle\", () => b.lastIndexOf(new Uint8Array([97, 98])));",
      "t(\"empty buf empty\", () => Buffer.alloc(0).lastIndexOf(\"\", -1));",
      "t(\"empty buf number\", () => Buffer.alloc(0).lastIndexOf(1));",
      "t(\"big offset with needle longer\", () => Buffer.from(\"abc\").lastIndexOf(\"bc\", 50));",
      "t(\"hex odd\", () => Buffer.from(\"00ff\").lastIndexOf(\"f\", undefined, \"hex\"));",
      "t(\"latin1\", () => Buffer.from(\"aé\").lastIndexOf(\"é\", undefined, \"latin1\"));",
      "t(\"encoding name uppercase\", () => Buffer.from(\"abab\").lastIndexOf(\"ab\", \"UTF8\"));",
      "t(\"encoding bad with offset\", () => Buffer.from(\"abab\").lastIndexOf(\"ab\", 2, \"bad\"));",
      "for (const line of out) console.log(line);",
    ];
    const result = await sandbox.execute(program.join("\n"));

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
      "default => 6",
      "offset 4 => 3",
      "offset 3 => 3",
      "offset 2 => 0",
      "offset 1 => 0",
      "offset 0 => 0",
      "offset -1 => 6",
      "offset -3 => 3",
      "offset -100 => -1",
      "offset 100 => 6",
      "offset NaN => 6",
      "offset string enc => 6",
      "hex => 3",
      "number => 6",
      "number 256+97 => 6",
      "buffer needle => 5",
      "empty string => 8",
      "empty string offset => 3",
      "empty buffer => 5",
      "not found => -1",
      "needle longer => -1",
      "bad type THROWS TypeError ERR_INVALID_ARG_TYPE The \"value\" argument must be one of type number or string or an instance of Buffer or Uint8Array. Received an instance of Object",
      "bad enc THROWS TypeError ERR_UNKNOWN_ENCODING Unknown encoding: nope",
      "offset 1.9 => 3",
      "empty buf empty needle => 0",
      "empty buf needle => -1",
      "overlap aa => 2",
      "overlap aa offset 1 => 1",
      "utf16 needle => 4",
      "empty neg beyond => 0",
      "empty neg -1 => 1",
      "empty neg -2 => 0",
      "neg fraction => 6",
      "infinity => 6",
      "neg infinity => -1",
      "null offset => 0",
      "string number offset THROWS TypeError ERR_UNKNOWN_ENCODING Unknown encoding: 3",
      "bool offset => 0",
      "uint8 needle => 6",
      "empty buf empty => 0",
      "empty buf number => -1",
      "big offset with needle longer => 1",
      "hex odd => 4",
      "latin1 => -1",
      "encoding name uppercase => 2",
      "encoding bad with offset THROWS TypeError ERR_UNKNOWN_ENCODING Unknown encoding: bad",
    ].join("\n"),
    );
  });
});

describe("Buffer integers of 5 and 6 bytes with a fraction, checked against Node 26.13", () => {
  test("a negative fraction floors the high bytes and truncates the low 32 bits", async () => {
    const result = await sandbox.execute(`
      const out = [];
      const cases = [
        ["writeIntBE", -0.5, 5], ["writeIntLE", -0.5, 5], ["writeIntBE", -0.5, 6], ["writeIntLE", -0.5, 6],
        ["writeIntBE", -1.5, 5], ["writeIntLE", -1.5, 6], ["writeIntBE", -2.7, 4], ["writeIntBE", -0.5, 4],
        ["writeIntBE", -0.5, 3], ["writeIntBE", -0.5, 2], ["writeIntBE", -1.5, 1], ["writeUIntBE", 0.5, 6],
        ["writeIntBE", -40.5, 6], ["writeIntLE", -(2 ** 39) + 0.5, 5], ["writeIntBE", 2 ** 39 - 1.5, 5],
        ["writeIntLE", -(2 ** 47) + 0.25, 6], ["writeIntBE", NaN, 5],
      ];
      for (const [method, value, length] of cases) {
        const b = Buffer.alloc(8, 0xaa);
        b[method](value, 0, length);
        out.push(method + "(" + value + ",0," + length + ") => " + b.toString("hex"));
      }
      console.log(out.join("\\n"));
    `);

    expect(result.logs[0].split("\n")).toEqual([
      "writeIntBE(-0.5,0,5) => ff00000000aaaaaa",
      "writeIntLE(-0.5,0,5) => 00000000ffaaaaaa",
      "writeIntBE(-0.5,0,6) => ffff00000000aaaa",
      "writeIntLE(-0.5,0,6) => 00000000ffffaaaa",
      "writeIntBE(-1.5,0,5) => ffffffffffaaaaaa",
      "writeIntLE(-1.5,0,6) => ffffffffffffaaaa",
      "writeIntBE(-2.7,0,4) => fffffffeaaaaaaaa",
      "writeIntBE(-0.5,0,4) => 00000000aaaaaaaa",
      "writeIntBE(-0.5,0,3) => 000000aaaaaaaaaa",
      "writeIntBE(-0.5,0,2) => 0000aaaaaaaaaaaa",
      "writeIntBE(-1.5,0,1) => ffaaaaaaaaaaaaaa",
      "writeUIntBE(0.5,0,6) => 000000000000aaaa",
      "writeIntBE(-40.5,0,6) => ffffffffffd8aaaa",
      "writeIntLE(-549755813887.5,0,5) => 0100000080aaaaaa",
      "writeIntBE(549755813886.5,0,5) => 7ffffffffeaaaaaa",
      "writeIntLE(-140737488355327.75,0,6) => 010000000080aaaa",
      "writeIntBE(NaN,0,5) => 0000000000aaaaaa",
    ]);
  });
});

describe("Buffer.alloc with a fill, checked against Node 26.13", () => {
  test("refuses a string fill that encodes to nothing, as fill does", async () => {
    const result = await sandbox.execute(`const t = (label, f) => {
  try { console.log(label, f()) } catch (e) { console.log(label, "THROWS", e.name, e.code, e.message) }
};
t("zz hex", () => Buffer.alloc(3, "zz", "hex"));
t("empty hex", () => Buffer.alloc(3, "", "hex"));
t("6162 hex", () => Buffer.alloc(4, "6162", "hex"));
t("size 0 zz hex", () => Buffer.alloc(0, "zz", "hex"));
t("size 0 bogus", () => Buffer.alloc(0, "x", "bogus"));
t("size 3 bogus", () => Buffer.alloc(3, "x", "bogus"));
t("ab", () => Buffer.alloc(5, "ab"));
t("number", () => Buffer.alloc(4, 0x101));
t("null", () => Buffer.alloc(2, null));`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
        "zz hex THROWS TypeError ERR_INVALID_ARG_VALUE The argument 'value' is invalid. Received 'zz'",
        "empty hex <Buffer 00 00 00>",
        "6162 hex <Buffer 61 62 61 62>",
        "size 0 zz hex <Buffer >",
        "size 0 bogus <Buffer >",
        "size 3 bogus THROWS TypeError ERR_UNKNOWN_ENCODING Unknown encoding: bogus",
        "ab <Buffer 61 62 61 62 61>",
        "number <Buffer 01 01 01 01>",
        "null <Buffer 00 00>",
      ].join("\n"),
    );
  });
});

describe("Buffer.concat of an empty list, checked against Node 26.13", () => {
  test("is empty whatever length it is given", async () => {
    const result = await sandbox.execute(`const t = (label, f) => {
  try { console.log(label, f()) } catch (e) { console.log(label, "THROWS", e.name, e.code, e.message) }
};
t("no length", () => Buffer.concat([]));
t("length 3", () => Buffer.concat([], 3));
t("length -1", () => Buffer.concat([], -1));
t("length text", () => Buffer.concat([], "x"));
t("one item length 3", () => Buffer.concat([Buffer.from("a")], 3));`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
        "no length <Buffer >",
        "length 3 <Buffer >",
        "length -1 <Buffer >",
        "length text <Buffer >",
        "one item length 3 <Buffer 61 00 00>",
      ].join("\n"),
    );
  });
});

describe("Buffer.prototype.toLocaleString, checked against Node 26.13", () => {
  test("reads the buffer as toString does", async () => {
    const result = await sandbox.execute(`console.log([
  Buffer.from("ab").toLocaleString(),
  Buffer.from("ab").toLocaleString("hex"),
  Buffer.from("abc").toLocaleString(undefined, 1),
  Buffer.from("").toLocaleString(),
  Buffer.prototype.toLocaleString.length,
].join(" | "));
try { Buffer.from("ab").toLocaleString("bogus") } catch (e) { console.log(e.name, e.code, e.message) }
console.log([1, 2].toLocaleString(), \`\${Buffer.from("ab")}\`);`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
        "ab | 6162 | bc |  | 3",
        "TypeError ERR_UNKNOWN_ENCODING Unknown encoding: bogus",
        "1,2 ab",
      ].join("\n"),
    );
  });
});

describe("Buffer.from an object, checked against Node 26.13", () => {
  test("reads a String object and a valueOf result, and the form toJSON writes", async () => {
    const result = await sandbox.execute(`const t = (label, f) => {
  try { console.log(label, f()) } catch (e) { console.log(label, "THROWS", e.name, e.code, e.message) }
};
t("valueOf", () => Buffer.from({ valueOf() { return "ab" } }));
t("type data", () => Buffer.from({ type: "Buffer", data: [1, 2] }));
t("String object", () => Buffer.from(new String("xy")));
t("String object hex", () => Buffer.from(new String("6162"), "hex"));
t("toJSON round trip", () => Buffer.from(JSON.parse(JSON.stringify(Buffer.from("hi")))));
t("type data wrap", () => Buffer.from({ type: "Buffer", data: [257, -1, 3.9] }));
t("type without data", () => Buffer.from({ type: "Buffer" }));
t("type data not array", () => Buffer.from({ type: "Buffer", data: "ab" }));
t("Number object", () => Buffer.from(new Number(5)));
t("valueOf object", () => Buffer.from({ valueOf() { return [1, 2] } }));
t("valueOf null", () => Buffer.from({ valueOf() { return null } }));
t("valueOf same", () => Buffer.from({ length: 1, 0: 9, valueOf() { return this } }));
t("Uint8 valueOf", () => Buffer.from(new Uint8Array([4, 5])));
t("plain object", () => Buffer.from({ a: 1 }));
t("valueOf string hex odd", () => Buffer.from({ valueOf() { return "6" } }, "hex"));`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(
      [
        "valueOf <Buffer 61 62>",
        "type data <Buffer 01 02>",
        "String object <Buffer 78 79>",
        "String object hex <Buffer 61 62>",
        "toJSON round trip <Buffer 68 69>",
        "type data wrap <Buffer 01 ff 03>",
        "type without data THROWS TypeError ERR_INVALID_ARG_TYPE The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received an instance of Object",
        "type data not array THROWS TypeError ERR_INVALID_ARG_TYPE The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received an instance of Object",
        "Number object THROWS TypeError ERR_INVALID_ARG_TYPE The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received an instance of Number",
        "valueOf object <Buffer 01 02>",
        "valueOf null THROWS TypeError ERR_INVALID_ARG_TYPE The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received an instance of Object",
        "valueOf same <Buffer 09>",
        "Uint8 valueOf <Buffer 04 05>",
        "plain object THROWS TypeError ERR_INVALID_ARG_TYPE The first argument must be of type string or an instance of Buffer, ArrayBuffer, or Array or an Array-like Object. Received an instance of Object",
        "valueOf string hex odd <Buffer >",
      ].join("\n"),
    );
  });
});

describe("Buffer fill and compare positions, checked against Node 26.13", () => {
  test("refuse a position that is not a whole number in range, and a string position for a number", async () => {
    const result = await sandbox.execute(`const t = (label, f) => { try { console.log(label, f()) } catch (e) { console.log(label, "THROWS", e.name, e.code, e.message) } };
const a = Buffer.from("abc"), b = Buffer.from("abc");
t("cmp ts -1", () => a.compare(b, -1));
t("cmp te 5", () => a.compare(b, 0, 5));
t("cmp ss -1", () => a.compare(b, 0, 3, -1));
t("cmp se 9", () => a.compare(b, 0, 3, 0, 9));
t("cmp ts 1.5", () => a.compare(b, 1.5));
t("cmp te 3 ok", () => a.compare(b, 0, 3));
t("cmp ss>se", () => a.compare(b, 0, 3, 2, 1));
t("cmp ts>te", () => a.compare(b, 2, 1));
t("fill neg off", () => Buffer.alloc(4).fill("a", -1));
t("fill end 9", () => Buffer.alloc(4).fill("a", 0, 9));
t("fill end -1", () => Buffer.alloc(4).fill("a", 0, -1));
t("fill off 1.5", () => Buffer.alloc(4).fill("a", 1.5));
t("fill off 9", () => Buffer.alloc(4).fill("a", 9));
t("fill off NaN", () => Buffer.alloc(4).fill("a", NaN));
t("fill num neg off", () => Buffer.alloc(4).fill(1, -2));
t("fill off '1'", () => Buffer.alloc(4).fill(1, "1"));
t("fill end 1e20", () => Buffer.alloc(4).fill(1, 0, 1e20));
t("num hex", () => Buffer.alloc(3).fill(1, "hex"));
t("str hex", () => Buffer.alloc(3).fill("ab", "hex"));
t("str bogus", () => Buffer.alloc(3).fill("ab", "bogus"));
t("num bogus", () => Buffer.alloc(3).fill(1, "bogus"));
t("num 1 end hex", () => Buffer.alloc(3).fill(1, 0, "hex"));
t("str 1 end hex", () => Buffer.alloc(3).fill("ab", 1, "hex"));
t("num 0 enc hex", () => Buffer.alloc(3).fill(1, 0, 2, "hex"));
t("num off 1 end", () => Buffer.alloc(3).fill(1, 1, undefined));
t("str off 1 enc", () => Buffer.alloc(3).fill("a", 1, "utf8"));
t("str off 1 enc bogus", () => Buffer.alloc(3).fill("a", 1, "bogus"));`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(`cmp ts -1 THROWS RangeError ERR_OUT_OF_RANGE The value of "targetStart" is out of range. It must be >= 0 && <= 9007199254740991. Received -1
cmp te 5 THROWS RangeError ERR_OUT_OF_RANGE The value of "targetEnd" is out of range. It must be >= 0 && <= 3. Received 5
cmp ss -1 THROWS RangeError ERR_OUT_OF_RANGE The value of "sourceStart" is out of range. It must be >= 0 && <= 9007199254740991. Received -1
cmp se 9 THROWS RangeError ERR_OUT_OF_RANGE The value of "sourceEnd" is out of range. It must be >= 0 && <= 3. Received 9
cmp ts 1.5 THROWS RangeError ERR_OUT_OF_RANGE The value of "targetStart" is out of range. It must be an integer. Received 1.5
cmp te 3 ok 0
cmp ss>se -1
cmp ts>te 1
fill neg off THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 && <= 9007199254740991. Received -1
fill end 9 THROWS RangeError ERR_OUT_OF_RANGE The value of "end" is out of range. It must be >= 0 && <= 4. Received 9
fill end -1 THROWS RangeError ERR_OUT_OF_RANGE The value of "end" is out of range. It must be >= 0 && <= 4. Received -1
fill off 1.5 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be an integer. Received 1.5
fill off 9 <Buffer 00 00 00 00>
fill off NaN THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be an integer. Received NaN
fill num neg off THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 && <= 9007199254740991. Received -2
fill off '1' THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type string ('1')
fill end 1e20 THROWS RangeError ERR_OUT_OF_RANGE The value of "end" is out of range. It must be >= 0 && <= 4. Received 100_000_000_000_000_000_000
num hex THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type string ('hex')
str hex <Buffer ab ab ab>
str bogus THROWS TypeError ERR_UNKNOWN_ENCODING Unknown encoding: bogus
num bogus THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type string ('bogus')
num 1 end hex THROWS TypeError ERR_INVALID_ARG_TYPE The "end" argument must be of type number. Received type string ('hex')
str 1 end hex <Buffer 00 ab ab>
num 0 enc hex <Buffer 01 01 00>
num off 1 end <Buffer 00 01 01>
str off 1 enc <Buffer 00 61 61>
str off 1 enc bogus THROWS TypeError ERR_UNKNOWN_ENCODING Unknown encoding: bogus`);
  });
});

describe("Buffer range errors show their values as Node does, checked against Node 26.13", () => {
  test("groups the digits of a large value, and names a bigint with its n", async () => {
    const result = await sandbox.execute(`const t = (l, f) => { try { console.log(l, f()) } catch (e) { console.log(l, "THROWS", e.name, e.code, e.message) } };
t("bigint offset", () => Buffer.from([7, 8]).readUInt8(1n));
t("big bigint offset", () => Buffer.from([7, 8]).readUInt8(2n ** 40n));
t("neg bigint", () => Buffer.from([7, 8]).readUInt8(-5n));
t("read 1e10", () => Buffer.from([7, 8]).readUInt8(1e10));
t("read -1e10", () => Buffer.from([7, 8]).readUInt8(-1e10));
t("read 2**33 int", () => Buffer.from([7, 8]).readUInt8(2 ** 33));
t("read 1.5e10", () => Buffer.from([7, 8]).readUInt8(1.5e10));
t("alloc 2**53", () => Buffer.alloc(2 ** 53));
t("alloc -2**40", () => Buffer.alloc(-(2 ** 40)));
t("write off 1e10", () => Buffer.alloc(3).write("ab", 1e10));
t("write off 1.5e10", () => Buffer.alloc(3).write("ab", 1.5e10));
t("write offset 1.5", () => Buffer.alloc(3).write("ab", 1.5));
t("writeUInt8 1e10 value", () => Buffer.alloc(3).writeUInt8(1e10));
t("writeUInt8 neg", () => Buffer.alloc(3).writeUInt8(-1));
t("writeUIntBE len", () => Buffer.alloc(3).writeUIntBE(1, 0, 7));
t("writeUIntBE value 2**40", () => Buffer.alloc(3).writeUIntBE(2 ** 40, 0, 3));
t("fill off 1e10", () => Buffer.alloc(3).fill(1, 1e10));
t("fill end 1e10", () => Buffer.alloc(3).fill(1, 0, 1e10));
t("compare -2**40", () => Buffer.alloc(3).compare(Buffer.alloc(1), -(2 ** 40)));
t("symbol", () => Buffer.alloc(3).readUInt8(Symbol("q")));
t("string 1", () => Buffer.alloc(3).readUInt8("1"));`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(`bigint offset THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type bigint (1n)
big bigint offset THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type bigint (1099511627776n)
neg bigint THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type bigint (-5n)
read 1e10 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 and <= 1. Received 10_000_000_000
read -1e10 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 and <= 1. Received -10_000_000_000
read 2**33 int THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 and <= 1. Received 8_589_934_592
read 1.5e10 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 and <= 1. Received 15_000_000_000
alloc 2**53 THROWS RangeError ERR_OUT_OF_RANGE The value of "size" is out of range. It must be >= 0 && <= 9007199254740991. Received 9_007_199_254_740_992
alloc -2**40 THROWS RangeError ERR_OUT_OF_RANGE The value of "size" is out of range. It must be >= 0 && <= 9007199254740991. Received -1_099_511_627_776
write off 1e10 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 && <= 3. Received 10_000_000_000
write off 1.5e10 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be >= 0 && <= 3. Received 15_000_000_000
write offset 1.5 THROWS RangeError ERR_OUT_OF_RANGE The value of "offset" is out of range. It must be an integer. Received 1.5
writeUInt8 1e10 value THROWS RangeError ERR_OUT_OF_RANGE The value of "value" is out of range. It must be >= 0 and <= 255. Received 10_000_000_000
writeUInt8 neg THROWS RangeError ERR_OUT_OF_RANGE The value of "value" is out of range. It must be >= 0 and <= 255. Received -1
writeUIntBE len THROWS RangeError ERR_OUT_OF_RANGE The value of "byteLength" is out of range. It must be >= 1 and <= 6. Received 7
writeUIntBE value 2**40 THROWS RangeError ERR_OUT_OF_RANGE The value of "value" is out of range. It must be >= 0 and <= 16777215. Received 1_099_511_627_776
fill off 1e10 <Buffer 00 00 00>
fill end 1e10 THROWS RangeError ERR_OUT_OF_RANGE The value of "end" is out of range. It must be >= 0 && <= 3. Received 10_000_000_000
compare -2**40 THROWS RangeError ERR_OUT_OF_RANGE The value of "targetStart" is out of range. It must be >= 0 && <= 9007199254740991. Received -1_099_511_627_776
symbol THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type symbol (Symbol(q))
string 1 THROWS TypeError ERR_INVALID_ARG_TYPE The "offset" argument must be of type number. Received type string ('1')`);
  });
});

describe("Buffer.concat length, checked against Node 26.13", () => {
  test("takes a whole number of bytes and refuses anything else as Node does", async () => {
    const result = await sandbox.execute(`const t = (l, f) => { try { console.log(l, f()) } catch (e) { console.log(l, "THROWS", e.name, e.code, e.message) } };
t("concat len str", () => Buffer.concat([Buffer.alloc(1)], "2"));
t("concat len neg", () => Buffer.concat([Buffer.from("ab")], -1));
t("concat len 1.5", () => Buffer.concat([Buffer.from("ab")], 1.5));
t("concat len 0", () => Buffer.concat([Buffer.from("ab")], 0));
t("concat len 4", () => Buffer.concat([Buffer.from("ab")], 4));
t("concat len NaN", () => Buffer.concat([Buffer.from("ab")], NaN));
t("concat len null", () => Buffer.concat([Buffer.from("ab")], null));
t("concat len 2**53", () => Buffer.concat([Buffer.from("ab")], 2 ** 53));
t("concat len undefined", () => Buffer.concat([Buffer.from("ab")], undefined));`);

    expect(result.ok ? result.logs.join("\n") : result.error).toBe(`concat len str THROWS TypeError ERR_INVALID_ARG_TYPE The "length" argument must be of type number. Received type string ('2')
concat len neg THROWS RangeError ERR_OUT_OF_RANGE The value of "length" is out of range. It must be >= 0 && <= 9007199254740991. Received -1
concat len 1.5 THROWS RangeError ERR_OUT_OF_RANGE The value of "length" is out of range. It must be an integer. Received 1.5
concat len 0 <Buffer >
concat len 4 <Buffer 61 62 00 00>
concat len NaN THROWS RangeError ERR_OUT_OF_RANGE The value of "length" is out of range. It must be an integer. Received NaN
concat len null THROWS TypeError ERR_INVALID_ARG_TYPE The "length" argument must be of type number. Received null
concat len 2**53 THROWS RangeError ERR_OUT_OF_RANGE The value of "length" is out of range. It must be >= 0 && <= 9007199254740991. Received 9_007_199_254_740_992
concat len undefined <Buffer 61 62>`);
  });
});

describe("Buffer text in base64 or hex with characters above one byte, checked against Node 26.13", () => {
  test("reads each character as its low byte", async () => {
    const result = await sandbox.execute(`
      const out = [];
      for (const [text, encoding] of [["QUJD\\u{1F600}QUJD", "base64"], ["QUJD\\u00e9\\u20acQUJD", "base64"], ["\\u0141\\u0142\\u0143\\u0144", "base64"], ["\\u4141\\u4242", "base64"], ["\\u0141\\u0142\\u0143\\u0144", "hex"], ["41\\u0132", "hex"], ["4142\\u00e943", "hex"]]) {
        out.push(Buffer.from(text, encoding).toString("hex"));
      }
      return out.join("|");
    `);

    expect(result.ok ? result.result : result.error).toBe("414243|414243414243|001083|00|abcd|41|4142");
  });

  test("has the pool size and allocUnsafeSlow", async () => {
    const result = await sandbox.execute(`const slow = Buffer.allocUnsafeSlow(3); console.log(Buffer.poolSize, slow.length, slow instanceof Buffer, Buffer.allocUnsafeSlow(0).length)`);

    expect(result.logs).toEqual(["65536 3 true 0"]);
  });

  test("copyBytesFrom copies the bytes of the elements asked for", async () => {
    const result = await sandbox.execute(`const u16 = new Uint16Array([1, 2, 3, 4]); const b = Buffer.copyBytesFrom(u16, 1, 2); b[0] = 99; console.log(b.toString("hex"), u16[1], Buffer.copyBytesFrom(u16, 9).length); try { Buffer.copyBytesFrom([1]); } catch (e) { console.log(e.code); }`);

    expect(result.logs).toEqual(["63000300 2 0", "ERR_INVALID_ARG_TYPE"]);
  });
});
