// ⌨ The course: what each lesson is about, the text for it, and the stars. Runs in Node too.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', E = node ? require('./engine.js') : root.TypeEngine, T = node ? require('./texts.js') : root.TypeTexts, L = node ? require('./layouts.js') : root.TypeLayouts;

  // Lessons name the places on the keyboard, not letters. That way the same course works for every keyboard
  // ✏️ EDIT: [icon, name, speed for the third star, lessons]. A lesson: 'KeyF KeyJ' = two new keys, or [kind, name]
  const STEPS = [
    ['🏠', 'Home row', 8, ['KeyF KeyJ', 'KeyD KeyK', ['mix', 'Four keys'], 'KeyS KeyL', 'KeyA Semicolon', ['words', 'First words'], 'KeyG KeyH', ['words', 'Home row words'], ['speed', 'Quick home row']]],
    ['⬆', 'Top row', 10, ['KeyE KeyI', ['words', '@'], 'KeyR KeyU', ['words', 'Many more words'], 'KeyT KeyY', ['words', 'Two rows'], 'KeyW KeyO', ['words', 'Almost there'], 'KeyQ KeyP', ['words', 'All of the top row'], ['speed', 'Quick top row']]],
    ['⬇', 'Bottom row', 12, ['KeyV KeyM', ['words', 'Three rows'], 'KeyC Comma', 'KeyX Period', ['words', 'Rare letters'], 'KeyZ Slash', 'KeyB KeyN', ['words', 'Every letter'], ['speed', 'Quick alphabet']]],
    ['🔤', 'Real words', 18, [['extra', 'Special letters'], ['common', 'The most common'], ['pairs', 'Pairs that go together'], ['double', 'Double letters'], ['left', 'Left hand only'], ['right', 'Right hand only'], ['turns', 'Hands take turns'], ['long', 'Long words'], ['speed', 'Quick words']]],
    ['💬', 'Capitals and signs', 16, [['shift-r', 'Right Shift'], ['shift-l', 'Left Shift'], ['names', 'Names'], ['stops', 'Periods and commas'], ['ask', 'Questions'], ['quotes', 'Quotes'], ['signs', 'Colons and dashes'], ['sentences', 'Whole sentences']]],
    ['🔢', 'Numbers', 12, [['47', '4 and 7'], ['38', '3 and 8'], ['29', '2 and 9'], ['10', '1 and 0'], ['56', '5 and 6'], ['bignum', 'Long numbers'], ['times', 'Times and prices'], ['numwords', 'Words and numbers']]],
    ['💻', 'Signs for code', 12, [['()', 'Round brackets'], ['=+-*', 'Doing sums'], ['[]{}', 'More brackets'], ['<>/', 'Arrows and slashes'], ['_#@&', 'Rare signs'], ['code', 'Real code'], ['code', 'More real code']]],
    ['🚀', 'Speed', 20, [['run', '20 words a minute', 20], ['run', '25 words a minute', 25], ['run', '30 words a minute', 30], ['run', '35 words a minute', 35], ['run', '40 words a minute', 40], ['run', '45 words a minute', 45], ['run', '50 words a minute', 50], ['final', 'The big finale', 40]]],
  ];
  const THUMBS = [['t-right', 'Right thumb'], ['t-left', 'Left thumb'], ['t-turns', 'Thumbs take turns'], ['short', 'Short words and spaces'], ['corners', 'The far corners'], ['double', 'Double letters'], ['common', 'The most common'], ['long', 'Long words'], ['names', 'Capitals'], ['sentences', 'Sentences'], ['run', '25 words a minute', 25], ['run', '35 words a minute', 35]];
  const NAMES = 'Ada Ben Carla David Emma Felix Greta Hugo Ida Jonas Kim Lena Max Nina Oscar Paula Quentin Rosa Sam Tina Uma Victor Wanda Xenia Yara Zoe'.split(' ');
  const SKIP = new Set('tit kk kkk hh nn ss sss ass kz sa bj fk fu cu wc pd pp poo pis pip cum cul con sex fag wtf fuk'.split(' '));   // (groups of letters that would only make people giggle)
  const PHONE_LEFT = 'qwertasdfgzxcv';

  const list = (() => { const out = []; STEPS.forEach(([icon, step, goal, ls], s) => ls.forEach(l => { const keys = typeof l === 'string' ? l.split(' ') : null; out.push({ n: out.length + 1, step: s, icon, stepName: step, kind: keys ? 'keys' : l[0], keys, name: keys ? '' : l[1], goal: keys || !l[2] ? goal : l[2] }); })); return out; })();
  const thumbs = THUMBS.map((l, i) => ({ n: i + 1, step: 0, icon: '📱', stepName: 'Thumbs', kind: l[0], name: l[1], goal: l[2] || 15, thumb: true }));

  // The keys somebody knows when lesson n starts (n included)
  const known = (n, board) => { const s = new Set(); for (const l of list) { if (l.n > n) break; if (l.keys) l.keys.forEach(c => s.add(board.char(c))); } return s; };
  const special = board => { const base = known(999, board); return Object.keys(board.keys).map(c => board.char(c)).filter(c => /\p{L}/u.test(c) && !base.has(c)); };   // ä ö ü ß é è … wherever they are
  const title = (l, board) => l.name === '@' ? 'With ' + title(list[l.n - 2], board) : l.keys ? l.keys.map(c => board.char(c).toUpperCase()).join(' and ') : l.name;

  function lessonText(l, { board, lang = 'en', rnd }) {
    const kind = l.kind, all = T.allWords(lang), can = w => [...w].every(c => board.where[c]), out = [], add = (...w) => out.push(...w.filter(Boolean));
    const low = l.thumb ? null : l.step < 3 ? known(l.n, board) : null, fits = w => low ? [...w].every(c => low.has(c)) : l.thumb || can(w), pool = all.filter(w => w === w.toLowerCase() && w.length > 1 && fits(w)), W = pool.length >= 8 || low ? pool : all.filter(w => w.length > 1 && (l.thumb || can(w)));
    let was = ''; const pick = (p, n) => { for (let i = 0; i < n; i++) { let w = rnd.of(p); for (let k = 0; k < 9 && (w === was || out.slice(-Math.min(6, p.length - 1)).includes(w)); k++) w = rnd.of(p); out.push(was = w); } };
    const group = (a, b) => { for (let i = 0; i < 20; i++) { const g = rnd.of([a + b, b + a, a + b + a, b + a + b, a + a + b, b + b + a, a + a, b + b]); if (!SKIP.has(g) && g !== was) return was = g; } return a + b; };
    const groups = (news, n, others = news) => { for (let i = 0; i < n; i++) out.push(group(news[i % news.length], rnd.of(others.filter(x => x !== news[i % news.length])) || news[0])); };
    const some = (test, n, least = 6) => { const p = W.filter(test); if (p.length < least) return false; pick(p, n); return true; };
    const hand = w => [...w.toLowerCase()].map(c => l.thumb ? PHONE_LEFT.includes(c) ? 0 : 1 : (board.where[c] || {}).finger < 4 ? 0 : 1), sides = w => { const h = hand(w); let n = 0; for (let i = 1; i < h.length; i++) n += h[i] !== h[i - 1]; return n / Math.max(1, h.length - 1); };
    const cap = w => w[0].toUpperCase() + w.slice(1), sentences = n => { const p = T.SENTENCES[lang].filter(s => l.thumb || can(s)), q = p.length >= n ? p : T.SENTENCES.en, at = rnd.int(q.length); for (let i = 0; i < n; i++) add(...q[(at + i * 5) % q.length].split(' ')); };
    if (kind === 'keys') {
      const news = l.keys.map(c => board.char(c)), old = [...known(l.n - 1, board)].filter(c => c && !news.includes(c)), letters = pool.filter(w => news.some(c => w.includes(c)));
      for (const g of [news[0] + news[0], news[1] + news[1], news[0] + news[1], news[1] + news[0]]) if (!SKIP.has(g)) out.push(was = g);
      groups(news, 7); if (old.length) groups(news, 8, old.slice(-6)); if (letters.length >= 4) pick(letters, 10); else groups(news, 8, [...old, ...news]);
    } else if (kind === 'mix' || ((kind === 'words' || kind === 'speed') && low && pool.length < 5)) groups([...low], 24, [...low]);
    else if (kind === 'words' || kind === 'speed') { const fresh = low ? list.filter(x => x.n < l.n && x.keys).slice(-2).flatMap(x => x.keys).map(c => board.char(c)) : []; if (kind === 'words' && !some(w => fresh.some(c => w.includes(c)), 12, 5)) pick(pool, 12); pick(pool, kind === 'speed' ? 26 : 10); }
    else if (kind === 'extra') { const e = special(board), p = all.filter(w => can(w) && e.some(c => w.toLowerCase().includes(c))); if (e.length) { groups(e, 8, [...e, 'a', 'e']); if (p.length > 5) pick(p, 16); else groups(e, 12, ['a', 'e', 'n', 'r']); } else some(w => /[qzxjkvw]/.test(w), 22, 5) || pick(W, 22); }
    else if (kind === 'common') pick(T.WORDS[lang].filter(w => l.thumb || can(w)), 28);
    else if (kind === 'pairs') { const n = {}; for (const w of T.WORDS[lang]) for (let i = 1; i < w.length; i++) { const p = w.slice(i - 1, i + 1).toLowerCase(); n[p] = (n[p] || 0) + 1; } const top = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]); out.push(...E.wordsFor(top, W, 26, rnd, .95)); }
    else if (kind === 'double') some(w => /(.)\1/.test(w), 24) || pick(W, 24);
    else if (kind === 'left' || kind === 't-left') some(w => w.length > 2 && hand(w).every(h => !h), 24) || some(w => hand(w).filter(h => !h).length >= w.length * .75, 24) || pick(W, 24);
    else if (kind === 'right' || kind === 't-right') some(w => hand(w).every(h => h), 24) || some(w => hand(w).filter(h => h).length >= w.length * .75, 24) || pick(W, 24);
    else if (kind === 'turns' || kind === 't-turns') some(w => w.length > 2 && sides(w) >= .99, 24) || some(w => w.length > 2 && sides(w) >= .74, 24) || pick(W, 24);
    else if (kind === 'long') some(w => w.length >= 7, 16) || pick(W, 20);
    else if (kind === 'short') some(w => w.length <= 3, 30) || pick(W, 26);
    else if (kind === 'corners') some(w => /[qzxpm]/.test(w), 22) || pick(W, 22);
    else if (kind === 'shift-r' || kind === 'shift-l') { const side = kind === 'shift-r' ? 0 : 1, p = W.filter(w => hand(w)[0] === side); pick(p.length > 5 ? p : W, 22); out.forEach((w, i) => out[i] = cap(w)); }
    else if (kind === 'names') pick(NAMES, 20);
    else if (kind === 'stops') { pick(W, 8); out.forEach((w, i) => out[i] = w + (i % 2 ? ',' : '.')); sentences(2); }
    else if (kind === 'ask') { pick(W, 18); out.forEach((w, i) => { const s = i % 2 ? '!' : '?'; out[i] = i % 3 ? w + s : cap(w) + s; }); }
    else if (kind === 'quotes') { if (lang === 'en') pick("it's don't can't you're we'll isn't let's that's I'm he's she's won't they're didn't".split(' '), 12); pick(W, 10); out.forEach((w, i) => { if (!w.includes("'")) out[i] = `"${w}"`; }); }
    else if (kind === 'signs') { pick(W, 20); out.forEach((w, i) => out[i] = i % 3 === 0 ? w + ':' : i % 3 === 1 ? w + '-' + rnd.of(W) : w + ';'); }
    else if (kind === 'sentences') sentences(4);
    else if (/^\d\d$/.test(kind)) { const order = '4738291056', have = order.slice(0, order.indexOf(kind) + 2), d = [...kind], h = [...have]; for (let i = 0; i < 24; i++) out.push(i < 8 ? rnd.of(d) + rnd.of(d) + (i % 2 ? rnd.of(d) : '') : rnd.of(h) + rnd.of(d) + (i % 3 ? rnd.of(h) : '')); }
    else if (kind === 'bignum') for (let i = 0; i < 16; i++) out.push(String(rnd.int([900, 9000, 90000, 900000][i % 4]) + [100, 1000, 10000, 100000][i % 4]));
    else if (kind === 'times') add(...new T.Source({ kind: 'numbers', lang: 'en' }, rnd).more(18).words);
    else if (kind === 'numwords') { pick(W, 22); out.forEach((w, i) => { if (i % 2 === 0) out[i] = String(rnd.int(98) + 2); }); }
    else if (kind === 'code') { const s = new T.Source({ kind: 'code', code: l.n % 2 ? 'js' : 'py', lang: 'en' }, rnd).more(26); return { words: s.words, br: s.br, indent: s.indent }; }
    else if (kind === 'run' || kind === 'final') sentences(kind === 'final' ? 6 : 3);
    else { const signs = [...kind].filter(c => board.where[c]); out.push(...E.wordsFor(signs, W.filter(w => w.length < 6 && w === w.toLowerCase()), 20, rnd, .9)); }   // brackets and the like: 'word(word)'
    return { words: out };
  }

  // One lesson: gives a bit more of the keys that went wrong (at most twice), then counts the stars
  class Lesson {
    constructor(l, ctx) { this.l = l; this.ctx = ctx; const t = lessonText(l, ctx); this.words = t.words; this.br = t.br || new Set(); this.indent = t.indent || {}; this.more = 0; this.from = 0; }
    weak(hits) { const n = {}; for (const [c, ok] of hits) if (c !== ' ') { const a = n[c] || (n[c] = [0, 0]); a[ok ? 0 : 1]++; } return Object.entries(n).filter(([, a]) => a[1] >= 2 && a[1] / (a[0] + a[1]) >= .18).sort((a, b) => b[1][1] - a[1][1]).slice(0, 3).map(x => x[0]); }
    extend(run) {   // called at the last word → the keys that get another turn, or null
      if (this.more >= 2 || run.wi < this.words.length - 1 || /run|final|code|sentences/.test(this.l.kind)) return null;
      const w = this.weak(run.hits.slice(this.from)); this.from = run.hits.length; if (!w.length) return null; this.more++;
      const low = this.l.step < 3 && !this.l.thumb ? known(this.l.n, this.ctx.board) : null, { rnd } = this.ctx, p = T.allWords(this.ctx.lang || 'en').filter(x => low ? [...x].every(c => low.has(c)) : [...x].every(c => this.ctx.board.where[c])), withKey = p.filter(x => w.some(c => x.includes(c)));
      for (let i = 0; i < 8; i++) { const c = w[i % w.length], other = low ? rnd.of([...low].filter(x => x !== c)) || c : ''; this.words.push(withKey.length >= 4 && i > 2 ? rnd.of(withKey) : SKIP.has(c + other + c) ? c + other : c + other + c); }
      return w;
    }
    // ✏️ EDIT: finished = 1 star, 90% right = 2 stars, 95% and the speed = 3 stars
    result(run) { const r = run.result(), wpm = Math.round(r.wpm), fast = wpm >= this.l.goal, plain = this.l.kind === 'run' || this.l.kind === 'final'; return { wpm, acc: Math.round(r.acc), secs: r.secs, presses: r.presses, stars: plain ? fast ? r.acc >= 95 ? 3 : 2 : 1 : r.acc >= 95 && fast ? 3 : r.acc >= 90 ? 2 : 1, fast }; }
  }
  const API = { STEPS, list, thumbs, known, special, title, lessonText, Lesson, SKIP };
  if (node) module.exports = API; else root.TypeCourse = API;
})(typeof self !== 'undefined' ? self : this);
