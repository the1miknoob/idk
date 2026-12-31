/* Reaction Lab, the calculating part: what counts, what a run is worth, what's usual for you, what comes next.
   Nothing in here needs a page, so all of it is tested in Node. Times are milliseconds, always on one clock. */
(function (root) {
'use strict';
const C = {};

// ---- the 16 tests ---- less: a smaller number is better. best: the name of its best score (reaction, aim and memory are older than the others)
// ✏️ EDIT: names, the one line that explains it, and the fact under a result
C.GROUPS = { speed: ['Speed', '#1557ff'], memory: ['Memory', '#0b6e86'], focus: ['Focus', '#5b3fc4'], hands: ['Hands', '#1b2444'] };
C.TESTS = {
  reaction: { g: 'speed', name: 'Reaction', what: 'Average of 5 rounds', less: 1, unit: 'ms', line: 'When red turns green, tap as fast as you can.', fact: 'In a study with 1,469 adults the average was 231 ms (Woods and others, 2015).' },
  sound: { g: 'speed', name: 'Sound', what: 'Average of 5 beeps', less: 1, unit: 'ms', line: 'Tap as soon as you hear the beep. It works with closed eyes too.', fact: 'Most people answer a sound a little faster than a light.' },
  choice: { g: 'speed', name: 'Choice', what: 'Average of 12, mistakes make it slower', less: 1, unit: 'ms', line: 'Four blocks. Tap the one that lights up.', fact: 'The more there is to choose from, the longer you need. That’s Hick’s law, from 1952.' },
  go: { g: 'speed', name: 'Go or stop', what: 'Average on green, mistakes make it slower', less: 1, unit: 'ms', line: 'Green: tap fast. Red: don’t touch anything.', fact: 'Holding still is work too. The faster you are, the harder the red ones get.' },
  memory: { g: 'memory', name: 'Numbers', what: 'The longest number you kept', unit: 'digits', line: 'Remember the number, then type it. It gets longer each time.', fact: 'About seven things fit in your head at once, wrote George Miller in 1956.' },
  grid: { g: 'memory', name: 'Picture', what: 'The most squares you kept', unit: 'squares', line: 'Some squares light up. Tap the same ones from memory.', fact: 'Look for a shape, like an L or a stair. That’s easier to keep than single squares.' },
  order: { g: 'memory', name: 'Order', what: 'The longest row in the right order', unit: 'numbers', line: 'Tap the numbers in order. After the first one the others hide.', fact: 'In 2007 a young chimpanzee called Ayumu beat students at a quick version of this (Inoue and Matsuzawa).' },
  twoback: { g: 'memory', name: 'Two back', what: 'Pairs you found, minus wrong taps', unit: '%', line: 'Tap when a picture is the same as two pictures before.', fact: 'Tapping at everything gives 0\u00a0%, and so does never tapping.' },
  colors: { g: 'focus', name: 'Color words', what: 'Average of 16, mistakes make it slower', less: 1, unit: 'ms', line: 'Tap the color of the letters, not the word.', fact: 'Everyone gets slower when word and color disagree. J. R. Stroop showed it in 1935.' },
  turn: { g: 'focus', name: 'Turn it', what: 'Average of 10, mistakes make it slower', less: 1, unit: 's', line: 'Is the second shape the same, only turned? Or is it mirrored?', fact: 'The further you turn a shape in your head, the longer it takes (Shepard and Metzler, 1971).' },
  odd: { g: 'focus', name: 'Odd one out', what: 'In 30 seconds', unit: 'found', line: 'One block has another shade. Find as many as you can in 30 seconds.', fact: 'How small a difference you see also depends on your screen and the light around you.' },
  change: { g: 'focus', name: 'What changed', what: 'Average until you saw it', less: 1, unit: 's', line: 'The picture blinks, and one thing changes each time. Tap it.', fact: 'A short blink can hide big changes. It’s called change blindness (Rensink and others, 1997).' },
  aim: { g: 'hands', name: 'Aim', what: 'For each target', less: 1, unit: 'ms', line: 'Hit 30 targets as fast as you can.', fact: 'Small and far targets take longer. Paul Fitts found the formula for that in 1954.' },
  track: { g: 'hands', name: 'Follow', what: 'Of the time on the block', unit: '%', line: 'Stay on the moving block for 15 seconds.', fact: 'Your eyes run ahead of your hand here. Look at the block, not at your finger.' },
  clicks: { g: 'hands', name: 'Fast taps', what: 'In 5 seconds', unit: 'taps', line: 'Tap as often as you can in 5 seconds.', fact: 'Most people get slower after two or three seconds. Did you?' },
  time: { g: 'hands', name: 'Inner clock', what: 'Away from the right moment, on average', less: 1, unit: 's', line: 'Stop the clock at the right moment. It hides after one second.', fact: 'People stretch short times and cut long ones short. Karl von Vierordt saw that in 1868.' },
};
C.IDS = Object.keys(C.TESTS);
for (const id of C.IDS) C.TESTS[id].best = ['reaction', 'aim', 'memory'].includes(id) ? id : 'lab-' + id;
C.idOf = best => C.IDS.find(id => C.TESTS[id].best === best) || (best === 'lab-check' ? 'check' : null);
C.show = (id, v) => { // a score the way people write it
  if (id === 'check') return Math.round(v) + ' points'; const u = C.TESTS[id].unit; if (u === 's') return (v / 1000).toFixed(v < 9950 ? 2 : 1).replace(/0$/, '') + ' s';
  if (u === '%') return Math.round(v) + ' %'; if (u === 'ms') return Math.round(v) + ' ms'; const n = Math.round(v * 10) / 10; return n + ' ' + (n === 1 && u !== 'found' ? u.slice(0, -1) : u);
};

// ---- dice: the same seed gives the same game (that's how everybody gets the same daily check) ----
C.dice = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
C.seed = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const any = Math.random;
C.int = (a, b, r = any) => a + Math.floor(r() * (b - a + 1));
C.pick = (list, r = any) => list[Math.floor(r() * list.length)];
C.mix = (list, r = any) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- averages and so on ----
C.mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
C.quant = (a, p) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * p, k = Math.floor(i); return s[k] + (s[Math.min(k + 1, s.length - 1)] - s[k]) * (i - k); };
C.median = a => C.quant(a, .5);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---- one run of signals and answers ----
// The page says what happened and when, this decides what counts. A trial's `want` is the right answer, null means: hold still.
C.FASTEST = 100;   // nobody reacts faster than a tenth of a second, so that was a guess
C.DEAF = 250;      // a second tap this soon after the last one is a bounce or a double tap, not an answer
C.LATE = 60;       // the signal's picture took longer than this to appear: the device was busy, so the round doesn't count
C.Timed = class {
  constructor(trials, o = {}) { this.trials = trials; this.fastest = o.fastest === undefined ? C.FASTEST : o.fastest; this.i = 0; this.done = []; this.phase = 'rest'; this.early = 0; this.again = 0; this.last = -1e9; this.t0 = 0; }
  get now() { return this.trials[this.i]; }
  get over() { return this.i >= this.trials.length; }
  arm() { if (!this.over) this.phase = 'wait'; }
  show(t, gap = 0) { // the picture with the signal was on the screen at t, the one before it `gap` earlier
    if (this.phase !== 'wait') return false;
    if (gap > C.LATE && this.again < 5) { this.again++; this.phase = 'rest'; return false; }
    this.phase = 'on'; this.t0 = t; return true;
  }
  press(key, t, kind = 'm') {
    if (this.phase === 'rest' || this.phase === 'over' || t - this.last < C.DEAF) return 'deaf';
    this.last = t; const ms = t - this.t0;
    if (this.phase === 'wait' || ms < this.fastest) { this.early++; this.phase = 'rest'; return 'early'; }
    return this.keep({ key, ms, good: key === this.now.want, kind });
  }
  timeout() { return this.phase === 'on' ? this.keep({ key: null, ms: null, good: this.now.want === null }) : ''; }
  keep(x) { this.done.push({ ...x, want: this.now.want, tag: this.now.tag }); this.i++; this.phase = this.over ? 'over' : 'rest'; return x.good ? 'right' : 'wrong'; }
  away() { if (this.phase !== 'wait' && this.phase !== 'on') return false; this.phase = 'rest'; return true; }   // you left the page: this round starts again
  sum() { const right = this.done.filter(d => d.good), times = right.filter(d => d.ms !== null).map(d => d.ms); return { n: this.done.length, right: right.length, share: this.done.length ? right.length / this.done.length : 0, times, mean: C.mean(times), early: this.early }; }
  part(tag) { return C.mean(this.done.filter(d => d.good && d.ms !== null && d.tag === tag).map(d => d.ms)); }
};
// Fast but careless mustn't win: average time of the right answers divided by the share of right ones. Below `least` it was guessing: no score.
C.fair = (s, least = .6) => s.times.length && s.share >= least ? Math.round(s.mean / s.share) : null;

// ---- memory: one more each time until it's too much ----
C.Span = class {
  constructor(start, tries = 2, least = 1) { this.n = start; this.tries = this.left = tries; this.least = least; this.best = 0; this.over = false; this.rounds = 0; }
  answer(good) { // too much right at the beginning? Then it gets easier first
    this.rounds++; if (good) { this.best = Math.max(this.best, this.n); this.n++; this.left = this.tries; } else if (!this.best && this.n > this.least) this.n--; else if (--this.left <= 0) this.over = true; return !this.over;
  }
};

// ---- what comes when ----
// The pause before a signal: mostly short, sometimes long. However long you've waited, "now" stays just as likely, so counting along doesn't help.
C.pause = (r = any, least = 1100, mean = 1000, most = 4200) => Math.min(most, least - Math.log(1 - r()) * mean);
C.even = (set, n, r = any) => { for (let k = 0; ; k++) { const a = C.mix(Array.from({ length: n }, (_, i) => set[i % set.length]), r); if (k > 300 || !a.some((x, i) => i > 1 && x === a[i - 1] && x === a[i - 2])) return a; } };   // each about equally often, not three in a row
C.goList = (n = 20, stops = 6, r = any) => { for (;;) { const a = [1, 1, ...C.mix(Array.from({ length: n - 2 }, (_, i) => i < stops ? 0 : 1), r)]; if (!/000/.test(a.join(''))) return a.map(x => ({ want: x ? 'tap' : null, tag: x ? 'go' : 'stop' })); } };
C.COLORS = ['red', 'blue', 'green', 'yellow'];
C.colorList = (n = 16, clash = .5, r = any) => { const ink = C.even(C.COLORS, n, r), no = C.mix(Array.from({ length: n }, (_, i) => i < Math.round(n * clash)), r); return ink.map((c, i) => ({ want: c, word: no[i] ? C.pick(C.COLORS.filter(x => x !== c), r) : c, tag: no[i] ? 'clash' : 'match' })); };
C.backList = (n, back, hits, kinds, r = any) => { const at = new Set(C.mix(Array.from({ length: n - back }, (_, i) => i + back), r).slice(0, hits)), a = []; for (let i = 0; i < n; i++) a.push(at.has(i) ? a[i - back] : C.pick(kinds.filter(k => k !== a[i - back]), r)); return a.map((kind, i) => ({ kind, hit: at.has(i) })); };
C.backScore = (list, taps) => { const hit = list.filter(x => x.hit).length, ok = taps.filter(i => list[i].hit).length, no = taps.length - ok; return { ok, no, missed: hit - ok, score: Math.round(100 * clamp(ok / hit - no / (list.length - hit), 0, 1)), share: (ok + list.length - hit - no) / list.length }; };
C.digits = (n, r = any) => Array.from({ length: n }, (_, i) => C.int(i ? 0 : 1, 9, r)).join('');
C.gridFor = n => n <= 4 ? 3 : n <= 7 ? 4 : n <= 12 ? 5 : 6;
C.cells = (side, n, r = any) => C.mix(Array.from({ length: side * side }, (_, i) => i), r).slice(0, n);
C.places = (n, w, h, size, r = any) => { const cols = Math.max(1, Math.floor(w / size)), rows = Math.max(1, Math.floor(h / size)), dx = w / cols, dy = h / rows; return C.mix(Array.from({ length: cols * rows }, (_, i) => i), r).slice(0, n).map(i => [(i % cols) * dx + r() * (dx - size), Math.floor(i / cols) * dy + r() * (dy - size)].map(Math.round)); };   // (never one on top of another)
C.odd = k => ({ side: k < 3 ? 3 : k < 8 ? 4 : k < 15 ? 5 : 6, diff: Math.max(1.2, 15 * .87 ** k) });
C.path = seed => { const r = C.dice(seed), p = Array.from({ length: 6 }, () => r() * 6.28); return (t, fast = 1) => { const s = fast * (t * .55 + t * t * .028); return [.5 + .3 * Math.sin(s * 1.1 + p[0]) + .2 * Math.sin(s * 2.3 + p[1]), .5 + .3 * Math.sin(s * 1.4 + p[2]) + .2 * Math.sin(s * 1.9 + p[3])]; }; };   // where the block is after t seconds: smooth, a bit faster all the time

// ---- shapes to turn in your head: blocks stuck together that look different in a mirror ----
const norm = c => { const x = Math.min(...c.map(p => p[0])), y = Math.min(...c.map(p => p[1])); return c.map(p => (p[0] - x) + ',' + (p[1] - y)).sort().join(' '); };
C.mirror = c => c.map(([x, y]) => [-x, y]);
C.turns = c => [0, 1, 2, 3].map(k => norm(c.map(p => { let [x, y] = p; for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [x, y]; })));
C.shape = (n, r = any) => { for (;;) { const c = [[0, 0]], has = new Set(['0,0']); while (c.length < n) { const [x, y] = C.pick(c, r), [a, b] = C.pick([[1, 0], [-1, 0], [0, 1], [0, -1]], r), k = (x + a) + ',' + (y + b); if (!has.has(k)) { has.add(k); c.push([x + a, y + b]); } }
  const t = C.turns(c), w = c.map(p => p[0]), h = c.map(p => p[1]); if (Math.max(...w) - Math.min(...w) < 4 && Math.max(...h) - Math.min(...h) < 4 && !t.includes(norm(C.mirror(c))) && new Set(t).size === 4) return c.map(([x, y]) => [x - Math.min(...w), y - Math.min(...h)]); } };
C.turnList = (n = 10, o = {}, r = any) => { const kinds = C.even(['same', 'mirrored'], n, r), ang = C.even(o.angles || [0, 60, 120, 180], n, r); return kinds.map((want, i) => ({ want, cells: C.shape(o.cells || 5, r), angle: ang[i] * (r() < .5 ? 1 : -1), tag: ang[i] })); };

// ---- training: levels that go up when it's easy and down when it's too much ----
// ✏️ EDIT: how hard each level is (the first line in a list is level 1)
const at = (list, L) => list[clamp(L, 1, list.length) - 1];
C.TOP = 15;
C.DRILLS = {
  choice: L => { const [pads, limit] = at([[2, 1000], [2, 800], [4, 1150], [4, 1000], [4, 870], [4, 770], [6, 900], [6, 800], [6, 720], [8, 820], [8, 740], [8, 670], [8, 620], [8, 570], [8, 530]], L); return { n: 16, pads, limit, say: `${pads} blocks, ${limit / 1000} s` }; },
  go: L => { const limit = at([850, 740, 650, 580, 530, 490, 455, 425, 400, 380, 362, 346, 332, 320, 310], L); return { n: 18, stops: 6, limit, say: `Answer within ${limit / 1000} s` }; },
  memory: L => ({ n: 2 + L, rounds: 5, say: `${2 + L} digits` }),
  grid: L => ({ n: 2 + L, rounds: 5, say: `${2 + L} squares` }),
  order: L => ({ n: 3 + L, rounds: 5, say: `${3 + L} numbers` }),
  twoback: L => { const [back, pace] = at([[1, 2300], [1, 1800], [2, 2700], [2, 2300], [2, 1950], [2, 1650], [3, 2700], [3, 2300], [3, 1950], [3, 1650], [4, 2700], [4, 2300], [4, 1950], [4, 1650], [5, 2300]], L); return { back, pace, n: 16 + back, hits: 5, say: `${back === 1 ? 'Same as the one before' : `Same as ${back} before`}` }; },
  colors: L => { const limit = at([2600, 2200, 1900, 1650, 1450, 1300, 1180, 1080, 990, 910, 840, 780, 730, 690, 660], L); return { n: 16, clash: Math.min(.9, .45 + L * .04), limit, say: `Answer within ${limit / 1000} s` }; },
  turn: L => { const [cells, far, limit] = at([[4, 90, 7000], [5, 90, 6000], [5, 180, 6500], [5, 180, 5500], [6, 180, 5500], [6, 180, 4700], [7, 180, 4700], [7, 180, 4000], [8, 180, 4000], [8, 180, 3400], [9, 180, 3400], [9, 180, 2900], [10, 180, 2900], [10, 180, 2500], [11, 180, 2300]], L); return { n: 10, cells, angles: far === 90 ? [0, 45, 90] : [45, 90, 135, 180], limit, say: `${cells} blocks, ${limit / 1000} s` }; },
  aim: L => { const [size, life] = at([[84, 1800], [78, 1550], [72, 1350], [66, 1200], [60, 1080], [55, 980], [50, 900], [46, 840], [42, 790], [38, 750], [35, 715], [32, 685], [30, 660], [28, 640], [26, 620]], L); return { n: 20, size, life, say: `Targets stay ${life / 1000} s` }; },
};
C.next = (L, share) => clamp(share >= .8 ? L + 1 : share <= .5 ? L - 1 : L, 1, C.TOP);
C.plan = (day, tr) => { // three exercises a day from different corners, the ones you haven't done for longest first
  const r = C.dice(C.seed('plan ' + day)), last = id => (tr.last && tr.last[id]) || 0, out = []; const pool = C.mix(Object.keys(C.DRILLS), r).sort((a, b) => last(a) - last(b));
  for (const g of C.mix(['memory', 'focus', 'speed+hands'], r)) { const id = pool.find(x => g.includes(C.TESTS[x].g) && !out.includes(x)); if (id) out.push(id); } return out;
};

// ---- the 60-second check: five short parts, 200 points each ----
const points = (x, slow, fast) => Number.isFinite(x) && x > 0 ? Math.round(200 * clamp(Math.log(slow / x) / Math.log(slow / fast), 0, 1)) : 0;
C.CHECK = [ // ✏️ EDIT: from which time you get points, and which time gives all 200
  { id: 'reaction', name: 'Speed', n: 4, pts: r => points(r, 600, 170) }, { id: 'choice', name: 'Choice', n: 8, pts: r => points(r, 1400, 320) },
  { id: 'grid', name: 'Memory', n: 3, pts: r => Math.round(200 * clamp(r, 0, 1)) }, { id: 'colors', name: 'Focus', n: 8, pts: r => points(r, 2400, 520) }, { id: 'aim', name: 'Aim', n: 10, pts: r => points(r, 1600, 380) }];
C.checkSum = raw => { const parts = C.CHECK.map((c, i) => c.pts(raw[i])); return { parts, total: parts.reduce((a, b) => a + b, 0) }; };

// ---- days. A kind streak: one day off is fine, it only starts again after two in a row ----
C.day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
C.dayNo = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return m ? Math.round(Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5) : NaN; };
C.streak = (days, today) => {
  const t = C.dayNo(today), a = [...new Set(days.map(C.dayNo).filter(n => Number.isFinite(n) && n <= t))].sort((x, y) => x - y); let run = 0, best = 0, prev = -9;
  for (const n of a) { run = n - prev <= 2 ? run + 1 : 1; best = Math.max(best, run); prev = n; } const gap = a.length ? t - prev : 99;
  return { now: gap <= 2 ? run : 0, best, total: a.length, done: gap === 0, rested: gap === 2 };   // rested: yesterday was a day off, today it goes on
};

