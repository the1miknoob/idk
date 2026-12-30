// Reads plain sentences: "math homework friday 5pm" → a to-do called "math homework", Friday, 17:00.
// How: one small pattern after the other looks for its thing (a repeat, a date, a time …) and takes those words out. What's left over is the name.
// Runs in the page and in Node (needs when.js). Only loaded when somebody starts to type.
'use strict';
(function () {
  const When = typeof module !== 'undefined' ? require('./when.js') : window.When;
  const { dn, ymd, day, wd, len, monday, happens, nth } = When;

  const WD = 'sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday|nsday)?|thu(?:rs|r|rsday)?|fri(?:day)?|sat(?:urday)?', WDS = '(?:sun|mon|tues|wednes|thurs|fri|satur)days';
  const MO = 'jan(?:uary)?|feb(?:ruary|uary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
  const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, ninety: 90, 'a couple of': 2, 'a few': 3, other: 2 };
  const N = '\\d+(?:[.,]\\d+)?|a couple of|a few|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|ninety', count = w => WORDS[w] || parseFloat(w.replace(',', '.'));
  const HRS = 'hours?|hrs?|h', MIN = 'minutes?|mins?|m', TH = '(?:st|nd|rd|th)', LEAD = '(?:(?:due|on|by|before|until|till|til|from|starting|starts|start|since|for|at|this|the|coming|deadline)[ :]+)*';
  const wdOf = w => ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'].indexOf(w.slice(0, 2)), moOf = w => ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(w.slice(0, 3)) + 1;
  const ORD = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, last: -1 }, ORDS = 'first|1st|second|2nd|third|3rd|fourth|4th|last';
  const NAMED = [['christmas eve|xmas eve', 12, 24, 'Christmas Eve'], ['christmas(?: day)?|xmas', 12, 25, 'Christmas'], ["new year'?s eve|nye", 12, 31, "New Year's Eve"], ["new year(?:'?s)?(?: day)?", 1, 1, 'New Year'], ["valentine'?s(?: day)?", 2, 14, "Valentine's Day"], ['halloween', 10, 31, 'Halloween']];

  // ✏️ EDIT: words that tell what something is (add your own, with | between them)
  const TASK = /^(?:(?:please|pls|must|need to|have to|gotta|i need to|i have to|i must|don't forget to|dont forget to) )*(?:buy|call|phone|text|email|e-mail|mail|send|write|finish|read|study|learn|revise|review|clean|tidy|wash|pay|return|bring|pack|hand in|turn in|submit|print|fix|do|make|get|take|pick up|water|feed|order|book(?! club)|prepare|start|check|ask|tell|cancel|renew|update|upload|download|apply|sign|walk|vacuum|cook|bake|charge|reply|answer|find|plan|research|work on|wake|clear|sort|sell|build|draw|record|edit|memorize|solve|complete|replace|empty|mow|fold|iron|thank|wish|look|try|go|put|change|move|remember|stretch|drink|eat|floss|brush|meditate|practise|journal|backup|back up|delete|give|collect|register|sew|paint|save|set up|visit|help)\b/;
  const WORK = /\b(?:homework|hw|assignments?|essay|worksheets?|deadline|chores?|laundry|dishes|groceries|shopping|trash|garbage|rubbish|report|vitamins|pills|due)\b/;
  const MEET = /\b(?:meeting|dentist|doctor|appointment|party|soccer|football|basketball|volleyball|handball|baseball|tennis|hockey|swimming|ballet|dance|dancing|practice|training|rehearsal|lessons?|class|course|concert|movies?|film|cinema|theat(?:er|re)|dinner|lunch|breakfast|brunch|coffee|picnic|barbecue|bbq|games?|match|tournament|trip|flight|train|interview|exams?|tests?|quiz|sleepover|club|choir|band|orchestra|piano|guitar|violin|karate|judo|yoga|gym|church|shift|haircut|check-?up|meet|meetup|date|show|presentation|webinar|workshop|camp|excursion|conference|assembly|festival|field day)\b/;
  const LOOK = /\b(?:birthday|bday|b-day|anniversary|holidays?|vacation|christmas|xmas|new year|graduation|wedding|prom|halloween|easter|(?:summer|spring|winter|autumn|fall) break|last day of school)\b/, YEARLY = /\b(?:birthday|bday|b-day|anniversary)\b/;
  const EARLY = /\b(?:wake|get up|getting up|breakfast|school|bus|run|jog|jogging|alarm|sunrise|morning)\b/, LATE = /\b(?:dinner|movies?|film|cinema|party|concert|evening|tonight|night|bed|bedtime|sleep|disco|theat(?:er|re))\b/;

  const cache = new Map(), AFTER = '(?![a-z0-9\\u00c0-\\u024f]|[:.,]\\d)';
  const rx = src => { let r = cache.get(src); if (!r) cache.set(src, r = new RegExp(`(^|[^a-z0-9\\u00c0-\\u024f])(?:${src})${AFTER}`)); return r; };
  function look(low, src) { const m = rx(src).exec(low); return m && { from: m.index + m[1].length, to: m.index + m[0].length, v: m.slice(2), all: m[0].slice(m[1].length) }; }

  // ================= Dates =================
  // → { from, to, n: the day as a number, days?, name?, part?, week? } or null
  function soon(c, m, d, y) {   // the next time it's this date
    if (!(d >= 1 && m >= 1 && m <= 12)) return null;
    if (y) { y = +y; if (y < 100) y += 2000; return d <= len(y, m) ? dn(y, m, d) : null; }
    for (let k = 0; k < 9; k++) if (d <= len(c.y + k, m) && dn(c.y + k, m, d) >= c.t) return dn(c.y + k, m, d);
    return null;
  }
  const weekday = (c, w, which) => which === 'next' ? monday(c.t) + 7 + (w + 6) % 7 : c.t + (((w - wd(c.t) + 7) % 7) || (which === 'this' ? 0 : 7));   // (said on a Friday, "friday" means the next one, unless there's a time that's still to come: see below)
  const range = (a, b) => a != null && b != null && b >= a && b - a < 120 ? { n: a, days: b - a + 1 } : null;
  function plus(c, k, u) {
    if (/^d/.test(u)) return c.t + Math.round(k); if (/^w/.test(u)) return c.t + Math.round(k * 7); if (/^f/.test(u)) return c.t + 14 * k;
    const [y, m, d] = ymd(c.t), t = m - 1 + Math.round(k * (/^y/.test(u) ? 12 : 1)), yy = y + Math.floor(t / 12), mm = t % 12 + 1; return dn(yy, mm, Math.min(d, len(yy, mm)));
  }
  const by = (c, a, b, y, dot) => { a = +a; b = +b; const dmy = dot || (a > 12 ? true : b > 12 ? false : c.dmy); return soon(c, dmy ? b : a, dmy ? a : b, y); };
  const TO = ' ?(?:-|–|—|to|till|until|through) ?';
  const SURE = [   // dates with a month or a year in them
    [`(20\\d\\d)-(\\d\\d?)-(\\d\\d?)`, (c, v) => soon(c, +v[1], +v[2], v[0])],
    [`(${MO})\\.? (\\d\\d?)${TH}?${TO}(?:(${MO})\\.? )?(\\d\\d?)${TH}?(?:,? (20\\d\\d))?`, (c, v) => { const a = soon(c, moOf(v[0]), +v[1], v[4]); return a && range(a, soon({ ...c, t: a, y: ymd(a)[0] }, moOf(v[2] || v[0]), +v[3])); }],
    [`(\\d\\d?)${TH}?(?: (${MO})\\.?)?${TO}(\\d\\d?)${TH}?(?: of)? (${MO})\\.?(?:,? (20\\d\\d))?`, (c, v) => { const a = soon(c, moOf(v[1] || v[3]), +v[0], v[4]); return a && range(a, soon({ ...c, t: a, y: ymd(a)[0] }, moOf(v[3]), +v[2])); }],
    [`(${MO})\\.? ?(?:the )?(\\d\\d?)${TH}?(?:,? (20\\d\\d))?(?! ?[-–] ?\\d)`, (c, v) => soon(c, moOf(v[0]), +v[1], v[2])],
    [`(\\d\\d?)${TH}?(?: of)? ?(${MO})\\.?(?:,? (20\\d\\d))?`, (c, v) => soon(c, moOf(v[1]), +v[0], v[2])],
    [`(\\d\\d?)\\.(\\d\\d?)\\.(20\\d\\d|\\d\\d)?`, (c, v) => by(c, v[0], v[1], v[2], true)],
    [`(\\d\\d?)[/-](\\d\\d?)[/-](20\\d\\d|\\d\\d)`, (c, v) => by(c, v[0], v[1], v[2])],
  ];
  const REST = [
    [`(?:the )?day after (?:tomorrow|tmrw|tmr)`, c => c.t + 2],
    [`tomorrow|tommorow|tommorrow|tomorow|tomorro|tmrw|tmr|tmw|2morrow|2moro`, c => c.t + 1],
    [`today|2day`, c => c.t], [`tonight|tonite|2night`, c => ({ n: c.t, part: 'tonight' })],
    [`in (${N}) (days?|weeks?|fortnights?|months?|years?)|(${N}) (days?|weeks?|months?) from (?:now|today)`, (c, v) => ({ n: plus(c, count(v[0] || v[2]), v[1] || v[3]), week: /^w/.test(v[1] || v[3]) })],
    [`(?:next week (?:on )?(${WD})|(${WD}) next week)`, (c, v) => weekday(c, wdOf(v[0] || v[1]), 'next')],
    [`(${WD})(?:-|–| to | till | until | through )(${WD})`, (c, v) => { const a = weekday(c, wdOf(v[0]), 'this'); return range(a, a + (wdOf(v[1]) - wdOf(v[0]) + 7) % 7); }],
    [`(next |this |coming )?(${WD})`, (c, v, m) => (/^(sun|sat)$/.test(v[1]) && !really(c, m) ? null : { n: weekday(c, wdOf(v[1]), v[0] ? v[0].trim().replace('coming', 'this') : /\bthis $/.test(m.all.slice(0, -v[1].length)) ? 'this' : ''), wd: !v[0] })],
    [`next weekend`, c => monday(c.t) + 12], [`(?:this |the |at the |on the )?weekend`, c => wd(c.t) === 0 ? c.t : monday(c.t) + 5],
    [`(?:the )?end of (?:the |this )?(week|month|year)|end of next (week|month)`, (c, v) => { const [y, m] = ymd(c.t); return v[1] === 'week' ? monday(c.t) + 11 : v[1] ? dn(y, m + 1, len(y + (m === 12 ? 1 : 0), m % 12 + 1)) : v[0] === 'week' ? (monday(c.t) + 4 >= c.t ? monday(c.t) + 4 : monday(c.t) + 6) : v[0] === 'month' ? dn(y, m, len(y, m)) : dn(y, 12, 31); }],
    [`next (week|month|year)`, (c, v) => { const [y, m] = ymd(c.t); return v[0] === 'week' ? monday(c.t) + 7 : v[0] === 'month' ? dn(y, m + 1, 1) : dn(y + 1, 1, 1); }],
    ...NAMED.map(([src, m, d, name]) => [src, c => ({ n: soon(c, m, d), name })]),
    [`(\\d\\d?)/(\\d\\d?)(?! ?(?:cups?|of|tsp|tbsp|done|pounds?|lbs?|kg|litres?|liters?))`, (c, v) => v[0] === '24' && v[1] === '7' ? null : by(c, v[0], v[1])],
    [`(\\d\\d?)${TH}`, (c, v, m) => { if (!/\b(?:on|by|due|until|till|before|from|starting) /.test(m.all) && !(m.all !== v[0] && ends(c, m))) return null; let [y, mo] = ymd(c.t); for (let k = 0; k < 4; k++, mo++) { const t = dn(y, mo, 1), [yy, mm] = ymd(t); if (+v[0] >= 1 && +v[0] <= len(yy, mm) && t + +v[0] - 1 >= c.t) return t + +v[0] - 1; } return null; }],
    [`(${MO})`, (c, v, m) => /(?:in|by|until|till|before|from|starting|since) (?:the )?$/.test(m.all.slice(0, -v[0].length)) || /\bin $/.test(c.low.slice(0, m.from)) ? { n: soon(c, moOf(v[0]), 1), eat: /\bin $/.test(c.low.slice(0, m.from)) ? 3 : 0 } : null],
  ];
  const ends = (c, m) => !/[a-z0-9]/.test(c.low.slice(m.to).split('\x01')[0].replace(/^ (?:at|@|from) .*/, ''));
  function really(c, m) {   // "sun" and "sat" are also normal words: "buy sun cream", "SAT prep"
    const word = c.text.slice(m.to - 3, m.to), rest = c.low.slice(m.to);
    if (word === 'SAT' && /[a-z]/.test(c.text)) return false;
    return /^(?:on|by|due|until|till|before|from|this|at|for|next|coming|since) /.test(m.all) || /^[\s,]*$/.test(rest) || /^,? ?(?:\x01|at |@|\d|morning|afternoon|evening|night|noon)/.test(rest);
  }
  function findDate(c, low, list) {
    for (const [src, f] of list) {
      let m = null, r = null, l = low;   // (a word that only looks like a date is passed over, there may be a real one behind it)
      while ((m = look(l, LEAD + `(?:${src})`)) && (r = f({ ...c, low }, m.v, m)) == null) l = l.slice(0, m.from) + '\x02'.repeat(m.to - m.from) + l.slice(m.to);
      if (!m) continue;
      if (typeof r === 'number') r = { n: r }; if (r.n == null) continue;
      return { ...m, ...r, from: m.from - (r.eat || 0) };
    }
    return null;
  }

  // ================= Repeats =================
  const EV = '(?:every|each|evry|evrey|ever)', AND = '(?:,? and |, ?|,? ?& ?| ?\\+ ?| ?/ ?| )';
  const days = s => [...new Set((s.match(new RegExp(`(?:^|[^a-z])(?:${WD})`, 'g')) || []).map(x => wdOf(x.replace(/^[^a-z]/, ''))))];
  const REP = [
    [`${EV} (first|1st|third|3rd|fourth|4th|last) (${WD})(?: (?:of|in) (?:the|each|every|a) month)?|${EV} (second|2nd) (${WD}) (?:of|in) (?:the|each|every|a) month|(?:on )?(?:the )?(${ORDS}) (${WD}) (?:of|in) (?:every|each) month`, v => ({ f: 'm', nth: [ORD[v[0] || v[2] || v[4]], wdOf(v[1] || v[3] || v[5])] })],
    [`${EV} last day of the month|(?:on )?(?:the )?last day of (?:every|each) month`, () => ({ f: 'm', md: -1 })],
    [`(?:${EV} month|monthly)(?: on)?(?: the)? (\\d\\d?)${TH}?|(?:on )?(?:the )?(\\d\\d?)${TH} of (?:every|each) month|${EV} (\\d\\d?)${TH}(?: of the month)?(?! (?:${MO}|of))`, v => { const d = +(v[0] || v[1] || v[2]); return d >= 1 && d <= 31 ? { f: 'm', md: d } : null; }],
    [`${EV} (?:year (?:on )?(?:the )?)?(${MO})\\.? (\\d\\d?)${TH}?|${EV} (?:year (?:on )?(?:the )?)?(\\d\\d?)${TH}?(?: of)? (${MO})`, v => ({ f: 'y', on: [moOf(v[0] || v[3]), +(v[1] || v[2])] })],
    [`(?:(?:on |${EV} ))?(?:weekdays?|work ?days?|school ?days?)(?! (?:trip|test|party|off))`, (v, all) => /^(?:weekday|work ?day|school ?day)$/.test(all) ? null : { f: 'w', wd: [1, 2, 3, 4, 5] }], [`(?:${EV} |from )?mon(?:day)?${TO}fri(?:day)?s?`, () => ({ f: 'w', wd: [1, 2, 3, 4, 5] })],
    [`${EV} weekend|(?:on )?weekends`, () => ({ f: 'w', wd: [6, 0] })],
    [`${EV} (other |second |2nd |third |3rd |\\d+${TH} )?((?:${WD})(?:${AND}(?:${WD}))*)s?`, v => ({ f: 'w', n: !v[0] ? 1 : /^[t3]/.test(v[0]) ? 3 : parseInt(v[0], 10) || 2, wd: days(v[1]) })],
    [`(?:on )?((?:${WD})(?:${AND}(?:${WD}))+)`, v => ({ f: 'w', wd: days(v[0]) })],   // ("gym mon wed fri": every week)
    [`(?:on )?(${WDS}(?:${AND}${WDS})*)`, v => ({ f: 'w', wd: days(v[0]) })],
    [`${EV} (other|second|\\d+|two|three|four|five|six|ten) ?(days?|weeks?|months?|years?)`, v => ({ f: v[1][0], n: v[0] === 'second' ? 2 : count(v[0]) })],
    [`bi-?weekly|fortnightly|${EV} fortnight`, () => ({ f: 'w', n: 2 })],
    [`${EV} (morning|afternoon|evening|night)|nightly`, v => ({ f: 'd', part: v[0] || 'night' })],
    [`${EV} (?:single )?(?:day|date)|daily|everyday`, () => ({ f: 'd' })], [`${EV} week|weekly`, () => ({ f: 'w' })], [`${EV} month|monthly`, () => ({ f: 'm' })], [`${EV} year|yearly|annually`, () => ({ f: 'y' })],
  ];

  // ================= Times =================
  const T = '(\\d\\d?)(?:[:.]([0-5]\\d))? ?(am|pm|a\\.m\\.?|p\\.m\\.?)?', AT = '(?:(?:at|@|by|around|from|until|till|before|about|starting)(?: at)? ?)', HOUR = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
  const mk = (h, m, ap) => { h = +h; m = +(m || 0); ap = ap && ap[0]; if (ap === 'p' && h > 12) ap = ''; if (m > 59 || h > 24 || ap && (h > 12 || !h)) return null; return ap ? { at: (h % 12 + (ap === 'p' ? 12 : 0)) * 60 + m, sure: true } : { at: h % 24 * 60 + m, sure: h > 12 || h === 0 }; };
  function findTime(low) {
    let m;
    if ((m = look(low, `(from |between |at |@ ?)?${T} ?(-|–|—|to|till|til|until|and) ?${T}`))) {
      const [lead, h1, m1, a1, mid, h2, m2, a2] = m.v, marked = a1 || a2 || m1 && m2 || lead && (mid !== 'and' || /between/.test(lead));
      let a = mk(h1, m1, a1), b = mk(h2, m2, a2);
      if (marked && a && b) {
        if (a2 && !a1) { a = mk(h1, m1, a2) || a; if (a.at >= b.at && +h1 < 13) a = mk(h1, m1, a2[0] === 'p' ? 'am' : 'pm') || a; }
        else if (a1 && !a2) { b = mk(h2, m2, a1) || b; if (b.at <= a.at) b.at = (b.at + 720) % 1440; }
        if (/^0/.test(h1)) a.sure = true;
        return { ...m, ...a, end: b.at, endSure: b.sure };
      }
    }
    if ((m = look(low, `${AT}?(\\d\\d?)(?:[:.]([0-5]\\d))?(?: ?(am|pm|a\\.m\\.?|p\\.m\\.?)|([ap]))`))) { const r = mk(m.v[0], m.v[1], m.v[2] || m.v[3]); if (r) return { ...m, ...r }; }
    if ((m = look(low, `${AT}?([01]?\\d|2[0-4]):([0-5]\\d)(?: ?(?:h|uhr|hrs|o'?clock))?`))) { const r = mk(m.v[0], m.v[1]); return { ...m, ...r, sure: r.sure || m.v[0][0] === '0', colon: true }; }
    if ((m = look(low, `(?:at |@ ?)(?:([01]\\d|2[0-3])([0-5]\\d)(?: ?h(?:rs|ours)?)?|([01]?\\d|2[0-3])[.h]([0-5]\\d)|(1[3-9]|2[0-3])h)`))) return { ...m, ...mk(m.v[0] || m.v[2] || m.v[4], m.v[1] || m.v[3]), sure: true };
    if ((m = look(low, `${AT}?(half|quarter|five|ten|twenty|twenty[- ]five) (past|after|to|before) (\\d\\d?|${HOUR})`))) { const k = { half: 30, quarter: 15, five: 5, ten: 10, twenty: 20 }[m.v[0]] || 25, h = +(WORDS[m.v[2]] || m.v[2]); if (h < 13) return { ...m, at: (h * 60 + (/past|after/.test(m.v[1]) ? k : -k)) % 720, sure: false }; }
    if ((m = look(low, `at half (\\d\\d?|${HOUR})`))) return { ...m, at: (+(WORDS[m.v[0]] || m.v[0]) % 12) * 60 + 30, sure: false };
    if ((m = look(low, `${AT}?(noon|midday|midnight)`))) return { ...m, at: m.v[0] === 'midnight' ? 0 : 720, sure: true };
    if ((m = look(low, `${AT}(\\d\\d?|${HOUR})(?: ?o'?clock)?(?! ?(?:%|km|kg|euros?|dollars?|bucks|people|percent|places?|points?|years?|days?(?! after)|weeks?|months?|minutes?|mins?|hours?|times|pages?|${MO}))|(\\d\\d?|${HOUR}) ?o'?clock`))) { const w = m.v[0] || m.v[1], r = mk(WORDS[w] || w); if (r) return { ...m, ...r }; }
    return null;
  }
  const PART = { morning: ['am', 540], afternoon: ['pm', 900], evening: ['pm', 1140], night: ['pm', 1260], tonight: ['pm', 1200] };   // ✏️ EDIT: what time "morning" and so on mean when you don't say one (minutes after midnight)
  function hour(t, c) {   // "at 5" usually means the afternoon, "at 9" the morning
    if (t.sure) return t.at;
    const h = Math.floor(t.at / 60), pm = t.at + (h < 12 ? 720 : 0), am = h === 12 ? t.at - 720 : t.at;
    const r = c.part ? (c.part[0] === 'am' ? am : pm) : h === 12 || h === 0 ? pm % 1440 : c.early && h > 3 ? am : c.late && h > 4 && h < 11 ? pm : h < 6 || h === 6 && !(c.h24 && t.colon) || h === 7 && !t.colon && !c.h24 ? pm : am;
    return c.flip ? (r + 720) % 1440 : r;
  }

  // ================= The whole sentence =================
  // o: { dmy: day before month in 3/4, h24, off: Set of things to leave alone ('date', 'time', 'rep' …), flip: the other half of the day, kind: pick another kind }
  // → { kind: 'todo' 'event' 'remind' 'count' 'note' 'link' 'focus' 'habit' 'goal', text, day, at, mins, days, rep, list, pri, ms, url, target, unit, guess, parts }
  function read(text, now = new Date(), o = {}) {
    text = String(text).replace(/\s+/g, ' ').trim().slice(0, 400);
    const off = o.off || new Set(), t = When.today(now), cur = When.mins(now), parts = [], out = { kind: '', text, parts };
    if (!text) return out;
    let low = [...text].map(ch => { const l = ch.toLowerCase(); return l.length === ch.length ? l : ch; }).join('').replace(/[’‘`]/g, "'"), m;
    const c = { t, y: ymd(t)[0], dmy: !!o.dmy, h24: !!o.h24, flip: !!o.flip, text }, hush = low;
    const take = (m, type) => { parts.push({ type, from: m.from, to: m.to }); low = low.slice(0, m.from) + '\x01'.repeat(m.to - m.from) + low.slice(m.to); };

    // An address of a website
    if ((m = /^(?:(?:link|bookmark|site|website)[: ]+)?((https?:\/\/)?((?:[\w-]+\.)+([a-z]{2,}))(?::\d+)?([/?#]\S*)?)(?: (?:as |called )?(.+))?$/i.exec(text)) && !off.has('kind') && (m[2] || m[5] || /^(?:com|org|net|edu|gov|io|app|dev|info|tv|gg|me|co|xyz|ai|wiki|school|games|site|online|blog|shop|eu|[a-z]{2})$/i.test(m[4])) && !(m[6] && !/^(?:link|bookmark|site|website|https?:)/i.test(text)))
      return { ...out, kind: 'link', url: (m[2] ? '' : 'https://') + m[1], text: m[6] || '' };
    // The first words can say what it is
    let kind = '', said = 0;
    const first = (k, src) => { if (kind || off.has('kind')) return null; const m = new RegExp(`^(?:${src})(?:: ?| |$)`).exec(low); if (m) { kind = k; said = m[0].length; take({ from: 0, to: said }, 'kind'); } return m; };
    if (!off.has('kind') && ((m = /^(?:(?:start|set)(?: an?| the)? )?(?:focus|pomodoro|timer|focus timer|focus session)(?: (?:on |for )?(?!\d)([^\d]+?))?(?: for)?(?: (\d+) ?(?:m|mins?|minutes?)?)?$/.exec(low)) || (m = /^()(\d+) ?(?:m|mins?|minutes?) (?:timer|focus|focus timer|of focus)(?: on (.+))?$/.exec(low))) && (m[2] || !m[1] || /\bon /.test(low)))
      return { ...out, kind: 'focus', mins: m[2] ? Math.min(600, Math.max(1, +m[2])) : 0, text: (m[1] || m[3] || '').replace(/^for /, '').trim() };
    if ((m = first('note', 'note to self|note|notes(?=:)|idea(?=:)'))) return { ...out, kind: 'note', text: text.slice(said).trim() };
    first('remind', '(?:please )?(?:remind(?: me)?(?: to| about| that| of)?|reminder(?: to| for)?|set (?:an? )?(?:reminder|alarm)(?: to| for)?|alarm)');
    first('count', 'countdown(?: to| for| until| till)?|count down (?:to|until)|days (?:until|till|til|to)|how (?:many|long)(?: more)?(?: days| sleeps| weeks)?(?: left)? (?:until|till|til|to)|sleeps (?:until|till)');
    first('habit', '(?:new |my )?habit'); first('goal', '(?:new |my )?goal'); first('todo', 'to-?do|to do(?=:)|task(?=:)'); first('event', 'event(?=:)|appointment(?=:)|date(?=:)');

    // In 20 minutes, in an hour and a half
    if (!off.has('time') && (m = look(low, `in (${N}|half an) ?(${HRS}|${MIN}|seconds?|secs?)( and a half)?(?:,?(?: and)? (\\d+) ?(?:${MIN}))?|(${N}|half an) ?(${HRS}|${MIN}) from now|in (\\d+)h(\\d\\d)`))) {
      const [a, u, half, more, a2, u2, h, mi] = m.v, unit = u || u2 || 'h', k = h ? +h : (a || a2) === 'half an' ? .5 : count(a || a2);
      const min = (/^s/.test(unit) ? k / 60 : /^h/.test(unit) ? k * 60 : k) + (half ? (/^h/.test(unit) ? 30 : .5) : 0) + +(more || mi || 0);
      if (min > 0 && min < 60 * 24 * 8) { take(m, 'time'); const d = new Date(now.getTime() + min * 60000); out.ms = d.getTime(); out.day = When.key(d); out.at = When.mins(d); }
    }
    // Every …
    let rep = null, date = null, time = null, until = null;
    if (!off.has('rep') && out.ms == null) for (const [src, f] of REP) { if (!(m = look(low, src))) continue; const r = f(m.v, m.all); if (!r) continue; rep = r; take(m, 'rep'); break; }
    if (rep) {
      if ((m = look(low, '(?:until|till|til|through|up to|ending|ends)(?: on)?'))) { const rest = findDate(c, ' '.repeat(m.to) + low.slice(m.to), SURE) || findDate(c, ' '.repeat(m.to) + low.slice(m.to), REST); if (rest && rest.from <= m.to + 5) { until = rest.n; take({ from: m.from, to: rest.to }, 'rep'); } }
      else if ((m = look(low, `for (?:the next )?(${N}) (days?|weeks?|months?|years?)`))) { until = plus(c, count(m.v[0]), m.v[1]) - 1; rep.len = until - t; take(m, 'rep'); }
      else if ((m = look(low, '(?:for )?(\\d+|two|three|four|five|six|ten) times(?! (?:a|per|every))'))) { rep.count = count(m.v[0]); take(m, 'rep'); }
    }
    // A date with a month, then the time, then all other dates
    if (!off.has('date') && out.ms == null && (date = findDate(c, low, SURE))) take(date, 'date');
    if (!off.has('time') && out.ms == null && (time = findTime(low))) take(time, 'time');
    if (!off.has('date') && out.ms == null) { const more = findDate(c, low, REST); if (more && (!date || more.part)) { if (!date) date = more; take(more, 'date'); } if (date && date.week && (m = look(low, `(?:on )?(${WD})`)) && !(/^(?:sun|sat)$/.test(m.v[0]) && m.all === m.v[0])) { date = { n: monday(date.n) + (wdOf(m.v[0]) + 6) % 7 }; take(m, 'date'); } }
    // In the morning, tonight
    c.part = date && date.part ? PART.tonight : rep && rep.part ? PART[rep.part] : null;
    if (!off.has('time') && out.ms == null && (m = /(^|[^a-z0-9])((?:in the |this |at |early |late |early in the |late in the )?(morning|afternoon|evening|night))(?![a-z0-9])/.exec(low))) {
      const at = m.index + m[1].length, lead = m[2] !== m[3], after = /\x01[ ,]*$/.test(low.slice(0, at));
      if (lead ? !(m[2].startsWith('at') && m[3] !== 'night') : after) { c.part = PART[m[3]]; if (!date && !rep && /this/.test(m[2])) date = { n: t }; take({ from: at, to: at + m[2].length }, 'time'); }
    }
    // "dentist friday 9"
    if (!time && !off.has('time') && out.ms == null && (date || rep) && (m = /\x01,? (\d\d?)(?=$|,? \x01)/.exec(low)) && +m[1] >= 1 && +m[1] < 24) { const at = m.index + m[0].length - m[1].length; time = { ...mk(m[1]), from: at, to: at + m[1].length }; take(time, 'time'); }
    c.early = EARLY.test(hush); c.late = LATE.test(hush);
    let at = null;
    if (time) { at = hour(time, c); if (time.end != null) { let e = time.end; if (!time.endSure) { e = e % 720 + (at >= 720 ? 720 : 0); } if (e <= at) e += time.endSure && !time.sure && e + 1440 - at > 720 && at - 720 >= 0 && at - 720 < e ? (at -= 720, 0) : e + 720 > at && !time.endSure ? 720 : 1440; out.mins = e - at; } }
    else if (c.part && !off.has('time')) at = c.part[1];
    // For 90 minutes
    if (at != null && out.mins == null && !off.has('dur') && (m = look(low, `(?:for )?(?:(half an|${N}) ?(${HRS}|${MIN})( and a half)?(?:,?(?: and)? ?(\\d+) ?(?:${MIN})?)?)`))) {
      const [a, u, half, more] = m.v, k = a === 'half an' ? .5 : count(a), min = Math.round((/^h/.test(u) ? k * 60 : k) + (half ? 30 : 0) + +(more || 0)); if (min > 0 && min <= 1440 && (/^for /.test(m.all) || /^\d/.test(a))) { out.mins = min; take(m, 'dur'); }
    }
    if (!off.has('list') && (m = /(^|\s)#([\w\u00c0-\u024f-]{1,24})/.exec(low))) { const a = m.index + m[1].length; out.list = text.slice(a + 1, a + 1 + m[2].length); take({ from: a, to: a + 1 + m[2].length }, 'list'); }
    if (!off.has('pri') && ((m = /^(?:important|urgent)(?::| -)? /.exec(low)) || (m = /(?:,? (?:important|urgent)!*|(?:^|\s)!{1,3}|!{2,3})$/.exec(low.replace(/[\s\x01]+$/, ''))) || (m = /\s!{1,3}(?=\s)/.exec(low)))) { out.pri = 1; take({ from: m.index, to: m.index + m[0].length }, 'pri'); }

    // What's left over is the name
    parts.sort((a, b) => a.from - b.from);
    let name = '', p = 0; for (const x of parts) { name += text.slice(p, Math.max(p, x.from)) + ' '; p = Math.max(p, x.to); } name += text.slice(p);
    name = name.replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim().replace(/^[-–—,;:.@\s]+|[-–—,;:@\s]+$/g, '').replace(/ (?:on|at|by|due|from|and|every|until)$/i, '').replace(/^(?:on|at|to|and|is|there is|there's) (?=\S)/i, w => /^(?:to|and|on|at|is)/i.test(w) && !parts.some(x => x.from === 0) ? w : '').trim();
    if (!name && date && date.name) name = date.name;

    // Which day it starts
    let n = date ? date.n : null; if (date && date.days > 1) out.days = date.days;
    if (rep) {
      const r = { f: rep.f }; if (rep.n > 1) r.n = rep.n; if (rep.wd) r.wd = rep.wd; if (rep.md) r.md = rep.md; if (rep.nth) r.nth = rep.nth; if (rep.count) r.count = rep.count;
      if (r.f === 'w' && !r.wd) { if (date && date.wd) r.wd = [wd(date.n)]; else r.wd = [wd(date ? date.n : t)]; }
      if (rep.on) n = soon(c, rep.on[0], rep.on[1]);
      const from = Math.max(n == null ? t : n, at != null && at <= cur && (n == null || n === t) && !(rep.on && n > t) ? t + 1 : 0);
      if (r.f === 'w' || r.f === 'm' && (r.md || r.nth)) { const l = happens({ day: day(from), rep: { ...r, n: 1, count: 0 } }, from, from + 400); n = l.length ? l[0] : from; }   // (the first one that fits)
      else n = from;
      if (r.f === 'm' && !r.md && !r.nth && ymd(n)[2] > 28) r.md = ymd(n)[2];
      if (until != null && until >= n) r.until = day(rep.len ? n + rep.len : until);
      out.rep = r; delete out.days;
    } else if (out.ms == null && at != null) {
      if (n == null || n === t && (!time || !time.sure || date.wd)) {
        const later = time && !time.sure && !time.colon && !c.early && !c.part && at <= cur && at < 720 && at + 720 > cur ? at + 720 : at;   // (it's 3 and you say "at 9": that's tonight)
        if (n == null) { n = later > cur ? t : t + 1; if (n === t) at = later; } else at = later;
      } else if (date.wd && n === t + 7 && at > cur) n = t;   // ("friday 5pm" on a Friday morning is today)
    }
    if (n != null) out.day = day(n);
    if (at != null) out.at = at;
    if (time && !time.sure && !c.part) out.guess = true;
    if (out.days > 1 && at != null) delete out.days;

    // What is it?
    const l = name.toLowerCase(), has = out.day != null;
    if (kind === 'goal') { if ((m = /\b(\d+)(?: (\p{L}+))?/u.exec(name))) { out.target = +m[1]; if (m[2]) out.unit = m[2]; } }
    else if (kind === 'habit') { delete out.rep; if (rep && rep.wd) out.want = rep.wd.length; }
    else if (kind === 'remind') { if (!has) kind = 'todo'; else if (out.at == null) out.at = out.day === day(t) && cur >= 540 ? Math.min(1439, Math.ceil((cur + 30) / 60) * 60) : 540; }
    else if (!kind) kind = out.ms != null ? 'remind' : TASK.test(l) || WORK.test(l) ? 'todo' : out.at == null && !(out.days > 1) && has && LOOK.test(l) && !/\b(?:party|dinner|lunch|gift|present|card|cake|photos?|shopping)\b/.test(l) ? 'count' : out.at != null || out.days > 1 || has && MEET.test(l) ? 'event' : 'todo';
    if (kind === 'count') { if (YEARLY.test(l) || out.rep && out.rep.f === 'y') out.rep = { f: 'y' }; else delete out.rep; delete out.at; delete out.mins; }
    out.kind = o.kind || kind; out.text = name || text;
    if (!name) out.empty = true;
    return out;
  }

  // Working something out: "12 * 7", "15% of 80" → a number, or null (it only knows numbers and + - * / ^ ( ) %)
  function sum(text) {
    const asked = /=\s*$|^(?:what|calc|=)/i.test(text); let s = text.toLowerCase().replace(/^(?:what is|what's|whats|calc|=)\s*/, '').replace(/[=?\s]+$/, '').replace(/(\d+(?:[.,]\d+)?)\s*% of\s*/g, '$1/100*').replace(/\btimes\b|×/g, '*').replace(/(\d) ?x ?(?=\d)/g, '$1*').replace(/÷/g, '/').replace(/−|–/g, '-').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/,/g, '.');
    if (!/^[\d.+\-*/^()%\s]+$/.test(s) || !/\d[\s)%]*[+\-*/^%]\s*[\d(.-]/.test(s) || !asked && /^\d+[-/.]\d+(?:[-/.]\d+)?\.?$/.test(s.trim())) return null;
    const tk = s.match(/\d*\.?\d+|\*\*|[+\-*/^()%]/g) || []; let i = 0, bad = false;
    const atom = () => { const x = tk[i++]; if (x === '-') return -pow(); if (x === '+') return pow(); if (x === '(') { const v = add(); if (tk[i++] !== ')') bad = true; return v; } if (x === undefined || !/\d/.test(x)) { bad = true; return 0; } return +x; };
    const post = () => { let v = atom(); while (tk[i] === '%' && !/^[\d(.]/.test(tk[i + 1] || '')) { v /= 100; i++; } return v; };
    const pow = () => { const v = post(); return tk[i] === '^' ? (i++, v ** pow()) : v; }, mul = () => { let v = pow(); while ('*/%'.includes(tk[i] || '?')) { const op = tk[i++], w = pow(); v = op === '*' ? v * w : op === '/' ? v / w : v % w; } return v; }, add = () => { let v = mul(); while (tk[i] === '+' || tk[i] === '-') v = tk[i++] === '+' ? v + mul() : v - mul(); return v; };
    const v = add(); return bad || i < tk.length || !Number.isFinite(v) ? null : +v.toPrecision(12);
  }

  const Read = { read, sum };
  if (typeof module !== 'undefined') module.exports = Read; else window.Read = Read;
})();
