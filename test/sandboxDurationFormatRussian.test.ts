import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Intl.DurationFormat for Russian, checked against node 24", () => {
  test("formats {\"hours\":1} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 час",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"час","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 день 2 часа",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"день","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"часа","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 года 5 месяцев 21 неделя 22 дня 11 часов 3 минуты 1 секунда",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"года","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"месяцев","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"неделя","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дня","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"часов","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"минуты","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"секунда","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 лет",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"лет","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 дней 30 минут",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дней","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"минут","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 день 12 часов 5 секунд",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"день","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"часов","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"секунд","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 час 2 минуты",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"час","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"минуты","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 минут",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"минут","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 часов 5 минут",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"часов","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"минут","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 неделя",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"неделя","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 500 миллисекунд",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":" ","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"миллисекунд","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 наносекунд",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"наносекунд","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the long style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 день 2 часа 3 минуты 4 секунды",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"день","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"часа","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"минуты","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"секунды","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 ч",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. 2 ч",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 г. 5 мес. 21 нед. 22 дн. 11 ч 3 мин 1 с",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"г.","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"мес.","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"нед.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 л.",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"л.","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 дн. 30 мин",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 дн. 12 ч 5 с",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 ч 2 мин",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 мин",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 ч 5 мин",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 нед.",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"нед.","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 500 мс",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":" ","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"мс","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 нс",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"нс","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the short style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. 2 ч 3 мин 4 с",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 ч",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 д. 2 ч",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"д.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 г. 5 м. 21 н. 22 д. 11 ч 3 мин 1 с",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"г.","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"м.","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"н.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"д.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 л.",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"л.","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 д. 30 мин",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"д.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 д. 12 ч 5 с",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"д.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 ч 2 мин",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 мин",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 ч 5 мин",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 н.",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"н.","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 500 мс",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":" ","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"мс","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 нс",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"нс","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the narrow style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 д. 2 ч 3 мин 4 с",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"д.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"ч","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"мин","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"с","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1:00:00",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. 2:00:00",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 г. 5 мес. 21 нед. 22 дн. 11:03:01",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"г.","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"мес.","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"нед.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"01","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 л. 0:00:00",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"л.","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 дн. 0:30:00",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 дн. 12:00:05",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1:02:00",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"02","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"minutes\":5} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["0:05:00",[{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"seconds\":0} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["0:00:00",[{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100:05:00",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"weeks\":1} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 нед. 0:00:00",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"нед.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the digital style for Russian as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"ru\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 дн. 2:03:04",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"дн.","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"04","unit":"second"}]]);
  });

  test("resolves the Russian long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"ru\", { style: \"long\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"ru","numberingSystem":"latn","style":"long","years":"long","yearsDisplay":"auto","months":"long","monthsDisplay":"auto","weeks":"long","weeksDisplay":"auto","days":"long","daysDisplay":"auto","hours":"long","hoursDisplay":"auto","minutes":"long","minutesDisplay":"auto","seconds":"long","secondsDisplay":"auto","milliseconds":"long","millisecondsDisplay":"auto","microseconds":"long","microsecondsDisplay":"auto","nanoseconds":"long","nanosecondsDisplay":"auto"});
  });
});