// ---- what you did before ---- log = { test: [[minute, score, 't'ouch | 'm'ouse | 'k'eyboard, tag], …] }, the newest last
C.KEEP = 300;
C.clean = raw => { const runs = raw && typeof raw === 'object' && raw.runs && typeof raw.runs === 'object' ? raw.runs : {}, out = {};
  for (const id of [...C.IDS, 'check']) { const a = (Array.isArray(runs[id]) ? runs[id] : []).filter(e => Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1]) && e[1] >= 0).map(e => [e[0], e[1], ['t', 'm', 'k'].includes(e[2]) ? e[2] : 'm', ...e.slice(3, 4)]); if (a.length) out[id] = a.slice(-C.KEEP); } return out; };
C.usual = (runs, kind) => { // your last 20 runs with the same kind of input (touch is slower than a mouse, so they aren't mixed)
  const a = (runs || []).filter(e => !kind || e[2] === kind).slice(-20).map(e => e[1]); if (a.length < 3) return null;
  const mid = C.median(a), low = C.quant(a, .25), high = C.quant(a, .75); return { n: a.length, mid, low, high, spread: Math.max((high - low) / 1.35, Math.abs(mid) * .04, 1e-6) };
};
C.compare = (x, u, less) => { const z = (x - u.mid) * (less ? -1 : 1) / u.spread; return { z, by: Math.abs(x - u.mid), word: Math.abs(z) < .7 ? 'same' : z > 0 ? 'better' : 'worse' }; };
C.today = (log, now, dayOf = m => C.day(new Date(m * 6e4))) => { const d = dayOf(now), out = []; for (const id of C.IDS) { const all = log[id] || [], a = all.filter(e => dayOf(e[0]) === d); if (!a.length) continue; const kind = a[a.length - 1][2], u = C.usual(all.filter(e => dayOf(e[0]) !== d), kind), v = C.median(a.filter(e => e[2] === kind).map(e => e[1])); out.push({ id, n: a.length, v, u, c: u && C.compare(v, u, C.TESTS[id].less) }); } return out; };

