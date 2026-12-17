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

  test("keeps the engine's text where the line does not give the value alone", async () => {
    expect(await failure(`"use strict";\nconst n = 5;\nn.x = 1;`)).toBe("TypeError: not an object");
    expect(await failure(`"use strict";\n(1).x = (2).y = 3;`)).toBe("TypeError: not an object");
  }, 30_000);
});
