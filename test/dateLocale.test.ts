import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000 });
const wide = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 100_000 });

async function value(code: string): Promise<string> {
  const result = await sandbox.execute(code);

  return result.ok ? result.result : `error: ${result.error}`;
}

type Case = [time: number, method: string, options: object, expected: string];

// Every row was produced by the browser engine's own Intl for en-US in UTC.
const CASES: Case[] = [
  [1704413229045, "toLocaleString", {}, "1/5/2024, 12:07:09 AM"],
  [1704413229045, "toLocaleDateString", {}, "1/5/2024"],
  [1704413229045, "toLocaleTimeString", {}, "12:07:09 AM"],
  [1704413229045, "toLocaleString", {"hour12":false}, "1/5/2024, 00:07:09"],
  [1704413229045, "toLocaleTimeString", {"hour12":false}, "00:07:09"],
  [1704413229045, "toLocaleTimeString", {"hourCycle":"h23"}, "00:07:09"],
  [1704413229045, "toLocaleTimeString", {"hourCycle":"h24"}, "00:07:09"],
  [1704413229045, "toLocaleString", {"dateStyle":"full"}, "Friday, January 5, 2024"],
  [1704413229045, "toLocaleString", {"dateStyle":"long"}, "January 5, 2024"],
  [1704413229045, "toLocaleString", {"dateStyle":"medium"}, "Jan 5, 2024"],
  [1704413229045, "toLocaleString", {"dateStyle":"short"}, "1/5/24"],
  [1704413229045, "toLocaleString", {"timeStyle":"long"}, "12:07:09 AM UTC"],
  [1704413229045, "toLocaleString", {"timeStyle":"medium"}, "12:07:09 AM"],
  [1704413229045, "toLocaleString", {"timeStyle":"short"}, "12:07 AM"],
  [1704413229045, "toLocaleString", {"dateStyle":"medium","timeStyle":"short"}, "Jan 5, 2024, 12:07 AM"],
  [1704413229045, "toLocaleString", {"dateStyle":"full","timeStyle":"long"}, "Friday, January 5, 2024 at 12:07:09 AM UTC"],
  [1704413229045, "toLocaleDateString", {"dateStyle":"long"}, "January 5, 2024"],
  [1704413229045, "toLocaleTimeString", {"timeStyle":"short"}, "12:07 AM"],
  [1704413229045, "toLocaleDateString", {"year":"numeric","month":"long","day":"numeric"}, "January 5, 2024"],
  [1704413229045, "toLocaleDateString", {"weekday":"long","year":"numeric","month":"long","day":"numeric"}, "Friday, January 5, 2024"],
  [1704413229045, "toLocaleDateString", {"weekday":"short","year":"numeric","month":"short","day":"numeric"}, "Fri, Jan 5, 2024"],
  [1704413229045, "toLocaleDateString", {"month":"short","day":"numeric"}, "Jan 5"],
  [1704413229045, "toLocaleDateString", {"month":"long","year":"numeric"}, "January 2024"],
  [1704413229045, "toLocaleDateString", {"month":"long"}, "January"],
  [1704413229045, "toLocaleDateString", {"weekday":"long"}, "Friday"],
  [1704413229045, "toLocaleDateString", {"year":"2-digit","month":"2-digit","day":"2-digit"}, "01/05/24"],
  [1704413229045, "toLocaleDateString", {"month":"narrow"}, "J"],
  [1704413229045, "toLocaleDateString", {"weekday":"narrow"}, "F"],
  [1704413229045, "toLocaleDateString", {"year":"numeric"}, "2024"],
  [1704413229045, "toLocaleDateString", {"day":"numeric"}, "5"],
  [1704413229045, "toLocaleDateString", {"month":"numeric","day":"numeric"}, "1/5"],
  [1704413229045, "toLocaleDateString", {"year":"numeric","month":"numeric"}, "1/2024"],
  [1704413229045, "toLocaleDateString", {"weekday":"short","month":"numeric","day":"numeric","year":"numeric"}, "Fri, 1/5/2024"],
  [1704413229045, "toLocaleDateString", {"weekday":"long","month":"long","day":"numeric"}, "Friday, January 5"],
  [1704413229045, "toLocaleDateString", {"weekday":"long","day":"numeric"}, "5 Friday"],
  [1704413229045, "toLocaleDateString", {"weekday":"short","year":"numeric"}, "2024 Fri"],
  [1704413229045, "toLocaleDateString", {"weekday":"long","month":"long"}, "January Friday"],
  [1704413229045, "toLocaleDateString", {"month":"long","day":"2-digit"}, "January 05"],
  [1704413229045, "toLocaleDateString", {"year":"2-digit","month":"long"}, "January 24"],
  [1704413229045, "toLocaleDateString", {"year":"numeric","month":"short","day":"2-digit"}, "Jan 05, 2024"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric"}, "12 AM"],
  [1704413229045, "toLocaleTimeString", {"hour":"2-digit"}, "12 AM"],
  [1704413229045, "toLocaleTimeString", {"minute":"numeric"}, "7"],
  [1704413229045, "toLocaleTimeString", {"second":"numeric"}, "9"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","minute":"numeric"}, "12:07 AM"],
  [1704413229045, "toLocaleTimeString", {"hour":"2-digit","minute":"2-digit"}, "12:07 AM"],
  [1704413229045, "toLocaleTimeString", {"minute":"2-digit","second":"2-digit"}, "07:09"],
  [1704413229045, "toLocaleTimeString", {"minute":"numeric","second":"numeric"}, "07:09"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","hour12":false}, "00:07"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","hour12":false}, "00"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","second":"numeric","hour12":false}, "00:07:09"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","second":"numeric","fractionalSecondDigits":3}, "12:07:09.045 AM"],
  [1704413229045, "toLocaleTimeString", {"second":"numeric","fractionalSecondDigits":2}, "9.04"],
  [1704413229045, "toLocaleTimeString", {"timeZoneName":"short"}, "12:07:09 AM UTC"],
  [1704413229045, "toLocaleTimeString", {"timeZoneName":"long"}, "12:07:09 AM Coordinated Universal Time"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","timeZoneName":"short"}, "12 AM UTC"],
  [1704413229045, "toLocaleString", {"year":"numeric","month":"long","day":"numeric","hour":"numeric","minute":"numeric"}, "January 5, 2024 at 12:07 AM"],
  [1704413229045, "toLocaleString", {"month":"short","day":"numeric","hour":"numeric","minute":"2-digit"}, "Jan 5, 12:07 AM"],
  [1704413229045, "toLocaleString", {"year":"numeric","month":"numeric","day":"numeric","hour":"numeric"}, "1/5/2024, 12 AM"],
  [1704413229045, "toLocaleString", {"weekday":"long","hour":"numeric","minute":"numeric"}, "Friday 12:07 AM"],
  [1704413229045, "toLocaleString", {"weekday":"short","month":"short","day":"numeric","hour":"numeric","minute":"2-digit"}, "Fri, Jan 5, 12:07 AM"],
  [1704413229045, "toLocaleString", {"month":"2-digit","day":"2-digit"}, "01/05"],
  [1704413229045, "toLocaleString", {"hour":"numeric"}, "12 AM"],
  [1704413229045, "toLocaleDateString", {"hour":"numeric"}, "1/5/2024, 12 AM"],
  [1704413229045, "toLocaleDateString", {"weekday":"long","hour":"numeric","minute":"numeric"}, "Friday 12:07 AM"],
  [1704413229045, "toLocaleTimeString", {"year":"numeric"}, "2024, 12:07:09 AM"],
  [1704413229045, "toLocaleString", {"hour12":true,"hour":"numeric","minute":"numeric","hourCycle":"h23"}, "12:07 AM"],
  [1704413229045, "toLocaleString", {"hour":"2-digit","hour12":true}, "12 AM"],
  [1704413229045, "toLocaleString", {"timeZoneName":"short"}, "1/5/2024, 12:07:09 AM UTC"],
  [1703516645006, "toLocaleString", {}, "12/25/2023, 3:04:05 PM"],
  [1703516645006, "toLocaleDateString", {}, "12/25/2023"],
  [1703516645006, "toLocaleTimeString", {}, "3:04:05 PM"],
  [1703516645006, "toLocaleString", {"hour12":false}, "12/25/2023, 15:04:05"],
  [1703516645006, "toLocaleTimeString", {"hour12":false}, "15:04:05"],
  [1703516645006, "toLocaleTimeString", {"hourCycle":"h23"}, "15:04:05"],
  [1703516645006, "toLocaleTimeString", {"hourCycle":"h24"}, "15:04:05"],
  [1703516645006, "toLocaleString", {"dateStyle":"full"}, "Monday, December 25, 2023"],
  [1703516645006, "toLocaleString", {"dateStyle":"long"}, "December 25, 2023"],
  [1703516645006, "toLocaleString", {"dateStyle":"medium"}, "Dec 25, 2023"],
  [1703516645006, "toLocaleString", {"dateStyle":"short"}, "12/25/23"],
  [1703516645006, "toLocaleString", {"timeStyle":"long"}, "3:04:05 PM UTC"],
  [1703516645006, "toLocaleString", {"timeStyle":"medium"}, "3:04:05 PM"],
  [1703516645006, "toLocaleString", {"timeStyle":"short"}, "3:04 PM"],
  [1703516645006, "toLocaleString", {"dateStyle":"medium","timeStyle":"short"}, "Dec 25, 2023, 3:04 PM"],
  [1703516645006, "toLocaleString", {"dateStyle":"full","timeStyle":"long"}, "Monday, December 25, 2023 at 3:04:05 PM UTC"],
  [1703516645006, "toLocaleDateString", {"dateStyle":"long"}, "December 25, 2023"],
  [1703516645006, "toLocaleTimeString", {"timeStyle":"short"}, "3:04 PM"],
  [1703516645006, "toLocaleDateString", {"year":"numeric","month":"long","day":"numeric"}, "December 25, 2023"],
  [1703516645006, "toLocaleDateString", {"weekday":"long","year":"numeric","month":"long","day":"numeric"}, "Monday, December 25, 2023"],
  [1703516645006, "toLocaleDateString", {"weekday":"short","year":"numeric","month":"short","day":"numeric"}, "Mon, Dec 25, 2023"],
  [1703516645006, "toLocaleDateString", {"month":"short","day":"numeric"}, "Dec 25"],
  [1703516645006, "toLocaleDateString", {"month":"long","year":"numeric"}, "December 2023"],
  [1703516645006, "toLocaleDateString", {"month":"long"}, "December"],
  [1703516645006, "toLocaleDateString", {"weekday":"long"}, "Monday"],
  [1703516645006, "toLocaleDateString", {"year":"2-digit","month":"2-digit","day":"2-digit"}, "12/25/23"],
  [1703516645006, "toLocaleDateString", {"month":"narrow"}, "D"],
  [1703516645006, "toLocaleDateString", {"weekday":"narrow"}, "M"],
  [1703516645006, "toLocaleDateString", {"year":"numeric"}, "2023"],
  [1703516645006, "toLocaleDateString", {"day":"numeric"}, "25"],
  [1703516645006, "toLocaleDateString", {"month":"numeric","day":"numeric"}, "12/25"],
  [1703516645006, "toLocaleDateString", {"year":"numeric","month":"numeric"}, "12/2023"],
  [1703516645006, "toLocaleDateString", {"weekday":"short","month":"numeric","day":"numeric","year":"numeric"}, "Mon, 12/25/2023"],
  [1703516645006, "toLocaleDateString", {"weekday":"long","month":"long","day":"numeric"}, "Monday, December 25"],
  [1703516645006, "toLocaleDateString", {"weekday":"long","day":"numeric"}, "25 Monday"],
  [1703516645006, "toLocaleDateString", {"weekday":"short","year":"numeric"}, "2023 Mon"],
  [1703516645006, "toLocaleDateString", {"weekday":"long","month":"long"}, "December Monday"],
  [1703516645006, "toLocaleDateString", {"month":"long","day":"2-digit"}, "December 25"],
  [1703516645006, "toLocaleDateString", {"year":"2-digit","month":"long"}, "December 23"],
  [1703516645006, "toLocaleDateString", {"year":"numeric","month":"short","day":"2-digit"}, "Dec 25, 2023"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric"}, "3 PM"],
  [1703516645006, "toLocaleTimeString", {"hour":"2-digit"}, "03 PM"],
  [1703516645006, "toLocaleTimeString", {"minute":"numeric"}, "4"],
  [1703516645006, "toLocaleTimeString", {"second":"numeric"}, "5"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","minute":"numeric"}, "3:04 PM"],
  [1703516645006, "toLocaleTimeString", {"hour":"2-digit","minute":"2-digit"}, "03:04 PM"],
  [1703516645006, "toLocaleTimeString", {"minute":"2-digit","second":"2-digit"}, "04:05"],
  [1703516645006, "toLocaleTimeString", {"minute":"numeric","second":"numeric"}, "04:05"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","hour12":false}, "15:04"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","hour12":false}, "15"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","second":"numeric","hour12":false}, "15:04:05"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","second":"numeric","fractionalSecondDigits":3}, "3:04:05.006 PM"],
  [1703516645006, "toLocaleTimeString", {"second":"numeric","fractionalSecondDigits":2}, "5.00"],
  [1703516645006, "toLocaleTimeString", {"timeZoneName":"short"}, "3:04:05 PM UTC"],
  [1703516645006, "toLocaleTimeString", {"timeZoneName":"long"}, "3:04:05 PM Coordinated Universal Time"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","timeZoneName":"short"}, "3 PM UTC"],
  [1703516645006, "toLocaleString", {"year":"numeric","month":"long","day":"numeric","hour":"numeric","minute":"numeric"}, "December 25, 2023 at 3:04 PM"],
  [1703516645006, "toLocaleString", {"month":"short","day":"numeric","hour":"numeric","minute":"2-digit"}, "Dec 25, 3:04 PM"],
  [1703516645006, "toLocaleString", {"year":"numeric","month":"numeric","day":"numeric","hour":"numeric"}, "12/25/2023, 3 PM"],
  [1703516645006, "toLocaleString", {"weekday":"long","hour":"numeric","minute":"numeric"}, "Monday 3:04 PM"],
  [1703516645006, "toLocaleString", {"weekday":"short","month":"short","day":"numeric","hour":"numeric","minute":"2-digit"}, "Mon, Dec 25, 3:04 PM"],
  [1703516645006, "toLocaleString", {"month":"2-digit","day":"2-digit"}, "12/25"],
  [1703516645006, "toLocaleString", {"hour":"numeric"}, "3 PM"],
  [1703516645006, "toLocaleDateString", {"hour":"numeric"}, "12/25/2023, 3 PM"],
  [1703516645006, "toLocaleDateString", {"weekday":"long","hour":"numeric","minute":"numeric"}, "Monday 3:04 PM"],
  [1703516645006, "toLocaleTimeString", {"year":"numeric"}, "2023, 3:04:05 PM"],
  [1703516645006, "toLocaleString", {"hour12":true,"hour":"numeric","minute":"numeric","hourCycle":"h23"}, "3:04 PM"],
  [1703516645006, "toLocaleString", {"hour":"2-digit","hour12":true}, "03 PM"],
  [1703516645006, "toLocaleString", {"timeZoneName":"short"}, "12/25/2023, 3:04:05 PM UTC"],
  [1625400000000, "toLocaleString", {}, "7/4/2021, 12:00:00 PM"],
  [1625400000000, "toLocaleDateString", {}, "7/4/2021"],
  [1625400000000, "toLocaleTimeString", {}, "12:00:00 PM"],
  [1625400000000, "toLocaleString", {"hour12":false}, "7/4/2021, 12:00:00"],
  [1625400000000, "toLocaleTimeString", {"hour12":false}, "12:00:00"],
  [1625400000000, "toLocaleTimeString", {"hourCycle":"h23"}, "12:00:00"],
  [1625400000000, "toLocaleTimeString", {"hourCycle":"h24"}, "12:00:00"],
  [1625400000000, "toLocaleString", {"dateStyle":"full"}, "Sunday, July 4, 2021"],
  [1625400000000, "toLocaleString", {"dateStyle":"long"}, "July 4, 2021"],
  [1625400000000, "toLocaleString", {"dateStyle":"medium"}, "Jul 4, 2021"],
  [1625400000000, "toLocaleString", {"dateStyle":"short"}, "7/4/21"],
  [1625400000000, "toLocaleString", {"timeStyle":"long"}, "12:00:00 PM UTC"],
  [1625400000000, "toLocaleString", {"timeStyle":"medium"}, "12:00:00 PM"],
  [1625400000000, "toLocaleString", {"timeStyle":"short"}, "12:00 PM"],
  [1625400000000, "toLocaleString", {"dateStyle":"medium","timeStyle":"short"}, "Jul 4, 2021, 12:00 PM"],
  [1625400000000, "toLocaleString", {"dateStyle":"full","timeStyle":"long"}, "Sunday, July 4, 2021 at 12:00:00 PM UTC"],
  [1625400000000, "toLocaleDateString", {"dateStyle":"long"}, "July 4, 2021"],
  [1625400000000, "toLocaleTimeString", {"timeStyle":"short"}, "12:00 PM"],
  [1625400000000, "toLocaleDateString", {"year":"numeric","month":"long","day":"numeric"}, "July 4, 2021"],
  [1625400000000, "toLocaleDateString", {"weekday":"long","year":"numeric","month":"long","day":"numeric"}, "Sunday, July 4, 2021"],
  [1625400000000, "toLocaleDateString", {"weekday":"short","year":"numeric","month":"short","day":"numeric"}, "Sun, Jul 4, 2021"],
  [1625400000000, "toLocaleDateString", {"month":"short","day":"numeric"}, "Jul 4"],
  [1625400000000, "toLocaleDateString", {"month":"long","year":"numeric"}, "July 2021"],
  [1625400000000, "toLocaleDateString", {"month":"long"}, "July"],
  [1625400000000, "toLocaleDateString", {"weekday":"long"}, "Sunday"],
  [1625400000000, "toLocaleDateString", {"year":"2-digit","month":"2-digit","day":"2-digit"}, "07/04/21"],
  [1625400000000, "toLocaleDateString", {"month":"narrow"}, "J"],
  [1625400000000, "toLocaleDateString", {"weekday":"narrow"}, "S"],
  [1625400000000, "toLocaleDateString", {"year":"numeric"}, "2021"],
  [1625400000000, "toLocaleDateString", {"day":"numeric"}, "4"],
  [1625400000000, "toLocaleDateString", {"month":"numeric","day":"numeric"}, "7/4"],
  [1625400000000, "toLocaleDateString", {"year":"numeric","month":"numeric"}, "7/2021"],
  [1625400000000, "toLocaleDateString", {"weekday":"short","month":"numeric","day":"numeric","year":"numeric"}, "Sun, 7/4/2021"],
  [1625400000000, "toLocaleDateString", {"weekday":"long","month":"long","day":"numeric"}, "Sunday, July 4"],
  [1625400000000, "toLocaleDateString", {"weekday":"long","day":"numeric"}, "4 Sunday"],
  [1625400000000, "toLocaleDateString", {"weekday":"short","year":"numeric"}, "2021 Sun"],
  [1625400000000, "toLocaleDateString", {"weekday":"long","month":"long"}, "July Sunday"],
  [1625400000000, "toLocaleDateString", {"month":"long","day":"2-digit"}, "July 04"],
  [1625400000000, "toLocaleDateString", {"year":"2-digit","month":"long"}, "July 21"],
  [1625400000000, "toLocaleDateString", {"year":"numeric","month":"short","day":"2-digit"}, "Jul 04, 2021"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric"}, "12 PM"],
  [1625400000000, "toLocaleTimeString", {"hour":"2-digit"}, "12 PM"],
  [1625400000000, "toLocaleTimeString", {"minute":"numeric"}, "0"],
  [1625400000000, "toLocaleTimeString", {"second":"numeric"}, "0"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric","minute":"numeric"}, "12:00 PM"],
  [1625400000000, "toLocaleTimeString", {"hour":"2-digit","minute":"2-digit"}, "12:00 PM"],
  [1625400000000, "toLocaleTimeString", {"minute":"2-digit","second":"2-digit"}, "00:00"],
  [1625400000000, "toLocaleTimeString", {"minute":"numeric","second":"numeric"}, "00:00"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","hour12":false}, "12:00"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric","hour12":false}, "12"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","second":"numeric","hour12":false}, "12:00:00"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric","minute":"numeric","second":"numeric","fractionalSecondDigits":3}, "12:00:00.000 PM"],
  [1625400000000, "toLocaleTimeString", {"second":"numeric","fractionalSecondDigits":2}, "0.00"],
  [1625400000000, "toLocaleTimeString", {"timeZoneName":"short"}, "12:00:00 PM UTC"],
  [1625400000000, "toLocaleTimeString", {"timeZoneName":"long"}, "12:00:00 PM Coordinated Universal Time"],
  [1625400000000, "toLocaleTimeString", {"hour":"numeric","timeZoneName":"short"}, "12 PM UTC"],
  [1625400000000, "toLocaleString", {"year":"numeric","month":"long","day":"numeric","hour":"numeric","minute":"numeric"}, "July 4, 2021 at 12:00 PM"],
  [1625400000000, "toLocaleString", {"month":"short","day":"numeric","hour":"numeric","minute":"2-digit"}, "Jul 4, 12:00 PM"],
  [1625400000000, "toLocaleString", {"year":"numeric","month":"numeric","day":"numeric","hour":"numeric"}, "7/4/2021, 12 PM"],
  [1625400000000, "toLocaleString", {"weekday":"long","hour":"numeric","minute":"numeric"}, "Sunday 12:00 PM"],
  [1625400000000, "toLocaleString", {"weekday":"short","month":"short","day":"numeric","hour":"numeric","minute":"2-digit"}, "Sun, Jul 4, 12:00 PM"],
  [1625400000000, "toLocaleString", {"month":"2-digit","day":"2-digit"}, "07/04"],
  [1625400000000, "toLocaleString", {"hour":"numeric"}, "12 PM"],
  [1625400000000, "toLocaleDateString", {"hour":"numeric"}, "7/4/2021, 12 PM"],
  [1625400000000, "toLocaleDateString", {"weekday":"long","hour":"numeric","minute":"numeric"}, "Sunday 12:00 PM"],
  [1625400000000, "toLocaleTimeString", {"year":"numeric"}, "2021, 12:00:00 PM"],
  [1625400000000, "toLocaleString", {"hour12":true,"hour":"numeric","minute":"numeric","hourCycle":"h23"}, "12:00 PM"],
  [1625400000000, "toLocaleString", {"hour":"2-digit","hour12":true}, "12 PM"],
  [1625400000000, "toLocaleString", {"timeZoneName":"short"}, "7/4/2021, 12:00:00 PM UTC"],
  [1718000000000, "toLocaleDateString", {"month":"narrow","day":"numeric"}, "J 10"],
  [1718000000000, "toLocaleDateString", {"month":"narrow","year":"numeric"}, "J 2024"],
  [1718000000000, "toLocaleDateString", {"month":"narrow","day":"numeric","year":"2-digit"}, "J 10, 24"],
  [1704413229045, "toLocaleTimeString", {"hourCycle":"h11"}, "12:07:09 AM"],
  [1704413229045, "toLocaleTimeString", {"hour":"numeric","hourCycle":"h11"}, "0 AM"],
  [1704413229045, "toLocaleString", {"hour":"numeric","hourCycle":"h24"}, "24"],
  [1704413229045, "toLocaleTimeString", {"hour":"2-digit","minute":"2-digit","hourCycle":"h24"}, "24:07"],
  [1704413229045, "toLocaleString", {"timeStyle":"short","hourCycle":"h24"}, "24:07"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","hourCycle":"h24"}, "15"],
  [1704413229045, "toLocaleString", {"hour":"numeric","hourCycle":"h24","hour12":true}, "12 AM"],
  [1703516645006, "toLocaleString", {"hourCycle":"h11","timeZone":"America/New_York"}, "12/25/2023, 10:04:05 AM"],
  [1703516645006, "toLocaleTimeString", {"hour":"numeric","minute":"2-digit","hourCycle":"h11"}, "3:04 PM"],
  [1703516645006, "toLocaleTimeString", {"fractionalSecondDigits":3}, "006"],
  [1703516645006, "toLocaleTimeString", {"minute":"numeric","fractionalSecondDigits":2}, "04:05.00"],
  [1703516645006, "toLocaleString", {"weekday":"long","fractionalSecondDigits":3}, "Monday, 006"],
  [0, "toLocaleString", {"timeZone":"UTC","timeZoneName":"shortOffset"}, "1/1/1970, 12:00:00 AM GMT+0"],
  [0, "toLocaleString", {"timeZone":"UTC","timeZoneName":"longOffset"}, "1/1/1970, 12:00:00 AM GMT+00:00"],
  [1700000000123, "toLocaleString", {"timeZone":"Europe/London","timeZoneName":"shortOffset"}, "11/14/2023, 10:13:20 PM GMT+0"],
  [1700000000123, "toLocaleString", {"timeZone":"UTC","timeZoneName":"longGeneric"}, "11/14/2023, 10:13:20 PM GMT+00:00"],
];

describe("Date toLocaleString, toLocaleDateString and toLocaleTimeString", () => {
  test("write dates and times the way en-US does, for every option set in the table", async () => {
    const lines = CASES.map(
      ([time, method, options]) =>
        `try { out.push(new Date(${time}).${method}("en-US", { timeZone: "UTC", ...${JSON.stringify(options)} })) } catch (e) { out.push("error: " + e.message) }`,
    );
    const result = await wide.execute(`const out = [];\n${lines.join("\n")}\nreturn JSON.stringify(out)`);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const got: string[] = JSON.parse(result.result);
    const wrong = CASES.flatMap(([time, method, options, expected], i) =>
      got[i] === expected ? [] : [`${time} ${method} ${JSON.stringify(options)}: got ${JSON.stringify(got[i])}, want ${JSON.stringify(expected)}`],
    );

    expect(wrong).toEqual([]);
  });

  test("with no locale they write en-US", async () => {
    expect(await value(`return new Date(Date.UTC(2024, 0, 5, 13, 7, 9)).toLocaleString(undefined, { timeZone: "UTC" })`)).toBe(
      "1/5/2024, 1:07:09 PM",
    );
    expect(await value(`return new Date(Date.UTC(2024, 0, 5, 13, 7, 9)).toLocaleDateString("en", { timeZone: "UTC" })`)).toBe("1/5/2024");
    expect(await value(`return new Date(Date.UTC(2024, 0, 5, 13, 7, 9)).toLocaleTimeString(["en-US"], { timeZone: "UTC" })`)).toBe(
      "1:07:09 PM",
    );
  });

  test("use the local time when no time zone is given", async () => {
    expect(await value(`return new Date(2024, 0, 5, 13, 7, 9).toLocaleString()`)).toBe("1/5/2024, 1:07:09 PM");
    expect(await value(`return new Date(2024, 0, 5, 13, 7, 9).toLocaleDateString()`)).toBe("1/5/2024");
    expect(await value(`return new Date(2024, 0, 5, 0, 7, 9).toLocaleTimeString()`)).toBe("12:07:09 AM");
    expect(
      await value(`return new Date(2024, 6, 4, 9, 5).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })`),
    ).toBe("Thursday, July 4");
  });

  test("know the time zone UTC under its other names", async () => {
    for (const zone of ["UTC", "utc", "GMT", "Etc/UTC", "Etc/GMT"]) {
      expect(await value(`return new Date(Date.UTC(2024, 0, 5, 23, 30)).toLocaleDateString("en-US", { timeZone: ${JSON.stringify(zone)}, day: "numeric" })`)).toBe(
        "5",
      );
    }
  });

  test("tell the time in a named zone, summer and winter", async () => {
    const at = (iso: string, zone: string, options = "") =>
      value(`return new Date("${iso}").toLocaleString("en-US", { timeZone: "${zone}"${options} })`);

    expect(await at("2024-01-01T00:00:00Z", "Asia/Tokyo")).toBe("1/1/2024, 9:00:00 AM");
    expect(await at("2024-01-01T00:00:00Z", "America/New_York")).toBe("12/31/2023, 7:00:00 PM");
    expect(await at("2024-07-01T12:00:00Z", "America/New_York")).toBe("7/1/2024, 8:00:00 AM");
    expect(await at("2024-01-01T12:00:00Z", "Asia/Kathmandu", ', hour: "numeric", minute: "2-digit"')).toBe("5:45 PM");
    expect(await at("2024-01-01T12:00:00Z", "Pacific/Kiritimati", ', dateStyle: "medium", timeStyle: "short"')).toBe(
      "Jan 2, 2024, 2:00 AM",
    );
    // the offset changes at 07:00 UTC on 10 March 2024
    const clock = ', hour: "numeric", minute: "numeric", timeZoneName: "short"';
    expect(await at("2024-03-10T06:59:00Z", "America/New_York", clock)).toBe("1:59 AM EST");
    expect(await at("2024-03-10T07:00:00Z", "America/New_York", clock)).toBe("3:00 AM EDT");
  });

  test("tell the weekday and the date in a named zone before the year 1, as Node does", async () => {
    const at = (time: number, zone: string, options: string) => value(`return new Date(${time}).toLocaleString("en-US", { timeZone: "${zone}"${options} })`);

    expect(await at(-62135596800000, "America/New_York", ', weekday: "long"')).toBe("Sunday");
    expect(await at(-62135596800000, "Asia/Tokyo", ', dateStyle: "full", timeStyle: "long"')).toBe(
      "Monday, January 1, 1 at 9:18:59 AM GMT+9:18:59",
    );
    expect(await at(-62167219200001, "America/New_York", ', weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric"')).toBe(
      "Friday, December 31, 2 at 7:03 PM",
    );
  });

  test("tell the time in a named zone with the other methods and Intl.DateTimeFormat", async () => {
    expect(
      await value(`return new Date("2024-01-01T23:30:00Z").toLocaleDateString("en-US", { timeZone: "Asia/Tokyo", weekday: "long", day: "numeric" })`),
    ).toBe("2 Tuesday");
    expect(await value(`return new Date("2024-01-01T12:00:00Z").toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles" })`)).toBe(
      "4:00:00 AM",
    );
    expect(
      await value(
        `return new Intl.DateTimeFormat("en-US", { timeZone: "Europe/London", hour: "numeric", minute: "numeric" }).format(new Date("2024-07-01T12:00:00Z"))`,
      ),
    ).toBe("1:00 PM");
  });

  test("put a comma after a weekday before a time that has a zone name", async () => {
    const at = (options: string) => value(`return new Date(Date.UTC(2024, 0, 5, 13, 7, 9)).toLocaleString("en-US", { ${options} })`);

    expect(await at(`timeZone: "UTC", weekday: "short", hour: "numeric"`)).toBe("Fri 1 PM");
    expect(await at(`timeZone: "UTC", weekday: "short", hour: "numeric", timeZoneName: "short"`)).toBe("Fri, 1 PM UTC");
    expect(await at(`timeZone: "UTC", weekday: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short"`)).toBe("Fri, 1:07 PM UTC");
  });

  test("name the zone after a date with no time in it", async () => {
    const at = (options: string) => value(`return new Date(0).toLocaleDateString("en-US", { ${options} })`);

    expect(await at(`timeZone: "America/New_York", timeZoneName: "short"`)).toBe("12/31/1969, EST");
    expect(await at(`timeZone: "America/New_York", timeZoneName: "long"`)).toBe("12/31/1969, Eastern Standard Time");
    expect(await at(`timeZone: "America/New_York", timeZoneName: "short", weekday: "long"`)).toBe("Wednesday, EST");
    expect(await at(`timeZone: "America/New_York", timeZoneName: "short", month: "long"`)).toBe("December at EST");
    expect(await at(`timeZone: "UTC", timeZoneName: "long"`)).toBe("1/1/1970, Coordinated Universal Time");
    expect(await at(`timeZone: "Etc/GMT+5", timeZoneName: "short"`)).toBe("12/31/1969, GMT-5");
  });

  test("name the zone as the host's time zone data does", async () => {
    // Against the host itself, not literals: these names come from the host's
    // ICU. A zero offset is pinned to GMT+0 by the sandbox, as Node spells it,
    // so that case is a literal in the table above instead.
    const noon = new Date("2024-01-01T12:00:00Z");
    const cases: Intl.DateTimeFormatOptions[] = [
      { timeZone: "America/New_York", hour: "numeric", timeZoneName: "long" },
      { timeZone: "Asia/Tokyo", hour: "numeric", timeZoneName: "shortOffset" },
      { timeZone: "Asia/Tokyo", hour: "numeric", timeZoneName: "longOffset" },
      { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "full" },
    ];
    for (const options of cases) {
      expect(await value(`return new Date("2024-01-01T12:00:00Z").toLocaleString("en-US", ${JSON.stringify(options)})`)).toBe(
        noon.toLocaleString("en-US", options),
      );
    }
    expect(noon.toLocaleString("en-US", cases[0])).toBe("7 AM Eastern Standard Time");
  });

  test("name the zone of local time when asked to", async () => {
    const host = new Intl.DateTimeFormat("en-US", { hour: "numeric", timeZoneName: "short" });
    const expected = host.format(new Date(2024, 0, 1, 12)).replace(/^12 PM /, "");

    expect(await value(`return new Date(2024, 0, 1, 12).toLocaleTimeString("en-US", { hour: "numeric", timeZoneName: "short" })`)).toBe(
      `12 PM ${expected}`,
    );
  });

  test("refuse a time zone that does not exist, as a browser does", async () => {
    expect(await value(`new Date(0).toLocaleString("en-US", { timeZone: "Nope/Zone" })`)).toBe(
      "error: RangeError: Invalid time zone specified: Nope/Zone",
    );
    expect(await value(`new Intl.DateTimeFormat("en-US", { timeZone: "Nope/Zone" })`)).toMatch(/^error: RangeError: Invalid time zone/);
    expect(await value(`new Date(0).toLocaleString("de-DE", { timeZone: "Nope/Zone" })`)).toBe(
      "error: RangeError: Invalid time zone specified: Nope/Zone",
    );
  });

  test("write an invalid date as Invalid Date", async () => {
    expect(await value(`return new Date(NaN).toLocaleString("en-US", { month: "long" })`)).toBe("Invalid Date");
    expect(await value(`return new Date(NaN).toLocaleString("en-US", { timeZone: "Nope/Zone", month: "long" })`)).toBe("Invalid Date");
    expect(await value(`return new Date(NaN).toLocaleDateString("en-US", { month: "bad" })`)).toBe("Invalid Date");
  });

  test("refuse an empty time zone, as a browser does", async () => {
    const empty = "error: RangeError: Invalid time zone specified: ";
    expect(await value(`new Date(0).toLocaleString("en-US", { timeZone: "" })`)).toBe(empty);
    expect(await value(`new Date(0).toLocaleString("en-US", { timeZone: "", era: "short" })`)).toBe(empty);
    expect(await value(`new Date(0).toLocaleString("de-DE", { timeZone: "" })`)).toBe(empty);
    expect(await value(`new Intl.DateTimeFormat("en-US", { timeZone: "" })`)).toBe(empty);
  });

  test("refuse a value an option does not take, as a browser does", async () => {
    expect(await value(`new Date(0).toLocaleDateString("en-US", { month: "bad" })`)).toMatch(/^error: RangeError: .*month/);
    expect(await value(`new Date(0).toLocaleTimeString("en-US", { hour12: false, hourCycle: "h9" })`)).toMatch(/^error: RangeError: .*hourCycle/);
  });

  test("refuse a style mixed with single fields, or one that does not fit the method", async () => {
    expect(await value(`new Date(0).toLocaleString("en-US", { dateStyle: "full", year: "numeric" })`)).toMatch(/^error: TypeError/);
    expect(await value(`new Date(0).toLocaleTimeString("en-US", { dateStyle: "full" })`)).toMatch(/^error: TypeError/);
    expect(await value(`new Date(0).toLocaleDateString("en-US", { timeStyle: "short" })`)).toMatch(/^error: TypeError/);
  });

  test("name the clash of a style and a field as Node does", async () => {
    expect(await value(`new Date(0).toLocaleDateString("en-US", { dateStyle: "full", weekday: "long" })`)).toBe(
      "error: TypeError: Invalid option : option",
    );
    expect(await value(`new Date(0).toLocaleTimeString("en-US", { timeStyle: "full", hour: "numeric" })`)).toBe(
      "error: TypeError: Invalid option : option",
    );
    expect(await value(`new Date(0).toLocaleString("en-US", { dateStyle: "full", timeZoneName: "short" })`)).toBe(
      "error: TypeError: Invalid option : option",
    );
    expect(await value(`new Date(0).toLocaleString("en-US", { dateStyle: "full", era: "short" })`)).toBe(
      "error: TypeError: Invalid option : option",
    );
    expect(await value(`new Date(0).toLocaleTimeString("en-US", { timeStyle: "short", dayPeriod: "short" })`)).toBe(
      "error: TypeError: Invalid option : option",
    );
  });

  test("leave what they cannot do to the engine, as before", async () => {
    // another language and an era
    for (const call of [
      `new Date(0).toLocaleDateString("de-DE")`,
      `new Date(0).toLocaleDateString("en-US", { era: "short" })`,
    ]) {
      expect(await value(`return typeof ${call}`)).toBe("string");
    }
  });

  test("keep the clock of the time zone asked for when the engine writes the date", async () => {
    // The engine writes the local clock, so a date given a zone it cannot write is shown at that zone's clock.
    expect(
      await value(`
        return [
          new Date(0).toLocaleTimeString("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit", dayPeriod: "short" }),
          new Date(0).toLocaleTimeString("en-US", { timeZone: "Asia/Tokyo", hour: "numeric", minute: "2-digit", dayPeriod: "short" }),
          new Intl.DateTimeFormat("en-US", { timeZone: "UTC", era: "short", year: "numeric" }).format(new Date(0)),
          new Date(Date.UTC(2024, 6, 4, 15, 5)).toLocaleString("de-DE", { timeZone: "UTC" }),
        ].join("|");
      `),
    ).toBe("12:00:00 AM|09:00:00 AM|01/01/1970|4.7.2024, 15:05:00");
  });

  test("keep their length and name, and are not enumerable", async () => {
    expect(
      await value(`
        return ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"]
          .map((name) => [Date.prototype[name].name, Date.prototype[name].length, Object.keys(Date.prototype).includes(name)].join())
          .join(" ");
      `),
    ).toBe("toLocaleString,0,false toLocaleDateString,0,false toLocaleTimeString,0,false");
  });

  test("throw on something that is not a date", async () => {
    expect(await value(`Date.prototype.toLocaleString.call({}, "en-US")`)).toMatch(/^error: TypeError/);
  });
});

describe("Intl.DateTimeFormat", () => {
  test("formats the date part by default, and takes the options of toLocaleString", async () => {
    expect(
      await value(`
        const when = Date.UTC(2024, 0, 5, 13, 7, 9);
        return [
          new Intl.DateTimeFormat("en-US", { timeZone: "UTC" }).format(when),
          new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric" }).format(when),
          new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric" }).format(new Date(when)),
          Intl.DateTimeFormat("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }).format(when),
        ].join(" | ");
      `),
    ).toBe("1/5/2024 | 1 PM | January 5 | Jan 5, 2024, 1:07 PM");
  });

  test("write only the date, in another language, when only a date is asked for", async () => {
    expect(
      await value(`
        const when = Date.UTC(2024, 0, 5, 13, 7, 9);
        return [
          new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" }).format(when),
          new Intl.DateTimeFormat("de-DE", { timeZone: "UTC" }).format(when),
        ].join(" | ");
      `),
    ).toBe("05/01/2024 | 5.1.2024");
  });

  test("has a format that works detached, and one for now when it is given nothing", async () => {
    expect(
      await value(`
        const format = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric" }).format;
        return [[Date.UTC(2020, 5, 1), Date.UTC(2021, 5, 1)].map(format).join(), /^\\d+$/.test(format())].join();
      `),
    ).toBe("2020,2021,true");
  });

  test("refuses a time that is not one, as format of a browser does", async () => {
    expect(await value(`new Intl.DateTimeFormat("en-US").format(NaN)`)).toMatch(/^error: RangeError/);
    expect(await value(`new Intl.DateTimeFormat("en-US").format(new Date(NaN))`)).toMatch(/^error: RangeError/);
  });

  test("checks its options when it is made", async () => {
    expect(await value(`new Intl.DateTimeFormat("en-US", { month: "bad" })`)).toMatch(/^error: RangeError/);
  });
});

describe("years above 9999", () => {
  test("are written in full by every method, as Node writes them", async () => {
    expect(
      await value(`
        const d = new Date(253402300800000);
        return [
          d.toLocaleString("en-US", { timeZone: "UTC" }),
          d.toLocaleDateString("en-US", { timeZone: "UTC" }),
          d.toLocaleDateString("en-US", { timeZone: "UTC", year: "2-digit" }),
          d.toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "full" }),
          new Date(1e15).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", year: "numeric" }),
        ].join("|");
      `),
    ).toBe("1/1/10000, 12:00:00 AM|1/1/10000|00|Saturday, January 1, 10000|Sep 33658");
  });
});

describe("dates in the seven languages with numbers, checked against Node 26.13", () => {
  test("write the numeric date and time of each language, with its separators and padding", async () => {
    expect(
      await value(`
        const when = [Date.UTC(2024, 0, 5, 4, 7, 9), Date.UTC(2023, 11, 31, 23, 59, 59), Date.UTC(2000, 1, 29, 13, 30, 0), Date.UTC(2024, 6, 9, 0, 0, 5)];
        const out = [];
        for (const t of ["ru", "uk", "az", "tr", "de", "fr", "es"]) {
          out.push(when.map((d) => new Date(d).toLocaleString(t, { timeZone: "UTC" })).join(" | "));
          out.push(when.map((d) => new Date(d).toLocaleDateString(t, { timeZone: "UTC", year: "numeric", month: "2-digit", day: "numeric" })).join(" | "));
          out.push(when.map((d) => new Date(d).toLocaleTimeString(t, { timeZone: "UTC", hour: "numeric", minute: "2-digit", second: "2-digit" })).join(" | "));
        }
        return out.join("\\n");
      `),
    ).toBe("05.01.2024, 04:07:09 | 31.12.2023, 23:59:59 | 29.02.2000, 13:30:00 | 09.07.2024, 00:00:05\n5.01.2024 | 31.12.2023 | 29.02.2000 | 9.07.2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05\n05.01.2024, 04:07:09 | 31.12.2023, 23:59:59 | 29.02.2000, 13:30:00 | 09.07.2024, 00:00:05\n05.01.2024 | 31.12.2023 | 29.02.2000 | 09.07.2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05\n05.01.2024, 04:07:09 | 31.12.2023, 23:59:59 | 29.02.2000, 13:30:00 | 09.07.2024, 00:00:05\n05.01.2024 | 31.12.2023 | 29.02.2000 | 09.07.2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05\n05.01.2024 04:07:09 | 31.12.2023 23:59:59 | 29.02.2000 13:30:00 | 09.07.2024 00:00:05\n5.01.2024 | 31.12.2023 | 29.02.2000 | 9.07.2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05\n5.1.2024, 04:07:09 | 31.12.2023, 23:59:59 | 29.2.2000, 13:30:00 | 9.7.2024, 00:00:05\n5.01.2024 | 31.12.2023 | 29.02.2000 | 9.07.2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05\n05/01/2024 04:07:09 | 31/12/2023 23:59:59 | 29/02/2000 13:30:00 | 09/07/2024 00:00:05\n5/01/2024 | 31/12/2023 | 29/02/2000 | 9/07/2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05\n5/1/2024, 4:07:09 | 31/12/2023, 23:59:59 | 29/2/2000, 13:30:00 | 9/7/2024, 0:00:05\n5/01/2024 | 31/12/2023 | 29/02/2000 | 9/07/2024\n4:07:09 | 23:59:59 | 13:30:00 | 0:00:05");
  });

  test("refuse a short weekday with a month name alone, and the twelve-hour clock, which these languages write in their own words", async () => {
    expect(await value(`new Date(0).toLocaleString("de", { month: "long", weekday: "short", timeZone: "UTC" })`)).toMatch(/^error: RangeError/);
    expect(await value(`new Date(0).toLocaleTimeString("fr", { hour: "numeric", minute: "2-digit", hour12: true })`)).toMatch(/^error: RangeError/);
    expect(await value(`new Intl.DateTimeFormat("es", { timeStyle: "short" }).format(0)`)).toMatch(/^error: RangeError/);
  });

  test("gives the resolved locale and the default widths as Node does", async () => {
    expect(await value(`[new Intl.DateTimeFormat("ru").resolvedOptions().locale, new Intl.DateTimeFormat("ru", { timeZone: "UTC" }).resolvedOptions().month, new Intl.DateTimeFormat("de", { timeZone: "UTC" }).resolvedOptions().day, new Intl.DateTimeFormat("es-ES").resolvedOptions().locale].join()`)).toBe("ru,2-digit,numeric,es-ES");
  });
});

describe("month and weekday names in the seven languages, checked against Node 26.13", () => {
  test("write long dates, weekdays, short dates and standalone months as each language does", async () => {
    expect(
      await value(`
        const dates = [Date.UTC(2024, 0, 5, 4, 7, 9), Date.UTC(2023, 11, 31, 23, 59, 59), Date.UTC(2000, 1, 29, 13, 30, 0), Date.UTC(2024, 6, 9, 0, 0, 5)];
        const out = [];
        for (const t of ["ru", "uk", "az", "tr", "de", "fr", "es"]) {
          out.push(dates.map((d) => new Date(d).toLocaleDateString(t, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })).join(" | "));
          out.push(dates.map((d) => new Date(d).toLocaleDateString(t, { timeZone: "UTC", weekday: "long" })).join(" | "));
          out.push(dates.map((d) => new Date(d).toLocaleDateString(t, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" })).join(" | "));
          out.push(dates.map((d) => new Date(d).toLocaleDateString(t, { timeZone: "UTC", month: "long" })).join(" | "));
        }
        return out.join("\\n");
      `),
    ).toBe("5 января 2024 г. | 31 декабря 2023 г. | 29 февраля 2000 г. | 9 июля 2024 г.\nпятница | воскресенье | вторник | вторник\nпт, 5 янв. 2024 г. | вс, 31 дек. 2023 г. | вт, 29 февр. 2000 г. | вт, 9 июл. 2024 г.\nянварь | декабрь | февраль | июль\n5 січня 2024 р. | 31 грудня 2023 р. | 29 лютого 2000 р. | 9 липня 2024 р.\nпʼятниця | неділя | вівторок | вівторок\nпт, 5 січ. 2024 р. | нд, 31 груд. 2023 р. | вт, 29 лют. 2000 р. | вт, 9 лип. 2024 р.\nсічень | грудень | лютий | липень\n5 yanvar 2024 | 31 dekabr 2023 | 29 fevral 2000 | 9 iyul 2024\ncümə | bazar | çərşənbə axşamı | çərşənbə axşamı\n5 yan 2024, C. | 31 dek 2023, B. | 29 fev 2000, Ç.a. | 9 iyl 2024, Ç.a.\nyanvar | dekabr | fevral | iyul\n5 Ocak 2024 | 31 Aralık 2023 | 29 Şubat 2000 | 9 Temmuz 2024\nCuma | Pazar | Salı | Salı\n5 Oca 2024 Cum | 31 Ara 2023 Paz | 29 Şub 2000 Sal | 9 Tem 2024 Sal\nOcak | Aralık | Şubat | Temmuz\n5. Januar 2024 | 31. Dezember 2023 | 29. Februar 2000 | 9. Juli 2024\nFreitag | Sonntag | Dienstag | Dienstag\nFr., 5. Jan. 2024 | So., 31. Dez. 2023 | Di., 29. Feb. 2000 | Di., 9. Juli 2024\nJanuar | Dezember | Februar | Juli\n5 janvier 2024 | 31 décembre 2023 | 29 février 2000 | 9 juillet 2024\nvendredi | dimanche | mardi | mardi\nven. 5 janv. 2024 | dim. 31 déc. 2023 | mar. 29 févr. 2000 | mar. 9 juil. 2024\njanvier | décembre | février | juillet\n5 de enero de 2024 | 31 de diciembre de 2023 | 29 de febrero de 2000 | 9 de julio de 2024\nviernes | domingo | martes | martes\nvie, 5 ene 2024 | dom, 31 dic 2023 | mar, 29 feb 2000 | mar, 9 jul 2024\nenero | diciembre | febrero | julio");
  });

  const MONTH_NAME_TIMES: Record<string, string> = {
    ru: "ru 5 января 2024 г. в 4:07 | 31 декабря 2023 г. в 23:59 | 29 февраля 2000 г. в 13:30 | 9 июля 2024 г. в 0:00\nru 5 января в 04:07:09 | 31 декабря в 23:59:59 | 29 февраля в 13:30:00 | 9 июля в 00:00:05\nru январь в 4:07 | декабрь в 23:59 | февраль в 13:30 | июль в 0:00\nru 05 янв. 2024 г., 04:07 | 31 дек. 2023 г., 23:59 | 29 февр. 2000 г., 13:30 | 09 июл. 2024 г., 00:00\nru 5 янв., 4:07 | 31 дек., 23:59 | 29 февр., 13:30 | 9 июл., 0:00\nru пятница, 5 января 2024 г. в 4:07 | воскресенье, 31 декабря 2023 г. в 23:59 | вторник, 29 февраля 2000 г. в 13:30 | вторник, 9 июля 2024 г. в 0:00\nru январь пятница в 4:07 | декабрь воскресенье в 23:59 | февраль вторник в 13:30 | июль вторник в 0:00\nru пятница, 5 января в 4:07 | воскресенье, 31 декабря в 23:59 | вторник, 29 февраля в 13:30 | вторник, 9 июля в 0:00",
    uk: "uk 5 січня 2024 р. о 4:07 | 31 грудня 2023 р. о 23:59 | 29 лютого 2000 р. о 13:30 | 9 липня 2024 р. о 0:00\nuk 5 січня о 04:07:09 | 31 грудня о 23:59:59 | 29 лютого о 13:30:00 | 9 липня о 00:00:05\nuk січень о 4:07 | грудень о 23:59 | лютий о 13:30 | липень о 0:00\nuk 05 січ. 2024 р., 04:07 | 31 груд. 2023 р., 23:59 | 29 лют. 2000 р., 13:30 | 09 лип. 2024 р., 00:00\nuk 5 січ., 4:07 | 31 груд., 23:59 | 29 лют., 13:30 | 9 лип., 0:00\nuk пʼятниця, 5 січня 2024 р. о 4:07 | неділя, 31 грудня 2023 р. о 23:59 | вівторок, 29 лютого 2000 р. о 13:30 | вівторок, 9 липня 2024 р. о 0:00\nuk січень пʼятниця о 4:07 | грудень неділя о 23:59 | лютий вівторок о 13:30 | липень вівторок о 0:00\nuk пʼятниця, 5 січня о 4:07 | неділя, 31 грудня о 23:59 | вівторок, 29 лютого о 13:30 | вівторок, 9 липня о 0:00",
    az: "az 5 yanvar 2024/4:07 | 31 dekabr 2023/23:59 | 29 fevral 2000/13:30 | 9 iyul 2024/0:00\naz 5 yanvar/04:07:09 | 31 dekabr/23:59:59 | 29 fevral/13:30:00 | 9 iyul/00:00:05\naz yanvar/4:07 | dekabr/23:59 | fevral/13:30 | iyul/0:00\naz 05 yan 2024, 04:07 | 31 dek 2023, 23:59 | 29 fev 2000, 13:30 | 09 iyl 2024, 00:00\naz 5 yan, 4:07 | 31 dek, 23:59 | 29 fev, 13:30 | 9 iyl, 0:00\naz 5 yanvar 2024, cümə/4:07 | 31 dekabr 2023, bazar/23:59 | 29 fevral 2000, çərşənbə axşamı/13:30 | 9 iyul 2024, çərşənbə axşamı/0:00\naz yanvar cümə/4:07 | dekabr bazar/23:59 | fevral çərşənbə axşamı/13:30 | iyul çərşənbə axşamı/0:00\naz 5 yanvar, cümə/4:07 | 31 dekabr, bazar/23:59 | 29 fevral, çərşənbə axşamı/13:30 | 9 iyul, çərşənbə axşamı/0:00",
    tr: "tr 5 Ocak 2024 4:07 | 31 Aralık 2023 23:59 | 29 Şubat 2000 13:30 | 9 Temmuz 2024 0:00\ntr 5 Ocak 04:07:09 | 31 Aralık 23:59:59 | 29 Şubat 13:30:00 | 9 Temmuz 00:00:05\ntr Ocak 4:07 | Aralık 23:59 | Şubat 13:30 | Temmuz 0:00\ntr 05 Oca 2024 04:07 | 31 Ara 2023 23:59 | 29 Şub 2000 13:30 | 09 Tem 2024 00:00\ntr 5 Oca 4:07 | 31 Ara 23:59 | 29 Şub 13:30 | 9 Tem 0:00\ntr 5 Ocak 2024 Cuma 4:07 | 31 Aralık 2023 Pazar 23:59 | 29 Şubat 2000 Salı 13:30 | 9 Temmuz 2024 Salı 0:00\ntr Ocak Cuma 4:07 | Aralık Pazar 23:59 | Şubat Salı 13:30 | Temmuz Salı 0:00\ntr 5 Ocak Cuma 4:07 | 31 Aralık Pazar 23:59 | 29 Şubat Salı 13:30 | 9 Temmuz Salı 0:00",
    de: "de 5. Januar 2024 um 4:07 | 31. Dezember 2023 um 23:59 | 29. Februar 2000 um 13:30 | 9. Juli 2024 um 0:00\nde 5. Januar um 04:07:09 | 31. Dezember um 23:59:59 | 29. Februar um 13:30:00 | 9. Juli um 00:00:05\nde Januar um 4:07 | Dezember um 23:59 | Februar um 13:30 | Juli um 0:00\nde 05. Jan. 2024, 04:07 | 31. Dez. 2023, 23:59 | 29. Feb. 2000, 13:30 | 09. Juli 2024, 00:00\nde 5. Jan., 4:07 | 31. Dez., 23:59 | 29. Feb., 13:30 | 9. Juli, 0:00\nde Freitag, 5. Januar 2024 um 4:07 | Sonntag, 31. Dezember 2023 um 23:59 | Dienstag, 29. Februar 2000 um 13:30 | Dienstag, 9. Juli 2024 um 0:00\nde Januar Freitag um 4:07 | Dezember Sonntag um 23:59 | Februar Dienstag um 13:30 | Juli Dienstag um 0:00\nde Freitag, 5. Januar um 4:07 | Sonntag, 31. Dezember um 23:59 | Dienstag, 29. Februar um 13:30 | Dienstag, 9. Juli um 0:00",
    fr: "fr 5 janvier 2024 à 4:07 | 31 décembre 2023 à 23:59 | 29 février 2000 à 13:30 | 9 juillet 2024 à 0:00\nfr 5 janvier à 04:07:09 | 31 décembre à 23:59:59 | 29 février à 13:30:00 | 9 juillet à 00:00:05\nfr janvier à 4:07 | décembre à 23:59 | février à 13:30 | juillet à 0:00\nfr 05 janv. 2024, 04:07 | 31 déc. 2023, 23:59 | 29 févr. 2000, 13:30 | 09 juil. 2024, 00:00\nfr 5 janv., 4:07 | 31 déc., 23:59 | 29 févr., 13:30 | 9 juil., 0:00\nfr vendredi 5 janvier 2024 à 4:07 | dimanche 31 décembre 2023 à 23:59 | mardi 29 février 2000 à 13:30 | mardi 9 juillet 2024 à 0:00\nfr janvier vendredi à 4:07 | décembre dimanche à 23:59 | février mardi à 13:30 | juillet mardi à 0:00\nfr vendredi 5 janvier à 4:07 | dimanche 31 décembre à 23:59 | mardi 29 février à 13:30 | mardi 9 juillet à 0:00",
    es: "es 5 de enero de 2024 a las 4:07 | 31 de diciembre de 2023 a las 23:59 | 29 de febrero de 2000 a las 13:30 | 9 de julio de 2024 a las 0:00\nes 5 de enero a las 04:07:09 | 31 de diciembre a las 23:59:59 | 29 de febrero a las 13:30:00 | 9 de julio a las 00:00:05\nes enero a las 4:07 | diciembre a las 23:59 | febrero a las 13:30 | julio a las 0:00\nes 05 ene 2024, 04:07 | 31 dic 2023, 23:59 | 29 feb 2000, 13:30 | 09 jul 2024, 00:00\nes 5 ene, 4:07 | 31 dic, 23:59 | 29 feb, 13:30 | 9 jul, 0:00\nes viernes, 5 de enero de 2024, 4:07 | domingo, 31 de diciembre de 2023, 23:59 | martes, 29 de febrero de 2000, 13:30 | martes, 9 de julio de 2024, 0:00\nes enero viernes, 4:07 | diciembre domingo, 23:59 | febrero martes, 13:30 | julio martes, 0:00\nes viernes, 5 de enero, 4:07 | domingo, 31 de diciembre, 23:59 | martes, 29 de febrero, 13:30 | martes, 9 de julio, 0:00",
  };

  test.each(["ru","uk","az","tr","de","fr","es"])("write a month name with a time in %s, joined to it as Node does", async (language) => {
    expect(
      await value(`
        const dates = [Date.UTC(2024, 0, 5, 4, 7, 9), Date.UTC(2023, 11, 31, 23, 59, 59), Date.UTC(2000, 1, 29, 13, 30, 0), Date.UTC(2024, 6, 9, 0, 0, 5)];
        const sets = [
          { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" },
          { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", second: "2-digit" },
          { month: "long", hour: "numeric", minute: "2-digit" },
          { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
          { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
          { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" },
          { weekday: "long", month: "long", hour: "numeric", minute: "2-digit" },
          { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" },
        ];
        const out = [];
        for (const t of [${JSON.stringify(language)}]) {
          for (const s of sets) out.push(t + " " + dates.map((d) => new Date(d).toLocaleString(t, Object.assign({ timeZone: "UTC" }, s))).join(" | "));
        }
        return out.join("\\n");
      `),
    ).toBe(MONTH_NAME_TIMES[language]!);
  });
});
