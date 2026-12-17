import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

describe("Intl.DurationFormat for English, checked against node 24", () => {
  test("formats {\"hours\":1} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hour");
  });

  test("formats {\"hours\":0,\"minutes\":0,\"seconds\":0} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"seconds\":0} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"days\":1,\"hours\":2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 2 hours");
  });

  test("formats {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 years, 1 month, 3 weeks, 4 days, 5 hours, 6 minutes, 7 seconds, 8 milliseconds, 9 microseconds, 10 nanoseconds");
  });

  test("formats {\"milliseconds\":1500} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1,500 milliseconds");
  });

  test("formats {\"minutes\":5,\"seconds\":0} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"minutes\":5,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 minutes");
  });

  test("formats {\"hours\":0,\"minutes\":2,\"seconds\":3} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":0,\"minutes\":2,\"seconds\":3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 minutes, 3 seconds");
  });

  test("formats {\"hours\":12,\"minutes\":0,\"seconds\":5} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12 hours, 5 seconds");
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 hour, 2 minutes");
  });

  test("formats {\"days\":1,\"hours\":0,\"minutes\":30} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 30 minutes");
  });

  test("formats {\"weeks\":1} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 week");
  });

  test("formats {\"months\":1} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 month");
  });

  test("formats {\"microseconds\":5} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"microseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 microseconds");
  });

  test("formats {\"nanoseconds\":5} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 nanoseconds");
  });

  test("formats {\"hours\":1,\"seconds\":1} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":1,\"seconds\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hour, 1 second");
  });

  test("formats {\"minutes\":-2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-2 minutes");
  });

  test("formats {\"hours\":0,\"minutes\":-3} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":0,\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-3 minutes");
  });

  test("formats {\"days\":-1,\"hours\":-2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"days\":-1,\"hours\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 day, 2 hours");
  });

  test("formats {\"milliseconds\":-1500} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"milliseconds\":-1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1,500 milliseconds");
  });

  test("formats {\"years\":1,\"months\":1} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"years\":1,\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 year, 1 month");
  });

  test("formats {\"hours\":1,\"minutes\":1} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":1,\"minutes\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hour, 1 minute");
  });

  test("formats {\"hours\":12} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":12}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12 hours");
  });

  test("formats {\"hours\":2,\"minutes\":0} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":2,\"minutes\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 hours");
  });

  test("formats {\"years\":2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"years\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 years");
  });

  test("formats {\"days\":2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"days\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 days");
  });

  test("formats {\"months\":2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"months\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 months");
  });

  test("formats {\"weeks\":2} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"weeks\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 weeks");
  });

  test("formats {\"seconds\":90} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"seconds\":90}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("90 seconds");
  });

  test("formats {\"minutes\":75} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"minutes\":75}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("75 minutes");
  });

  test("formats {\"hours\":100,\"minutes\":5} in the long style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"long\"}).format({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("100 hours, 5 minutes");
  });

  test("formats {\"hours\":1} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hr");
  });

  test("formats {\"hours\":0,\"minutes\":0,\"seconds\":0} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"seconds\":0} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"days\":1,\"hours\":2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 2 hr");
  });

  test("formats {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 yrs, 1 mth, 3 wks, 4 days, 5 hr, 6 min, 7 sec, 8 ms, 9 μs, 10 ns");
  });

  test("formats {\"milliseconds\":1500} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1,500 ms");
  });

  test("formats {\"minutes\":5,\"seconds\":0} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"minutes\":5,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 min");
  });

  test("formats {\"hours\":0,\"minutes\":2,\"seconds\":3} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":0,\"minutes\":2,\"seconds\":3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 min, 3 sec");
  });

  test("formats {\"hours\":12,\"minutes\":0,\"seconds\":5} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12 hr, 5 sec");
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 hr, 2 min");
  });

  test("formats {\"days\":1,\"hours\":0,\"minutes\":30} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 30 min");
  });

  test("formats {\"weeks\":1} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 wk");
  });

  test("formats {\"months\":1} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 mth");
  });

  test("formats {\"microseconds\":5} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"microseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 μs");
  });

  test("formats {\"nanoseconds\":5} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 ns");
  });

  test("formats {\"hours\":1,\"seconds\":1} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":1,\"seconds\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hr, 1 sec");
  });

  test("formats {\"minutes\":-2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-2 min");
  });

  test("formats {\"hours\":0,\"minutes\":-3} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":0,\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-3 min");
  });

  test("formats {\"days\":-1,\"hours\":-2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"days\":-1,\"hours\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 day, 2 hr");
  });

  test("formats {\"milliseconds\":-1500} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"milliseconds\":-1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1,500 ms");
  });

  test("formats {\"years\":1,\"months\":1} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"years\":1,\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 yr, 1 mth");
  });

  test("formats {\"hours\":1,\"minutes\":1} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":1,\"minutes\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hr, 1 min");
  });

  test("formats {\"hours\":12} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":12}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12 hr");
  });

  test("formats {\"hours\":2,\"minutes\":0} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":2,\"minutes\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 hr");
  });

  test("formats {\"years\":2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"years\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 yrs");
  });

  test("formats {\"days\":2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"days\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 days");
  });

  test("formats {\"months\":2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"months\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 mths");
  });

  test("formats {\"weeks\":2} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"weeks\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 wks");
  });

  test("formats {\"seconds\":90} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"seconds\":90}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("90 sec");
  });

  test("formats {\"minutes\":75} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"minutes\":75}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("75 min");
  });

  test("formats {\"hours\":100,\"minutes\":5} in the short style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"short\"}).format({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("100 hr, 5 min");
  });

  test("formats {\"hours\":1} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1h");
  });

  test("formats {\"hours\":0,\"minutes\":0,\"seconds\":0} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"seconds\":0} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"days\":1,\"hours\":2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1d 2h");
  });

  test("formats {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2y 1m 3w 4d 5h 6m 7s 8ms 9μs 10ns");
  });

  test("formats {\"milliseconds\":1500} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1,500ms");
  });

  test("formats {\"minutes\":5,\"seconds\":0} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"minutes\":5,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5m");
  });

  test("formats {\"hours\":0,\"minutes\":2,\"seconds\":3} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":0,\"minutes\":2,\"seconds\":3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2m 3s");
  });

  test("formats {\"hours\":12,\"minutes\":0,\"seconds\":5} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12h 5s");
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1h 2m");
  });

  test("formats {\"days\":1,\"hours\":0,\"minutes\":30} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1d 30m");
  });

  test("formats {\"weeks\":1} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1w");
  });

  test("formats {\"months\":1} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1m");
  });

  test("formats {\"microseconds\":5} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"microseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5μs");
  });

  test("formats {\"nanoseconds\":5} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5ns");
  });

  test("formats {\"hours\":1,\"seconds\":1} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":1,\"seconds\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1h 1s");
  });

  test("formats {\"minutes\":-2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-2m");
  });

  test("formats {\"hours\":0,\"minutes\":-3} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":0,\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-3m");
  });

  test("formats {\"days\":-1,\"hours\":-2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"days\":-1,\"hours\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1d 2h");
  });

  test("formats {\"milliseconds\":-1500} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"milliseconds\":-1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1,500ms");
  });

  test("formats {\"years\":1,\"months\":1} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"years\":1,\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1y 1m");
  });

  test("formats {\"hours\":1,\"minutes\":1} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":1,\"minutes\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1h 1m");
  });

  test("formats {\"hours\":12} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":12}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12h");
  });

  test("formats {\"hours\":2,\"minutes\":0} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":2,\"minutes\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2h");
  });

  test("formats {\"years\":2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"years\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2y");
  });

  test("formats {\"days\":2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"days\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2d");
  });

  test("formats {\"months\":2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"months\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2m");
  });

  test("formats {\"weeks\":2} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"weeks\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2w");
  });

  test("formats {\"seconds\":90} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"seconds\":90}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("90s");
  });

  test("formats {\"minutes\":75} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"minutes\":75}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("75m");
  });

  test("formats {\"hours\":100,\"minutes\":5} in the narrow style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"narrow\"}).format({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("100h 5m");
  });

  test("formats {\"hours\":1} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1:00:00");
  });

  test("formats {\"hours\":0,\"minutes\":0,\"seconds\":0} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:00:00");
  });

  test("formats {\"seconds\":0} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:00:00");
  });

  test("formats {\"days\":1,\"hours\":2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 2:00:00");
  });

  test("formats {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 yrs, 1 mth, 3 wks, 4 days, 5:06:07.00800901");
  });

  test("formats {\"milliseconds\":1500} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:00:01.5");
  });

  test("formats {\"minutes\":5,\"seconds\":0} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"minutes\":5,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:05:00");
  });

  test("formats {\"hours\":0,\"minutes\":2,\"seconds\":3} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":0,\"minutes\":2,\"seconds\":3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:02:03");
  });

  test("formats {\"hours\":12,\"minutes\":0,\"seconds\":5} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12:00:05");
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1:02:00");
  });

  test("formats {\"days\":1,\"hours\":0,\"minutes\":30} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 0:30:00");
  });

  test("formats {\"weeks\":1} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 wk, 0:00:00");
  });

  test("formats {\"months\":1} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 mth, 0:00:00");
  });

  test("formats {\"microseconds\":5} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"microseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:00:00.000005");
  });

  test("formats {\"nanoseconds\":5} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:00:00.000000005");
  });

  test("formats {\"hours\":1,\"seconds\":1} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":1,\"seconds\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1:00:01");
  });

  test("formats {\"minutes\":-2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-0:02:00");
  });

  test("formats {\"hours\":0,\"minutes\":-3} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":0,\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-0:03:00");
  });

  test("formats {\"days\":-1,\"hours\":-2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"days\":-1,\"hours\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 day, 2:00:00");
  });

  test("formats {\"milliseconds\":-1500} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"milliseconds\":-1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-0:00:01.5");
  });

  test("formats {\"years\":1,\"months\":1} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"years\":1,\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 yr, 1 mth, 0:00:00");
  });

  test("formats {\"hours\":1,\"minutes\":1} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":1,\"minutes\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1:01:00");
  });

  test("formats {\"hours\":12} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":12}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12:00:00");
  });

  test("formats {\"hours\":2,\"minutes\":0} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":2,\"minutes\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2:00:00");
  });

  test("formats {\"years\":2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"years\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 yrs, 0:00:00");
  });

  test("formats {\"days\":2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"days\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 days, 0:00:00");
  });

  test("formats {\"months\":2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"months\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 mths, 0:00:00");
  });

  test("formats {\"weeks\":2} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"weeks\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 wks, 0:00:00");
  });

  test("formats {\"seconds\":90} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"seconds\":90}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:00:90");
  });

  test("formats {\"minutes\":75} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"minutes\":75}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("0:75:00");
  });

  test("formats {\"hours\":100,\"minutes\":5} in the digital style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\", {\"style\":\"digital\"}).format({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("100:05:00");
  });

  test("formats {\"hours\":1} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hr");
  });

  test("formats {\"hours\":0,\"minutes\":0,\"seconds\":0} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":0,\"minutes\":0,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"seconds\":0} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("");
  });

  test("formats {\"days\":1,\"hours\":2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"days\":1,\"hours\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 2 hr");
  });

  test("formats {\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"years\":2,\"months\":1,\"weeks\":3,\"days\":4,\"hours\":5,\"minutes\":6,\"seconds\":7,\"milliseconds\":8,\"microseconds\":9,\"nanoseconds\":10}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 yrs, 1 mth, 3 wks, 4 days, 5 hr, 6 min, 7 sec, 8 ms, 9 μs, 10 ns");
  });

  test("formats {\"milliseconds\":1500} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"milliseconds\":1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1,500 ms");
  });

  test("formats {\"minutes\":5,\"seconds\":0} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"minutes\":5,\"seconds\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 min");
  });

  test("formats {\"hours\":0,\"minutes\":2,\"seconds\":3} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":0,\"minutes\":2,\"seconds\":3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 min, 3 sec");
  });

  test("formats {\"hours\":12,\"minutes\":0,\"seconds\":5} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":12,\"minutes\":0,\"seconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12 hr, 5 sec");
  });

  test("formats {\"hours\":-1,\"minutes\":-2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":-1,\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 hr, 2 min");
  });

  test("formats {\"days\":1,\"hours\":0,\"minutes\":30} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"days\":1,\"hours\":0,\"minutes\":30}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 day, 30 min");
  });

  test("formats {\"weeks\":1} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"weeks\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 wk");
  });

  test("formats {\"months\":1} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 mth");
  });

  test("formats {\"microseconds\":5} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"microseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 μs");
  });

  test("formats {\"nanoseconds\":5} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"nanoseconds\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("5 ns");
  });

  test("formats {\"hours\":1,\"seconds\":1} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":1,\"seconds\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hr, 1 sec");
  });

  test("formats {\"minutes\":-2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"minutes\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-2 min");
  });

  test("formats {\"hours\":0,\"minutes\":-3} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":0,\"minutes\":-3}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-3 min");
  });

  test("formats {\"days\":-1,\"hours\":-2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"days\":-1,\"hours\":-2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1 day, 2 hr");
  });

  test("formats {\"milliseconds\":-1500} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"milliseconds\":-1500}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("-1,500 ms");
  });

  test("formats {\"years\":1,\"months\":1} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"years\":1,\"months\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 yr, 1 mth");
  });

  test("formats {\"hours\":1,\"minutes\":1} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":1,\"minutes\":1}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("1 hr, 1 min");
  });

  test("formats {\"hours\":12} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":12}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("12 hr");
  });

  test("formats {\"hours\":2,\"minutes\":0} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":2,\"minutes\":0}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 hr");
  });

  test("formats {\"years\":2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"years\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 yrs");
  });

  test("formats {\"days\":2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"days\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 days");
  });

  test("formats {\"months\":2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"months\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 mths");
  });

  test("formats {\"weeks\":2} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"weeks\":2}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("2 wks");
  });

  test("formats {\"seconds\":90} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"seconds\":90}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("90 sec");
  });

  test("formats {\"minutes\":75} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"minutes\":75}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("75 min");
  });

  test("formats {\"hours\":100,\"minutes\":5} in the default style as node does", async () => {
    const result = await sandbox.execute("return JSON.stringify(new Intl.DurationFormat(\"en\").format({\"hours\":100,\"minutes\":5}));");
    expect(result.ok ? JSON.parse(result.result) : result.error).toEqual("100 hr, 5 min");
  });

  test("refuses {}", async () => {
    const result = await sandbox.execute("return new Intl.DurationFormat(\"en\").format({});");
    expect(result.ok).toBe(false);
  });

  test("refuses {\"hours\":1.5}", async () => {
    const result = await sandbox.execute("return new Intl.DurationFormat(\"en\").format({\"hours\":1.5});");
    expect(result.ok).toBe(false);
  });

  test("refuses {\"days\":-1,\"hours\":2}", async () => {
    const result = await sandbox.execute("return new Intl.DurationFormat(\"en\").format({\"days\":-1,\"hours\":2});");
    expect(result.ok).toBe(false);
  });

  test("refuses the de locale", async () => {
    const result = await sandbox.execute("return new Intl.DurationFormat(\"de\").format({ hours: 1 });");
    expect(result.ok).toBe(false);
  });

  test("refuses the fr locale", async () => {
    const result = await sandbox.execute("return new Intl.DurationFormat(\"fr\").format({ hours: 1 });");
    expect(result.ok).toBe(false);
  });
});
