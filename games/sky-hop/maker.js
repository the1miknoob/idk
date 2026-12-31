'use strict';
// Sky Hop, build your own level: you see the real sky, put one piece after the other and the robot checks if it can be done
const Maker = (() => {
  const $ = id => document.getElementById(id), { el, on, top } = Menu, OK = /^(?:[gmpbotUDFvw*_]\d[0-4]){1,60}$/, MAX = 60;
  // ✏️ EDIT: the pieces: [letter, icon, name]
  const PIECES = [['g', '🧱', 'Gate'], ['m', '⇅', 'Moving gate'], ['p', '🚪', 'Open and close'], ['t', '🚇', 'Tunnel'], ['b', '📦', 'Block'], ['o', '🦠', 'Swinging'], ['U', '⬆', 'Wind up'], ['D', '⬇', 'Wind down'], ['F', '⏩', 'Tailwind'], ['w', '🌊', 'Lake'], ['v', '🔄', 'Upside down'], ['*', '⭐', 'Star'], ['_', '➖', 'Nothing']].map(p => p[0] === 't' ? ['t', '🕳', 'Tunnel'] : p);
  let m = null, sel = 0, at = -1, openNow = false, robot = null, ask = 0; const text = c => c.map(q => q.join('')).join(''), slots = t => (t.match(/.\d\d/g) || []).map(q => [q[0], +q[1], +q[2]]);
  const clean = o => o && typeof o === 'object' && typeof o.c === 'string' && OK.test(o.c) ? { n: String(o.n || 'My level').slice(0, 24), w: Math.max(0, Math.min(5, o.w | 0)), v: Math.max(0, Math.min(2, o.v | 0)), c: o.c } : null;
  const list = () => { const l = GS.store.get('skyhop-made', []); return Array.isArray(l) ? l.map(clean).filter(Boolean).slice(0, 20) : []; }, put = l => GS.store.set('skyhop-made', l), make = o => ({ ...o, s: 7, c: slots(o.c) }), esc = s => { const d = document.createElement('i'); d.textContent = s; return d.innerHTML; };
  const link = o => location.href.split(/[?#]/)[0] + '#l=' + GS.pack(o);
  function open() {
    openNow = false; m = null; Menu.map(0); Menu.where = 'build'; const l = list();
    el(`${top('Build')}<div class="mine">${l.map((o, i) => `<div><b>${esc(o.n)}</b><button class="btn" data-p="${i}" aria-label="Play ${esc(o.n)}">▶</button><button class="btn" data-e="${i}" aria-label="Change ${esc(o.n)}">🔧</button><button class="btn" data-l="${i}" aria-label="Copy the link to ${esc(o.n)}">🔗</button><button class="btn" data-x="${i}" aria-label="Delete ${esc(o.n)}">🗑</button></div>`).join('') || '<p>Put gates, winds and lakes in a row, fly through them and send them to a friend.</p>'}</div><div class="row"><button class="btn gold primary" id="go">➕ New level</button></div>`, 'full');
    on('back', Menu.home); on('go', () => { if (l.length >= 20) return GS.toast('20 levels is the most. Delete one first.'); at = -1; edit({ n: `Level ${l.length + 1}`, w: 0, v: 1, c: 'g42g52*20g62g42' }); });
    for (const [k, f] of [['p', o => Game.begin({ k: 'own', m: make(o) })], ['e', (o, i) => { at = i; edit(o); }], ['l', o => GS.copyLink(link(o))], ['x', (o, i, b) => { if (b.dataset.sure) { l.splice(i, 1); put(l); open(); } else { b.dataset.sure = 1; b.textContent = 'Sure?'; } }]]) card(`[data-${k}]`, b => f(l[+b.dataset[k]], +b.dataset[k], b));
  }
  const card = (q, f) => document.querySelectorAll('#card ' + q).forEach(b => b.onclick = () => f(b));
  function edit(o) { m = make(o); sel = 0; openNow = true; Menu.where = 'edit'; draw(); }
  const now = () => ({ n: m.n, w: m.w, v: m.v, c: text(m.c) }), store = () => { const l = list(); if (at < 0) { at = l.length; l.push(now()); } else l[at] = now(); put(l); };
  function show() { Game.begin({ k: 'own', m }); Game.state = 'edit'; Menu.flying(false); const r = Game.run, s = r.s; s.x = r.L.at[sel] - 60; s.y = 280; r.world = m.w; }
  function draw() {
    show(); store(); const q = m.c[sel], tall = 'gmpbt*'.includes(q[0]), big = 'gmpbto'.includes(q[0]);
    el(`<div class="top"><button class="icon-btn" id="back" aria-label="Back">←</button><h2 class="sr-only">Build a level</h2><input class="field" id="b-name" maxlength="24" aria-label="Name of the level" value="${esc(m.n)}"><button class="btn primary" id="b-play">▶ Test</button></div>
      <div class="bench"><div class="row"><button class="btn" id="b-l" aria-label="Piece before">◀</button><b>${sel + 1} / ${m.c.length}</b><button class="btn" id="b-r" aria-label="Next piece">▶</button><button class="btn" id="b-up" aria-label="Higher" ${tall || q[0] === 'o' ? '' : 'disabled'}>▲</button><button class="btn" id="b-dn" aria-label="Lower" ${tall || q[0] === 'o' ? '' : 'disabled'}>▼</button><button class="btn" id="b-s" ${big ? '' : 'disabled'} aria-label="Size ${q[2] + 1} of 5">↕ ${q[2] + 1}</button></div>
      <div class="kinds">${PIECES.map(([k, ic, n]) => `<button class="${k === q[0] ? 'on' : ''}" data-k="${k}" aria-pressed="${k === q[0]}" aria-label="${n}" title="${n}">${ic}</button>`).join('')}</div>
      <div class="row"><button class="btn" id="b-add" aria-label="Add a piece" title="Add a piece">➕</button><button class="btn" id="b-del" aria-label="Delete this piece" title="Delete this piece">🗑</button><button class="btn" id="b-w" aria-label="World: ${Rules.WORLDS[m.w].name}" title="World: ${Rules.WORLDS[m.w].name}">🌍 ${m.w + 1}</button><button class="btn" id="b-v" aria-label="Speed: ${['slow', 'normal', 'fast'][m.v]}" title="Speed">⏱ ${m.v + 1}</button><button class="btn" id="b-bot" aria-label="Robot: can it be done?" title="Can it be done?">🤖</button><button class="btn" id="b-link" aria-label="Copy the link" title="Copy the link">🔗</button></div></div>`, 'map build');
    const go = f => () => { f(); draw(); }; on('back', () => { store(); open(); }); on('b-play', () => { store(); openNow = false; Game.begin({ k: 'own', m }); });
    on('b-l', go(() => sel = Math.max(0, sel - 1))); on('b-r', go(() => sel = Math.min(m.c.length - 1, sel + 1))); on('b-up', go(() => q[1] = Math.max(0, q[1] - 1))); on('b-dn', go(() => q[1] = Math.min(9, q[1] + 1))); on('b-s', go(() => q[2] = (q[2] + 1) % 5));
    on('b-add', () => { if (m.c.length >= MAX) return GS.toast(`${MAX} pieces is the most.`); m.c.splice(++sel, 0, ['g', Math.max(1, Math.min(8, q[1] + (sel % 2 ? 1 : -1))), 2]); draw(); }); on('b-del', go(() => { if (m.c.length > 1) { m.c.splice(sel, 1); sel = Math.min(sel, m.c.length - 1); } }));
    on('b-w', () => { m.w = (m.w + 1) % 6; draw(); GS.toast(Rules.WORLDS[m.w].name); }); on('b-v', () => { m.v = (m.v + 1) % 3; draw(); GS.toast(['Slow', 'Normal', 'Fast'][m.v]); }); on('b-link', () => GS.copyLink(link(now()))); on('b-bot', check); card('[data-k]', b => { q[0] = b.dataset.k; draw(); GS.toast(b.title); }); const lit = document.querySelector('.kinds .on'); if (lit) lit.parentNode.scrollLeft = lit.offsetLeft - lit.parentNode.clientWidth / 2; $('b-name').oninput = e => { m.n = e.target.value || 'My level'; store(); };
  }
  function check() {   // the robot thinks in its own thread, so nothing gets stuck
    if (!robot) { robot = new Worker('worker.js'); robot.onmessage = e => { if (e.data.id !== ask || !openNow) return; if (e.data.ok) { GS.sfx('win'); GS.toast('🤖 Yes! I made it to the end.', 2600); } else { GS.sfx('error'); const a = Game.run.L.at; let i = a.findIndex(x => x > e.data.x + 40); sel = Math.max(0, (i < 0 ? a.length : i) - 1); draw(); GS.toast('🤖 I always crash here. Make it wider or lower.', 3200); } }; }
    GS.toast('🤖 Let me try…', 1200); robot.postMessage({ id: ++ask, m: { ...m, c: m.c.map(q => [...q]) } });
  }
  function mark(c) { const r = Game.run, x = r.L.at[sel] - r.s.x + Scene.px; c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([12, 9]); Art.rr(c, x - 14, 12, 92, 520, 16); c.stroke(); c.setLineDash([]); }
  function fromLink() {
    const q = /#l=([\w-]+)/.exec(location.hash), o = q && clean(GS.unpack(q[1])); if (!o) return false; Menu.map(o.w); Menu.where = 'friend'; el(`<h2>${esc(o.n)}</h2><p>A friend built this level for you.</p><div class="row"><button class="btn gold primary" id="go">▶ Fly</button><button class="btn" id="keep">💾 Keep it</button><button class="btn" id="m-home">🏠 Menu</button></div>`);
    on('go', () => Game.begin({ k: 'own', m: make(o), theirs: 1 })); on('keep', () => { const l = list(); if (l.length < 20) { l.push(o); put(l); } GS.toast('Kept in Build'); }); on('m-home', Menu.home); return true;
  }
  return { open, fromLink, mark, close() { store(); open(); }, get openNow() { return openNow; } };
})();
window.Maker = Maker;
