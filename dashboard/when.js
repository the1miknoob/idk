// The part of the dashboard that calculates: days, repeats, time zones, streaks, and reading plain sentences.
// It needs no page, so it also runs in Node: that's how thousands of sentences and dates are tested.
'use strict';
(function () {
  const DAY = 864e5, pad = n => String(n).padStart(2, '0');

  // ================= Days =================
  // A day is saved as text ('2026-12-30'). For calculating it becomes a whole number (days since 1970), so summer time can't get in the way.
  const dn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
  const num = s => { const [y, m, d] = s.split('-').map(Number); return dn(y, m, d); };
  const ymd = n => { const d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
  const day = n => { const [y, m, d] = ymd(n); return `${y}-${pad(m)}-${pad(d)}`; };
  const wd = n => ((n + 4) % 7 + 7) % 7;                                   // 0 = Sunday
  const len = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();          // how many days a month has
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = (d = new Date()) => num(key(d));
  const mins = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
  const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && day(num(s)) === s;
  const monday = n => n - (wd(n) + 6) % 7;

  // ================= Time zones =================
  const zones = {};
  function offset(ms, tz) {   // how many minutes the clocks there are ahead of UTC at this moment
    const f = zones[tz] || (zones[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
    const p = {}; for (const x of f.formatToParts(ms)) p[x.type] = +x.value;
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 60000) * 60000) / 60000);
  }
  // The moment when the clocks in a zone (or here) show this day and time. A time that doesn't exist (the hour that's skipped in spring) moves on by that hour;
  // a time that happens twice (in autumn) means the first one. JavaScript does the same for the zone you're in.
  function moment(n, at, tz) {
    if (!tz) { const [y, m, d] = ymd(n); return new Date(y, m - 1, d, 0, at).getTime(); }
    const wall = n * DAY + at * 60000; if (tz === 'UTC') return wall;
    const before = offset(wall - DAY, tz), after = offset(wall + DAY, tz), a = wall - before * 60000, b = wall - after * 60000;
    return offset(a, tz) === before ? a : offset(b, tz) === after ? b : a;
  }
  const local = (n, at, tz) => { const d = new Date(moment(n, at, tz)); return { n: today(d), at: mins(d) }; };   // the same moment on the clocks here
  const zoneOk = tz => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch (e) { return false; } };

  // ================= Repeats =================
  // rep = { f: 'd' | 'w' | 'm' | 'y', n: every how many, wd: [weekdays], md: day of the month (-1: the last), nth: [2, 1] (the second Monday), until: day, count: how often }
  function nth(y, m, [k, w]) {
    const l = len(y, m), d = k > 0 ? 1 + (w - wd(dn(y, m, 1)) + 7) % 7 + (k - 1) * 7 : l - (wd(dn(y, m, l)) - w + 7) % 7 + (k + 1) * 7;
    return d >= 1 && d <= l ? d : 0;
  }
  // → the days (as numbers) from a to b on which something starts. e needs { day, rep, ex: [days left out] }
  function happens(e, a, b) {
    const s = num(e.day), r = e.rep, out = [];
    if (!r) return s >= a && s <= b ? [s] : out;
    const n = Math.max(1, Math.round(r.n) || 1), last = Math.min(b, r.until ? num(r.until) : Infinity), ex = e.ex && e.ex.length ? new Set(e.ex) : null;
    let left = r.count || Infinity;
    const from = r.count ? s : Math.max(s, a);   // ("10 times" has to be counted from the start, everything else can jump right there)
    const add = d => { if (d < s) return true; if (d > last || left-- <= 0) return false; if (d >= a && !(ex && ex.has(day(d)))) out.push(d); return true; };
    if (r.f === 'd') for (let d = s + Math.ceil((from - s) / n) * n; add(d); d += n);
    else if (r.f === 'w') {
      const ws = r.ws === 0 ? 0 : 1, on = (r.wd && r.wd.length ? r.wd : [wd(s)]).map(w => (w - ws + 7) % 7).sort((x, y) => x - y), w0 = s - (wd(s) - ws + 7) % 7;
      for (let w = w0 + Math.floor((from - w0) / 7 / n) * 7 * n; on.every(o => add(w + o)); w += 7 * n);
    } else {
      const [y0, m0, d0] = ymd(s), [ya, ma] = ymd(from), step = r.f === 'y' ? 12 * n : n;
      for (let k = Math.floor(((ya - y0) * 12 + ma - m0) / step); ; k++) {
        const t = m0 - 1 + k * step, y = y0 + Math.floor(t / 12), m = t % 12 + 1, l = len(y, m), want = r.md || d0;
        const d = r.nth ? nth(y, m, r.nth) : want === -1 ? l : want <= l ? want : 0;   // (no 31st in this month: skip it, like other calendars do)
        if (d ? !add(dn(y, m, d)) : dn(y, m, 1) > last) break;
      }
    }
    return out;
  }
  function next(e, after) {   // the first day later than this one (a number), or null
    for (const far of [40, 800, 12000]) { const l = happens(e, after + 1, after + far); if (l.length) return l[0]; }
    return null;
  }
  // Everything that happens from day a to day b (numbers), on the clocks here: [{ e, n: day, at: minutes, d: its day in its own zone }]
  function expand(list, a, b) {
    const out = [];
    for (const e of list) {
      const timed = e.at != null, span = timed ? Math.floor((e.at + Math.max(0, (e.mins || 0) - 1)) / 1440) : (e.days || 1) - 1, far = e.tz && timed ? 1 : 0;
      for (const d of happens(e, a - span - far, b + far)) {
        let n = d, at = e.at;
        if (far) ({ n, at } = local(d, at, e.tz));
        if (n <= b && n + span + far >= a) out.push({ e, n, at: timed ? at : null, d, to: timed ? n + Math.floor((at + Math.max(0, (e.mins || 0) - 1)) / 1440) : n + span });
      }
    }
    return out.filter(x => x.to >= a).sort((x, y) => x.n - y.n || (x.at == null ? -1 : x.at) - (y.at == null ? -1 : y.at) || (x.e.text < y.e.text ? -1 : 1));
  }

  // ================= Saying it =================
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const clock = (at, h24) => { const h = Math.floor(at / 60) % 24, m = pad(at % 60); return h24 ? `${pad(h)}:${m}` : `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`; };
  const lasts = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
  const th = d => d + (d % 100 > 10 && d % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] || 'th');
  function sayDay(n, now, long) {
    const k = n - now, [y, m, d] = ymd(n);
    return k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : k === -1 ? 'Yesterday' : k > 1 && k < 7 && !long ? DAYS[wd(n)] : `${DAYS[wd(n)].slice(0, 3)}, ${MON[m - 1]} ${d}${y !== ymd(now)[0] ? ', ' + y : ''}`;
  }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function sayRep(r, start) {
    if (!r) return '';
    const n = r.n || 1, w = r.wd && r.wd.length ? [...r.wd].sort((x, y) => (x + 6) % 7 - (y + 6) % 7) : start ? [wd(num(start))] : [], every = u => n === 1 ? `every ${u}` : n === 2 ? `every other ${u}` : `every ${n} ${u}s`;
    const on = w.length === 5 && !w.includes(0) && !w.includes(6) ? 'school day' : w.length === 7 ? 'day' : w.length === 2 && w.includes(0) && w.includes(6) ? 'weekend' : '';
    let t = r.f === 'd' ? every('day')
      : r.f === 'w' ? (on && n === 1 ? `every ${on}` : w.length === 1 && n < 3 ? every(DAYS[w[0]]) : (n === 1 ? 'every ' : every('week') + ' on ') + list(w.map(x => DAYS[x].slice(0, 3))))
      : r.f === 'm' ? every('month') + (r.nth ? ` on the ${r.nth[0] < 0 ? 'last' : th(r.nth[0])} ${DAYS[r.nth[1]]}` : r.md === -1 ? ' on the last day' : r.md || start ? ` on the ${th(r.md || ymd(num(start))[2])}` : '')
      : every('year') + (start ? ` on ${MON[ymd(num(start))[1] - 1]} ${ymd(num(start))[2]}` : '');
    if (r.until) { const [y, m, d] = ymd(num(r.until)); t += ` until ${MON[m - 1]} ${d}${start && y !== ymd(num(start))[0] ? ', ' + y : ''}`; }
    if (r.count) t += `, ${r.count} times`;
    return t;
  }

  // ================= Streaks that forgive =================
  // done(n) says if it was done on day n. want = how many days a week it's meant for: with 7, one missed day a week is fine; with 3, up to five are.
  // → { now: days done in the running streak, best, free: missed days you still have this week }
  function streak(done, now, want = 7, first = now - 730) {
    const ok = Math.max(1, 8 - want), miss = [];   // (days missed, of the last seven)
    const walk = (from, stop) => {
      let n = 0, last = from; miss.length = 0;
      for (let d = from; d >= stop; d--) {
        if (done(d)) { n++; last = d; continue; }
        if (d === now) continue;   // (today isn't over yet)
        while (miss.length && miss[0] > d + 6) miss.shift();
        miss.push(d); if (miss.length > ok) break;
      }
      return { n, last };
    };
    const cur = walk(now, first); let best = cur.n, d = cur.last - 1;
    while (d >= first) { if (!done(d)) { d--; continue; } const r = walk(d, first); best = Math.max(best, r.n); d = r.last - 1; }
    let used = 0; for (let i = 1; i < 7; i++) if (now - i >= first && !done(now - i)) used++;
    return { now: cur.n, best, free: Math.max(0, ok - used) };
  }

  // ================= Timetable =================
  // school = { times: [['08:00', '08:45'], …], a: { '1-0': 'Math, 204' } (weekday-row), b: the same for week B, ab: true, start: a day in a week A, off: [[from, to]] }
  // → the lessons on day n: [{ at, mins, text, room }]. The same lesson twice in a row counts as one long one.
  const hm = s => { const m = /^(\d\d?):(\d\d)$/.exec(s || ''); return m && m[1] < 24 && m[2] < 60 ? m[1] * 60 + +m[2] : null; };
  const weekB = (s, n) => !!s.ab && isDay(s.start) && ((monday(n) - monday(num(s.start))) / 7 % 2 + 2) % 2 === 1;
  function lessons(s, n) {
    const out = []; if (!s || !Array.isArray(s.times) || (s.off || []).some(o => Array.isArray(o) && day(n) >= o[0] && day(n) <= o[1])) return out;
    const cells = (weekB(s, n) ? s.b : s.a) || {};
    s.times.forEach((t, i) => {
      const all = cells[`${wd(n)}-${i}`], at = hm(t && t[0]), end = hm(t && t[1]); if (typeof all !== 'string' || !all.trim() || at == null) return;
      const [text, ...room] = all.split(','), l = { at, mins: Math.max(5, (end == null ? at + 45 : end) - at), text: text.trim(), room: room.join(',').trim() }, was = out[out.length - 1];
      if (was && was.text === l.text && was.room === l.room && l.at - was.at - was.mins <= 30) was.mins = l.at + l.mins - was.at; else out.push(l);
    });
    return out;
  }

  const When = { hm, weekB, lessons, DAY, dn, num, ymd, day, wd, len, key, today, mins, isDay, monday, offset, moment, local, zoneOk, happens, next, expand, nth, DAYS, MON, clock, lasts, th, sayDay, sayRep, list, streak, pad };
  if (typeof module !== 'undefined') module.exports = When; else window.When = When;
})();
