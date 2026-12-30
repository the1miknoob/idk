// ⌨ Typing Test, the counting part. It needs no page, so it also runs (and gets tested) in Node.
(function (root) {
  'use strict';

  // ---------- A dice with a seed: the same seed always gives the same words (race of the day, links to a friend) ----------
  function dice(seed) {
    let a = 2166136261; for (const c of String(seed)) { a ^= c.codePointAt(0); a = Math.imul(a, 16777619); } a >>>= 0;
    const next = () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    next.int = n => Math.floor(next() * n); next.of = list => list[Math.floor(next() * list.length)];
    return next;
  }

  // ---------- One run: every key goes in here, with the time it was pressed ----------
  // ✏️ EDIT: MORE = so many letters too many fit behind a word, PAUSE = a longer break (ms) says nothing about a key
  const MORE = 8, PAUSE = 2000;
  const rightIn = (w, t) => { let n = 0; for (let k = 0; k < t.length && k < w.length; k++) if (t[k] === w[k]) n++; return n; };

  class Run {
    // words: what has to be typed · limit: seconds (0 = until the last word) · strict: only the right key goes on (lessons, games)
    constructor(words, { limit = 0, strict = false } = {}) {
      Object.assign(this, { words, limit: limit * 1000, strict, typed: [''], wi: 0, on: false, over: false, t0: 0, last: 0, end: 0 });
      this.presses = this.right = this.slips = this.deleted = this.fixed = this.whole = 0;
      this.base = this.baseAll = 0;   // right letters and all letters in the words before this one
      this.line = [];                 // after each key: [ms, right letters so far, all letters so far, mistake 0/1] (for the chart)
      this.marks = [];                // when each word was done, in ms (a ghost runs along these)
      this.hits = [];                 // [letter asked for, right?, ms since the key before (0 = says nothing), letter before, letter pressed]
      this.prev = ''; this.missed = false;
    }
    get word() { return this.words[this.wi] ?? ''; }
    get have() { return this.typed[this.wi] ?? ''; }
    get next() { const w = this.word, k = this.have.length; return k < w.length ? w[k] : ' '; }   // the key that comes next
    begin(t) { if (!this.on) { this.on = true; this.t0 = this.last = t; } }
    late(t) { if (this.limit && this.on && t - this.t0 >= this.limit) { this.finish(); return true; } return false; }   // (keys after the end never count)
    note(want, ok, t, whole, pressed) {   // what this says about a single key
      const ms = this.prev && ok && t - this.last < PAUSE ? Math.max(0, Math.round(t - this.last)) : 0;
      if (!whole && !(this.strict && this.missed && !ok)) this.hits.push([want, ok, ms, this.prev, pressed]);
      this.prev = ok ? want : ''; this.missed = !ok; this.last = t;
    }
    count(ok) { this.presses++; if (ok) this.right++; else this.slips++; }
    log(t, slip) { this.line.push([t - this.t0, this.base + rightIn(this.word, this.have), this.baseAll + this.have.length, slip ? 1 : 0]); }

    key(ch, t, whole = false) {   // a letter → 'ok', 'bad', 'full' (no more room), 'done' (that was the last one) or 'over' (time is up)
      if (this.over || this.late(t)) return 'over';
      const w = this.word, have = this.have, want = w[have.length];
      if (want === undefined && !this.strict && have.length >= w.length + MORE) return 'full';
      this.begin(t);
      const ok = want === ch; this.count(ok);
      if (this.strict || w.startsWith(have)) this.note(want ?? ' ', ok, t, whole, ch);   // (after a mistake, the rest of the word says nothing about its keys)
      else this.last = t;
      if (ok || !this.strict) this.typed[this.wi] = have + ch;
      this.log(t, !ok);
      if (!this.limit && this.wi === this.words.length - 1 && this.typed[this.wi] === w) { this.marks[this.wi] = t - this.t0; this.finish(t); return 'done'; }
      return ok ? 'ok' : 'bad';
    }
    space(t, whole = false) {   // to the next word → like key(), and 'empty' when nothing is typed yet
      if (this.over || this.late(t)) return 'over';
      const w = this.word, have = this.have, ok = have === w;
      if (this.strict && !ok) return this.on ? this.key(' ', t, whole) : 'empty';
      if (!have.length) return 'empty';
      this.count(ok);
      if (w.startsWith(have)) this.note(ok ? ' ' : w[have.length], ok, t, whole, ' '); else { this.prev = ''; this.last = t; }
      this.base += rightIn(w, have) + (ok ? 1 : 0); this.baseAll += have.length + 1;
      this.marks[this.wi] = t - this.t0; this.wi++; this.typed[this.wi] = '';
      this.log(t, !ok);
      if (!this.limit && this.wi >= this.words.length) { this.finish(t); return 'done'; }
      return ok ? 'ok' : 'bad';
    }
    back(t, all = false) {   // Backspace → true when something was deleted. Back into the word before only when that one is wrong
      if (this.over || this.strict || this.late(t)) return false;
      const w = this.word, have = this.have;
      if (have.length) {
        const keep = all ? 0 : have.length - 1;
        for (let k = keep; k < have.length; k++) { this.deleted++; if (have[k] !== w[k]) this.fixed++; }
        this.typed[this.wi] = have.slice(0, keep);
      } else if (this.wi > 0 && this.typed[this.wi - 1] !== this.words[this.wi - 1]) {
        this.typed.length = this.wi; this.wi--; this.marks.length = this.wi;
        this.base -= rightIn(this.word, this.have); this.baseAll -= this.have.length + 1;
      } else return false;
      this.prev = ''; this.last = t; if (this.on) this.log(t, false);
      return true;
    }
    // Phones: words can arrive whole (swiped, suggested, corrected). The field on the page holds the word before and this one; compare it with what we know
    get mirror() { return (this.wi ? this.typed[this.wi - 1] + ' ' : '') + this.have; }
    sync(text, t) {
      const old = this.mirror, now = text.replace(/[\s\u00a0]/g, ' '); let p = 0, res = 'same';
      while (p < old.length && p < now.length && old[p] === now[p]) p++;
      for (let i = old.length; i > p; i--) if (!this.back(t)) return this.over ? 'over' : 'no';   // (into a word that was right already: no)
      const add = now.slice(p), whole = add.replace(/ /g, '').length > 1;
      if (whole) this.whole += add.trim().split(/ +/).length;
      for (const c of add) { const r = c === ' ' ? this.space(t, whole) : this.key(c, t, whole); if (res !== 'bad') res = r; if (r === 'done' || r === 'over') return r; }
      return p < old.length && !add ? 'back' : res;
    }
    finish(t) { if (this.over) return; this.over = true; this.end = this.limit || Math.max(0, (t ?? this.last) - this.t0); }

    // Words a minute: right letters + the space after each right word, ÷ 5, per minute
    speed(ms) {
      const last = this.over && this.wi < this.words.length && this.have === this.word ? 1 : 0, min = Math.max(ms / 1000, 1) / 60;   // (the last word counts like the others, with its space)
      const right = this.base + rightIn(this.word, this.have) + last, all = this.baseAll + this.have.length + last;
      return { wpm: right / 5 / min, raw: all / 5 / min, right, all };
    }
    get acc() { return this.presses ? this.right / this.presses * 100 : 0; }
    result() {
      const ms = this.end, s = this.speed(ms), secs = ms / 1000; let wrong = 0, extra = 0, left = 0;
      for (let i = 0; i <= this.wi && i < this.words.length; i++) {
        const w = this.words[i], t = this.typed[i] ?? '';
        for (let k = 0; k < Math.max(w.length, t.length); k++) if (k >= t.length) { if (i < this.wi) left++; } else if (k >= w.length) extra++; else if (t[k] !== w[k]) wrong++;
      }
      const points = []; let i = 0, miss = 0, at = [0, 0, 0, 0];
      const upto = (t, end) => { while (i < this.line.length && this.line[i][0] <= t * 1000) { at = this.line[i++]; miss += at[3]; } const min = Math.max(t, 1) / 12; points.push(end ? { t: Math.max(1, t), wpm: s.wpm, raw: s.raw, miss } : { t, wpm: at[1] / min, raw: at[2] / min, miss }); miss = 0; };
      for (let t = 1; t < secs - .5; t++) upto(t); upto(secs, true);
      const raws = points.map(p => p.raw), mean = raws.reduce((a, b) => a + b, 0) / raws.length, sd = Math.sqrt(raws.reduce((a, b) => a + (b - mean) ** 2, 0) / raws.length);
      return { wpm: s.wpm, raw: s.raw, acc: this.acc, secs, right: s.right, wrong, extra, left, fixed: this.fixed, deleted: this.deleted, whole: this.whole, slips: this.slips, presses: this.presses,
        steady: raws.length > 1 ? Math.max(0, Math.round(100 - sd / (mean || 1) * 100)) : null, points };
    }
    get missedWords() { return [...new Set(this.words.slice(0, this.wi).filter((w, i) => this.typed[i] !== w))]; }
  }

  // ---------- A ghost: somebody's run, as the time of each word ----------
  const packMarks = marks => { let was = 0; return marks.map(m => { const c = Math.max(0, Math.round((m - was) / 10)); was += c * 10; return c.toString(36); }).join('.'); };   // (hundredths of a second, so a link stays short)
  function openMarks(text) { if (typeof text !== 'string' || text.length > 6000 || !/^[0-9a-z]{1,5}(\.[0-9a-z]{1,5})*$/.test(text)) return null; let t = 0; return text.split('.').map(c => t += parseInt(c, 36) * 10); }
  function ghostAt(words, marks, ms) {   // where the ghost is: { wi, k } = word and letter, and letters since the start
    let lo = 0, hi = marks.length; while (lo < hi) { const m = lo + hi >> 1; if (marks[m] <= ms) lo = m + 1; else hi = m; }
    if (lo >= marks.length) return { wi: marks.length, k: 0, part: 1 };
    const from = lo ? marks[lo - 1] : 0, part = (ms - from) / Math.max(1, marks[lo] - from), w = words[lo] || '';
    return { wi: lo, k: Math.min(w.length, Math.floor(part * (w.length + 1))), part };
  }

  // ---------- What we know about your keys: how often right, how often wrong, how fast ----------
  const blank = () => ({ keys: {}, pairs: {}, mix: {} });
  function bump(o, k, ok, ms, keep) {
    const a = o[k] || (o[k] = [0, 0, 0]), n = a[0] + a[1];
    if (n >= keep) { a[0] *= (keep - 1) / n; a[1] *= (keep - 1) / n; }   // (old presses count less and less, so it shows how you type now)
    a[ok ? 0 : 1]++; if (ok && ms) a[2] = a[2] ? a[2] + (ms - a[2]) / Math.min(a[0] + 1, 20) : ms;
  }
  function learn(m, hits) {
    for (const [want, ok, ms, prev, pressed] of hits) {
      const c = want.toLowerCase(); bump(m.keys, c, ok, ms, 80); if (prev) bump(m.pairs, prev.toLowerCase() + c, ok, ms, 30);
      if (!ok && pressed && c !== ' ' && pressed !== ' ' && pressed.toLowerCase() !== c) { const x = c + pressed.toLowerCase(); m.mix[x] = (m.mix[x] || 0) + 1; }
    }
    const mix = Object.entries(m.mix); if (mix.length > 150) m.mix = Object.fromEntries(mix.sort((a, b) => b[1] - a[1]).slice(0, 80));
    return m;
  }
  const tidy = m => { const r = o => Object.fromEntries(Object.entries(o).map(([k, a]) => [k, [+a[0].toFixed(1), +a[1].toFixed(1), Math.round(a[2])]])); return { keys: r(m.keys), pairs: r(m.pairs), mix: m.mix }; };
  function model(x) {   // (saved data can be broken: keep only what makes sense)
    const m = blank(); if (!x || typeof x !== 'object') return m;
    for (const part of ['keys', 'pairs']) for (const [k, a] of Object.entries(x[part] || {})) if ([...k].length === (part === 'keys' ? 1 : 2) && Array.isArray(a) && a.length === 3 && a.every(n => Number.isFinite(n) && n >= 0)) m[part][k] = a.slice();
    for (const [k, n] of Object.entries(x.mix || {})) if ([...k].length === 2 && n > 0) m.mix[k] = n;
    return m;
  }
  const median = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  const typical = m => median(Object.entries(m.keys).filter(([k, a]) => k !== ' ' && a[2] && a[0] >= 3).map(([, a]) => a[2]));
  // How much a key needs practice: 1 = every 20th press wrong, or half as slow again as your others
  const need = (a, ms) => (a[1] + .24) / (a[0] + a[1] + 8) / .05 + Math.max(0, a[2] && ms ? a[2] / ms - 1.1 : 0) * 2;
  function weak(m, { n = 3, over = 1.1, only = () => true } = {}) {
    const ms = typical(m), rank = (o, least) => Object.entries(o).filter(([k, a]) => !k.includes(' ') && a[0] + a[1] >= least && [...k].every(only)).map(([k, a]) => ({ k, need: need(a, ms), err: a[1] / (a[0] + a[1]), ms: a[2] })).filter(x => x.need > over).sort((a, b) => b.need - a.need);
    const keys = rank(m.keys, 5).slice(0, n), pairs = rank(m.pairs, 4).filter(p => p.need > over * 1.4 && !keys.some(x => p.k.includes(x.k))).slice(0, Math.max(1, n - 1));
    return { keys, pairs, ms };
  }

  // ---------- Words around weak keys ----------
  function wordsFor(targets, list, n, rnd, share = .8) {   // targets: letters or pairs, the most important first
    const marks = targets.filter(t => !/[\p{L}]/u.test(t)), letters = targets.filter(t => /[\p{L}]/u.test(t)), out = [];
    const fit = letters.map(t => list.filter(w => w.toLowerCase().includes(t))), rare = letters.map((t, i) => fit[i].length ? 0 : 1);
    for (let i = 0; i < n; i++) {
      let w = ''; const turn = i % Math.max(1, targets.length), t = targets[turn], fresh = l => { let x = rnd.of(l); for (let j = 0; j < 12 && out.slice(-Math.min(5, l.length - 1)).includes(x); j++) x = rnd.of(l); return x; };
      if (rnd() < share && t !== undefined) {
        const j = letters.indexOf(t);
        if (j >= 0) w = rare[j] ? [t, t + t, t + rnd.of(list)[0]][rnd.int(3)] : (() => { const l = fit[j], a = fresh(l), b = fresh(l), hit = x => letters.filter(q => x.toLowerCase().includes(q)).length; return hit(b) > hit(a) ? b : a; })();   // (of two words, the one with more weak keys in it)
        else if (/\d/.test(t)) w = t.length > 1 ? t + rnd.int(10) : rnd.of([t + rnd.int(10), rnd.int(9) + 1 + t, rnd.int(9) + 1 + t + rnd.int(10)]);
        else w = /^[([{<"'¿¡«]$/.test(t) ? t + fresh(list) + ({ '(': ')', '[': ']', '{': '}', '<': '>', '¿': '?', '¡': '!', '«': '»' }[t] || t) : t.length === 1 && /[+=*/&|<>@#$%^~\\_-]/.test(t) ? fresh(list) + t + fresh(list) : fresh(list) + t;
      }
      out.push(w || fresh(list));
    }
    return out;
  }

  // ---------- Practice: rounds of words until your weak keys are fine (or after 8 rounds) ----------
  class Practice {
    constructor(targets, list, rnd, { words = 20, rounds = 8 } = {}) { Object.assign(this, { all: targets.slice(), left: targets.slice(), list, rnd, words, rounds, round: 0, seen: {}, before: {}, typical: [] }); for (const t of targets) this.seen[t] = []; }
    next() { this.round++; return wordsFor(this.left.length ? this.left : this.all, this.list, this.words, this.rnd); }
    after(hits) {   // → the keys that got fine in this round
      const ms = []; for (const [want, ok, t, prev] of hits) { const c = want.toLowerCase(), pair = (prev || '').toLowerCase() + c; for (const x of this.all) if (x === c || x === pair) this.seen[x].push([ok, t]); if (ok && t && c !== ' ') ms.push(t); }
      this.typical.push(...ms); const mid = median(this.typical.slice(-400)), was = this.left;
      this.left = was.filter(k => { const s = this.seen[k].slice(-14), bad = s.filter(x => !x[0]).length, t = s.filter(x => x[1]).map(x => x[1]); return s.length < 10 || bad > 1 || (t.length && median(t) > mid * 1.45); });
      return was.filter(k => !this.left.includes(k));
    }
    get done() { return this.round > 0 && (!this.left.length || this.round >= this.rounds); }
    report(k) { const s = this.seen[k], half = Math.max(5, Math.min(14, s.length >> 1)), rate = l => l.length ? Math.round(100 * l.filter(x => x[0]).length / l.length) : null; return { first: rate(s.slice(0, half)), now: rate(s.slice(-half)), fine: !this.left.includes(k) }; }
  }

  const API = { dice, Run, rightIn, packMarks, openMarks, ghostAt, blank, learn, model, tidy, weak, need, typical, median, wordsFor, Practice, MORE };
  if (typeof module !== 'undefined') module.exports = API; else root.TypeEngine = API;
})(typeof self !== 'undefined' ? self : this);
