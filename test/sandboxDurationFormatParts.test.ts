import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Intl.DurationFormat formatToParts and resolvedOptions for English, checked against node 24", () => {
  test("splits {\"hours\":1} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hour","unit":"hour"}]);
  });

  test("splits {\"days\":1,\"hours\":2} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"day","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hours","unit":"hour"}]);
  });

  test("splits {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"years","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"1","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"month","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"weeks","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"4","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"days","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hours","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"6","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"minutes","unit":"minute"},{"type":"literal","value":", "},{"type":"integer","value":"7","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"seconds","unit":"second"}]);
  });

  test("splits {\"milliseconds\":1500} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":",","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"milliseconds","unit":"millisecond"}]);
  });

  test("splits {\"seconds\":2,\"milliseconds\":1500} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"seconds\":2,\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"seconds","unit":"second"},{"type":"literal","value":", "},{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":",","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"milliseconds","unit":"millisecond"}]);
  });

  test("splits {\"hours\":-1,\"minutes\":-2} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hour","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"minutes","unit":"minute"}]);
  });

  test("splits {\"days\":1,\"hours\":0,\"minutes\":30} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"day","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"minutes","unit":"minute"}]);
  });

  test("splits {\"hours\":0,\"minutes\":0,\"seconds\":0} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([]);
  });

  test("splits {\"seconds\":0} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([]);
  });

  test("splits {\"minutes\":-3} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"minute"},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"minutes","unit":"minute"}]);
  });

  test("splits {\"hours\":12,\"minutes\":0,\"seconds\":5} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hours","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"seconds","unit":"second"}]);
  });

  test("splits {\"hours\":100,\"minutes\":5} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hours","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"minutes","unit":"minute"}]);
  });

  test("splits {\"weeks\":1} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"week","unit":"week"}]);
  });

  test("splits {\"nanoseconds\":5} in the long style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"long\" }).formatToParts({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"nanoseconds","unit":"nanosecond"}]);
  });

  test("splits {\"hours\":1} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hr","unit":"hour"}]);
  });

  test("splits {\"days\":1,\"hours\":2} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"day","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hr","unit":"hour"}]);
  });

  test("splits {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yrs","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"1","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"mth","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"wks","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"4","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"days","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hr","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"6","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"min","unit":"minute"},{"type":"literal","value":", "},{"type":"integer","value":"7","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"sec","unit":"second"}]);
  });

  test("splits {\"milliseconds\":1500} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":",","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"ms","unit":"millisecond"}]);
  });

  test("splits {\"seconds\":2,\"milliseconds\":1500} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"seconds\":2,\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"sec","unit":"second"},{"type":"literal","value":", "},{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":",","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"ms","unit":"millisecond"}]);
  });

  test("splits {\"hours\":-1,\"minutes\":-2} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hr","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"min","unit":"minute"}]);
  });

  test("splits {\"days\":1,\"hours\":0,\"minutes\":30} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"day","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"min","unit":"minute"}]);
  });

  test("splits {\"hours\":0,\"minutes\":0,\"seconds\":0} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([]);
  });

  test("splits {\"seconds\":0} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([]);
  });

  test("splits {\"minutes\":-3} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"minute"},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"min","unit":"minute"}]);
  });

  test("splits {\"hours\":12,\"minutes\":0,\"seconds\":5} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hr","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"sec","unit":"second"}]);
  });

  test("splits {\"hours\":100,\"minutes\":5} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"hr","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"min","unit":"minute"}]);
  });

  test("splits {\"weeks\":1} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"wk","unit":"week"}]);
  });

  test("splits {\"nanoseconds\":5} in the short style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).formatToParts({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"ns","unit":"nanosecond"}]);
  });

  test("splits {\"hours\":1} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"hour"},{"type":"unit","value":"h","unit":"hour"}]);
  });

  test("splits {\"days\":1,\"hours\":2} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"unit","value":"d","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"unit","value":"h","unit":"hour"}]);
  });

  test("splits {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"year"},{"type":"unit","value":"y","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"month"},{"type":"unit","value":"m","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"week"},{"type":"unit","value":"w","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"day"},{"type":"unit","value":"d","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"hour"},{"type":"unit","value":"h","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"6","unit":"minute"},{"type":"unit","value":"m","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"7","unit":"second"},{"type":"unit","value":"s","unit":"second"}]);
  });

  test("splits {\"milliseconds\":1500} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":",","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"unit","value":"ms","unit":"millisecond"}]);
  });

  test("splits {\"seconds\":2,\"milliseconds\":1500} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"seconds\":2,\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"second"},{"type":"unit","value":"s","unit":"second"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":",","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"unit","value":"ms","unit":"millisecond"}]);
  });

  test("splits {\"hours\":-1,\"minutes\":-2} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"unit","value":"h","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"unit","value":"m","unit":"minute"}]);
  });

  test("splits {\"days\":1,\"hours\":0,\"minutes\":30} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"unit","value":"d","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"unit","value":"m","unit":"minute"}]);
  });

  test("splits {\"hours\":0,\"minutes\":0,\"seconds\":0} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([]);
  });

  test("splits {\"seconds\":0} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([]);
  });

  test("splits {\"minutes\":-3} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"minute"},{"type":"integer","value":"3","unit":"minute"},{"type":"unit","value":"m","unit":"minute"}]);
  });

  test("splits {\"hours\":12,\"minutes\":0,\"seconds\":5} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"12","unit":"hour"},{"type":"unit","value":"h","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"unit","value":"s","unit":"second"}]);
  });

  test("splits {\"hours\":100,\"minutes\":5} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"100","unit":"hour"},{"type":"unit","value":"h","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"unit","value":"m","unit":"minute"}]);
  });

  test("splits {\"weeks\":1} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"week"},{"type":"unit","value":"w","unit":"week"}]);
  });

  test("splits {\"nanoseconds\":5} in the narrow style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"narrow\" }).formatToParts({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"5","unit":"nanosecond"},{"type":"unit","value":"ns","unit":"nanosecond"}]);
  });

  test("splits {\"hours\":1} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"days\":1,\"hours\":2} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"day","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yrs","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"1","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"mth","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"wks","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"4","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"days","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"06","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"07","unit":"second"}]);
  });

  test("splits {\"hours\":-1,\"minutes\":-2} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"02","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"days\":1,\"hours\":0,\"minutes\":30} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"day","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"hours\":0,\"minutes\":0,\"seconds\":0} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"seconds\":0} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"minutes\":-3} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"hours\":12,\"minutes\":0,\"seconds\":5} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"second"}]);
  });

  test("splits {\"hours\":100,\"minutes\":5} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("splits {\"weeks\":1} in the digital style into parts as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"digital\" }).formatToParts({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual([{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"wk","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]);
  });

  test("resolves the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(undefined, { style: \"long\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"en-US","numberingSystem":"latn","style":"long","years":"long","yearsDisplay":"auto","months":"long","monthsDisplay":"auto","weeks":"long","weeksDisplay":"auto","days":"long","daysDisplay":"auto","hours":"long","hoursDisplay":"auto","minutes":"long","minutesDisplay":"auto","seconds":"long","secondsDisplay":"auto","milliseconds":"long","millisecondsDisplay":"auto","microseconds":"long","microsecondsDisplay":"auto","nanoseconds":"long","nanosecondsDisplay":"auto"});
  });

  test("resolves the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(undefined, { style: \"short\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"en-US","numberingSystem":"latn","style":"short","years":"short","yearsDisplay":"auto","months":"short","monthsDisplay":"auto","weeks":"short","weeksDisplay":"auto","days":"short","daysDisplay":"auto","hours":"short","hoursDisplay":"auto","minutes":"short","minutesDisplay":"auto","seconds":"short","secondsDisplay":"auto","milliseconds":"short","millisecondsDisplay":"auto","microseconds":"short","microsecondsDisplay":"auto","nanoseconds":"short","nanosecondsDisplay":"auto"});
  });

  test("resolves the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(undefined, { style: \"narrow\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"en-US","numberingSystem":"latn","style":"narrow","years":"narrow","yearsDisplay":"auto","months":"narrow","monthsDisplay":"auto","weeks":"narrow","weeksDisplay":"auto","days":"narrow","daysDisplay":"auto","hours":"narrow","hoursDisplay":"auto","minutes":"narrow","minutesDisplay":"auto","seconds":"narrow","secondsDisplay":"auto","milliseconds":"narrow","millisecondsDisplay":"auto","microseconds":"narrow","microsecondsDisplay":"auto","nanoseconds":"narrow","nanosecondsDisplay":"auto"});
  });

  test("resolves the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(undefined, { style: \"digital\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"en-US","numberingSystem":"latn","style":"digital","years":"short","yearsDisplay":"auto","months":"short","monthsDisplay":"auto","weeks":"short","weeksDisplay":"auto","days":"short","daysDisplay":"auto","hours":"numeric","hoursDisplay":"always","minutes":"2-digit","minutesDisplay":"always","seconds":"2-digit","secondsDisplay":"always","milliseconds":"numeric","millisecondsDisplay":"auto","microseconds":"numeric","microsecondsDisplay":"auto","nanoseconds":"numeric","nanosecondsDisplay":"auto"});
  });

  test("resolves the short style for en as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", { style: \"short\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"en","numberingSystem":"latn","style":"short","years":"short","yearsDisplay":"auto","months":"short","monthsDisplay":"auto","weeks":"short","weeksDisplay":"auto","days":"short","daysDisplay":"auto","hours":"short","hoursDisplay":"auto","minutes":"short","minutesDisplay":"auto","seconds":"short","secondsDisplay":"auto","milliseconds":"short","millisecondsDisplay":"auto","microseconds":"short","microsecondsDisplay":"auto","nanoseconds":"short","nanosecondsDisplay":"auto"});
  });

  test("resolves the digital style for en-US as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en-US\", { style: \"digital\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"en-US","numberingSystem":"latn","style":"digital","years":"short","yearsDisplay":"auto","months":"short","monthsDisplay":"auto","weeks":"short","weeksDisplay":"auto","days":"short","daysDisplay":"auto","hours":"numeric","hoursDisplay":"always","minutes":"2-digit","minutesDisplay":"always","seconds":"2-digit","secondsDisplay":"always","milliseconds":"numeric","millisecondsDisplay":"auto","microseconds":"numeric","microsecondsDisplay":"auto","nanoseconds":"numeric","nanosecondsDisplay":"auto"});
  });
});
