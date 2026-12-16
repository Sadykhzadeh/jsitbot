import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Each line is what Node 26.13 gives for the options, or "refused" where the sandbox does not write them in that language.
describe("the English regions of the dateTimeField names, checked against Node 26.13", () => {
  test("writes the names of en-US and en-GB and refuses the other regions", async () => {
    const result = await sandbox.execute("const o=[];\nconst F=[\"era\",\"year\",\"quarter\",\"month\",\"weekOfYear\",\"weekday\",\"day\",\"dayPeriod\",\"hour\",\"minute\",\"second\",\"timeZoneName\"];\nconst R=[\"US\",\"GB\",\"AU\",\"CA\",\"IN\",\"IE\",\"NZ\",\"ZA\",\"001\",\"DE\",\"150\",\"JP\",\"PH\",\"MX\",\"419\",\"XX\",\"ZZ\",\"SG\",\"HK\",\"NG\",\"KE\",\"AT\",\"CH\",\"DK\",\"FI\",\"NL\",\"SE\",\"BE\",\"IL\",\"MY\",\"PK\",\"GH\"];\nfor (const r of R) { let sig; try{ sig=[\"long\",\"short\",\"narrow\"].map(s=>{const d=new Intl.DisplayNames(\"en-\"+r,{type:\"dateTimeField\",style:s}); return F.map(x=>d.of(x)).join(\"|\")}).join(\"||\"); }catch(e){ sig=\"refused\" } o.push(r+\" \"+(()=>{try{return new Intl.DisplayNames(\"en-\"+r,{type:\"dateTimeField\"}).resolvedOptions().locale}catch(e){return \"refused\"}})()+\" \"+sig)}\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "US en-US era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "GB en-GB era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "AU en-AU era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "CA refused refused",
      "IN en-IN era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "IE en-IE era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "NZ en-NZ era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "ZA en-ZA era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "001 refused refused",
      "DE en-DE era|year|quarter|month|week|day of the week|day|am/pm|hour|minute|second|time zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone||era|yr|qtr|mo|wk|day of wk|day|am/pm|hr|min|sec|zone",
      "150 refused refused",
      "JP en-JP era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "PH en-PH era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "MX en era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "419 en era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "XX en era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "ZZ en era|year|quarter|month|week|day of the week|day|AM/PM|hour|minute|second|time zone||era|yr.|qtr.|mo.|wk.|day of wk.|day|AM/PM|hr.|min.|sec.|zone||era|yr|qtr|mo|wk|day of wk.|day|AM/PM|hr|min|sec|zone",
      "SG refused refused",
      "HK refused refused",
      "NG refused refused",
      "KE refused refused",
      "AT refused refused",
      "CH refused refused",
      "DK refused refused",
      "FI refused refused",
      "NL refused refused",
      "SE refused refused",
      "BE refused refused",
      "IL refused refused",
      "MY refused refused",
      "PK refused refused",
      "GH refused refused"
    ]);
  });
});
