import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Intl.DurationFormat for Ukrainian, checked against node 24", () => {
  test("formats {\"hours\":1} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 година",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"година","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 день і 2 години",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"день","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"години","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 роки, 5 місяців, 21 тиждень, 22 дні, 11 годин, 3 хвилини і 1 секунда",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"роки","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"місяців","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"тиждень","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дні","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"годин","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хвилини","unit":"minute"},{"type":"literal","value":" і "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"секунда","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 років",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"років","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 днів і 30 хвилин",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"днів","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хвилин","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 день, 12 годин і 5 секунд",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"день","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"годин","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"секунд","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 година і 2 хвилини",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"година","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хвилини","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 хвилин",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хвилин","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 годин і 5 хвилин",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"годин","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хвилин","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 тиждень",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"тиждень","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 500 мілісекунд",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":" ","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"мілісекунд","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 наносекунд",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"наносекунд","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the long style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 день, 2 години, 3 хвилини і 4 секунди",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"день","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"години","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хвилини","unit":"minute"},{"type":"literal","value":" і "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"секунди","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 год",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. і 2 год",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 р., 5 міс., 21 тиж., 22 дн., 11 год, 3 хв і 1 с",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"р.","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"міс.","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"тиж.","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хв","unit":"minute"},{"type":"literal","value":" і "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 р.",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"р.","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 дн. і 30 хв",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хв","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 дн., 12 год і 5 с",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 год і 2 хв",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хв","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 хв",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хв","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 год і 5 хв",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хв","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 тиж.",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"тиж.","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 500 мс",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":" ","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"мс","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 нс",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"нс","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the short style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн., 2 год, 3 хв і 4 с",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"год","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"хв","unit":"minute"},{"type":"literal","value":" і "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1г",[{"type":"integer","value":"1","unit":"hour"},{"type":"unit","value":"г","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1д і 2г",[{"type":"integer","value":"1","unit":"day"},{"type":"unit","value":"д","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"hour"},{"type":"unit","value":"г","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2р, 5м, 21т, 22д, 11г, 3х і 1с",[{"type":"integer","value":"2","unit":"year"},{"type":"unit","value":"р","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"month"},{"type":"unit","value":"м","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"21","unit":"week"},{"type":"unit","value":"т","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"22","unit":"day"},{"type":"unit","value":"д","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"11","unit":"hour"},{"type":"unit","value":"г","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"minute"},{"type":"unit","value":"х","unit":"minute"},{"type":"literal","value":" і "},{"type":"integer","value":"1","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112р",[{"type":"integer","value":"112","unit":"year"},{"type":"unit","value":"р","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11д і 30х",[{"type":"integer","value":"11","unit":"day"},{"type":"unit","value":"д","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"30","unit":"minute"},{"type":"unit","value":"х","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21д, 12г і 5с",[{"type":"integer","value":"21","unit":"day"},{"type":"unit","value":"д","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"12","unit":"hour"},{"type":"unit","value":"г","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"5","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1г і 2х",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"unit","value":"г","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"minute"},{"type":"unit","value":"х","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5х",[{"type":"integer","value":"5","unit":"minute"},{"type":"unit","value":"х","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100г і 5х",[{"type":"integer","value":"100","unit":"hour"},{"type":"unit","value":"г","unit":"hour"},{"type":"literal","value":" і "},{"type":"integer","value":"5","unit":"minute"},{"type":"unit","value":"х","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1т",[{"type":"integer","value":"1","unit":"week"},{"type":"unit","value":"т","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 500мс",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":" ","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"unit","value":"мс","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5нс",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"unit","value":"нс","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the narrow style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1д, 2г, 3х і 4с",[{"type":"integer","value":"1","unit":"day"},{"type":"unit","value":"д","unit":"day"},{"type":"literal","value":", "},{"type":"integer","value":"2","unit":"hour"},{"type":"unit","value":"г","unit":"hour"},{"type":"literal","value":", "},{"type":"integer","value":"3","unit":"minute"},{"type":"unit","value":"х","unit":"minute"},{"type":"literal","value":" і "},{"type":"integer","value":"4","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1:00:00",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. і 2:00:00",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 р., 5 міс., 21 тиж., 22 дн. і 11:03:01",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"р.","unit":"year"},{"type":"literal","value":", "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"міс.","unit":"month"},{"type":"literal","value":", "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"тиж.","unit":"week"},{"type":"literal","value":", "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"01","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 р. і 0:00:00",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"р.","unit":"year"},{"type":"literal","value":" і "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 дн. і 0:30:00",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 дн. і 12:00:05",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1:02:00",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"02","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"minutes\":5} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["0:05:00",[{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"seconds\":0} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["0:00:00",[{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100:05:00",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"weeks\":1} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 тиж. і 0:00:00",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"тиж.","unit":"week"},{"type":"literal","value":" і "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the digital style for Ukrainian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"uk\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. і 2:03:04",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" і "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"04","unit":"second"}]]);
  });

  test("resolves the Ukrainian long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"uk\", { style: \"long\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"uk","numberingSystem":"latn","style":"long","years":"long","yearsDisplay":"auto","months":"long","monthsDisplay":"auto","weeks":"long","weeksDisplay":"auto","days":"long","daysDisplay":"auto","hours":"long","hoursDisplay":"auto","minutes":"long","minutesDisplay":"auto","seconds":"long","secondsDisplay":"auto","milliseconds":"long","millisecondsDisplay":"auto","microseconds":"long","microsecondsDisplay":"auto","nanoseconds":"long","nanosecondsDisplay":"auto"});
  });
});
