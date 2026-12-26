'use strict';
/* Crumbs, part 8: the menus. Worlds, the book, keeping and sharing, settings, the challenge screens, and how the page starts. */
const Menus = (() => {
  const C = Crumbs, { E, S, el, btn, icon, word, big } = C, { BOOK, MATS, ID, TABS } = Stuff, $ = q => document.querySelector(q), store = GS.store, dlg = $('#dlg'), over = $('#overlay'), card = $('#card');
  const LV = typeof Levels === 'undefined' ? [] : Levels.LIST, MANY = 40;      // ✏️ EDIT: how many worlds of their own people can keep
  const SKY = { night: 'Night', day: 'Day', dusk: 'Evening', space: 'Space', cave: 'Cave', plain: 'Plain' };

  /* ---- one window for everything ---- */
  const close = () => { if (dlg.open) dlg.close(); };
  function open(title, cls, fill) {
    C.shut(); dlg.className = cls; dlg.textContent = ''; const head = el('div', 'dhead'), h = el('h2', '', title), body = el('div', 'dbody'); h.id = 'dtitle';
    head.append(h, btn('icon-btn', '✕', 'Close', close)); dlg.append(head, body); fill(body); if (!dlg.open) dlg.showModal(); C.frozen = true; dlg.scrollTop = 0;
  }
  dlg.addEventListener('close', () => { C.frozen = false; }); dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  const seg = (list, now, name, fn) => { const s = el('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', name); for (const [k, t] of list) { const b = btn(k === now ? 'on' : '', t, '', () => { for (const q of s.children) { q.classList.toggle('on', q === b); C.press(q, q === b); } fn(k); }); C.press(b, k === now); s.append(b); } return s; };
  const toggle = (text, small, on, fn) => { const l = el('label', 'toggle tline'), i = el('input'), t = el('span', '', text); i.type = 'checkbox'; i.checked = on; i.onchange = () => fn(i.checked); if (small) t.append(el('small', '', small)); l.append(i, t); return l; };
  const say = (title, text, ...buttons) => { card.textContent = ''; card.append(el('h2', '', title)); for (const t of [].concat(text)) card.append(typeof t === 'string' ? el('p', '', t) : t); const r = el('div', 'row'); r.append(...buttons); card.append(r); over.classList.add('show'); const b = r.querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  const hush = () => over.classList.remove('show');

  /* ---- going to another world ---- */
  let mineId = 0, ready = 'valley', lv = null, before = null;
  function go(make, title, opts = {}) { if (lv && before && before.s) leave(); else endLevel(); const keep = C.dirty; if (keep) C.remember(); C.load(make, title, { ...opts, keep }); mineId = opts.mine || 0; ready = opts.id || ''; if (keep) GS.toast('↶ brings your last world back', 2600); }
  function readyMade(id) { const w = Worlds.LIST.find(q => q.id === id) || Worlds.LIST[0]; go(() => Worlds.build(w.id, ...C.roomFor()), w.name, { id: w.id }); C.tip(w.name, w.say, 6000); if (w.id === 'valley' || w.id === 'fireworks') C.party(); }
  function empty() { go(() => { const o = E.make(...C.roomFor()); o.sky = SKY[S.sky] ? S.sky : 'day'; E.use(o); }, '', { counting: true }); C.tip('An empty world', 'pick something and draw'); }
  const read = c => { try { const b = Squeeze.unpack(c); return b && E.decode(b); } catch { return null; } };

  /* ---- keeping worlds on this device ---- */
  const mine = () => { const a = store.get('crumbs.mine', []); return Array.isArray(a) ? a.filter(w => w && typeof w.c === 'string' && typeof w.n === 'string') : []; };
  const keepMine = a => { store.set('crumbs.mine', a); const b = store.get('crumbs.mine', []); return Array.isArray(b) && b.length === a.length && (!a.length || b[0].c === a[0].c); };
  const pack = () => Squeeze.pack(E.encode(1)), keepNow = () => store.set('crumbs.now', C.dirty ? { c: pack(), n: C.name, t: mineId } : null);
  function rescue() {                                   // a link from a friend must not push out the world you were building
    const now = store.get('crumbs.now', null), a = mine(); if (!now || typeof now.c !== 'string' || a.length >= MANY || a.some(w => w.c === now.c)) return; const o = read(now.c); if (!o) return;
    C.load(() => E.use(o), ''); if (keepMine([{ t: Date.now(), n: String(now.n || 'My last world').slice(0, 30), c: now.c, p: thumb() }, ...a])) store.set('crumbs.now', null);
  }
  function thumb(w = 208, h = 134) { const p = C.picture(1), c = C.canvas(w, h), x = c.getContext('2d'), k = Math.max(w / p.width, h / p.height); x.drawImage(p, (w - p.width * k) / 2, (h - p.height * k) / 2, p.width * k, p.height * k); return c.toDataURL('image/jpeg', .72); }
  function save() {
    const pic = thumb(), c = pack(); open('Save this world', 'mid', b => {
      const a = mine(), old = a.find(w => w.t === mineId), im = el('img', 'shot'), i = el('input', 'field'), r = el('div', 'line'); im.src = pic; im.alt = 'Your world'; i.maxLength = 30; i.value = old ? old.n : 'My world ' + (a.length + 1); i.setAttribute('aria-label', 'Name of your world');
      const put = same => {
        const w = { t: same ? old.t : Date.now(), n: i.value.trim().slice(0, 30) || 'My world', c, p: pic }, all = same ? [w, ...a.filter(q => q !== old)] : [w, ...a];
        if (all.length > MANY || !keepMine(all)) { store.set('crumbs.mine', a); GS.toast('There is no room left. Delete an old world first.', 3600); return; } mineId = w.t; C.name = w.n; C.dirty = true; close(); GS.sfx('place'); GS.toast('Saved. You find it under Worlds.');
      };
      i.onkeydown = e => { if (e.key === 'Enter') put(!!old); }; r.append(btn('btn gold', '💾 Save', '', () => put(!!old))); if (old) r.append(btn('btn', 'Save as a new one', '', () => put(false))); b.append(im, i, r);
    });
  }
  function mineCard(w) {
    const n = el('div', 'mine'), c = btn('wcard', '', w.n, () => { const o = read(w.c); if (!o) { GS.toast('This world is broken. Sorry!'); return; } close(); go(() => E.use(o), w.n, { counting: true, mine: w.t }); C.dirty = true; }), im = el('img'), t = el('span', '', w.n), d = btn('icon-btn del', '🗑', 'Delete ' + w.n, () => {
      const q = el('div', 'sure'); q.append(el('b', '', 'Delete it?'), btn('btn', '🗑 Yes', '', () => { keepMine(mine().filter(z => z.t !== w.t)); worlds(); }), btn('btn', 'No', '', () => { q.remove(); d.focus(); })); n.append(q); q.children[2].focus();
    }); if (/^data:image\//.test(w.p)) im.src = w.p; im.alt = ''; if (w.t > 1e12) t.append(el('small', '', new Date(w.t).toLocaleDateString('en', { day: 'numeric', month: 'short' }))); c.append(im, t); n.append(c, d); return n;
  }
  function worlds() {
    open('Worlds', 'wide', b => {
      const r = el('div', 'line'), a = mine(); r.classList.add('three'); r.append(btn('btn primary', '➕ Empty', 'Empty world', () => { close(); empty(); }), btn('btn', '💾 Save', 'Save this world', save), btn('btn', '🔗 Share', 'Share this world', share)); b.append(r);
      if (a.length) { const g = el('div', 'cards'); g.append(...a.map(mineCard)); b.append(el('h3', 'sect', 'Your worlds'), g); }
      const g = el('div', 'cards'); Worlds.LIST.forEach((w, k) => { const c = btn('wcard', '', '', () => { close(); readyMade(w.id); }), p = el('i', 'pic'), t = el('span', '', w.name); c.removeAttribute('title'); p.style.backgroundPosition = `${k % 5 * 25}% ${(k / 5 | 0) * 100 / 3}%`; t.append(el('small', '', w.say)); c.append(p, t); g.append(c); }); b.append(el('h3', 'sect', 'Ready to play'), g);
    });
  }

  /* ---- a link that has the whole world in it ---- */
  function share() {
    let c = pack(); if (c.length > 7000) c = Squeeze.pack(E.encode(0)); const n = C.name || '', url = `${location.origin}${location.pathname}#w=${c}${n ? '&n=' + encodeURIComponent(n) : ''}`, pic = thumb(416, 268);
    open('Share this world', 'mid', b => {
      const im = el('img', 'shot'), r = el('div', 'line'); im.src = pic; im.alt = 'Your world'; r.append(btn('btn gold', '🔗 Copy the link', '', () => GS.copyLink(url))); if (navigator.share) r.append(btn('btn', '📤 Send it', '', () => navigator.share({ title: 'Crumbs', text: 'Look at my world in Crumbs!', url }).catch(() => {}))); r.append(btn('btn', '📷 Picture', '', photo));
      b.append(im, el('p', 'muted', 'The whole world is inside the link. Whoever opens it can play with it.'), r); if (url.length > 8000) b.append(el('p', 'muted', '⚠ This world is so full that the link gets very long. Some apps cut long links off.'));
    });
  }
  function photo() {
    const k = Math.max(2, Math.round(1280 / E.W)); C.picture(k).toBlob(async f => {
      if (!f) return; const file = new File([f], 'crumbs.png', { type: 'image/png' }); if (C.rough && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = el('a'); a.href = URL.createObjectURL(f); a.download = 'crumbs.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); GS.sfx('place'); GS.toast('📷 Picture saved');
    }, 'image/png');
  }

  /* ---- the book of discoveries ---- */
  let filter = 'all';
  function book() {
    open('Book of discoveries', 'wide', b => {
      const n = C.found.size, bar = el('div', 'prog'), i = el('i'), list = el('div'); i.style.width = n / BOOK.length * 100 + '%'; bar.append(i); b.append(el('p', 'muted', n ? `You found ${n} of ${BOOK.length}. Tap an empty page for a hint.` : `There are ${BOOK.length} things to find. Mix two materials and see what happens. Tap an empty page for a hint.`), bar);
      const fill = () => { list.textContent = ''; for (const [id, , title] of [...TABS.slice(1), ['', '', 'Weather and more']]) {
        const all = BOOK.filter(p => ((MATS[ID[p.a]] || {}).tab || '') === id), some = all.filter(p => filter === 'all' || C.found.has(p.key) === (filter === 'found')); if (!some.length) continue;
        const g = el('div', 'pages'); some.forEach(p => g.append(page(p))); list.append(el('h3', 'sect', `${title}  ${all.filter(p => C.found.has(p.key)).length} of ${all.length}`), g);
      } if (!list.firstChild) list.append(el('p', 'muted', filter === 'found' ? 'Nothing yet. Pour some water on lava!' : 'You found everything. Wow!')); };
      b.append(seg([['all', 'All'], ['found', 'Found'], ['open', 'Still to find']], filter, 'Which pages', v => { filter = v; fill(); }), list); fill();
    });
  }
  function page(p) {
    const both = big(word(p.a)) + ' + ' + word(p.b), outs = p.out.map(word).join(' and ');
    if (C.found.has(p.key)) { const n = el('div', 'pg'), l = el('span'), r = el('span'); l.append(icon(p.a), icon(p.b)); r.append(el('b', '', both), [outs ? big(outs) + '.' : '', p.text].filter(Boolean).join(' ') || { 'water+sugar': 'The sugar disappears in the water.', 'nitrogen+fire': 'The fire goes out at once.' }[p.key] || 'They hiss and are gone.'); n.append(l, r); return n; }
    const n = btn('pg no', '', '', () => { if (n.dataset.open) { close(); const k = [p.a, p.b].find(q => Stuff.TOOLS[q] || MATS[ID[q]] && C.can(MATS[ID[q]])); if (k) C.pick(k, true); return; } n.dataset.open = 1; l.textContent = ''; l.append(icon(p.a), icon(p.b)); r.textContent = ''; r.append(el('b', '', both), 'Tap again to try it'); }), l = el('span'), r = el('span'); n.removeAttribute('title'); n.removeAttribute('aria-label');
    l.append(icon(p.a), el('i', 'bit word', '?')); r.append(el('b', '', big(word(p.a)) + ' + ?'), 'Tap for a hint'); n.append(l, r); return n;
  }

  /* ---- everything else ---- */
  function more() {
    open(lv ? 'Pause' : 'More', 'mid', b => {
      const o = C.o, g = el('div', 'grid2'), add = (t, f) => g.append(btn('btn', t, '', f));
      if (lv) { add('↺ Start again', () => { close(); play(lv.k); }); add('🏆 All challenges', levels); add('✕ Leave', () => { close(); leave(); }); }
      else { add('💾 Save', save); add('🔗 Share', share); add('📷 Picture', () => { close(); photo(); }); add('➕ Empty world', () => { close(); empty(); }); add('🗑 Clear it', () => { close(); C.wipe(); }); if (ready) add('↺ From the start', () => { close(); readyMade(ready); }); add('🌍 Worlds', worlds); }
      b.append(g, el('h3', 'sect', 'Speed'), seg(C.SPEEDS.map((v, k) => [v, C.SPEEDNAMES[k]]), S.speed, 'Speed', C.setSpeed));
      if (C.small.matches) { const r = el('div', 'line tight'); r.append(btn('btn', '⏭ One step', '', () => { close(); C.step(); }), btn('btn', '↷ Redo', '', () => { close(); C.redo(); })); b.append(r); }
      if (!lv) {
        b.append(el('h3', 'sect', 'This world')); b.append(seg(Object.entries(SKY), o.sky, 'Sky', v => { o.sky = v; S.sky = v; C.keep(); C.dirty = true; C.paintSky(); }));
        const r = el('label', 'line temp'), i = el('input'), t = el('output', '', o.room + ' °C'); i.type = 'range'; i.min = -40; i.max = 60; i.step = 2; i.value = o.room; i.oninput = () => { o.room = +i.value; t.textContent = o.room + ' °C'; C.dirty = true; E.use(o); }; r.append(el('span', '', '🌡 Air'), i, t); b.append(r);
        b.append(toggle('Walls around the world', 'Off: things fall out of the picture.', !o.edges, v => { E.setEdges(v ? 0 : 1); C.dirty = true; o.redraw.fill(2); }));
        b.append(el('h3', 'sect', 'Size of the blocks in new worlds'), seg([[0, 'Big'], [1, 'Normal'], [2, 'Tiny']], S.blocks, 'Size of the blocks', v => { S.blocks = v; C.keep(); }));
      }
      b.append(el('h3', 'sect', 'Settings'), toggle('Glowing light', 'Turn it off if your device is slow.', S.glow, v => { S.glow = v; C.keep(); C.o.redraw.fill(2); }), toggle('Little ideas', 'What you could try next.', S.ideas, v => { S.ideas = v; C.keep(); C.idea(); }), toggle('All materials', 'Off: you find the secret ones by mixing.', S.all, v => { S.all = v; C.keep(); C.mats(); }));
      const k = el('div', 'keysgrid keys'); for (const [a, t] of [['Space', 'Pause'], ['.', 'One step'], ['Z  Y', 'Undo, redo'], ['E', 'Eraser'], ['1 to 9', 'Pick a material'], ['[  ]', 'Brush size'], ['Q', 'Pick what is under the mouse'], ['R', 'Turn fans, pumps and lamps'], ['V', 'See heat, air, electricity'], ['G', 'Gravity'], ['+  −  0', 'Zoom, or turn the wheel'], ['Right click', 'Erase'], ['Arrows, Enter', 'Draw without a mouse']]) k.append(el('kbd', '', a), el('span', '', t));
      const h = el('h3', 'sect keys', 'Keys'); b.append(h, k);
    });
  }

  /* ---- challenges ---- */
  const stars = () => { const s = store.get('crumbs.stars', {}), out = {}; if (s && typeof s === 'object') for (const d of LV) if (s[d.id] >= 1) out[d.id] = Math.min(3, s[d.id] | 0); return out; }, total = s => Object.values(s).reduce((a, b) => a + b, 0);
  const starRow = (n, cls = '') => { const r = el('span', 'stars ' + cls); r.setAttribute('role', 'img'); r.setAttribute('aria-label', n + ' of 3 stars'); for (let k = 0; k < 3; k++) r.append(el('i', k < n ? 'on' : '', '⭐')); return r; };
  function levels() {
    open('Challenges', 'mid', b => {
      const s = stars(), next = LV.findIndex(d => !s[d.id]), g = el('div', 'lvs'); b.append(el('p', 'muted', 'You only get a few blocks. The fewer you use, the more stars you win.'));
      LV.forEach((d, k) => { const c = btn('lv' + (k === next ? ' next' : ''), '', '', () => { close(); play(k); }); c.removeAttribute('title'); c.append(el('b', '', k + 1), el('span', '', d.name), starRow(s[d.id] || 0)); g.append(c); }); b.append(g);
    });
  }
  function play(k) {
    const d = LV[k]; hush(); if (C.quiet) C.quiet(); if (!lv) { keepNow(); before = C.dirty ? { s: E.snapshot(), n: C.name, m: mineId } : { id: ready }; } if (!lv) lv = { size: S.size, tool: S.tool, mat: S.mat }; lv = { size: lv.size, tool: lv.tool, mat: lv.mat, k, d, t: 0, turns: 0, go: false, end: false }; C.level = lv; C.rules = null; C.pad = d.turns ? pad : null; C.block = d.turns ? () => true : null;
    S.size = d.size || 2; S.tool = 'pen'; C.load(() => Levels.build(k), d.name, { counting: true, paused: !!(d.wait || d.hold) }); if (d.dir !== undefined) S.dir = d.dir; lv.data = Levels.begin(d); if (!d.turns) C.rules = { left: { ...d.give }, used: 0, mine: new Uint8Array(E.W * E.H), area: d.area || null };
    C.brush(); C.mats(); if (!d.turns) C.pick(Object.keys(d.give)[0]); C.hideTip(); goal(); C.over = zones; C.tick = tick; C.begun = () => { if (d.wait && !lv.go) { lv.go = true; C.pause(false); } }; GS.say(`Challenge ${k + 1}: ${d.name}. ${d.say}`);
  }
  function endLevel() { hush(); if (!lv) return; S.size = lv.size; S.tool = lv.tool; S.mat = lv.mat; C.keep(); lv = null; C.level = C.rules = C.over = C.tick = C.pad = C.block = C.begun = null; $('#goal').hidden = true; C.brush(); C.mats(); C.pick(S.mat); C.dirty = false; }
  function leave() { const b = before; endLevel(); if (b && b.s) { C.load(() => { const s = b.s; E.use(E.make(s.w, s.h, s.room)); E.restore(s); }, b.n, { counting: true }); C.dirty = true; mineId = b.m; } else readyMade(b && b.id || 'valley'); }
  let gBar, gText;
  function goal() {
    const n = $('#goal'), { d, k } = lv, h = el('div', 'gh'), p = el('div', 'prog'); n.textContent = ''; gBar = el('i'); gText = el('small'); p.append(gBar);
    h.append(el('b', '', `${k + 1}. ${d.name}`), btn('icon-btn', '💡', 'Hint', () => C.tip('Hint', d.hint, 7000)), btn('icon-btn', '↺', 'Start again', () => play(k)), btn('icon-btn', '✕', 'Leave the challenge', leave)); n.append(h, el('p', '', d.say), p, gText); n.hidden = false; show(Levels.check(lv));
  }
  const show = r => { gBar.style.width = Math.round(C.clamp(r.p, 0, 1) * 100) + '%'; const u = lv.d.turns ? `Turns: ${lv.turns}` : `Used: ${C.rules ? C.rules.used : 0}`, t = `${r.text} · ${u} · 3 stars: ${lv.d.stars[0]} or fewer`; if (gText.textContent !== t) gText.textContent = t; };
  function tick() { if (!lv || lv.end) return; lv.t++; if (lv.t % 6) return; const r = Levels.check(lv); show(r); lv.ok = r.done ? (lv.ok || 0) + 1 : 0; if (r.lost) finish(false); else if (lv.ok > (lv.d.turns ? 5 : 0)) finish(true); }
  function finish(won) {
    lv.end = true; const { d, k } = lv, me = lv, n = d.turns ? lv.turns : C.rules.used, what = d.turns ? (n === 1 ? 'turn' : 'turns') : n === 1 ? 'block' : 'blocks', got = won ? n <= d.stars[0] ? 3 : n <= d.stars[1] ? 2 : 1 : 0, s = stars();
    if (won) { if (got > (s[d.id] || 0)) { s[d.id] = got; store.set('crumbs.stars', s); } $('#stars').textContent = total(s); GS.result('crumbs-stars', total(s)); GS.result('crumbs-won', Object.keys(s).length); GS.sfx('win'); if (got === 3) GS.confetti(); } else GS.sfx('lose');
    setTimeout(() => {
      if (lv !== me) return; const again = btn('btn', '↺ Again', '', () => play(k)), all = btn('btn', '🏆 All', 'All challenges', levels); if (!won) { again.className = 'btn gold'; say('Oh no!', d.lost || 'That did not work.', again, all); return; }
      const nx = k + 1 < LV.length ? btn('btn gold', '▶ Next', '', () => play(k + 1)) : btn('btn gold', '🌍 Build your own world', '', () => { endLevel(); C.dirty = false; empty(); }); say(got === 3 ? 'Perfect!' : 'You did it!', [starRow(got, 'huge'), `You used ${n} ${what}. ` + (got === 3 ? 'That is all three stars!' : `For ${got + 1} stars use ${d.stars[2 - got]} or fewer.`)], nx, again, all); GS.say(`${got} of 3 stars`);
    }, won ? 900 : 500);
  }
  function zones(g, X, Y, K, dpr) {                     // where things have to go, and where you may draw
    const d = lv.d, box = (z, c, text) => { const [a, b, u, v] = z, r = 4 * dpr; g.save(); g.lineWidth = 2.5 * dpr; g.setLineDash([7 * dpr, 6 * dpr]); g.lineDashOffset = GS.calm() ? 0 : -performance.now() / 45 % 13 * dpr; g.strokeStyle = 'rgba(10,14,30,.6)'; g.strokeRect(X + a * K + r / 3, Y + b * K + r / 3, (u - a + 1) * K, (v - b + 1) * K); g.strokeStyle = c; g.strokeRect(X + a * K, Y + b * K, (u - a + 1) * K, (v - b + 1) * K); if (text) { g.font = `600 ${13 * dpr}px Rubik, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top'; const w = g.measureText(text).width; g.setLineDash([]); g.fillStyle = 'rgba(16,22,43,.82)'; g.fillRect(X + a * K + 3 * dpr, Y + b * K + 3 * dpr, w + 12 * dpr, 21 * dpr); g.fillStyle = c; g.fillText(text, X + a * K + 9 * dpr, Y + b * K + 7 * dpr); } g.restore(); };
    for (const q of d.goals) if (q.in && !q.hide) box(q.in, '#ffd23e'); if (d.area) box(d.area, '#8fd0ff', 'Draw in here');
    if (d.ghost && C.rules && !C.rules.used) { const [a, b, u, v] = d.ghost, f = GS.calm() ? 1 : Math.min(1, performance.now() % 2400 / 1500), x = X + a * K, y = Y + b * K, x1 = X + (a + (u - a) * f) * K, y1 = Y + (b + (v - b) * f) * K; g.save(); g.lineCap = 'round'; for (const [w, c] of [[7, 'rgba(10,14,30,.45)'], [4, '#fff']]) { g.lineWidth = w * dpr; g.strokeStyle = c; g.setLineDash([1, 9 * dpr]); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(x1, y1, 8 * dpr, 0, 7); g.fill(); g.lineWidth = 2 * dpr; g.setLineDash([]); g.strokeStyle = 'rgba(10,14,30,.6)'; g.stroke(); g.restore(); }
  }
  const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function turn(dir) { const q = WAY[dir], o = E.cur; if (!lv || lv.end || !lv.d.turns || !q || (o.gx === q[0] && o.gy === q[1])) return; lv.turns++; C.setG(...q); GS.sfx('click'); show(Levels.check(lv)); for (const b of document.querySelectorAll('.dirs button')) C.press(b, b.dataset.d === dir); }
  function pad() { const n = el('div', 'dirs'); for (const [d, t] of [['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→']]) { const b = btn('btn', t, 'Things fall ' + d, () => turn(d)); b.dataset.d = d; C.press(b, d === 'down'); n.append(b); } return n; }
  GS.onSwipe(C.cv, turn); C.keys = k => { if (!lv || !lv.d.turns || !k.startsWith('arrow')) return false; turn(k.slice(5)); return true; };

  /* ---- starting up ---- */
  $('#bWorlds').onclick = worlds; $('#bLevels').onclick = levels; $('#bBook').onclick = book; C.more = more; C.photo = photo; $('#bLevels').hidden = !LV.length; $('#stars').textContent = total(stars());
  function friend() {                                   // somebody sent a world
    const q = new URLSearchParams(location.hash.slice(1)), w = q.get('w'); if (!w) return false; const o = read(w), n = (q.get('n') || '').slice(0, 40); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* fine */ }
    if (!o) { GS.toast('This link is broken. Maybe a part of it is missing.', 4200); return false; } if (C.o && !lv) keepNow(); endLevel(); rescue(); C.load(() => E.use(o), n, { counting: true, paused: true }); C.dirty = true; mineId = 0; ready = '';
    say('A world for you', [n ? `Somebody made “${n}” and sent it to you.` : 'Somebody made this world and sent it to you.', 'Look at it, play with it, blow it up. The original stays safe.'], btn('btn gold', '▶ Play', '', () => { hush(); C.pause(false); C.cv.focus({ preventScroll: true }); })); return true;
  }
  addEventListener('hashchange', friend);
  if (!friend()) {
    const now = store.get('crumbs.now', null), o = now && typeof now.c === 'string' ? read(now.c) : null;
    if (o) { C.load(() => E.use(o), String(now.n || '').slice(0, 40), { counting: true }); C.dirty = true; mineId = +now.t || 0; C.tip('Welcome back', 'here is your world from last time', 4200); } else { const [w, h] = C.roomFor(); C.load(() => Worlds.build('valley', w, h), 'Little valley'); C.party(); }
  }
  GS.leaving(() => { if (lv) { if (!before || !before.s) store.set('crumbs.now', null); } else keepNow(); });
  C.start(); window.__t = { C, E, play, levels, worlds, book, more, share, save, turn, get lv() { return lv; } };
  return { open, close, worlds, book, levels, play, leave };
})();
