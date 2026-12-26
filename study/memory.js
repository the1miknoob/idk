// Study Buddy's memory: guesses how well you still know a card, says when to look at it again, and makes the plan up to your test.
// How it guesses: every card has a strength, the number of days after which you'd still know it 9 times out of 10. Knowing a card makes it
// stronger, most of all when you had nearly forgotten it; forgetting makes it weaker. (Memory research calls this spaced repetition.)
// Works in the browser (window.StudyMemory) and in Node (for tests).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StudyMemory = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const GAPS = [1, 3, 7, 14, 30, 60];   // (the fixed days this page used at first: cards from then start with these as their strength)
  const LONGEST = 120;                  // ✏️ EDIT: the most days a card stays away
  const fit = (x, a, b) => Math.max(a, Math.min(b, x));

  // A card's line: [step, the day it comes back, strength in days, how hard it is for you (1–10), the day you last saw it].
  // Older lines only have the first two: the rest is worked out from them, so nobody loses anything.
  function read(line) {
    if (!Array.isArray(line) || !isFinite(line[1])) return null;
    const step = fit(Math.round(+line[0]) || 0, -1, 99);
    if (line.length >= 5 && line.slice(2, 5).every(x => typeof x === 'number' && isFinite(x))) return { step, due: +line[1], s: fit(line[2], .3, 400), d: fit(line[3], 1, 10), last: line[4] };
    const gap = step < 0 ? 1 : GAPS[Math.min(step, GAPS.length - 1)];
    return { step, due: +line[1], s: step < 0 ? .5 : gap, d: step < 0 ? 6 : 5, last: line[1] - gap };
  }
  const left = (s, days) => Math.pow(1 + 19 / 81 * Math.max(0, days) / s, -.5);
  // how likely you'd know the card on that day (0 to 1; a card you never saw: 0)
  const chance = (line, day) => { const c = read(line); return c ? left(c.s, day - c.last) : 0; };

  // you just looked at a card: its new line. help: you needed a hint, so it counts for less
  function next(line, right, day, help) {
    const c = read(line);
    if (!c) return right && !help ? [0, day + 1, 1.2, 5, day] : [-1, day + 1, .5, right ? 5.5 : 6.5, day];
    const R = left(c.s, day - c.last);
    if (right) {
      const grow = 4.4 * (11 - c.d) * Math.pow(c.s, -.14) * (Math.exp((1 - R) * .94) - 1) * (help ? .4 : 1);   // (looking twice on one day adds nothing)
      const s = fit(Math.max(c.s * (1 + grow), c.step < 0 && !help ? 1.2 : 0), .3, 400), wait = fit(Math.round(s), 1, LONGEST);
      return [Math.max(0, c.step) + (day > c.last ? 1 : 0), Math.max(day + wait, day + 1), +s.toFixed(2), +fit(c.d - (help ? 0 : .3), 1, 10).toFixed(2), day];
    }
    const s = fit(Math.min(c.s, 2 * (Math.pow(c.s + 1, .34) - 1) * Math.exp((1 - R) * 1.2)), .3, 400);
    return [-1, day + 1, +s.toFixed(2), +fit(c.d + 1.2, 1, 10).toFixed(2), day];
  }

  // ---------- the plan up to a test ----------
  // ✏️ EDIT: seconds for one card you go over, one new card (with all its questions), and one test question
  const TIME = { again: 13, fresh: 42, ask: 16 };
  const NTEST = 10;
  // cards: [{ id, line, w (small = more important) }] · today, test: day numbers · mins: per day · done: seconds already studied today
  // → { days: [{ day, kind, fresh, again, test, min }], now: { again: [ids], fresh: [ids], test }, ready (0–1 on the test day), all, fits, need }
  function schedule(o) {
    const N = o.cards.length, days = [], span = Math.max(0, o.test - o.today), room = Math.max(60, o.mins * 60);
    const C = o.cards.map((c, i) => ({ id: c.id, w: c.w == null ? i : c.w, line: read(c.line) ? c.line : null, was: !!read(c.line) }));
    const fresh = C.filter(c => !c.line).sort((a, b) => a.w - b.w); let at = 0, now = null;
    const testDay = d => { const togo = o.test - d; return togo === 2 && span >= 3 || span >= 9 && togo === Math.round(span / 2) || span >= 20 && togo === Math.round(span / 4); };
    for (let d = o.today; d < o.test || d === o.today; d++) {
      const togo = o.test - d, last = togo <= 1;
      let secs = room - (d === o.today ? Math.min(room, o.done || 0) : 0);
      const test = testDay(d) && !(d === o.today && o.tested) && secs > 90; if (test) secs -= NTEST * TIME.ask;
      // new cards: spread over the days that are left for new ones (the last day is for going over things, unless it's the only one)
      const learnDays = Math.max(1, last ? 1 : togo - 1 - (togo > 6 ? 1 : 0)); let again0 = null, want = last && span > 1 && at > fresh.length * .6 ? 0 : Math.min(fresh.length - at, Math.max(5, Math.ceil((fresh.length - at) / learnDays)));   // (never just one or two)
      if (togo <= 0) { again0 = C.filter(c => c.line).sort((a, b) => chance(a.line, d) - chance(b.line, d)).slice(0, 12); if (again0.length) want = 0; }   // (the day itself: only a quick look)
      // cards to go over: the ones that are due, and on the last day the ones you'd most likely have forgotten by the test
      let again = C.filter(c => c.line && (last ? chance(c.line, o.test) < .93 && read(c.line).last < d : read(c.line).due <= d)).sort((a, b) => chance(a.line, d) - chance(b.line, d));
      if (again0) again = again0;
      const half = want ? Math.max(secs * .4, secs - want * TIME.fresh) : secs; again = again.slice(0, Math.max(0, Math.floor(half / TIME.again)));
      secs -= again.length * TIME.again;
      if (!want && !test && !last && again.length < 4) again = [];   // (a card or two can wait for tomorrow: a free day)
      const n = Math.max(0, Math.min(want, Math.floor(secs / TIME.fresh))), news = fresh.slice(at, at + n); at += n;
      const min = Math.max(1, Math.round((again.length * TIME.again + n * TIME.fresh + (test ? NTEST * TIME.ask : 0)) / 60));
      const kind = togo <= 0 ? 'day' : last ? 'last' : test ? 'test' : n ? (again.length ? 'mix' : 'new') : again.length ? 'again' : 'rest';
      days.push({ day: d, kind, fresh: n, again: again.length, test, min: kind === 'rest' ? 0 : min });
      if (d === o.today) now = { again: again.map(c => c.id), fresh: news.map(c => c.id), test };
      // carry on as if it all goes well (a card you haven't seen for long goes wrong now and then: it counts as a bit weaker)
      for (const c of again) c.line = next(c.line, true, d, chance(c.line, d) < .7);
      for (const c of news) c.line = next(null, true, d);
    }
    const mean = f => (N ? C.reduce((s, c) => s + f(c), 0) / N : 0);
    const plan = { days, now, ready: mean(c => chance(c.line, o.test)), stay: o.cards.reduce((s, c) => s + chance(c.line, o.test), 0) / (N || 1), all: N, fits: N - (fresh.length - at) };
    plan.need = 0;
    if (plan.fits < N && !o.quick) for (const m of [10, 15, 20, 30, 45]) if (m > o.mins) { const p = schedule({ ...o, mins: m, quick: true, done: 0 }); if (p.fits >= N) { plan.need = m; break; } }
    return plan;
  }

  return { GAPS, read, chance, next, schedule, TIME, NTEST };
});
