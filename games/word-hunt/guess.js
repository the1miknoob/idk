// Guess the word with 1, 2 or 4 boards and 4 to 7 letters: "Two", "Four words", the other lengths and words from friends.
'use strict';
WH.games.guess = c => {
  const { E, S, score, SPOKEN } = WH, n = c.n, L = c.word ? c.word.length : c.len, T = c.tries;
  // which words of the list belong to a day: far apart, so a word doesn't come back soon
  const STEP = { 1: [0], 2: [230, 457], 4: [113, 343, 571, 172] }[n], list = WH.list[L];
  const words = c.word ? [c.word] : STEP.map(s => list[(c.no + s) % list.length]);
  const st = c.saved, SIDE = n === 2 ? ['Left', 'Right'] : ['1st', '2nd', '3rd', '4th'];
  st.g = (Array.isArray(st.g) ? st.g : []).filter(w => typeof w === 'string' && w.length === L && /^[a-z]+$/.test(w)).slice(0, T);
  let cur = '', busy = false;
  const found = i => st.g.indexOf(words[i]), won = () => words.every((w, i) => found(i) >= 0), over = () => won() || st.g.length >= T;

  c.play.classList.add('boards', 'n' + n); c.play.style.setProperty('--len', L); c.play.style.setProperty('--t', T);
  const boards = words.map((w, i) => { const b = E('div', 'wb'); b.setAttribute('role', 'group'); b.setAttribute('aria-label', n > 1 ? `${SIDE[i]} word` : 'Your guesses'); for (let r = 0; r < T; r++) { const l = E('div', 'wl'); for (let k = 0; k < L; k++) l.append(E('i', 'tile')); b.append(l); } c.play.append(b); return b; });
  const keys = WH.keyboard();
  if (n > 1) keys.querySelectorAll('.key:not(.wide)').forEach(k => { const p = E('span', 'pips'); words.forEach(() => p.append(E('i'))); k.append(p); });

  function render(anim = -1) {
    words.forEach((w, i) => {
      const end = found(i);
      boards[i].classList.toggle('solved', end >= 0 && anim < 0);
      [...boards[i].children].forEach((l, r) => {
        if (r === anim) { [...l.children].forEach((t, k) => { t.textContent = end >= 0 && end < r ? '' : st.g[r][k]; }); return; }
        const g = end >= 0 && r > end ? '' : st.g[r], res = g ? score(g, w) : null, now = r === st.g.length && !over() && end < 0;
        l.classList.toggle('now', now);
        [...l.children].forEach((t, k) => {
          const ch = g ? g[k] : now ? cur[k] || '' : ''; t.textContent = ch; t.className = 'tile' + (res ? ' ' + res[k] : ch ? ' typed' : '');
          if (res) { t.setAttribute('role', 'img'); t.setAttribute('aria-label', `${ch.toUpperCase()}, ${SPOKEN[res[k]]}`); } else { t.removeAttribute('role'); t.removeAttribute('aria-label'); }
        });
      });
    });
    if (anim >= 0) return;
    const rank = { hit: 3, near: 2, miss: 1 }, know = words.map((w, i) => { const m = {}, end = found(i); st.g.slice(0, end < 0 ? T : end + 1).forEach(g => score(g, w).forEach((s, k) => { if (!m[g[k]] || rank[s] > rank[m[g[k]]]) m[g[k]] = s; })); return m; });
    keys.querySelectorAll('.key:not(.wide)').forEach(k => {
      const l = k.dataset.k, s = know.map((m, i) => m[l] || (found(i) >= 0 ? 'gone' : ''));
      if (n === 1) k.className = 'key ' + s[0]; else { [...k.lastChild.children].forEach((p, i) => { p.className = s[i]; }); k.className = 'key multi' + (s.every(v => v === 'miss' || v === 'gone') ? ' out' : ''); }
    });
    if (!hinted()) c.line(st.g.length ? '' : n > 1 ? `Every guess counts for all ${n === 2 ? 'both' : 'four'} words.`.replace('all both', 'both') : c.from ? `${c.from} picked a word for you: ${L} letters.` : `Find the hidden word: ${L} letters, ${T} tries.`);
  }
  // hints: a letter first, then the meaning, for one word after the other
  const hinted = () => { if (!st.hint || over()) return false; const i = words.indexOf(st.hint.w); if (i < 0 || found(i) >= 0) return false; const who = n > 1 ? `${SIDE[i]} word: ` : ''; c.line(who + (st.hint.l && !st.hint.m ? `it has the letter ${st.hint.l.toUpperCase()}. Tap 💡 again for what it means.` : `it means "${WH.mean[words[i]]}"`)); return true; };
  function hint() {
    if (over()) return;
    let i = words.findIndex((w, k) => found(k) < 0); if (st.hint && st.hint.m && found(words.indexOf(st.hint.w)) < 0) { const j = words.findIndex((w, k) => found(k) < 0 && w !== st.hint.w && k > words.indexOf(st.hint.w)); if (j >= 0) i = j; }
    const w = words[i], open = [...new Set(w)].filter(l => !st.g.some(g => g.includes(l))), same = st.hint && st.hint.w === w;
    if (same && st.hint.m) return GS.toast('No more hints for this word');
    if (!WH.mean[w] && (same || !open.length)) return GS.toast('No more hints for this word');
    st.hint = same || !open.length ? { w, m: 1 } : { w, l: open[Math.floor(open.length / 2)] }; st.h = (st.h || 0) + 1;
    c.save(); render(); GS.sfx('point');
  }
  function hardProblem(g) {
    for (const old of st.g) { const res = score(old, words[0]); for (let i = 0; i < L; i++) { if (res[i] === 'hit' && g[i] !== old[i]) return `Hard mode: letter ${i + 1} must be ${old[i].toUpperCase()}`; if (res[i] === 'near' && !g.includes(old[i])) return `Hard mode: use the ${old[i].toUpperCase()}`; } }
    return '';
  }
  function submit() {
    const row = st.g.length, lines = boards.filter((b, i) => found(i) < 0).map(b => b.children[row]), no = msg => lines.forEach((l, i) => i ? l.classList.add('shake') : WH.shake(l, msg));
    lines.forEach(l => l.classList.remove('shake'));
    if (cur.length < L) return no('Not enough letters');
    if (!WH.ok[L].has(cur)) return no("That word isn't in my list");
    if (st.g.includes(cur)) return no('You already tried that one');
    const p = n === 1 && S.hard && hardProblem(cur); if (p) return no(p);
    c.began(); st.g.push(cur); const guess = cur; cur = ''; c.save(); busy = true; render(row);
    const quick = GS.calm(), gap = n > 1 ? 150 : 230, live = words.map((w, i) => i).filter(i => found(i) < 0 || found(i) === row);
    for (let k = 0; k < L; k++) setTimeout(() => {
      let top = 'miss';
      for (const i of live) { const s = score(guess, words[i])[k], t = boards[i].children[row].children[k]; if (s === 'hit' || s === 'near' && top === 'miss') top = s; t.className = 'tile flip'; setTimeout(() => t.classList.add(s), 210); }
      GS.tone(top === 'hit' ? 660 : top === 'near' ? 520 : 330, .08, 'sine', .09);
    }, quick ? 0 : k * gap);
    const at = setTimeout(() => {
      busy = false; render(); const just = live.filter(i => found(i) === row);
      for (const i of just) [...boards[i].children[row].children].forEach((t, k) => setTimeout(() => t.classList.add('dance'), k * 80));
      if (over()) return setTimeout(done, just.length ? 650 : 250);
      if (just.length) { GS.sfx('clear'); GS.toast(n > 1 ? `${SIDE[just[0]]} word found!` : 'Found it!'); }
      const left = T - st.g.length; GS.say(live.map(i => (n > 1 ? SIDE[i] + ' word: ' : '') + (found(i) === row ? 'found' : score(guess, words[i]).map((s, k) => `${guess[k].toUpperCase()} ${SPOKEN[s]}`).join(', '))).join('. ') + `. ${left} ${left === 1 ? 'guess' : 'guesses'} left.`);
    }, (quick ? 0 : (L - 1) * gap) + 520);
    c.off(() => clearTimeout(at));
  }
  function done(again) {
    const k = st.g.length, w = won(), stars = !w ? 0 : n === 1 ? (k <= 3 ? 3 : k <= 5 ? 2 : 1) : T - k >= 2 ? 3 : T - k + 1, hit = S.cb ? '🟧' : '🟩', near = S.cb ? '🟦' : '🟨';
    const count = words.filter((x, i) => found(i) >= 0).length;
    c.end({ stars, short: `${w ? k : 'X'}/${T}`, words, again: again === true,
      title: w ? (n === 1 ? `You got it in ${k}!` : `You found ${n === 2 ? 'both' : 'all four'} in ${k}!`) : n === 1 ? `The word was ${words[0].toUpperCase()}` : `You found ${count} of ${n}`,
      squares: n > 2 ? '' : st.g.map((g, r) => words.map((x, i) => found(i) >= 0 && r > found(i) ? '⬜'.repeat(L) : score(g, x).map(s => s === 'hit' ? hit : s === 'near' ? near : '⬛').join('')).join(' ')).join('\n'),
      extra: n === 1 ? [WH.btn('🔎 Look back', '', () => WH.load('look.js').then(() => WH.look(st.g, words[0])).catch(() => GS.toast('That did not load. Are you online?')))] : [] });
  }
  render(); if (over()) done(true);
  return { hint, key(k) {
    if (busy || over()) return false;
    if (k === 'Enter') submit(); else if (k === 'Backspace') { cur = cur.slice(0, -1); render(); } else if (/^[a-z]$/.test(k)) { if (cur.length < L) { cur += k; render(); GS.sfx('click'); } } else return false;
    return true;
  } };
};
