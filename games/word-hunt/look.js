// Look back: how many words were still possible after each guess, how lucky it was, and what would have been cleverer.
'use strict';
WH.look = (guesses, answer) => {
  const { E, S, score } = WH, L = answer.length, all = WH.list[L], code = w => [...w].map(l => l.charCodeAt(0) - 97), cnt = new Int8Array(26);
  // the colors of a guess as one number, fast
  const pat = (g, a) => { let p = 0; for (let i = 0; i < L; i++) if (g[i] !== a[i]) cnt[a[i]]++; for (let i = 0; i < L; i++) { p *= 3; if (g[i] === a[i]) p += 2; else if (cnt[g[i]] > 0) { cnt[g[i]]--; p += 1; } } for (let i = 0; i < L; i++) cnt[a[i]] = 0; return p; };
  const mean = (g, left) => { const n = new Map(); for (const a of left) { const p = pat(g, a); n.set(p, (n.get(p) || 0) + 1); } let s = 0; for (const [p, v] of n) s += p === 3 ** L - 1 ? 0 : v * v; return s / left.length; };   // (how many words stay, on average)
  let d = WH.$('look'); if (!d) { d = E('dialog', 'look'); d.id = 'look'; document.body.append(d); }
  const rows = E('div', 'look-rows'), grade = E('p', 'look-grade', 'Thinking it through…'), row = E('div', 'row'); row.style.justifyContent = 'center'; row.append(WH.btn('Close', 'primary', () => d.close()));
  d.replaceChildren(E('h2', '', 'Look back'), E('p', 'muted small', `How many of my ${all.length} possible words were left after each guess.`), rows, grade, row); if (!d.open) d.showModal();
  const codes = all.map(code); let left = codes, i = 0; const marks = [], text = c => c.map(x => String.fromCharCode(97 + x)).join('');
  const next = () => {
    if (!d.open) return; if (i >= guesses.length) { const clever = marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length * 100) : 100; grade.textContent = ''; grade.append('Clever guesses: ', E('b', '', `${clever} of 100`)); GS.say(`Clever guesses: ${clever} of 100`); return; }
    const g = guesses[i], gc = code(g), before = left, p = pat(gc, code(answer)); left = before.filter(a => pat(gc, a) === p);
    const mine = mean(gc, before); let best = mine, bw = null; if (before.length > 1) for (const x of before.length > 2 ? codes : before) { const v = mean(x, before) - (before.includes(x) ? .01 : 0); if (v < best - .02) { best = v; bw = x; } }
    const n = left.length, r = E('div', 'look-row'), t = E('div', 'look-word'), info = E('div'), bar = E('div', 'look-bar'), fill = E('i'), hit = g === answer;
    score(g, answer).forEach((s, k) => t.append(E('i', 'tile ' + s, g[k]))); fill.style.width = Math.max(2, Math.sqrt(n / all.length) * 100) + '%'; bar.append(fill);
    const q = before.length > 1 ? Math.min(1, (Math.max(0, best) + 1) / (mine + 1)) : 1; if (i && before.length > 1) marks.push(q);
    const about = v => Math.max(1, Math.round(v)), luck = hit || before.length < 4 ? '' : n < mine * .45 ? ' Lucky! ' + about(mine) + ' is normal.' : n > mine * 1.7 ? ' Unlucky: ' + about(mine) + ' is normal.' : '';
    info.append(E('b', '', hit ? 'Found it!' : n === 0 ? 'The word is not on my list' : `${n} ${n === 1 ? 'word' : 'words'} left`), luck, hit ? '' : bar);
    const tip = hit && before.length > 3 ? `A great shot: ${before.length} words were possible.` : hit ? '' : bw && q < .82 ? `${text(bw).toUpperCase()} would leave about ${about(best)}.` : before.length > 2 ? 'A clever guess!' : ''; if (tip) info.append(E('small', 'muted', tip));
    if (!hit && n && n < 9) info.append(E('small', 'muted', 'Left: ' + left.map(text).join(', ')));
    r.append(t, info); rows.append(r); i++; setTimeout(next, GS.calm() ? 0 : 60);
  };
  setTimeout(next, 30);
};
