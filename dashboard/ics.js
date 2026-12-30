// Calendar files (.ics), the kind every calendar app understands: writing yours and reading others. Runs in Node too.
'use strict';
(function () {
  const W = typeof module !== 'undefined' ? require('./when.js') : window.When, { num, day, ymd, pad } = W;
  const BD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], FQ = { d: 'DAILY', w: 'WEEKLY', m: 'MONTHLY', y: 'YEARLY' };
  const flat = d => d.replace(/-/g, ''), time = at => pad(Math.floor(at / 60)) + pad(at % 60) + '00', utc = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const text = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(l) {   // no line may be longer than 75 bytes: it goes on in the next one, after a space
    const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; } out.push(cur); return out.join('\r\n ');
  }
  const off = m => (m < 0 ? '-' : '+') + pad(Math.floor(Math.abs(m) / 60)) + pad(Math.abs(m) % 60);
  function zone(tz, from) {   // when the clocks change there, for the years around the event
    const l = ['BEGIN:VTIMEZONE', 'TZID:' + tz], y = ymd(from)[0]; let was = W.offset(Date.UTC(y - 1, 0, 1), tz); const part = (k, at, a, b) => l.push('BEGIN:' + k, 'DTSTART:' + flat(day(Math.floor(at / W.DAY))) + 'T' + time(Math.floor(at % W.DAY / 60000)), 'TZOFFSETFROM:' + off(a), 'TZOFFSETTO:' + off(b), 'END:' + k);
    part('STANDARD', Date.UTC(y - 1, 0, 1), was, was);
    for (let d = Date.UTC(y - 1, 0, 1); d < Date.UTC(y + 6, 0, 1); d += W.DAY) { const now = W.offset(d + W.DAY, tz); if (now === was) continue; let a = d, b = d + W.DAY; while (b - a > 60000) { const m = Math.floor((a + b) / 120000) * 60000; if (W.offset(m, tz) === was) a = m; else b = m; } part(now > was ? 'DAYLIGHT' : 'STANDARD', b + was * 60000, was, now); was = now; }
    return [...l, 'END:VTIMEZONE'];
  }
  function rule(r, e) {
    const p = ['FREQ=' + FQ[r.f]]; if (r.n > 1) p.push('INTERVAL=' + r.n); if (r.f === 'w') p.push('BYDAY=' + (r.wd && r.wd.length ? r.wd : [W.wd(num(e.day))]).map(w => BD[w]).join(',')); if (r.f === 'w' && r.ws === 0) p.push('WKST=SU');
    if (r.nth) p.push('BYDAY=' + r.nth[0] + BD[r.nth[1]]); else if (r.md && r.f === 'm') p.push('BYMONTHDAY=' + r.md); if (r.f === 'y' && r.nth) p.push('BYMONTH=' + ymd(num(e.day))[1]);
    if (r.until) p.push('UNTIL=' + (e.at == null ? flat(r.until) : e.tz ? utc(W.moment(num(r.until), 1439, e.tz)) : flat(r.until) + 'T235959')); if (r.count) p.push('COUNT=' + r.count); return 'RRULE:' + p.join(';');
  }
  function write(events, now = Date.now()) {
    const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mishmash//Dashboard//EN', 'CALSCALE:GREGORIAN'], zones = new Map();
    for (const e of events) if (e.tz && e.tz !== 'UTC' && e.at != null) zones.set(e.tz, Math.min(zones.get(e.tz) ?? 1e9, num(e.day))); for (const [tz, from] of zones) l.push(...zone(tz, from));
    for (const e of events) {
      const n = num(e.day), at = e.at, stamp = (k, n, at) => at == null ? `${k};VALUE=DATE:${flat(day(n))}` : `${k}${e.tz && e.tz !== 'UTC' ? ';TZID=' + e.tz : ''}:${flat(day(n + Math.floor(at / 1440)))}T${time((at % 1440 + 1440) % 1440)}${e.tz === 'UTC' ? 'Z' : ''}`;
      l.push('BEGIN:VEVENT', 'UID:' + text(e.uid || e.id + '@mishmash'), 'DTSTAMP:' + utc(now), stamp('DTSTART', n, at), at == null ? stamp('DTEND', n + (e.days || 1)) : stamp('DTEND', n, at + (e.mins || 0)), 'SUMMARY:' + text(e.text));
      if (e.place) l.push('LOCATION:' + text(e.place)); if (e.note) l.push('DESCRIPTION:' + text(e.note)); if (e.rep) l.push(rule(e.rep, e)); for (const x of e.ex || []) l.push(stamp('EXDATE', num(x), at)); l.push('END:VEVENT');
    }
    return [...l, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }

  // Some calendars use their own names for time zones
  const WIN = { 'W. Europe Standard Time': 'Europe/Berlin', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw', 'Romance Standard Time': 'Europe/Paris', 'GMT Standard Time': 'Europe/London', 'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago', 'Mountain Standard Time': 'America/Denver', 'Pacific Standard Time': 'America/Los_Angeles', 'India Standard Time': 'Asia/Kolkata', 'Tokyo Standard Time': 'Asia/Tokyo', 'China Standard Time': 'Asia/Shanghai', 'AUS Eastern Standard Time': 'Australia/Sydney', 'E. South America Standard Time': 'America/Sao_Paulo', 'FLE Standard Time': 'Europe/Kiev', 'GTB Standard Time': 'Europe/Bucharest', 'Turkey Standard Time': 'Europe/Istanbul', 'Russian Standard Time': 'Europe/Moscow' };
  const plain = s => s.replace(/\\([nN,;\\])/g, (_, c) => c === 'n' || c === 'N' ? '\n' : c);
  function read(src) {
    const lines = String(src).replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), out = { events: [], first: 0, bad: 0 }, over = []; let e = null, deep = 0;
    const when = p => { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(p.v.trim()); if (!m) return null; const d = `${m[1]}-${m[2]}-${m[3]}`; if (!W.isDay(d)) return null; if (m[4] == null) return { d }; let tz = m[7] ? 'UTC' : (p.o.TZID || '').replace(/^"|"$/g, ''); tz = WIN[tz] || tz.replace(/^\/.*?\/(?=[A-Z])/, ''); return { d, at: +m[4] * 60 + +m[5], ...(tz && W.zoneOk(tz) ? { tz } : {}) }; };
    const inZone = (w, x) => { if (w.at == null || w.tz === x.tz || !w.tz) return w.d; const ms = W.moment(num(w.d), w.at, w.tz), o = x.tz ? W.offset(ms, x.tz) : -new Date(ms).getTimezoneOffset(); return day(Math.floor((ms + o * 60000) / W.DAY)); };   // (the day a left-out date has in the event's own zone)
    const ms = w => W.moment(num(w.d), w.at || 0, w.tz);
    for (const l of lines) {
      const up = l.toUpperCase().trim(); if (up === 'BEGIN:VEVENT') { e = {}; deep = 0; continue; } if (!e) continue; if (up.startsWith('BEGIN:')) { deep++; continue; } if (up === 'END:VEVENT') { done(e); e = null; continue; } if (up.startsWith('END:')) { deep--; continue; } if (deep) continue;
      const m = /^([A-Za-z-]+)((?:;[^=:;]+=(?:"[^"]*"|[^":;]*)(?:,(?:"[^"]*"|[^":;,]*))*)*):(.*)$/.exec(l); if (!m) continue; const o = {}; for (const x of m[2].split(/;(?=[^=;]+=)/).filter(Boolean)) { const i = x.indexOf('='); o[x.slice(0, i).toUpperCase()] = x.slice(i + 1); }
      const k = m[1].toUpperCase(); if (k === 'EXDATE') (e.EXDATE = e.EXDATE || []).push(...m[3].split(',').map(v => ({ v, o }))); else e[k] = { v: m[3], o };
    }
    function done(p) {
      const s = p.DTSTART && when(p.DTSTART); if (!s || out.events.length >= 5000) { out.bad++; return; } if (p.STATUS && /CANCELLED/i.test(p.STATUS.v) && !p['RECURRENCE-ID']) return;
      const x = { id: 'i' + (p.UID ? [...p.UID.v].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5).toString(36) : Math.random().toString(36).slice(2, 9)) + out.events.length.toString(36), text: plain(p.SUMMARY ? p.SUMMARY.v : 'Event').trim().slice(0, 300) || 'Event', day: s.d }, end = p.DTEND && when(p.DTEND);
      if (s.at != null) { x.at = s.at; if (s.tz) x.tz = s.tz; let mins = end && end.at != null ? end.tz === s.tz ? (num(end.d) - num(s.d)) * 1440 + end.at - s.at : Math.round((ms(end) - ms(s)) / 60000) : 0; const d = p.DURATION && /^[+]?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(p.DURATION.v.trim()); if (d) mins = ((+d[1] || 0) * 7 + (+d[2] || 0)) * 1440 + (+d[3] || 0) * 60 + (+d[4] || 0); if (mins > 0) x.mins = Math.min(mins, 20160); }
      else { let days = end ? num(end.d) - num(s.d) : 1; const d = p.DURATION && /^P(\d+)([DW])$/.exec(p.DURATION.v.trim()); if (d) days = d[1] * (d[2] === 'W' ? 7 : 1); if (days > 1) x.days = Math.min(days, 399); }
      if (p.LOCATION && p.LOCATION.v) x.place = plain(p.LOCATION.v).slice(0, 200); if (p.DESCRIPTION && p.DESCRIPTION.v) x.note = plain(p.DESCRIPTION.v).slice(0, 1000);
      if (p['RECURRENCE-ID']) { over.push({ uid: p.UID && p.UID.v, was: when(p['RECURRENCE-ID']), gone: p.STATUS && /CANCELLED/i.test(p.STATUS.v), x }); return; }
      if (p.RRULE) { const r = rrule(p.RRULE.v, x); if (r) x.rep = r; else out.first++; }
      if (p.EXDATE) x.ex = p.EXDATE.map(when).filter(Boolean).map(w => inZone(w, x)); if (x.ex && !x.ex.length) delete x.ex; out.events.push(x); x.of = p.UID && p.UID.v;
    }
    for (const o of over) { const main = out.events.find(e => e.rep && e.of === o.uid); if (main && o.was) (main.ex = main.ex || []).push(inZone(o.was, main)); if (!o.gone) out.events.push(o.x); }
    out.events.forEach(e => { delete e.of; }); return out;
  }
  function rrule(s, e) {   // → our kind of repeat, or null when it's one we can't do
    const o = {}; for (const p of s.toUpperCase().split(';')) { const [k, v] = p.split('='); if (v) o[k] = v; } const f = { DAILY: 'd', WEEKLY: 'w', MONTHLY: 'm', YEARLY: 'y' }[o.FREQ]; if (!f || o.BYWEEKNO || o.BYYEARDAY || o.BYHOUR || o.BYMINUTE) return null;
    const r = { f }, by = (o.BYDAY || '').split(',').filter(Boolean).map(x => /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x)); if (by.some(x => !x)) return null; if (+o.INTERVAL > 1) r.n = +o.INTERVAL; if (+o.COUNT) r.count = +o.COUNT; const [, m0, d0] = ymd(num(e.day));
    if (o.BYMONTH && !(f === 'y' && +o.BYMONTH === m0)) return null;
    if (f === 'd' && by.length) { if (r.n) return null; r.f = 'w'; r.wd = by.map(x => BD.indexOf(x[2])); } else if (f === 'w') { r.wd = by.length ? by.map(x => BD.indexOf(x[2])) : [W.wd(num(e.day))]; if (o.WKST === 'SU') r.ws = 0; }
    else if (f === 'm' || f === 'y') {
      const md = o.BYMONTHDAY ? o.BYMONTHDAY.split(',').map(Number) : null;
      if (by.length) { const n = +(by[0][1] || o.BYSETPOS || 0); if (by.length > 1 || !n || n < -4 || n > 5 || md) return null; r.nth = [n, BD.indexOf(by[0][2])]; }
      else if (md) { if (md.length > 1 || md[0] < -1 || f === 'y' && md[0] !== d0) return null; if (f === 'm') r.md = md[0]; } else if (o.BYSETPOS) return null;
    }
    if (o.UNTIL) { const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?$/.exec(o.UNTIL); if (!m) return null; let d = `${m[1]}-${m[2]}-${m[3]}`; if (m[6] && e.at != null) { const ms = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]), z = e.tz ? W.offset(ms, e.tz) : -new Date(ms).getTimezoneOffset(), w = ms + z * 60000, n = Math.floor(w / W.DAY); d = day(Math.floor(w % W.DAY / 60000) < e.at ? n - 1 : n); } else if (m[4] && e.at != null && +m[4] * 60 + +m[5] < e.at) d = day(num(d) - 1); r.until = d; }
    return r;
  }
  const Ics = { write, read }; if (typeof module !== 'undefined') module.exports = Ics; else window.Ics = Ics;
})();
