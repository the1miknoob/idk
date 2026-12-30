'use strict';
/* The screen of a case: the map, the notebook, the keys below it, and the clues. It only knows the case that is open (G), game.js does the rest. */
const BOOK = (() => {
  const L = LOGIC, $ = id => document.getElementById(id), LIE = 9, wide = matchMedia('(min-width: 900px)'), short = matchMedia('(max-width: 899px) and (max-height: 480px) and (orientation: landscape)'), HEAD = { place: 'Where?', thing: 'With what?', time: 'When?' }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let G = null, changed = () => {};
  const name = p => CASE.person(G.P, p).name, look = p => CASE.person(G.P, p).look, marks = p => { const m = {}; for (const k in G.P.marks) m[k] = G.P.marks[k] >> p & 1; return m; };
  const full = () => (1 << G.P.n) - 1, face = (p, o = {}) => ART.face(look(p), { marks: marks(p), ...o });
  const tile = (P, c, v, cls = '') => { const k = P.cols[c], x = P.vals[c][v]; return k === 'time' ? `<span class="t ${cls}" style="--c:#dfe6ff">${x}</span>` : `<span class="t ${cls}"${k === 'place' ? ` style="--c:${PLACES[x][2]}"` : ''}>${ART.pic(x)}</span>`; };

  // your marks are M (crossed out) and Y (that's it); everything that follows from them is worked out again every time
  function derive(g = G) {
    const P = g.P, n = P.n, N = L.fresh(P);
    for (let c = 1; c <= P.k; c++) for (let p = 0; p < n; p++) { N[c][p] &= ~g.M[c][p]; if (g.Y[c][p] >= 0) N[c][p] &= 1 << g.Y[c][p]; }
    for (let go = true; go;) { go = false; for (let c = 1; c <= P.k; c++) for (let p = 0; p < n; p++) if (L.one(N[c][p])) { for (let q = 0; q < n; q++) if (q !== p && N[c][q] & N[c][p]) { N[c][q] &= ~N[c][p]; go = true; } } else for (let v = 0; v < n; v++) if (N[c][p] >> v & 1 && L.who(N, [c, v]) === 1 << p) { N[c][p] = 1 << v; go = true; break; } }
    g.N = N; g.broken = L.broken(N); g.D = !P.lies ? 0 : g.LY >= 0 ? 1 << g.LY : (1 << n) - 1 & ~g.LM; return g;
  }
  const blank = P => ({ M: [...Array(P.k + 1)].map(() => Array(P.n).fill(0)), Y: [...Array(P.k + 1)].map(() => Array(P.n).fill(-1)), LM: 0, LY: -1 });
  const snap = () => JSON.stringify([G.M, G.Y, G.LM, G.LY]);
  function edit(f, sound = 'pop') { const old = snap(), before = G.N.map(r => r.slice()), b0 = G.broken; f(); if (snap() === old) return; G.undo.push(old); if (G.undo.length > 60) G.undo.shift(); derive(); GS.sfx(sound); GS.buzz(8); paint(before); if (G.broken && !b0) { GS.toast('That doesn’t fit together. ↶ takes it back.'); GS.say('That doesn’t fit together.'); } changed(); }
  function undo() { const s = G.undo.pop(); if (!s) return GS.toast('Nothing to take back.'); [G.M, G.Y, G.LM, G.LY] = JSON.parse(s); derive(); GS.sfx('click'); paint(); changed(); }
  function yes(v) {
    const [p, c] = G.sel; if (c === LIE) return edit(() => { if (v) { G.LY = G.LY === p ? -1 : p; G.LM &= ~(1 << p); } else { if (G.LY === p) G.LY = -1; G.LM ^= 1 << p; } if (L.bits(full() & ~G.LM).length === 1) G.LY = L.low(full() & ~G.LM); }, 'place');
    const was = G.Y[c][p] === v; edit(() => { G.Y[c][p] = was ? -1 : v; if (!was) G.M[c][p] &= ~(1 << v); }, 'place'); if (!was) GS.say(`${name(p)} ${CASE.did(G.P, c, v)}.`);
  }
  function no(v) { const [p, c] = G.sel; if (c === LIE) return; if (!(G.M[c][p] >> v & 1) && !(G.N[c][p] >> v & 1) && G.Y[c][p] < 0) { const q = G.N[c].findIndex(m => m === 1 << v); return GS.toast(q >= 0 ? `That’s already ${name(q)}.` : 'That can’t be, says the notebook.'); } edit(() => { G.M[c][p] ^= 1 << v; if (G.Y[c][p] === v) G.Y[c][p] = -1; }); }

  // ---- drawing: the screen is built once per case, then only the changes are painted ----
  function open(g, onChange) {
    G = g; changed = onChange; const P = G.P; derive(); G.sel = G.sel || [0, 1]; G.clue = G.clue || 0;
    $('play').innerHTML = `<div class="bar"><button class="icon-btn" data-a="back" aria-label="Back to the office" title="Back">←</button><div class="ttl"><h1></h1><small></small></div><button class="icon-btn" data-a="undo" aria-label="Undo" title="Undo">↶</button><button class="icon-btn" data-a="hint" aria-label="Ask Potato for a hint" title="Ask Potato (H)">${ART.dog()}</button><button class="btn gold" data-a="accuse">Accuse</button></div>
      <div class="cols"><div class="lhs"><div class="map" id="map" role="list" aria-label="Map, from left to right"></div><div class="book${P.k > 2 ? ' k3' : ''}" id="book" style="--k:${P.k}${P.lies ? `;--l:${wide.matches ? 52 : 40}px` : ''}" role="group" aria-label="Notebook"></div><div class="pick" id="pick" role="group"></div></div>
      <div class="rhs"><div class="potato" id="coach" hidden></div><div class="tabs" id="tabs" role="group" aria-label="Clues"></div><div id="clues"></div><div class="potato" id="hint" hidden></div></div></div><p class="kb">Arrow keys: move · 1 to ${P.n}: cross out · Shift + number: yes · N and B: next clue, last clue · H: hint · L: look · A: accuse</p>`;
    $('play').querySelector('.ttl h1').textContent = G.title;
    $('map').innerHTML = P.places.map((id, v) => `<div role="listitem" class="${P.cols[P.goal[0]] === 'place' && P.goal[1] === v ? 'goal' : ''}" data-v="${v}">${ART.room(id)}<div class="in"></div><span>${PLACES[id][0]}</span></div>`).join('');
    let h = '<span class="h"></span>' + P.cols.slice(1).map(k => `<span class="h">${HEAD[k]}</span>`).join('') + (P.lies ? '<span class="h">Liar?</span>' : '');
    for (let p = 0; p < P.n; p++) { h += `<button class="who" data-look="${p}">${face(p)}<b>${esc(name(p))}</b></button>`; for (let c = 1; c <= P.k; c++) h += `<button class="cell" data-c="${c}" data-p="${p}">${P.vals[c].map((_, v) => tile(P, c, v)).join('')}<span class="n"></span></button>`; if (P.lies) h += `<button class="cell lie" data-c="${LIE}" data-p="${p}"></button>`; }
    $('book').innerHTML = h;
    drawClues(); paint(); size();
  }
  function size() {   // rows and pictures as big as this screen allows
    if (!G || $('play').hidden) return; const cell = $('book').querySelector('.cell'); if (!cell) return; const n = G.P.n, h = innerHeight, pk = $('pick'), side = $('play').querySelector(short.matches ? '.rhs' : '.lhs'); if (pk.parentNode !== side) { if (short.matches) side.prepend(pk); else side.append(pk); }   // (on a phone on its side the keys go next to the notebook)
    const other = wide.matches ? (h < 700 ? 375 : 460) : short.matches ? 164 : (h < 700 ? 432 : 470) + ($('coach').hidden ? 0 : 60);
    $('book').style.setProperty('--row', Math.max(short.matches ? 38 : 42, Math.min(wide.matches ? 54 : 58, Math.floor((h - other) / n) - 4)) + 'px');
    $('book').style.setProperty('--s', Math.min(32, Math.floor((cell.clientWidth - 4 - 2 * (n - 1)) / n)) + 'px'); $('book').classList.toggle('slim', cell.clientWidth < 104); $('map').style.maxHeight = Math.min(180, Math.round($('map').clientWidth / n * 1.25)) + 'px';
  }
  function paint(before) {
    const P = G.P, N = G.N, ref = new Set(CASE.about(P, P.clues[G.clue]).map(r => r.join(' ')));
    $('book').querySelectorAll('.cell').forEach(b => {
      const c = +b.dataset.c, p = +b.dataset.p, on = G.sel[0] === p && G.sel[1] === c; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on);
      if (c === LIE) { const s = G.D === 1 << p ? 2 : G.D >> p & 1 ? 0 : 1; b.textContent = ['?', '👍', '🎭'][s]; b.setAttribute('aria-label', `${name(p)}: ${['liar or not?', 'tells the truth', 'is the liar'][s]}`); return; }
      const m = N[c][p], sure = L.one(m); b.classList.toggle('sure', sure); b.classList.toggle('bad', !m); if (before) { b.classList.remove('new'); if (sure && before[c][p] !== m) { void b.offsetWidth; b.classList.add('new'); } }
      [...b.querySelectorAll('.t')].forEach((t, v) => { t.classList.toggle('no', !(m >> v & 1)); t.hidden = sure && !(m >> v & 1); t.classList.toggle('hl', !sure && ref.has(c + ' ' + v)); }); b.lastChild.textContent = sure ? CASE.short(P, c, L.low(m)) : '';
      b.setAttribute('aria-label', `${name(p)}, ${HEAD[P.cols[c]]} ${sure ? CASE.short(P, c, L.low(m)) : 'maybe ' + CASE.list(L.bits(m).map(v => CASE.short(P, c, v)), 'or')}`);
    });
    $('book').querySelectorAll('.who').forEach(b => { const p = +b.dataset.look; b.setAttribute('aria-label', `Look at ${name(p)}: ${CASE.look(P, p)}`); b.style.boxShadow = ref.has('0 ' + p) ? 'inset 0 0 0 3px var(--gold)' : ''; });
    $('map').querySelectorAll('[data-v]').forEach(r => { const v = +r.dataset.v, p = P.S[0].find(q => N[1][q] === 1 << v), box = r.querySelector('.in'), is = p === undefined ? '' : String(p); r.classList.toggle('hl', ref.has('1 ' + v)); if (box.dataset.p !== is) { box.dataset.p = is; box.innerHTML = p === undefined ? '' : face(p); } r.setAttribute('aria-label', `${CASE.short(P, 1, v)}: ${p === undefined ? 'nobody yet' : name(p)}`); });
    keys();
  }
  function keys() {
    const P = G.P, [p, c] = G.sel, box = $('pick'), had = box.contains(document.activeElement) ? [...box.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    if (c === LIE) { const s = G.D === 1 << p ? 1 : G.D >> p & 1 ? -1 : 0; box.innerHTML = [['👍', 'Tells the truth'], ['🎭', 'Is the liar']].map(([i, t], v) => `<div class="${s === v ? 'yes' : ''}"><button class="v" data-yes="${v}" aria-pressed="${s === v}"><span style="font-size:20px">${i}</span>${t}</button></div>`).join(''); box.setAttribute('aria-label', `${name(p)}: honest or not?`); } else {
      const m = G.N[c][p], sure = L.one(m); box.setAttribute('aria-label', `${name(p)}: ${HEAD[P.cols[c]]}`);
      box.innerHTML = P.vals[c].map((_, v) => { const is = m >> v & 1, n = CASE.short(P, c, v); return `<div class="${is ? sure ? 'yes' : '' : 'no'}"><button class="v" data-yes="${v}" aria-label="${n}: yes" aria-pressed="${!!(sure && is)}">${tile(P, c, v)}<span>${n}</span></button><button class="x" data-no="${v}" aria-label="${n}: ${is ? 'cross out' : 'crossed out'}" aria-pressed="${!is}">✗</button></div>`; }).join('');
    }
    if (had >= 0) { const b = box.querySelectorAll('button')[had]; if (b) b.focus(); }
  }
  function card(i) {
    const P = G.P, cl = P.clues[i], s = CASE.say(P, i), used = G.used >> i & 1;
    return `<div class="clue${used ? ' used' : ''}${i === G.clue ? ' on' : ''}" data-clue="${i}"><div class="by">${cl.by < 0 ? ART.dog() : face(cl.by)}${cl.by < 0 ? 'Potato' : esc(name(cl.by))}</div><div class="acts">${cl.see ? '<button class="icon-btn" data-look="-1" aria-label="Look at everybody" title="Look at everybody">👀</button>' : ''}<button class="icon-btn${used ? ' on' : ''}" data-used="${i}" aria-pressed="${!!used}" aria-label="Clue ${i + 1}: done with it" title="Done with this clue">✓</button></div><p>${s.pre ? esc(s.pre) + ' ' : ''}<b>${esc(s.fact)}</b>${s.post ? ' ' + esc(s.post) : ''}</p></div>`;
  }
  // the same button again after a part of the page was drawn anew (so the keyboard doesn't lose its place)
  const mark = el => el && el.dataset && Object.keys(el.dataset).length ? Object.entries(el.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : '';
  function drawClues() {
    const P = G.P, act = document.activeElement, was = act && ($('tabs').contains(act) || $('clues').contains(act)) ? mark(act) : ''; $('tabs').innerHTML = P.clues.map((cl, i) => `<button data-tab="${i}" class="${i === G.clue ? 'on' : ''}${G.used >> i & 1 ? ' used' : ''}" aria-label="Clue ${i + 1}, ${cl.by < 0 ? 'Potato' : esc(name(cl.by))}" aria-pressed="${i === G.clue}">${cl.by < 0 ? ART.dog() : face(cl.by)}<small>${i + 1}</small></button>`).join('');
    $('clues').className = wide.matches ? 'list' : ''; $('clues').innerHTML = wide.matches ? P.clues.map((_, i) => card(i)).join('') : card(G.clue); const again = was && $('play').querySelector('.rhs ' + was); if (again) again.focus({ preventScroll: true });
  }
  function clue(i, quiet) { const n = G.P.clues.length; G.clue = (i + n) % n; drawClues(); paint(); const on = wide.matches && $('clues').querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); if (!quiet) { GS.sfx('click'); const s = CASE.say(G.P, G.clue), by = G.P.clues[G.clue].by; GS.say(`${by < 0 ? 'Potato' : name(by)}: ${s.fact}`); } changed(); }
  function select(p, c) { G.sel = [p, c]; shut(); paint(); }
  // the line-up: everybody next to each other, big enough to see a missing button
  function lineup(p) {
    shut(); const d = document.createElement('div'); d.className = 'lineup'; d.id = 'lineup'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Look at everybody');
    d.innerHTML = `<header>Look closely<button class="icon-btn" data-a="shut" aria-label="Close">✕</button></header><div class="men">${G.P.S[0].map(q => `<button data-row="${q}">${ART.body(look(q), { marks: marks(q) })}<span><b>${esc(name(q))}</b>${esc(CASE.look(G.P, q))}</span></button>`).join('')}</div>`;
    $('play').querySelector(short.matches ? '.cols' : '.lhs').append(d); GS.sfx('click'); (d.querySelector(`[data-row="${p}"]`) || d.querySelector('[data-a]')).focus({ preventScroll: true });
  }
  function shut() { const d = $('lineup'); if (d) d.remove(); return !!d; }
  wide.addEventListener('change', () => { if (G && !$('play').hidden) { drawClues(); size(); } }); addEventListener('resize', size);
  return { open, blank, derive, mark, edit, undo, yes, no, paint, clue, select, lineup, shut, drawClues, tile, face, name, look, marks, size, esc, LIE, get G() { return G; } };
})();
