import { describe, expect, test } from "bun:test";

import { QuickJsSandboxService } from "../src/services/sandbox/quickjsSandbox";

const sandbox = new QuickJsSandboxService({ timeoutMs: 10_000, maxResultLength: 200_000 });

// Each line is what Node 26.13 gives for the options, or "refused" where the sandbox does not write them in that language.
describe("the locale Intl.ListFormat reports for every region, checked against Node 26.13", () => {
  test("reports the region only where Node has lists for it", async () => {
    const result = await sandbox.execute("const o=[];\nconst A=\"ABCDEFGHIJKLMNOPQRSTUVWXYZ\";\nconst regions=[\"419\"];for(const a of A)for(const b of A)if(!(b===\"O\"&&a===\"D\")&&!(a===\"P\"&&b===\"Y\")&&!(a===\"U\"&&b===\"S\"))regions.push(a+b);\nfor (const l of [\"ru\",\"uk\",\"az\",\"tr\",\"de\",\"fr\",\"es\"]) {\n  const shown=[];\n  for (const r of regions){ const tag=l+\"-\"+r; let e; try{ e=new Intl.ListFormat(tag).resolvedOptions().locale }catch(x){ shown.push(\"refused:\"+r); continue } if(e===tag) shown.push(r); else if(e!==l) shown.push(\"?\"+r+\"=\"+e)}\n  o.push(l+\" shown=\"+shown.join(\",\"));\n}\nreturn o.join(\"\\n\");\n");
    expect(result.ok ? result.result.split("\n") : result.error).toEqual([
      "ru shown=BY,KG,KZ,MD,RU,?SU=ru-RU,UA",
      "uk shown=?SU=uk-UA,UA",
      "az shown=AZ,?SU=az-AZ",
      "tr shown=CY,TR",
      "de shown=AT,BE,CH,?DD=de-DE,DE,IT,LI,LU",
      "fr shown=BE,BF,BI,BJ,BL,CA,CD,CF,CG,CH,CI,CM,DJ,?DY=fr-BJ,DZ,FR,?FX=fr-FR,GA,GF,GN,GP,GQ,HT,?HV=fr-BF,KM,LU,MA,MC,MF,MG,ML,MQ,MR,MU,NC,NE,?NH=fr-VU,PF,PM,RE,RW,SC,SN,SY,TD,TG,TN,VU,WF,YT,?ZR=fr-CD",
      "es shown=419,AR,BO,BR,BZ,CL,CO,CR,CU,EA,EC,ES,GQ,GT,HN,IC,MX,NI,PA,PE,PH,PR,?PZ=es-PA,SV,UY,VE"
    ]);
  });
});
