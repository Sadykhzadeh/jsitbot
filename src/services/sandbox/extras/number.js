// Number.prototype.toLocaleString and BigInt.prototype.toLocaleString, for the
// guest. The engine has no number formatting of its own: it answered
// (1234567.891).toLocaleString() with "1234567.891" and ignored every option.
// Evaluated the first time one of them is called; see lazyMethod in guest.js.
//
// Formats the way English does (a comma between thousands, a point before the
// decimals) for the style decimal, percent and currency, with the options
// minimumIntegerDigits, minimumFractionDigits, maximumFractionDigits,
// minimumSignificantDigits, maximumSignificantDigits, roundingIncrement (in the
// standard notation), useGrouping, signDisplay and notation "compact" (with
// compactDisplay), "scientific" and "engineering",
// and for currencies currencyDisplay "symbol", "narrowSymbol", "code" and "name"
// (the name for the currencies CURRENCY_NAMES lists, the code for any other) and
// currencySign. The
// number is rounded on the digits it is written with, half away from zero by
// default, so 1.005 gives 1.01, and the roundingMode option picks another rule.
// For the style unit, the units are the ones Intl.supportedValuesOf lists for
// units and any one of them per another, in the short, narrow and long forms of
// English.
// Anything else, another language or an option that is not listed, is left to
// the engine's own method, which is the `original` it is given, together with
// the prototype it belongs to.
(function (original, owner, zoneInfo, builtins) {
  "use strict";

  const ENGLISH = /^en(-(US|GB|AU|CA|NZ|IE|IN))?$/i;
  // Node writes the numbers of English in every other region as in the United States, save the ones named
  // here: the first write them with separators, digits or symbols of their own, which are not here, and the
  // second write plain, percent, compact and scientific numbers as the United States does but units or
  // currencies their own way.
  const OTHER_REGION = /^en-([A-Z]{2}|\d{3})$/i;
  const OWN_NUMBERS = " AT BE CH CZ DD DE DK EE ES FI FR FX GE HU ID IT LT LV NL NO PL PT RO SE SI SK UA UK ZA ";
  const OWN_UNITS = " 001 150 AG AI BB BI BM BS BW BZ CC CK CM CT CX CY DG DM ER FJ FK FM GD GG GH GI GM GS GY HK IL IM IO JE JM KE KI KN KY LC LR LS MG MO MS MT MU MV MW MY NA NF NG NH NR NU PC PG PK PN PW RH RW SB SC SD SG SH SL SS SX SZ TC TK TO TT TV TZ UG VC VG VU WS ZM ZW ";

  // The symbols these languages write for a currency; a currency that is not listed is written with its code.
  // In an accounting amount a language writes the minus sign as it does in a plain one (plainAccounting), for
  // every currency or for the one named; the others put a negative amount in brackets.
  const RU_SYMBOLS = {
    AUD: "A$", BRL: "R$", CAD: "CA$", CNY: "CN¥", EUR: "€", GBP: "£", HKD: "HK$", ILS: "₪", INR: "₹", JPY: "¥",
    KRW: "₩", MXN: "MX$", NZD: "NZ$", RUB: "₽", RUR: "р.", THB: "฿", TMT: "ТМТ", TWD: "NT$", UAH: "₴", USD: "$",
    VND: "₫", XAF: "FCFA", XCD: "EC$", XCG: "Cg", XOF: "F\u202fCFA", XPF: "CFPF", XXX: "XXXX",
  };
  const UK_SYMBOLS = {
    JPY: "¥", UAH: "₴", UAK: "крб.", XAF: "FCFA", XCG: "Cg.", XOF: "F\u202fCFA", XPF: "CFPF", XXX: "¤",
  };
  const AZ_SYMBOLS = {
    AUD: "A$", AZN: "₼", BRL: "R$", CAD: "CA$", CNY: "CN¥", EUR: "€", GBP: "£", HKD: "HK$", ILS: "₪", INR: "₹",
    JPY: "JP¥", KRW: "₩", MXN: "MX$", NZD: "NZ$", THB: "฿", TWD: "NT$", USD: "US$", VND: "₫", XAF: "FCFA",
    XCD: "EC$", XCG: "Cg.", XOF: "F\u202fCFA", XPF: "CFPF", XXX: "¤",
  };
  const TR_SYMBOLS = {
    AUD: "AU$", BRL: "R$", CAD: "CA$", CNY: "CN¥", EUR: "€", GBP: "£", HKD: "HK$", ILS: "₪", INR: "₹", JPY: "¥",
    KRW: "₩", MXN: "MX$", NZD: "NZ$", THB: "฿", TRY: "₺", TWD: "NT$", USD: "$", VND: "₫", XAF: "FCFA", XCD: "EC$",
    XCG: "Cg.", XOF: "F\u202fCFA", XPF: "CFPF", XXX: "¤",
  };
  const DE_SYMBOLS = {
    ATS: "öS", AUD: "AU$", BGM: "BGK", BGO: "BGJ", BRL: "R$", CAD: "CA$", CNY: "CN¥", DEM: "DM", EUR: "€", GBP: "£",
    HKD: "HK$", ILS: "₪", INR: "₹", JPY: "¥", KRW: "₩", MXN: "MX$", NZD: "NZ$", THB: "฿", TWD: "NT$", USD: "$",
    VND: "₫", XAF: "FCFA", XCD: "EC$", XCG: "Cg.", XOF: "F\u202fCFA", XPF: "CFPF",
  };
  const FR_SYMBOLS = {
    ARS: "$AR", AUD: "$AU", BEF: "FB", BMD: "$BM", BND: "$BN", BRL: "R$", BZD: "$BZ", CAD: "$CA", CLP: "$CL",
    COP: "$CO", CYP: "£CY", EUR: "€", FJD: "$FJ", FKP: "£FK", FRF: "F", GBP: "£GB", GIP: "£GI", IEP: "£IE",
    ILP: "£IL", ILS: "₪", INR: "₹", ITL: "₤IT", KRW: "₩", LBP: "£LB", MTP: "£MT", MXN: "$MX", NAD: "$NA", NZD: "$NZ",
    RHD: "$RH", SBD: "$SB", SGD: "$SG", SRD: "$SR", TTD: "$TT", USD: "$US", UYU: "$UY", VND: "₫", WST: "$WS",
    XAF: "FCFA", XCG: "Cg.", XOF: "F\u202fCFA", XPF: "FCFP", XXX: "¤",
  };
  const ES_SYMBOLS = {
    ESP: "₧", EUR: "€", THB: "฿", USD: "US$", VND: "₫", XCG: "Cg.", XPF: "CFPF", XXX: "¤",
  };

  // The languages whose numbers are written with their own separators. Each is
  // the language alone or with its own region, the only tags Node writes the
  // same way; any other region of these languages is refused.
  const LOCAL_FORMS = {
    ru: { group: "\u00a0", percent: "\u00a0%", nan: "не\u00a0число", symbols: RU_SYMBOLS, plainAccounting: true },
    uk: { group: "\u00a0", percent: "%", nan: "NaN", symbols: UK_SYMBOLS, plainAccounting: true },
    az: { group: ".", percent: "%", nan: "NaN", symbols: AZ_SYMBOLS, plainAccounting: true },
    tr: { group: ".", percent: "%", percentFirst: true, nan: "NaN", symbols: TR_SYMBOLS, currencyFirst: true, plainAccounting: "TRY" },
    de: { group: ".", percent: "\u00a0%", nan: "NaN", symbols: DE_SYMBOLS, plainAccounting: true },
    fr: { group: "\u202f", percent: "\u00a0%", nan: "NaN", symbols: FR_SYMBOLS },
    es: { group: ".", percent: "\u00a0%", nan: "NaN", minimumGrouping: true, symbols: ES_SYMBOLS, plainAccounting: true },
  };
  // More languages, each the language alone or with its home region. A tag of one of these languages in any other region is
  // left to the engine, as before. The symbols are packed as CODE=symbol pairs and read when a currency is first written.
  const OTHER_FORMS = {
    it: { prefixed: "ITL", group: ".", decimal: ",", percent: "%", nan: "NaN", minimumGrouping: true, currencyFirst: false, plainAccounting: true, packed: "AUD=A$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;ILS=₪;NZD=NZ$;PHP=₱;THB=฿;XAF=FCFA;XCD=EC$;XCG=Cf;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    pt: { group: ".", decimal: ",", percent: "%", nan: "NaN", currencyFirst: true, alwaysGap: true, plainAccounting: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;PTE=Esc.;THB=฿;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    ja: { group: ",", decimal: ".", percent: "%", nan: "NaN", currencyFirst: true, packed: "AUD=A$;BRL=R$;CAD=CA$;CNY=元;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=￥;KRW=₩;MXN=MX$;NZD=NZ$;TWD=NT$;USD=$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg;XOF=F\u202fCFA;XPF=CFPF" },
    zh: { group: ",", decimal: ".", percent: "%", nan: "NaN", currencyFirst: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=¥;EUR=€;GBP=£;HKD=HK$;ILR=ILS;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF" },
    ko: { group: ",", decimal: ".", percent: "%", nan: "NaN", currencyFirst: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    nl: { group: ".", decimal: ",", percent: "%", nan: "NaN", currencyFirst: true, signInside: true, alwaysGap: true, packed: "AUD=AU$;BRL=R$;CAD=C$;CNY=CN¥;EUR=€;FJD=FJ$;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;SBD=SI$;THB=฿;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;ZWG=ZiG" },
    pl: { group: "\u00a0", decimal: ",", percent: "%", nan: "NaN", minimumGrouping: true, currencyFirst: false, packed: "BRL=R$;EUR=€;PLN=zł;XAF=FCFA;XCD=EC$;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    sv: { group: "\u00a0", decimal: ",", percent: "\u00a0%", nan: "NaN", minus: "\u2212", currencyFirst: false, plainAccounting: true, packed: "BBD=Bds$;BMD=BM$;BRL=BR$;BSD=BS$;BZD=BZ$;CAD=CA$;DKK=Dkr;DOP=RD$;EEK=Ekr;EGP=EG£;EUR=€;IEP=IE£;ILS=₪;ISK=Ikr;JMD=JM$;MXN=MX$;NOK=Nkr;SEK=kr;USD=US$;XAF=FCFA;XCD=EC$;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    da: { group: ".", decimal: ",", percent: "\u00a0%", nan: "NaN", currencyFirst: false, plainAccounting: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;DKK=kr.;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;THB=฿;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    cs: { group: "\u00a0", decimal: ",", percent: "\u00a0%", nan: "NaN", currencyFirst: false, plainAccounting: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;CSK=Kčs;CZK=Kč;EUR=€;GBP=£;HKD=HK$;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;TWD=NT$;USD=US$;XAF=FCFA;XCD=EC$;XCG=Cg.;XEU=ECU;XOF=F\u202fCFA;XPF=CFPF" },
    id: { group: ".", decimal: ",", percent: "%", nan: "NaN", currencyFirst: true, plainAccounting: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;HKD=HK$;IDR=Rp;ILS=₪;INR=Rs;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;THB=฿;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF" },
    vi: { group: ".", decimal: ",", percent: "%", nan: "NaN", currencyFirst: false, plainAccounting: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=¥;KRW=₩;MXN=MX$;NZD=NZ$;THB=฿;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF" },
    th: { group: ",", decimal: ".", percent: "%", nan: "NaN", currencyFirst: true, packed: "AUD=AU$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=¥;KRW=₩;MXN=MX$;NZD=NZ$;THB=฿;TWD=NT$;USD=US$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF" },
    el: { group: ".", decimal: ",", percent: "%", nan: "NaN", currencyFirst: false, plainAccounting: true, packed: "AUD=A$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;GRD=Δρχ;HKD=HK$;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;THB=฿;TWD=NT$;USD=$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    ro: { group: ".", decimal: ",", percent: "\u00a0%", nan: "NaN", currencyFirst: false, packed: "XAF=FCFA;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    hu: { group: "\u00a0", decimal: ",", percent: "%", nan: "NaN", minimumGrouping: true, currencyFirst: false, plainAccounting: true, packed: "HUF=Ft;JPY=¥;XAF=FCFA;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
    fi: { group: "\u00a0", decimal: ",", percent: "\u00a0%", nan: "epäluku", minus: "\u2212", currencyFirst: false, plainAccounting: true, packed: "EUR=€;FIM=mk;GBP=£;JPY=¥;USD=$;XAF=FCFA;XCG=Cg.;XOF=F\u202fCFA" },
    nb: { group: "\u00a0", decimal: ",", percent: "\u00a0%", nan: "NaN", minus: "\u2212", currencyFirst: false, accountingFirst: true, packed: "EUR=€;GBP=£;NOK=kr;XCG=Cg.;XOF=F\u202fCFA" },
    hi: { group: ",", decimal: ".", percent: "%", nan: "NaN", indian: true, currencyFirst: true, plainAccounting: true, packed: "AUD=A$;BRL=R$;CAD=CA$;CNY=CN¥;EUR=€;GBP=£;HKD=HK$;ILS=₪;INR=₹;JPY=JP¥;KRW=₩;MXN=MX$;NZD=NZ$;THB=฿;TWD=NT$;USD=$;VND=₫;XAF=FCFA;XCD=EC$;XCG=Cg.;XOF=F\u202fCFA;XPF=CFPF;XXX=¤" },
  };
  const OTHER_TAG = /^(?:it|it-IT|pt|pt-BR|ja|ja-JP|zh|zh-CN|ko|ko-KR|nl|nl-NL|pl|pl-PL|sv|sv-SE|da|da-DK|cs|cs-CZ|id|id-ID|vi|vi-VN|th|th-TH|el|el-GR|ro|ro-RO|hu|hu-HU|fi|fi-FI|nb|nb-NO|hi|hi-IN)$/i;

  // Turkish with its own region writes an accounting amount as a plain one for every currency.
  const TR_TR_FORM = builtins.assign({ __proto__: null }, LOCAL_FORMS.tr, { plainAccounting: true });
  const LOCAL_TAG = /^(?:ru(?:-RU)?|uk(?:-UA)?|az(?:-AZ)?|tr(?:-TR)?|de(?:-DE)?|fr(?:-FR)?|es(?:-ES)?)$/i;

  // The grammar of a language tag, as the engine reads it, with no singleton given twice.
  // Node refuses a tag that fails either check with "Invalid language tag".
  const LANGUAGE_TAG = /^(?:[a-z]{2,3}|[a-z]{5,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?(?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*(?:-[\da-wy-z](?:-[a-z\d]{2,8})+)*(?:-x(?:-[a-z\d]{1,8})+)?$/i;

  // What the checks of a language tag given as a string found, so a loop that formats with the same tag checks it once.
  // Only tags that passed are kept, and only so many.
  const checkedTags = { __proto__: null };
  let checkedCount = 0;
  function remember(table, key, value) {
    if (checkedCount < 200) {
      table[key] = value;
      checkedCount++;
    }
    return value;
  }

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
    if (typeof locales === "string") remember(checkedTags, locales, true);
    return single ? locales : tags;
  }
  const SYMBOLS = {
    XXX: "\u00a4", USD: "$", EUR: "€", GBP: "£", JPY: "¥", INR: "₹", KRW: "₩", CNY: "CN¥", CAD: "CA$", AUD: "A$",
    BRL: "R$", HKD: "HK$", ILS: "₪", MXN: "MX$", NZD: "NZ$", PHP: "₱", TWD: "NT$", VND: "₫",
    XAF: "FCFA", XCD: "EC$", XCG: "Cg.", XOF: "F\u202fCFA", XPF: "CFPF",
  };
  const NARROW_SYMBOLS = {
    XXX: "\u00a4", AFN: "؋", AMD: "֏", AOA: "Kz", ARS: "$", AUD: "$",
    AZN: "₼", BAM: "KM", BBD: "$", BDT: "৳", BMD: "$",
    BND: "$", BOB: "Bs", BRL: "R$", BSD: "$", BWP: "P",
    BZD: "$", CAD: "$", CLP: "$", CNY: "¥", COP: "$",
    CRC: "₡", CUC: "$", CUP: "$", CZK: "Kč", DKK: "kr",
    DOP: "$", EGP: "E£", EUR: "€", FJD: "$", FKP: "£",
    GBP: "£", GEL: "₾", GHS: "GH₵", GIP: "£", GNF: "FG",
    GTQ: "Q", GYD: "$", HKD: "$", HNL: "L", HRK: "kn",
    HUF: "Ft", IDR: "Rp", ILS: "₪", INR: "₹", ISK: "kr",
    JMD: "$", JPY: "¥", KGS: "\u20c0", KHR: "៛", KMF: "CF",
    KPW: "₩", KRW: "₩", KYD: "$", KZT: "₸", LAK: "₭",
    LBP: "L£", LKR: "Rs", LRD: "$", MGA: "Ar", MMK: "K",
    MNT: "₮", MUR: "Rs", MXN: "$", MYR: "RM", NAD: "$",
    NGN: "₦", NIO: "C$", NOK: "kr", NPR: "Rs", NZD: "$",
    PHP: "₱", PKR: "Rs", PLN: "zł", PYG: "₲", RON: "lei",
    RUB: "₽", RWF: "RF", SBD: "$", SEK: "kr", SGD: "$",
    SHP: "£", SRD: "$", SSP: "£", STN: "Db", SYP: "£",
    THB: "฿", TOP: "T$", TRY: "₺", TTD: "$", TWD: "$",
    UAH: "₴", USD: "$", UYU: "$", VND: "₫", XAF: "FCFA",
    XCD: "$", XCG: "Cg.", XOF: "F\u202fCFA", XPF: "CFPF", ZAR: "R",
    ZMW: "ZK",
  };
  // The names currencyDisplay "name" writes out: singular, then plural, as English writes them.
  // Each name is code|singular|plural, the plural left out when it is the singular; the table is read when a name is first asked for.
  const CURRENCY_NAME_TEXT = "ADP|Andorran peseta|Andorran pesetas;AED|UAE dirham|UAE dirhams;AFA|Afghan afghani (1927–2002)|Afghan afghanis (1927–2002);AFN|Afghan Afghani|Afghan Afghanis;ALK|Albanian lek (1946–1965)|Albanian lekë (1946–1965);ALL|Albanian lek|Albanian lekë;AMD|Armenian dram|Armenian drams;ANG|Netherlands Antillean guilder|Netherlands Antillean guilders;AOA|Angolan kwanza|Angolan kwanzas;AOK|Angolan kwanza (1977–1991)|Angolan kwanzas (1977–1991);AON|Angolan new kwanza (1990–2000)|Angolan new kwanzas (1990–2000);AOR|Angolan readjusted kwanza (1995–1999)|Angolan readjusted kwanzas (1995–1999);ARA|Argentine austral|Argentine australs;ARL|Argentine peso ley (1970–1983)|Argentine pesos ley (1970–1983);ARM|Argentine peso (1881–1970)|Argentine pesos (1881–1970);ARP|Argentine peso (1983–1985)|Argentine pesos (1983–1985);ARS|Argentine peso|Argentine pesos;ATS|Austrian schilling|Austrian schillings;AUD|Australian dollar|Australian dollars;AWG|Aruban florin;AZM|Azerbaijani manat (1993–2006)|Azerbaijani manats (1993–2006);AZN|Azerbaijani manat|Azerbaijani manats;BAD|Bosnia-Herzegovina dinar (1992–1994)|Bosnia-Herzegovina dinars (1992–1994);BAM|Bosnia-Herzegovina convertible mark|Bosnia-Herzegovina convertible marks;BAN|Bosnia-Herzegovina new dinar (1994–1997)|Bosnia-Herzegovina new dinars (1994–1997);BBD|Barbadian dollar|Barbadian dollars;BDT|Bangladeshi taka|Bangladeshi takas;BEC|Belgian franc (convertible)|Belgian francs (convertible);BEF|Belgian franc|Belgian francs;BEL|Belgian franc (financial)|Belgian francs (financial);BGL|Bulgarian hard lev|Bulgarian hard leva;BGM|Bulgarian socialist lev|Bulgarian socialist leva;BGN|Bulgarian lev|Bulgarian leva;BGO|Bulgarian lev (1879–1952)|Bulgarian leva (1879–1952);BHD|Bahraini dinar|Bahraini dinars;BIF|Burundian franc|Burundian francs;BMD|Bermudan dollar|Bermudan dollars;BND|Brunei dollar|Brunei dollars;BOB|Bolivian boliviano|Bolivian bolivianos;BOL|Bolivian boliviano (1863–1963)|Bolivian bolivianos (1863–1963);BOP|Bolivian peso|Bolivian pesos;BOV|Bolivian mvdol|Bolivian mvdols;BRB|Brazilian new cruzeiro (1967–1986)|Brazilian new cruzeiros (1967–1986);BRC|Brazilian cruzado (1986–1989)|Brazilian cruzados (1986–1989);BRE|Brazilian cruzeiro (1990–1993)|Brazilian cruzeiros (1990–1993);BRL|Brazilian real|Brazilian reals;BRN|Brazilian new cruzado (1989–1990)|Brazilian new cruzados (1989–1990);BRR|Brazilian cruzeiro (1993–1994)|Brazilian cruzeiros (1993–1994);BRZ|Brazilian cruzeiro (1942–1967)|Brazilian cruzeiros (1942–1967);BSD|Bahamian dollar|Bahamian dollars;BTN|Bhutanese ngultrum|Bhutanese ngultrums;BUK|Burmese kyat|Burmese kyats;BWP|Botswanan pula|Botswanan pulas;BYB|Belarusian ruble (1994–1999)|Belarusian rubles (1994–1999);BYN|Belarusian ruble|Belarusian rubles;BYR|Belarusian ruble (2000–2016)|Belarusian rubles (2000–2016);BZD|Belize dollar|Belize dollars;CAD|Canadian dollar|Canadian dollars;CDF|Congolese franc|Congolese francs;CHE|WIR euro|WIR euros;CHF|Swiss franc|Swiss francs;CHW|WIR franc|WIR francs;CLE|Chilean escudo|Chilean escudos;CLF|Chilean unit of account (UF)|Chilean units of account (UF);CLP|Chilean peso|Chilean pesos;CNH|Chinese yuan (offshore);CNX|Chinese People’s Bank dollar|Chinese People’s Bank dollars;CNY|Chinese yuan;COP|Colombian peso|Colombian pesos;COU|Colombian real value unit|Colombian real value units;CRC|Costa Rican colón|Costa Rican colóns;CSD|Serbian dinar (2002–2006)|Serbian dinars (2002–2006);CSK|Czechoslovak hard koruna|Czechoslovak hard korunas;CUC|Cuban convertible peso|Cuban convertible pesos;CUP|Cuban peso|Cuban pesos;CVE|Cape Verdean escudo|Cape Verdean escudos;CYP|Cypriot pound|Cypriot pounds;CZK|Czech koruna|Czech korunas;DDM|East German mark|East German marks;DEM|German mark|German marks;DJF|Djiboutian franc|Djiboutian francs;DKK|Danish krone|Danish kroner;DOP|Dominican peso|Dominican pesos;DZD|Algerian dinar|Algerian dinars;ECS|Ecuadorian sucre|Ecuadorian sucres;ECV|Ecuadorian unit of constant value|Ecuadorian units of constant value;EEK|Estonian kroon|Estonian kroons;EGP|Egyptian pound|Egyptian pounds;ERN|Eritrean nakfa|Eritrean nakfas;ESA|Spanish peseta (A account)|Spanish pesetas (A account);ESB|Spanish peseta (convertible account)|Spanish pesetas (convertible account);ESP|Spanish peseta|Spanish pesetas;ETB|Ethiopian birr|Ethiopian birrs;EUR|euro|euros;FIM|Finnish markka|Finnish markkas;FJD|Fijian dollar|Fijian dollars;FKP|Falkland Islands pound|Falkland Islands pounds;FRF|French franc|French francs;GBP|British pound|British pounds;GEK|Georgian kupon larit|Georgian kupon larits;GEL|Georgian lari|Georgian laris;GHC|Ghanaian cedi (1979–2007)|Ghanaian cedis (1979–2007);GHS|Ghanaian cedi|Ghanaian cedis;GIP|Gibraltar pound|Gibraltar pounds;GMD|Gambian dalasi|Gambian dalasis;GNF|Guinean franc|Guinean francs;GNS|Guinean syli|Guinean sylis;GQE|Equatorial Guinean ekwele;GRD|Greek drachma|Greek drachmas;GTQ|Guatemalan quetzal|Guatemalan quetzals;GWE|Portuguese Guinea escudo|Portuguese Guinea escudos;GWP|Guinea-Bissau peso|Guinea-Bissau pesos;GYD|Guyanaese dollar|Guyanaese dollars;HKD|Hong Kong dollar|Hong Kong dollars;HNL|Honduran lempira|Honduran lempiras;HRD|Croatian dinar|Croatian dinars;HRK|Croatian kuna|Croatian kunas;HTG|Haitian gourde|Haitian gourdes;HUF|Hungarian forint|Hungarian forints;IDR|Indonesian rupiah|Indonesian rupiahs;IEP|Irish pound|Irish pounds;ILP|Israeli pound|Israeli pounds;ILR|Israeli shekel (1980–1985)|Israeli shekels (1980–1985);ILS|Israeli new shekel|Israeli new shekels;INR|Indian rupee|Indian rupees;IQD|Iraqi dinar|Iraqi dinars;IRR|Iranian rial|Iranian rials;ISJ|Icelandic króna (1918–1981)|Icelandic krónur (1918–1981);ISK|Icelandic króna|Icelandic krónur;ITL|Italian lira|Italian liras;JMD|Jamaican dollar|Jamaican dollars;JOD|Jordanian dinar|Jordanian dinars;JPY|Japanese yen;KES|Kenyan shilling|Kenyan shillings;KGS|Kyrgyz som|Kyrgyz soms;KHR|Cambodian riel|Cambodian riels;KMF|Comorian franc|Comorian francs;KPW|North Korean won;KRH|South Korean hwan (1953–1962);KRO|South Korean won (1945–1953);KRW|South Korean won;KWD|Kuwaiti dinar|Kuwaiti dinars;KYD|Cayman Islands dollar|Cayman Islands dollars;KZT|Kazakhstani tenge|Kazakhstani tenges;LAK|Laotian kip|Laotian kips;LBP|Lebanese pound|Lebanese pounds;LKR|Sri Lankan rupee|Sri Lankan rupees;LRD|Liberian dollar|Liberian dollars;LSL|Lesotho loti|Lesotho lotis;LTL|Lithuanian litas|Lithuanian litai;LTT|Lithuanian talonas|Lithuanian talonases;LUC|Luxembourgian convertible franc|Luxembourgian convertible francs;LUF|Luxembourgian franc|Luxembourgian francs;LUL|Luxembourg financial franc|Luxembourg financial francs;LVL|Latvian lats|Latvian lati;LVR|Latvian ruble|Latvian rubles;LYD|Libyan dinar|Libyan dinars;MAD|Moroccan dirham|Moroccan dirhams;MAF|Moroccan franc|Moroccan francs;MCF|Monegasque franc|Monegasque francs;MDC|Moldovan cupon;MDL|Moldovan leu|Moldovan lei;MGA|Malagasy ariary|Malagasy ariaries;MGF|Malagasy franc|Malagasy francs;MKD|Macedonian denar|Macedonian denari;MKN|Macedonian denar (1992–1993)|Macedonian denari (1992–1993);MLF|Malian franc|Malian francs;MMK|Myanmar kyat|Myanmar kyats;MNT|Mongolian tugrik|Mongolian tugriks;MOP|Macanese pataca|Macanese patacas;MRO|Mauritanian ouguiya (1973–2017)|Mauritanian ouguiyas (1973–2017);MRU|Mauritanian ouguiya|Mauritanian ouguiyas;MTL|Maltese lira;MTP|Maltese pound|Maltese pounds;MUR|Mauritian rupee|Mauritian rupees;MVP|Maldivian rupee (1947–1981)|Maldivian rupees (1947–1981);MVR|Maldivian rufiyaa|Maldivian rufiyaas;MWK|Malawian kwacha|Malawian kwachas;MXN|Mexican peso|Mexican pesos;MXP|Mexican silver peso (1861–1992)|Mexican silver pesos (1861–1992);MXV|Mexican investment unit|Mexican investment units;MYR|Malaysian ringgit|Malaysian ringgits;MZE|Mozambican escudo|Mozambican escudos;MZM|Mozambican metical (1980–2006)|Mozambican meticals (1980–2006);MZN|Mozambican metical|Mozambican meticals;NAD|Namibian dollar|Namibian dollars;NGN|Nigerian naira|Nigerian nairas;NIC|Nicaraguan córdoba (1988–1991)|Nicaraguan córdobas (1988–1991);NIO|Nicaraguan córdoba|Nicaraguan córdobas;NLG|Dutch guilder|Dutch guilders;NOK|Norwegian krone|Norwegian kroner;NPR|Nepalese rupee|Nepalese rupees;NZD|New Zealand dollar|New Zealand dollars;OMR|Omani rial|Omani rials;PAB|Panamanian balboa|Panamanian balboas;PEI|Peruvian inti|Peruvian intis;PEN|Peruvian sol|Peruvian soles;PES|Peruvian sol (1863–1965)|Peruvian soles (1863–1965);PGK|Papua New Guinean kina;PHP|Philippine peso|Philippine pesos;PKR|Pakistani rupee|Pakistani rupees;PLN|Polish zloty|Polish zlotys;PLZ|Polish zloty (PLZ)|Polish zlotys (PLZ);PTE|Portuguese escudo|Portuguese escudos;PYG|Paraguayan guarani|Paraguayan guaranis;QAR|Qatari riyal|Qatari riyals;RHD|Rhodesian dollar|Rhodesian dollars;ROL|Romanian leu (1952–2006)|Romanian Lei (1952–2006);RON|Romanian leu|Romanian lei;RSD|Serbian dinar|Serbian dinars;RUB|Russian ruble|Russian rubles;RUR|Russian ruble (1991–1998)|Russian rubles (1991–1998);RWF|Rwandan franc|Rwandan francs;SAR|Saudi riyal|Saudi riyals;SBD|Solomon Islands dollar|Solomon Islands dollars;SCR|Seychellois rupee|Seychellois rupees;SDD|Sudanese dinar (1992–2007)|Sudanese dinars (1992–2007);SDG|Sudanese pound|Sudanese pounds;SDP|Sudanese pound (1957–1998)|Sudanese pounds (1957–1998);SEK|Swedish krona|Swedish kronor;SGD|Singapore dollar|Singapore dollars;SHP|St. Helena pound|St. Helena pounds;SIT|Slovenian tolar|Slovenian tolars;SKK|Slovak koruna|Slovak korunas;SLE|Sierra Leonean leone|Sierra Leonean leones;SLL|Sierra Leonean leone (1964—2022)|Sierra Leonean leones (1964—2022);SOS|Somali shilling|Somali shillings;SRD|Surinamese dollar|Surinamese dollars;SRG|Surinamese guilder|Surinamese guilders;SSP|South Sudanese pound|South Sudanese pounds;STD|São Tomé & Príncipe dobra (1977–2017)|São Tomé & Príncipe dobras (1977–2017);STN|São Tomé & Príncipe dobra|São Tomé & Príncipe dobras;SUR|Soviet rouble|Soviet roubles;SVC|Salvadoran colón|Salvadoran colones;SYP|Syrian pound|Syrian pounds;SZL|Swazi lilangeni|Swazi emalangeni;THB|Thai baht;TJR|Tajikistani ruble|Tajikistani rubles;TJS|Tajikistani somoni|Tajikistani somonis;TMM|Turkmenistani manat (1993–2009);TMT|Turkmenistani manat;TND|Tunisian dinar|Tunisian dinars;TOP|Tongan paʻanga;TPE|Timorese escudo|Timorese escudos;TRL|Turkish lira (1922–2005)|Turkish Lira (1922–2005);TRY|Turkish lira|Turkish Lira;TTD|Trinidad & Tobago dollar|Trinidad & Tobago dollars;TWD|New Taiwan dollar|New Taiwan dollars;TZS|Tanzanian shilling|Tanzanian shillings;UAH|Ukrainian hryvnia|Ukrainian hryvnias;UAK|Ukrainian karbovanets|Ukrainian karbovantsiv;UGS|Ugandan shilling (1966–1987)|Ugandan shillings (1966–1987);UGX|Ugandan shilling|Ugandan shillings;USD|US dollar|US dollars;USN|US dollar (next day)|US dollars (next day);USS|US dollar (same day)|US dollars (same day);UYI|Uruguayan peso (indexed units)|Uruguayan pesos (indexed units);UYP|Uruguayan peso (1975–1993)|Uruguayan pesos (1975–1993);UYU|Uruguayan peso|Uruguayan pesos;UYW|Uruguayan nominal wage index unit|Uruguayan nominal wage index units;UZS|Uzbekistani som;VEB|Venezuelan bolívar (1871–2008)|Venezuelan bolívars (1871–2008);VED|Bolívar Soberano|Bolívar Soberanos;VEF|Venezuelan bolívar (2008–2018)|Venezuelan bolívars (2008–2018);VES|Venezuelan bolívar|Venezuelan bolívars;VND|Vietnamese dong;VNN|Vietnamese dong (1978–1985);VUV|Vanuatu vatu|Vanuatu vatus;WST|Samoan tala;XAF|Central African CFA franc|Central African CFA francs;XAG|troy ounce of silver|troy ounces of silver;XAU|troy ounce of gold|troy ounces of gold;XBA|European composite unit|European composite units;XBB|European monetary unit|European monetary units;XBC|European unit of account (XBC)|European units of account (XBC);XBD|European unit of account (XBD)|European units of account (XBD);XCD|East Caribbean dollar|East Caribbean dollars;XCG|Caribbean guilder|Caribbean guilders;XDR|special drawing rights;XEU|European currency unit|European currency units;XFO|French gold franc|French gold francs;XFU|French UIC-franc|French UIC-francs;XOF|West African CFA franc|West African CFA francs;XPD|troy ounce of palladium|troy ounces of palladium;XPF|CFP franc|CFP francs;XPT|troy ounce of platinum|troy ounces of platinum;XRE|RINET Funds unit|RINET Funds units;XSU|Sucre|Sucres;XTS|Testing Currency unit|Testing Currency units;XUA|ADB unit of account|ADB units of account;XXX|(unknown unit of currency)|(unknown currency);YDD|Yemeni dinar|Yemeni dinars;YER|Yemeni rial|Yemeni rials;YUD|Yugoslavian hard dinar (1966–1990)|Yugoslavian hard dinars (1966–1990);YUM|Yugoslavian new dinar (1994–2002)|Yugoslavian new dinars (1994–2002);YUN|Yugoslavian convertible dinar (1990–1992)|Yugoslavian convertible dinars (1990–1992);YUR|Yugoslavian reformed dinar (1992–1993)|Yugoslavian reformed dinars (1992–1993);ZAL|South African rand (financial)|South African rands (financial);ZAR|South African rand;ZMK|Zambian kwacha (1968–2012)|Zambian kwachas (1968–2012);ZMW|Zambian kwacha|Zambian kwachas;ZRN|Zairean new zaire (1993–1998)|Zairean new zaires (1993–1998);ZRZ|Zairean zaire (1971–1993)|Zairean zaires (1971–1993);ZWD|Zimbabwean dollar (1980–2008)|Zimbabwean dollars (1980–2008);ZWG|Zimbabwean gold;ZWL|Zimbabwean dollar (2009–2024)|Zimbabwean dollars (2009–2024);ZWR|Zimbabwean dollar (2008)|Zimbabwean dollars (2008)";
  // The names en-GB writes differently.
  const CURRENCY_NAME_TEXT_GB = "AFN|Afghan afghani|Afghan afghanis;BMD|Bermudian dollar|Bermudian dollars;BYB|Belarusian new rouble (1994–1999)|Belarusian new roubles (1994–1999);BYN|Belarusian rouble|Belarusian roubles;BYR|Belarusian rouble (2000–2016)|Belarusian roubles (2000–2016);ETB|Ethiopian birr;LSL|Lesotho loti|Lesotho maloti;LVR|Latvian rouble|Latvian roubles;MGA|Malagasy ariary;MVR|Maldivian rufiyaa;RUB|Russian rouble|Russian roubles;RUR|Russian rouble (1991–1998)|Russian roubles (1991–1998);SHP|St Helena pound|St Helena pounds;TJR|Tajikistani rouble|Tajikistani roubles;VUV|Vanuatu vatu";
  const NAME_TABLES = { __proto__: null };
  function currencyNames(british, code) {
    const key = british ? "gb" : "en";
    if (NAME_TABLES[key] === undefined) {
      const table = { __proto__: null };
      const entries = builtins.split(british ? CURRENCY_NAME_TEXT_GB : CURRENCY_NAME_TEXT, ";");
      for (let i = 0; i < entries.length; i++) {
        const fields = builtins.split(entries[i], "|");
        table[fields[0]] = [fields[1], fields.length > 2 ? fields[2] : fields[1]];
      }
      NAME_TABLES[key] = table;
    }
    return NAME_TABLES[key][code];
  }
  // What en-GB writes differently after the number in the units that differ, in the order of UNITS.
  const UNITS_GB = {
    "centimeter": [" cm"," cm","cm"," centimetre"," centimetres"],
    "fahrenheit": ["°F","°F","°F"," degree Fahrenheit"," degrees Fahrenheit"],
    "fluid-ounce": [" US fl oz"," US fl oz","US fl oz"," US fluid ounce"," US fluid ounces"],
    "gallon": [" US gal"," US gal","USgal"," US gallon"," US gallons"],
    "hour": [" hr"," hrs","h"," hour"," hours"],
    "kilometer": [" km"," km","km"," kilometre"," kilometres"],
    "liter": [" l"," l","l"," litre"," litres"],
    "meter": [" m"," m","m"," metre"," metres"],
    "mile-scandinavian": [" smi"," smi","smi"," Scandinavian mile"," Scandinavian miles"],
    "milliliter": [" ml"," ml","ml"," millilitre"," millilitres"],
    "millimeter": [" mm"," mm","mm"," millimetre"," millimetres"],
    "minute": [" min"," mins","m"," minute"," minutes"],
    "percent": ["%","%","%"," per cent"," per cent"],
    "pound": [" lb"," lb","lb"," pound"," pounds"],
    "second": [" sec"," secs","s"," second"," seconds"],
    "stone": [" st"," st","st"," stone"," stone"],
    "kilometer-per-hour": [" km/h"," km/h","km/h"," kilometre per hour"," kilometres per hour"],
    "meter-per-second": [" m/s"," m/s","m/s"," metre per second"," metres per second"],
  };
  // en-NZ and en-IE write their units as en-GB does; en-AU and en-CA differ from it in these.
  const UNITS_AU = builtins.assign({ __proto__: null }, UNITS_GB, {
    "gallon": [" gal US", " gal US", " gal US", " US gallon", " US gallons"],
    "liter": [" L", " L", "L", " litre", " litres"],
    "milliliter": [" mL", " mL", "mL", " millilitre", " millilitres"],
    "kilometer-per-hour": [" km/h", " km/h", " km/h", " kilometre per hour", " kilometres per hour"],
    "meter-per-second": [" m/s.", " m/s.", "m/s", " metre per second", " metres per second"],
  });
  const UNITS_CA = builtins.assign({ __proto__: null }, UNITS_GB, {
    "bit": [" bit", " bits", "bit", " bit", " bits", "bits"],
    "byte": [" byte", " bytes", "B", " byte", " bytes"],
    "celsius": [" °C", " °C", "°", " degree Celsius", " degrees Celsius"],
    "fahrenheit": [" °F", " °F", "°F", " degree Fahrenheit", " degrees Fahrenheit"],
    "liter": [" L", " L", "L", " litre", " litres"],
    "microsecond": [" μsec", " μsecs", "μs", " microsecond", " microseconds"],
    "milliliter": [" mL", " mL", "mL", " millilitre", " millilitres"],
    "millisecond": [" millisec", " millisecs", "ms", " millisecond", " milliseconds"],
    "minute": [" min", " mins", "min", " minute", " minutes"],
    "month": [" mo", " mos", "m", " month", " months"],
    "nanosecond": [" nanosec", " nanosecs", "ns", " nanosecond", " nanoseconds"],
    "percent": ["%", "%", "%", " percent", " percent"],
  });
  // The symbols en-GB writes differently from en-US, and the short compact suffixes it writes in lower case.
  const SYMBOLS_GB = { USD: "US$", JPY: "JP\u00a5" };
  const COMPACT_GB = { K: "k", M: "m", B: "bn", T: "tn" };
  // The currencies whose amounts have no minor unit, and the three-digit ones, as Node's ICU data has them.
  const WHOLE_CURRENCIES = ["ADP", "AFN", "ALL", "BIF", "BYR", "CLP", "COP", "DJF", "ESP", "GNF", "HUF", "IDR", "IQD", "IRR", "ISK", "ITL", "JPY", "KMF", "KPW", "KRW", "LAK", "LBP", "LUF", "MGA", "MGF", "MMK", "MRO", "PKR", "PYG", "RWF", "SLL", "SOS", "STD", "SYP", "TMM", "TRL", "UGX", "UYI", "VND", "VUV", "XAF", "XOF", "XPF", "YER", "ZMK", "ZWD"];
  const THREE_DIGIT_CURRENCIES = ["BHD", "JOD", "KWD", "LYD", "OMR", "TND"];
  const FOUR_DIGIT_CURRENCIES = ["CLF", "UYW"];
  // What follows the number in each unit: the short form for one and for more,
  // the narrow form, and the long form for one and for more. A sixth entry is the
  // narrow form for more than one, where it differs.
  const UNITS = {
    "acre": [" ac", " ac", "ac", " acre", " acres"],
    "bit": [" bit", " bit", "bit", " bit", " bits"],
    "byte": [" byte", " byte", "B", " byte", " bytes"],
    "celsius": ["°C", "°C", "°C", " degree Celsius", " degrees Celsius"],
    "centimeter": [" cm", " cm", "cm", " centimeter", " centimeters"],
    "day": [" day", " days", "d", " day", " days"],
    "degree": [" deg", " deg", "°", " degree", " degrees"],
    "fahrenheit": ["°F", "°F", "°", " degree Fahrenheit", " degrees Fahrenheit"],
    "fluid-ounce": [" fl oz", " fl oz", "fl oz", " fluid ounce", " fluid ounces"],
    "foot": [" ft", " ft", "′", " foot", " feet"],
    "gallon": [" gal", " gal", "gal", " gallon", " gallons"],
    "gigabit": [" Gb", " Gb", "Gb", " gigabit", " gigabits"],
    "gigabyte": [" GB", " GB", "GB", " gigabyte", " gigabytes"],
    "gram": [" g", " g", "g", " gram", " grams"],
    "hectare": [" ha", " ha", "ha", " hectare", " hectares"],
    "hour": [" hr", " hr", "h", " hour", " hours"],
    "inch": [" in", " in", "″", " inch", " inches"],
    "kilobit": [" kb", " kb", "kb", " kilobit", " kilobits"],
    "kilobyte": [" kB", " kB", "kB", " kilobyte", " kilobytes"],
    "kilogram": [" kg", " kg", "kg", " kilogram", " kilograms"],
    "kilometer": [" km", " km", "km", " kilometer", " kilometers"],
    "liter": [" L", " L", "L", " liter", " liters"],
    "megabit": [" Mb", " Mb", "Mb", " megabit", " megabits"],
    "megabyte": [" MB", " MB", "MB", " megabyte", " megabytes"],
    "meter": [" m", " m", "m", " meter", " meters"],
    "microsecond": [" μs", " μs", "μs", " microsecond", " microseconds"],
    "mile": [" mi", " mi", "mi", " mile", " miles"],
    "mile-scandinavian": [" smi", " smi", "smi", " mile-scandinavian", " miles-scandinavian"],
    "milliliter": [" mL", " mL", "mL", " milliliter", " milliliters"],
    "millimeter": [" mm", " mm", "mm", " millimeter", " millimeters"],
    "millisecond": [" ms", " ms", "ms", " millisecond", " milliseconds"],
    "minute": [" min", " min", "m", " minute", " minutes"],
    "month": [" mth", " mths", "m", " month", " months"],
    "nanosecond": [" ns", " ns", "ns", " nanosecond", " nanoseconds"],
    "ounce": [" oz", " oz", "oz", " ounce", " ounces"],
    "percent": ["%", "%", "%", " percent", " percent"],
    "petabyte": [" PB", " PB", "PB", " petabyte", " petabytes"],
    "pound": [" lb", " lb", "#", " pound", " pounds"],
    "second": [" sec", " sec", "s", " second", " seconds"],
    "stone": [" st", " st", "st", " stone", " stones"],
    "terabit": [" Tb", " Tb", "Tb", " terabit", " terabits"],
    "terabyte": [" TB", " TB", "TB", " terabyte", " terabytes"],
    "week": [" wk", " wks", "w", " week", " weeks"],
    "yard": [" yd", " yd", "yd", " yard", " yards"],
    "year": [" yr", " yrs", "y", " year", " years"],
    "kilometer-per-hour": [" km/h", " km/h", "km/h", " kilometer per hour", " kilometers per hour"],
    "mile-per-hour": [" mph", " mph", "mph", " mile per hour", " miles per hour"],
    "meter-per-second": [" m/s", " m/s", "m/s", " meter per second", " meters per second"],
  };
  const UNIT_DISPLAYS = ["short", "narrow", "long"];
  // A unit that is one unit per another writes the second after a slash, in its narrow form. These are the
  // ones written otherwise, in the short and in the narrow style, by each kind of English.
  const PER_US = {
    short: { __proto__: null, "byte": "byte", "degree": "deg", "fahrenheit": "°F", "foot": "ft", "gallon": "gal US", "inch": "in", "minute": "min", "pound": "lb" },
    narrow: { __proto__: null, "foot": "ft", "inch": "in", "minute": "min", "pound": "lb" },
  };
  const PER_GB = {
    short: { __proto__: null, "byte": "byte", "degree": "deg", "foot": "ft", "gallon": "US gal", "inch": "in", "minute": "min" },
    narrow: { __proto__: null, "foot": "ft", "inch": "in", "minute": "min" },
  };
  const PER_AU = {
    short: { __proto__: null, "byte": "byte", "degree": "deg", "foot": "ft", "inch": "in", "minute": "min" },
    narrow: { __proto__: null, "foot": "ft", "gallon": "USgal", "inch": "in", "minute": "min" },
  };
  const PER_CA = {
    short: {
      __proto__: null, "byte": "byte", "celsius": "°C", "degree": "deg", "foot": "ft", "gallon": "US gal", "hour": "hr", "inch": "in",
      "microsecond": "μsec", "millisecond": "millisec", "month": "mo", "nanosecond": "nanosec", "second": "sec", "week": "wk", "year": "yr",
    },
    narrow: { __proto__: null, "foot": "ft", "hour": "hr", "inch": "in", "month": "mo", "second": "sec", "week": "wk", "year": "yr" },
  };
  const DIALECT_US = { forms: UNITS, per: PER_US, mpg: " mpg" };
  const DIALECT_GB = { forms: UNITS_GB, per: PER_GB, mpg: " mpg US" };
  const DIALECT_AU = { forms: UNITS_AU, per: PER_AU, mpg: " mpg US" };
  const DIALECT_CA = { forms: UNITS_CA, per: PER_CA, mpg: " mpg US" };
  // The values an option of a number format takes, as Node 26 reads them. Any other
  // value is refused, whatever the locale, and a currency is a code of three letters.
  const OPTION_VALUES = {
    localeMatcher: ["lookup", "best fit"],
    style: ["decimal", "percent", "currency", "unit"],
    currencyDisplay: ["code", "symbol", "narrowSymbol", "name"],
    currencySign: ["standard", "accounting"],
    unitDisplay: UNIT_DISPLAYS,
    notation: ["standard", "scientific", "engineering", "compact"],
    compactDisplay: ["short", "long"],
    signDisplay: ["auto", "never", "always", "exceptZero", "negative"],
    roundingMode: ["ceil", "floor", "expand", "trunc", "halfCeil", "halfFloor", "halfExpand", "halfTrunc", "halfEven"],
    trailingZeroDisplay: ["auto", "stripIfInteger"],
    roundingPriority: ["auto", "morePrecision", "lessPrecision"],
  };
  // The steps roundingIncrement takes: 1, and 1, 2, 2.5 or 5 times a power of ten, up to 5000.
  const INCREMENTS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  // Every option the formats read. A call copies them once, so a getter on the
  // options is called once, as Node calls it, and every read sees the same value.
  const OPTION_NAMES = [
    "localeMatcher", "numberingSystem", "style", "currency", "currencyDisplay", "currencySign", "unit", "unitDisplay", "notation",
    "minimumIntegerDigits", "minimumFractionDigits", "maximumFractionDigits", "minimumSignificantDigits", "maximumSignificantDigits",
    "roundingIncrement", "roundingMode", "roundingPriority", "trailingZeroDisplay", "compactDisplay", "useGrouping", "signDisplay",
  ];
  const SHORT_UNITS = ["", "K", "M", "B", "T"];
  const LONG_UNITS = ["", " thousand", " million", " billion", " trillion"];

  function digitsOption(options, name, fallback, lowest, highest) {
    const given = options[name];
    if (given === undefined) return fallback;
    const number = builtins.number(given);
    if (!(number >= lowest && number <= highest)) throw new builtins.RangeError(name + " value is out of range.");
    return builtins.floor(number);
  }

  // One more at the last digit of a string of digits.
  function increment(digits) {
    let i = digits.length - 1;
    while (i >= 0 && digits[i] === "9") i--;
    if (i < 0) return "1" + builtins.repeat("0", digits.length);
    return builtins.slice(digits, 0, i) + builtins.fromCharCode(builtins.charCodeAt(digits, i) + 1) + builtins.repeat("0", digits.length - 1 - i);
  }

  // The digits of a non-negative finite number as it is written, moved
  // `shift` places to the left.
  function split(value, shift) {
    const parts = builtins.split(builtins.string(value), "e");
    const written = builtins.split(parts[0], ".");
    const whole = written[0];
    let digits = whole + (written.length > 1 ? written[1] : "");
    let point = whole.length + (parts.length > 1 ? builtins.number(parts[1]) || 0 : 0) + shift;

    if (point < 0) {
      digits = builtins.repeat("0", -point) + digits;
      point = 0;
    } else if (point > digits.length) {
      digits += builtins.repeat("0", point - digits.length);
    }
    return { whole: builtins.slice(digits, 0, point), fraction: builtins.slice(digits, point) };
  }

  // Whether the digits kept by a rounding step take one more, given the digits it
  // drops, for the rounding mode the options name and a number that is negative or not.
  function roundingRule(mode, negative) {
    return function (kept, dropped) {
      const first = dropped[0];
      const beyondHalf = builtins.test(/[1-9]/, builtins.slice(dropped, 1));
      const above = first > "5" || (first === "5" && beyondHalf);
      const half = first === "5" && !beyondHalf;
      const any = builtins.test(/[1-9]/, dropped);
      const odd = builtins.number(builtins.slice(kept, -1)) % 2 === 1;
      switch (mode) {
        case "ceil":
          return any && !negative;
        case "floor":
          return any && negative;
        case "expand":
          return any;
        case "trunc":
          return false;
        case "halfCeil":
          return above || (half && !negative);
        case "halfFloor":
          return above || (half && negative);
        case "halfTrunc":
          return above;
        case "halfEven":
          return above || (half && odd);
        default:
          return first >= "5";
      }
    };
  }

  // Keeps `places` digits after the point, rounding by `rule` on the digits; a
  // negative number of places rounds to tens, hundreds and so on.
  function roundAt(parts, places, rule) {
    if (places >= parts.fraction.length) return parts;

    const all = parts.whole + parts.fraction;
    const cut = parts.whole.length + places;
    let kept = cut > 0 ? builtins.slice(all, 0, cut) : "";
    const dropped = cut >= 0 ? builtins.slice(all, cut) : builtins.repeat("0", -cut) + all;
    if (rule(kept, dropped)) kept = increment(kept);
    if (kept === "") kept = "0";

    if (places >= 0) {
      kept = builtins.repeat("0", builtins.max(0, places + 1 - kept.length)) + kept;
      return { whole: builtins.slice(kept, 0, kept.length - places), fraction: builtins.slice(kept, kept.length - places) };
    }
    return { whole: kept === "0" ? "0" : kept + builtins.repeat("0", -places), fraction: "" };
  }

  // How many digits a number is written with, not counting the zeros in front.
  function significant(parts) {
    const whole = builtins.replace(parts.whole, /^0+/, "");
    return whole === "" ? builtins.replace(parts.fraction, /^0+/, "").length : whole.length + parts.fraction.length;
  }

  // Rounds to at most `maximum` significant digits and writes at least `minimum`.
  function roundSignificant(parts, minimum, maximum, rule) {
    const whole = builtins.replace(parts.whole, /^0+/, "");
    let places;
    if (whole !== "") {
      places = maximum - whole.length;
    } else {
      const zeros = parts.fraction.length - builtins.replace(parts.fraction, /^0+/, "").length;
      places = zeros === parts.fraction.length ? 0 : zeros + maximum;
    }

    const rounded = roundAt(parts, places, rule);
    let fraction = rounded.fraction;
    let count = significant(rounded);
    if (count === 0) {
      count = 1;
      if (minimum > 1) fraction = builtins.repeat("0", minimum - 1);
    } else {
      while (count > minimum && fraction[fraction.length - 1] === "0") {
        fraction = builtins.slice(fraction, 0, -1);
        count--;
      }
      if (count < minimum) fraction += builtins.repeat("0", minimum - count);
    }
    return { whole: rounded.whole, fraction };
  }

  // The fraction digits a format is given, or the defaults of its style for the ones it is not.
  function fractionDigits(options, defaultMin, defaultMax) {
    // Significant digits that decide the rounding leave the fraction digits unread, so they are not held to their range.
    if (significantDecides(options)) return { minimum: defaultMin, maximum: defaultMax, given: options.minimumFractionDigits !== undefined || options.maximumFractionDigits !== undefined };
    let minimum = digitsOption(options, "minimumFractionDigits", undefined, 0, 100);
    let maximum = digitsOption(options, "maximumFractionDigits", undefined, 0, 100);
    if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
      throw new builtins.RangeError("maximumFractionDigits value is out of range.");
    }
    const given = minimum !== undefined || maximum !== undefined;
    if (minimum === undefined) minimum = maximum === undefined ? defaultMin : builtins.min(defaultMin, maximum);
    if (maximum === undefined) maximum = builtins.max(defaultMax, minimum);
    return { minimum, maximum, given };
  }

  function significantDecides(options) {
    return (options.minimumSignificantDigits !== undefined || options.maximumSignificantDigits !== undefined) && (options.roundingPriority === undefined || options.roundingPriority === "auto");
  }

  // The digit options are checked in the order Node reads them: the integer digits, the step of
  // roundingIncrement, the significant digits when they are used, the fraction digits when they are,
  // and last whether a step fits the rounding.
  function checkDigitOptions(options) {
    if (
      options.minimumIntegerDigits === undefined && options.roundingIncrement === undefined && options.minimumSignificantDigits === undefined &&
      options.maximumSignificantDigits === undefined && options.roundingPriority === undefined && options.minimumFractionDigits === undefined &&
      options.maximumFractionDigits === undefined
    ) return;
    digitsOption(options, "minimumIntegerDigits", 1, 1, 21);
    if (options.roundingIncrement !== undefined && builtins.indexOfIn(INCREMENTS, builtins.floor(builtins.number(options.roundingIncrement))) === -1) {
      throw new builtins.RangeError("roundingIncrement value is out of range.");
    }
    const bySignificant = options.minimumSignificantDigits !== undefined || options.maximumSignificantDigits !== undefined;
    const priority = options.roundingPriority === undefined ? "auto" : builtins.string(options.roundingPriority);
    if (bySignificant || priority !== "auto") {
      const least = digitsOption(options, "minimumSignificantDigits", 1, 1, 21);
      const most = digitsOption(options, "maximumSignificantDigits", 21, 1, 21);
      if (least > most) throw new builtins.RangeError("maximumSignificantDigits value is out of range.");
    }
    if (!significantDecides(options)) {
      const min = digitsOption(options, "minimumFractionDigits", undefined, 0, 100);
      const max = digitsOption(options, "maximumFractionDigits", undefined, 0, 100);
      if (min !== undefined && max !== undefined && min > max) throw new builtins.RangeError("maximumFractionDigits value is out of range.");
    }
  }

  // roundingIncrement, as Node takes it: a step from INCREMENTS, with fraction digits
  // only, and the same minimum and maximum of them. A step of 1 is the default. Only
  // the standard notation takes a step: Node's compact, scientific and engineering
  // numbers come out with digits that no rounding of the step explains, so they are refused.
  function incrementOf(options, defaultMin, defaultMax, notation) {
    if (options.roundingIncrement === undefined) return 1;
    const step = builtins.floor(builtins.number(options.roundingIncrement));
    if (builtins.indexOfIn(INCREMENTS, step) === -1) throw new builtins.RangeError("roundingIncrement value is out of range.");
    if (step === 1) return 1;

    const significant = options.minimumSignificantDigits !== undefined || options.maximumSignificantDigits !== undefined;
    const priority = options.roundingPriority === undefined ? "auto" : builtins.string(options.roundingPriority);
    const fraction = fractionDigits(options, defaultMin, defaultMax);
    // A compact number with no fraction digits asked for is rounded by its own rule, which is not by fraction digits.
    if (significant || priority !== "auto" || (notation === "compact" && !fraction.given)) throw new builtins.TypeError("RoundingType is not fractionDigits");
    if (fraction.minimum !== fraction.maximum) throw new builtins.RangeError("maximumFractionDigits value is out of range.");
    if (notation !== undefined && notation !== "standard") {
      throw new builtins.RangeError("roundingIncrement is not supported with " + notation + " notation");
    }
    return step;
  }

  // The quotient of a string of digits divided by a step of at most 5000, one digit at a time.
  function divide(digits, by) {
    let rest = 0;
    let quotient = "";
    for (let i = 0; i < digits.length; i++) {
      const current = rest * 10 + builtins.number(digits[i]);
      quotient += builtins.string(builtins.floor(current / by));
      rest = current % by;
    }
    return quotient;
  }

  // A string of digits multiplied by a number of at most 5000.
  function times(digits, by) {
    let carry = 0;
    let out = "";
    for (let i = digits.length - 1; i >= 0; i--) {
      const current = builtins.number(digits[i]) * by + carry;
      out = builtins.string(current % 10) + out;
      carry = builtins.floor(current / 10);
    }
    while (carry > 0) {
      out = builtins.string(carry % 10) + out;
      carry = builtins.floor(carry / 10);
    }
    return out;
  }

  // Rounds to a multiple of the step, `places` digits after the point. The digits up to
  // the places are divided by the step, and the digits after them give the part that the
  // rule decides on: the division goes on past the digits with four zeros, which is
  // enough for every step, as each one divides a power of ten of at most 10^4.
  function roundToIncrement(parts, places, step, rule) {
    const fraction = parts.fraction.length < places ? parts.fraction + builtins.repeat("0", places - parts.fraction.length) : parts.fraction;
    const head = parts.whole + builtins.slice(fraction, 0, places);
    const divided = divide(head + builtins.slice(fraction, places) + "0000", step);

    let kept = builtins.replace(builtins.slice(divided, 0, head.length), /^0+/, "");
    if (kept === "") kept = "0";
    if (rule(kept, builtins.slice(divided, head.length))) kept = increment(kept);

    const units = times(kept, step);
    const text = builtins.repeat("0", builtins.max(0, places + 1 - units.length)) + units;
    return { whole: builtins.slice(text, 0, text.length - places), fraction: builtins.slice(text, text.length - places) };
  }

  function group(whole) {
    let out = "";
    for (let i = 0; i < whole.length; i++) {
      if (i > 0 && (whole.length - i) % 3 === 0) out += ",";
      out += whole[i];
    }
    return out;
  }

  // The power of ten a number is written with in scientific notation, or the
  // nearest multiple of three below it in engineering notation.
  function exponentOf(parts, engineering) {
    const whole = builtins.replace(parts.whole, /^0+/, "");
    let exponent = 0;
    if (whole !== "") exponent = whole.length - 1;
    else if (builtins.test(/[1-9]/, parts.fraction)) exponent = -(parts.fraction.length - builtins.replace(parts.fraction, /^0+/, "").length + 1);
    return engineering ? builtins.floor(exponent / 3) * 3 : exponent;
  }

  // The digits of a number, rounded and grouped as the options say. A compact
  // number is written as a smaller number with a word or a letter after it, and
  // one in scientific or engineering notation as a smaller number and a power
  // of ten.
  function digits(magnitude, negative, style, options, defaultMin, defaultMax, compact, notation, step) {
    const { minimum, maximum, given: fractionGiven } = fractionDigits(options, defaultMin, defaultMax);
    const integers = digitsOption(options, "minimumIntegerDigits", 1, 1, 21);

    let leastSignificant = digitsOption(options, "minimumSignificantDigits", undefined, 1, 21);
    let mostSignificant = digitsOption(options, "maximumSignificantDigits", undefined, 1, 21);
    const bySignificant = leastSignificant !== undefined || mostSignificant !== undefined;
    if (leastSignificant === undefined) leastSignificant = 1;
    if (mostSignificant === undefined) mostSignificant = 21;
    if (leastSignificant > mostSignificant) throw new builtins.RangeError("maximumSignificantDigits value is out of range.");

    const shift = style === "percent" ? 2 : 0;
    const rule = roundingRule(options.roundingMode, negative);
    const priority = options.roundingPriority === undefined ? "auto" : builtins.string(options.roundingPriority);
    const compactRounding = compact && !fractionGiven && priority === "auto";
    // With morePrecision or lessPrecision, the rounding that keeps the finer
    // digits wins (the significant one on a tie for morePrecision, the fraction one for lessPrecision).
    const round = function (parts) {
      const finer = exponentOf(parts, false) - mostSignificant + 1 <= -maximum;
      const significant = priority === "auto" ? bySignificant : (priority === "morePrecision") === finer;
      if (significant) return { ...roundSignificant(parts, leastSignificant, mostSignificant, rule), significant };
      if (compactRounding) {
        return builtins.replace(parts.whole, /^0+/, "").length >= 2 ? roundAt(parts, 0, rule) : roundSignificant(parts, 1, 2, rule);
      }
      return step === 1 ? roundAt(parts, maximum, rule) : roundToIncrement(parts, maximum, step, rule);
    };

    let parts = split(magnitude, shift);
    let exponent = 0;
    const engineering = notation === "engineering";
    if (notation === "scientific" || engineering) {
      exponent = exponentOf(parts, engineering);
      for (;;) {
        parts = round(split(magnitude, shift - exponent));
        const mantissa = builtins.replace(parts.whole, /^0+/, "").length;
        if (mantissa <= (engineering ? 3 : 1)) break;
        exponent = engineering ? exponent + 3 : exponent + 1;
      }
    } else if (compact) {
      const length = builtins.replace(parts.whole, /^0+/, "").length;
      exponent = length > 3 ? builtins.min(builtins.floor((length - 1) / 3), 4) : 0;
      for (;;) {
        parts = round(exponent === 0 ? split(magnitude, shift) : split(magnitude, shift - exponent * 3));
        if (builtins.replace(parts.whole, /^0+/, "").length <= 3 || exponent === 4) break;
        exponent++;
      }
    } else {
      parts = round(parts);
    }

    let whole = builtins.replace(parts.whole, /^0+/, "");
    let fraction = parts.fraction;
    if (!parts.significant && !compactRounding) {
      while (fraction.length > minimum && fraction[fraction.length - 1] === "0") fraction = builtins.slice(fraction, 0, -1);
      if (fraction.length < minimum) fraction += builtins.repeat("0", minimum - fraction.length);
    }
    // A number that is whole once rounded loses its fraction zeros too when asked to.
    if (options.trailingZeroDisplay === "stripIfInteger" && !builtins.test(/[1-9]/, fraction)) fraction = "";
    if (whole.length < integers) whole = builtins.repeat("0", integers - whole.length) + whole;

    const grouping = groupingOf(options.useGrouping);
    // A compact number is only grouped when there are five digits to group, unless it is asked to always be.
    // With min2 a number is grouped from five digits, as a group of one digit at the front is not written.
    const short = compact && whole.length < 5 && grouping !== "always";
    const text = grouping === false || short || (grouping === "min2" && whole.length < 5) ? whole : group(whole);
    const written = fraction === "" ? text : text + "." + fraction;
    if (notation === "scientific" || engineering) return written + "E" + exponent;
    return compact ? written + (options.compactDisplay === "long" && style !== "currency" ? LONG_UNITS : SHORT_UNITS)[exponent] : written;
  }

  // The sign in front of a number, as signDisplay asks for it. A number that is
  // written as zero counts as zero, whatever it was before it was rounded.
  function signOf(negative, text, options) {
    const mode = options.signDisplay === undefined ? "auto" : builtins.string(options.signDisplay);
    const zero = !builtins.test(/[1-9∞N]/, text);
    switch (mode) {
      case "auto":
        return negative ? "-" : "";
      case "always":
        return negative ? "-" : "+";
      case "exceptZero":
        return zero || text === "NaN" ? "" : negative ? "-" : "+";
      case "negative":
        return negative && !zero ? "-" : "";
      case "never":
        return "";
    }
    throw new builtins.RangeError("Value " + mode + " out of range for Intl.NumberFormat options property signDisplay");
  }

  // Indian grouping: the last three digits, then pairs.
  function groupIndian(text) {
    const at = builtins.indexOf(text, ".");
    const whole = builtins.replace(at === -1 ? text : builtins.slice(text, 0, at), /,/g, "");
    let out = "";
    for (let i = 0; i < whole.length; i++) {
      const left = whole.length - i;
      if (i > 0 && (left === 3 || (left > 3 && left % 2 === 1))) out += ",";
      out += whole[i];
    }
    return at === -1 ? out : out + builtins.slice(text, at);
  }

  function format(negative, magnitude, options, form, british, regional) {
    if (regional !== undefined && regional.indian && (options.notation === "compact" || options.style === "unit" || options.currencySign === "accounting")) {
      throw new builtins.RangeError("Unsupported options for this locale");
    }
    if (form !== undefined && form.minimumGrouping && options.useGrouping === undefined) {
      options = builtins.assign({ __proto__: null }, options, { useGrouping: "min2" });
    }
    const style = options.style === undefined ? "decimal" : builtins.string(options.style);
    let currency;
    if (style === "currency") {
      if (options.currency === undefined) throw new builtins.TypeError("Currency code is required with currency style.");
      currency = builtins.toUpperCase(builtins.string(options.currency));
    }

    let defaultMin = 0;
    let defaultMax = 3;
    if (style === "percent") defaultMax = 0;
    if (style === "currency") {
      defaultMin = defaultMax = builtins.indexOfIn(WHOLE_CURRENCIES, currency) >= 0 ? 0 : builtins.indexOfIn(THREE_DIGIT_CURRENCIES, currency) >= 0 ? 3 : builtins.indexOfIn(FOUR_DIGIT_CURRENCIES, currency) >= 0 ? 4 : 2;
    }

    const notation = options.notation;
    if (notation === "scientific" || notation === "engineering") {
      defaultMin = 0;
      defaultMax = style === "percent" ? 0 : 3;
    }
    if (notation === "compact" && style === "currency") {
      defaultMin = 0;
      defaultMax = 3;
    }

    checkDigitOptions(options);
    const step = incrementOf(options, defaultMin, defaultMax, notation);
    let text;
    if (magnitude !== magnitude || magnitude === Infinity) {
      // The options of a number that has no digits are still looked at, and refused when they are out of range.
      digits(0, negative, style, options, defaultMin, defaultMax, notation === "compact", notation, step);
      text = magnitude === Infinity ? "∞" : "NaN";
    } else text = digits(magnitude, negative, style, options, defaultMin, defaultMax, notation === "compact", notation, step);
    if (british && notation === "compact" && (options.compactDisplay !== "long" || style === "currency")) {
      text = builtins.replace(text, /[KMBT]$/, (letter) => COMPACT_GB[letter]);
    }
    if (regional !== undefined && regional.smallExponent) text = builtins.replace(text, "E", "e");
    if (((regional !== undefined && regional.indian) || (form !== undefined && form.indian)) && builtins.test(/^\d+,/, text)) text = groupIndian(text);
    let sign = signOf(negative, text, options);
    const minused = sign === "-";
    if (form !== undefined && form.minus !== undefined && minused) sign = form.minus;
    const bracketed = minused && style === "currency" && options.currencySign === "accounting" && options.currencyDisplay !== "name" && options.notation !== "compact"
      && !(form !== undefined && (form.plainAccounting === true || form.plainAccounting === currency));
    if (form !== undefined) text = localize(text, form);
    if (style === "percent") text = form === undefined ? text + "%" : form.percentFirst ? "%" + text : text + form.percent;
    if (style === "unit") text += unitSuffix(options, text, (british ? DIALECT_GB : regional === undefined ? undefined : regional.units) || DIALECT_US);
    if (style === "currency") {
      const display = options.currencyDisplay;
      if (display === "name") {
        const names = (british ? currencyNames(true, currency) : undefined) || currencyNames(false, currency);
        text += " " + (names === undefined ? currency : names[text === "1" ? 0 : 1]);
      } else {
        const symbol = display === "code" ? undefined : display === "narrowSymbol" ? NARROW_SYMBOLS[currency]
          : form !== undefined ? (builtins.hasOwn(form.symbols, currency) ? form.symbols[currency] : undefined)
          : regional !== undefined ? (builtins.hasOwn(regional, currency) ? regional[currency] : regional.codeOnly ? undefined : SYMBOLS[currency])
          : british && builtins.hasOwn(SYMBOLS_GB, currency) ? SYMBOLS_GB[currency] : SYMBOLS[currency];
        const label = symbol === undefined ? currency : symbol;
        // A label that ends in a letter or a point, such as the code or F CFA, is set apart from the digits by a no-break space.
        const gap = (form !== undefined && (form.alwaysGap || form.prefixed === currency)) || (builtins.test(/^\d/, text) && !builtins.test(/\p{S}$/u, label)) ? "\u00a0" : "";
        // The languages that set the currency after the number always put a no-break space between them.
        // Norwegian sets it first, with the same space, in an accounting amount.
        if (form !== undefined && !form.currencyFirst && form.prefixed !== currency && !(form.accountingFirst === true && options.currencySign === "accounting")) text = text + "\u00a0" + label;
        else if (form !== undefined && form.signInside && sign !== "" && options.currencySign !== "accounting") {
          // Dutch writes the sign between the symbol and the number, but not in an accounting amount.
          text = label + gap + sign + text;
          sign = "";
        } else text = label + gap + text;
      }
    }
    // A compact number keeps its minus sign, as ICU writes it. A currency name is not put in brackets.
    if (bracketed) return "(" + text + ")";
    return sign + text;
  }

  // The form of a language whose numbers are written with its own separators,
  // undefined for the others. A tag of one of these languages in another region
  // is refused, as its numbers are not written the same way.
  const formOf = { __proto__: null };
  function localForm(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined) return undefined;
    if (typeof tag === "string") {
      const known = formOf[tag];
      if (known !== undefined) return known === NO_FORM ? undefined : known;
    }
    const form = localFormOf(tag);
    if (typeof tag === "string") remember(formOf, tag, form === undefined ? NO_FORM : form);
    return form;
  }
  const NO_FORM = { __proto__: null };
  // The symbols of a form are read from their packed text the first time a currency is written.
  function unpack(form) {
    if (form.symbols === undefined) {
      const symbols = { __proto__: null };
      const pairs = builtins.split(form.packed, ";");
      for (let i = 0; i < pairs.length; i++) symbols[builtins.slice(pairs[i], 0, 3)] = builtins.slice(pairs[i], 4);
      form.symbols = symbols;
    }
    return form;
  }

  function localFormOf(tag) {
    const text = builtins.string(tag);
    const language = builtins.toLowerCase(builtins.split(text, "-")[0]);
    if (!builtins.hasOwn(LOCAL_FORMS, language)) return builtins.hasOwn(OTHER_FORMS, language) && builtins.test(OTHER_TAG, text) ? unpack(OTHER_FORMS[language]) : undefined;
    if (!builtins.test(LOCAL_TAG, text)) throw new builtins.RangeError("Unsupported locale: " + text);
    return language === "tr" && builtins.test(/^tr-TR$/i, text) ? TR_TR_FORM : LOCAL_FORMS[language];
  }

  // Only decimal, percent and currency numbers in standard notation are written in these languages, a
  // currency by its symbol or its code.
  function localHandled(options) {
    const style = options.style;
    const notation = options.notation;
    if (notation !== undefined && notation !== "standard") return false;
    if (style === "currency") return options.currencyDisplay === undefined || options.currencyDisplay === "symbol" || options.currencyDisplay === "code";
    return style === undefined || style === "decimal" || style === "percent";
  }

  // Options these languages do not write are refused, but only once Node would have accepted them: a
  // currency style without a currency or a digit option out of range is the error Node gives.
  function refuseLocalOptions(options) {
    format(false, 0, options);
    throw new builtins.RangeError("Unsupported options for this locale");
  }

  function localize(text, form) {
    if (text === "NaN") return form.nan;
    let out = "";
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      out += c === "," ? form.group : c === "." ? (form.decimal === undefined ? "," : form.decimal) : c;
    }
    return out;
  }

  const englishOf = { __proto__: null };
  function englishTag(tag) {
    if (typeof tag === "string" && englishOf[tag] !== undefined) return englishOf[tag];
    const english = builtins.test(ENGLISH, builtins.replace(builtins.string(tag), /-u-.*$/i, ""));
    return typeof tag === "string" ? remember(englishOf, tag, english) : english;
  }

  function handled(locales, options) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    // A Unicode extension (-u-) only names keywords, so the language and region decide the digits.
    let ownUnits = false;
    if (tag !== undefined && !englishTag(tag)) {
      const match = builtins.exec(OTHER_REGION, builtins.replace(builtins.string(tag), /-u-.*$/i, ""));
      if (match === null) return false;
      const region = " " + builtins.toUpperCase(match[1]) + " ";
      if (builtins.indexOf(OWN_NUMBERS, region) !== -1) return false;
      ownUnits = builtins.indexOf(OWN_UNITS, region) !== -1;
    }
    if (options === undefined || options === null) return true;
    if (ownUnits && (options.style === "unit" || options.style === "currency")) return false;
    const notation = options.notation;
    if (notation !== undefined && notation !== "standard" && notation !== "compact" && notation !== "scientific" && notation !== "engineering") return false;
    if (options.compactDisplay !== undefined && options.compactDisplay !== "short" && options.compactDisplay !== "long") return false;
    if (options.currencySign !== undefined && options.currencySign !== "standard" && options.currencySign !== "accounting") return false;
    if (options.style === "unit") return unitKnown(options);
    return options.style === undefined || options.style === "decimal" || options.style === "percent" || options.style === "currency";
  }

  function unitDisplayOf(options) {
    return options.unitDisplay === undefined ? "short" : builtins.string(options.unitDisplay);
  }

  function unitKnown(options) {
    return unitWellFormed(builtins.string(options.unit)) && builtins.indexOfIn(UNIT_DISPLAYS, unitDisplayOf(options)) !== -1;
  }

  // A unit is well formed when it is a simple unit, or two simple units joined by
  // "per"; any other unit is refused, as Node refuses it.
  function isSimpleUnit(unit) {
    return builtins.hasOwn(UNITS, unit) && builtins.indexOf(unit, "-per-") === -1;
  }

  function unitWellFormed(unit) {
    if (isSimpleUnit(unit)) return true;
    const at = builtins.indexOf(unit, "-per-");
    return at !== -1 && isSimpleUnit(builtins.slice(unit, 0, at)) && isSimpleUnit(builtins.slice(unit, at + 5));
  }

  // What follows the number in a unit: a unit of its own where the kind of English has one for it,
  // otherwise the two units of a "per" unit put together.
  function unitForms(name, dialect) {
    if (builtins.hasOwn(dialect.forms, name)) return dialect.forms[name];
    if (builtins.hasOwn(UNITS, name)) return UNITS[name];
    const at = builtins.indexOf(name, "-per-");
    const first = builtins.slice(name, 0, at);
    const second = builtins.slice(name, at + 5);
    const a = unitForms(first, dialect);
    const b = unitForms(second, dialect);
    // The narrow form of a simple unit starts with a space in a few, which the slash takes the place of.
    const bare = builtins.replace(b[2], /^ /, "");
    const per = (table) => "/" + (builtins.hasOwn(table, second) ? table[second] : bare);
    // A percentage per unit is written as a percentage alone, except in the long style.
    let short = per(dialect.per.short);
    let narrow = per(dialect.per.narrow);
    if (first === "percent") short = narrow = "";
    const long = " per" + b[3];
    const forms = [a[0] + short, a[1] + short, a[2] + narrow, a[3] + long, a[4] + long];
    if (a.length === 6) forms[5] = a[5] + narrow;
    if (first === "mile" && second === "gallon") {
      forms[0] = forms[1] = dialect.mpg;
      forms[2] = builtins.replace(builtins.slice(dialect.mpg, 1), " ", "");
    }
    return forms;
  }

  // The unit after the number, with its space when the form has one. A number of
  // exactly one takes the singular, with no fraction digits shown: 001 and 1E0
  // are one, as 1.0 is not.
  function unitSuffix(options, text, dialect) {
    const name = builtins.string(options.unit);
    const forms = unitForms(name, dialect);
    const display = unitDisplayOf(options);
    const one = builtins.test(/^0*1([Ee]0)?$/, builtins.replace(text, /,/g, ""));
    if (display === "narrow") return !one && forms.length === 6 ? forms[5] : forms[2];
    if (display === "long") return forms[one ? 3 : 4];
    return forms[one ? 0 : 1];
  }

  // What useGrouping asks for: true is always, a falsy value is never, and of the
  // strings "always", "auto" and "min2" are read as they are, "true" and "false" as
  // auto. Anything else is undefined, which is refused.
  function groupingOf(value) {
    if (value === undefined) return "auto";
    if (value === true) return "always";
    if (!value) return false;
    const text = builtins.string(value);
    if (text === "true" || text === "false") return "auto";
    return text === "always" || text === "auto" || text === "min2" ? text : undefined;
  }

  function checkOptions(options, owner) {
    if (options === undefined || options === null) return;
    const optionNames = builtins.keys(OPTION_VALUES);
    for (let i = 0; i < optionNames.length; i++) {
      const name = optionNames[i];
      const value = options[name];
      if (value !== undefined && builtins.indexOfIn(OPTION_VALUES[name], builtins.string(value)) === -1) {
        throw new builtins.RangeError("Value " + builtins.string(value) + " out of range for " + owner + " options property " + name);
      }
    }
    if (options.useGrouping !== undefined && groupingOf(options.useGrouping) === undefined) {
      throw new builtins.RangeError("Value " + builtins.string(options.useGrouping) + " out of range for " + owner + " options property useGrouping");
    }
    if (options.currency !== undefined && !builtins.test(/^[A-Za-z]{3}$/, builtins.string(options.currency))) {
      throw new builtins.RangeError("Invalid currency code : " + builtins.string(options.currency));
    }
    if (options.style === "unit" && options.unit === undefined) {
      throw new builtins.TypeError("Invalid unit argument for " + owner + "() ''");
    }
    if (options.unit !== undefined && !unitWellFormed(builtins.string(options.unit))) {
      throw new builtins.RangeError("Invalid unit argument for " + owner + "() '" + builtins.string(options.unit) + "'");
    }
  }

  function readOnce(options) {
    const copy = { __proto__: null };
    if (options === undefined || options === null) return copy;
    for (let i = 0; i < OPTION_NAMES.length; i++) {
      const value = options[OPTION_NAMES[i]];
      if (value !== undefined) copy[OPTION_NAMES[i]] = value;
    }
    return copy;
  }

  // The numbering system is Latin digits only: one named by an option or by the -u-nu- keyword is refused.
  const numberingOf = { __proto__: null };
  function checkNumbering(locales, options) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    let keyword = typeof tag === "string" ? numberingOf[tag] : undefined;
    if (keyword === undefined) {
      const parts = tag === undefined ? [] : builtins.split(builtins.toLowerCase(builtins.string(tag)), "-");
      const at = builtins.indexOfIn(parts, "nu");
      keyword = at === -1 ? null : parts[at + 1];
      if (typeof tag === "string") remember(numberingOf, tag, keyword);
    }
    const named = [keyword === null ? undefined : keyword];
    if (options !== undefined && options !== null && options.numberingSystem !== undefined) {
      named[named.length] = builtins.toLowerCase(builtins.string(options.numberingSystem));
    }
    for (let i = 0; i < named.length; i++) {
      if (named[i] !== undefined && named[i] !== "latn") throw new builtins.RangeError("Unsupported numberingSystem: " + named[i]);
    }
  }

  // en-GB only differs in currencies, units and compact numbers, so the tag is looked at for those alone
  function britishTag(locales, options) {
    if (options === undefined || options === null || (options.notation !== "compact" && options.style !== "currency" && options.style !== "unit")) return false;
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    return tag !== undefined && builtins.test(/^en-GB(?:-u-.*)?$/i, builtins.string(tag));
  }

  // The symbols the regions of English that write currencies their own way give their own dollar and the
  // American one; en-AU writes the code for every currency but its own.
  const REGION_SYMBOLS = {
    "en-au": { codeOnly: true, smallExponent: true, AUD: "$", units: DIALECT_AU },
    "en-ca": { CAD: "$", USD: "US$", JPY: "JP\u00a5", units: DIALECT_CA },
    "en-nz": { NZD: "$", USD: "US$", JPY: "JP\u00a5", units: DIALECT_GB },
    "en-ie": { USD: "US$", JPY: "JP\u00a5", units: DIALECT_GB },
    "en-in": { indian: true, JPY: "JP\u00a5" },
  };

  function regionalSymbols(locales) {
    const tag = builtins.isArray(locales) ? locales[0] : locales;
    if (tag === undefined || tag === "en-US" || tag === "en") return undefined;
    const key = builtins.toLowerCase(builtins.replace(builtins.string(tag), /-u-.*$/i, ""));
    return builtins.hasOwn(REGION_SYMBOLS, key) ? REGION_SYMBOLS[key] : undefined;
  }

  function numberToLocaleString(locales, options) {
    const value = builtins.numberValueOf(this);
    return writeNumber(value, value < 0 || builtins.is(value, -0), builtins.abs(value), locales, options);
  }

  // Intl.NumberFormat writes a number given as text with all its digits, also those a double cannot hold.
  // This is that text, or undefined when the double nearest to it is written the same.
  function exactText(text, locales, options) {
    const written = builtins.replace(builtins.replace(text, /^\s+|\s+$/g, ""), /^[+-]/, "");
    if (!builtins.test(/^(\d+(\.\d*)?|\.\d+)$/, written)) return undefined;
    // A double keeps any 15 digits, so only a longer number can differ from it.
    const digits = builtins.replace(builtins.replace(written, /(\.\d*?)0+$/, "$1"), ".", "");
    if (builtins.replace(digits, /^0+/, "").length <= 15) return undefined;
    const magnitude = builtins.replace(written, /^0+(?=\d)/, "");
    const value = builtins.number(text);
    return writeNumber(value, value < 0 || builtins.is(value, -0), magnitude[0] === "." ? "0" + magnitude : magnitude, locales, options);
  }

  // The number is `value` for the engine's own method, and `magnitude` with its sign apart for this one.
  function writeNumber(value, negative, magnitude, locales, options) {
    locales = checkLocales(locales);
    if (options === null) throw new builtins.TypeError("Number.prototype.toLocaleString called on null or undefined");
    const read = readOnce(options);
    checkNumbering(locales, read);
    checkOptions(read, "Number.prototype.toLocaleString");
    const form = localForm(locales);
    if (form !== undefined) {
      if (!localHandled(read)) {
        // The languages added after the first seven keep what the engine writes for the options they do not write.
        if (form.packed !== undefined) return builtins.apply(original, value, [locales, read]);
        refuseLocalOptions(read);
      }
      return format(negative, magnitude, read, form);
    }
    if (!handled(locales, read)) return builtins.apply(original, value, [locales, read]);

    return format(negative, magnitude, read, undefined, britishTag(locales, read), regionalSymbols(locales));
  }

  function bigintToLocaleString(locales, options) {
    const value = builtins.bigintValueOf(this);
    locales = checkLocales(locales);
    if (options === null) throw new builtins.TypeError("BigInt.prototype.toLocaleString called on null or undefined");
    const read = readOnce(options);
    checkNumbering(locales, read);
    checkOptions(read, "BigInt.prototype.toLocaleString");
    const form = localForm(locales);
    if (form !== undefined) {
      if (!localHandled(read)) {
        // The languages added after the first seven keep what the engine writes for the options they do not write.
        if (form.packed !== undefined) return builtins.apply(original, value, [locales, read]);
        refuseLocalOptions(read);
      }
      return format(value < 0n, value < 0n ? -value : value, read, form);
    }
    if (!handled(locales, read)) return builtins.apply(original, value, [locales, read]);

    return format(value < 0n, value < 0n ? -value : value, read, undefined, britishTag(locales, read), regionalSymbols(locales));
  }

  return { toLocaleString: owner === builtins.BigInt.prototype ? bigintToLocaleString : numberToLocaleString, exactText };
})