// ---- charts: where everything goes. Better is always up, also when a small number is better ----
C.ticks = (lo, hi, n = 4) => { const raw = (hi - lo || Math.abs(hi) || 1) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw * .999), out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.round(v * 1e6) / 1e6); return out; };
C.chart = (runs, less, w, h, o = {}) => {
  const a = runs.slice(-(o.max || 60)), v = a.map(e => e[1]), L = o.left || 46, R = 12, T = 12, B = 26; let lo = Math.min(...v), hi = Math.max(...v); const air = Math.max((hi - lo) * .12, hi * .03, .5); lo = Math.max(0, lo - air); hi += air;
  const y = x => { const q = (x - lo) / (hi - lo); return Math.round((T + (h - T - B) * (less ? q : 1 - q)) * 10) / 10; }, x = i => Math.round((L + (w - L - R) * (a.length < 2 ? .5 : i / (a.length - 1))) * 10) / 10;
  const best = less ? Math.min(...v) : Math.max(...v), dots = a.map((e, i) => ({ x: x(i), y: y(e[1]), v: e[1], t: e[0], kind: e[2], tag: e[3], best: e[1] === best })), trend = a.map((e, i) => ({ x: x(i), y: y(C.median(v.slice(Math.max(0, i - 4), i + 1))) }));
  const u = C.usual(a), dayOf = o.dayOf || (m => C.day(new Date(m * 6e4))), days = []; a.forEach((e, i) => { const d = dayOf(e[0]); if (!days.length || days[days.length - 1].day !== d) days.push({ day: d, x: x(i), i }); });
  return { dots, trend, best, ticks: C.ticks(lo, hi).map(t => ({ v: t, y: y(t) })), band: u && { y: Math.min(y(u.low), y(u.high)), h: Math.max(3, Math.abs(y(u.low) - y(u.high))), mid: y(u.mid), v: u.mid }, days, box: [L, T, w - L - R, h - T - B] };
};

