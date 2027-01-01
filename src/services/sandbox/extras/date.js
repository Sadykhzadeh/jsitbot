// Date.prototype.toLocaleString, toLocaleDateString and toLocaleTimeString, for
// the guest. The engine answered all three with a zero-padded numeric form
// ("01/05/2024, 04:07:09 AM") and ignored every option and every locale.
// Evaluated the first time one of them is called; see lazyMethod in guest.js.
//
// Writes dates and times as Node does, for every option but another calendar or
// numbering system, in the languages of LOCALES, in the local time zone, in UTC
// or in any zone by name. The engine only has the first two, so a named zone is
// looked up with `zoneInfo`, which the host answers from its own time zone data:
// how far the zone is from UTC at a moment, and what it is called then in English.
(function (_engine, zoneInfo, builtins) {
  "use strict";

  // How dates are written in each locale, as the lists named in SECTIONS, from the data Node has. A locale that begins
  // with > is another one but for the lists or the items that follow. Made by scripts/date-locales.mjs.
  // <tables of scripts/date-locales.mjs>
  const LOCALES = {
    __proto__: null,
    "en": "h|.|January;February;March;April;May;June;July;August;September;October;November;December;Jan;Feb;Mar;Apr;May;Jun;Jul;Aug;Sep;Oct;Nov;Dec;J;F;M;A;M;J;J;A;S;O;N;D||Sunday;Monday;Tuesday;Wednesday;Thursday;Friday;Saturday;Sun;Mon;Tue;Wed;Thu;Fri;Sat;S;M;T;W;T;F;S||AM;PM;AM;PM;a;p|00000000000012222233344401|in the morning;noon;in the afternoon;in the evening;at night;in the morning;noon;in the afternoon;in the evening;at night;in the morning;n;in the afternoon;in the evening;at night|Before Christ;Anno Domini;BC;AD;B;A|EEEE, MMMM d, y;MMMM d, y;MMM d, y;M/d/yy|h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|{1} 'at' {0};{1} 'at' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=d E;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, M/d/y G;GyMMM=MMM y G;GyMMMEd=E, MMM d, y G;GyMMMd=MMM d, y G;GyMd=M/d/y G;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, M/d;MMM=LLL;MMMEd=E, MMM d;MMMMd=MMMM d;MMMd=MMM d;Md=M/d;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, MMMM d, y;MMMM d, y;yMMMd=MMM d, y;M/d/yy;yM=M/y;yMEd=E, M/d/y;yMMM=MMM y;yMMMEd=E, MMM d, y;yMMMM=MMMM y;yMd=M/d/y|{0} {1};{0} {1};{0} (month: {1});{0} {1};{0} (day: {1});{0} ├AM/PM: {1}┤;{0} (hour: {1});{0} (minute: {1});{0} (second: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Coordinated Universal Time;Greenwich Mean Time;Western European Standard Time;Western European Summer Time;Central European Standard Time;Central European Summer Time;Eastern European Standard Time;Eastern European Summer Time;Moscow Standard Time;Moscow Summer Time;Samara Standard Time;Samara Summer Time;Yekaterinburg Standard Time;Yekaterinburg Summer Time;Azerbaijan Standard Time;Azerbaijan Summer Time;Armenia Standard Time;Armenia Summer Time;Georgia Standard Time;Georgia Summer Time;Kazakhstan Time;Uzbekistan Standard Time;Uzbekistan Summer Time;Gulf Standard Time;Arabian Standard Time;Arabian Daylight Time;Israel Standard Time;Israel Daylight Time;India Standard Time;Indochina Time;Singapore Standard Time;Hong Kong Standard Time;Hong Kong Summer Time;China Standard Time;China Daylight Time;Japan Standard Time;Japan Daylight Time;Korean Standard Time;Korean Daylight Time;Australian Eastern Standard Time;Australian Eastern Daylight Time;Eastern Standard Time;Eastern Daylight Time;Central Standard Time;Central Daylight Time;Mountain Standard Time;Mountain Daylight Time;Pacific Standard Time;Pacific Daylight Time;Brasilia Standard Time;Brasilia Summer Time;Argentina Standard Time;Argentina Summer Time;British Summer Time;Irish Standard Time|GMT;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;EST;EDT;CST;CDT;MST;MDT;PST;PDT;;;;;;",
    "en-001": ">en|c~20=Sept|g=am;pm;am;pm;a;p|k=EEEE, d MMMM y;d MMMM y;d MMM y;dd/MM/y|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, dd/MM/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMd=d MMM y G;GyMd=dd/MM/y G;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, dd/MM;MMM=LLL;MMMEd=E, d MMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd/MM;Md=dd/MM;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y;d MMMM y;yMMMd=d MMM y;dd/MM/y;yM=MM/y;yMEd=E, dd/MM/y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM y;yMd=dd/MM/y|o~5={0} ├am/pm: {1}┤|r~40=;41=;42=;43=;44=;45=;46=;47=",
    "en-150": ">en-001|a=H|l=HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|n~22=HH:mm:ss zzzz;23=HH:mm:ss z;24=HH:mm:ss;25=HH:mm;26=Hm=HH:mm;27=Hms=HH:mm:ss;28=Hmsv=HH:mm:ss v;29=Hmv=HH:mm v;30=Hv=HH v;31=M=L;32=MEd=E, dd/MM;33=MMM=LLL;34=MMMEd=E, d MMM;35=MMMMd=d MMMM;36=MMMd=d MMM;37=MMdd=dd/MM;38=Md=dd/MM;39=S;40=a|r~1=WET;2=WEST;3=CET;4=CEST;5=EET;6=EEST",
    "en-ae": ">en-001|c~20=Sep|g=AM;PM;AM;PM;a;p|n~5=EBhm=E, h:mm B;6=EBhms=E, h:mm:ss B;16=GyMEd=E, M/d/y G;20=GyMd=M/d/y G|o~5={0} ├AM/PM: {1}┤|r~22=GST",
    "en-ai": ">en-150|r~1=;2=;3=;4=;5=;6=",
    "en-at": ">en-150|b=,",
    "en-au": ">en-001|c~17=June;18=July|d=January;February;March;April;May;June;July;August;September;October;November;December;Jan;Feb;Mar;Apr;May;Jun;Jul;Aug;Sept;Oct;Nov;Dec;J;F;M;A;M;J;J;A;S;O;N;D|e~14=Su.;15=M.;16=Tu.;17=W.;18=Th.;19=F.;20=Sa.|f=Sunday;Monday;Tuesday;Wednesday;Thursday;Friday;Saturday;Sun;Mon;Tue;Wed;Thu;Fri;Sat;S;M;T;W;T;F;S|g~4=am;5=pm|i~1=midday;6=midday;11=midday|k~3=d/M/yy|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, dd/MM/y G;GyMMM=MMM y G;GyMMMEEEEd=EEEE d MMM y G;GyMMMEd=E, d MMM y G;GyMMMd=d MMM y G;GyMd=dd/MM/y G;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, d/M;MMM=LLL;MMMEEEEd=EEEE d MMM;MMMEd=E, d MMM;MMMMEEEEd=EEEE d MMMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd/MM;Md=d/M;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;yMMMMEEEEd=EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;d/M/yy;yM=MM/y;yMEd=E, dd/MM/y;yMMM=MMM y;yMMMEEEEd=EEEE d MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM y;yMd=dd/MM/y|q~34=China Summer Time;36=Japan Summer Time;38=Korean Summer Time|r~38=AEST;39=AEDT",
    "en-be": ">en-AT|k~2=dd MMM y;3=dd/MM/yy|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, dd/MM/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMd=d MMM y G;GyMd=dd/MM/y G;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd/MM;Md=d/M;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y;d MMMM y;dd MMM y;dd/MM/yy;yM=MM/y;yMEd=E, d/M/y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM y;yMMMd=d MMM y;yMd=d/M/y",
    "en-bi": ">en|a=H|l=HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|n~22=HH:mm:ss zzzz;23=HH:mm:ss z;24=HH:mm:ss;25=HH:mm;26=Hm=HH:mm;27=Hms=HH:mm:ss;28=Hmsv=HH:mm:ss v;29=Hmv=HH:mm v;30=Hv=HH v;31=M=L;32=MEd=E, M/d;33=MMM=LLL;34=MMMEd=E, MMM d;35=MMMMd=MMMM d;36=MMMd=MMM d;37=Md=M/d;38=S;39=a",
    "en-bw": ">en-BE|b=.|k~0=EEEE, dd MMMM y;1=dd MMMM y|n~18=GyMMMEd=E, dd MMM y G;19=GyMMMd=dd MMM y G;32=MEd=E, dd/MM;34=MMMEd=E, dd MMM;36=MMMd=dd MMM;38=Md=dd/MM;53=EEEE, dd MMMM y;54=dd MMMM y;58=yMEd=E, dd/MM/y;60=yMMMEd=E, dd MMM y;62=yMMMd=dd MMM y;63=yMd=dd/MM/y|r~1=;2=;3=;4=;5=;6=",
    "en-bz": ">en-BW|k~2=dd-MMM-y|n~18=GyMMMEd=E, d MMM y G;19=GyMMMd=d MMM y G;55=dd-MMM-y",
    "en-ca": ">en-AE|g=a.m.;p.m.;a.m.;p.m.;am;pm|i~10=mor;12=aft;13=eve;14=night|k=EEEE, MMMM d, y;MMMM d, y;MMM d, y;y-MM-dd|n~5=EBhm=E h:mm B;6=EBhms=E h:mm:ss B;18=GyMMMEd=E, MMM d, y G;19=GyMMMd=MMM d, y G;28=MEd=E, MM-dd;30=MMMEd=E, MMM d;31=MMMMd=MMMM d;32=MMMd=MMM d;33=MMdd=MM-dd;34=Md=MM-dd;53=EEEE, MMMM d, y;54=MMMM d, y;55=yMMMd=MMM d, y;56=y-MM-dd;57=yM=y-MM;58=yMEd=E, y-MM-dd;60=yMMMEd=E, MMM d, y;62=yMd=y-MM-dd|o~5={0} ├a.m./p.m.: {1}┤|r~22=;40=EST;41=EDT;42=CST;43=CDT;44=MST;45=MDT;46=PST;47=PDT",
    "en-ch": ">en-150|k~3=dd.MM.y|n~20=GyMd=d.M.y G;32=MEd=E, dd.MM;37=MMdd=dd.MM;38=Md=dd.MM;56=dd.MM.y;57=yM=MM.y;58=yMEd=E, dd.MM.y;62=yMd=dd.MM.y",
    "en-dk": ">en-AT|l=HH.mm.ss zzzz;HH.mm.ss z;HH.mm.ss;HH.mm|n~7=EHm=E HH.mm;8=EHms=E HH.mm.ss;11=Ehm=E h.mm a;12=Ehms=E h.mm.ss a;22=HH.mm.ss zzzz;23=HH.mm.ss z;24=HH.mm.ss;25=HH.mm;26=Hm=HH.mm;27=Hms=HH.mm.ss;28=Hmsv=HH.mm.ss v;29=Hmv=HH.mm v;42=hm=h.mm a;43=hms=h.mm.ss a;44=hmsv=h.mm.ss a v;45=hmv=h.mm a v;49=ms=mm.ss",
    "en-fi": ">en-DK|l=H.mm.ss zzzz;H.mm.ss z;H.mm.ss;H.mm|n~7=EHm=E H.mm;8=EHms=E H.mm.ss;22=H.mm.ss zzzz;23=H.mm.ss z;24=H.mm.ss;25=H.mm;26=Hm=H.mm;27=Hms=H.mm.ss;28=Hmsv=H.mm.ss v;29=Hmv=H.mm v",
    "en-gb": ">en-AU|a=H|c~17=Jun;18=Jul|d=|e~14=S;15=M;16=T;17=W;18=T;19=F;20=S|f=|g~4=a;5=p|i~1=noon;6=noon;11=n|k~3=dd/MM/y|l=HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|n~16=GyMEd=E, d/M/y G;18=GyMMMEEEEd=EEEE, d MMM y G;23=HH:mm:ss zzzz;24=HH:mm:ss z;25=HH:mm:ss;26=HH:mm;27=Hm=HH:mm;28=Hms=HH:mm:ss;29=Hmsv=HH:mm:ss v;30=Hmv=HH:mm v;31=Hv=HH v;32=M=L;33=MEd=E dd/MM;34=MMM=LLL;35=MMMEEEEd=EEEE d MMM;36=MMMEd=E d MMM;37=MMMMEEEEd=EEEE d MMMM;38=MMMMd=d MMMM;39=MMMd=d MMM;40=MMdd=dd/MM;41=Md=dd/MM;42=S;43=a;56=yMMMMEEEEd=EEEE, d MMMM y;59=dd/MM/y;63=yMMMEEEEd=EEEE, d MMM y|q~34=China Daylight Time;36=Japan Daylight Time;38=Korean Daylight Time|r~1=WET;2=WEST;3=CET;4=CEST;5=EET;6=EEST;22=GST;38=;39=;52=BST",
    "en-hk": ">en-001|k~3=d/M/y|n~31=MMMMEd=E, d MMMM;32=MMMMd=d MMMM;33=MMMd=d MMM;34=MMdd=dd/MM;35=Md=dd/MM;36=S;37=a;38=h:mm:ss a zzzz;39=h:mm:ss a z;40=h:mm:ss a;41=h:mm a;42=h=h a;43=hm=h:mm a;44=hms=h:mm:ss a;45=hmsv=h:mm:ss a v;46=hmv=h:mm a v;47=hv=h a v;48=d=d;49=m;50=ms=mm:ss;51=s;52=v;53=y=y;54=EEEE, d MMMM y;55=d MMMM y;56=yMMMd=d MMM y;57=yMd=d/M/y;58=yM=MM/y;59=yMEd=E, dd/MM/y;60=yMMM=MMM y;61=yMMMEd=E, d MMM y;62=yMMMM=MMMM y|r~30=HKT;31=HKST",
    "en-id": ">en-DK|n~1=Bhm=h.mm B;2=Bhms=h.mm.ss B;5=EBhm=E h.mm B;6=EBhms=E h.mm.ss B;44=hmsv=h.mm.ss. a v|r~1=;2=;3=;4=;5=;6=",
    "en-ie": ">en-AI|g~0=a.m.;1=p.m.|k~0=EEEE d MMMM y|n~32=MEd=E, d/M;38=Md=d/M;53=EEEE d MMMM y;58=yMEd=E, d/M/y;60=yMMMEd=E d MMM y;62=yMd=d/M/y|r~53=IST",
    "en-il": ">en-AI|l=H:mm:ss zzzz;H:mm:ss z;H:mm:ss;H:mm|n~7=EHm=E H:mm;8=EHms=E H:mm:ss;21=H=H;22=H:mm:ss zzzz;23=H:mm:ss z;24=H:mm:ss;25=H:mm;26=Hm=H:mm;27=Hms=H:mm:ss",
    "en-in": ">en-AU|c~17=Jun;18=Jul|d=|e~14=S;15=M;16=T;17=W;18=T;19=F;20=S|f=|g~4=a;5=p|i~1=noon;6=noon;11=n|k~3=dd/MM/yy|n~5=EBhm=E, h:mm B;6=EBhms=E, h:mm:ss B;7=EHm=E, HH:mm;8=EHms=E, HH:mm:ss;11=Ehm=E, h:mm a;12=Ehms=E, h:mm:ss a;18=GyMMMEEEEd=EEEE, d MMM y G;29=MEd=E, dd/MM;31=MMMEEEEd=EEEE, d MMM;33=MMMMEEEEd=EEEE, d MMMM;37=Md=dd/MM;56=yMMMMEEEEd=EEEE, d MMMM y;59=dd/MM/yy;61=yMEd=E, d/M/y;63=yMMMEEEEd=EEEE, d MMM y;64=yMMMEd=E, d MMM, y;66=yMd=d/M/y|q~34=China Daylight Time;36=Japan Daylight Time;38=Korean Daylight Time|r~22=GST;27=IST;38=;39=",
    "en-jp": ">en-BI|k~3=y/MM/dd|l=H:mm:ss zzzz;H:mm:ss z;H:mm:ss;H:mm|n~20=GyMd=y/MM/dd G;21=H=H;22=H:mm:ss zzzz;23=H:mm:ss z;24=H:mm:ss;25=H:mm;26=Hm=H:mm;27=Hms=H:mm:ss;28=Hmsv=H:mm:ss v;29=Hmv=H:mm v;55=y/MM/dd;56=yM=MM/y;57=yMEd=E, y/MM/dd;61=yMd=y/MM/dd|r~40=;41=;42=;43=;44=;45=;46=;47=",
    "en-mh": ">en|r~40=;41=;42=;43=;44=;45=;46=;47=",
    "en-mo": ">en-001|r~30=HKT;31=HKST",
    "en-mt": ">en-BZ|k~0=EEEE, d MMMM y;2=dd MMM y;3=dd/MM/y|n~34=MMMEd=E, d MMM;53=EEEE, d MMMM y;55=dd MMM y;56=dd/MM/y",
    "en-mv": ">en-AI|k~0=EEEE d MMMM y;2=dd-MM-y;3=d-M-yy|n~53=EEEE d MMMM y;55=dd-MM-y;56=yM=MM/y;57=yMEd=E, dd/MM/y;58=yMMM=MMM y;59=yMMMEd=E, d MMM y;60=yMMMM=MMMM y;61=yMMMd=d MMM y",
    "en-nz": ">en-001|n~34=Md=d/M;62=yMd=d/MM/y|r~38=AEST;39=AEDT",
    "en-pk": ">en-MT|a=h|k~1=d MMMM y;2=dd-MMM-y|l=h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|n~22=Hm=HH:mm;23=Hms=HH:mm:ss;24=Hmsv=HH:mm:ss v;25=Hmv=HH:mm v;26=Hv=HH v;27=M=L;28=MEd=E, dd/MM;29=MMM=LLL;30=MMMEd=E, d MMM;31=MMMMd=d MMMM;32=MMMd=d MMM;33=MMdd=dd/MM;34=Md=dd/MM;35=S;36=a;37=h:mm:ss a zzzz;38=h:mm:ss a z;39=h:mm:ss a;40=h:mm a;54=d MMMM y;55=dd-MMM-y;60=yMMMEd=E, d MMM y;62=yMMMd=d MMM y",
    "en-se": ">en-AT|k~3=y-MM-dd|n~56=y-MM-dd;57=yM=y-MM;58=yMEd=E, y-MM-dd;62=yMd=y-MM-dd",
    "en-sg": ">en-001|k~3=d/M/yy|n~56=d/M/yy|r~29=SGT",
    "en-za": ">en-BZ|b=,|k~2=dd MMM y;3=y/MM/dd|n~32=MEd=E, MM/dd;38=Md=MM/dd;55=dd MMM y;56=y/MM/dd;58=yMEd=E, y/MM/dd;63=yMd=y/MM/dd",
    "en-zw": ">en-IE|g~0=am;1=pm|k=EEEE, dd MMMM y;dd MMMM y;dd MMM,y;d/M/y|n~34=MMMEd=E, dd MMM;36=MMMd=dd MMM;53=EEEE, dd MMMM y;54=dd MMMM y;55=dd MMM,y;56=yMd=d/M/y;60=yMMMEd=E, dd MMM, y;62=yMMMd=dd MMM, y|r~53=",
    "ru": "H|,|января;февраля;марта;апреля;мая;июня;июля;августа;сентября;октября;ноября;декабря;янв.;февр.;мар.;апр.;мая;июн.;июл.;авг.;сент.;окт.;нояб.;дек.;Я;Ф;М;А;М;И;И;А;С;О;Н;Д|январь;февраль;март;апрель;май;июнь;июль;август;сентябрь;октябрь;ноябрь;декабрь;янв.;февр.;март;апр.;май;июнь;июль;авг.;сент.;окт.;нояб.;дек.;Я;Ф;М;А;М;И;И;А;С;О;Н;Д|воскресенье;понедельник;вторник;среда;четверг;пятница;суббота;вс;пн;вт;ср;чт;пт;сб;В;П;В;С;Ч;П;С||AM;PM;AM;PM;AM;PM|00001111111123333344440002|ночи;утра;полдень;дня;вечера;ночи;утра;полд.;дня;вечера;ночи;утра;полд.;дня;веч.|до Рождества Христова;от Рождества Христова;до н. э.;н. э.;до н.э.;н.э.|EEEE, d MMMM y 'г'.;d MMMM y 'г'.;d MMM y 'г'.;dd.MM.y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'в' {0};{1} 'в' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E, h B;EBhm=ccc, h:mm B;EBhms=ccc, h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=ccc, d;Eh=E, h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y 'г'. G;GyM=MM.y GGGGG;GyMEd=E, dd.MM.y GGGGG;GyMMM=LLL y 'г'. G;GyMMMEd=E, d MMM y 'г'. G;GyMMMd=d MMM y 'г'. G;GyMd=dd.MM.y GGGGG;H=H;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, dd.MM;MMM=LLL;MMMEd=ccc, d MMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd.MM;Md=dd.MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a, v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y 'г'.;d MMMM y 'г'.;yMMMd=d MMM y 'г'.;dd.MM.y;yM=MM.y;yMEd=ccc, dd.MM.y;yMM=MM.y;yMMM=LLL y 'г'.;yMMMEd=E, d MMM y 'г'.;yMMMM=LLLL y 'г'.;yMd=dd.MM.y|{1} {0};{1} {0};{0} (месяц: {1});{0} {1};{0} (день: {1});{0} ├AM/PM: {1}┤;{0} (час: {1});{0} (минута: {1});{0} (секунда: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Всемирное координированное время;Среднее время по Гринвичу;Западная Европа, стандартное время;Западная Европа, летнее время;Центральная Европа, стандартное время;Центральная Европа, летнее время;Восточная Европа, стандартное время;Восточная Европа, летнее время;Москва, стандартное время;Москва, летнее время;Самарское стандартное время;Самарское летнее время;Екатеринбург, стандартное время;Екатеринбург, летнее время;Азербайджан, стандартное время;Азербайджан, летнее время;Армения, стандартное время;Армения, летнее время;Грузия, стандартное время;Грузия, летнее время;Казахстан;Узбекистан, стандартное время;Узбекистан, летнее время;Персидский залив;Саудовская Аравия, стандартное время;Саудовская Аравия, летнее время;Израиль, стандартное время;Израиль, летнее время;Индия;Индокитай;Сингапур;Гонконг, стандартное время;Гонконг, летнее время;Китай, стандартное время;Китай, летнее время;Япония, стандартное время;Япония, летнее время;Корея, стандартное время;Корея, летнее время;Восточная Австралия, стандартное время;Восточная Австралия, летнее время;Восточная Америка, стандартное время;Восточная Америка, летнее время;Центральная Америка, стандартное время;Центральная Америка, летнее время;Стандартное горное время (Северная Америка);Летнее горное время (Северная Америка);Тихоокеанское стандартное время;Тихоокеанское летнее время;Бразилия, стандартное время;Бразилия, летнее время;Аргентина, стандартное время;Аргентина, летнее время;Великобритания, летнее время;Ирландия, стандартное время|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "ru-ua": ">ru|n~58=yMEd=ccc, d.MM.y",
    "uk": "H|,|січня;лютого;березня;квітня;травня;червня;липня;серпня;вересня;жовтня;листопада;грудня;січ.;лют.;бер.;квіт.;трав.;черв.;лип.;серп.;вер.;жовт.;лист.;груд.;с;л;б;к;т;ч;л;с;в;ж;л;г|січень;лютий;березень;квітень;травень;червень;липень;серпень;вересень;жовтень;листопад;грудень;січ.;лют.;бер.;квіт.;трав.;черв.;лип.;серп.;вер.;жовт.;лист.;груд.;С;Л;Б;К;Т;Ч;Л;С;В;Ж;Л;Г|неділя;понеділок;вівторок;середа;четвер;пʼятниця;субота;нд;пн;вт;ср;чт;пт;сб;Н;П;В;С;Ч;П;С||дп;пп;дп;пп;дп;пп|00001111111122222233333302|ночі;ранку;дня;вечора;ночі;ранку;дня;вечора;ночі;ранку;дня;вечора|до нашої ери;нашої ери;до н. е.;н. е.;до н.е.;н.е.|EEEE, d MMMM y 'р'.;d MMMM y 'р'.;d MMM y 'р'.;dd.MM.yy|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'о' {0};{1} 'о' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E, d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=MM y G;GyMEd=dd-MM-y, E, G;GyMMM=LLL y 'р'. G;GyMMMEd=E, d MMM y 'р'. G;GyMMMd=d MMM y 'р'. G;GyMd=dd-MM-y GGGGG;H=H;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=LL;MEd=E, dd.MM;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d MMMM;MMMMd=d MMMM;MMMd=d MMM;Md=dd.MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y 'р'.;d MMMM y 'р'.;yMMMd=d MMM y 'р'.;dd.MM.yy;yM=MM.y;yMEd=E, dd.MM.y;yMMM=LLL y 'р'.;yMMMEd=E, d MMM y 'р'.;yMMMM=LLLL y 'р'.;yMd=dd.MM.y|{1} {0};{1} {0};{0} (місяць: {1});{0} {1};{0} (день: {1});{0} ├дп/пп: {1}┤;{0} (година: {1});{0} (хвилина: {1});{0} (секунда: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|за всесвітнім координованим часом;за Гринвічем;за західноєвропейським стандартним часом;за західноєвропейським літнім часом;за центральноєвропейським стандартним часом;за центральноєвропейським літнім часом;за східноєвропейським стандартним часом;за східноєвропейським літнім часом;за московським стандартним часом;за московським літнім часом;за самарським стандартним часом;за самарським літнім часом;за єкатеринбурзьким стандартним часом;за єкатеринбурзьким літнім часом;за стандартним азербайджанським часом;за літнім азербайджанським часом;за вірменським стандартним часом;за вірменським літнім часом;за стандартним грузинським часом;за літнім грузинським часом;за часом у Казахстані;за стандартним часом в Узбекистані;за літнім часом в Узбекистані;за часом Перської затоки;за арабським стандартним часом;за арабським літнім часом;за ізраїльським стандартним часом;за ізраїльським літнім часом;за індійським стандартним часом;за часом в Індокитаї;за часом у Сінгапурі;за стандартним часом у Гонконзі;за літнім часом у Гонконзі;за китайським стандартним часом;за китайським літнім часом;за японським стандартним часом;за японським літнім часом;за корейським стандартним часом;за корейським літнім часом;за стандартним східноавстралійським часом;за літнім східноавстралійським часом;за північноамериканським східним стандартним часом;за північноамериканським східним літнім часом;за північноамериканським центральним стандартним часом;за північноамериканським центральним літнім часом;за північноамериканським гірським стандартним часом;за північноамериканським гірським літнім часом;за північноамериканським тихоокеанським стандартним часом;за північноамериканським тихоокеанським літнім часом;за стандартним бразильським часом;за літнім бразильським часом;за стандартним аргентинським часом;за літнім аргентинським часом;за літнім часом у Великій Британії;за літнім часом в Ірландії|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "az": "H|,|yanvar;fevral;mart;aprel;may;iyun;iyul;avqust;sentyabr;oktyabr;noyabr;dekabr;yan;fev;mar;apr;may;iyn;iyl;avq;sen;okt;noy;dek;1;2;3;4;5;6;7;8;9;10;11;12||bazar;bazar ertəsi;çərşənbə axşamı;çərşənbə;cümə axşamı;cümə;şənbə;B.;B.e.;Ç.a.;Ç.;C.a.;C.;Ş.;7;1;2;3;4;5;6|bazar;bazar ertəsi;çərşənbə axşamı;çərşənbə;cümə axşamı;cümə;şənbə;B.;B.E.;Ç.A.;Ç.;C.A.;C.;Ş.;7;1;2;3;4;5;6|AM;PM;AM;PM;a;p|00001122222234444556666603|gecə;sübh;səhər;günorta;gündüz;axşamüstü;axşam;gecə;sübh;səhər;günorta;gündüz;axşamüstü;axşam;gecə;sübh;səhər;g;gündüz;axşamüstü;axşam|eramızdan əvvəl;yeni era;e.ə.;y.e.;e.ə.;y.e.|d MMMM y, EEEE;d MMMM y;d MMM y;dd.MM.yy|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1}/{0};{1}/{0};{1}, {0};{1}, {0}|Bh=B h;Bhm=B h:mm;Bhms=B h:mm:ss;E=ccc;EBh=E h B;EBhm=E B h:mm;EBhms=E B h:mm:ss;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=d E;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=G y;GyM=G M y;GyMEd=G d M y, E;GyMMM=G MMM y;GyMMMEd=G d MMM y, E;GyMMMd=G d MMM y;GyMd=G d M y;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=dd.MM, E;MMM=LLL;MMMEd=d MMM, E;MMMMd=d MMMM;MMMd=d MMM;Md=dd.MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;d MMMM y, EEEE;d MMMM y;yMMMd=d MMM y;dd.MM.yy;yM=MM.y;yMEd=dd.MM.y, E;yMMM=MMM y;yMMMEd=d MMM y, E;yMMMM=MMMM y;yMd=dd.MM.y|{1} {0};{1} {0};{0} (Ay: {1});{0} {1};{0} (Gün: {1});{0} ├AM/PM: {1}┤;{0} (Saat: {1});{0} (Dəqiqə: {1});{0} (Saniyə: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Koordinasiya edilmiş ümumdünya vaxtı;Qrinviç Orta Vaxtı;Qərbi Avropa Standart Vaxtı;Qərbi Avropa Yay Vaxtı;Mərkəzi Avropa Standart Vaxtı;Mərkəzi Avropa Yay Vaxtı;Şərqi Avropa Standart Vaxtı;Şərqi Avropa Yay Vaxtı;Moskva Standart Vaxtı;Moskva Yay vaxtı;Samara standart vaxtı;Samara yay vaxtı;Yekaterinburq Standart Vaxtı;Yekaterinburq Yay Vaxtı;Azərbaycan Standart Vaxtı;Azərbaycan Yay Vaxtı;Ermənistan Standart Vaxtı;Ermənistan Yay Vaxtı;Gurcüstan Standart Vaxtı;Gurcüstan Yay Vaxtı;Qazaxıstan vaxtı;Özbəkistan Standart Vaxtı;Özbəkistan Yay Vaxtı;Körfəz Vaxtı;Ərəbistan Standart Vaxtı;Ərəbistan Yay Vaxtı;İsrail Standart Vaxtı;İsrail Yay Vaxtı;Hindistan Vaxtı;Hindçin Vaxtı;Sinqapur Vaxtı;Honq Konq Standart Vaxtı;Honq Konq Yay Vaxtı;Çin Standart Vaxtı;Çin Yay Vaxtı;Yaponiya Standart Vaxtı;Yaponiya Yay Vaxtı;Koreya Standart Vaxtı;Koreya Yay Vaxtı;Şərqi Avstraliya Standart Vaxtı;Şərqi Avstraliya Yay Vaxtı;Şimali Şərqi Amerika Standart Vaxtı;Şimali Şərqi Amerika Yay Vaxtı;Mərkəzi Amerika Standart Vaxtı;Mərkəzi Amerika yay vaxtı;Şimali Dağlıq Amerika Standart Vaxtı;Şimali Dağlıq Amerika Yay Vaxtı;Şimali Amerika Sakit Okean Standart Vaxtı;Şimali Amerika Sakit Okean Yay Vaxtı;Braziliya Standart Vaxtı;Braziliya Yay Vaxtı;Argentina Standart Vaxtı;Argentina Yay Vaxtı;Britaniya Yay Vaxtı;İrlandiya Yay Vaxtı|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "tr": "H|,|Ocak;Şubat;Mart;Nisan;Mayıs;Haziran;Temmuz;Ağustos;Eylül;Ekim;Kasım;Aralık;Oca;Şub;Mar;Nis;May;Haz;Tem;Ağu;Eyl;Eki;Kas;Ara;O;Ş;M;N;M;H;T;A;E;E;K;A||Pazar;Pazartesi;Salı;Çarşamba;Perşembe;Cuma;Cumartesi;Paz;Pzt;Sal;Çar;Per;Cum;Cmt;P;P;S;Ç;P;C;C||ÖÖ;ÖS;ÖÖ;ÖS;öö;ös|00000011111234444456600003|gece;sabah;öğleden önce;öğle;öğleden sonra;akşamüstü;akşam;gece;sabah;öğleden önce;öğle;öğleden sonra;akşamüstü;akşam;gece;sabah;öğleden önce;ö;öğleden sonra;akşamüstü;akşam|Milattan Önce;Milattan Sonra;MÖ;MS;MÖ;MS|d MMMM y EEEE;d MMMM y;d MMM y;d.MM.y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} {0};{1} {0};{1} {0};{1} {0}|Bh=B h;Bhm=B h:mm;Bhms=B h:mm:ss;E=ccc;EBh=E h B;EBhm=E B h:mm;EBhms=E B h:mm:ss;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=d E;Eh=E h a;Ehm=E a h:mm;Ehms=E a h:mm:ss;G;Gy=G y;GyM=MM/y G;GyMEd=G dd.MM.y E;GyMMM=G MMM y;GyMMMEd=G d MMM y E;GyMMMd=G d MMM y;GyMd=G dd.MM.y;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=d/M E;MMM=LLL;MMMEd=d MMM E;MMMMEd=d MMMM E;MMMMd=d MMMM;MMMd=d MMM;Md=d/M;S;a;h=a h;hm=a h:mm;hms=a h:mm:ss;hmsv=a h:mm:ss v;hmv=a h:mm v;hv=h a v;d=d;m;mmss=mm:ss;ms=mm:ss;s;v;y=y;d MMMM y EEEE;d MMMM y;yMMMd=d MMM y;d.MM.y;yM=MM/y;yMEd=d.M.y E;yMM=MM.y;yMMM=MMM y;yMMMEd=d MMM y E;yMMMM=MMMM y;yMd=dd.MM.y|{1} {0};{1} {0};{0} (ay: {1});{0} {1};{0} (gün: {1});{0} ├ÖÖ/ÖS: {1}┤;{0} (saat: {1});{0} (dakika: {1});{0} (saniye: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Eş Güdümlü Evrensel Zaman;Greenwich Ortalama Saati;Batı Avrupa Standart Saati;Batı Avrupa Yaz Saati;Orta Avrupa Standart Saati;Orta Avrupa Yaz Saati;Doğu Avrupa Standart Saati;Doğu Avrupa Yaz Saati;Moskova Standart Saati;Moskova Yaz Saati;Samara Standart Saati;Samara Yaz Saati;Yekaterinburg Standart Saati;Yekaterinburg Yaz Saati;Azerbaycan Standart Saati;Azerbaycan Yaz Saati;Ermenistan Standart Saati;Ermenistan Yaz Saati;Gürcistan Standart Saati;Gürcistan Yaz Saati;Kazakistan Saati;Özbekistan Standart Saati;Özbekistan Yaz Saati;Körfez Saati;Arabistan Standart Saati;Arabistan Yaz Saati;İsrail Standart Saati;İsrail Yaz Saati;Hindistan Standart Saati;Hindiçin Saati;Singapur Standart Saati;Hong Kong Standart Saati;Hong Kong Yaz Saati;Çin Standart Saati;Çin Yaz Saati;Japonya Standart Saati;Japonya Yaz Saati;Kore Standart Saati;Kore Yaz Saati;Doğu Avustralya Standart Saati;Doğu Avustralya Yaz Saati;Kuzey Amerika Doğu Standart Saati;Kuzey Amerika Doğu Yaz Saati;Kuzey Amerika Merkezi Standart Saati;Kuzey Amerika Merkezi Yaz Saati;Kuzey Amerika Dağ Standart Saati;Kuzey Amerika Dağ Yaz Saati;Kuzey Amerika Pasifik Standart Saati;Kuzey Amerika Pasifik Yaz Saati;Brasilia Standart Saati;Brasilia Yaz Saati;Arjantin Standart Saati;Arjantin Yaz Saati;İngiltere Yaz Saati;İrlanda Standart Saati|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "tr-cy": ">tr|a=h|l=h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|n~22=Hm=HH:mm;23=Hms=HH:mm:ss;24=Hmsv=HH:mm:ss v;25=Hmv=HH:mm v;26=Hv=HH v;27=M=L;28=MEd=d/M E;29=MMM=LLL;30=MMMEd=d MMM E;31=MMMMEd=d MMMM E;32=MMMMd=d MMMM;33=MMMd=d MMM;34=Md=d/M;35=S;36=a;37=h:mm:ss a zzzz;38=h:mm:ss a z;39=h:mm:ss a;40=h:mm a",
    "de": "H|,|Januar;Februar;März;April;Mai;Juni;Juli;August;September;Oktober;November;Dezember;Jan.;Feb.;März;Apr.;Mai;Juni;Juli;Aug.;Sept.;Okt.;Nov.;Dez.;J;F;M;A;M;J;J;A;S;O;N;D|Januar;Februar;März;April;Mai;Juni;Juli;August;September;Oktober;November;Dezember;Jan;Feb;Mär;Apr;Mai;Jun;Jul;Aug;Sep;Okt;Nov;Dez;J;F;M;A;M;J;J;A;S;O;N;D|Sonntag;Montag;Dienstag;Mittwoch;Donnerstag;Freitag;Samstag;So.;Mo.;Di.;Mi.;Do.;Fr.;Sa.;S;M;D;M;D;F;S|Sonntag;Montag;Dienstag;Mittwoch;Donnerstag;Freitag;Samstag;So;Mo;Di;Mi;Do;Fr;Sa;S;M;D;M;D;F;S|AM;PM;AM;PM;AM;PM|00000111112234444455555503|nachts;morgens;vormittags;mittags;nachmittags;abends;nachts;morgens;vorm.;mittags;nachm.;abends;nachts;morgens;vorm.;mittags;nachm.;abends|v. Chr.;n. Chr.;v. Chr.;n. Chr.;v. Chr.;n. Chr.|EEEE, d. MMMM y;d. MMMM y;dd.MM.y;dd.MM.yy|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'um' {0};{1} 'um' {0};{1}, {0};{1}, {0}|Bh=h 'Uhr' B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E, h 'Uhr' B;EBhm=E, h:mm 'Uhr' B;EBhms=E, h:mm:ss 'Uhr' B;EHm=E, HH:mm;EHms=E, HH:mm:ss;Ed=E, d.;Eh=E, h a;Ehm=E h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=MM/y G;GyMEd=E, dd.MM.y G;GyMMM=MMM y G;GyMMMEd=E, d. MMM y G;GyMMMd=d. MMM y G;GyMd=dd.MM.y G;H=HH 'Uhr';HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH 'Uhr' v;M=L;MEd=E, d.M.;MMM=LLL;MMMEd=E, d. MMM;MMMMEd=E, d. MMMM;MMMMd=d. MMMM;MMMd=d. MMM;MMd=dd.MM.;MMdd=dd.MM.;Md=d.M.;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d. MMMM y;d. MMMM y;yMMdd=dd.MM.y;yM=M/y;yMEd=E, d.M.y;yMM=MM/y;yMMM=MMM y;yMMMEd=E, d. MMM y;yMMMM=MMMM y;yMMMd=d. MMM y;yMd=d.M.y|{1} {0};{1} {0};{0} (Monat: {1});{0} {1};{0} (Tag: {1});{0} ├Tageshälfte: {1}┤;{0} (Stunde: {1});{0} (Minute: {1});{0} (Sekunde: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Koordinierte Weltzeit;Mittlere Greenwich-Zeit;Westeuropäische Normalzeit;Westeuropäische Sommerzeit;Mitteleuropäische Normalzeit;Mitteleuropäische Sommerzeit;Osteuropäische Normalzeit;Osteuropäische Sommerzeit;Moskauer Normalzeit;Moskauer Sommerzeit;Samara-Normalzeit;Samara-Sommerzeit;Jekaterinburger Normalzeit;Jekaterinburger Sommerzeit;Aserbeidschanische Normalzeit;Aserbaidschanische Sommerzeit;Armenische Normalzeit;Armenische Sommerzeit;Georgische Normalzeit;Georgische Sommerzeit;Kasachische Zeit;Usbekische Normalzeit;Usbekische Sommerzeit;Golf-Zeit;Arabische Normalzeit;Arabische Sommerzeit;Israelische Normalzeit;Israelische Sommerzeit;Indische Normalzeit;Indochina-Zeit;Singapurische Normalzeit;Hongkong-Normalzeit;Hongkong-Sommerzeit;Chinesische Normalzeit;Chinesische Sommerzeit;Japanische Normalzeit;Japanische Sommerzeit;Koreanische Normalzeit;Koreanische Sommerzeit;Ostaustralische Normalzeit;Ostaustralische Sommerzeit;Nordamerikanische Ostküsten-Normalzeit;Nordamerikanische Ostküsten-Sommerzeit;Nordamerikanische Zentral-Normalzeit;Nordamerikanische Zentral-Sommerzeit;Rocky-Mountains-Normalzeit;Rocky-Mountains-Sommerzeit;Nordamerikanische Westküsten-Normalzeit;Nordamerikanische Westküsten-Sommerzeit;Brasília-Normalzeit;Brasília-Sommerzeit;Argentinische Normalzeit;Argentinische Sommerzeit;Britische Sommerzeit;Irische Sommerzeit|;WEZ;WESZ;MEZ;MESZ;OEZ;OESZ;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "de-at": ">de|c~0=Jänner;12=Jän.;20=Sep.|d~0=Jänner;12=Jän",
    "de-ch": ">de|b=.|n~15=GyM=M/y G;16=GyMEd=E, MM.dd.Y G;20=GyMd=dd.MM.y GGGGG",
    "de-li": ">de|b=.",
    "de-lu": ">de|g~4=vorm.;5=nachm.",
    "fr": "H|,|janvier;février;mars;avril;mai;juin;juillet;août;septembre;octobre;novembre;décembre;janv.;févr.;mars;avr.;mai;juin;juil.;août;sept.;oct.;nov.;déc.;J;F;M;A;M;J;J;A;S;O;N;D||dimanche;lundi;mardi;mercredi;jeudi;vendredi;samedi;dim.;lun.;mar.;mer.;jeu.;ven.;sam.;D;L;M;M;J;V;S||AM;PM;AM;PM;AM;PM|00000000000012222233333301|du matin;midi;de l’après-midi;du soir;matin;midi;après-midi;soir;mat.;midi;ap.m.;soir|avant Jésus-Christ;après Jésus-Christ;av. J.-C.;ap. J.-C.;av. J.-C.;ap. J.-C.|EEEE d MMMM y;d MMMM y;d MMM y;dd/MM/y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'à' {0};{1} 'à' {0};{1}, {0};{1} {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=E;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=MM/y G;GyMEd=E dd/MM/y GGGGG;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=dd/MM/y GGGGG;H=HH 'h';HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH 'h' v;M=L;MEd=E dd/MM;MMM=LLL;MMMEd=E d MMM;MMMMd=d MMMM;MMMd=d MMM;Md=dd/MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;dd/MM/y;yM=MM/y;yMEd=E dd/MM/y;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMd=dd/MM/y|{1} {0};{1} {0};{0} (mois: {1});{0} {1};{0} (jour: {1});{0} ├cadran: {1}┤;{0} (heure: {1});{0} (minute: {1});{0} (seconde: {1});{0} ├F14: {1}┤;{0} {1}|UTC;+;−;:|temps universel coordonné;heure moyenne de Greenwich;heure normale d’Europe de l’Ouest;heure d’été d’Europe de l’Ouest;heure normale d’Europe centrale;heure d’été d’Europe centrale;heure normale d’Europe de l’Est;heure d’été d’Europe de l’Est;heure normale de Moscou;heure d’été de Moscou;heure normale de Samara;heure d’été de Samara;heure normale d’Ekaterinbourg;heure d’été d’Ekaterinbourg;heure normale de l’Azerbaïdjan;heure d’été d’Azerbaïdjan;heure normale de l’Arménie;heure d’été d’Arménie;heure normale de la Géorgie;heure d’été de Géorgie;heure du Kazakhstan;heure normale de l’Ouzbékistan;heure d’été de l’Ouzbékistan;heure du Golfe;heure normale de l’Arabie;heure d’été de l’Arabie;heure normale d’Israël;heure d’été d’Israël;heure de l’Inde;heure d’Indochine;heure de Singapour;heure normale de Hong Kong;heure d’été de Hong Kong;heure normale de la Chine;heure d’été de Chine;heure normale du Japon;heure d’été du Japon;heure normale de la Corée;heure d’été de Corée;heure normale de l’Est de l’Australie;heure d’été de l’Est de l’Australie;heure normale de l’Est nord-américain;heure d’été de l’Est nord-américain;heure normale du centre nord-américain;heure d’été du centre nord-américain;heure normale des Rocheuses;heure d’été des Rocheuses;heure normale du Pacifique nord-américain;heure d’été du Pacifique nord-américain;heure normale de Brasilia;heure d’été de Brasilia;heure normale d’Argentine;heure d’été de l’Argentine;heure d’été britannique;heure d’été irlandaise|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "fr-be": ">fr|k~3=d/MM/yy|l~0=H 'h' mm 'min' ss 's' zzzz|n~22=H 'h' mm 'min' ss 's' zzzz;55=d/MM/yy",
    "fr-ca": ">fr|c~18=juill.|g=a.m.;p.m.;a.m.;p.m.;a;p|i~4=du mat.;7=du soir;10=après-midi;11=du soir|k~3=y-MM-dd|l=HH 'h' mm 'min' ss 's' zzzz;HH 'h' mm 'min' ss 's' z;HH 'h' mm 'min' ss 's';HH 'h' mm|n=Bh=h 'h' B;Bhm=h 'h' mm B;Bhms=h 'h' mm 'min' ss 's' B;E=E;EBh=E h 'h' B;EBhm=E h 'h' mm B;EBhms=E h 'h' mm 'min' ss 's' B;EHm=E HH 'h' mm;EHms=E HH 'h' mm 'min' ss 's';Ed=E d;Eh=E h 'h' a;Ehm=E h 'h' mm a;Ehms=E h 'h' mm 'min' ss 's' a;G;Gy=y G;GyM=y-MM G;GyMEd=E y-MM-dd G;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=y-MM-dd GGGGG;H=HH 'h';HH 'h' mm 'min' ss 's' zzzz;HH 'h' mm 'min' ss 's' z;HH 'h' mm 'min' ss 's';HH 'h' mm;Hm=HH 'h' mm;Hms=HH 'h' mm 'min' ss 's';Hmsv=HH 'h' mm 'min' ss 's' v;Hmv=HH 'h' mm v;Hv=HH 'h' v;M=L;MEd=E MM-dd;MMM=LLL;MMMEd=E d MMM;MMMMd=d MMMM;MMMd=d MMM;MMd=MM-dd;MMdd=MM-dd;Md=MM-dd;S;a;h=h 'h' a;hm=h 'h' mm a;hms=h 'h' mm 'min' ss 's' a;hmsv=h 'h' mm 'min' ss 's' a v;hmv=h 'h' mm a v;hv=h 'h' a v;d=d;m;ms=mm 'min' ss 's';s;v;y=y;EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;y-MM-dd;yM=y-MM;yMEd=E y-MM-dd;yMM=y-MM;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMd=y-MM-dd|q~2=heure normale de l’Europe de l’Ouest;3=heure avancée de l’Europe de l’Ouest;4=heure normale de l’Europe centrale;5=heure avancée de l’Europe centrale;6=heure normale de l’Europe de l’Est;7=heure avancée de l’Europe de l’Est;9=heure avancée de Moscou;13=heure avancée d’Ekaterinbourg;15=heure avancée d’Azerbaïdjan;17=heure avancée d’Arménie;19=heure avancée de Géorgie;22=heure avancée de l’Ouzbékistan;25=heure avancée de l’Arabie;27=heure avancée d’Israël;32=heure avancée de Hong Kong;33=heure normale de Chine;34=heure avancée de Chine;36=heure avancée du Japon;38=heure avancée de Corée;40=heure avancée de l’Est de l’Australie;41=heure normale de l’Est;42=heure avancée de l’Est;43=heure normale du Centre;44=heure avancée du Centre;46=heure avancée des Rocheuses;47=heure normale du Pacifique;48=heure avancée du Pacifique;50=heure avancée de Brasilia;52=heure avancée de l’Argentine;53=heure avancée britannique;54=heure avancée irlandaise|r~40=HNE;41=HAE;42=HNC;43=HAC;44=HNR;45=HAR;46=HNP;47=HAP",
    "fr-ch": ">fr|i~4=du mat.;6=de l’ap.m.;7=du soir;8=du mat.;10=de l’ap.m.;11=du soir|k~0=EEEE, d MMMM y;3=dd.MM.yy|l~0=HH.mm:ss 'h' zzzz|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=E;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=MM/y G;GyMEd=E dd/MM/y GGGGG;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=dd/MM/y GGGGG;H=HH 'h';HH.mm:ss 'h' zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH 'h' v;M=L;MEd=E, dd.MM.;MMM=LLL;MMMEd=E d MMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd.MM;Md=dd.MM.;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y;d MMMM y;yMMMd=d MMM y;dd.MM.yy;yM=MM.y;yMEd=E, dd.MM.y;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMd=dd.MM.y",
    "fr-cm": ">fr|g=matin;soir;mat.;soir;mat.;soir|n~11=Ehm=E h:mm;12=Ehms=E h:mm:ss;40=h=h;41=hm=h:mm;42=hms=h:mm:ss;43=hmsv=h:mm:ss v;44=hmv=h:mm v",
    "fr-dj": ">fr|a=h|l=h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|n~22=Hm=HH:mm;23=Hms=HH:mm:ss;24=Hmsv=HH:mm:ss v;25=Hmv=HH:mm v;26=Hv=HH 'h' v;27=M=L;28=MEd=E dd/MM;29=MMM=LLL;30=MMMEd=E d MMM;31=MMMMd=d MMMM;32=MMMd=d MMM;33=Md=dd/MM;34=S;35=a;36=h:mm:ss a zzzz;37=h:mm:ss a z;38=h:mm:ss a;39=h:mm a",
    "fr-ht": ">fr|h=00001111111123333344444402|i=de la nuit;du matin;midi;de l’après-midi;du soir;matin;matin;midi;après-midi;soir;matin;mat.;midi;ap.m.;soir",
    "fr-ma": ">fr|c~12=jan.;13=fév.;14=mar.;17=jui.|g~0=a.m.;1=p.m.",
    "fr-ml": ">fr|m~3={1}, {0}",
    "fr-re": ">fr|i~4=mat.;6=ap.m.",
    "es": "H|,|enero;febrero;marzo;abril;mayo;junio;julio;agosto;septiembre;octubre;noviembre;diciembre;ene;feb;mar;abr;may;jun;jul;ago;sept;oct;nov;dic;E;F;M;A;M;J;J;A;S;O;N;D||domingo;lunes;martes;miércoles;jueves;viernes;sábado;dom;lun;mar;mié;jue;vie;sáb;D;L;M;X;J;V;S||a.\u00a0m.;p.\u00a0m.;a. m.;p. m.;a. m.;p. m.|00000011111123333333444402|de la madrugada;de la mañana;del mediodía;de la tarde;de la noche;de la madrugada;de la mañana;del mediodía;de la tarde;de la noche;de la madrugada;de la mañana;del mediodía;de la tarde;de la noche|antes de Cristo;después de Cristo;a. C.;d. C.;a. C.;d. C.|EEEE, d 'de' MMMM 'de' y;d 'de' MMMM 'de' y;d MMM y;d/M/yy|H:mm:ss (zzzz);H:mm:ss z;H:mm:ss;H:mm|{1}, {0};{1} 'a' 'las' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E, H:mm;EHms=E, H:mm:ss;Ed=E d;Eh=E h a;Ehm=E, h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, d/M/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMM=MMMM 'de' y G;GyMMMMEd=E, d 'de' MMMM 'de' y G;GyMMMMd=d 'de' MMMM 'de' y G;GyMMMd=d MMM y G;GyMd=d/M/y G;H=H;H:mm:ss (zzzz);H:mm:ss z;H:mm:ss;H:mm;Hm=H:mm;Hms=H:mm:ss;Hmsv=H:mm:ss v;Hmsvvvv=H:mm:ss (vvvv);Hmv=H:mm v;Hv=H v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d 'de' MMMM;MMMMd=d 'de' MMMM;MMMd=d MMM;MMd=d/M;MMdd=d/M;Md=d/M;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmsvvvv=h:mm:ss a (vvvv);hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d 'de' MMMM 'de' y;yMMMMd=d 'de' MMMM 'de' y;yMMMd=d MMM y;d/M/yy;yM=M/y;yMEd=EEE, d/M/y;yMM=M/y;yMMM=MMM y;yMMMEd=EEE, d MMM y;yMMMM=MMMM 'de' y;yMMMMEd=EEE, d 'de' MMMM 'de' y;yMd=d/M/y|{1} {0};{1} {0};{0} (mes: {1});{0} {1};{0} (día: {1});{0} ├a.\u00a0m./p.\u00a0m.: {1}┤;{0} (hora: {1});{0} (minuto: {1});{0} (segundo: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|tiempo universal coordinado;hora del meridiano de Greenwich;hora estándar de Europa occidental;hora de verano de Europa occidental;hora estándar de Europa central;hora de verano de Europa central;hora estándar de Europa oriental;hora de verano de Europa oriental;hora estándar de Moscú;hora de verano de Moscú;hora estándar de Samara;hora de verano de Samara;hora estándar de Ekaterimburgo;hora de verano de Ekaterimburgo;hora estándar de Azerbaiyán;hora de verano de Azerbaiyán;hora estándar de Armenia;hora de verano de Armenia;hora estándar de Georgia;hora de verano de Georgia;hora de Kazajistán;hora estándar de Uzbekistán;hora de verano de Uzbekistán;hora estándar del Golfo;hora estándar de Arabia;hora de verano de Arabia;hora estándar de Israel;hora de verano de Israel;hora estándar de la India;hora de Indochina;hora de Singapur;hora estándar de Hong Kong;hora de verano de Hong Kong;hora estándar de China;hora de verano de China;hora estándar de Japón;hora de verano de Japón;hora estándar de Corea;hora de verano de Corea;hora estándar de Australia oriental;hora de verano de Australia oriental;hora estándar oriental;hora de verano oriental;hora estándar central;hora de verano central;hora estándar de las Montañas Rocosas;hora de verano de las Montañas Rocosas;hora estándar del Pacífico;hora de verano del Pacífico;hora estándar de Brasilia;hora de verano de Brasilia;hora estándar de Argentina;hora de verano de Argentina;hora de verano británica;hora de verano de Irlanda|GMT;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "es-419": ">es|a=h|b=.|e~17=M|g=a.m.;p.m.;a.m.;p.m.;a.m.;p.m.|j~2=a.C.;3=d.C.;4=a.C.;5=d.C.|l=h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E, HH:mm;EHms=E, HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E, h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, d/M/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMM=MMMM 'de' y G;GyMMMMEd=E, d 'de' MMMM 'de' y G;GyMMMMd=d 'de' MMMM 'de' y G;GyMMMd=d 'de' MMM 'de' y G;GyMd=d/M/y G;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmsvvvv=HH:mm:ss vvvv;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d 'de' MMMM;MMMMd=d 'de' MMMM;MMMd=d MMM;MMMdd=dd-MMM;MMd=d/M;MMdd=d/M;Md=d/M;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmsvvvv=h:mm:ss a (vvvv);hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d 'de' MMMM 'de' y;yMMMMd=d 'de' MMMM 'de' y;yMMMd=d MMM y;d/M/yy;yM=M/y;yMEd=E d/M/y;yMM=M/y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM 'de' y;yMMMMEd=EEE, d 'de' MMMM 'de' y;yMd=d/M/y|o~5={0} ├a.m./p.m.: {1}┤|q~0=hora universal coordinada;2=hora estándar de Europa del Oeste;3=hora de verano de Europa del Oeste;6=hora estándar de Europa del Este;7=hora de verano de Europa del Este;28=hora de India;45=hora estándar de la montaña;46=hora de verano de la montaña;54=hora estándar de Irlanda|r~0=;1=;2=;3=;4=;5=;6=",
    "es-ar": ">es-419|b=,|g=a.\u00a0m.;p.\u00a0m.;a. m.;p. m.;a. m.;p. m.|i=madrugada;mañana;mediodía;tarde;noche;madrugada;mañana;mediodía;tarde;noche;madrugada;mañana;mediodía;tarde;noche|n~18=GyMMMEd=E, d 'de' MMM 'de' y G;22=GyMMMd=d MMM y G;28=Hmsvvvv=HH:mm:ss (vvvv);32=MEd=E d-M;50=hms=hh:mm:ss;63=yMMMd=d 'de' MMM 'de' y;65=yM=M-y;66=yMEd=E, d/M/y|o~5={0} ├a.\u00a0m./p.\u00a0m.: {1}┤|r~50=ART;51=ARST",
    "es-bo": ">es-419|b=,|g=a.\u00a0m.;p.\u00a0m.;a. m.;p. m.;a. m.;p. m.|k~2=d MMM 'de' y|o~5={0} ├a.\u00a0m./p.\u00a0m.: {1}┤",
    "es-br": ">es-419|a=H|l=HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|n~25=HH:mm:ss zzzz;26=HH:mm:ss z;27=HH:mm:ss;28=HH:mm;29=Hm=HH:mm;30=Hms=HH:mm:ss;31=Hmsv=HH:mm:ss v;32=Hmsvvvv=HH:mm:ss vvvv;33=Hmv=HH:mm v;34=Hv=HH v;35=M=L;36=MEd=E, d/M;37=MMM=LLL;38=MMMEd=E, d MMM;39=MMMMEd=E, d 'de' MMMM;40=MMMMd=d 'de' MMMM;41=MMMd=d MMM;42=MMMdd=dd-MMM;43=MMd=d/M;44=MMdd=d/M;45=Md=d/M;46=S;47=a",
    "es-cl": ">es-BO|d=enero;febrero;marzo;abril;mayo;junio;julio;agosto;septiembre;octubre;noviembre;diciembre;ene.;feb.;mar.;abr.;may.;jun.;jul.;ago.;sept.;oct.;nov.;dic.;E;F;M;A;M;J;J;A;S;O;N;D|k~2=dd-MM-y;3=dd-MM-yy|n~22=GyMMMd=d MMM y G;32=MEd=E, dd-MM;41=Md=dd-MM;63=dd-MM-y;64=yM=MM-y;65=yMEd=E dd-MM-y;66=yMM=M/y;67=yMMM=MMM y;68=yMMMEd=E, d MMM y;69=yMMMM=MMMM 'de' y;70=yMMMMEd=EEE, d 'de' MMMM 'de' y;71=yMMMd=d MMM y;72=yMd=dd-MM-y",
    "es-co": ">es-CL|e~17=m|f=domingo;lunes;martes;miércoles;jueves;viernes;sábado;dom;lun;mar;mié;jue;vie;sáb;d;l;m;m;j;v;s|h=00000000000012222222333301|i=de la mañana;m.;de la tarde;de la noche;de la mañana;m.;de la tarde;de la noche;de la mañana;m.;de la tarde;de la noche|k~2=d/MM/y;3=d/MM/yy|n~17=GyMMM=MMM 'de' y G;18=GyMMMEd=E, d MMM 'de' y G;22=GyMMMd=d 'de' MMM 'de' y G;24=H=H;25=Hm=H:mm;26=Hms=H:mm:ss;32=MEd=E, d/M;34=MMMEd=E, d 'de' MMM;37=MMMd=d 'de' MMM;38=MMMdd=d 'de' MMM;41=Md=d/M;63=d/MM/y;64=yM=M/y;65=yMEd=EEE, d/M/y;67=yMMM=MMM 'de' y;71=yMMMd=d 'de' MMM 'de' y;72=yMd=d/M/y",
    "es-cr": ">es-BO|k~2=d MMM y",
    "es-do": ">es-CR|b=.|i~10=día;11=mañana;12=mediodía;13=tarde;14=noche|n~63=yMMMd=d MMM 'de' y|o~2={0} (Mes: {1});4={0} (Día: {1});7={0} (Minuto: {1});8={0} (Segundo: {1})",
    "es-gt": ">es-CL|b=.|d=|k~2=d/MM/y;3=d/MM/yy|n~22=GyMMMd=d 'de' MMM 'de' y G;32=MEd=E, d/M;41=Md=d/M;63=d/MM/y;64=yM=M/y;65=yMEd=E d/M/y;72=yMd=d/M/y",
    "es-hn": ">es-CR|b=.|k~0=EEEE dd 'de' MMMM 'de' y;1=dd 'de' MMMM 'de' y|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E, HH:mm;EHms=E, HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E, h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, d/M/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMM=MMMM 'de' y G;GyMMMMEd=E, d 'de' MMMM 'de' y G;GyMMMMd=d 'de' MMMM 'de' y G;GyMMMd=d 'de' MMM 'de' y G;GyMd=d/M/y G;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmsvvvv=HH:mm:ss vvvv;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d 'de' MMMM;MMMMd=d 'de' MMMM;MMMd=d MMM;MMMdd=dd-MMM;MMd=d/M;MMdd=d/M;Md=d/M;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmsvvvv=h:mm:ss a (vvvv);hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE dd 'de' MMMM 'de' y;dd 'de' MMMM 'de' y;yMMMd=d MMM y;d/M/yy;yM=M/y;yMEd=E d/M/y;yMM=M/y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM 'de' y;yMMMMEd=EEE, d 'de' MMMM 'de' y;yMMMMd=d 'de' MMMM 'de' y;yMd=d/M/y|o~5={0} ├a.m./p.m.: {1}┤",
    "es-mx": ">es-419|c~20=sep|g~4=a. m.;5=p. m.|k~3=dd/MM/yy|n~7=EHm=E HH:mm;8=EHms=E HH:mm:ss;11=Ehm=E h:mm a;12=Ehms=E h:mm:ss a;22=GyMMMd=d MMM y G;28=Hmsvvvv=HH:mm:ss (vvvv);34=MMMEd=E d 'de' MMM;39=MMd=d/MM;40=MMdd=dd/MM;64=dd/MM/yy;66=yMEd=E, d/M/y;67=yMM=MM/y;69=yMMMEd=EEE, d 'de' MMM 'de' y|q~2=hora estándar de Europa occidental;3=hora de verano de Europa occidental;6=hora estándar de Europa oriental;7=hora de verano de Europa oriental",
    "es-ni": ">es-CR|b=.|o~5={0} ├a.m./p.m.: {1}┤",
    "es-pa": ">es-GT|i~2=mediodía;7=mediodía;12=mediodía|k~2=MM/dd/y;3=MM/dd/yy|n~32=MEd=E, MM/dd;41=Md=MM/dd;63=MM/dd/y;64=yM=MM/y;65=yMEd=E MM/dd/y;72=yMd=MM/dd/y|o~5={0} ├a.m./p.m.: {1}┤",
    "es-pe": ">es-NI|c~8=setiembre;12=ene.;13=feb.;14=mar.;15=abr.;16=may.;17=jun.;18=jul.;19=ago.;20=set.;21=oct.;22=nov.;23=dic.|d=Enero;Febrero;Marzo;Abril;Mayo;Junio;Julio;Agosto;Setiembre;Octubre;Noviembre;Diciembre;Ene.;Feb.;Mar.;Abr.;May.;Jun.;Jul.;Ago.;Set.;Oct.;Nov.;Dic.;E;F;M;A;M;J;J;A;S;O;N;D|k~3=d/MM/yy|n~64=d/MM/yy",
    "es-ph": ">es|a=h|l=h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|n~25=Hm=H:mm;26=Hms=H:mm:ss;27=Hmsv=H:mm:ss v;28=Hmsvvvv=H:mm:ss (vvvv);29=Hmv=H:mm v;30=Hv=H v;31=M=L;32=MEd=E, d/M;33=MMM=LLL;34=MMMEd=E, d MMM;35=MMMMEd=E, d 'de' MMMM;36=MMMMd=d 'de' MMMM;37=MMMd=d MMM;38=MMd=d/M;39=MMdd=d/M;40=Md=d/M;41=S;42=a;43=h:mm:ss a zzzz;44=h:mm:ss a z;45=h:mm:ss a;46=h:mm a",
    "es-pr": ">es-PA|i~2=del mediodía;7=del mediodía;12=del mediodía",
    "es-py": ">es-PE|b=,|c~8=septiembre;20=sept.|d=|k~3=d/M/yy|n~64=d/M/yy",
    "es-sv": ">es-CR|b=.",
    "es-us": ">es-PH|b=.|e~17=M|g=a.m.;p.m.;a.m.;p.m.;a.m.;p.m.|j~2=a.C.;3=d.C.;4=a.C.;5=d.C.|k~3=d/M/y|n~7=EHm=E HH:mm;8=EHms=E HH:mm:ss;11=Ehm=E h:mm a;12=Ehms=E h:mm:ss a;15=GyM=MM-y G;16=GyMEd=E, dd-MM-y G;24=H=HH;25=Hm=HH:mm;26=Hms=HH:mm:ss;27=Hmsv=HH:mm:ss v;28=Hmsvvvv=HH:mm:ss (vvvv);29=Hmv=HH:mm v;30=Hv=HH v;34=MMMEd=E, d 'de' MMM;38=MMMdd=dd-MMM;39=MMd=d/MM;40=MMdd=dd/MM;41=Md=d/M;42=S;43=a;44=h:mm:ss a zzzz;45=h:mm:ss a z;46=h:mm:ss a;47=h:mm a;48=h=h a;49=hm=h:mm a;50=hms=h:mm:ss a;51=hmsv=h:mm:ss a v;52=hmsvvvv=h:mm:ss a (vvvv);53=hmv=h:mm a v;54=hv=h a v;55=d=d;56=m;57=ms=mm:ss;58=s;59=v;60=y=y;61=EEEE, d 'de' MMMM 'de' y;62=yMMMMd=d 'de' MMMM 'de' y;63=yMMMd=d MMM y;64=yMd=d/M/y;65=yM=M/y;66=yMEd=E, d/M/y;67=yMM=MM/y;68=yMMM=MMM y;69=yMMMEd=EEE, d 'de' MMM 'de' y;70=yMMMM=MMMM 'de' y;71=yMMMMEd=EEE, d 'de' MMMM 'de' y|q~0=hora universal coordinada;28=hora de India;54=hora estándar de Irlanda|r~0=;1=;2=;3=;4=;5=;6=;40=EST;41=EDT;42=CST;43=CDT;44=MST;45=MDT;46=PST;47=PDT",
    "es-uy": ">es-PE|b=,|k~3=d/M/yy|n~64=d/M/yy",
    "it": "H|,|gennaio;febbraio;marzo;aprile;maggio;giugno;luglio;agosto;settembre;ottobre;novembre;dicembre;gen;feb;mar;apr;mag;giu;lug;ago;set;ott;nov;dic;G;F;M;A;M;G;L;A;S;O;N;D||domenica;lunedì;martedì;mercoledì;giovedì;venerdì;sabato;dom;lun;mar;mer;gio;ven;sab;D;L;M;M;G;V;S||AM;PM;AM;PM;m.;p.|00000011111123333344444402|di notte;di mattina;mezzogiorno;del pomeriggio;di sera;di notte;di mattina;mezzogiorno;di pomeriggio;di sera;di notte;di mattina;mezzogiorno;di pomeriggio;di sera|avanti Cristo;dopo Cristo;a.C.;d.C.;aC;dC|EEEE d MMMM y;d MMMM y;d MMM y;dd/MM/yy|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'alle' 'ore' {0};{1} 'alle' 'ore' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E dd/MM/y G;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=dd/MM/y G;H=H;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E dd/MM;MMM=LLL;MMMEd=E d MMM;MMMMd=d MMMM;MMMd=d MMM;Md=dd/MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;dd/MM/yy;yM=MM/y;yMEd=E dd/MM/y;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMd=dd/MM/y|{1} {0};{1} {0};{0} (mese: {1});{0} {1};{0} (giorno: {1});{0} ├AM/PM: {1}┤;{0} (ora: {1});{0} (minuto: {1});{0} (secondo: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Tempo coordinato universale;Ora del meridiano di Greenwich;Ora standard dell’Europa occidentale;Ora legale dell’Europa occidentale;Ora standard dell’Europa centrale;Ora legale dell’Europa centrale;Ora standard dell’Europa orientale;Ora legale dell’Europa orientale;Ora standard di Mosca;Ora legale di Mosca;Ora standard di Samara;Ora legale di Samara;Ora standard di Ekaterinburg;Ora legale di Ekaterinburg;Ora standard dell’Azerbaigian;Ora legale dell’Azerbaigian;Ora standard dell’Armenia;Ora legale dell’Armenia;Ora standard della Georgia;Ora legale della Georgia;Ora del Kazakistan;Ora standard dell’Uzbekistan;Ora legale dell’Uzbekistan;Ora del Golfo;Ora standard araba;Ora legale araba;Ora standard di Israele;Ora legale di Israele;Ora standard dell’India;Ora dell’Indocina;Ora di Singapore;Ora standard di Hong Kong;Ora legale di Hong Kong;Ora standard della Cina;Ora legale della Cina;Ora standard del Giappone;Ora legale del Giappone;Ora standard coreana;Ora legale coreana;Ora standard dell’Australia orientale;Ora legale dell’Australia orientale;Ora standard orientale USA;Ora legale orientale USA;Ora standard centrale USA;Ora legale centrale USA;Ora standard Montagne Rocciose USA;Ora legale Montagne Rocciose USA;Ora standard del Pacifico USA;Ora legale del Pacifico USA;Ora standard di Brasilia;Ora legale di Brasilia;Ora standard dell’Argentina;Ora legale dell’Argentina;Ora legale del Regno Unito;Ora legale dell’Irlanda|;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "it-ch": ">it|b=.|k~0=EEEE, d MMMM y;3=dd.MM.yy|n~52=EEEE, d MMMM y;55=dd.MM.yy",
    "pt": "H|,|janeiro;fevereiro;março;abril;maio;junho;julho;agosto;setembro;outubro;novembro;dezembro;jan.;fev.;mar.;abr.;mai.;jun.;jul.;ago.;set.;out.;nov.;dez.;J;F;M;A;M;J;J;A;S;O;N;D||domingo;segunda-feira;terça-feira;quarta-feira;quinta-feira;sexta-feira;sábado;dom.;seg.;ter.;qua.;qui.;sex.;sáb.;D;S;T;Q;Q;S;S||AM;PM;AM;PM;AM;PM|00000011111123333334444402|da madrugada;da manhã;meio-dia;da tarde;da noite;da madrugada;da manhã;meio-dia;da tarde;da noite;da madrugada;da manhã;meio-dia;da tarde;da noite|antes de Cristo;depois de Cristo;a.C.;d.C.;a.C.;d.C.|EEEE, d 'de' MMMM 'de' y;d 'de' MMMM 'de' y;d 'de' MMM 'de' y;dd/MM/y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'às' {0};{1} 'às' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E, h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E, HH:mm;EHms=E, HH:mm:ss;Ed=E, d;Eh=E, h a;Ehm=E, h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=MM/y G;GyMEd=E, MM/dd/y G;GyMMM=MMM 'de' y G;GyMMMEd=E, d 'de' MMM 'de' y G;GyMMMd=d 'de' MMM 'de' y G;GyMd=dd/MM/y GGGGG;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, dd/MM;MMM=LLL;MMMEd=E, d 'de' MMM;MMMMEd=E, d 'de' MMMM;MMMMd=d 'de' MMMM;MMMd=d 'de' MMM;MMdd=dd/MM;Md=dd/MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a, v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d 'de' MMMM 'de' y;yMMMMd=d 'de' MMMM 'de' y;yMMMd=d 'de' MMM 'de' y;dd/MM/y;yM=MM/y;yMEd=E, dd/MM/y;yMM=MM/y;yMMM=MMM 'de' y;yMMMEd=E, d 'de' MMM 'de' y;yMMMM=MMMM 'de' y;yMMMMEd=E, d 'de' MMMM 'de' y;yMd=dd/MM/y|{1} {0};{1} {0};{0} (mês: {1});{0} {1};{0} (dia: {1});{0} ├AM/PM: {1}┤;{0} (hora: {1});{0} (minuto: {1});{0} (segundo: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Horário Universal Coordenado;Horário do Meridiano de Greenwich;Horário Padrão da Europa Ocidental;Horário de Verão da Europa Ocidental;Horário Padrão da Europa Central;Horário de Verão da Europa Central;Horário Padrão da Europa Oriental;Horário de Verão da Europa Oriental;Horário Padrão de Moscou;Horário de Verão de Moscou;Horário Padrão de Samara;Horário de Verão de Samara;Horário Padrão de Ecaterimburgo;Horário de Verão de Ecaterimburgo;Horário Padrão do Arzeibaijão;Horário de Verão do Arzeibaijão;Horário Padrão da Armênia;Horário de Verão da Armênia;Horário Padrão da Geórgia;Horário de Verão da Geórgia;Horário do Cazaquistão;Horário Padrão do Uzbequistão;Horário de Verão do Uzbequistão;Horário do Golfo;Horário Padrão da Arábia;Horário de Verão da Arábia;Horário Padrão de Israel;Horário de Verão de Israel;Horário Padrão da Índia;Horário da Indochina;Horário Padrão de Singapura;Horário Padrão de Hong Kong;Horário de Verão de Hong Kong;Horário Padrão da China;Horário de Verão da China;Horário Padrão do Japão;Horário de Verão do Japão;Horário Padrão da Coreia;Horário de Verão da Coreia;Horário Padrão da Austrália Oriental;Horário de Verão da Austrália Oriental;Horário Padrão do Leste;Horário de Verão do Leste;Horário Padrão Central;Horário de Verão Central;Horário Padrão das Montanhas;Horário de Verão das Montanhas;Horário Padrão do Pacífico;Horário de Verão do Pacífico;Horário Padrão de Brasília;Horário de Verão de Brasília;Horário Padrão da Argentina;Horário de Verão da Argentina;Horário de Verão Britânico;Horário Padrão Irlandês|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;BRT;BRST;;;;",
    "pt-pt": ">pt|e~7=domingo;8=segunda;9=terça;10=quarta;11=quinta;12=sexta;13=sábado|g=da manhã;da tarde;a.m.;p.m.;a.m.;p.m.|i~10=madrugada;11=manhã;13=tarde;14=noite|k~2=dd/MM/y;3=dd/MM/yy|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E, h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E, HH:mm;EHms=E, HH:mm:ss;Ed=E, d;Eh=E, h a;Ehm=E, h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=MM/y G;GyMEd=E, dd/MM/y G;GyMMM=MMM 'de' y G;GyMMMEd=E, d 'de' MMM 'de' y G;GyMMMd=d 'de' MMM 'de' y G;GyMd=dd/MM/y G;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, dd/MM;MMM=LLL;MMMEd=E, d/MM;MMMMEd=ccc, d 'de' MMMM;MMMMd=d 'de' MMMM;MMMd=d/MM;MMdd=dd/MM;Md=dd/MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a, v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d 'de' MMMM 'de' y;yMMMMd=d 'de' MMMM 'de' y;dd/MM/y;yM=MM/y;yMEd=E, dd/MM/y;yMM=MM/y;yMMM=MM/y;yMMMEEEEd=EEEE, d/MM/y;yMMMEd=E, d/MM/y;yMMMM=MMMM 'de' y;yMMMMEd=ccc, d 'de' MMMM 'de' y;yMMMd=d/MM/y;yMd=dd/MM/y|o~5={0} ├am/pm: {1}┤|q=Hora Coordenada Universal;Hora de Greenwich;Hora padrão da Europa Ocidental;Hora de verão da Europa Ocidental;Hora padrão da Europa Central;Hora de verão da Europa Central;Hora padrão da Europa Oriental;Hora de verão da Europa Oriental;Hora padrão de Moscovo;Hora de verão de Moscovo;Hora padrão de Samara;Hora de verão de Samara;Hora padrão de Ecaterimburgo;Hora de verão de Ecaterimburgo;Hora padrão do Azerbaijão;Hora de verão do Azerbaijão;Hora padrão da Arménia;Hora de verão da Arménia;Hora padrão da Geórgia;Hora de verão da Geórgia;Hora do Cazaquistão;Hora padrão do Uzbequistão;Hora de verão do Uzbequistão;Hora padrão do Golfo;Hora padrão da Arábia;Hora de verão da Arábia;Hora padrão de Israel;Hora de verão de Israel;Hora padrão da Índia;Hora da Indochina;Hora padrão de Singapura;Hora padrão de Hong Kong;Hora de verão de Hong Kong;Hora padrão da China;Hora de verão da China;Hora padrão do Japão;Hora de verão do Japão;Hora padrão da Coreia;Hora de verão da Coreia;Hora padrão da Austrália Oriental;Hora de verão da Austrália Oriental;Hora padrão oriental norte-americana;Hora de verão oriental norte-americana;Hora padrão central norte-americana;Hora de verão central norte-americana;Hora padrão de montanha norte-americana;Hora de verão de montanha norte-americana;Hora padrão do Pacífico norte-americana;Hora de verão do Pacífico norte-americana;Hora padrão de Brasília;Hora de verão de Brasília;Hora padrão da Argentina;Hora de verão da Argentina;Hora de verão Britânica;Hora de verão da Irlanda|r~1=WET;2=WEST;3=CET;4=CEST;5=EET;6=EEST;48=;49=",
    "pt-ao": ">pt-PT|r~1=;2=;3=;4=;5=;6=",
    "pt-mo": ">pt-AO|a=h|l=h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|n~22=Hm=HH:mm;23=Hms=HH:mm:ss;24=Hmsv=HH:mm:ss v;25=Hmv=HH:mm v;26=Hv=HH v;27=M=L;28=MEd=E, dd/MM;29=MMM=LLL;30=MMMEd=E, d/MM;31=MMMMEd=ccc, d 'de' MMMM;32=MMMMd=d 'de' MMMM;33=MMMd=d/MM;34=MMdd=dd/MM;35=Md=dd/MM;36=S;37=a;38=h:mm:ss a zzzz;39=h:mm:ss a z;40=h:mm:ss a;41=h:mm a",
    "ja": "H|.|1月;2月;3月;4月;5月;6月;7月;8月;9月;10月;11月;12月;1月;2月;3月;4月;5月;6月;7月;8月;9月;10月;11月;12月;1;2;3;4;5;6;7;8;9;10;11;12||日曜日;月曜日;火曜日;水曜日;木曜日;金曜日;土曜日;日;月;火;水;木;金;土;日;月;火;水;木;金;土||午前;午後;午前;午後;午前;午後|00001111111123334445555002|夜中;朝;正午;昼;夕方;夜;夜中;朝;正午;昼;夕方;夜;夜中;朝;正午;昼;夕方;夜|紀元前;西暦;紀元前;西暦;BC;AD|y年M月d日EEEE;y年M月d日;y/MM/dd;y/MM/dd|H時mm分ss秒 zzzz;H:mm:ss z;H:mm:ss;H:mm|{1} {0};{1} {0};{1} {0};{1} {0}|Bh=BK時;Bhm=BK:mm;Bhms=BK:mm:ss;E=ccc;EBh=BK時 (E);EBhm=BK:mm (E);EBhms=BK:mm:ss (E);EEEEd=d日EEEE;EHm=H:mm (E);EHms=H:mm:ss (E);Ed=d日(E);Eh=aK時 (E);Ehm=aK:mm (E);Ehms=aK:mm:ss (E);G;Gy=Gy年;GyM=Gy/M;GyMEd=Gy/M/d(E);GyMMM=Gy年M月;GyMMMEEEEd=Gy年M月d日EEEE;GyMMMEd=Gy年M月d日(E);GyMMMd=Gy年M月d日;GyMd=Gy/M/d;H=H時;H時mm分ss秒 zzzz;H:mm:ss z;H:mm:ss;H:mm;Hm=H:mm;Hms=H:mm:ss;Hmsv=H:mm:ss v;Hmv=H:mm v;Hv=H時 v;M=M月;MEEEEd=M/dEEEE;MEd=M/d(E);MMM=M月;MMMEEEEd=M月d日EEEE;MMMEd=M月d日(E);MMMMd=M月d日;MMMd=M月d日;Md=M/d;S;a;h=aK時;hm=aK:mm;hms=aK:mm:ss;hmsv=aK:mm:ss v;hmv=aK:mm v;hv=aK時 v;d=d日;m;ms=mm:ss;s;v;y=y年;yMEEEEd=y/M/dEEEE;yMd=y/M/d;yM=y/M;yMEd=y/M/d(E);yMM=y/MM;yMMM=y年M月;yMMMEEEEd=y年M月d日EEEE;yMMMEd=y年M月d日(E);yMMMM=y年M月;yMMMd=y年M月d日|{1} {0};{1} {0};{0} (月: {1});{0} {1};{0} (日: {1});{0} ├午前/午後: {1}┤;{0} (時: {1});{0} (分: {1});{0} (秒: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|協定世界時;グリニッジ標準時;西ヨーロッパ標準時;西ヨーロッパ夏時間;中央ヨーロッパ標準時;中央ヨーロッパ夏時間;東ヨーロッパ標準時;東ヨーロッパ夏時間;モスクワ標準時;モスクワ夏時間;サマラ標準時;サマラ夏時間;エカテリンブルグ標準時;エカテリンブルグ夏時間;アゼルバイジャン標準時;アゼルバイジャン夏時間;アルメニア標準時;アルメニア夏時間;ジョージア標準時;ジョージア夏時間;カザフスタン時間;ウズベキスタン標準時;ウズベキスタン夏時間;湾岸標準時;アラビア標準時;アラビア夏時間;イスラエル標準時;イスラエル夏時間;インド標準時;インドシナ時間;シンガポール標準時;香港標準時;香港夏時間;中国標準時;中国夏時間;日本標準時;日本夏時間;韓国標準時;韓国夏時間;オーストラリア東部標準時;オーストラリア東部夏時間;米国東部標準時;米国東部夏時間;米国中部標準時;米国中部夏時間;米国山岳標準時;米国山岳夏時間;米国太平洋標準時;米国太平洋夏時間;ブラジリア標準時;ブラジリア夏時間;アルゼンチン標準時;アルゼンチン夏時間;英国夏時間;アイルランド標準時|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;JST;JDT;;;;;;;;;;;;;;;;;;",
    "zh": "H|.|一月;二月;三月;四月;五月;六月;七月;八月;九月;十月;十一月;十二月;1月;2月;3月;4月;5月;6月;7月;8月;9月;10月;11月;12月;1;2;3;4;5;6;7;8;9;10;11;12||星期日;星期一;星期二;星期三;星期四;星期五;星期六;周日;周一;周二;周三;周四;周五;周六;日;一;二;三;四;五;六||上午;下午;上午;下午;上午;下午|00000111222234444445555503|凌晨;清晨;上午;中午;下午;晚上;凌晨;早上;上午;中午;下午;晚上;凌晨;早上;上午;中午;下午;晚上|公元前;公元;公元前;公元;公元前;公元|y年M月d日EEEE;y年M月d日;y年M月d日;y/M/d|zzzz HH:mm:ss;z HH:mm:ss;HH:mm:ss;HH:mm|{1} {0};{1} {0};{1} {0};{1} {0}|Bh=Bh时;Bhm=Bh:mm;Bhms=Bh:mm:ss;E=ccc;EBh=EBh时;EBhm=EBh:mm;EBhms=EBh:mm:ss;EHm=EHH:mm;EHms=EHH:mm:ss;Ed=d日E;Eh=Eah时;Ehm=Eah:mm;Ehms=Eah:mm:ss;G;Gy=Gy年;GyM=Gy年M月;GyMEd=Gy-MM-ddE;GyMMM=Gy年M月;GyMMMEd=Gy年M月d日E;GyMMMd=Gy年M月d日;GyMd=Gy-MM-dd;H=H时;zzzz HH:mm:ss;z HH:mm:ss;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=vHH:mm:ss;Hmv=v HH:mm;Hv=vH时;M=M月;MEd=M/dE;MMM=LLL;MMMEd=M月d日E;MMMMd=M月d日;MMMd=M月d日;MMdd=MM/dd;Md=M/d;S;a;h=ah时;hm=ah:mm;hms=ah:mm:ss;hmsv=vah:mm:ss;hmv=vah:mm;hv=vah时;d=d日;m;ms=mm:ss;s;v;y=y年;yMEEEEd=y年M月d日EEEE;yMd=y/M/d;yM=y/M;yMEd=y/M/dE;yMM=y年M月;yMMM=y年M月;yMMMEd=y年M月d日E;yMMMM=y年M月;yMMMd=y年M月d日|{1} {0};{1} {0};{0} (月: {1});{0} {1};{0} (日: {1});{0} ├上午/下午: {1}┤;{0} (小时: {1});{0} (分钟: {1});{0} (秒: {1});{0} ├F14: {1}┤;{1}{0}|GMT;+;-;:|协调世界时;格林尼治标准时间;西欧标准时间;西欧夏令时间;中欧标准时间;中欧夏令时间;东欧标准时间;东欧夏令时间;莫斯科标准时间;莫斯科夏令时间;萨马拉标准时间;萨马拉夏令时间;叶卡捷琳堡标准时间;叶卡捷琳堡夏令时间;阿塞拜疆标准时间;阿塞拜疆夏令时间;亚美尼亚标准时间;亚美尼亚夏令时间;格鲁吉亚标准时间;格鲁吉亚夏令时间;哈萨克斯坦时间;乌兹别克斯坦标准时间;乌兹别克斯坦夏令时间;海湾标准时间;阿拉伯标准时间;阿拉伯夏令时间;以色列标准时间;以色列夏令时间;印度时间;中南半岛时间;新加坡标准时间;香港标准时间;香港夏令时间;中国标准时间;中国夏令时间;日本标准时间;日本夏令时间;韩国标准时间;韩国夏令时间;澳大利亚东部标准时间;澳大利亚东部夏令时间;北美东部标准时间;北美东部夏令时间;北美中部标准时间;北美中部夏令时间;北美山区标准时间;北美山区夏令时间;北美太平洋标准时间;北美太平洋夏令时间;巴西利亚标准时间;巴西利亚夏令时间;阿根廷标准时间;阿根廷夏令时间;英国夏令时间;爱尔兰标准时间|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "zh-hant": ">zh|a=h|c~0=1月;1=2月;2=3月;3=4月;4=5月;5=6月;6=7月;7=8月;8=9月;9=10月;10=11月;11=12月|e~7=週日;8=週一;9=週二;10=週三;11=週四;12=週五;13=週六|i~7=清晨;13=清晨|j=西元前;西元;西元前;西元;西元前;西元|k~0=y年M月d日 EEEE|l=Bh:mm:ss [zzzz];Bh:mm:ss [z];Bh:mm:ss;Bh:mm|m~3={1}\u2009{0}|n~0=Bh:mm:ss [zzzz];1=Bh:mm:ss [z];2=Bh:mm:ss;3=Bh:mm;4=Bh=Bh時;5=Bhm=Bh:mm;6=Bhms=Bh:mm:ss;7=E=ccc;8=EBh=EBh時;9=EBhm=EBh:mm;10=EBhms=EBh:mm:ss;11=EHm=E HH:mm;12=EHms=E HH:mm:ss;13=Ed=d E;14=Eh=Eah時;15=Ehm=EBh:mm;16=Ehms=EBh:mm:ss;17=G;18=Gy=Gy年;19=GyM=Gy/M;20=GyMEd=Gy/M/d（E）;21=GyMMM=Gy年M月;22=GyMMMEd=Gy年M月d日 E;23=GyMMMd=Gy年M月d日;24=GyMd=G y/M/d;25=H=H時;28=Hmsv=HH:mm:ss [v];29=Hmv=HH:mm [v];30=Hv=H時 v;32=MEd=M/d（E）;41=h=Bh時;42=hm=Bh:mm;43=hms=Bh:mm:ss;44=hmsv=Bh:mm:ss [v];45=hmv=Bh:mm [v];46=hv=ah v;53=yMEEEEd=y年M月d日 EEEE;56=yMEd=y/M/d（E）;57=yMM=y/MM|o~5={0} ├時段: {1}┤;6={0} (小時: {1});7={0} (分鐘: {1});10={0} {1}|q=世界標準時間;格林威治標準時間;西歐標準時間;西歐夏令時間;中歐標準時間;中歐夏令時間;東歐標準時間;東歐夏令時間;莫斯科標準時間;莫斯科夏令時間;薩馬拉標準時間;薩馬拉夏令時間;葉卡捷琳堡標準時間;葉卡捷琳堡夏令時間;亞塞拜然標準時間;亞塞拜然夏令時間;亞美尼亞標準時間;亞美尼亞夏令時間;喬治亞標準時間;喬治亞夏令時間;哈薩克時間;烏茲別克標準時間;烏茲別克夏令時間;波斯灣海域標準時間;阿拉伯標準時間;阿拉伯夏令時間;以色列標準時間;以色列夏令時間;印度標準時間;中南半島時間;新加坡標準時間;香港標準時間;香港夏令時間;中國標準時間;中國夏令時間;日本標準時間;日本夏令時間;韓國標準時間;韓國夏令時間;澳洲東部標準時間;澳洲東部夏令時間;東部標準時間;東部夏令時間;中部標準時間;中部夏令時間;山區標準時間;山區夏令時間;太平洋標準時間;太平洋夏令時間;巴西利亞標準時間;巴西利亞夏令時間;阿根廷標準時間;阿根廷夏令時間;英國夏令時間;愛爾蘭標準時間|r~0=GMT;40=EST;41=EDT;42=CST;43=CDT;44=MST;45=MDT;46=PST;47=PDT",
    "zh-hans-hk": ">zh|a=h|k~3=d/M/yy|l=zzzz ah:mm:ss;z ah:mm:ss;ah:mm:ss;ah:mm|n=Bh=Bh时;Bhm=Bh:mm;Bhms=Bh:mm:ss;E=ccc;EBh=EBh时;EBhm=EBh:mm;EBhms=EBh:mm:ss;EHm=EHH:mm;EHms=EHH:mm:ss;Ed=d日E;Eh=Eah时;Ehm=Eah:mm;Ehms=Eah:mm:ss;G;Gy=Gy年;GyM=Gy年M月;GyMEd=Gy-MM-ddE;GyMMM=Gy年M月;GyMMMEd=Gy年M月d日E;GyMMMd=Gy年M月d日;GyMd=Gy-MM-dd;H=H时;HHmm=HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=vHH:mm:ss;Hmv=v HH:mm;Hv=vH时;M=M月;MEd=E, d/M;MMM=LLL;MMMEd=M月d日E;MMMMd=M月d日;MMMMdd=M月d日;MMMd=M月d日;MMdd=dd/MM;Md=d/M;S;a;zzzz ah:mm:ss;z ah:mm:ss;ah:mm:ss;ah:mm;h=ah时;hm=ah:mm;hms=ah:mm:ss;hmsv=vah:mm:ss;hmv=vah:mm;hv=vah时;d=d日;m;ms=mm:ss;s;v;y=y年;yMEEEEd=y年M月d日EEEE;yMd=d/M/y;yM=M/y;yMEd=d/M/y（E）;yMM=MM/y;yMMM=y年M月;yMMMEd=y年M月d日E;yMMMM=y年M月;yMMMd=y年M月d日",
    "zh-hans-mo": ">zh-Hans-HK|n=Bh=Bh时;Bhm=Bh:mm;Bhms=Bh:mm:ss;E=ccc;EBh=EBh时;EBhm=EBh:mm;EBhms=EBh:mm:ss;EHm=EHH:mm;EHms=EHH:mm:ss;Ed=d日E;Eh=Eah时;Ehm=Eah:mm;Ehms=Eah:mm:ss;G;Gy=Gy年;GyM=Gy年M月;GyMEd=Gy-MM-ddE;GyMMM=Gy年M月;GyMMMEd=Gy年M月d日E;GyMMMd=Gy年M月d日;GyMd=Gy-MM-dd;H=H时;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=vHH:mm:ss;Hmv=v HH:mm;Hv=vH时;M=M月;MEd=E, d/M;MMM=LLL;MMMEd=M月d日E;MMMMd=M月d日;MMMMdd=M月d日;MMMd=M月d日;MMdd=dd/MM;Md=d/M;S;a;zzzz ah:mm:ss;z ah:mm:ss;ah:mm:ss;ah:mm;h=ah时;hm=ah:mm;hms=ah:mm:ss;hmsv=vah:mm:ss;hmv=vah:mm;hv=vah时;d=d日;m;ms=mm:ss;s;v;y=y年;yMEEEEd=y年M月d日EEEE;yMd=y年M月d日;yM=y/M;yMEd=y年M月d日，E;yMM=y年M月;yMMM=y年M月;yMMMEd=y年M月d日E;yMMMM=y年M月;yMMMd=y年M月d日",
    "zh-hans-my": ">zh|a=h|l=zzzz ah:mm:ss;z ah:mm:ss;ah:mm:ss;ah:mm|n~22=Hm=HH:mm;23=Hms=HH:mm:ss;24=Hmsv=vHH:mm:ss;25=Hmv=v HH:mm;26=Hv=vH时;27=M=M月;28=MEd=M/dE;29=MMM=LLL;30=MMMEd=M月d日E;31=MMMMd=M月d日;32=MMMd=M月d日;33=MMdd=MM/dd;34=Md=M/d;35=S;36=a;37=zzzz ah:mm:ss;38=z ah:mm:ss;39=ah:mm:ss;40=ah:mm",
    "zh-hans-sg": ">zh-Hans-MO|k~3=dd/MM/yy|n~28=MEd=M-dE;29=MMM=M月;34=MMdd=MM-dd;35=Md=M-d|r~29=SGT",
    "zh-hant-hk": ">zh-Hant|i~1=早上;7=早上;13=早上|j=公元前;公元;公元前;公元;公元前;公元|k~0=y年M月d日EEEE;3=d/M/y|l=ah:mm:ss [zzzz];ah:mm:ss [z];ah:mm:ss;ah:mm|n=Bh=Bh時;Bhm=Bh:mm;Bhms=Bh:mm:ss;E=ccc;EBh=EBh時;EBhm=EBh:mm;EBhms=EBh:mm:ss;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=d E;Eh=Eah時;Ehm=E ah:mm;Ehms=E ah:mm:ss;G;Gy=Gy年;GyM=Gy/M;GyMEd=Gy/M/d（E）;GyMMM=Gy年M月;GyMMMEd=Gy年M月d日E;GyMMMd=Gy年M月d日;GyMd=G y/M/d;H=H時;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss [v];Hmv=HH:mm [v];Hv=vH時;M=M月;MEd=d/M（E）;MMM=LLL;MMMEd=M月d日E;MMMMd=M月d日;MMMd=M月d日;MMdd=dd/MM;Md=d/M;S;a;ah:mm:ss [zzzz];ah:mm:ss [z];ah:mm:ss;ah:mm;h=ah時;hm=ah:mm;hms=ah:mm:ss;hmsv=ah:mm:ss [v];hmv=ah:mm [v];hv=vah時;d=d日;m;ms=mm:ss;s;v;y=y年;yMEEEEd=y年M月d日 EEEE;yMd=d/M/y;yM=M/y;yMEd=d/M/y（E）;yMM=MM/y;yMMM=y年M月;yMMMEd=y年M月d日E;yMMMM=y年M月;yMMMd=y年M月d日|q~14=亞塞拜疆標準時間;15=亞塞拜疆夏令時間;18=格魯吉亞標準時間;19=格魯吉亞夏令時間;23=波斯灣海域時間;28=印度時間;30=新加坡時間;41=北美東部標準時間;42=北美東部夏令時間;43=北美中部標準時間;44=北美中部夏令時間;45=北美山區標準時間;46=北美山區夏令時間;47=北美太平洋標準時間;48=北美太平洋夏令時間",
    "zh-hant-my": ">zh-Hant-HK|i~1=清晨;7=清晨;13=清晨|j=西元前;西元;西元前;西元;西元前;西元|k~0=y年M月d日 EEEE;3=y/M/d|l~0=zzzz ah:mm:ss;1=z ah:mm:ss|n~11=Ehm=EBh:mm;12=Ehms=EBh:mm:ss;18=GyMMMEd=Gy年M月d日 E;26=Hv=H時 v;28=MEd=M/d（E）;33=MMdd=MM/dd;34=Md=M/d;37=zzzz ah:mm:ss;38=z ah:mm:ss;41=h=Bh時;42=hm=Bh:mm;43=hms=Bh:mm:ss;44=hmsv=Bh:mm:ss [v];45=hmv=Bh:mm [v];46=hv=ah v;54=yMd=y/M/d;55=yM=y/M;56=yMEd=y/M/d（E）;57=yMM=y/MM|q~14=亞塞拜然標準時間;15=亞塞拜然夏令時間;18=喬治亞標準時間;19=喬治亞夏令時間;23=波斯灣海域標準時間;28=印度標準時間;30=新加坡標準時間;41=東部標準時間;42=東部夏令時間;43=中部標準時間;44=中部夏令時間;45=山區標準時間;46=山區夏令時間;47=太平洋標準時間;48=太平洋夏令時間",
    "ko": "h|.|1월;2월;3월;4월;5월;6월;7월;8월;9월;10월;11월;12월;1월;2월;3월;4월;5월;6월;7월;8월;9월;10월;11월;12월;1월;2월;3월;4월;5월;6월;7월;8월;9월;10월;11월;12월||일요일;월요일;화요일;수요일;목요일;금요일;토요일;일;월;화;수;목;금;토;일;월;화;수;목;금;토||오전;오후;오전;오후;오전;오후|00011122222234444455500003|밤;아침;오전;정오;오후;저녁;밤;아침;오전;정오;오후;저녁;밤;아침;오전;정오;오후;저녁|기원전;서기;BC;AD;BC;AD|y년 MMMM d일 EEEE;y년 MMMM d일;y. M. d.;yy. M. d.|a h시 m분 s초 zzzz;a h시 m분 s초 z;a h:mm:ss;a h:mm|{1} {0};{1} {0};{1} {0};{1} {0}|Bh=B h시;Bhm=B h:mm;Bhms=B h:mm:ss;E=ccc;EBh=(E) B h시;EBhm=(E) B h:mm;EBhms=(E) B h:mm:ss;EEEEd=d일 EEEE;EHm=(E) HH:mm;EHms=(E) HH:mm:ss;Ed=d일 (E);Eh=(E) a h;Ehm=(E) a h:mm;Ehms=(E) a h:mm:ss;G;Gy=G y년;GyM=G y/M;GyMEd=G y/M/d (E);GyMMM=G y년 MMM;GyMMMEEEEd=G y년 MMM d일 EEEE;GyMMMEd=G y년 MMM d일 (E);GyMMMd=G y년 MMM d일;GyMd=GGGGG y/M/d;H=H시;HHmmss=HH:mm:ss;Hm=HH:mm;Hms=H시 m분 s초;Hmsv=H시 m분 s초 v;Hmv=HH:mm v;Hv=H시 v;M=M월;MEEEEd=M. d. EEEE;MEd=M. d. (E);MMM=LLL;MMMEEEEd=MMM d일 EEEE;MMMEd=MMM d일 (E);MMMMd=MMMM d일;MMMd=MMM d일;Md=M. d.;S;a;a h시 m분 s초 zzzz;a h시 m분 s초 z;a h:mm:ss;a h:mm;h=a h시;hm=a h:mm;hms=a h:mm:ss;hmsv=a h:mm:ss v;hmv=a h:mm v;hv=a h시 v;d=d일;m;mmss=mm:ss;ms=mm:ss;s;v;y=y년;y년 MMMM d일 EEEE;y년 MMMM d일;yMd=y. M. d.;yM=y. M.;yMEEEEd=y. M. d. EEEE;yMEd=y. M. d. (E);yMM=y. M.;yMMM=y년 MMM;yMMMEEEEd=y년 MMM d일 EEEE;yMMMEd=y년 MMM d일 (E);yMMMM=y년 MMMM;yMMMd=y년 MMM d일|{1} {0};{1} {0};{0} (월: {1});{0} {1};{0} (일: {1});{0} ├오전/오후: {1}┤;{0} (시: {1});{0} (분: {1});{0} (초: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|협정 세계시;그리니치 표준시;서유럽 표준시;서유럽 하계 표준시;중부유럽 표준시;중부유럽 하계 표준시;동유럽 표준시;동유럽 하계 표준시;모스크바 표준시;모스크바 하계 표준시;사마라 표준시;사마라 하계 표준시;예카테린부르크 표준시;예카테린부르크 하계 표준시;아제르바이잔 표준시;아제르바이잔 하계 표준시;아르메니아 표준시;아르메니아 하계 표준시;조지아 표준시;조지아 하계 표준시;카자흐스탄 시간;우즈베키스탄 표준시;우즈베키스탄 하계 표준시;걸프만 표준시;아라비아 표준시;아라비아 하계 표준시;이스라엘 표준시;이스라엘 하계 표준시;인도 표준시;인도차이나 시간;싱가포르 표준시;홍콩 표준시;홍콩 하계 표준시;중국 표준시;중국 하계 표준시;일본 표준시;일본 하계 표준시;한국 표준시;한국 하계 표준시;호주 동부 표준시;호주 동부 하계 표준시;미 동부 표준시;미 동부 하계 표준시;미 중부 표준시;미 중부 하계 표준시;미 산악 표준시;미 산지 하계 표준시;미 태평양 표준시;미 태평양 하계 표준시;브라질리아 표준시;브라질리아 하계 표준시;아르헨티나 표준시;아르헨티나 하계 표준시;영국 하계 표준시;아일랜드 표준시|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "ko-cn": ">ko|a=H|l=zzzz HH:mm:ss;z HH:mm:ss;HH:mm:ss;HH:mm|n=Bh=B h시;Bhm=B h:mm;Bhms=B h:mm:ss;E=ccc;EBh=(E) B h시;EBhm=(E) B h:mm;EBhms=(E) B h:mm:ss;EEEEd=d일 EEEE;EHm=(E) HH:mm;EHms=(E) HH:mm:ss;Ed=d일 (E);Eh=(E) a h;Ehm=(E) a h:mm;Ehms=(E) a h:mm:ss;G;Gy=G y년;GyM=G y/M;GyMEd=G y/M/d (E);GyMMM=G y년 MMM;GyMMMEEEEd=G y년 MMM d일 EEEE;GyMMMEd=G y년 MMM d일 (E);GyMMMd=G y년 MMM d일;GyMd=GGGGG y/M/d;H=H시;zzzz HH:mm:ss;z HH:mm:ss;HHmmss=HH:mm:ss;HH:mm;Hm=HH:mm;Hms=H시 m분 s초;Hmsv=H시 m분 s초 v;Hmv=HH:mm v;Hv=H시 v;M=M월;MEEEEd=M. d. EEEE;MEd=M. d. (E);MMM=LLL;MMMEEEEd=MMM d일 EEEE;MMMEd=MMM d일 (E);MMMMd=MMMM d일;MMMd=MMM d일;Md=M. d.;S;a;h=a h시;hm=a h:mm;hms=a h:mm:ss;hmsv=a h:mm:ss v;hmv=a h:mm v;hv=a h시 v;d=d일;m;mmss=mm:ss;ms=mm:ss;s;v;y=y년;y년 MMMM d일 EEEE;y년 MMMM d일;yMd=y. M. d.;yM=y. M.;yMEEEEd=y. M. d. EEEE;yMEd=y. M. d. (E);yMM=y. M.;yMMM=y년 MMM;yMMMEEEEd=y년 MMM d일 EEEE;yMMMEd=y년 MMM d일 (E);yMMMM=y년 MMMM;yMMMd=y년 MMM d일",
    "ko-kp": ">ko|q~37=조선 표준시;38=조선 하계 표준시",
    "nl": "H|,|januari;februari;maart;april;mei;juni;juli;augustus;september;oktober;november;december;jan;feb;mrt;apr;mei;jun;jul;aug;sep;okt;nov;dec;J;F;M;A;M;J;J;A;S;O;N;D||zondag;maandag;dinsdag;woensdag;donderdag;vrijdag;zaterdag;zo;ma;di;wo;do;vr;za;Z;M;D;W;D;V;Z||a.m.;p.m.;a.m.;p.m.;a.m.;p.m.|00000011111122222233333302|’s nachts;’s ochtends;’s middags;’s avonds;’s nachts;’s ochtends;’s middags;’s avonds;’s nachts;’s ochtends;’s middags;’s avonds|voor Christus;na Christus;v.Chr.;n.Chr.;v.C.;n.C.|EEEE d MMMM y;d MMMM y;d MMM y;dd-MM-y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'om' {0};{1} 'om' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E d/M/y G;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=d/M/y GGGGG;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E d-M;MMM=LLL;MMMEd=E d MMM;MMMMd=d MMMM;MMMd=d MMM;Md=d-M;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;dd-MM-y;yM=M-y;yMEd=E d-M-y;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMd=d-M-y|{1} {0};{1} {0};{0} (maand: {1});{0} {1};{0} (dag: {1});{0} ├a.m./p.m.: {1}┤;{0} (uur: {1});{0} (minuut: {1});{0} (seconde: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|gecoördineerde wereldtijd;Greenwich Mean Time;West-Europese standaardtijd;West-Europese zomertijd;Midden-Europese standaardtijd;Midden-Europese zomertijd;Oost-Europese standaardtijd;Oost-Europese zomertijd;Moskou-standaardtijd;Moskou-zomertijd;Samara-standaardtijd;Samara-zomertijd;Jekaterinenburg-standaardtijd;Jekaterinenburg-zomertijd;Azerbeidzjaanse standaardtijd;Azerbeidzjaanse zomertijd;Armeense standaardtijd;Armeense zomertijd;Georgische standaardtijd;Georgische zomertijd;Kazachse tijd;Oezbeekse standaardtijd;Oezbeekse zomertijd;Golf-standaardtijd;Arabische standaardtijd;Arabische zomertijd;Israëlische standaardtijd;Israëlische zomertijd;Indiase tijd;Indochinese tijd;Singaporese standaardtijd;Hongkongse standaardtijd;Hongkongse zomertijd;Chinese standaardtijd;Chinese zomertijd;Japanse standaardtijd;Japanse zomertijd;Koreaanse standaardtijd;Koreaanse zomertijd;Oost-Australische standaardtijd;Oost-Australische zomertijd;Eastern-standaardtijd;Eastern-zomertijd;Central-standaardtijd;Central-zomertijd;Mountain-standaardtijd;Mountain-zomertijd;Pacific-standaardtijd;Pacific-zomertijd;Braziliaanse standaardtijd;Braziliaanse zomertijd;Argentijnse standaardtijd;Argentijnse zomertijd;Britse zomertijd;Ierse standaardtijd|GMT;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;EST;EDT;CST;CDT;MST;MDT;PST;PDT;;;;;;",
    "nl-be": ">nl|k~3=d/MM/y|n~32=MEd=E d/M;37=Md=d/M;55=d/MM/y;56=yM=M/y;57=yMEd=E d/M/y;61=yMd=d/M/y",
    "pl": "H|,|stycznia;lutego;marca;kwietnia;maja;czerwca;lipca;sierpnia;września;października;listopada;grudnia;sty;lut;mar;kwi;maj;cze;lip;sie;wrz;paź;lis;gru;s;l;m;k;m;c;l;s;w;p;l;g|styczeń;luty;marzec;kwiecień;maj;czerwiec;lipiec;sierpień;wrzesień;październik;listopad;grudzień;sty;lut;mar;kwi;maj;cze;lip;sie;wrz;paź;lis;gru;S;L;M;K;M;C;L;S;W;P;L;G|niedziela;poniedziałek;wtorek;środa;czwartek;piątek;sobota;niedz.;pon.;wt.;śr.;czw.;pt.;sob.;n;p;w;ś;c;p;s|niedziela;poniedziałek;wtorek;środa;czwartek;piątek;sobota;niedz.;pon.;wt.;śr.;czw.;pt.;sob.;N;P;W;Ś;C;P;S|AM;PM;AM;PM;a;p|00000011112234444455500003|w nocy;rano;przed południem;w południe;po południu;wieczorem;w nocy;rano;przed południem;w południe;po południu;wieczorem;w nocy;rano;przed poł.;w poł.;po poł.;wiecz.|przed naszą erą;naszej ery;p.n.e.;n.e.;p.n.e.;n.e.|EEEE, d MMMM y;d MMMM y;d MMM y;d.MM.y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} {0};{1} {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E, HH:mm;EHms=E, HH:mm:ss;Ed=E, d;Eh=E h a;Ehm=E, h:mm a;Ehms=E, h:mm:ss a;G;Gy=y G;GyM=MM.y G;GyMEd=E, d.MM.y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMM=LLLL y G;GyMMMMEd=E, d MMMM y G;GyMMMMd=d MMMM y G;GyMMMd=d MMM y G;GyMd=d.MM.y GGGGG;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, d.MM;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d MMMM;MMMMd=d MMMM;MMMd=d MMM;Md=d.MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y;yMMMMd=d MMMM y;yMMMd=d MMM y;d.MM.y;yM=MM.y;yMEd=E, d.MM.y;yMMM=LLL y;yMMMEd=E, d MMM y;yMMMM=LLLL y;yMMMMEd=E, d MMMM y;yMd=d.MM.y|{1} {0};{1} {0};{0} (miesiąc: {1});{0} {1};{0} (dzień: {1});{0} ├rano / po południu / wieczorem: {1}┤;{0} (godzina: {1});{0} (minuta: {1});{0} (sekunda: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|uniwersalny czas koordynowany;czas uniwersalny;czas zachodnioeuropejski standardowy;czas zachodnioeuropejski letni;czas środkowoeuropejski standardowy;czas środkowoeuropejski letni;czas wschodnioeuropejski standardowy;czas wschodnioeuropejski letni;Moskwa (czas standardowy);Moskwa (czas letni);czas standardowy Samara;czas Samara letni;Jekaterynburg (czas standardowy);Jekaterynburg (czas letni);Azerbejdżan (czas standardowy);Azerbejdżan (czas letni);Armenia (czas standardowy);Armenia (czas letni);Gruzja (czas standardowy);Gruzja (czas letni);czas Kazachstan;Uzbekistan (czas standardowy);Uzbekistan (czas letni);czas Zatoka Perska;Półwysep Arabski (czas standardowy);Półwysep Arabski (czas letni);Izrael (czas standardowy);Izrael (czas letni);czas indyjski standardowy;czas indochiński;czas Singapur;Hongkong (czas standardowy);Hongkong (czas letni);Chiny (czas standardowy);Chiny (czas letni);Japonia (czas standardowy);Japonia (czas letni);Korea (czas standardowy);Korea (czas letni);czas wschodnioaustralijski standardowy;czas wschodnioaustralijski letni;czas wschodnioamerykański standardowy;czas wschodnioamerykański letni;czas środkowoamerykański standardowy;czas środkowoamerykański letni;czas górski standardowy;czas górski letni;czas pacyficzny standardowy;czas pacyficzny letni;Brasília (czas standardowy);Brasília (czas letni);Argentyna (czas standardowy);Argentyna (czas letni);Brytyjski czas letni;Irlandia (czas letni)|;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "sv": "H|,|januari;februari;mars;april;maj;juni;juli;augusti;september;oktober;november;december;jan.;feb.;mars;apr.;maj;juni;juli;aug.;sep.;okt.;nov.;dec.;J;F;M;A;M;J;J;A;S;O;N;D||söndag;måndag;tisdag;onsdag;torsdag;fredag;lördag;sön;mån;tis;ons;tors;fre;lör;S;M;T;O;T;F;L||fm;em;fm;em;fm;em|00000111112233333344444403|på natten;på morgonen;på förmiddagen;på eftermiddagen;på kvällen;på natten;på morg.;på förm.;på efterm.;på kvällen;på natten;på morg.;på förm.;på efterm.;på kvällen|före Kristus;efter Kristus;f.Kr.;e.Kr.;f.Kr.;e.Kr.|EEEE d MMMM y;d MMMM y;d MMM y;y-MM-dd|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'kl'. {0};{1} 'kl'. {0};{1} {0};{1} {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=y-MM G;GyMEd=E M-d-y G;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=y-MM-dd GGGGG;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E d/M;MMM=LLL;MMMEd=E d MMM;MMMMEd=E d MMMM;MMMMd=d MMMM;MMMd=d MMM;MMd=d/M;MMdd=dd/MM;Md=d/M;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;y-MM-dd;yM=y-MM;yMEd=E, y-MM-dd;yMM=y-MM;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMd=y-MM-dd|{1} {0};{1} {0};{0} (månad: {1});{0} {1};{0} (dag: {1});{0} ├fm/em: {1}┤;{0} (timme: {1});{0} (minut: {1});{0} (sekund: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;−;:|koordinerad universell tid;Greenwichtid;västeuropeisk normaltid;västeuropeisk sommartid;centraleuropeisk normaltid;centraleuropeisk sommartid;östeuropeisk normaltid;östeuropeisk sommartid;Moskva, normaltid;Moskva, sommartid;Samaranormaltid;Samarasommartid;Jekaterinburg, normaltid;Jekaterinburg, sommartid;azerbajdzjansk normaltid;azerbajdzjansk sommartid;armenisk normaltid;armenisk sommartid;georgisk normaltid;georgisk sommartid;kazakstansk tid;uzbekisk normaltid;uzbekisk sommartid;Persiska vikentid;saudiarabisk normaltid;saudiarabisk sommartid;israelisk normaltid;israelisk sommartid;indisk tid;indokinesisk tid;Singaporetid;Hongkong, normaltid;Hongkong, sommartid;kinesisk normaltid;kinesisk sommartid;japansk normaltid;japansk sommartid;koreansk normaltid;koreansk sommartid;östaustralisk normaltid;östaustralisk sommartid;östnordamerikansk normaltid;östnordamerikansk sommartid;centralnordamerikansk normaltid;centralnordamerikansk sommartid;Klippiga bergen, normaltid;Klippiga bergen, sommartid;västnordamerikansk normaltid;västnordamerikansk sommartid;Brasilia, normaltid;Brasilia, sommartid;östargentinsk normaltid;östargentinsk sommartid;brittisk sommartid;irländsk sommartid|GMT;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "sv-ax": ">sv|k~2=d.M.y;3=d.M.y|n=Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=y-MM G;GyMEd=E M-d-y G;GyMMM=MMM y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=d.M.y GGGGG;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E d/M;MMM=LLL;MMMEd=E d MMM;MMMMEd=E d MMMM;MMMMd=d MMMM;MMMd=d MMM;MMd=d/M;MMdd=dd/MM;Md=d/M;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE d MMMM y;d MMMM y;yMd=y-MM-dd;yM=y-MM;yMEd=E, y-MM-dd;yMM=y-MM;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=MMMM y;yMMMd=d MMM y",
    "sv-fi": ">sv-AX|k~2=d MMM y|l=HH.mm.ss zzzz;H.mm.ss z;H.mm.ss;H.mm|n~1=Bhm=h.mm B;2=Bhms=h.mm.ss B;5=EBhm=E h.mm B;6=EBhms=E h.mm.ss B;7=EHm=E HH.mm;8=EHms=E HH.mm.ss;11=Ehm=E h.mm a;12=Ehms=E h.mm.ss a;15=GyM=M.y G;16=GyMEd=E d.M.y G;20=GyMd=d.M.y G;21=H=H;22=HH.mm.ss zzzz;23=H.mm.ss z;24=H.mm.ss;25=H.mm;26=Hm=HH.mm;27=Hms=HH.mm.ss;28=Hmsv=HH.mm.ss v;29=Hmv=HH.mm v;32=MEd=E d.M;38=MMd=d.M;39=MMdd=dd.MM;40=Md=d.M;44=hm=h.mm a;45=hms=h.mm.ss a;46=hmsv=h.mm.ss a v;47=hmv=h.mm a v;51=ms=mm.ss;57=yMMMd=d MMM y;58=yMd=d.M.y;59=yM=L.y;60=yMEd=E d.M.y;61=yMM=M.y;62=yMMM=MMM y;63=yMMMEd=E d MMM y;64=yMMMM=MMMM y",
    "da": "H|,|januar;februar;marts;april;maj;juni;juli;august;september;oktober;november;december;jan.;feb.;mar.;apr.;maj;jun.;jul.;aug.;sep.;okt.;nov.;dec.;J;F;M;A;M;J;J;A;S;O;N;D||søndag;mandag;tirsdag;onsdag;torsdag;fredag;lørdag;søn.;man.;tirs.;ons.;tors.;fre.;lør.;S;M;T;O;T;F;L||AM;PM;AM;PM;a;p|00000111112233333344444403|om natten;om morgenen;om formiddagen;om eftermiddagen;om aftenen;om natten;om morgenen;om formiddagen;om eftermiddagen;om aftenen;om natten;om morgenen;om formiddagen;om eftermiddagen;om aftenen|før Kristus;efter Kristus;f.Kr.;e.Kr.;fKr;eKr|EEEE 'den' d. MMMM y;d. MMMM y;d. MMM y;dd.MM.y|HH.mm.ss zzzz;HH.mm.ss z;HH.mm.ss;HH.mm|{1} 'kl'. {0};{1} 'kl'. {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h.mm B;Bhms=h.mm.ss B;E=ccc;EBh=E h B;EBhm=E h.mm B;EBhms=E h.mm.ss B;EHm=E HH.mm;EHms=E HH.mm.ss;Ed=E 'den' d.;Eh=E h a;Ehm=E h.mm a;Ehms=E h.mm.ss a;G;Gy=y G;GyM=M/y G;GyMEd=E d/M/y G;GyMMM=MMM y G;GyMMMEd=E d. MMM y G;GyMMMd=d. MMM y G;GyMd=d.M.y GGGGG;H=HH;HH.mm.ss zzzz;HH.mm.ss z;HH.mm.ss;HH.mm;Hm=HH.mm;Hms=HH.mm.ss;Hmsv=HH.mm.ss v;Hmv=HH.mm v;Hv=HH v;M=M;MEd=E d.M;MMM=MMM;MMMEd=E d. MMM;MMMMEd=E d. MMMM;MMMMd=d. MMMM;MMMd=d. MMM;MMdd=dd.MM;Md=d.M;S;a;h=h a;hm=h.mm a;hms=h.mm.ss a;hmsv=h.mm.ss a v;hmv=h.mm a v;hv=h a v;d=d.;m;ms=mm.ss;s;v;y=y;EEEE 'den' d. MMMM y;d. MMMM y;yMMMd=d. MMM y;dd.MM.y;yM=M.y;yMEd=E d.M.y;yMM=MM.y;yMMM=MMM y;yMMMEd=E d. MMM y;yMMMM=MMMM y;yMd=d.M.y|{1} {0};{1} {0};{0} (måned: {1});{0} {1};{0} (dag: {1});{0} ├AM/PM: {1}┤;{0} (time: {1});{0} (minut: {1});{0} (sekund: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;.|Koordineret universaltid;GMT;Vesteuropæisk normaltid;Vesteuropæisk sommertid;Centraleuropæisk normaltid;Centraleuropæisk sommertid;Østeuropæisk normaltid;Østeuropæisk sommertid;Moskva-normaltid;Moskva-sommertid;Samara-normaltid;Samara-sommertid;Jekaterinburg-normaltid;Jekaterinburg-sommertid;Aserbajdsjansk normaltid;Aserbajdsjansk sommertid;Armensk normaltid;Armensk sommertid;Georgisk normaltid;Georgisk sommertid;Kasakhstansk tid;Usbekisk normaltid;Usbekisk sommertid;Golflandene-normaltid;Arabisk normaltid;Arabisk sommertid;Israelsk normaltid;Israelsk sommertid;Indisk normaltid;Indokina-tid;Singapore-tid;Hongkong-normaltid;Hongkong-sommertid;Kinesisk normaltid;Kinesisk sommertid;Japansk normaltid;Japansk sommertid;Koreansk normaltid;Koreansk sommertid;Østaustralsk normaltid;Østaustralsk sommertid;Eastern-normaltid;Eastern-sommertid;Central-normaltid;Central-sommertid;Mountain-normaltid;Mountain-sommertid;Pacific-normaltid;Pacific-sommertid;Brasiliansk normaltid;Brasiliansk sommertid;Argentinsk normaltid;Argentinsk sommertid;Britisk sommertid;Irsk normaltid|;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "cs": "H|,|ledna;února;března;dubna;května;června;července;srpna;září;října;listopadu;prosince;led;úno;bře;dub;kvě;čvn;čvc;srp;zář;říj;lis;pro;1;2;3;4;5;6;7;8;9;10;11;12|leden;únor;březen;duben;květen;červen;červenec;srpen;září;říjen;listopad;prosinec;led;úno;bře;dub;kvě;čvn;čvc;srp;zář;říj;lis;pro;1;2;3;4;5;6;7;8;9;10;11;12|neděle;pondělí;úterý;středa;čtvrtek;pátek;sobota;ne;po;út;st;čt;pá;so;N;P;Ú;S;Č;P;S||dop.;odp.;dop.;odp.;dop.;odp.|00001111122234444455550003|v noci;ráno;dopoledne;poledne;odpoledne;večer;v n.;r.;dop.;pol.;odp.;več.;n.;r.;d.;pol.;o.;v.|před naším letopočtem;našeho letopočtu;př. n. l.;n. l.;př.n.l.;n.l.|EEEE d. MMMM y;d. MMMM y;d. M. y;dd.MM.yy|H:mm:ss, zzzz;H:mm:ss z;H:mm:ss;H:mm|{1} 'v' {0};{1} 'v' {0};{1} {0};{1} {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E H:mm;EHms=E H:mm:ss;Ed=E d.;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, d. M. y G;GyMMM=LLLL y G;GyMMMEd=E d. M. y G;GyMMMMEd=E d. MMMM y G;GyMMMMd=d. MMMM y G;GyMMMd=d. M. y G;GyMd=d. M. y GGGGG;H=H;H:mm:ss, zzzz;H:mm:ss z;H:mm:ss;H:mm;Hm=H:mm;Hms=H:mm:ss;Hmsv=H:mm:ss v;Hmsvvvv=H:mm:ss, vvvv;Hmv=H:mm v;Hmvvvv=H:mm, vvvv;Hv=H v;M=L;MEd=E d. M.;MMM=LLL;MMMEd=E d. M.;MMMMEd=E d. MMMM;MMMMd=d. MMMM;MMMd=d. M.;Md=d. M.;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmsvvvv=h:mm:ss a, vvvv;hmv=h:mm a v;hmvvvv=h:mm a, vvvv;hv=h a v;d=d.;m;ms=mm:ss;s;v;y=y;EEEE d. MMMM y;yMMMMd=d. MMMM y;yMd=d. M. y;yM=M/y;yMEd=E d. M. y;yMMM=LLLL y;yMMMEd=E d. M. y;yMMMM=LLLL y;yMMMMEd=E d. MMMM y;yMMMd=d. M. y|{1} {0};{1} {0};{0} (měsíc: {1});{0} {1};{0} (den: {1});{0} ├část dne: {1}┤;{0} (hodina: {1});{0} (minuta: {1});{0} (sekunda: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|koordinovaný světový čas;greenwichský střední čas;západoevropský standardní čas;západoevropský letní čas;středoevropský standardní čas;středoevropský letní čas;východoevropský standardní čas;východoevropský letní čas;moskevský standardní čas;moskevský letní čas;samarský standardní čas;samarský letní čas;jekatěrinburský standardní čas;jekatěrinburský letní čas;ázerbájdžánský standardní čas;ázerbájdžánský letní čas;arménský standardní čas;arménský letní čas;gruzínský standardní čas;gruzínský letní čas;kazachstánský čas;uzbecký standardní čas;uzbecký letní čas;standardní čas Perského zálivu;arabský standardní čas;arabský letní čas;izraelský standardní čas;izraelský letní čas;indický čas;indočínský čas;singapurský čas;hongkongský standardní čas;hongkongský letní čas;čínský standardní čas;čínský letní čas;japonský standardní čas;japonský letní čas;korejský standardní čas;korejský letní čas;východoaustralský standardní čas;východoaustralský letní čas;severoamerický východní standardní čas;severoamerický východní letní čas;severoamerický centrální standardní čas;severoamerický centrální letní čas;severoamerický horský standardní čas;severoamerický horský letní čas;severoamerický pacifický standardní čas;severoamerický pacifický letní čas;brasilijský standardní čas;brasilijský letní čas;argentinský standardní čas;argentinský letní čas;britský letní čas;irský letní čas|;;;SEČ;SELČ;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;EST;EDT;CST;CDT;MST;MDT;PST;PDT;;;;;;",
    "id": "H|,|Januari;Februari;Maret;April;Mei;Juni;Juli;Agustus;September;Oktober;November;Desember;Jan;Feb;Mar;Apr;Mei;Jun;Jul;Agu;Sep;Okt;Nov;Des;J;F;M;A;M;J;J;A;S;O;N;D||Minggu;Senin;Selasa;Rabu;Kamis;Jumat;Sabtu;Min;Sen;Sel;Rab;Kam;Jum;Sab;M;S;S;R;K;J;S||AM;PM;AM;PM;AM;PM|00000000001121133344444402|pagi;siang;tengah hari;sore;malam;pagi;siang;tengah hari;sore;malam;pagi;siang;tengah hari;sore;malam|Sebelum Masehi;Masehi;SM;M;SM;M|EEEE, dd MMMM y;d MMMM y;d MMM y;dd/MM/yy|HH.mm.ss zzzz;HH.mm.ss z;HH.mm.ss;HH.mm|{1} 'pukul' {0};{1} 'pukul' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h.mm B;Bhms=h.mm.ss B;E=ccc;EBh=E h B;EBhm=E h.mm B;EBhms=E h.mm.ss B;EHm=E HH.mm;EHms=E HH.mm.ss;Ed=E, d;Eh=E h a;Ehm=E h.mm a;Ehms=E h.mm.ss a;G;Gy=y G;GyM=M/y G;GyMEd=E, d/M/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMd=d MMM y G;GyMd=d/M/y GGGGG;H=HH;HH.mm.ss zzzz;HH.mm.ss z;HH.mm.ss;HH.mm;Hm=HH.mm;Hms=HH.mm.ss;Hmsv=HH.mm.ss v;Hmv=HH.mm v;Hv=HH v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d MMMM;MMMMd=d MMMM;MMMd=d MMM;Md=d/M;S;a;h=h a;hm=h.mm a;hms=h.mm.ss a;hmsv=h.mm.ss. a v;hmv=h.mm a v;hv=h a v;d=d;m;ms=mm.ss;s;v;y=y;EEEE, dd MMMM y;d MMMM y;yMMMd=d MMM y;dd/MM/yy;yM=M/y;yMEd=E, d/M/y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM y;yMd=d/M/y|{1} {0};{1} {0};{0} (bulan: {1});{0} {1};{0} (hari: {1});{0} ├AM/PM: {1}┤;{0} (jam: {1});{0} (menit: {1});{0} (detik: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;.|Waktu Universal Terkoordinasi;Greenwich Mean Time;Waktu Standar Eropa Barat;Waktu Musim Panas Eropa Barat;Waktu Standar Eropa Tengah;Waktu Musim Panas Eropa Tengah;Waktu Standar Eropa Timur;Waktu Musim Panas Eropa Timur;Waktu Standar Moskow;Waktu Musim Panas Moskow;Waktu Standar Samara;Waktu Musim Panas Samara;Waktu Standar Yekaterinburg;Waktu Musim Panas Yekaterinburg;Waktu Standar Azerbaijan;Waktu Musim Panas Azerbaijan;Waktu Standar Armenia;Waktu Musim Panas Armenia;Waktu Standar Georgia;Waktu Musim Panas Georgia;Waktu Kazakhstan;Waktu Standar Uzbekistan;Waktu Musim Panas Uzbekistan;Waktu Standar Teluk;Waktu Standar Arab;Waktu Musim Panas Arab;Waktu Standar Israel;Waktu Musim Panas Israel;Waktu India;Waktu Indochina;Waktu Standar Singapura;Waktu Standar Hong Kong;Waktu Musim Panas Hong Kong;Waktu Standar Tiongkok;Waktu Musim Panas Tiongkok;Waktu Standar Jepang;Waktu Musim Panas Jepang;Waktu Standar Korea;Waktu Musim Panas Korea;Waktu Standar Timur Australia;Waktu Musim Panas Timur Australia;Waktu Standar Timur;Waktu Musim Panas Timur;Waktu Standar Tengah;Waktu Musim Panas Tengah;Waktu Standar Pegunungan;Waktu Musim Panas Pegunungan;Waktu Standar Pasifik;Waktu Musim Panas Pasifik;Waktu Standar Brasil;Waktu Musim Panas Brasil;Waktu Standar Argentina;Waktu Musim Panas Argentina;Waktu Musim Panas Inggris;Waktu Standar Irlandia|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;EST;EDT;CST;CDT;MST;MDT;PST;PDT;;;;;;",
    "vi": "H|,|tháng 1;tháng 2;tháng 3;tháng 4;tháng 5;tháng 6;tháng 7;tháng 8;tháng 9;tháng 10;tháng 11;tháng 12;thg 1;thg 2;thg 3;thg 4;thg 5;thg 6;thg 7;thg 8;thg 9;thg 10;thg 11;thg 12;1;2;3;4;5;6;7;8;9;10;11;12|Tháng 1;Tháng 2;Tháng 3;Tháng 4;Tháng 5;Tháng 6;Tháng 7;Tháng 8;Tháng 9;Tháng 10;Tháng 11;Tháng 12;Tháng 1;Tháng 2;Tháng 3;Tháng 4;Tháng 5;Tháng 6;Tháng 7;Tháng 8;Tháng 9;Tháng 10;Tháng 11;Tháng 12;1;2;3;4;5;6;7;8;9;10;11;12|Chủ Nhật;Thứ Hai;Thứ Ba;Thứ Tư;Thứ Năm;Thứ Sáu;Thứ Bảy;CN;Thứ 2;Thứ 3;Thứ 4;Thứ 5;Thứ 6;Thứ 7;CN;T2;T3;T4;T5;T6;T7||SA;CH;SA;CH;s;c|00001111111123333344400002|đêm;sáng;trưa;chiều;tối;đêm;sáng;TR;chiều;tối;đêm;sáng;tr;chiều;tối|Trước Chúa Giáng Sinh;Sau Công Nguyên;TCN;SCN;TCN;CN|EEEE, d MMMM, y;d MMMM, y;d MMM, y;d/M/yy|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|'lúc' {0} {1};'lúc' {0} {1};{0} {1};{0} {1}|Bh=h 'giờ' B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=h 'giờ' B E;EBhm=h:mm B E;EBhms=h:mm:ss B E;EHm=HH:mm E;EHms=HH:mm:ss E;Ed=E, 'ngày' d;Eh=h 'giờ' a E;Ehm=h:mm a E;Ehms=h:mm:ss a E;G;Gy=y G;GyM=M/y G;GyMEd=E, d/M/y G;GyMMM=MMM y G;GyMMMEd=E, d MMM, y G;GyMMMd=d MMM, y G;GyMd=d/M/y G;H=HH 'giờ';HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=H:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH 'giờ' v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d MMMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd-MM;Md=d/M;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h 'giờ' a v;d=d;m;mmss=mm:ss;ms=mm:ss;s;v;y=y;EEEE, d MMMM, y;d MMMM, y;yMMMd=d MMM, y;d/M/yy;yM=M/y;yMEd=E, d/M/y;yMM='tháng' MM, y;yMMM=MMM y;yMMMEd=E, d MMM, y;yMMMM=MMMM 'năm' y;yMd=d/M/y|{1} {0};{1} {0};{0} (Tháng: {1});{0} {1};{0} (Ngày: {1});{0} ├SA/CH: {1}┤;{0} (Giờ: {1});{0} (Phút: {1});{0} (Giây: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Giờ Phối hợp Quốc tế;Giờ Trung bình Greenwich;Giờ Chuẩn Tây Âu;Giờ mùa hè Tây Âu;Giờ chuẩn Trung Âu;Giờ mùa hè Trung Âu;Giờ chuẩn Đông Âu;Giờ mùa hè Đông Âu;Giờ Chuẩn Matxcơva;Giờ Mùa Hè Matxcơva;Giờ Chuẩn Samara;Giờ mùa hè Samara;Giờ Chuẩn Yekaterinburg;Giờ mùa hè Yekaterinburg;Giờ Chuẩn Azerbaijan;Giờ Mùa Hè Azerbaijan;Giờ Chuẩn Armenia;Giờ Mùa Hè Armenia;Giờ Chuẩn Georgia;Giờ Mùa Hè Georgia;Giờ Kazakhstan;Giờ Chuẩn Uzbekistan;Giờ Mùa Hè Uzbekistan;Giờ Chuẩn Vùng Vịnh;Giờ chuẩn Ả Rập;Giờ Mùa Hè Ả Rập;Giờ Chuẩn Israel;Giờ Mùa Hè Israel;Giờ Chuẩn Ấn Độ;Giờ Đông Dương;Giờ Singapore;Giờ Chuẩn Hồng Kông;Giờ Mùa Hè Hồng Kông;Giờ Chuẩn Trung Quốc;Giờ Mùa Hè Trung Quốc;Giờ Chuẩn Nhật Bản;Giờ Mùa Hè Nhật Bản;Giờ Chuẩn Hàn Quốc;Giờ Mùa Hè Hàn Quốc;Giờ Chuẩn Miền Đông Australia;Giờ Mùa Hè Miền Đông Australia;Giờ chuẩn miền Đông;Giờ mùa hè miền Đông;Giờ chuẩn miền Trung;Giờ mùa hè miền Trung;Giờ chuẩn miền núi;Giờ mùa hè miền núi;Giờ chuẩn Thái Bình Dương;Giờ mùa hè Thái Bình Dương;Giờ Chuẩn Brasilia;Giờ Mùa Hè Brasilia;Giờ Chuẩn Argentina;Giờ Mùa Hè Argentina;Giờ Mùa Hè Anh;Giờ chuẩn Ai-len|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;EST;EDT;CST;CDT;MST;MDT;PST;PDT;;;;;;",
    "el": "h|,|Ιανουαρίου;Φεβρουαρίου;Μαρτίου;Απριλίου;Μαΐου;Ιουνίου;Ιουλίου;Αυγούστου;Σεπτεμβρίου;Οκτωβρίου;Νοεμβρίου;Δεκεμβρίου;Ιαν;Φεβ;Μαρ;Απρ;Μαΐ;Ιουν;Ιουλ;Αυγ;Σεπ;Οκτ;Νοε;Δεκ;Ι;Φ;Μ;Α;Μ;Ι;Ι;Α;Σ;Ο;Ν;Δ|Ιανουάριος;Φεβρουάριος;Μάρτιος;Απρίλιος;Μάιος;Ιούνιος;Ιούλιος;Αύγουστος;Σεπτέμβριος;Οκτώβριος;Νοέμβριος;Δεκέμβριος;Ιαν;Φεβ;Μάρ;Απρ;Μάι;Ιούν;Ιούλ;Αύγ;Σεπ;Οκτ;Νοέ;Δεκ;Ι;Φ;Μ;Α;Μ;Ι;Ι;Α;Σ;Ο;Ν;Δ|Κυριακή;Δευτέρα;Τρίτη;Τετάρτη;Πέμπτη;Παρασκευή;Σάββατο;Κυρ;Δευ;Τρί;Τετ;Πέμ;Παρ;Σάβ;Κ;Δ;Τ;Τ;Π;Π;Σ||π.μ.;μ.μ.;π.μ.;μ.μ.;πμ;μμ|00001111111122222333000002|το βράδυ;το πρωί;το μεσημέρι;το απόγευμα;βράδυ;πρωί;μεσημ.;απόγ.;βράδυ;πρωί;μεσημ.;απόγ.|προ Χριστού;μετά Χριστόν;π.Χ.;μ.Χ.;π.Χ.;μ.Χ.|EEEE d MMMM y;d MMMM y;d MMM y;d/M/yy|h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|{1} στις {0};{1} στις {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=G y-MM;GyMEd=E, dd-MM-y G;GyMMM=LLL y G;GyMMMEd=E d MMM y G;GyMMMd=d MMM y G;GyMd=d/M/y GGGGG;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss (vvvv);Hmv=HH:mm (vvvv);Hv=HH (vvvv);M=L;MEd=E d/M;MMM=MMM;MMMEd=E d MMM;MMMMEd=E d MMMM;MMMMd=d MMMM;MMMd=d MMM;Md=d/M;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE d MMMM y;d MMMM y;yMMMd=d MMM y;d/M/yy;yM=M/y;yMEd=E d/M/y;yMMM=MMM y;yMMMEd=E d MMM y;yMMMM=LLLL y;yMd=d/M/y|{1} {0};{1} {0};{0} (μήνας: {1});{0} {1};{0} (ημέρα: {1});{0} ├π.μ./μ.μ.: {1}┤;{0} (ώρα: {1});{0} (λεπτό: {1});{0} (δευτερόλεπτο: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Συντονισμένη Παγκόσμια Ώρα;Μέση ώρα Γκρίνουιτς;Χειμερινή ώρα Δυτικής Ευρώπης;Θερινή ώρα Δυτικής Ευρώπης;Χειμερινή ώρα Κεντρικής Ευρώπης;Θερινή ώρα Κεντρικής Ευρώπης;Χειμερινή ώρα Ανατολικής Ευρώπης;Θερινή ώρα Ανατολικής Ευρώπης;Χειμερινή ώρα Μόσχας;Θερινή ώρα Μόσχας;Χειμερινή ώρα Σάμαρας;Θερινή ώρα Σαμάρας;Χειμερινή ώρα Αικατερινούπολης;Θερινή ώρα Αικατερινούπολης;Χειμερινή ώρα Αζερμπαϊτζάν;Θερινή ώρα Αζερμπαϊτζάν;Χειμερινή ώρα Αρμενίας;Θερινή ώρα Αρμενίας;Χειμερινή ώρα Γεωργίας;Θερινή ώρα Γεωργίας;Ώρα Καζακστάν;Χειμερινή ώρα Ουζμπεκιστάν;Θερινή ώρα Ουζμπεκιστάν;Ώρα Κόλπου;Αραβική χειμερινή ώρα;Αραβική θερινή ώρα;Χειμερινή ώρα Ισραήλ;Θερινή ώρα Ισραήλ;Ώρα Ινδίας;Ώρα Ινδοκίνας;Ώρα Σιγκαπούρης;Χειμερινή ώρα Χονγκ Κονγκ;Θερινή ώρα Χονγκ Κονγκ;Χειμερινή ώρα Κίνας;Θερινή ώρα Κίνας;Χειμερινή ώρα Ιαπωνίας;Θερινή ώρα Ιαπωνίας;Χειμερινή ώρα Κορέας;Θερινή ώρα Κορέας;Χειμερινή ώρα Ανατολικής Αυστραλίας;Θερινή ώρα Ανατολικής Αυστραλίας;Ανατολική χειμερινή ώρα Βόρειας Αμερικής;Ανατολική θερινή ώρα Βόρειας Αμερικής;Κεντρική χειμερινή ώρα Βόρειας Αμερικής;Κεντρική θερινή ώρα Βόρειας Αμερικής;Ορεινή χειμερινή ώρα Βόρειας Αμερικής;Ορεινή θερινή ώρα Βόρειας Αμερικής;Χειμερινή ώρα Ειρηνικού;Θερινή ώρα Ειρηνικού;Χειμερινή ώρα Μπραζίλιας;Θερινή ώρα Μπραζίλιας;Χειμερινή ώρα Αργεντινής;Θερινή ώρα Αργεντινής;Θερινή ώρα Βρετανίας;Χειμερινή ώρα Ιρλανδίας|;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "ro": "H|,|ianuarie;februarie;martie;aprilie;mai;iunie;iulie;august;septembrie;octombrie;noiembrie;decembrie;ian.;feb.;mar.;apr.;mai;iun.;iul.;aug.;sept.;oct.;nov.;dec.;I;F;M;A;M;I;I;A;S;O;N;D||duminică;luni;marți;miercuri;joi;vineri;sâmbătă;dum.;lun.;mar.;mie.;joi;vin.;sâm.;D;L;M;M;J;V;S||a.m.;p.m.;a.m.;p.m.;a.m.;p.m.|00000111111123333344440002|noaptea;dimineața;la amiază;după-amiaza;seara;noaptea;dimineața;amiază;după-amiaza;seara;noaptea;dimineața;amiază;după-amiaza;seara|înainte de Hristos;după Hristos;î.Hr.;d.Hr.;î.Hr.;d.Hr.|EEEE, d MMMM y;d MMMM y;d MMM y;dd.MM.y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'la' {0};{1} 'la' {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=MM.y G;GyMEd=E, dd.MM.y G;GyMMM=MMM y G;GyMMMEd=E, d MMM y G;GyMMMd=d MMM y G;GyMd=dd.MM.y G;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, dd.MM;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d MMMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd.MM;Md=dd.MM;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y;d MMMM y;yMMMd=d MMM y;dd.MM.y;yM=MM.y;yMEd=E, dd.MM.y;yMM=MM.y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM y;yMd=dd.MM.y|{1} {0};{1} {0};{0} (lună: {1});{0} {1};{0} (zi: {1});{0} ├a.m./p.m.: {1}┤;{0} (oră: {1});{0} (minut: {1});{0} (secundă: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|Timpul universal coordonat;Ora de Greenwich;Ora standard a Europei de Vest;Ora de vară a Europei de Vest;Ora standard a Europei Centrale;Ora de vară a Europei Centrale;Ora standard a Europei de Est;Ora de vară a Europei de Est;Ora standard a Moscovei;Ora de vară a Moscovei;Ora standard din Samara;Ora de vară din Samara;Ora standard din Ekaterinburg;Ora de vară din Ekaterinburg;Ora standard a Azerbaidjanului;Ora de vară a Azerbaidjanului;Ora standard a Armeniei;Ora de vară a Armeniei;Ora standard a Georgiei;Ora de vară a Georgiei;Ora din Kazahstan;Ora standard din Uzbekistan;Ora de vară din Uzbekistan;Ora standard a Golfului;Ora standard arabă;Ora de vară arabă;Ora standard a Israelului;Ora de vară a Israelului;Ora Indiei;Ora Indochinei;Ora din Singapore;Ora standard din Hong Kong;Ora de vară din Hong Kong;Ora standard a Chinei;Ora de vară a Chinei;Ora standard a Japoniei;Ora de vară a Japoniei;Ora standard a Coreei;Ora de vară a Coreei;Ora standard a Australiei Orientale;Ora de vară a Australiei Orientale;Ora standard orientală nord-americană;Ora de vară orientală nord-americană;Ora standard centrală nord-americană;Ora de vară centrală nord-americană;Ora standard în zona montană nord-americană;Ora de vară în zona montană nord-americană;Ora standard în zona Pacific nord-americană;Ora de vară în zona Pacific nord-americană;Ora standard a Brasiliei;Ora de vară a Brasiliei;Ora standard a Argentinei;Ora de vară a Argentinei;Ora de vară britanică;Ora de vară a Irlandei|GMT;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "ro-md": ">ro|e~7=Dum;8=Lun;9=Mar;10=Mie;11=Joi;12=Vin;13=Sâm;16=Ma;17=Mi|i~2=amiază;10=noapte;11=dimineață;13=după-amiază;14=seară",
    "hu": "H|,|január;február;március;április;május;június;július;augusztus;szeptember;október;november;december;jan.;febr.;márc.;ápr.;máj.;jún.;júl.;aug.;szept.;okt.;nov.;dec.;J;F;M;Á;M;J;J;A;Sz;O;N;D||vasárnap;hétfő;kedd;szerda;csütörtök;péntek;szombat;V;H;K;Sze;Cs;P;Szo;V;H;K;Sz;Cs;P;Sz||de.;du.;de.;du.;de.;du.|00001122233345555566600004|éjjel;hajnal;reggel;délelőtt;dél;délután;este;éjjel;hajnal;reggel;de.;dél;du.;este;éjjel;hajnal;reggel;de.;dél;délután;este|Krisztus előtt;időszámításunk szerint;i. e.;i. sz.;ie.;isz.|y. MMMM d., EEEE;y. MMMM d.;y. MMM d.;y. MM. dd.|H:mm:ss zzzz;H:mm:ss z;H:mm:ss;H:mm|{1} {0};{1} {0};{1} {0};{1} {0}|Bh=B h;Bhm=B h:mm;Bhms=B h:mm:ss;E=ccc;EBh=E B h;EBhm=E B h:mm;EBhms=E B h:mm:ss;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=d., E;Eh=E a h;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=G y.;GyM=G y. MM.;GyMEd=G y. MM. dd., E;GyMMM=G y. MMM;GyMMMEd=G y. MMM d., E;GyMMMd=G y. MMM d.;GyMd=GGGGG y. MM. dd.;H=H;H:mm:ss zzzz;H:mm:ss z;H:mm:ss;H:mm;Hm=H:mm;Hms=H:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=H v;M=L;MEd=M. d., E;MMM=LLL;MMMEd=MMM d., E;MMMMd=MMMM d.;MMMd=MMM d.;Md=M. d.;S;a;h=a h;hm=a h:mm;hms=a h:mm:ss;hmsv=a h:mm:ss v;hmv=a h:mm v;hv=a h v;d=d;m;mmss=mm:ss;ms=mm:ss;s;v;y=y.;y. MMMM d., EEEE;y. MMMM d.;yMMMd=y. MMM d.;y. MM. dd.;yM=y. M.;yMEd=y. MM. dd., E;yMMM=y. MMM;yMMMEd=y. MMM d., E;yMMMM=y. MMMM;yMd=y. MM. dd.|{1} {0};{1} {0};{0} (hónap: {1});{0} {1};{0} (nap: {1});{0} ├napszak: {1}┤;{0} (óra: {1});{0} (perc: {1});{0} (másodperc: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|koordinált világidő;greenwichi középidő, téli idő;nyugat-európai téli idő;nyugat-európai nyári idő;közép-európai téli idő;közép-európai nyári idő;kelet-európai téli idő;kelet-európai nyári idő;moszkvai téli idő;moszkvai nyári idő;Szamarai zónaidő;Szamarai nyári idő;jekatyerinburgi téli idő;jekatyerinburgi nyári idő;azerbajdzsáni téli idő;azerbajdzsáni nyári idő;örményországi téli idő;örményországi nyári idő;grúziai téli idő;grúziai nyári idő;kazahsztáni idő;üzbegisztáni téli idő;üzbegisztáni nyári idő;öbölbeli téli idő;arab téli idő;arab nyári idő;izraeli téli idő;izraeli nyári idő;indiai téli idő;indokínai idő;szingapúri téli idő;hongkongi téli idő;hongkongi nyári idő;kínai téli idő;kínai nyári idő;japán téli idő;japán nyári idő;koreai téli idő;koreai nyári idő;kelet-ausztráliai téli idő;kelet-ausztráliai nyári idő;keleti államokbeli zónaidő;keleti államokbeli nyári idő;középső államokbeli zónaidő;középső államokbeli nyári idő;hegyvidéki zónaidő;hegyvidéki nyári idő;csendes-óceáni zónaidő;csendes-óceáni nyári idő;brazíliai téli idő;brazíliai nyári idő;argentínai téli idő;argentínai nyári idő;brit nyári idő;ír nyári idő|GMT;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "fi": "H|,|tammikuuta;helmikuuta;maaliskuuta;huhtikuuta;toukokuuta;kesäkuuta;heinäkuuta;elokuuta;syyskuuta;lokakuuta;marraskuuta;joulukuuta;tammi;helmi;maalis;huhti;touko;kesä;heinä;elo;syys;loka;marras;joulu;T;H;M;H;T;K;H;E;S;L;M;J|tammikuu;helmikuu;maaliskuu;huhtikuu;toukokuu;kesäkuu;heinäkuu;elokuu;syyskuu;lokakuu;marraskuu;joulukuu;tammi;helmi;maalis;huhti;touko;kesä;heinä;elo;syys;loka;marras;joulu;T;H;M;H;T;K;H;E;S;L;M;J|sunnuntaina;maanantaina;tiistaina;keskiviikkona;torstaina;perjantaina;lauantaina;su;ma;ti;ke;to;pe;la;S;M;T;K;T;P;L|sunnuntai;maanantai;tiistai;keskiviikko;torstai;perjantai;lauantai;su;ma;ti;ke;to;pe;la;S;M;T;K;T;P;L|ap.;ip.;ap.;ip.;ap.;ip.|00000111112234444455555003|yöllä;aamulla;aamupäivällä;keskipäivällä;iltapäivällä;illalla;yöllä;aamulla;aamup.;keskip.;iltap.;illalla;yöllä;aamulla;ap.;kp.;ip.;illalla|ennen Kristuksen syntymää;jälkeen Kristuksen syntymän;eKr.;jKr.;eKr;jKr|cccc d. MMMM y;d. MMMM y;d.M.y;d.M.y|H.mm.ss zzzz;H.mm.ss z;H.mm.ss;H.mm|{1} 'klo' {0};{1} 'klo' {0};{1} 'klo' {0};{1} 'klo' {0}|Bh=h B;Bhm=h.mm B;Bhms=h.mm.ss B;E=ccc;EBh=E h B;EBhm=E h.mm B;EBhms=E h.mm.ss B;EHm=E H.mm;EHms=E H.mm.ss;Ed=E d.;Eh=E h a;Ehm=E h.mm a;Ehms=E h.mm.ss a;G;Gy=y G;GyM=M.y G;GyMEd=E d.M.y G;GyMMM=LLL y G;GyMMMEd=E d.M.y G;GyMMMMEd=E d. MMMM y G;GyMMMMd=d. MMMM y G;GyMMMd=d.M.y G;GyMd=M.d.y G;H=H;H.mm.ss zzzz;H.mm.ss z;H.mm.ss;H.mm;Hm=H.mm;Hms=H.mm.ss;Hmsv=H.mm.ss v;Hmv=H.mm v;Hv=H v;M=L;MEd=E d.M.;MMM=LLL;MMMEd=ccc d.M.;MMMMEd=ccc d. MMMM;MMMMd=d. MMMM;MMMd=d.M.;Md=d.M.;S;a;h=h a;hm=h.mm a;hms=h.mm.ss a;hmsv=h.mm.ss a v;hmv=h.mm a v;hv=h a v;d=d;m;ms=m.ss;s;v;y=y;yMMMMccccd=cccc d. MMMM y;yMMMMd=d. MMMM y;yMd=d.M.y;yM=L.y;yMEd=E d.M.y;yMM=M.y;yMMM=LLL y;yMMMEd=E d.M.y;yMMMM=LLLL y;yMMMMEd=E d. MMMM y;yMMMd=d.M.y|{1} {0};{1} {0};{0} (kuukausi: {1});{0} {1};{0} (päivä: {1});{0} ├vuorokaudenaika: {1}┤;{0} (tunti: {1});{0} (minuutti: {1});{0} (sekunti: {1});{0} ├F14: {1}┤;{0} {1}|UTC;+;-;.|UTC-yleisaika;Greenwichin normaaliaika;Länsi-Euroopan normaaliaika;Länsi-Euroopan kesäaika;Keski-Euroopan normaaliaika;Keski-Euroopan kesäaika;Itä-Euroopan normaaliaika;Itä-Euroopan kesäaika;Moskovan normaaliaika;Moskovan kesäaika;Samaran normaaliaika;Samaran kesäaika;Jekaterinburgin normaaliaika;Jekaterinburgin kesäaika;Azerbaidžanin normaaliaika;Azerbaidžanin kesäaika;Armenian normaaliaika;Armenian kesäaika;Georgian normaaliaika;Georgian kesäaika;Kazakstanin aika;Uzbekistanin normaaliaika;Uzbekistanin kesäaika;Arabiemiirikuntien normaaliaika;Saudi-Arabian normaaliaika;Saudi-Arabian kesäaika;Israelin normaaliaika;Israelin kesäaika;Intian aika;Indokiinan aika;Singaporen aika;Hongkongin normaaliaika;Hongkongin kesäaika;Kiinan normaaliaika;Kiinan kesäaika;Japanin normaaliaika;Japanin kesäaika;Korean normaaliaika;Korean kesäaika;Itä-Australian normaaliaika;Itä-Australian kesäaika;Yhdysvaltain itäinen normaaliaika;Yhdysvaltain itäinen kesäaika;Yhdysvaltain keskinen normaaliaika;Yhdysvaltain keskinen kesäaika;Kalliovuorten normaaliaika;Kalliovuorten kesäaika;Yhdysvaltain Tyynenmeren normaaliaika;Yhdysvaltain Tyynenmeren kesäaika;Brasilian normaaliaika;Brasilian kesäaika;Argentiinan normaaliaika;Argentiinan kesäaika;Britannian kesäaika;Irlannin kesäaika|;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;",
    "nb": "H|,|januar;februar;mars;april;mai;juni;juli;august;september;oktober;november;desember;jan.;feb.;mars;apr.;mai;juni;juli;aug.;sep.;okt.;nov.;des.;J;F;M;A;M;J;J;A;S;O;N;D|januar;februar;mars;april;mai;juni;juli;august;september;oktober;november;desember;jan;feb;mar;apr;mai;jun;jul;aug;sep;okt;nov;des;J;F;M;A;M;J;J;A;S;O;N;D|søndag;mandag;tirsdag;onsdag;torsdag;fredag;lørdag;søn.;man.;tir.;ons.;tor.;fre.;lør.;S;M;T;O;T;F;L||a.m.;p.m.;a.m.;p.m.;a;p|00000011112233333344444403|på natten;på morgenen;på formiddagen;på ettermiddagen;på kvelden;natt;morg.;form.;etterm.;kveld;nt.;mg.;fm.;em.;kv.|før Kristus;etter Kristus;f.Kr.;e.Kr.;f.Kr.;e.Kr.|EEEE d. MMMM y;d. MMMM y;d. MMM y;dd.MM.y|HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm|{1} 'kl'. {0};{1} 'kl'. {0};{1}, {0};{1}, {0}|Bh=h B;Bhm=h:mm B;Bhms=h:mm:ss B;E=ccc;EBh=E h B;EBhm=E h:mm B;EBhms=E h:mm:ss B;EHm=E 'kl'. HH:mm;EHms=E 'kl'. HH:mm:ss;Ed=E d.;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=M.y G;GyMEd=E d.M.y G;GyMMM=MMM y G;GyMMMEd=E d. MMM y G;GyMMMd=d. MMM y G;GyMd=d.M.y G;H=HH;HH:mm:ss zzzz;HH:mm:ss z;HH:mm:ss;HH:mm;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L.;MEd=E d.M.;MMM=LLL;MMMEd=E d. MMM;MMMMd=d. MMMM;MMMd=d. MMM;MMdd=d.M.;Md=d.M.;S;a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d.;m;ms=mm:ss;s;v;y=y;EEEE d. MMMM y;d. MMMM y;yMMMd=d. MMM y;dd.MM.y;yM=M.y;yMEd=E d.M.y;yMM=MM.y;yMMM=MMM y;yMMMEd=E d. MMM y;yMMMM=MMMM y;yMd=d.M.y|{1} {0};{1} {0};{0} (måned: {1});{0} {1};{0} (dag: {1});{0} ├a.m./p.m.: {1}┤;{0} (time: {1});{0} (minutt: {1});{0} (sekund: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|koordinert universaltid;Greenwich middeltid;vesteuropeisk normaltid;vesteuropeisk sommertid;sentraleuropeisk normaltid;sentraleuropeisk sommertid;østeuropeisk normaltid;østeuropeisk sommertid;normaltid for Moskva;sommertid for Moskva;Russisk (Samara) normaltid;Russisk (Samara) sommertid;normaltid for Jekaterinburg;sommertid for Jekaterinburg;aserbajdsjansk normaltid;aserbajdsjansk sommertid;armensk normaltid;armensk sommertid;georgisk normaltid;georgisk sommertid;kasakhstansk tid;usbekisk normaltid;usbekisk sommertid;tidssone for Persiabukta;arabisk standardtid;arabisk sommertid;israelsk normaltid;israelsk sommertid;indisk tid;indokinesisk tid;singaporsk tid;normaltid for Hongkong;sommertid for Hongkong;kinesisk normaltid;kinesisk sommertid;japansk normaltid;japansk sommertid;koreansk normaltid;koreansk sommertid;østaustralsk normaltid;østaustralsk sommertid;normaltid for den nordamerikanske østkysten;sommertid for den nordamerikanske østkysten;normaltid for det sentrale Nord-Amerika;sommertid for det sentrale Nord-Amerika;normaltid for Rocky Mountains (USA);sommertid for Rocky Mountains (USA);normaltid for den nordamerikanske Stillehavskysten;sommertid for den nordamerikanske Stillehavskysten;normaltid for Brasilia;sommertid for Brasilia;argentinsk normaltid;argentinsk sommertid;britisk sommertid;irsk sommertid|GMT;WET;WEST;CET;CEST;EET;EEST;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;EST;EDT;CST;CDT;MST;MDT;PST;PDT;;;;;;",
    "hi": "h|.|जनवरी;फ़रवरी;मार्च;अप्रैल;मई;जून;जुलाई;अगस्त;सितंबर;अक्टूबर;नवंबर;दिसंबर;जन॰;फ़र॰;मार्च;अप्रैल;मई;जून;जुल॰;अग॰;सित॰;अक्टू॰;नव॰;दिस॰;ज;फ़;मा;अ;म;जू;जु;अ;सि;अ;न;दि||रविवार;सोमवार;मंगलवार;बुधवार;गुरुवार;शुक्रवार;शनिवार;रवि;सोम;मंगल;बुध;गुरु;शुक्र;शनि;र;सो;मं;बु;गु;शु;श||am;pm;am;pm;am;pm|00001111111122223333000002|रात;सुबह;दोपहर;शाम;रात;सुबह;दोपहर;शाम;रात;सुबह;दोपहर;शाम|ईसा-पूर्व;ईसवी सन;ईसा-पूर्व;ईस्वी;ईसा-पूर्व;ईस्वी|EEEE, d MMMM y;d MMMM y;d MMM y;d/M/yy|h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a|{1} को {0} बजे;{1} को {0} बजे;{1}, {0};{1}, {0}|Bh=B h;Bhm=B h:mm;Bhms=B h:mm:ss;E=ccc;EBh=E h B;EBhm=E B h:mm;EBhms=E B h:mm:ss;EHm=E HH:mm;EHms=E HH:mm:ss;Ed=E d;Eh=E h a;Ehm=E h:mm a;Ehms=E h:mm:ss a;G;Gy=y G;GyM=G y-MM;GyMEd=G y-MM-dd, E;GyMMM=MMM G y;GyMMMEd=E, d MMM y G;GyMMMd=d MMM y G;GyMd=GGGGG d/M/y;H=HH;Hm=HH:mm;Hms=HH:mm:ss;Hmsv=HH:mm:ss v;Hmv=HH:mm v;Hv=HH v;M=L;MEd=E, d/M;MMM=LLL;MMMEd=E, d MMM;MMMMEd=E, d MMMM;MMMMd=d MMMM;MMMd=d MMM;MMdd=dd/MM;Md=d/M;S;a;h:mm:ss a zzzz;h:mm:ss a z;h:mm:ss a;h:mm a;h=h a;hm=h:mm a;hms=h:mm:ss a;hmsv=h:mm:ss a v;hmv=h:mm a v;hv=h a v;d=d;m;ms=mm:ss;s;v;y=y;EEEE, d MMMM y;d MMMM y;yMMMd=d MMM y;d/M/yy;yM=M/y;yMEd=E, d/M/y;yMM=MM/y;yMMM=MMM y;yMMMEd=E, d MMM y;yMMMM=MMMM y;yMMdd=dd/MM/y;yMd=d/M/y|{1} {0};{1} {0};{0} (माह: {1});{0} {1};{0} (दिन: {1});{0} ├पूर्वाह्न/अपराह्न: {1}┤;{0} (घंटा: {1});{0} (मिनट: {1});{0} (सेकंड: {1});{0} ├F14: {1}┤;{0} {1}|GMT;+;-;:|समन्वित वैश्विक समय;ग्रीनविच मीन टाइम;पश्चिमी यूरोपीय मानक समय;पश्चिमी यूरोपीय ग्रीष्\u200dमकालीन समय;मध्य यूरोपीय मानक समय;मध्\u200dय यूरोपीय ग्रीष्\u200dमकालीन समय;पूर्वी यूरोपीय मानक समय;पूर्वी यूरोपीय ग्रीष्मकालीन समय;मॉस्को मानक समय;मॉस्को ग्रीष्मकालीन समय;समारा मानक समय;समारा ग्रीष्मकालीन समय;येकातेरिनबर्ग मानक समय;येकातेरिनबर्ग ग्रीष्मकालीन समय;अज़रबैजान मानक समय;अज़रबैजान ग्रीष्मकालीन समय;आर्मेनिया मानक समय;आर्मेनिया ग्रीष्मकालीन समय;जॉर्जिया मानक समय;जॉर्जिया ग्रीष्मकालीन समय;कज़ाखस्तान समय;उज़्बेकिस्तान मानक समय;उज़्बेकिस्तान ग्रीष्मकालीन समय;खाड़ी मानक समय;अरब मानक समय;अरब डेलाइट समय;इज़राइल मानक समय;इज़राइल डेलाइट समय;भारतीय मानक समय;इंडोचाइना समय;सिंगापुर समय;हाँग काँग मानक समय;हाँग काँग ग्रीष्मकालीन समय;चीन मानक समय;चीन डेलाइट समय;जापान मानक समय;जापान डेलाइट समय;कोरियाई मानक समय;कोरियाई डेलाइट समय;ऑस्\u200dट्रेलियाई पूर्वी मानक समय;ऑस्\u200dट्रेलियाई पूर्वी डेलाइट समय;उत्तरी अमेरिकी पूर्वी मानक समय;उत्तरी अमेरिकी पूर्वी डेलाइट समय;उत्तरी अमेरिकी केंद्रीय मानक समय;उत्तरी अमेरिकी केंद्रीय डेलाइट समय;उत्तरी अमेरिकी माउंटेन मानक समय;उत्तरी अमेरिकी माउंटेन डेलाइट समय;उत्तरी अमेरिकी प्रशांत मानक समय;उत्तरी अमेरिकी प्रशांत डेलाइट समय;ब्राज़ीलिया मानक समय;ब्राज़ीलिया ग्रीष्मकालीन समय;अर्जेंटीना मानक समय;अर्जेंटीना ग्रीष्मकालीन समय;ब्रिटिश ग्रीष्मकालीन समय;आइरिश मानक समय|;;;;;;;;;;;;;;;;;;;;;;;;;;;IST;;;;;;;;;;;;;;;;;;;;;;;;;;",
  };
  // Locales written just as another one is, and not as their language is.
  const ALIKE = {
    __proto__: null,
    "de-it": "de-at", "en-ag": "en-001", "en-bb": "en-001", "en-bm": "en-001", "en-bs": "en-001", "en-cc": "en-ai", "en-ck": "en-ai", "en-cm": "en-ai",
    "en-cx": "en-ai", "en-cy": "en-001", "en-cz": "en-at", "en-de": "en-at", "en-dg": "en-ai", "en-dm": "en-001", "en-ee": "en-at", "en-er": "en-001",
    "en-es": "en-at", "en-fj": "en-001", "en-fk": "en-ai", "en-fm": "en-001", "en-fr": "en-at", "en-gd": "en-001", "en-ge": "en-at", "en-gg": "en-ai",
    "en-gh": "en-001", "en-gi": "en-ai", "en-gm": "en-001", "en-gs": "en-ai", "en-gy": "en-001", "en-hu": "en-at", "en-im": "en-ai", "en-io": "en-ai",
    "en-it": "en-at", "en-je": "en-ai", "en-jm": "en-001", "en-ke": "en-ai", "en-ki": "en-001", "en-kn": "en-001", "en-ky": "en-001", "en-lc": "en-001",
    "en-lr": "en-001", "en-ls": "en-001", "en-lt": "en-at", "en-lv": "en-at", "en-mg": "en-ai", "en-mp": "en-mh", "en-ms": "en-ai", "en-mu": "en-ai",
    "en-mw": "en-001", "en-my": "en-001", "en-na": "en-001", "en-nf": "en-ai", "en-ng": "en-ai", "en-nl": "en-at", "en-no": "en-at", "en-nr": "en-ai",
    "en-nu": "en-ai", "en-pg": "en-001", "en-pl": "en-at", "en-pn": "en-ai", "en-pt": "en-at", "en-pw": "en-001", "en-ro": "en-at", "en-rw": "en-ai",
    "en-sb": "en-001", "en-sc": "en-ai", "en-sd": "en-001", "en-sh": "en-ai", "en-si": "en-at", "en-sk": "en-at", "en-sl": "en-001", "en-ss": "en-001",
    "en-sx": "en-ai", "en-sz": "en-001", "en-tc": "en-001", "en-tk": "en-ai", "en-to": "en-001", "en-tt": "en-001", "en-tv": "en-ai", "en-tz": "en-ai",
    "en-ua": "en-at", "en-ug": "en-ai", "en-vc": "en-001", "en-vg": "en-001", "en-vu": "en-001", "en-ws": "en-001", "en-zm": "en-001", "es-bz": "es-br",
    "es-cu": "es-419", "es-ec": "es-cr", "es-ve": "es-py", "fr-dz": "fr-dj", "fr-mr": "fr-dj", "fr-sn": "fr-re", "fr-sy": "fr-dj", "fr-td": "fr-dj",
    "fr-tn": "fr-dj", "fr-vu": "fr-dj", "pt-ch": "pt-pt", "pt-cv": "pt-ao", "pt-gq": "pt-pt", "pt-gw": "pt-ao", "pt-lu": "pt-pt", "pt-mz": "pt-ao",
    "pt-st": "pt-ao", "pt-tl": "pt-ao", "zh-hant-mo": "zh-hant-hk",
  };
  // The zones of the names in the tables, as they are called in English.
  const NAMED_ZONES = "Greenwich Mean Time;Western European Standard Time;Western European Summer Time;Central European Standard Time;Central European Summer Time;Eastern European Standard Time;Eastern European Summer Time;Moscow Standard Time;Moscow Summer Time;Samara Standard Time;Samara Summer Time;Yekaterinburg Standard Time;Yekaterinburg Summer Time;Azerbaijan Standard Time;Azerbaijan Summer Time;Armenia Standard Time;Armenia Summer Time;Georgia Standard Time;Georgia Summer Time;Kazakhstan Time;Uzbekistan Standard Time;Uzbekistan Summer Time;Gulf Standard Time;Arabian Standard Time;Arabian Daylight Time;Israel Standard Time;Israel Daylight Time;India Standard Time;Indochina Time;Singapore Standard Time;Hong Kong Standard Time;Hong Kong Summer Time;China Standard Time;China Daylight Time;Japan Standard Time;Japan Daylight Time;Korean Standard Time;Korean Daylight Time;Australian Eastern Standard Time;Australian Eastern Daylight Time;Eastern Standard Time;Eastern Daylight Time;Central Standard Time;Central Daylight Time;Mountain Standard Time;Mountain Daylight Time;Pacific Standard Time;Pacific Daylight Time;Brasilia Standard Time;Brasilia Summer Time;Argentina Standard Time;Argentina Summer Time;British Summer Time;Irish Standard Time";
  // </tables>
  const SECTIONS = [
    "clock", "decimal", "months", "monthsAlone", "days", "daysAlone", "ampm", "dayHours", "dayNames", "eras", "dateStyles", "timeStyles", "glue",
    "patternTexts", "append", "distance", "zones", "shortZones",
  ];
  const zoneList = builtins.split(NAMED_ZONES, ";");

  function unpacked(key) {
    const parts = builtins.split(LOCALES[key], "|");
    if (parts[0][0] !== ">") return builtins.map(parts, (part) => builtins.split(part, ";"));
    const lists = unpacked(builtins.toLowerCase(builtins.slice(parts[0], 1)));
    for (let i = 1; i < parts.length; i++) {
      const section = builtins.charCodeAt(parts[i], 0) - 97;
      const items = builtins.split(builtins.slice(parts[i], 2), ";");
      if (parts[i][1] === "=") {
        lists[section] = items;
        continue;
      }
      for (let k = 0; k < items.length; k++) {
        const at = builtins.indexOf(items[k], "=");
        lists[section][builtins.number(builtins.slice(items[k], 0, at))] = builtins.slice(items[k], at + 1);
      }
    }
    return lists;
  }

  // The form of a locale: its lists by name, the fields of each of its patterns, and the plans made with them.
  const forms = { __proto__: null };
  function formFor(key) {
    if (forms[key] !== undefined) return forms[key];
    const form = { key, english: builtins.slice(key, 0, 2) === "en", plans: { __proto__: null } };
    const lists = unpacked(key);
    for (let i = 0; i < SECTIONS.length; i++) form[SECTIONS[i]] = lists[i];
    if (form.monthsAlone.length === 1) form.monthsAlone = form.months;
    if (form.daysAlone.length === 1) form.daysAlone = form.days;
    form.patterns = builtins.map(form.patternTexts, (text) => {
      const at = builtins.indexOf(text, "=");
      return { text: builtins.slice(text, at + 1), fields: readFields(at === -1 ? text : builtins.slice(text, 0, at)), named: at !== -1 };
    });
    forms[key] = form;
    return form;
  }

  // The form a tag is written in: that of its language and region, or of its language. Undefined for a language that is
  // not in the tables, or is there in another script, which is written as English.
  const OTHER_SCRIPT = /^(?:az-cyrl|hi-latn|en-dsrt|en-shaw)(?:-|$)/;
  function keyOf(tag) {
    const text = builtins.toLowerCase(tag);
    const subtags = builtins.split(text, "-");
    const language = subtags[0] === "no" ? "nb" : subtags[0];
    if (LOCALES[language] === undefined || builtins.test(OTHER_SCRIPT, text)) return undefined;
    let script = "";
    let region = "";
    for (let i = 1; i < subtags.length && subtags[i].length > 1 && region === ""; i++) {
      if (subtags[i].length === 2 || builtins.test(/^\d{3}$/, subtags[i])) region = subtags[i];
      else if (subtags[i].length === 4) script = subtags[i];
    }
    let base = language;
    if (language === "zh") base = script === "hant" || (script === "" && (region === "tw" || region === "hk" || region === "mo")) ? "zh-hant" : "zh-hans";
    const whole = base + "-" + region;
    if (LOCALES[whole] !== undefined) return whole;
    if (ALIKE[whole] !== undefined) return ALIKE[whole];
    return LOCALES[base] === undefined ? language : base;
  }

  // The tag a formatter for another language than English reports, or undefined for English.
  function localeName(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined || keyOf(builtins.string(tag)) === undefined) return undefined;
    const subtags = builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
    if (subtags[0] === "en") return undefined;
    let name = subtags[0];
    for (let i = 1; i < subtags.length && subtags[i].length > 1; i++) {
      const subtag = subtags[i];
      if (subtag.length === 4 && i === 1) name += "-" + builtins.toUpperCase(subtag[0]) + builtins.slice(subtag, 1);
      else if (subtag.length === 2 || subtag.length === 3) return name + "-" + builtins.toUpperCase(subtag);
    }
    return name;
  }

  const taggedForms = { __proto__: null };
  function formOf(locales) {
    const single = typeof locales === "string" ? taggedForms[locales] : undefined;
    if (single !== undefined) return single;
    const tags = builtins.isArray(locales) ? locales : [locales];
    let key;
    for (let i = 0; i < tags.length && key === undefined; i++) {
      if (tags[i] !== undefined) key = keyOf(builtins.string(tags[i]));
    }
    const form = formFor(key === undefined ? "en" : key);
    return typeof locales === "string" ? rememberTag(taggedForms, locales, form) : form;
  }


  // How a language writes a date is a table of patterns, in the notation of Unicode ("d MMMM y"), each under the
  // fields it is for. Node asks for the fields of the options, takes the nearest pattern of the language, widens or
  // narrows its fields to what was asked for, and joins a date and a time, or a field no pattern has, with patterns
  // that say how. What follows does the same with the same tables, so an option set needs no case of its own.
  const FIELDS = ["era", "year", "month", "weekday", "day", "dayPeriod", "hour", "minute", "second", "fractionalSecond", "timeZoneName"];
  const FIELD_OF = { __proto__: null, G: 0, y: 1, M: 2, L: 2, E: 3, c: 3, e: 3, d: 4, a: 5, b: 5, B: 5, H: 6, k: 6, h: 6, K: 6, m: 7, s: 8, S: 9, z: 10, v: 10, O: 10, Z: 10, V: 10 };
  const DATE_MASK = 0x1f;
  const TIME_MASK = 0x7e0;
  const FRACTION_MASK = 0x200;
  const SECOND_MASK = 0x100;
  // What tells two kinds of a field apart: a number is above zero and counts its digits, a name is below it. A
  // letter that is a variant of another (L of M, K of h) is a little off it, a number is far from a name.
  const NUMBER_KIND = { __proto__: null, y: 0x100, M: 0x100, L: 0x110, c: 0x120, e: 0x110, d: 0x100, h: 0x100, K: 0x110, H: 0x1a0, k: 0x1b0, m: 0x100, s: 0x100, S: 0x100 };
  const NAME_SHIFT = { __proto__: null, L: 0x10, c: 0x20, e: 0x10, b: 0x10, B: 0x30, v: 0x20, O: 0x10, Z: 0x10, V: 0x10 };

  function kindOf(letter, length) {
    if (NUMBER_KIND[letter] !== undefined && (length < 3 || letter === "S" || letter === "y")) return NUMBER_KIND[letter] + length;
    const name = length < 4 ? -0x103 : length === 4 ? -0x104 : -0x101;
    return NAME_SHIFT[letter] === undefined ? name : name - NAME_SHIFT[letter];
  }

  // A pattern as its fields, [letter, length], and the text between them, a string. Quotes keep letters as text.
  const readPatterns = { __proto__: null };
  function readPattern(pattern) {
    const known = readPatterns[pattern];
    if (known !== undefined) return known;
    const out = [];
    let text = "";
    let quoted = false;
    for (let i = 0; i < pattern.length; i++) {
      const letter = pattern[i];
      if (letter === "'") {
        if (pattern[i + 1] === "'") {
          text += "'";
          i++;
        } else quoted = !quoted;
      } else if (quoted || FIELD_OF[letter] === undefined) {
        text += letter;
      } else {
        let length = 1;
        while (pattern[i + length] === letter) length++;
        i += length - 1;
        if (text !== "") out[out.length] = text;
        text = "";
        out[out.length] = [letter, length];
      }
    }
    if (text !== "") out[out.length] = text;
    readPatterns[pattern] = out;
    return out;
  }

  // The fields of a pattern: the kind, the letter and the length of each, by its place in FIELDS.
  function readFields(pattern) {
    const fields = { kind: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], letter: [], length: [] };
    const put = (letter, length) => {
      const at = FIELD_OF[letter];
      fields.kind[at] = kindOf(letter, length);
      fields.letter[at] = letter;
      fields.length[at] = length;
    };
    const items = readPattern(pattern);
    for (let i = 0; i < items.length; i++) if (typeof items[i] !== "string") put(items[i][0], items[i][1]);
    // A fraction after a minute brings the second, a 12-hour clock brings AM and PM, and a 24-hour one has no use for them.
    if (fields.kind[7] !== 0 && fields.kind[9] !== 0 && fields.kind[8] === 0) put("s", 1);
    if (fields.kind[6] !== 0) {
      if (fields.letter[6] === "h" || fields.letter[6] === "K") {
        if (fields.kind[5] === 0) put("a", 1);
      } else {
        fields.kind[5] = 0;
      }
    }
    return fields;
  }

  // The pattern of a language nearest to the wanted fields in the mask, and the fields it lacks. Of two that are
  // equally near, the one that lacks the smaller fields is taken (a second before an hour), and then the first.
  function nearest(form, wanted, mask) {
    let found;
    let least = Infinity;
    let lacks = 0;
    let more = false;
    for (let p = 0; p < form.patterns.length && least > 0; p++) {
      const has = form.patterns[p].fields.kind;
      let distance = 0;
      let missing = 0;
      let extra = false;
      for (let i = 0; i < FIELDS.length && distance <= least; i++) {
        const mine = (mask >> i) & 1 ? wanted.kind[i] : 0;
        const its = has[i];
        if (mine === its) continue;
        if (mine === 0) {
          distance += 0x10000;
          extra = true;
        } else if (its === 0) {
          distance += 0x1000;
          missing |= 1 << i;
        } else {
          distance += mine > its ? mine - its : its - mine;
        }
      }
      if (distance < least || (distance === least && missing > lacks)) {
        least = distance;
        found = form.patterns[p];
        lacks = missing;
        more = extra;
      }
    }
    return { pattern: found, missing: lacks, extra: more };
  }

  // The pattern with its fields as wide as they were asked for. A width the language chose for just these fields is
  // kept, and a number is not made a name nor a name a number.
  function widened(form, found, wanted, fraction) {
    const items = readPattern(found.text);
    const given = found.fields;
    const out = [];
    for (let i = 0; i < items.length; i++) {
      if (typeof items[i] === "string") {
        out[out.length] = items[i];
        continue;
      }
      const letter = items[i][0];
      const at = FIELD_OF[letter];
      if (wanted.kind[at] === 0) {
        out[out.length] = items[i];
        continue;
      }
      if (fraction && at === 8) {
        out[out.length] = items[i];
        out[out.length] = form.decimal[0];
        out[out.length] = ["S", wanted.length[9]];
        continue;
      }
      const asked = wanted.letter[at];
      let length = wanted.length[at];
      if (asked === "E" && length < 3) length = 3;
      if (at === 7 || at === 8) length = items[i][1];
      else if (found.named && (given.length[at] === length || (kindOf(letter, items[i][1]) > 0) !== (given.kind[at] > 0))) length = items[i][1];
      let used = at === 1 || at === 2 || at === 3 || at === 6 ? letter : asked;
      if (used === "E" && length < 3) used = "e";
      if (at === 6 && asked === form.clock[0]) used = asked;
      out[out.length] = [used, length];
    }
    return out;
  }

  // Lists of fields and text put in the places {0} and {1} of a pattern such as "{1} 'at' {0}".
  function placed(pattern, zero, one) {
    const out = [];
    let text = "";
    for (let i = 0; i < pattern.length; i++) {
      if (pattern[i] === "'") continue;
      if (pattern[i] !== "{") {
        text += pattern[i];
        continue;
      }
      if (text !== "") out[out.length] = text;
      text = "";
      const items = pattern[i + 1] === "0" ? zero : one;
      for (let k = 0; k < items.length; k++) out[out.length] = items[k];
      i += 2;
    }
    if (text !== "") out[out.length] = text;
    return out;
  }

  // The nearest pattern for the wanted fields in the mask. One more pattern is written after it for the fields it
  // lacks, in the way the language adds a field; what that one lacks too is left out, as Node leaves it out.
  function appended(form, wanted, mask) {
    let asked = 0;
    for (let i = 0; i < FIELDS.length; i++) if ((mask >> i) & 1 && wanted.kind[i] !== 0) asked |= 1 << i;
    if (asked === 0) return [];
    const near = nearest(form, wanted, asked);
    if (near.missing === 0) return widened(form, near.pattern, wanted, false);
    // The fraction follows the second it belongs to. Anything else the pattern lacks is still added after that.
    const fraction = (near.missing & (SECOND_MASK | FRACTION_MASK)) === FRACTION_MASK && (asked & SECOND_MASK) !== 0;
    const lacking = fraction ? near.missing & ~FRACTION_MASK : near.missing;
    const start = widened(form, near.pattern, wanted, fraction);
    if (lacking === 0) return start;
    const rest = nearest(form, wanted, lacking);
    const found = lacking & ~rest.missing;
    let top = FIELDS.length - 1;
    while (top > 0 && !((found >> top) & 1)) top--;
    return placed(form.append[top], start, widened(form, rest.pattern, wanted, false));
  }

  function patternFor(form, wanted) {
    const whole = nearest(form, wanted, DATE_MASK | TIME_MASK);
    if (whole.missing === 0 && !whole.extra) return widened(form, whole.pattern, wanted, false);
    const date = appended(form, wanted, DATE_MASK);
    const time = appended(form, wanted, TIME_MASK);
    if (date.length === 0) return time;
    if (time.length === 0) return date;
    // A long month is joined to the time as the long styles are, a short one as the medium style is.
    const month = wanted.kind[2] === 0 ? 0 : wanted.length[2];
    const style = month === 4 ? (wanted.kind[3] !== 0 ? 0 : 1) : month === 3 ? 2 : 3;
    return placed(form.glue[style], time, date);
  }

  // The names of a list are the long ones, the short ones and the narrow ones, so many of each.
  function named(names, count, length, index) {
    return names[(length < 4 ? 1 : length === 4 ? 0 : 2) * count + index];
  }

  // The part of the day an hour is in, such as "in the morning"; midnight and noon are the exact moments only. A language
  // that has no name for it writes AM and PM.
  function dayPeriodText(form, length, c, shown) {
    const exact = (!shown.minute || c.minutes === 0) && (!shown.second || c.seconds === 0);
    let at = exact && c.hours === 0 ? form.dayHours[0][24] : exact && c.hours === 12 ? form.dayHours[0][25] : "-";
    if (at === "-") at = form.dayHours[0][c.hours];
    const name = at === "-" ? "" : named(form.dayNames, form.dayNames.length / 3, length, builtins.number(at));
    return name === "" ? named(form.ampm, 2, length, c.hours < 12 ? 0 : 1) : name;
  }

  function digits(number, length) {
    let text = builtins.string(number);
    while (text.length < length) text = "0" + text;
    return text;
  }

  const TYPE_OF = { __proto__: null, G: "era", y: "year", M: "month", L: "month", E: "weekday", c: "weekday", e: "weekday", d: "day", a: "dayPeriod", b: "dayPeriod", B: "dayPeriod", H: "hour", k: "hour", h: "hour", K: "hour", m: "minute", s: "second", S: "fractionalSecond" };

  function fieldText(form, letter, length, c, shown) {
    switch (letter) {
      case "G": return named(form.eras, 2, length, c.year < 1 ? 0 : 1);
      case "y": {
        // A year before 1 is written as the year of its era: year 0 is 1.
        const year = c.year < 1 ? 1 - c.year : c.year;
        return length === 2 ? digits(year % 100, 2) : digits(year, length);
      }
      case "M": return length < 3 ? digits(c.month + 1, length) : named(form.months, 12, length, c.month);
      case "L": return length < 3 ? digits(c.month + 1, length) : named(form.monthsAlone, 12, length, c.month);
      case "E": case "e": return named(form.days, 7, length, c.weekday);
      case "c": return named(form.daysAlone, 7, length, c.weekday);
      case "d": return digits(c.day, length);
      case "H": return digits(c.hours, length);
      case "k": return digits(c.hours || 24, length);
      case "h": return digits(c.hours % 12 || 12, length);
      case "K": return digits(c.hours % 12, length);
      case "m": return digits(c.minutes, length);
      case "s": return digits(c.seconds, length);
      case "S": return builtins.slice(digits(c.milliseconds, 3), 0, length);
      case "B": return dayPeriodText(form, length, c, shown);
      default: return named(form.ampm, 2, length, c.hours < 12 ? 0 : 1);
    }
  }

  const HOUR_LETTER = { __proto__: null, h11: "K", h12: "h", h23: "H", h24: "k" };
  function isHour(item) {
    return typeof item !== "string" && FIELD_OF[item[0]] === 6;
  }

  function onClock(items, letter) {
    return builtins.map(items, (item) => (isHour(item) ? [letter, item[1]] : item));
  }

  // The skeleton of a list of fields: each with its length and no text, and the hour on the clock named by the letter.
  function skeletonOf(items, letter) {
    let out = "";
    for (let i = 0; i < items.length; i++) {
      if (typeof items[i] === "string" || FIELD_OF[items[i][0]] === 5) continue;
      out += builtins.repeat(isHour(items[i]) ? letter : items[i][0], items[i][1]);
    }
    return out;
  }

  const STYLE_AT = { __proto__: null, full: 0, long: 1, medium: 2, short: 3 };
  function stylePattern(form, dateStyle, timeStyle, cycle) {
    const date = dateStyle === undefined ? [] : readPattern(form.dateStyles[STYLE_AT[dateStyle]]);
    const time = timeStyle === undefined ? [] : readPattern(form.timeStyles[STYLE_AT[timeStyle]]);
    const items = date.length === 0 ? time : time.length === 0 ? date : placed(form.glue[STYLE_AT[dateStyle]], time, date);
    if (time.length === 0 || cycle === undefined) return items;
    const letter = HOUR_LETTER[cycle];
    if (builtins.some(time, (item) => isHour(item) && item[0] === letter)) return items;
    return onClock(patternFor(form, readFields(skeletonOf(items, letter))), letter);
  }

  // The grammar of a language tag, as the engine reads it, with no singleton given twice.
  // Node refuses a tag that fails either check with "Invalid language tag".
  const LANGUAGE_TAG = /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*(?:-[\da-wy-z](?:-[a-z\d]{2,8})+)*(?:-x(?:-[a-z\d]{1,8})+)?$/i;

  // The tags given as a string that passed the checks, so a loop that formats with one tag checks it once. Only so many are kept.
  const checkedTags = { __proto__: null };
  let checkedCount = 0;
  function checkLocales(locales) {
    if (typeof locales === "string" && checkedTags[locales] === true) return locales;
    if (locales === null) throw new builtins.TypeError("Cannot convert undefined or null to object");
    // A string or an Intl.Locale is one tag. Anything else is read as a list, as Node reads it: what
    // has no length holds no tags, and an item that is neither a string nor an object is refused.
    const single = typeof locales === "string" || locales === undefined || (typeof locales === "object" && locales.baseName !== undefined);
    const list = single ? [locales] : builtins.object(locales);
    const size = +list.length;
    const length = size > 0 ? size - (size % 1 || 0) : 0;
    if (length <= 0 && !builtins.isArray(locales)) return undefined;
    const tags = [];
    for (let i = 0; i < length; i++) {
      if (!(i in list)) continue;
      const item = list[i];
      if (single && item === undefined) continue;
      if (!single && (item === null || (typeof item !== "string" && typeof item !== "object" && typeof item !== "function"))) {
        throw new builtins.TypeError("Language ID should be string or object.");
      }
      builtins.push(tags, item);
    }
    for (let i = 0; i < tags.length; i++) {
      const tag = builtins.string(tags[i]);
      const singletons = builtins.filter(builtins.split(builtins.split(builtins.toLowerCase(tag), "-x-")[0], "-"), (subtag) => subtag.length === 1);
      if (!builtins.test(LANGUAGE_TAG, tag) || builtins.some(singletons, (subtag, at) => builtins.indexOfIn(singletons, subtag) !== at)) {
        throw new builtins.RangeError("Invalid language tag: " + tag);
      }
    }
    if (typeof locales === "string") rememberTag(checkedTags, locales, true);
    return single ? locales : tags;
  }

  function rememberTag(table, tag, value) {
    if (checkedCount < 400) {
      table[tag] = value;
      checkedCount++;
    }
    return value;
  }

  const UTC_ZONES = ["utc", "gmt", "etc/utc", "etc/gmt"];
  const DATE_FIELDS = ["weekday", "year", "month", "day"];
  const TIME_FIELDS = ["dayPeriod", "hour", "minute", "second", "fractionalSecondDigits"];
  const STYLES = ["full", "long", "medium", "short"];

  function choice(options, name, allowed, owner) {
    const given = options[name];
    if (given === undefined) return undefined;
    const text = builtins.string(given);
    if (builtins.indexOfIn(allowed, text) === -1) {
      throw new builtins.RangeError("Value " + text + " out of range for " + owner + " options property " + name);
    }
    return text;
  }

  // The calendars Node writes dates in besides the Gregorian one, with their aliases. A calendar it does not
  // know is left out of the locale and the Gregorian one written, as Node writes it.
  const OTHER_CALENDARS = [
    "buddhist", "chinese", "coptic", "dangi", "ethioaa", "ethiopic-amete-alem", "ethiopic", "hebrew", "indian", "islamic",
    "islamic-civil", "islamicc", "islamic-rgsa", "islamic-tbla", "islamic-umalqura", "iso8601", "japanese", "persian", "roc",
  ];

  function refuseCalendar(calendar) {
    const text = builtins.toLowerCase(builtins.string(calendar));
    if (!builtins.test(/^[a-z\d]{3,8}(?:-[a-z\d]{3,8})*$/, text)) throw new builtins.RangeError("Invalid calendar : " + builtins.string(calendar));
    if (builtins.indexOfIn(OTHER_CALENDARS, text) !== -1) throw new builtins.RangeError("Unsupported calendar: " + text);
  }

  // The same for the -u-ca- keyword of the first tag.
  const calendarPassed = { __proto__: null };
  function refuseCalendarKeyword(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return;
    if (typeof tag === "string" && calendarPassed[tag] === true) return;
    const parts = builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
    const at = builtins.indexOfIn(parts, "ca");
    if (at !== -1 && at > 0 && builtins.indexOfIn(parts, "u") !== -1 && builtins.indexOfIn(parts, "u") < at && builtins.indexOfIn(OTHER_CALENDARS, parts[at + 1]) !== -1) {
      throw new builtins.RangeError("Unsupported calendar: " + parts[at + 1]);
    }
    if (typeof tag === "string") rememberTag(calendarPassed, tag, true);
  }

  function has(fields, names) {
    for (let i = 0; i < names.length; i++) {
      if (fields[names[i]] !== undefined) return true;
    }
    return false;
  }

  // What each method asks for: the fields it writes when none is given, and the
  // error messages name the method as the engine does.
  const METHODS = {
    toLocaleString: { required: "any", defaults: "all", owner: "Date.prototype.toLocaleString" },
    toLocaleDateString: { required: "date", defaults: "date", owner: "Date.prototype.toLocaleDateString" },
    toLocaleTimeString: { required: "time", defaults: "time", owner: "Date.prototype.toLocaleTimeString" },
  };

  // The numbering system is Latin digits only; another one, named by the tag or the option, is refused.
  const numberingOf = { __proto__: null };
  function checkNumbering(locales, options) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    let keyword = typeof tag === "string" ? numberingOf[tag] : undefined;
    if (keyword === undefined) {
      const parts = tag === undefined ? [] : builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
      const at = builtins.indexOfIn(parts, "nu");
      keyword = at === -1 ? null : parts[at + 1];
      if (typeof tag === "string") rememberTag(numberingOf, tag, keyword);
    }
    const named = [keyword === null ? undefined : keyword];
    if (options !== undefined && options !== null && options.numberingSystem !== undefined) {
      named[named.length] = builtins.toLowerCase(builtins.string(options.numberingSystem));
    }
    for (let i = 0; i < named.length; i++) {
      if (named[i] !== undefined && named[i] !== "latn") throw new builtins.RangeError("Unsupported numberingSystem: " + named[i]);
    }
  }

  // The parts of the arrays and the single parts it is given, in order, as a spread of each would write them.
  function joined() {
    const out = [];
    for (let i = 0; i < arguments.length; i++) {
      const item = arguments[i];
      if (builtins.isArray(item)) {
        for (let k = 0; k < item.length; k++) out[out.length] = item[k];
      } else {
        out[out.length] = item;
      }
    }
    return out;
  }

  // With h24, a fraction of one digit for two-digit seconds and an hour and no minute is written as if
  // the hour were not asked for, as Node writes it.
  function h24Fraction(options) {
    if (options === undefined || options === null || options.hourCycle !== "h24" || options.hour12 !== undefined || options.hour === undefined
      || options.minute !== undefined || options.second !== "2-digit" || options.fractionalSecondDigits === undefined
      || builtins.floor(builtins.number(options.fractionalSecondDigits)) !== 1 || options.dateStyle !== undefined || options.timeStyle !== undefined) return options;
    return builtins.assign({ __proto__: null }, options, { hour: undefined });
  }

  // The options a date is written with, in the order Node reads them. They are read once, here, so that a
  // getter is called once and in that order, and every later look is at the copy.
  const READ_ORDER = [
    "localeMatcher", "calendar", "numberingSystem", "hour12", "hourCycle", "timeZone", "weekday", "era", "year", "month", "day",
    "dayPeriod", "hour", "minute", "second", "fractionalSecondDigits", "timeZoneName", "formatMatcher", "dateStyle", "timeStyle",
  ];

  function readOnce(options) {
    if (options === undefined) return options;
    const read = Object(options);
    const copy = { __proto__: null };
    for (let i = 0; i < READ_ORDER.length; i++) {
      const value = read[READ_ORDER[i]];
      if (value !== undefined) copy[READ_ORDER[i]] = value;
    }
    return copy;
  }

  // What to write, from the options and the method that was called: the fields as a skeleton, or the styles, and how the
  // hours are counted, which is undefined where the language decides.
  function resolve(options, required, defaults, owner) {
    if (options === null) throw new builtins.TypeError("Cannot convert undefined or null to object");
    options = options === undefined ? { __proto__: null } : builtins.object(options);

    const f = {
      weekday: choice(options, "weekday", ["narrow", "short", "long"], owner),
      year: choice(options, "year", ["2-digit", "numeric"], owner),
      month: choice(options, "month", ["2-digit", "numeric", "narrow", "short", "long"], owner),
      day: choice(options, "day", ["2-digit", "numeric"], owner),
      hour: choice(options, "hour", ["2-digit", "numeric"], owner),
      minute: choice(options, "minute", ["2-digit", "numeric"], owner),
      second: choice(options, "second", ["2-digit", "numeric"], owner),
      fractionalSecondDigits: undefined,
      timeZoneName: choice(options, "timeZoneName", ["short", "long", "shortOffset", "longOffset", "shortGeneric", "longGeneric"], owner),
    };
    if (options.fractionalSecondDigits !== undefined) {
      const digits = builtins.number(options.fractionalSecondDigits);
      if (!(digits >= 1 && digits <= 3)) throw new builtins.RangeError("fractionalSecondDigits value is out of range.");
      f.fractionalSecondDigits = builtins.floor(digits);
    }
    let cycle = choice(options, "hourCycle", ["h11", "h12", "h23", "h24"], owner);
    const dateStyle = choice(options, "dateStyle", STYLES, owner);
    const timeStyle = choice(options, "timeStyle", STYLES, owner);
    f.era = choice(options, "era", ["narrow", "short", "long"], owner);
    f.dayPeriod = choice(options, "dayPeriod", ["narrow", "short", "long"], owner);
    choice(options, "formatMatcher", ["basic", "best fit"], owner);
    choice(options, "localeMatcher", ["lookup", "best fit"], owner);

    let zone;
    if (options.timeZone !== undefined) {
      const given = builtins.string(options.timeZone);
      if (builtins.indexOfIn(UTC_ZONES, builtins.toLowerCase(given)) !== -1) zone = "UTC";
      else {
        if (given === "" || zoneInfo(given, 0, "") === "") throw new builtins.RangeError("Invalid time zone specified: " + given);
        zone = given;
      }
    }
    if (options.calendar !== undefined) refuseCalendar(options.calendar);
    if (options.hour12 !== undefined) cycle = options.hour12 ? "h12" : "h23";

    if (dateStyle !== undefined || timeStyle !== undefined) {
      if (has(f, DATE_FIELDS) || has(f, TIME_FIELDS) || f.era !== undefined || f.timeZoneName !== undefined) throw new builtins.TypeError("Invalid option : option");
      if (dateStyle !== undefined && required === "time") throw new builtins.TypeError("Invalid option : dateStyle");
      if (timeStyle !== undefined && required === "date") throw new builtins.TypeError("Invalid option : timeStyle");
      return { dateStyle, timeStyle, cycle, zone, skeleton: undefined };
    }

    const needDefaults = !(required !== "time" && has(f, DATE_FIELDS)) && !(required !== "date" && has(f, TIME_FIELDS));
    if (needDefaults && defaults !== "time") f.year = f.month = f.day = "numeric";
    if (needDefaults && defaults !== "date") f.hour = f.minute = f.second = "numeric";
    // A time written by default counts its hours from 1 to 12 or from 0 to 23, even where h11 or h24 is asked for.
    if (needDefaults && defaults !== "date" && options.hour === undefined) cycle = cycle === "h11" ? "h12" : cycle === "h24" ? "h23" : cycle;

    const skeleton = wide(f.era, "G", 3) + wide(f.year, "y", 1) + wide(f.month, "M", 3) + wide(f.weekday, "E", 3) + wide(f.day, "d", 1) + wide(f.dayPeriod, "B", 1)
      + wide(f.hour, "j", 1) + wide(f.minute, "m", 1) + wide(f.second, "s", 1)
      + (f.fractionalSecondDigits === undefined ? "" : builtins.repeat("S", f.fractionalSecondDigits))
      + (f.timeZoneName === undefined ? "" : ZONE_FIELDS[f.timeZoneName]);
    return { dateStyle, timeStyle, cycle, zone, skeleton };
  }

  const ZONE_FIELDS = { __proto__: null, short: "z", long: "zzzz", shortOffset: "O", longOffset: "OOOO", shortGeneric: "v", longGeneric: "vvvv" };

  // An option as the field it asks for: its letter, as often as the width takes.
  function wide(value, letter, short) {
    if (value === undefined) return "";
    return builtins.repeat(letter, value === "numeric" ? 1 : value === "2-digit" ? 2 : value === "short" ? short : value === "long" ? 4 : 5);
  }

  // The fields and the text a date is written with. A program that formats in a loop asks for the same ones each time, so they are kept.
  function planOf(form, asked) {
    const key = asked.skeleton === undefined ? asked.dateStyle + "/" + asked.timeStyle + "/" + asked.cycle : asked.skeleton + "/" + asked.cycle;
    const known = form.plans[key];
    if (known !== undefined) return known;
    let items;
    if (asked.skeleton === undefined) items = stylePattern(form, asked.dateStyle, asked.timeStyle, asked.cycle);
    else {
      const letter = asked.cycle === undefined ? form.clock[0] : HOUR_LETTER[asked.cycle];
      items = onClock(patternFor(form, readFields(builtins.replace(asked.skeleton, /j/g, letter))), letter);
    }
    const plan = { items, shown: { __proto__: null }, zone: "" };
    for (let i = 0; i < items.length; i++) {
      if (typeof items[i] === "string") continue;
      const field = FIELDS[FIELD_OF[items[i][0]]];
      plan.shown[field] = true;
      if (field === "timeZoneName") plan.zone = items[i][0] + (items[i][1] === 4 ? "4" : "1");
    }
    form.plans[key] = plan;
    return plan;
  }

  function layout(date, method, locales, options) {
    locales = checkLocales(locales);
    checkNumbering(locales, options);
    refuseCalendarKeyword(locales);
    const form = formOf(locales);
    const how = METHODS[method];
    const asked = resolve(options, how.required, how.defaults, how.owner);
    const time = builtins.getTime(date);
    if (time !== time) return [{ type: "literal", value: "Invalid Date" }];

    const plan = planOf(form, asked);
    const { zone } = asked;
    const get = builtins.dateField;
    const c = zone === undefined
      ? {
          year: get.getFullYear(date), month: get.getMonth(date), day: get.getDate(date), weekday: get.getDay(date),
          hours: get.getHours(date), minutes: get.getMinutes(date), seconds: get.getSeconds(date), milliseconds: get.getMilliseconds(date),
        }
      : clockIn(zone, date, time);

    const parts = [];
    for (let i = 0; i < plan.items.length; i++) {
      const item = plan.items[i];
      const last = parts[parts.length - 1];
      if (typeof item !== "string") {
        const type = TYPE_OF[item[0]];
        if (type === undefined) parts[parts.length] = { type: "timeZoneName", value: zoneText(form, plan.zone, zone, time) };
        else parts[parts.length] = { type, value: fieldText(form, item[0], item[1], c, plan.shown) };
      } else if (last !== undefined && last.type === "literal") last.value += item;
      else parts[parts.length] = { type: "literal", value: item };
    }
    return parts;
  }

  // The pattern a formatter writes with, as one string, its own text included, and the letter of its hour.
  function written(method, locales, options) {
    const how = METHODS[method];
    const { items, zone } = planOf(formOf(locales), resolve(options, how.required, how.defaults, how.owner));
    let pattern = "";
    let hour = "";
    for (let i = 0; i < items.length; i++) {
      if (isHour(items[i])) hour = items[i][0];
      pattern += typeof items[i] === "string" ? items[i] : TYPE_OF[items[i][0]] === undefined ? builtins.repeat(zone[0], +zone[1]) : builtins.repeat(items[i][0], items[i][1]);
    }
    return { pattern, hour };
  }

  // A named zone is read as UTC on a date moved by its offset.
  function clockIn(zone, date, time) {
    let moved = date;
    if (zone !== "UTC") {
      moved = new builtins.Date(time + builtins.number(zoneInfo(zone, time, "")));
      // At the ends of time the moved date is not one, and the clock is that of UTC.
      if (builtins.getTime(moved) !== builtins.getTime(moved)) moved = date;
    }
    const get = builtins.dateField;
    return {
      year: get.getUTCFullYear(moved), month: get.getUTCMonth(moved), day: get.getUTCDate(moved), weekday: get.getUTCDay(moved),
      hours: get.getUTCHours(moved), minutes: get.getUTCMinutes(moved), seconds: get.getUTCSeconds(moved), milliseconds: get.getUTCMilliseconds(moved),
    };
  }

  const ZONE_STYLES = { __proto__: null, z1: "short", z4: "long", O1: "shortOffset", O4: "longOffset", v1: "shortGeneric", v4: "longGeneric" };

  function hostZone(zone, time, style) {
    const info = zoneInfo(zone === undefined ? "" : zone, time, style);
    return builtins.slice(info, builtins.indexOf(info, "|") + 1);
  }

  // How far a zone is from Greenwich, as GMT+3 or, long, GMT+03:00, with the word and the signs of the language.
  function distance(form, offset, long) {
    const word = form.distance[0];
    const plus = form.distance[1];
    const minus = form.distance[2];
    const mark = form.distance[3];
    if (offset === 0) return word;
    const seconds = builtins.floor((offset < 0 ? -offset : offset) / 1000);
    const minutes = builtins.floor(seconds / 60) % 60;
    let text = word + (offset < 0 ? minus : plus) + digits(builtins.floor(seconds / 3600), long ? 2 : 1);
    if (long || minutes !== 0 || seconds % 60 !== 0) text += mark + digits(minutes, 2);
    if (seconds % 60 !== 0) text += mark + digits(seconds % 60, 2);
    return text;
  }

  // The name of a zone at a moment. The host names it in English, which is where the name of the language is found by.
  function zoneText(form, field, zone, time) {
    if (zone === "UTC" && field === "z1") return "UTC";
    if (zone === "UTC" && field === "z4") return form.zones[0];
    if (form.key === "en" || (form.english && field !== "z1" && field[0] !== "O")) return hostZone(zone, time, ZONE_STYLES[field]);
    if (field[0] === "z") {
      const at = builtins.indexOfIn(zoneList, hostZone(zone, time, "long"));
      const name = at === -1 ? "" : field === "z4" ? form.zones[at + 1] : form.shortZones[at];
      if (name !== "") return name;
    }
    return distance(form, builtins.number(zoneInfo(zone === undefined ? "" : zone, time, "")), field[1] === "4");
  }

  function format(date, method, locales, given) {
    if (builtins.getTime(date) !== builtins.getTime(date)) return "Invalid Date";
    if (given === null) {
      locales = checkLocales(locales);
      throw new builtins.TypeError(METHODS[method].owner + " called on null or undefined");
    }
    const parts = layout(date, method, locales, readOnce(given));
    let text = "";
    for (let i = 0; i < parts.length; i++) text += parts[i].value;
    return text;
  }

  const methods = {
    toLocaleString(locales, options) {
      return format(this, "toLocaleString", locales, options);
    },
    toLocaleDateString(locales, options) {
      return format(this, "toLocaleDateString", locales, options);
    },
    toLocaleTimeString(locales, options) {
      return format(this, "toLocaleTimeString", locales, options);
    },
  };

  return {
    toLocaleString: methods.toLocaleString,
    toLocaleDateString: methods.toLocaleDateString,
    toLocaleTimeString: methods.toLocaleTimeString,
    // The parts Intl.DateTimeFormat writes with, for the method its options pick.
    partsOf: layout,
    h24Fraction,
    written,
    localeName,
    // The name of a zone as Intl spells it, which resolvedOptions reports.
    timeZoneId(zone) {
      return zoneInfo(zone, 0, "id");
    },
  };
})
