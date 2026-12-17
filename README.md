# [@jsitbot](https://t.me/jsitbot)

Telegram bot for running JavaScript in an isolated sandbox.

## Stack

- Bun
- TypeScript
- grammY
- quickjs-emscripten

## What It Does

- Executes JavaScript from private messages, group chats and inline queries, handling up to 8 updates at a time
- In a private chat, re-runs a message when you edit it and updates the answer in place, `/run` commands included. The bot remembers recent answers in memory only, so after a restart an edit is answered as a new message
- In a private chat, sends the whole output as a text file after the answer when it does not fit in one message
- Returns the value of the last statement, like a REPL, and understands `return` and top-level `await`
- Accepts TypeScript syntax (the types are stripped)
- Has `setTimeout`, `setInterval`, `setImmediate` and their `clear` twins on a virtual clock: a sleep returns at once instead of using up the time limit. `Date.now()`, `new Date()`, `Date()` and `performance.now()` move with it, so a measurement or a throttle around a sleep shows the sleep, and so does `performance.mark` and `measure` (entries are plain objects, not `PerformanceMark`). Timers return a `Timeout` with `ref`, `unref`, `hasRef`, `refresh` and `close`, and `setImmediate` an `Immediate` with `ref`, `unref` and `hasRef`, as Node does, and an unreferenced timer does not keep the run going. A callback written as a function gets its `Timeout` as `this`, so `clearInterval(this)` works inside it. An interval that is never cleared runs until the time limit
- Has `global` (the same as `globalThis`), `Symbol.dispose` and `Symbol.asyncDispose` (the engine has no `using`), `queueMicrotask`, `Array.fromAsync`, `Error.captureStackTrace` (the stack it sets is the name and message only), `structuredClone`, `TextEncoder` (UTF-8) and `TextDecoder` (UTF-8, UTF-16 little and big endian, and Latin-1 as windows-1252), `atob` and `btoa`, and `URL` and `URLSearchParams` (the WHATWG parser: non-ASCII host names become punycode after compatibility normalisation and with the ignored characters (the soft hyphen, the zero width space, variation selectors) dropped, and IPv4 and IPv6 addresses are written in their canonical form)
- Has the base64 and hex methods of `Uint8Array` (`fromBase64`, `toBase64`, `fromHex`, `toHex`, `setFromBase64` and `setFromHex`), with the options, the errors and the stop points Node has
- Has the part of `Buffer` programs use: `from` (strings in any encoding named below, arrays, array buffers, typed arrays, buffers, a String object or an object with a `valueOf` that gives one of those, and the `{ type: "Buffer", data }` form that `toJSON` writes), `alloc`, `allocUnsafe`, `concat`, `byteLength`, `isBuffer`, `isEncoding` and `compare`; and on a buffer `toString` and `toLocaleString` (utf8, hex, base64, base64url, latin1, binary, ascii, utf16le and ucs2, with a start and an end), `equals`, `slice`, `subarray`, `fill`, `indexOf`, `lastIndexOf`, `includes`, `compare`, `write`, `toJSON`, `readUInt8`, `readUInt16LE`/`BE` and `readUInt32LE`/`BE`, the signed `readInt8`, `readInt16LE`/`BE` and `readInt32LE`/`BE`, `readFloatLE`/`BE`, `readDoubleLE`/`BE`, and `readBigInt64LE`/`BE` and `readBigUInt64LE`/`BE`, each with its `write` method and with the lowercase name (`readUint8`, `readBigUint64BE`), `readUIntLE`/`BE` and `readIntLE`/`BE` with a byte length from 1 to 6 and their writes, `copy`, and `swap16`, `swap32` and `swap64`. A buffer is a `Uint8Array` and prints as `<Buffer 68 69>`. Not there: the `Buffer` pool, and the `Buffer()` deprecation warning
- Has `DisposableStack`, `AsyncDisposableStack` and `SuppressedError` as Node 26 has them (`use`, `adopt`, `defer`, `move`, `dispose` and `disposeAsync`, the `disposed` flag, and the suppressed-error chain). The engine has no `using` syntax, so these are used by calling their methods, not with `using` declarations
- Has `Blob` and `File` in memory, as Node has them: parts from strings (UTF-8), buffers, array buffers, views and blobs; `size`; `type` lower-cased when it is printable ASCII; `slice`, `text()`, `arrayBuffer()` and `bytes()`; `endings`; and the printing of both. `stream()` throws an error saying it is not supported, because the sandbox has no streams
- Has `EventTarget`, `Event`, `CustomEvent`, `DOMException`, `AbortController` and `AbortSignal` (`abort`, `timeout`, `any`). There is no tree, so an event only reaches listeners of the target it is dispatched on, and `AbortSignal.timeout` counts on the virtual clock
- Sorts with `localeCompare` the way a browser does for most text: small letters before capitals, accents after letters in the order the root collation gives them, `ß`, `æ`, `œ`, `ĳ`, `ſ` and the `ﬁ`-style ligatures sorting as the letters they stand for, `ı`, `ŋ`, `þ`, `ŧ` and `ƒ` after their letters, `ø`, `đ`, `ł`, `ħ` and `ð` among the accents of their letters, fullwidth letters, circled and superscript digits and letters, and fractions as the characters they stand for, differing only at the variant level, and the options `numeric`, `sensitivity`, `caseFirst`, `ignorePunctuation` and `usage` (the search usage writes German `ä`, `ö` and `ü` as `ae`, `oe` and `ue`, and sorts Russian and Ukrainian in the root order), and a `collation` that is not three to eight letters or digits is refused with a `RangeError` as Node refuses it (any other collation sorts as the default one). The locale decides the letters that Swedish, Finnish, Danish and Norwegian set after `z`, and the order of the Azerbaijani and Turkish alphabets, where `ə`, `ı`, `ç`, `ğ`, `ö`, `ş` and `ü` sit among the others and `I` and `İ` are the dotless and dotted capitals (`x` comes before `ı` in Azerbaijani, and `w` after `z`, with `ĸ` and `þ` after `p` and `w`), and the Russian and Ukrainian Cyrillic letters sort in their alphabet order with Latin letters after them, and in other languages the Cyrillic letters, including the Serbian, Macedonian and Belarusian ones, sort in Node's root order after Latin, and Spanish `ñ` is a letter after `n`; the rules of other languages are not applied
- Maps case in `toLocaleUpperCase` and `toLocaleLowerCase` for Turkish and Azeri, where `i` and `I` have dotted and dotless forms (`"i".toLocaleUpperCase("tr")` is `İ`). Every other locale gets the engine's mapping. The first locale is checked as Node checks it, so a malformed tag is a `RangeError`
- Formats numbers with `toLocaleString` in English style, or in the seven languages named on the next line (`1,234,567.891`, `{ style: "currency", currency: "USD" }` (also `currencyDisplay: "code"`, `"narrowSymbol"` and `"name"`, the name of every currency Node names, historical ones included, with `en-GB` writing US$, JP¥, `k`, `m`, `bn` and `tn` and the British unit names (`litre`, `kilometre`) as Node does, `en-AU`, `en-CA`, `en-NZ` and `en-IE` writing their own dollar as `# [@jsitbot](https://t.me/jsitbot)

Telegram bot for running JavaScript in an isolated sandbox.

## Stack

- Bun
- TypeScript
- grammY
- quickjs-emscripten

## What It Does

- Executes JavaScript from private messages, group chats and inline queries, handling up to 8 updates at a time
- In a private chat, re-runs a message when you edit it and updates the answer in place, `/run` commands included. The bot remembers recent answers in memory only, so after a restart an edit is answered as a new message
- In a private chat, sends the whole output as a text file after the answer when it does not fit in one message
- Returns the value of the last statement, like a REPL, and understands `return` and top-level `await`
- Accepts TypeScript syntax (the types are stripped)
- Has `setTimeout`, `setInterval`, `setImmediate` and their `clear` twins on a virtual clock: a sleep returns at once instead of using up the time limit. `Date.now()`, `new Date()`, `Date()` and `performance.now()` move with it, so a measurement or a throttle around a sleep shows the sleep, and so does `performance.mark` and `measure` (entries are plain objects, not `PerformanceMark`). Timers return a `Timeout` with `ref`, `unref`, `hasRef`, `refresh` and `close`, and `setImmediate` an `Immediate` with `ref`, `unref` and `hasRef`, as Node does, and an unreferenced timer does not keep the run going. A callback written as a function gets its `Timeout` as `this`, so `clearInterval(this)` works inside it. An interval that is never cleared runs until the time limit
- Has `global` (the same as `globalThis`), `Symbol.dispose` and `Symbol.asyncDispose` (the engine has no `using`), `queueMicrotask`, `Array.fromAsync`, `Error.captureStackTrace` (the stack it sets is the name and message only), `structuredClone`, `TextEncoder` (UTF-8) and `TextDecoder` (UTF-8, UTF-16 little and big endian, and Latin-1 as windows-1252), `atob` and `btoa`, and `URL` and `URLSearchParams` (the WHATWG parser: non-ASCII host names become punycode after compatibility normalisation and with the ignored characters (the soft hyphen, the zero width space, variation selectors) dropped, and IPv4 and IPv6 addresses are written in their canonical form)
- Has the base64 and hex methods of `Uint8Array` (`fromBase64`, `toBase64`, `fromHex`, `toHex`, `setFromBase64` and `setFromHex`), with the options, the errors and the stop points Node has
- Has the part of `Buffer` programs use: `from` (strings in any encoding named below, arrays, array buffers, typed arrays, buffers, a String object or an object with a `valueOf` that gives one of those, and the `{ type: "Buffer", data }` form that `toJSON` writes), `alloc`, `allocUnsafe`, `concat`, `byteLength`, `isBuffer`, `isEncoding` and `compare`; and on a buffer `toString` and `toLocaleString` (utf8, hex, base64, base64url, latin1, binary, ascii, utf16le and ucs2, with a start and an end), `equals`, `slice`, `subarray`, `fill`, `indexOf`, `lastIndexOf`, `includes`, `compare`, `write`, `toJSON`, `readUInt8`, `readUInt16LE`/`BE` and `readUInt32LE`/`BE`, the signed `readInt8`, `readInt16LE`/`BE` and `readInt32LE`/`BE`, `readFloatLE`/`BE`, `readDoubleLE`/`BE`, and `readBigInt64LE`/`BE` and `readBigUInt64LE`/`BE`, each with its `write` method and with the lowercase name (`readUint8`, `readBigUint64BE`), `readUIntLE`/`BE` and `readIntLE`/`BE` with a byte length from 1 to 6 and their writes, `copy`, and `swap16`, `swap32` and `swap64`. A buffer is a `Uint8Array` and prints as `<Buffer 68 69>`. Not there: the `Buffer` pool, and the `Buffer()` deprecation warning
- Has `DisposableStack`, `AsyncDisposableStack` and `SuppressedError` as Node 26 has them (`use`, `adopt`, `defer`, `move`, `dispose` and `disposeAsync`, the `disposed` flag, and the suppressed-error chain). The engine has no `using` syntax, so these are used by calling their methods, not with `using` declarations
- Has `Blob` and `File` in memory, as Node has them: parts from strings (UTF-8), buffers, array buffers, views and blobs; `size`; `type` lower-cased when it is printable ASCII; `slice`, `text()`, `arrayBuffer()` and `bytes()`; `endings`; and the printing of both. `stream()` throws an error saying it is not supported, because the sandbox has no streams
- Has `EventTarget`, `Event`, `CustomEvent`, `DOMException`, `AbortController` and `AbortSignal` (`abort`, `timeout`, `any`). There is no tree, so an event only reaches listeners of the target it is dispatched on, and `AbortSignal.timeout` counts on the virtual clock
- Sorts with `localeCompare` the way a browser does for most text: small letters before capitals, accents after letters in the order the root collation gives them, `ß`, `æ`, `œ`, `ĳ`, `ſ` and the `ﬁ`-style ligatures sorting as the letters they stand for, `ı`, `ŋ`, `þ`, `ŧ` and `ƒ` after their letters, `ø`, `đ`, `ł`, `ħ` and `ð` among the accents of their letters, fullwidth letters, circled and superscript digits and letters, and fractions as the characters they stand for, differing only at the variant level, and the options `numeric`, `sensitivity`, `caseFirst`, `ignorePunctuation` and `usage` (the search usage writes German `ä`, `ö` and `ü` as `ae`, `oe` and `ue`, and sorts Russian and Ukrainian in the root order), and a `collation` that is not three to eight letters or digits is refused with a `RangeError` as Node refuses it (any other collation sorts as the default one). The locale decides the letters that Swedish, Finnish, Danish and Norwegian set after `z`, and the order of the Azerbaijani and Turkish alphabets, where `ə`, `ı`, `ç`, `ğ`, `ö`, `ş` and `ü` sit among the others and `I` and `İ` are the dotless and dotted capitals (`x` comes before `ı` in Azerbaijani, and `w` after `z`, with `ĸ` and `þ` after `p` and `w`), and the Russian and Ukrainian Cyrillic letters sort in their alphabet order with Latin letters after them, and in other languages the Cyrillic letters, including the Serbian, Macedonian and Belarusian ones, sort in Node's root order after Latin, and Spanish `ñ` is a letter after `n`; the rules of other languages are not applied
- Maps case in `toLocaleUpperCase` and `toLocaleLowerCase` for Turkish and Azeri, where `i` and `I` have dotted and dotless forms (`"i".toLocaleUpperCase("tr")` is `İ`). Every other locale gets the engine's mapping. The first locale is checked as Node checks it, so a malformed tag is a `RangeError`
- Formats numbers with `toLocaleString` in English style, or in the seven languages named on the next line (`1,234,567.891`, `{ style: "currency", currency: "USD" }` (also `currencyDisplay: "code"`, `"narrowSymbol"` and `"name"`, the name of every currency Node names, historical ones included, with `en-GB` writing US$, JP¥, `k`, `m`, `bn` and `tn` and  (and US$ for the American one, the code for every currency but `AUD` in `en-AU`), and `en-IN` grouping digits as `12,34,567` (its compact, unit and accounting numbers are refused with a `RangeError`), and `currencySign: "accounting"`), `percent`, `style: "unit"` as in `1.5 kilometers` or `3km/h` for the units `Intl.supportedValuesOf` lists and `kilometer-per-hour`, `mile-per-hour` and `meter-per-second`, with `unitDisplay` short, narrow or long, `notation: "compact"` as in `1.2M`, `"scientific"` as in `1.235E4`, `"engineering"`, the digit options, the significant-digit options, `roundingIncrement` (in the standard notation, with fraction digits only, and refused with compact, scientific and engineering notation), `useGrouping`, `signDisplay` and `roundingMode`); another language or option it does not know gets the engine's plain output; a unit that is not a unit (`unit: "furlong"`) is refused with a `RangeError`, as Node refuses it. A currency outside that list is written with its code under `currencyDisplay: "name"`, as in `1.50 BTC`
- Has `Intl.NumberFormat`, `Intl.Collator` and `Intl.DateTimeFormat`, and for Russian, Ukrainian, Azerbaijani, Turkish, German, French and Spanish (the language alone, or with its own region such as `de-DE`) `NumberFormat` and `toLocaleString` write decimal and percent numbers with that language's separators, with `formatToParts` to match. Currency, unit, compact and scientific numbers are refused in those languages, and another region of them such as `de-CH` is refused, as their output is not written here; which are `toLocaleString` of numbers, `localeCompare` and `toLocaleString` of dates under another name. `resolvedOptions` tells the options that were asked for with the defaults of English (United States) filled in, and the time zone of the machine the bot runs on. `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.ListFormat` and `Intl.RelativeTimeFormat` have `formatToParts`. `Intl.DurationFormat` writes English, Russian, Ukrainian, Turkish and Azerbaijani durations in the long, short, narrow and digital styles as Node does, for whole numbers of any unit; in the digital style the milliseconds, microseconds and nanoseconds are the decimals of the seconds, cut off at `fractionalDigits` when it is given; it refuses fractions, durations whose values differ in sign, and other languages. It has `formatToParts`, which tags each number and sign with its unit, and `resolvedOptions`, with the style and display of each unit as Node gives them. The options of each unit (`days`, `hoursDisplay`, `fractionalDigits` and the rest) are read in Node's order, checked as Node checks them and shown in `resolvedOptions`, and the digital style writes the display and style options of the units as Node does (the clock shows the hours, minutes and seconds that are always shown or not zero, and an hour, minute or second given a name is written before it), but in the other styles a format whose unit options differ from what the style gives is refused with a `RangeError`, as its output is not written here. `formatRange` and `formatRangeToParts` exist for `Intl.NumberFormat` (English, with the styles decimal, percent and currency by symbol, and the notations standard, compact and scientific) and for `Intl.DateTimeFormat` (English, numeric months and days, no time and no text month, and a weekday only by itself), written as Node writes them, with the same dash and spacing; any other language, style or option is refused with a `RangeError`, as the ranges of unit, accounting and long compact numbers and of time or text months are not written here. Each service has `supportedLocalesOf`, which keeps the tags of a list that the service answers (English, or one of the seven languages where the service accepts the tag) and leaves out the others, as Node leaves out the languages it has no data for. The Unicode extensions of a tag, such as `-u-nu-arab`, are not held against it. Every service, and the Number, BigInt and `localeCompare` methods, refuse a `localeMatcher` other than `lookup` or `best fit` with a `RangeError`, as Node does. Every constructor and `supportedLocalesOf` refuses null options with a `TypeError` that names the service, as Node does. The `toLocaleString`, `toLocaleDateString` and `toLocaleTimeString` methods of numbers, big integers, dates and arrays refuse null options with a `TypeError` too. `Intl.supportedValuesOf` lists `calendar`, `collation`, `currency`, `numberingSystem`, `timeZone` and `unit` with the lists Node 26.13 gives, which do not depend on the host, and `Intl.getCanonicalLocales` writes each tag as `Intl.Locale` does, but not the aliases Node maps, such as `iw` for `he` The `-u-kn` and `-u-kf` keywords of a collator or `localeCompare` tag are honoured as the `numeric` and `caseFirst` options are, an option given beside them wins, and `resolvedOptions().locale` keeps the keywords that were not overridden; a `-u-co-` keyword or a `collation` option that names a collation that orders differently in that language (`phonebk` for German, `trad` for Spanish, `emoji`, `eor`) is refused with a `RangeError`. Only the Gregorian calendar is written: a `calendar` option or `-u-ca-` keyword that names another calendar Node writes, such as `buddhist` or `japanese`, is refused with a `RangeError`, and `gregory` is the default it already is. Only Latin digits are written: a `numberingSystem` option or `-u-nu-` keyword that names another system is refused with a `RangeError` by `NumberFormat`, `DateTimeFormat`, `RelativeTimeFormat` and the `toLocale` methods, rather than written in Latin digits.
- Has `Intl.DisplayNames` for English, with the types `region` (`style` long, short or narrow, as in `US`, `UK` and `United States`; the UN areas such as `419`), `currency` (`US Dollar`), `script` for the four-letter script codes Node names (`Latn` is `Latin`, `Hans` is `Simplified`, and a code Node does not name is given back as written) and `language` for the two-letter base languages (`fr` is `French`), `calendar` (`gregory` is `Gregorian Calendar`, a code Node does not name is given back as written) and `dateTimeField` (`weekday` is `day of the week` in the long style, with the short and narrow forms; `en-GB`, `en-AU`, `en-IN`, `en-IE`, `en-NZ`, `en-ZA` and `en-DE` write them as Node does for them, and other regions are refused). `fallback` is `code` or `none`. A tag with a region or script, such as `en-US` or `zh-Hant`, and a three-letter language code are not named: the first gets the tag back, and the second is refused with a `RangeError`. Another language is refused as `Intl.PluralRules` refuses it
- Has `Intl.Locale`, which reads a tag into `language`, `script`, `region` and `baseName`, and gives `toString` in Node's canonical case with the variants sorted, the keywords of the Unicode extension sorted (a key given twice keeps its first value, and a value of `true` is left out) and the other extensions kept, and takes the `language`, `script` and `region` options, and the `calendar`, `collation`, `hourCycle`, `caseFirst`, `numeric` and `numberingSystem` options, which set their keywords (an option wins over the tag, and `hourCycle` and `caseFirst` are checked against the values Node takes) and are read back by the getters of the same names. For the seven languages and English, `maximize` and `minimize` add or drop the script and region Node adds (`en` is `en-Latn-US`, `en-GB` stays `en-GB`), and `getCalendars`, `getWeekInfo` (also `weekInfo`), `getTextInfo` (also `textInfo`) give the calendars, the week and the text direction of those languages; `getTimeZones` gives the zones of GB, DE, FR, TR, AZ, CH, UA and ES, is `undefined` without a region, and is refused for any other region. Not there: the aliases of tags and values such as `iw` for `he`, and the likely subtags, calendars, weeks and zones of any other language or region, which are refused with a `RangeError`
- Has `Intl.PluralRules` with `select`, cardinal and ordinal, for English, Russian, Ukrainian, Azerbaijani, Turkish, German, French and Spanish, with CLDR's rules, and `selectRange` with the range rules of the same languages. The digit options (`minimumIntegerDigits`, the fraction and significant digits, `roundingIncrement`, `roundingMode`, `roundingPriority` and `trailingZeroDisplay`) decide the category as they do in Node and are listed by `resolvedOptions`; a `notation` other than `standard` is refused with a `RangeError`, as the plural of a compact or scientific number is not written here. `Intl.ListFormat` (`format` and `formatToParts`, all types and styles) for English, the English regions whose lists read as English (`en-JP`, `en-PH`, `en-MX`, `en-419`), and the same seven languages (Spanish joins with `e` before a word that starts with `i` or `hi` and `u` before one that starts with `o`, `ho`, `8` or `11`, as Node does), given as the language alone or with a region it has lists for such as `de-DE` or `fr-CA`, which `resolvedOptions` reports as Node does (`en-GB` and other English regions with their own joining are refused), and `Intl.RelativeTimeFormat` (`format` and `formatToParts`, all units, styles and `numeric` values) for English and the same seven languages, given as the language alone or with a region, and Azerbaijani in Latin script (`az-Latn`); the reported locale keeps the script and region as Node does, and only the `nu` extension. For English, a region is refused in the `short` and `narrow` styles unless Node writes them as `en-US` does (`en-PH`, `en-MX`, `en-419` and a few others are answered), and a region that writes a comma for the decimal point (`en-DE`, `en-ZA`, `en-AT`, `en-CH`, `en-DK`, `en-FI`, `en-NL`, `en-SE`, `en-SI`) in every style, since Node writes those differently. Azerbaijani in Cyrillic is refused, as Node has phrases for it that are not here. A region is accepted only where Node writes the same phrases and number separators as for the language: `ru-RU`, `ru-BY`, `ru-KZ`, `ru-AZ`, `uk-UA`, `az-AZ`, `az-TR`, `az-RU`, `az-IR`, `tr-TR`, `tr-CY`, `tr-DE`, `de-DE`, `de-BE`, `de-LU`, `fr-FR`, `fr-BE`, `fr-MC` and `es-ES`; any other region, such as `es-MX` or `de-AT`, is refused with a `RangeError`, as `NumberFormat` refuses regions. `Intl.Segmenter` cuts graphemes (joined emoji and flags stay whole), words and sentences by rules that are the same for every language and only approximate Unicode's. Another language is refused with a `RangeError` rather than answered with English rules.
- For Russian, Ukrainian, Azerbaijani, Turkish, German, French and Spanish (the language alone, or with its home region such as `de-DE`), `toLocaleString`, `toLocaleDateString`, `toLocaleTimeString` and `Intl.DateTimeFormat` write numeric dates and 24-hour times in that language's order, separators and padding, and `resolvedOptions` reports the widths as Node does. Month and weekday names are written as Node writes them (long, short and narrow, standalone and after a day, with the genitive months of Russian and Ukrainian), and a time after a month name is joined as each language does (`в` in Russian, `о` in Ukrainian, `um` in German, `à` in French, `a las` in Spanish). A narrow month with a weekday, a short weekday with a month and no day, and a weekday with a month and a year but no day are refused with a `RangeError`, as are `dateStyle`, `timeStyle`, `hour12: true`, the zone name, and other regions such as `de-CH`. `en-GB` and `en-DE` write dates day first (a short September is `Sept`), with the 24-hour clock, in the option sets checked against Node (numeric, month-name and weekday dates with or without a time, times, and `dateStyle` and `timeStyle` other than the zone names), for `Intl.DateTimeFormat` and the three `toLocale` methods, with `hourCycle: "h24"` writing midnight as 24 when an hour is asked for; any other option set (a 12-hour clock when an hour is written, a weekday with a time and no date, a narrow weekday or month, a zone name) is written as en-US and reported as `en-US`, as before, and a range (`formatRange`) for these tags is written as en-US text. An English date with an hour and seconds but no minute is written with the seconds in parentheses after the rest (`10 PM UTC (second: 59)`), and a `fractionalSecondDigits` beside them is written as Node writes it (left out, after the seconds when the hour comes last, or alone between `├F14:` and `┤` for one digit with two-digit seconds), also in `en-GB` and `en-DE`.
- Writes dates with `toLocaleString`, `toLocaleDateString` and `toLocaleTimeString` the way English (United States) does: the options `weekday`, `year`, `month`, `day`, `hour`, `minute`, `second`, `fractionalSecondDigits`, `hour12`, `hourCycle`, `dateStyle`, `timeStyle` and `timeZoneName`, in local time, in UTC, or in any time zone by name (`timeZone: "Asia/Tokyo"`, with the zone names the machine's time zone data gives). The Swedish and `en-CA` date as `2024-03-05` (the usual way to ask for an ISO date), with the Swedish `2024-03-05 15:07:09` and `15:07:09`, is written for `toLocaleDateString`, `toLocaleString`, `toLocaleTimeString` and `Intl.DateTimeFormat` with no options but `timeZone` (or a numeric year with a numeric or two-digit month and day); any other option set of them is written as en-US. Another language, an era or a day period gets the engine's plain output, which `formatToParts` gives as one literal part; so does a weekday with a narrow month, a day with a year and no month, and an hour with a second or a fraction of a second and no minute, which Node writes with the missing field named in brackets or in a box
- Ends `Date.prototype.toString` and `toTimeString` with the name of the machine's time zone in brackets, as Node does
- Has `crypto.subtle.digest` (SHA-1, SHA-256, SHA-384 and SHA-512; nothing else of `crypto.subtle`), `crypto.getRandomValues` and `crypto.randomUUID`. The numbers are well spread and differ from run to run, but they come from a small generator inside the sandbox and are not secure; do not use them for secrets
- Takes code pasted in a fenced block of three or more backticks or of tildes, with or without a language name (a space before it is fine). When a message has text around its block, the block is what runs, as Telegram marks it, in a private chat as in a group reply
- In a private chat, runs a `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts` file sent as a document, with the same limits as a message, and answers as a reply to the file
- Runs code in group chats when it is asked to: `/run 1 + 1`, `@your_bot_name 1 + 1`, `/run` or `@your_bot_name` as the caption of a `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts` file, or `/run` as a reply to a message that has the code (the part of it that you select as a quote, if you do) or to such a file. It ignores everything else that is said there
- Prints results and `console` output the way Node does: `Map(2) { 'a' => 1 }`, class instances, errors (a subclass of `Error` by its class: `ValidationError: bad input`), cycles, and a proxy as `Proxy(` its target `)` without running its traps. The items of a Map or Set iterator are not shown (`[Map Iterator] { <items unknown> }`), because reading them would use them up
- Besides `console.log` and friends it has `console.table`, `assert`, `count`, `group` and `time`
- Reports the line an error came from, and for a syntax error shows that line with a caret under the column (a line longer than 80 characters is cut around the column). When an error is printed or turned into text with `String(error)`, a template or `+`, reading or writing a property of `undefined` or `null`, a name that is not defined, a private field that the object does not have (read or written, as the line says), a private method or accessor used on an object of another class (named after the class that declares it), a call of `void 0`, a property defined on or added to a frozen object (named from the line), `push`, `unshift` and `pop` on `Object.freeze([...])` written out on the line (`Cannot add property 2, object is not extensible`), a property set on a number, boolean or bigint literal in strict code (`Cannot create property 'x' on number '1'`), `Object.defineProperty` of a property that cannot be redefined, with the key written as a string on the line (`Cannot redefine property: a`), a Set method given a value that is not a set, a strict-mode `delete` of a property of an object held by a `const` (`Cannot delete property 'a' of #<Object>`), a write to a read-only property of an object held by a `const` (a literal, an array or an instance of a class, frozen or not), Object.groupBy and Map.groupBy given null or undefined, `Promise.withResolvers` given a value that is not an object, an object pattern given null or undefined (`Cannot destructure property 'a' of 'null' as it is null.`, worded only where the program gives the value exactly: a literal, a name declared once with one and used nowhere else, or the first parameter of a function called once with nothing, undefined or null; other destructuring keeps the engine's text), a `Reflect` method or `Object.getPrototypeOf` given a value they refuse (`Reflect.has called on non-object`), `Object.freeze` of a typed array with elements, `new Iterator()`, a `reduce` of a done iterator with no initial value, `normalize` with a form that is not one, a derived constructor that returns a primitive, `super()` called twice, `arguments.callee` and `caller` read where they are restricted, a Date getter called on something that is not a date and `toJSON` on a value with no `toISOString`, and an assignment to a const, a call of a name or a chain of names that is not a function (and a call of a parenthesised name, chain, or two of them joined by `||`, `&&`, `??` or a comma, such as `(a || b) is not a function`) (`obj.run is not a function`, or `f(...).go` for a call of a result), a variable used before its `let`, a name, a number literal (named by its value, so `1.50` is `1.5`), or an object literal with key: value properties that is not iterable in a for-of loop, a spread or an array pattern (named as `{(intermediate value)}`), an array spread or an array pattern, a spread in the arguments of a call (`Math.max(...5)` says the spread needs an iterator), a Map, a Set, a WeakMap or a WeakSet given a number, a boolean, a BigInt or an object literal (`new Set(5)` says the value is not iterable and gives its type), `Array.from`, a parameter pattern or an array pattern over a property given undefined or null (`undefined is not iterable (cannot read property Symbol(Symbol.iterator))`), a symbol turned into a string or number, a method of `Symbol.prototype` called on a value that is not a symbol, an object that cannot become a primitive value, `reduce` of an empty array, an invalid array length and an index that `with` is given out of range, an invalid date, a malformed URI and `Object.keys` and the like given null or undefined are worded as Node words them (`Cannot read properties of undefined (reading 'x')`); `error.message` itself keeps the engine's wording for these, except for the errors of `JSON.parse` and `JSON.stringify` (a value that holds itself), `String.prototype.repeat`, the digits and radix of the number methods, `BigInt` and the URI functions, which have Node's message in `error.message` as well, as do the errors of code that stops too early

## TypeScript

A snippet that does not run as JavaScript is read as TypeScript, and its types are removed before it runs. Code that runs as JavaScript is never changed. Types are not checked: `const n: number = "a"` runs and gives `a`.

An empty `export {};`, which TypeScript uses to make a file a module, is left out of a snippet, so the snippet runs. An export with a name is still refused. A snippet that has an empty export and a top-level `return` runs as a script, like any snippet without exports, so it is not in strict mode the way a module is.

Errors point at what you wrote: a runtime error gives the line of your code, and a syntax error shows that line with a caret under its column, also when types come before it. A runtime error inside a statement that spans lines gives the line of the part that failed, found from the place the engine reports. The exception is code that awaits or returns at its top level, and an error whose name is on more than one line: there it gives the line the statement starts on.

Supported, with the same meaning as in `tsc`:

- Annotations, `interface`, `type`, generics on functions, classes and calls, `as`, `satisfies`, `!`, `let x!: T`, optional parameters, overload signatures, `declare`, `abstract` classes and members, index signatures, `unique symbol`, `asserts`, `infer`, template literal types, `this` parameters, `implements`, `override` and `readonly`, `<T,>(x: T) => x` and `<number>value`
- `enum` (regular, `const`, string and computed members, reverse mapping), `namespace` with exported members, and parameter properties such as `constructor(private x: number)`
- `declare module`, `declare global` and triple-slash directives, which are erased and so run

Not supported, and refused with one line:

- Decorators, `accessor` and `using` (`decorators, accessor and using are not supported`)
- `import type` and `export type`, which get the same hint as `import` and `export`
- `import x = require(...)` and `export = x`, which get the same hint as `import` and `export`
- JSX, such as `<div />` or `<>text</>`, which gets the one line `JSX is not supported`, since the sandbox has no element syntax

## How Output Compares With Node

Measured with `bun run compat` against Node 26.13.0: 1669 snippets in `scripts/node-diff/corpus`, run once by Node with `console.log` and once by the sandbox, both at a depth of 3 (what the sandbox shows; Node's own default is 2). 1647 match exactly (99.6%). The corpus covers the inspect and console test inputs, hand-picked containers, errors and iterators, generated runs of line width, grouping, nesting and numbers, template literals, JSON, dates, null-prototype objects, generators, classes, proxies, reflection, weak references, namespaces, functions and the console forms. To reproduce it, see [Running the comparison](#running-the-comparison).

| Group (corpus file) | Snippets | Exact |
| --- | ---: | ---: |
| Basic: inspect and console inputs, containers, errors, formats (`basic.txt`) | 56 | 56 |
| Built-ins, console forms, prototypes, text and numbers (`builtins.txt`) | 125 | 122 |
| Options of console.dir: depth and showHidden (`console-options.txt`) | 26 | 26 |
| Options of console.dir that set a limit: maxArrayLength, maxStringLength, compact, breakLength, and combinations (`console-dir-options.txt`) | 13 | 13 |
| Edge cases: prototypes, tagged objects, console table, dir, count (`edge.txt`) | 101 | 99 |
| Targeted at single formatting rules (`targeted.txt`) | 89 | 87 |
| Accessors and descriptors, frozen and sealed objects, key order and quoting (`accessors.txt`) | 65 | 65 |
| Errors nested in containers: causes, aggregates, extra fields, classes (`errors-containers.txt`) | 41 | 41 |
| Collections, iteration, sparse and long arrays, typed arrays, buffers (`collections.txt`) | 51 | 51 |
| Primitives, quoting, numbers, boxed values, symbols, dates (`primitives.txt`) | 44 | 44 |
| Console methods: format specifiers, groups, tables, counts, asserts (`console-methods.txt`) | 67 | 67 |
| Custom inspect methods under `Symbol.for('nodejs.util.inspect.custom')` (`custom-inspect.txt`) | 17 | 17 |
| Values in nested positions, binary data, functions, classes, globals (`values.txt`) | 133 | 133 |
| Messages of the errors JSON.parse and JSON.stringify throw (`errors-json.txt`) | 11 | 11 |
| Other errors the engine words differently: BigInt, constructors, weak collections (`errors-engine.txt`) | 38 | 38 |
| Programs of the kind beginners send: string, array, object, number, loop and function methods, JSON, dates, regular expressions, circular values (`beginner-methods.txt`) | 47 | 47 |
| Classes and prototypes: inheritance, private and static members, mixins, errors, proxies, weak collections (`beginner-classes.txt`) | 17 | 17 |
| Async programs: event loop order, timers, promise combinators, generators and iterators, async iteration, abort and events (`beginner-async.txt`) | 15 | 15 |
| Web globals: atob and btoa, TextEncoder, URL and URLSearchParams, URI functions, crypto, structuredClone, performance, Buffer, typed arrays, Blob, events (`beginner-web.txt`) | 16 | 16 |
| Console programs: table, group, count, assert, format specifiers, quoting and escapes, depth, maps and sets, getters, long values, dates and symbols (`beginner-console.txt`) | 15 | 15 |
| Number formatting and conversion, BigInt in strings, BigInt.asUintN, toString in a radix, sorting with and without a comparator, string methods (`numbers-sorting.txt`) | 29 | 29 |
| Dates: parsing, arithmetic, the shape of the Date constructor, the clock around a sleep, UTC accessors, locale formatting in en-US; regular expressions; labels, tagged templates, optional chaining, generators, async iteration, AggregateError, toPrimitive, circular and deep values (`dates-regex.txt`) | 33 | 33 |
| Whole programs of the kind people send: recursion, primes, sorting algorithms, matrices, closures and this, destructuring, JSON, classes, queues and trees, async workers, coercion tables, bit operations (`programs.txt`) | 27 | 27 |
| Error handling programs: custom errors and causes, finally and return order, thrown non-errors, error properties and conversion, promise rejections, retry, JSON.parse messages, console.error and format specifiers, caught errors turned into text (`errors-programs.txt`) | 20 | 20 |
| Text and Unicode: case mapping, normalization, grapheme segmentation, escapes and quoting in output, string methods, Intl number, plural, list and relative-time formats, CSV parsing, slugs, Unicode property escapes (`text-unicode.txt`) | 14 | 14 |
| Event loop order: microtasks and timers, async functions and awaited thenables, promise combinators, intervals, clearing, ties in delays, async generators, races between awaits, finally (`event-loop.txt`) | 19 | 19 |
| Language features: getters and setters, Symbol.toPrimitive, tagged templates, labels, optional chaining and logical assignment, generators, async iteration, rejection reasons from combinators, circular and deep values, classes and mixins, weak collections, proxies, newer array and object methods, scoping and hoisting (`language-features.txt`) | 14 | 14 |
| Format specifiers `%s %d %i %f %j %o %O %c %%` on 59 kinds of value: numbers, signed zero, strings that are numbers, Infinity, BigInt, Symbol, arrays, objects with valueOf and toString, dates, functions, classes, collections, boxed primitives, typed arrays, holes, getters, and the arguments left over (`format-specifiers.txt`) | 59 | 59 |
| Console methods in programs: `table` with every kind of row and cell, `group` indentation with multi-line values, `count` and `countReset`, `assert` formatting, `dir` with depth and showHidden, calls with no or odd arguments, detached and bound methods (`console-calls.txt`) | 12 | 12 |
| How values are laid out: accessors and toStringTag, nested collections, long typed arrays and arrays, holes, objects with many keys and the line width, quotes in strings and keys, circular references, errors with properties and causes, boxed primitives, functions with properties, classes, weak collections, generators, promises in each state, depth limits, prototypes (`inspect-layout.txt`) | 17 | 17 |
| Interview puzzles: closures in loops, this binding, hoisting, coercion and == tables, floating point, array holes, typeof and instanceof, getters on prototypes, labels, map with parseInt, sort defaults, event-loop ordering, promise chains, strings, dates, classes, generators, operators (`interview-puzzles.txt`) | 26 | 26 |
| More interview programs: BigInt, regular expressions, Reflect and descriptors, number methods, async workers and timers, debounce and throttle, array methods, dates and Intl, symbols, special numbers, constructor functions and prototypes, small algorithms, hoisting and return values, object spread, string puzzles, grids, structuredClone, lazy getters and proxies (`interview-programs.txt`) | 21 | 21 |
| Binary data programs: DataView reads and writes, typed array methods and conversions, views sharing a buffer, resizable and transferred buffers, long typed arrays, TextEncoder and TextDecoder, base64 and hex, bit sets, grids, float rounding (`binary-data.txt`) | 14 | 14 |
| RegExp.escape on punctuation, white space, surrogates, non-ASCII letters and non-strings (`regexp-escape.txt`) | 1 | 1 |
| Newer built-ins: iterator helpers and Iterator.from, generators with return and throw, Set methods, Object.groupBy and Map.groupBy, Array.fromAsync, Promise.withResolvers and Promise.try, the v flag and regular expression modifiers (`iterators-sets-grouping.txt`) | 9 | 9 |
| Intl in en-US: NumberFormat currency, percent, compact, scientific and unit, DateTimeFormat with a fixed time zone, PluralRules, ListFormat, RelativeTimeFormat, Segmenter, Collator and DisplayNames (`intl-en-us.txt`) | 12 | 12 |
| Plural categories in Russian, Ukrainian, Azerbaijani, Turkish, German, French and Spanish, cardinal and ordinal, with fraction digits (`plural-languages.txt`) | 14 | 14 |
| List joining words in Russian, Ukrainian, Azerbaijani, Turkish, German, French and Spanish, conjunction, disjunction and unit in each style, with the parts (`list-languages.txt`) | 7 | 7 |
| resolvedOptions of NumberFormat, DateTimeFormat, Collator, PluralRules, ListFormat, RelativeTimeFormat, Segmenter and DisplayNames, with defaults and option sets (`resolved-options.txt`) | 8 | 8 |
| PluralRules selectRange in Russian, Ukrainian, Azerbaijani, Turkish, German, French and Spanish, cardinal and ordinal, with errors (`plural-ranges.txt`) | 7 | 7 |
| NumberFormat and toLocaleString in the seven languages: separators, percent, NaN, grouping of Spanish, parts and locale echo (`number-languages.txt`) | 2 | 2 |
| Dates and times in the seven languages: numeric forms, padding, resolved widths and parts (`date-languages.txt`) | 2 | 2 |
| Month and weekday names in the seven languages, standalone and after a day, with a date and with the weekday (`date-names-languages.txt`) | 2 | 2 |
| Month names with a time in the seven languages, each language's joiner, the weekday with a month, and the time in Intl.DateTimeFormat (`date-names-time-languages.txt`) | 2 | 2 |
| DisplayNames script names in English, unknown codes and invalid shapes, and ListFormat in the English regions that read as English (`script-names-list-regions.txt`) | 2 | 2 |
| Classic programs people paste: fizzbuzz, memoized fibonacci, binary search, sorts, sieve, anagram grouping, matrix rotation, deep clone, debounce with timers, LRU cache, linked list, BFS and DFS, permutations (`classic-algorithms.txt`) | 9 | 9 |
| Async errors and the stack left after an await, cause and no-stack errors (`async-stacks.txt`) | 3 | 3 |
| Class accessors and static getters and setters, private fields, read-only assignments (`classes-accessors.txt`) | 12 | 12 |
| Private members, static blocks, `#x in`, labels and generators in classes (`classes-generators-labels.txt`) | 68 | 68 |
| Error causes and AggregateError, in printed and property form (`error-cause-aggregate.txt`) | 11 | 11 |
| Object.groupBy, Map.groupBy and Promise.withResolvers (`groupby-withresolvers.txt`) | 16 | 16 |
| Date edges: the range limits, invalid dates, leap days and ISO output (`intl-date-edges.txt`) | 23 | 23 |
| Iterator helpers, Iterator.from and reductions over iterators (`iterators-clone-text.txt`) | 20 | 20 |
| JSON.stringify with replacers, key lists, indentation and toJSON (`json-replacers.txt`) | 23 | 23 |
| Negative zero, number formatting and conversion, and regular expressions (`numbers-regex-typed-text.txt`) | 69 | 69 |
| Proxy traps and reflection, including the order of key listing (`proxy-reflect.txt`) | 15 | 15 |
| structuredClone of dates, maps, sets, classes and cycles (`structured-clone.txt`) | 5 | 5 |
| Symbol.species and BigInt in arrays and formatting (`symbol-species-bigint.txt`) | 15 | 15 |
| WeakRef and FinalizationRegistry (`weakref-finreg.txt`) | 6 | 6 |
| Azerbaijani and Turkish alphabets in sorts, pairs, case and sensitivity (`collation-azerbaijani-turkish.txt`) | 14 | 14 |
| Total | 1669 | 1662 |

Deliberate differences, with the reason:

- Nested objects are shown three levels deep, Node shows two: a little more is visible without asking.
- Errors have their header and no stack frames, so there are no `at` lines and the paths of the bot are not shown.
- The items of a Map, Set or weak collection are not read, so an iterator shows `<items unknown>`: reading would use them up.
- `console.table` cuts rows, columns and long cells, and `console.dir` cuts a long string, so one reply stays short.
- A getter that throws in `console.table` shows `[Unreadable]`: a formatting error does not end the run.
- A promise still pending when the program ends is an error: the sandbox waits for the result of the run.
- A listener that throws does not stop the run, because events have no event loop behind them.
- `globalThis` and `console` have the names the sandbox provides, not Node's, and `Atomics` is not provided.
- `fetch`, `Request`, `Response`, `Headers`, `FormData`, `navigator`, `MessageChannel`, `BroadcastChannel` and `WebAssembly` are not provided, so a program that names them gets a `ReferenceError`: the sandbox has no network and no host APIs.
- A program that starts with `{ a: 1 }` shows the object, as a REPL does.
- A lone surrogate in a string printed on its own is written as U+FFFD, so the text sent to Telegram is well-formed; Node escapes it as `\ud83d`. Inside an array or object the sandbox escapes it, as Node does.

Known gaps, not fixed yet:

- A call that a built-in makes with a value that is not a function, such as `[1].map(3)`, is `TypeError: not a function`, where Node names the value. A class called without `new`, and an object destructuring of null or undefined, keep the engine's wording.
- A value that is not iterable and not a name, a number literal or an object literal on its line keeps the engine's wording, `value is not iterable`: `for (const x of {a() {}})`, and a Map, a Set or a weak collection given a name, since the engine does not say the value it was given.
- `error.stack` has no `Name: message` line above its frames. The engine writes the stack when the error is made, and wrapping the error constructors to add the line would cost every program that makes an error. Printing an error, `String(error)` and `error.message` are not affected.
- `Array.prototype.sort` with a comparator that gives no consistent order, such as `(a, b) => a > b`, gives V8's result for arrays of fewer than 64 elements. The calls a comparator that logs its arguments sees are V8's too: `sort` of fewer than 8 elements inserts them one by one, and from 8 elements on, like `toSorted`, starts from the run the array begins with. A typed array of fewer than 64 elements sorted with a comparator is compared in V8's order too (merging halves from the left); a longer one is left to the engine, whose sort is about four times quicker than the one done here (100,000 numbers: about 120 ms against about 520 ms). A longer array is sorted by the engine's merge sort, where V8 uses a merging insertion sort, so the two can differ for such a comparator.
- A recursion that goes through a callback of a built-in is cut sooner than a plain one, which runs at least 2,000 calls deep: about 800 levels through `forEach` or `map`, 760 through `reduce` and 470 through the function given to `replace`. The stack of the host runs out before the engine's own limit does, so the run ends with `RangeError: Maximum call stack size exceeded`, and a `try` around the call does not always catch it (it caught it once in six runs of `function f() { [1].forEach(f) } try { f() } catch (e) {}`); a plain recursion is always caught.
- A closure made in a default parameter, such as `function f(a, c = () => a) { a = 10; return c(); }`, sees the value the argument had when the function was called (1 here), where Node returns 10. The engine keeps a separate copy of the parameter for the body.
- Spreading a string into an object, `{ ..."hi" }`, gives `{}`, where Node gives `{ '0': 'h', '1': 'i' }`. `Object.assign({}, "hi")` is right.
- `console.dir` reads `depth`, `showHidden`, `maxArrayLength`, `maxStringLength`, `breakLength` and `compact` as a number, `false` or `true` (any other value, or `undefined` given on purpose, lays out like 0, as in Node; a `breakLength` that is `undefined` or not a number never breaks a line; with `true`, a property value of an object wider than 80 characters goes on the line after its key, as in Node), `sorted` as a flag or a comparator (any other value throws, as in Node), and `customInspect` as a flag (off unless asked for, as in Node, so `console.dir` shows an object that has an inspect.custom method as it is) `numericSeparator` as a flag, and `getters` as a flag or `"get"` or `"set"`, which run the getters that are asked for and show what they return after the label, as in Node (`[Getter: 1]`, `[Getter] { x: 1 }`, `[Getter: <Inspection threw ([Error: x])>]`). With `showHidden`, the accessors and plain values that the prototypes of a class instance hold (up to three levels, not past a built-in) follow its own properties in brackets, and methods are left out, as in Node.
- The wording of a frozen object, a private method and a Set method is taken from the line the error was thrown from, and is left to the engine where the line does not name the key or the class once: a line with a quote does not name a property assigned to, a class with two private methods of the same name is not named, and a Set method given an object whose size is not a number is worded as given a value that is not an object.
- A write to a read-only property keeps the engine's `'a' is read-only` where the object is not a `const` declared once with a literal, an array or `new` of a class on the same program: a parameter, a `let` that is assigned, a function, or a string. Node names the object by its constructor there.
- Extra properties of a WeakMap or a Promise are not shown (`Promise { 1, extra: true }` in Node).
- `%o` on an error does not show its hidden properties, such as `[stack]` and `[message]`: Node prints them after the stack frames, and the sandbox shows no frames.
- Properties added to a typed array longer than 100,000 items are not shown: listing its keys would make one for each item. Shorter ones show them after the items, as Node does.
- A `%s` with an object whose `toString` throws is shown as the object, where Node stops the whole call. A test pins this, so it stays until it is decided.
- The iterator of `Map.prototype.entries()` and of `Set.prototype.entries()` is named `Map Iterator` and `Set Iterator`, where Node says `Map Entries` and `Set Entries`: the sandbox cannot tell the kind without using the iterator.
- An object whose prototype chain has no constructor, such as `Object.create(Object.create(null))`, is shown as a null-prototype object, where Node adds the prototype after `Object <…>`.
- A class instance whose prototype was removed prints as `[Object: null prototype]`; Node names the class it was made by, which the engine does not keep.
- An async or generator function whose prototype is not the one of its kind is shown as a plain function, where Node names its kind.
- A number above 2^53 with a `roundingIncrement` can differ from Node in its digits, as Node rounds a decimal form of the number that the sandbox does not reproduce: `12345678901234567890` with a step of 2 is `12,345,678,901,234,568,000` in Node and `12,345,678,901,234,567,000` here, and `1e308` with a step of 5000 is `99,999,...` in Node and `100,000,...` here.
- A rejected promise that nothing handles does not stop the run, where Node stops with the error. The engine does not report such a rejection, so the sandbox only shows it when it is the value of the run; otherwise the run gives its own result, as if the rejection had been handled. An error thrown by a timer does stop the run, as in Node.
- A caught `e.message` of the engine keeps the engine's wording for the arguments of the newer built-ins (the iterator helpers, the Set methods, `Object.groupBy`); Node's wording is only given when the error is printed, turned into text with `String(error)`, a template or `+`, or uncaught, as for the other built-ins above.
- `Atomics`, the legacy `RegExp.$1` to `$9` and `RegExp.lastMatch`, `Error.stackTraceLimit`, `Error.prepareStackTrace`, `Iterator.prototype[Symbol.dispose]` and the web streams, `fetch`, `Performance*` and `Crypto*` classes of Node are not provided.
- A `Float16Array` holding NaN stores the engine's NaN bits (`7c01`), where Node stores `7e00`; the printed values are the same.
- `Temporal` is not provided yet. `Math.sumPrecise` is provided, which Node 26 does not have.

### Running the comparison

`bun run compat` runs each snippet of `scripts/node-diff/corpus` in the sandbox and in Node 26, and prints how many match. It needs a Node 26 on your machine, named by `NODE26`; it is not part of `bun test` and CI does not run it.

```bash
NODE26=$HOME/.nvm/versions/node/v26.13.0/bin/node bun run compat
NODE26=wsl:/home/user/.nvm/versions/node/v26.13.0/bin/node bun run compat   # Node inside WSL, run from Windows
bun run compat -- --verbose    # also prints each snippet that differs, with both outputs
```

To add snippets, append them to a corpus file, separated by a line that holds only `---8<---`. Each snippet is one program; its output is what `console.log` writes.

## Security

- Fresh WebAssembly instance and QuickJS runtime per execution; nothing survives into the next run
- Runs in a separate process that has none of the bot's configuration. A run that has not reported back 150 ms after its timeout gets the process killed and replaced (400 ms if the process has not yet started it), so even a single native call that never returns cannot hold the bot or keep eating memory
- Hard memory cap on the WebAssembly heap (QuickJS's own limit does not see large allocations in the Emscripten build)
- Timeout enforced by the engine's interrupt handler, with a clock that starts when the guest does
- Output is bounded inside the sandbox: at most 50 console lines of 2000 characters and a 4000-character result, whatever the code prints
- No Bun/Node host APIs exposed to guest code; the formatter captures the built-ins it needs before user code runs
- Per-user rate limits; a run that times out is charged as three requests. On top of that, each user has a budget of sandbox time, shared by private messages and inline queries, so one account cannot keep the sandbox busy for long

| Limit | Value |
| --- | --- |
| Time per run | 700 ms |
| Guest memory | 64 MB |
| Nested calls | at least 2,000 deep |
| Code length | 2000 characters |
| Console lines | 50, up to 2000 characters each |
| Result | 4000 characters |
| Private chat | 5 runs per 10 s |
| Inline | 12 runs per 10 s |
| Sandbox time per user | 1 s per 10 s, private and inline together |

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Running It Locally

You need:

- [Bun](https://bun.sh) 1.3.10 or newer (CI runs 1.3.10 and 1.4.4). Node is not needed.
- A Telegram bot token, see below.
- Network access to the Telegram API. The bot uses long polling, so no public URL or webhook is required.

```bash
bun install
cp .env.example .env
```

Put your token in `.env`:

```env
BOT_TOKEN=your_telegram_bot_token
```

Start the bot:

```bash
bun run start
```

It prints `Bot started as @your_bot_name` once it is polling. Bun loads `.env` from the directory it is started in, so start the bot from the project folder, or name the file with `bun --env-file=/path/to/.env src/index.ts`. The sandbox process is started without `.env` and without the rest of the bot's environment.

### Getting a bot token

1. Open [@BotFather](https://t.me/BotFather) in Telegram and send `/newbot`.
2. Pick a display name, then a username that ends in `bot`.
3. BotFather replies with a token that looks like `<digits>:<letters, digits, _ and ->`. Put it in `.env`. Anyone who has the token controls the bot, so do not commit it.
4. For inline mode, send `/setinline`, choose your bot and give it a placeholder such as `1 + 1`.

### Running the checks

```bash
bun test
bun run typecheck
```

The tests need no token and no network.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Runs `src/index.ts` (the same as `start`; there is no file watcher) |
| `bun run start` | Runs `src/index.ts` |
| `bun run test` | Runs the test suite (`bun test`) |
| `bun run typecheck` | Type-checks `src`, `test` and `scripts` with `tsc --noEmit` |
| `bun run bench` | Starts the sandbox the way the bot does and prints startup time, first-run latency and warm p50/p95 for a few typical programs. `--runs=150` sets how many runs each latency measurement takes |
| `bun run soak` | Starts the real bot against a local stand-in for the Telegram API and prints start-up time, the memory of the bot and its sandbox process, and how a burst of messages is answered. `--starts=7` sets how many starts are timed, `--messages=300` the size of the burst, `--users=60` how many users send it, `--latency=30` the milliseconds each call to the stand-in takes, and `--limit=30` makes it refuse sends above 30 a second, as Telegram does |
| `bun run compat` | Compares the sandbox output with Node 26 for every snippet in `scripts/node-diff/corpus`; needs `NODE26`, see [Running the comparison](#running-the-comparison) |

## Configuration

The only setting read from the environment is the token:

| Variable | Required | Meaning |
| --- | --- | --- |
| `BOT_TOKEN` | yes | Telegram bot token from @BotFather, as `<digits>:<letters, digits, _ and ->`. The bot stops at start with a one-line message when it is missing, malformed, refused by Telegram or when Telegram cannot be reached |

Everything else is a constant in the source, so a change to a limit is a code change and goes through review and tests:

| What | Where |
| --- | --- |
| Time per run, guest memory, stack size, code length, minimum inline query length, rate limits, sandbox time per user, how many updates run at once | `src/config/env.ts` |
| Console lines, console line length, result length | `src/bot/createBot.ts` |
| Defaults used by the sandbox on its own (the benchmark, the tests) | `src/services/sandbox/types.ts` |

If the sandbox process cannot be started on your machine, the bot logs it and runs QuickJS inside its own process instead. That keeps the interrupt handler and the memory cap but not the hard kill, so look for `Sandbox process is unavailable` in the log before you expose a bot to other people.

## What It Prints

One line per event, and never the code people send or the answers built from it:

- `Bot started as @name`, once it is polling
- `Last 60s: ...`, a line of counts (updates, the most calls to Telegram waiting at once, waits for a 429, retries, runs, timeouts, the slowest run, memory) every minute while the bot is busy, and nothing while it is idle
- `Bot error in message#123: sendMessage failed with 429: ...`, when an update could not be handled: the kind of update and what failed, not what was in it
- `Could not publish the command menu: setMyCommands failed with ...`, when the menu cannot be published at startup; the bot keeps running without it
- `Could not get updates from Telegram, retrying: ...` (or `Telegram did not answer the poll in time, retrying`), once when polling starts to fail, and `Telegram answers again` once it works: nothing is printed for the retries in between
- `SIGTERM received` and `Stopped after N ms`, when the process is asked to end; it finishes the answers in progress first, for at most 8 s
- `Crashed: ...`, once, when an error nothing handled reaches the top; the token is taken out of it and the process exits with status 1, so a supervisor can start it again

## Project Layout

```text
src/bot/               grammY handlers, message formatting
src/security/          rate limiter and input guards
src/runtime/           calls to Telegram (spacing, retries), shutdown, logs
src/services/sandbox/  the QuickJS sandbox, its child process and the guest runtime
src/config/            limits and environment
src/utils/             MarkdownV2 escaping and text helpers
test/                  tests, run with bun test
scripts/               benchmark, soak test, fake Telegram API, Node comparison (scripts/node-diff)
```

[ARCHITECTURE.md](ARCHITECTURE.md) describes how a message becomes an answer and how the sandbox is put together.

## Usage

Private chat:

```js
1 + 1
```

```js
const user = { name: "Ada", tags: ["math"] };
user
```

```js
console.log("fetching");
const n = await Promise.resolve(41);
return n + 1;
```

```ts
const total: number = [1, 2, 3].reduce((a, b) => a + b, 0);
total
```

Edit the message and the answer is updated.

Or send a `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts` file: the bot runs its contents and answers as a reply to it.

Group chat:

```text
/run [1, 2, 3].map(n => n * 2)
```

Or reply to a message that has code in it, or to a `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` or `.cts` file, with `/run`, or send such a file with `/run` as its caption. The bot reads only what is addressed to it, so it works with Telegram's default privacy mode left on.

Inline mode:

```text
@your_bot_name 1 + 1
```

Note:

- Enable inline mode with `/setinline` in [@BotFather](https://t.me/BotFather), as [Getting a bot token](#getting-a-bot-token) shows
- Send `/help` for examples

## Contributing

Bug reports and pull requests are welcome. Before you open one, run `bun test` and `bun run typecheck`; CI runs the same two checks, with the tests spread over three processes. Keep a change to one thing, and add a test with it. Changes under `src/services/sandbox/` get extra care, because that code runs strangers' programs. [CONTRIBUTING.md](CONTRIBUTING.md) has the details.

## License

[MIT](LICENSE)