// ---- two on one device ----
C.Duel = class {
  constructor(to = 5) { this.to = to; this.score = [0, 0]; this.phase = 'rest'; this.taps = [null, null]; this.t0 = 0; this.real = false; }
  arm() { this.phase = 'wait'; this.taps = [null, null]; this.real = false; }
  show(t, real) { if (this.phase === 'rest') return; this.phase = 'on'; this.t0 = t; this.real = real; }
  press(who, t) { if (this.phase === 'rest' || this.taps[who]) return false; this.taps[who] = { t, ok: this.phase === 'on' && this.real && t - this.t0 >= C.FASTEST }; return true; }
  judge() { // called a moment after the first tap, so that an earlier tap of the other one that arrives late still wins
    const [a, b] = this.taps; if (!a && !b) return null; this.phase = 'rest'; let who, why = 'fast', by = 0;
    if (a && b && a.ok && b.ok) { by = Math.abs(a.t - b.t); if (by < 2) return { who: -1, why: 'tie', by: 0 }; who = a.t < b.t ? 0 : 1; }
    else if (a && b && !a.ok && !b.ok) { if (Math.abs(a.t - b.t) < 2) return { who: -1, why: 'tie', by: 0 }; who = a.t < b.t ? 1 : 0; why = 'early'; }
    else { const good = a && a.ok ? 0 : b && b.ok ? 1 : -1; if (good >= 0) who = good; else { who = a ? 1 : 0; why = 'early'; } }
    this.score[who]++; const mine = this.taps[who]; return { who, why, by, ms: why === 'fast' ? mine.t - this.t0 : null, won: this.score[who] >= this.to };
  }
};

