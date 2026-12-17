import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Intl.DurationFormat for Turkish, checked against node 24", () => {
  test("formats {\"hours\":1} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 saat",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 gün 2 saat",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 yıl 5 ay 21 hafta 22 gün 11 saat 3 dakika 1 saniye",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yıl","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"ay","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"hafta","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dakika","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"saniye","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 yıl",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yıl","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 gün 30 dakika",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dakika","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 gün 12 saat 5 saniye",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"saniye","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 saat 2 dakika",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dakika","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 dakika",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dakika","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 saat 5 dakika",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dakika","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 hafta",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"hafta","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1.500 milisaniye",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":".","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"milisaniye","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 nanosaniye",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"nanosaniye","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the long style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"long\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 gün 2 saat 3 dakika 4 saniye",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"saat","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dakika","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"saniye","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 sa.",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 gün 2 sa.",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 yıl 5 ay 21 hf. 22 gün 11 sa. 3 dk. 1 sn.",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yıl","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"ay","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"hf.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dk.","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"sn.","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 yıl",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yıl","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 gün 30 dk.",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dk.","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 gün 12 sa. 5 sn.",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"sn.","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 sa. 2 dk.",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dk.","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 dk.",[{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dk.","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100 sa. 5 dk.",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dk.","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 hf.",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"hf.","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1.500 msn",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":".","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"literal","value":" ","unit":"millisecond"},{"type":"unit","value":"msn","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 nsn",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"nsn","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the short style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"short\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 gün 2 sa. 3 dk. 4 sn.",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa.","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"literal","value":" ","unit":"minute"},{"type":"unit","value":"dk.","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"second"},{"type":"literal","value":" ","unit":"second"},{"type":"unit","value":"sn.","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 sa",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa","unit":"hour"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1g 2s",[{"type":"integer","value":"1","unit":"day"},{"type":"unit","value":"g","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"unit","value":"s","unit":"hour"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2y 5a 21h 22g 11s 3d 1sn",[{"type":"integer","value":"2","unit":"year"},{"type":"unit","value":"y","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"unit","value":"a","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"unit","value":"h","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"unit","value":"g","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"unit","value":"s","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"unit","value":"d","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"1","unit":"second"},{"type":"unit","value":"sn","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112y",[{"type":"integer","value":"112","unit":"year"},{"type":"unit","value":"y","unit":"year"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11g 30d",[{"type":"integer","value":"11","unit":"day"},{"type":"unit","value":"g","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"30","unit":"minute"},{"type":"unit","value":"d","unit":"minute"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21g 12s 5sn",[{"type":"integer","value":"21","unit":"day"},{"type":"unit","value":"g","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"unit","value":"s","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"second"},{"type":"unit","value":"sn","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1 sa 2d",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":" ","unit":"hour"},{"type":"unit","value":"sa","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"minute"},{"type":"unit","value":"d","unit":"minute"}]]);
  });

  test("formats {\"minutes\":5} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5d",[{"type":"integer","value":"5","unit":"minute"},{"type":"unit","value":"d","unit":"minute"}]]);
  });

  test("formats {\"seconds\":0} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["",[]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100s 5d",[{"type":"integer","value":"100","unit":"hour"},{"type":"unit","value":"s","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"minute"},{"type":"unit","value":"d","unit":"minute"}]]);
  });

  test("formats {\"weeks\":1} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1h",[{"type":"integer","value":"1","unit":"week"},{"type":"unit","value":"h","unit":"week"}]]);
  });

  test("formats {\"milliseconds\":1500} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"milliseconds\":1500}), f.formatToParts({\"milliseconds\":1500})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1.500msn",[{"type":"integer","value":"1","unit":"millisecond"},{"type":"group","value":".","unit":"millisecond"},{"type":"integer","value":"500","unit":"millisecond"},{"type":"unit","value":"msn","unit":"millisecond"}]]);
  });

  test("formats {\"nanoseconds\":5} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"nanoseconds\":5}), f.formatToParts({\"nanoseconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["5 nsn",[{"type":"integer","value":"5","unit":"nanosecond"},{"type":"literal","value":" ","unit":"nanosecond"},{"type":"unit","value":"nsn","unit":"nanosecond"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the narrow style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"narrow\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1g 2s 3d 4sn",[{"type":"integer","value":"1","unit":"day"},{"type":"unit","value":"g","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"unit","value":"s","unit":"hour"},{"type":"literal","value":" "},{"type":"integer","value":"3","unit":"minute"},{"type":"unit","value":"d","unit":"minute"},{"type":"literal","value":" "},{"type":"integer","value":"4","unit":"second"},{"type":"unit","value":"sn","unit":"second"}]]);
  });

  test("formats {\"hours\":1} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":1}), f.formatToParts({\"hours\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1:00:00",[{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":1,\"hours\":2} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2}), f.formatToParts({\"days\":1,\"hours\":2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 gün 2:00:00",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1}), f.formatToParts({\"years\":2,\"months\":5,\"weeks\":21,\"days\":22,\"hours\":11,\"minutes\":3,\"seconds\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["2 yıl 5 ay 21 hf. 22 gün 11:03:01",[{"type":"integer","value":"2","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yıl","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"5","unit":"month"},{"type":"literal","value":" ","unit":"month"},{"type":"unit","value":"ay","unit":"month"},{"type":"literal","value":" "},{"type":"integer","value":"21","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"hf.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"22","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"11","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"01","unit":"second"}]]);
  });

  test("formats {\"years\":112} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"years\":112}), f.formatToParts({\"years\":112})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["112 yıl 0:00:00",[{"type":"integer","value":"112","unit":"year"},{"type":"literal","value":" ","unit":"year"},{"type":"unit","value":"yıl","unit":"year"},{"type":"literal","value":" "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":11,\"hours\":0,\"minutes\":30} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":11,\"hours\":0,\"minutes\":30}), f.formatToParts({\"days\":11,\"hours\":0,\"minutes\":30})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["11 gün 0:30:00",[{"type":"integer","value":"11","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"30","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5}), f.formatToParts({\"days\":21,\"hours\":12,\"minutes\":0,\"seconds\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["21 gün 12:00:05",[{"type":"integer","value":"21","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"12","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"second"}]]);
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":-1,\"minutes\":-2}), f.formatToParts({\"hours\":-1,\"minutes\":-2})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["-1:02:00",[{"type":"minusSign","value":"-","unit":"hour"},{"type":"integer","value":"1","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"02","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"minutes\":5} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"minutes\":5}), f.formatToParts({\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["0:05:00",[{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"seconds\":0} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"seconds\":0}), f.formatToParts({\"seconds\":0})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["0:00:00",[{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"hours\":100,\"minutes\":5} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"hours\":100,\"minutes\":5}), f.formatToParts({\"hours\":100,\"minutes\":5})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["100:05:00",[{"type":"integer","value":"100","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"05","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"weeks\":1} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"weeks\":1}), f.formatToParts({\"weeks\":1})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 hf. 0:00:00",[{"type":"integer","value":"1","unit":"week"},{"type":"literal","value":" ","unit":"week"},{"type":"unit","value":"hf.","unit":"week"},{"type":"literal","value":" "},{"type":"integer","value":"0","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"00","unit":"second"}]]);
  });

  test("formats {\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4} in the digital style for Turkish as node does", async () => {
    const result = await sandbox.execute("const f = new Intl.DurationFormat(\"tr\", { style: \"digital\" }); return JSON.stringify([f.format({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4}), f.formatToParts({\"days\":1,\"hours\":2,\"minutes\":3,\"seconds\":4})]);");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual(["1 gün 2:03:04",[{"type":"integer","value":"1","unit":"day"},{"type":"literal","value":" ","unit":"day"},{"type":"unit","value":"gün","unit":"day"},{"type":"literal","value":" "},{"type":"integer","value":"2","unit":"hour"},{"type":"literal","value":":"},{"type":"integer","value":"03","unit":"minute"},{"type":"literal","value":":"},{"type":"integer","value":"04","unit":"second"}]]);
  });

  test("resolves the Turkish long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"tr\", { style: \"long\" }).resolvedOptions());");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual({"locale":"tr","numberingSystem":"latn","style":"long","years":"long","yearsDisplay":"auto","months":"long","monthsDisplay":"auto","weeks":"long","weeksDisplay":"auto","days":"long","daysDisplay":"auto","hours":"long","hoursDisplay":"auto","minutes":"long","minutesDisplay":"auto","seconds":"long","secondsDisplay":"auto","milliseconds":"long","millisecondsDisplay":"auto","microseconds":"long","microsecondsDisplay":"auto","nanoseconds":"long","nanosecondsDisplay":"auto"});
  });
});
