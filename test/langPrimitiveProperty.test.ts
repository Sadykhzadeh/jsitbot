import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });

async function failure(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? `ok: ${result.result}` : result.error;
}

// The wording is the one Node 26.13 gives for the same script.
describe("a property set on a number, boolean or bigint literal in strict code", () => {
  test("names the property, the type and the value", async () => {
    expect(await failure(`"use strict";\n(1).x = 1;`)).toBe("TypeError: Cannot create property 'x' on number '1'");
    expect(await failure(`"use strict";\n(1.50).foo = 1;`)).toBe("TypeError: Cannot create property 'foo' on number '1.5'");
    expect(await failure(`"use strict";\n(0x10).x = 1;`)).toBe("TypeError: Cannot create property 'x' on number '16'");
    expect(await failure(`"use strict";\n(-1).x = 1;`)).toBe("TypeError: Cannot create property 'x' on number '-1'");
    expect(await failure(`"use strict";\ntrue.x = 1;`)).toBe("TypeError: Cannot create property 'x' on boolean 'true'");
    expect(await failure(`"use strict";\n(false).x = 1;`)).toBe("TypeError: Cannot create property 'x' on boolean 'false'");
    expect(await failure(`"use strict";\n(0x1fn).x = 1;`)).toBe("TypeError: Cannot create property 'x' on bigint '31'");
  }, 30_000);
});

// Each row is a program and the message Node 26.15 has for it.
const PRIMITIVES: Array<[string, string]> = [
  [`"use strict"; const n = 5;\nn.x = 1;`, "Cannot create property 'x' on number '5'"],
  [`"use strict"; (1).x = (2).y = 3;`, "Cannot create property 'y' on number '2'"],
  [`"use strict"; "abc".x = 1`, "Cannot create property 'x' on string 'abc'"],
  [`"use strict"; const user = { name: "Ann" };\nuser.name.first = user.name`, "Cannot create property 'first' on string 'Ann'"],
  [`"use strict"; const s = "abc";\ns[5] = "x"`, "Cannot create property '5' on string 'abc'"],
  [`"use strict"; const s = "abc";\ns[0] = "x"`, "Cannot assign to read only property '0' of string 'abc'"],
];

describe("a property set on any value that is no object, in strict code", () => {
  for (const [code, message] of PRIMITIVES) {
    test(code, async () => {
      expect(await failure(code)).toBe(`TypeError: ${message}`);
    });
  }
});

test("keeps the engine's text for a value the program does not show", async () => {
  expect(await failure(`"use strict"; const f = (v) => { v.x = 1 };\nf([5].at(0))`)).toBe("TypeError: not an object");
});