// ---- your own experiment: is A really better than B, or was it luck? Shuffle the runs 4000 times and see how often luck alone makes such a gap ----
C.versus = (a, b, less, seed = 7) => {
  if (a.length < 3 || b.length < 3) return null; const all = [...a, ...b], gap = C.mean(a) - C.mean(b), r = C.dice(seed); let n = 0; const N = 4000;
  for (let k = 0; k < N; k++) { const m = C.mix(all, r); if (Math.abs(C.mean(m.slice(0, a.length)) - C.mean(m.slice(a.length))) >= Math.abs(gap) - 1e-9) n++; }
  const luck = n / N; return { gap: Math.abs(gap), better: gap === 0 ? null : (gap < 0) === !!less ? 'a' : 'b', luck, word: luck < .05 ? 'clear' : luck < .2 ? 'maybe' : 'no' };
};

// ---- the rhythm of the screen ----
C.rhythm = stamps => { const g = stamps.slice(1).map((t, i) => t - stamps[i]).filter(x => x > 0); if (g.length < 10) return null; const mid = C.mean(g.filter(x => x < C.median(g) * 1.6)), hz = 1000 / mid, known = [24, 30, 40, 48, 50, 60, 72, 75, 80, 90, 100, 120, 144, 165, 180, 240].find(k => Math.abs(hz - k) / k < .04); return { hz: known || Math.round(hz), gap: Math.round(mid * 10) / 10, late: g.filter(x => x > mid * 1.6).length, n: g.length }; };

if (typeof module !== 'undefined') module.exports = C; else root.LabCore = C;
})(typeof window !== 'undefined' ? window : globalThis);
