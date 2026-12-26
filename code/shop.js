'use strict';
// The workshop: your own programs, examples to take apart, saving, and sharing by link.
// A program that comes by link is only shown. It never starts by itself.
const Shop = app => {
  const { store } = GS, h = Editor.h, $ = id => document.getElementById(id), KEY = 'code-projects', MAX = 60;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  let all = (Array.isArray(store.get(KEY, [])) ? store.get(KEY, []) : []).filter(p => p && typeof p.s === 'string').map(p => ({ id: str(p.id, 20) || 'x' + Math.random(), n: str(p.n, 60) || 'My program', s: p.s.slice(0, 40000), t: +p.t || 0 })).slice(0, MAX);
  let now = null, fromLink = false; const level = { id: 'shop', shop: 1, pic: 1, no: 0, ch: 6, name: 'Workshop', maps: [], tools: ['*'], sense: ["key('left')", "key('right')", "key('up')", "key('down')", "key('space')", 'mouse.down'], par: 1e9, hints: [], text: '' };
  const keep = () => store.set(KEY, all);
  function saved(src) { if (!now || src === now.s) return; now.s = src; now.t = Date.now(); if (!all.includes(now)) { all.unshift(now); if (all.length > MAX) all.pop(); } fromLink = false; keep(); app.save.shop = now.id; }
  const dlg = h('dialog', 'wide'); document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  function head() {
    const nm = h('button', 'name', '✏ ' + now.n); nm.setAttribute('aria-label', 'Name: ' + now.n + '. Change it'); nm.onclick = () => { const n = prompt('What’s it called?', now.n); if (n && n.trim()) { now.n = n.trim().slice(0, 60); if (all.includes(now)) keep(); head(); } };
    const b = (t, f, l) => { const x = h('button', 'btn', t); x.onclick = f; if (l) x.setAttribute('aria-label', l); return x; };
    const row = h('div', 'row', b('📂 Open', open), b('🔗 Share', share), b('📋 Commands', help));
    $('say').replaceChildren(h('div', 'shead', nm, row), ...(fromLink ? [h('p', 'more', 'This program came by a link. Have a look at it, and press Run if you want to try it.')] : now.tip ? [h('p', 'more', now.tip)] : []));
  }
  function load(p) { now = p; app.openShop(level, p.s); head(); if (all.includes(p)) app.save.shop = p.id; }
  const example = x => { if (location.hash) history.replaceState(null, '', location.pathname); fromLink = false; load({ id: 'p' + Date.now().toString(36), n: x.name, s: x.code, t: 0, tip: x.tip }); };
  const blank = () => example({ name: 'My program', code: "background('navy');\ncircle(160, 100, 40, 'gold');\n", tip: 'Everything you change is saved by itself.' });
  function open() {
    const mine = h('div', 'list'); const row = p => { const a = h('button', 'item', h('b', '', p.n), h('small', '', `${p.s.split('\n').length} lines${p.t ? ', ' + new Date(p.t).toLocaleDateString() : ''}`)), d = h('button', 'icon-btn', '🗑'); d.setAttribute('aria-label', 'Delete ' + p.n); a.onclick = () => { dlg.close(); fromLink = false; load(p); }; const r = h('div', 'pair', a, d); d.onclick = () => { const i = all.indexOf(p); all.splice(i, 1); keep(); const u = h('button', 'item', h('b', '', '↶ Bring “' + p.n + '” back')); u.onclick = () => { all.splice(i, 0, p); keep(); r.replaceWith(row(p)); }; r.replaceWith(u); u.focus(); }; return r; };
    mine.append(...all.map(row)); const n = h('button', 'btn gold', '➕ New program'), x = h('button', 'btn', 'Close'); n.onclick = () => { dlg.close(); blank(); }; x.onclick = () => dlg.close();
    dlg.replaceChildren(h('div', 'top', h('h2', '', 'Programs'), n, x), all.length ? mine : h('p', 'muted', 'Nothing here yet. Change an example or start a new one, and it’s saved by itself.'), ...EXAMPLES.flatMap(g => [h('h2', '', g.name), h('div', 'list grid', ...g.items.map(e => { const c = h('canvas'); try { const p = Paint.player(e.code); p.go(e.at || 40, e.keys || []); Pic.still(c, [...(p.all || []), ...p.shot], 200); } catch (z) { /* no picture then */ } const b = h('button', 'item ex', c, h('b', '', e.name), h('small', '', e.line)); b.onclick = () => { dlg.close(); example(e); }; return b; }))]));
    dlg.showModal(); dlg.scrollTop = 0;
  }
  function share() {
    const s = app.source(), pack = GS.pack({ n: now.n, s }); if (!s.trim()) return GS.toast('There’s nothing to share yet.'); if (pack.length > 15000) return GS.toast('This program is too long for a link.');
    GS.copyLink(location.origin + location.pathname + '#p=' + pack, '🔗 Link copied! Whoever opens it sees your program.');
  }
  function help() {
    const add = (t, ls) => [h('h2', '', t), h('div', 'cmds', ...ls.map(([c, d]) => h('p', '', h('code', '', c), ' ' + d)))], x = h('button', 'btn', 'Close'); x.onclick = () => dlg.close();
    dlg.replaceChildren(h('div', 'top', h('h2', '', 'All commands'), x), h('p', 'muted', 'The screen is 320 wide and 200 high. 0, 0 is at the top left.'),
      ...add('Draw', [["background('navy')", 'paints everything in one color'], ["circle(160, 100, 30, 'gold')", 'x, y, size, color'], ["rect(100, 80, 60, 40, 'red')", 'x, y, width, height, color'], ["line(0, 0, 320, 200, 'white', 3)", 'from, to, color, how thick'], ["text('Hi', 100, 50, 24, 'white')", 'words, x, y, size, color'], ["sprite('🚀', 160, 100, 40)", 'any emoji as a picture: x, y, size'], ['clear()', 'wipes the screen']]),
      ...add('Bix with a pen', [['forward(50)', 'also back(50)'], ['right(90)', 'degrees, also left(90)'], ["pen('red', 4)", 'color and how thick'], ['penUp(), penDown()', 'walk without drawing'], ['goTo(160, 100)', 'jump there without a line']]),
      ...add('Games', [['function tick() { … }', 'runs 60 times a second'], ["key('left')", 'true while it’s pressed. Also right, up, down, space and letters'], ['mouse.x, mouse.y, mouse.down', 'mouse or finger'], ['distance(x1, y1, x2, y2)', 'how far apart two things are'], ['random(1, 6)', 'a whole number from 1 to 6'], ['beep(440, 0.1)', 'a sound: how high, how long'], ["sound('pop')", 'also point, hit, win, lose, level'], ['stop()', 'ends the program'], ['print(score)', 'writes something down for you']]),
      ...add('JavaScript', [['let n = 0;  const name = "Bix";', 'boxes. const never changes'], ['for (let i = 0; i < 5; i++) { … }', 'five rounds'], ['while (n < 10) { … }', 'as long as it’s true'], ['if (n > 3) { … } else { … }', 'a question'], ['=== !== < > <= >= && || !', 'compare, and, or, not'], ['list.push(5)  list[0]  list.length', 'lists. Also pop, sort, map, filter, includes, join'], ['for (const x of list) { … }', 'one after the other'], ['{ x: 10, y: 20 }', 'things that belong together: ball.x'], ['Math.floor(2.7)', 'also round, abs, min, max, sqrt, sin, cos']]));
    dlg.showModal(); dlg.scrollTop = 0;
  }
  function link() { const m = /^#p=([\w-]{4,20000})$/.exec(location.hash); if (!m) return false; const v = GS.unpack(m[1]); if (!v || typeof v.s !== 'string') { GS.toast('This link is broken.'); return false; } fromLink = true; load({ id: 'p' + Date.now().toString(36), n: str(v.n, 60) || 'A program from a friend', s: v.s.slice(0, 40000), t: 0 }); return true; }
  addEventListener('hashchange', () => { if (/^#p=/.test(location.hash)) link(); });
  return { saved, head, link, enter() { if (now) return load(now); const p = all.find(q => q.id === app.save.shop); if (p) load(p); else if (all[0]) load(all[0]); else { example(EXAMPLES[0].items[0]); } }, mine: () => all.includes(now), help, make(n, s) { example({ name: n, code: s, tip: 'Now it’s yours. What about faster apples, two apples, or a bad one?' }); all.unshift(now); now.t = Date.now(); keep(); app.save.shop = now.id; app.keep(); } };
};
