// Study Buddy's coach: the rules behind Learn, the practice test, the brain dump and Tower duel. It makes the questions, hints and marks.
// An "item" is one card with its set: { key, set, card }. So everything here can also mix several sets.
// Works in the browser (window.StudyCoach) and in Node (for tests).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./brain.js'));
  else root.StudyCoach = factory(root.StudyBrain);
})(typeof self !== 'undefined' ? self : this, function (B) {
  'use strict';
  const count = s => String(s).trim().split(/\s+/).length;
  const typed = a => count(a) <= 3 && String(a).length <= 28;   // short enough to ask for with the keyboard
  const low = s => String(s).toLowerCase().trim(), base = s => low(s).replace(/e?s$/, '');
  const ucfirst = s => s.charAt(0).toUpperCase() + s.slice(1);

  // the word, fact or question behind a card
  function thing({ card, set }) {
    if (card.kind === 'fact') return set.facts.find(f => f.id === card.id);
    if (card.kind === 'ask') return (set.open || []).concat(set.drill || []).find(q => q.id === card.id);
    return set.terms.find(t => (card.own ? t.own && t.term === card.front && t.def === card.back : !t.own && 't:' + t.term === card.id));
  }
  // words that could be mixed up with this one, but aren't right too. first: the ones you really mixed up before
  function others(t, set, r, n, first = []) {
    const L = set.terms.filter(x => !x.main && x !== t && low(x.term) !== low(t.term) && low(x.def) !== low(t.def) && B.alike(x.def, t.def) < .5);
    const mixed = L.filter(x => first.includes(x.term)).slice(0, 2), rest = B.similar(t, L.filter(x => !mixed.includes(x)), r, n);
    return mixed.concat(rest).slice(0, n);
  }
  const thin = t => !t.own && B.gist(t.masked || t.def).size < 3;   // ("Chemical element" could be a lot of words)

  // One question about a card. level 0: pick from a few · 1 and up: come up with it yourself. want: 'mc', 'tf' or 'type' (or nothing: what fits best)
  // → { kind: 'mc' | 'tf' | 'type' | 'self', prompt, quote, options, answer, explain, s }  ('self': think, look, say if you knew it)
  function ask(item, level, o = {}) {
    const r = o.r || Math.random, { card, set } = item, x = thing(item), w = o.want;
    const self = () => ({ kind: 'self', prompt: card.kind === 'term' ? 'What is it?' : card.kind === 'fact' ? 'What goes in the gap?' : 'Think of the answer first', quote: card.front, answer: card.back, explain: card.more || '', s: card.s });
    const out = q => ({ explain: '', s: card.s, ...q });
    if (!x) return self();
    if (card.kind === 'ask') return typed(x.a) && (level > 0 || w === 'type') ? out({ kind: 'type', prompt: x.blank ? 'Fill in the blank' : 'Type the answer', quote: x.q, answer: x.a, explain: x.blank ? x.q.replace(/_{3,}/, x.a) : '' }) : self();
    if (card.kind === 'fact') {
      const quote = `${x.before}_____${x.after}`, easy = level === 0 || w === 'mc' || w === 'tf';
      if (easy && w !== 'type') {
        const no = (o.mix || []).filter(m => low(m) !== low(x.answer) && !/^\d/.test(x.answer) === !/^\d/.test(m)).slice(0, 1), wrong = [...new Set(no.concat(B.distractors(x, set, r, 3)))].slice(0, 3);
        if ((w === 'tf' || !w && r() < .22) && wrong.length) { const lie = r() < .5; return out({ kind: 'tf', prompt: 'True or false?', quote: lie ? x.before + wrong[0] + x.after : x.text, options: ['True', 'False'], answer: lie ? 'False' : 'True', explain: x.text, lie: lie ? wrong[0] : '' }); }
        if (wrong.length > 1) return out({ kind: 'mc', prompt: 'Fill in the blank', quote, options: B.shuffle([x.answer, ...wrong], r), answer: x.answer, explain: x.text });
      }
      return typed(x.answer) ? out({ kind: 'type', prompt: 'Fill in the blank', quote, answer: x.answer, explain: x.text }) : self();
    }
    const quote = x.masked || B.mask(x.def, x.term), explain = `${x.term}: ${x.def}`, back = x.own && typed(x.def);   // (back: a word pair, like in a language, so it can be asked both ways)
    if (level === 0 && w !== 'type' || w === 'mc' || w === 'tf') {
      const wrong = others(x, set, r, 3, o.mix), clear = wrong.find(t => !B.tells(t));
      if ((w === 'tf' || !w && r() < .2) && clear && !x.main) { const lie = r() < .5; return out({ kind: 'tf', prompt: 'True or false?', quote: `${x.term}: ${lie ? clear.def : x.def}`, options: ['True', 'False'], answer: lie ? 'False' : 'True', explain, lie: lie ? clear.term : '' }); }
      if (wrong.length > 1) {
        const long = Math.max(x.def.length, ...wrong.map(t => t.def.length)) > 170;
        if (x.main || !long && !B.tells(x) && wrong.every(t => !B.tells(t)) && r() < .4 || back && r() < .5) return out({ kind: 'mc', prompt: back ? `What does “${x.term}” mean?` : `Which one describes ${/^[A-Z]/.test(x.term) && !x.lc ? x.term : `“${x.term}”`}?`, options: B.shuffle([x.def, ...wrong.map(t => t.def)], r), answer: x.def, explain });
        return out({ kind: 'mc', prompt: 'Which one matches this?', quote, options: B.shuffle([x.term, ...wrong.map(t => t.term)], r), answer: x.term, explain });
      }
    }
    if (back && r() < .4) return out({ kind: 'type', prompt: 'What does this mean?', quote: x.term, answer: x.def, explain });
    return typed(x.term) && !x.main && !thin(x) ? out({ kind: 'type', prompt: 'Which word or name matches this?', quote, answer: x.term, explain }) : self();
  }

  // what a wrong answer really is: "Magma: molten rock below the ground" → { t, d }
  function about(given, q, set) {
    if (!given || low(given) === low(q.answer)) return null;
    const k = base(given), t = set.terms.find(t => t.def === given || base(t.term) === k) || (String(given).length > 4 ? set.terms.find(t => B.check(given, t.term)) : null);
    if (t && low(t.term) !== low(q.answer)) return { t: t.term, d: t.def };
    const f = /\d{3,4}/.test(given) || /^[A-Z]/.test(given) ? set.facts.find(f => low(f.answer) === low(given) && f.text !== q.explain) : null;
    if (f) return { t: f.answer, d: f.text };
    const e = /^\d{3,4}/.test(given) && (set.notes.timeline || []).find(x => String(x.year) === String(given)); return e ? { t: String(e.year), d: e.text } : null;
  }
  // a hint: for typing the word with some letters filled in (null = still hidden), for choosing two answers that are wrong
  function hint(q, n) {
    if (q.kind === 'type') return [...q.answer].map((c, i, a) => (!/[\p{L}\p{N}]/u.test(c) || i === 0 || /[\s-]/.test(a[i - 1]) || n > 1 && i % 2 === 0 ? c : null));
    if (q.kind === 'mc') return q.options.filter(x => x !== q.answer).slice(0, Math.max(1, q.options.length - 2));
    return null;
  }

  // ---------- the practice test ----------
  // parts: choose, true or false, match the words, write the answer. Every card is asked once, and no question gives away another one's answer
  function exam(items, o = {}) {
    const r = o.r || Math.random, kinds = o.kinds || ['mc', 'tf', 'match', 'type'], n = Math.min(o.n || 20, 60);
    const pool = B.shuffle(items.filter(i => { const x = thing(i); return x && !x.main; }), r).sort((a, b) => (b.card.own ? 1 : 0) - (a.card.own ? 1 : 0)), used = new Set(), texts = [];
    const spoils = q => { const a = low(q.answer); return a.length > 3 && !/^(true|false)$/.test(a) && texts.some(t => t.t.includes(a)) || texts.some(t => t.a.length > 3 && `${low(q.prompt)} ${low(q.quote || '')}`.includes(t.a)); };
    const note = q => texts.push({ t: `${low(q.prompt)} ${low(q.quote || '')}`, a: /^(true|false)$/i.test(q.answer) ? '' : low(q.answer) });
    const parts = [], left = () => pool.filter(i => !used.has(i));
    const W = { mc: .45, tf: .2, type: .35 }, sum = kinds.reduce((s, k) => s + (W[k] || 0), 0) || 1;
    const words = pool.filter(i => i.card.kind === 'term' && i.card.front.length <= 40 && i.card.back.length <= 160 && !thin(thing(i)) && !B.tells(thing(i)));
    let pairs = kinds.includes('match') && words.length >= 4 ? Math.min(words.length, sum === 1 && !W[kinds[0]] ? 8 : Math.max(4, Math.round(n * .2)), 7) : 0;
    if (pairs) {
      const pick = []; for (const i of words) { if (pick.length >= pairs) break; if (pick.every(p => B.alike(p.card.back, i.card.back) < .5 && low(p.card.front) !== low(i.card.front))) pick.push(i); }
      if (pick.length >= 4) { pick.forEach(i => { used.add(i); note({ prompt: '', quote: i.card.back, answer: i.card.front }); }); parts.push({ kind: 'match', title: 'Match the words with their meanings', qs: pick.map(i => ({ kind: 'match', item: i, prompt: '', quote: B.mask(i.card.back, i.card.front), answer: i.card.front, explain: '', s: i.card.s })), options: B.shuffle(pick.map(i => i.card.front), r) }); } else pairs = 0;
    }
    const make = (k, title, m) => {
      const qs = [];
      if (k === 'mc') {   // questions teachers wrote for a textbook come first
        const L = []; for (const s of new Set(items.map(i => i.set))) for (const q of s.asks || []) if (q.o.length > 2) L.push({ q, set: s, key: (items.find(i => i.set === s) || {}).key });
        for (const { q, set, key } of B.shuffle(L, r)) { if (qs.length >= Math.ceil(m * .5)) break; const keep = q.o.some(x => /\b(?:above|both|neither|all of|none of|[a-d] and [a-d])\b/i.test(x)), Q = { kind: 'mc', prompt: q.q.replace(/_{3,}(?=\w)/g, '$& '), quote: '', options: keep ? q.o : B.shuffle(q.o, r), answer: q.o[q.a], explain: q.why || '', s: q.s, item: { key, set, card: null } }; if (!spoils(Q)) { note(Q); qs.push(Q); } }
      }
      for (const i of left()) { if (qs.length >= m) break; const q = ask(i, k === 'type' ? 1 : 0, { r, want: k }); if (q.kind !== k || spoils(q)) continue; used.add(i); note(q); qs.push({ ...q, item: i }); }
      if (qs.length) parts.push({ kind: k, title, qs });
    };
    const rest = n - (pairs || 0), size = k => (kinds.includes(k) ? Math.max(1, Math.round(rest * W[k] / sum)) : 0);
    make('mc', 'Choose the right answer', size('mc')); make('tf', 'True or false?', size('tf'));
    make('type', 'Write the answer', kinds.includes('type') ? Math.max(1, rest - parts.filter(p => p.kind !== 'match').reduce((s, p) => s + p.qs.length, 0)) : 0);
    const order = ['mc', 'tf', 'match', 'type']; parts.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    let no = 0; for (const p of parts) for (const q of p.qs) q.no = ++no;
    return { parts, total: no };
  }
  const right = (q, given) => given != null && given !== '' && (q.kind === 'type' ? B.check(given, q.answer) : given === q.answer);

  // ---------- the brain dump ----------
  const norm = s => low(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/(\d)[,.](?=\d{3})/g, '$1').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\b(the|a|an|of)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const stem = w => { if (w.length > 4) w = w.replace(/mata$/, 'ma').replace(/(?:ies|es|s|ing|ed|y|e)$/, ''); return w.length > 6 ? w.replace(/(?:um|on|us|u|a|i)$/, '') : w; };   // (nucleus and nuclei, bacterium and bacteria)
  function near(a, b) {   // the same word, or one small slip in a longer word
    if (a === b) return true; if (/\d/.test(a + b) || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = a.length, k = b.length; while (i < j && i < k && a[i] === b[i]) i++; while (j > i && k > i && a[j - 1] === b[k - 1]) { j--; k--; }
    return j - i <= 1 && k - i <= 1 || j - i === 2 && k - i === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
  }
  // what there is to remember: the key words, then the years, names and numbers from the best facts
  function targets(items, most = 24) {
    const out = [], have = new Set(), title = new Set(items.flatMap(i => norm(i.set.title).split(' ').map(stem)));
    const add = (i, label, d, alt, sort) => { const k = norm(label).split(' ').map(stem).join(' '); if (!k || have.has(k) || out.length >= most || k.split(' ').every(w => title.has(w))) return; have.add(k); out.push({ item: i, id: i.card.id, key: i.key, label, d, sort, W: [k, alt && norm(alt).split(' ').map(stem).join(' ')].filter(Boolean).map(s => { const w = s.split(' '), big = w.filter(x => /\d/.test(x) || x.length > 2 && !/^(?:les|une|der|die|das|den|dem|los|las|una|uno|gli)$/.test(x)); return big.length ? big : w; }),   // ("chat" is enough for "le chat")
      near: sort === 'word' ? null : [...B.gist(d)].map(stem).filter(w => !title.has(w) && !k.includes(w)) }); };
    const T = items.filter(i => i.card.kind === 'term' && !(thing(i) || {}).main && count(i.card.front) <= 5), F = items.filter(i => i.card.kind === 'fact');
    for (const i of T.slice(0, F.length ? Math.ceil(most * .7) : most)) add(i, i.card.front, i.card.back, i.card.own && typed(i.card.back) ? i.card.back : '', 'word');
    for (const i of F) { const f = thing(i); if (f && count(f.answer) <= 4 && !(f.type === 'name' && count(f.answer) < 2)) add(i, f.answer, f.text, '', f.type === 'year' ? 'year' : f.type === 'name' ? 'name' : f.type === 'term' ? 'word' : 'number'); }
    return out;
  }
  function spot(text, list) {   // → the ones that are in the text
    const S = norm(text).split(' ').filter(Boolean).map(stem);
    return list.filter(t => t.W.some(L => S.some((w, i) => {
      if (!L.some(l => near(w, l))) return false;
      const part = S.slice(i, i + L.length + 1); if (!L.every(l => part.some(p => near(p, l)))) return false;
      return !t.near || !t.near.length || S.slice(Math.max(0, i - 14), i + 16).some(p => t.near.some(l => near(p, l)));   // (a year or a name only counts together with something about it)
    })));
  }

  // ---------- quick questions for Tower duel: short enough to read in a few seconds ----------
  function quick(items, n, r = Math.random) {   // → [{ q: the question, o: [answers], a: which one is right, w: the explanation }]
    const out = [], ok = q => q.kind === 'mc' && q.options.length >= 3 && q.options.every(x => x.length <= 44) && (q.quote || q.prompt).length <= 170, seen = new Set();
    const add = (q, t) => { const k = low(t); if (seen.has(k)) return; seen.add(k); out.push({ q: t, o: q.options.slice(0, 4), a: q.options.indexOf(q.answer), w: String(q.explain || '').slice(0, 220) }); };
    for (const i of B.shuffle(items, r)) { if (out.length >= n) break; if ((thing(i) || {}).main) continue; for (let t = 0; t < 3; t++) { const q = ask(i, 0, { r, want: 'mc' }); if (ok(q)) { add(q, q.quote || q.prompt); break; } } }
    const T = []; for (const s of new Set(items.map(i => i.set))) for (const q of s.asks || []) if (q.o.length > 2 && q.o.length < 5 && q.o.every(x => x.length <= 44) && q.q.length <= 150) T.push(q);
    B.shuffle(T, r).slice(0, Math.floor(n / 3)).forEach((q, k) => { if (out.length >= n) out.splice(k, 1); add({ options: q.o, answer: q.o[q.a], explain: q.why }, q.q); });
    return B.shuffle(out, r).slice(0, n);
  }

  return { ask, about, hint, exam, right, targets, spot, quick, thing, typed, ucfirst };
});
