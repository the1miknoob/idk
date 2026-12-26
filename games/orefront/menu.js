'use strict';
// Everything around a match: the first screen, missions, quick match, survival, the daily match, pause and the end card.
{
const OF = globalThis.OF, { T, I, TPS } = OF, G = OF.G, el = OF.el, set = OF.set, $ = id => document.getElementById(id), over = $('overlay'), stage = $('stage');
const clock = s => OF.clock(Math.round(s)), get = (k, d) => { const v = GS.store.get('orefront-' + k, null); return v && typeof v === 'object' ? { ...d, ...v } : { ...d }; }, put = (k, v) => GS.store.set('orefront-' + k, v);
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }, add = (p, ...l) => { p.append(...l.filter(Boolean)); return p; };

// ---- the four people of the story, drawn in a square of 100 × 100
const R = (g, c, x, y, w, h, r = 4) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); }, P = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); }, C = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const FACES = {
  juno: g => { R(g, '#ffd873', 0, 0, 100, 100, 0); R(g, '#4a2b26', 21, 24, 58, 50, 20); R(g, '#2f6fd6', 12, 76, 76, 34, 14); R(g, '#1f55b0', 42, 76, 16, 24, 3); R(g, '#96593a', 41, 62, 18, 20, 6); R(g, '#bb7950', 28, 27, 44, 46, 15); R(g, '#f3a712', 21, 13, 58, 20, 10); R(g, '#c98200', 17, 29, 66, 7, 3.5); R(g, '#ffffff', 45, 17, 10, 10, 3); R(g, '#2a171b', 37, 45, 7, 9, 3.5); R(g, '#2a171b', 56, 45, 7, 9, 3.5); R(g, '#7d3d2b', 42, 62, 16, 4, 2); R(g, '#3b4459', 74, 40, 9, 17, 4); g.strokeStyle = '#3b4459'; g.lineWidth = 3; g.beginPath(); g.moveTo(78, 56); g.quadraticCurveTo(77, 69, 64, 68); g.stroke(); },
  tock: g => { R(g, '#a5dd8c', 0, 0, 100, 100, 0); R(g, '#dd6b2c', 12, 78, 76, 34, 14); R(g, '#b04f18', 26, 76, 9, 26, 3); R(g, '#b04f18', 65, 76, 9, 26, 3); R(g, '#f2c59d', 24, 21, 52, 50, 19); R(g, '#8f4a25', 21, 55, 58, 29, 14); R(g, '#8f4a25', 20, 32, 8, 18, 4); R(g, '#8f4a25', 72, 32, 8, 18, 4); R(g, '#ffffff', 40, 62, 20, 7, 3.5); R(g, '#3b4459', 20, 40, 60, 7, 2); for (const x of [36, 64]) { C(g, '#3b4459', x, 44, 14); C(g, '#a9e8ff', x, 44, 10); C(g, '#22304d', x + 1, 45, 4.4); C(g, '#fff', x - 3, 41, 2.4); } R(g, '#8f4a25', 45, 13, 10, 12, 4); },
  iri: g => { R(g, '#2b3566', 0, 0, 100, 100, 0); P(g, '#2f9fb4', 50, 8, 22, 34, 28, 78, 50, 94); P(g, '#54dcd2', 50, 8, 78, 34, 72, 78, 50, 94); P(g, '#a8fbef', 50, 8, 34, 36, 50, 50, 66, 36); P(g, '#7df0e2', 34, 36, 50, 50, 50, 94, 30, 74); P(g, '#3fc4c2', 66, 36, 50, 50, 50, 94, 70, 74); P(g, '#ffffff', 34, 47, 46, 53, 45, 58, 35, 53); P(g, '#ffffff', 66, 47, 54, 53, 55, 58, 65, 53); P(g, '#8ff5e9', 13, 20, 19, 30, 13, 40, 7, 30); P(g, '#54dcd2', 87, 56, 93, 66, 87, 76, 81, 66); P(g, '#a8fbef', 85, 14, 89, 20, 85, 26, 81, 20); },
  magpie: g => { R(g, '#cdb9f7', 0, 0, 100, 100, 0); R(g, '#1c2030', 17, 12, 66, 74, 30); P(g, '#1c2030', 30, 18, 24, 2, 46, 14); P(g, '#4257c9', 38, 16, 38, 1, 54, 13); R(g, '#f5f6fb', 26, 34, 48, 40, 18); R(g, '#7b3fd6', 10, 77, 80, 34, 14); R(g, '#9a63ee', 24, 73, 52, 12, 6); P(g, '#f3a712', 42, 52, 58, 52, 51, 71); P(g, '#c98200', 50, 52, 58, 52, 51, 71); R(g, '#1c2030', 33, 43, 8, 9, 4); C(g, '#ffce3a', 63, 47, 11); C(g, '#fdf6df', 63, 47, 7.6); R(g, '#1c2030', 60, 43, 7, 9, 3.5); g.strokeStyle = '#ffce3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(73, 51); g.lineTo(78, 74); g.stroke(); },
};
const who = (id, name) => ({ name, pic(px) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / 100, px / 100); FACES[id](g); return c; } });
// ✏️ EDIT: the names of the people who talk to you
OF.WHO = { juno: who('juno', 'Captain Juno'), tock: who('tock', 'Tock, engineer'), iri: who('iri', 'Iri of the Prism'), magpie: who('magpie', 'Magpie') };

// ---- small pictures of the maps
const pics = new Map(), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mapPic = OF.mapPic = (land, c = document.createElement('canvas'), k = 3) => {
  const w = land.w, h = land.h, L = OF.LOOKS[land.theme] || OF.LOOKS.meadow, small = document.createElement('canvas'), g = (small.width = w, small.height = h, small.getContext('2d')), im = g.createImageData(w, h), col = { p: L.ground.map(rgb), 1: rgb(L.water), 2: rgb(L.rock), 3: rgb(L.tree[0]), 4: rgb(L.ramp), o: rgb('#ffbf2b'), g: rgb('#54e3f5'), c: rgb(L.cliff) };
  for (let n = 0; n < w * h; n++) { const e = land.g[n] === 0 && n >= w && land.lv[n] < land.lv[n - w] && land.g[n - w] !== 4, q = land.ore[n] ? land.gem[n] ? col.g : col.o : e ? col.c : land.g[n] ? col[land.g[n]] : col.p[land.lv[n]] || col.p[0]; im.data.set([q[0], q[1], q[2], 255], n * 4); }
  g.putImageData(im, 0, 0); c.width = w * k; c.height = h * k; const G2 = c.getContext('2d'); G2.imageSmoothingEnabled = false; G2.drawImage(small, 0, 0, c.width, c.height); land.starts.forEach(([x, y], i) => { const z = k * 2.8, m = (x + .5) * k, n = (y + .5) * k; R(G2, '#fff', m - z, n - z, z * 2, z * 2, z * .55); R(G2, OF.TEAM[i % 4], m - z * .75, n - z * .75, z * 1.5, z * 1.5, z * .4); }); for (const [x, y] of land.pumps) { R(G2, '#fff', x * k, y * k, k * 2, k * 2, k * .5); R(G2, '#3b4459', x * k + k * .5, y * k + k * .5, k, k, k * .3); } for (const [x, y] of land.towers) { R(G2, '#fff', x * k - k * .3, y * k - k * .3, k * 1.6, k * 1.6, k * .8); R(G2, '#7b3fd6', x * k + k * .1, y * k + k * .1, k * .8, k * .8, k * .4); } return c;
};
const landOf = ref => ref.id ? OF.MAPS.find(m => m.id === ref.id).make().done() : OF.getMap(ref), thumb = ref => { const key = JSON.stringify(ref), c = el('canvas', 'thumb'); c.width = c.height = 6; const go = () => { let d = pics.get(key); if (!d) { d = mapPic(landOf(ref)); if (pics.size > 40) pics.clear(); pics.set(key, d); } c.width = d.width; c.height = d.height; c.getContext('2d').drawImage(d, 0, 0); }; if (pics.has(key)) go(); else { queue.push([c, go]); if (queue.length === 1) setTimeout(work, 60); } return c; };
const queue = []; function work() { const j = queue[0]; if (!j) return; if (j[0].isConnected) j[1](); queue.shift(); if (queue.length) setTimeout(work, 12); }

// ---- what is remembered
const wins = () => get('done', {}), has = id => !!wins()[id], count = () => OF.MISSIONS.filter(m => has(m.id)).length, open = i => i < 2 || count() >= i - 1 || has(OF.MISSIONS[i].id) || has(OF.MISSIONS[i - 1].id);
const LV = OF.LEVELS, SIDE = OF.SIDES, saved = () => { try { const s = JSON.parse(localStorage.getItem('orefront-save')); return s && s.v === 1 && s.cfg && s.snap && s.snap.a ? s : null; } catch (e) { return null; } }, forget = () => { try { localStorage.removeItem('orefront-save'); } catch (e) {} };
const chips = () => { $('h-miss').textContent = count() + '/' + OF.MISSIONS.length; $('h-wave').textContent = GS.best('orefront-wave') || 0; };
let screen = null, last = null;   // screen = how to go back with Esc · last = the match that just ended

// ---- one card on top of the map
function card(cls, title, back, sub) {
  screen = back || null; over.className = 'overlay show ' + (G.live ? '' : 'home') + (/wide/.test(cls) ? ' full' : ''); over.textContent = ''; const c = el('div', 'card ' + cls); if (title) { const h = el('div', 'head'); if (back) { const b = btn('icon-btn', '←', back); b.setAttribute('aria-label', 'Back'); h.append(b); } const t = el('div'); t.append(el('h2', '', title)); if (sub) t.append(el('p', '', sub)); h.append(t); c.append(h); }
  over.append(c); over.scrollTop = 0; return c;
}
let first = true; const focus = b => { if (b && !(first && G.touch)) b.focus({ preventScroll: true }); first = false; };   // (not at the very start on a phone)
const key = (ic, name, line, fn, on) => { const b = btn('big-key' + (on ? ' on' : ''), '', fn), s = el('span'), i = el('span', 'ic'); i.append(ic); s.append(el('b', '', name)); if (line) s.append(el('small', '', line)); b.append(i, s); return b; };
const seg = (name, list, now, fn) => { const s = el('div', 'seg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', name); list.forEach(([v, t]) => { const b = btn(v === now ? 'on' : '', t, () => { for (const o of s.children) { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); } fn(v); }); b.setAttribute('aria-pressed', v === now); s.append(b); }); return s; };
const tick = (text, on, fn, line) => { const l = el('label', 'toggle opt'), i = el('input'), s = el('span'); i.type = 'checkbox'; i.checked = on; i.onchange = () => fn(i.checked); s.append(el('b', '', text)); if (line) s.append(el('small', '', line)); l.append(s, i); return l; };
const label = (t, x) => { const d = el('div', 'part'); d.append(el('h3', '', t), ...[].concat(x)); return d; };

// ---- a battle behind the first screen
let demoT = 0; function demo() {
  const map = ['gates', 'night', 'hills', 'crater', 'pass'][Math.random() * 5 | 0]; G.start({ mode: 'show', map: { id: map }, seed: Math.random() * 1e6 | 0, players: [{ side: 0, team: 0, money: 6000, ai: { lv: 2, ch: 'mix' } }, { side: 1, team: 1, money: 6000, ai: { lv: 2, ch: 'mix' } }] }, { demo: true });
  clearInterval(demoT); demoT = setInterval(() => { if (!G.demo || G.live) return clearInterval(demoT); if (G.sim && (G.sim.over || G.sim.tick > 20 * 240) && !document.hidden) demo(); }, 2500); if (GS.calm()) setTimeout(() => { if (G.demo) G.paused = true; }, 400);
}
function start(cfg, info, o = {}) { clearInterval(demoT); screen = null; last = { cfg, info }; forget(); G.start(cfg, { ...o, info, done: r => OF.Menu.ended(r) }); chips(); }
function resume() { const s = saved(); if (!s) return home(); try { clearInterval(demoT); last = { cfg: s.cfg, info: s.info || {} }; screen = null; G.start(s.cfg, { saved: s.snap, cam: s.cam, info: s.info || {}, done: r => OF.Menu.ended(r) }); } catch (e) { forget(); GS.toast('That match could not be opened, sorry'); home(); } }

// ---- the first screen
function home() {
  G.stop(); G.paused = false; if (!G.demo || !G.sim) demo(); chips(); const c = card('first-card', '', null), s = saved(), n = count(), i = OF.MISSIONS.findIndex(m => !has(m.id)), m = OF.MISSIONS[i], w = GS.best('orefront-wave') || 0, day = OF.daily(new Date()), won = get('daily', {}).day === day.day; let go;
  add(c, el('h2', '', 'Dig ore. Build tanks. Take the map.'));
  if (s) { const q = s.info || {}, name = q.kind === 'mission' ? (OF.MISSIONS.find(o => o.id === q.id) || {}).name : q.kind === 'waves' ? 'Survival' : q.kind === 'daily' ? 'Daily match' : 'Quick match'; go = btn('btn gold play', '▶ Go on: ' + name, resume); }
  else go = m ? btn('btn gold play', n ? '▶ Mission ' + (i + 1) + ': ' + m.name : '▶ Play', () => n ? brief(m.id) : start(OF.missionCfg('a1', 0), { kind: 'mission', id: 'a1', hard: 0 })) : btn('btn gold play', '▶ Quick match', () => setup('quick'));
  const g = el('div', 'keys2'); add(g, key('🎯', 'Missions', n ? n + ' of ' + OF.MISSIONS.length + ' won' : 'A story in 14 parts', missions), key('⚔', 'Quick match', 'You against computers', () => setup('quick')), key('🌊', 'Survival', w ? 'Your best: wave ' + w : 'Hold out against waves', () => setup('waves')), key('📅', 'Daily match', won ? 'Won today ✓' : day.twist[0], daily), OF.Edit && key('🗺', 'Map editor', 'Make your own land', () => OF.Edit.open()), key('📖', 'Units', 'Who beats whom', () => OF.Menu.units(0)), key('📊', 'Records', 'Your numbers', () => OF.Menu.records()), key('⚙', 'Settings', 'Speed, tips, music', () => OF.Menu.settings(home)));
  add(c, go, g); focus(go);
}

// ---- missions
const starRow = (n, big) => { const s = el('span', 'stars' + (big ? ' big-stars' : '')); for (let i = 0; i < 3; i++) s.append(el('i', i < n ? 'got' : '', '⭐')); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n + ' of 3 stars'); return s; };
function missions() {
  const c = card('wide', 'Missions', home, 'Win one to open the next. You can skip one if you get stuck.'), D = wins(), first = OF.MISSIONS.findIndex(m => !has(m.id)); let f = null;
  for (const [t, from, to] of [['Anvil: people and steel', 0, 7], ['Prism: machines of light', 7, 12], ['Together', 12, 14]]) { const g = el('div', 'miss'); for (let i = from; i < to; i++) { const m = OF.MISSIONS[i], ok = open(i), b = btn('m' + (i === first ? ' next' : '') + (ok ? '' : ' shut'), '', () => ok ? brief(m.id) : GS.toast('Win mission ' + i + ' first')); add(b, el('b', 'nr', ok ? i + 1 : '🔒'), el('span', '', m.name), ok ? starRow(D[m.id] ? D[m.id].s : 0) : null); b.setAttribute('aria-label', 'Mission ' + (i + 1) + ': ' + m.name + (ok ? D[m.id] ? ', ' + D[m.id].s + ' stars' : ', not won yet' : ', locked')); g.append(b); if (i === first) f = b; } c.append(label(t, g)); } focus(f || c.querySelector('.m'));
}
const HARD = [[0, 'Relaxed'], [1, 'Normal'], [2, 'Tough']], starText = m => ['Win', m.bonus ? m.bonus[0] : null, m.par ? 'In less than ' + clock(m.par) : null].filter(Boolean).concat(m.bonus && m.par ? [] : ['Finish it']).slice(0, 3);
function brief(id) {
  const i = OF.MISSIONS.findIndex(m => m.id === id), m = OF.MISSIONS[i], w = OF.WHO[m.who], c = card('talk-card', 'Mission ' + (i + 1) + ': ' + m.name, missions), D = wins()[id], q = get('hard', { v: count() < 3 ? 0 : 1 }), row = el('div', 'speech'), t = el('div'); t.append(el('small', '', w.name), ...m.text.map(x => el('p', '', x))); row.append(w.pic(168), t); c.append(row);
  const l = el('ul', 'want'); starText(m).filter(x => x !== 'Finish it').forEach((x, k) => add(l, add(el('li', D && D.s > k ? 'got' : ''), el('i', '', '⭐'), el('span', '', x)))); c.append(l); const go = btn('btn gold', '▶ Start', () => start(OF.missionCfg(id, q.v), { kind: 'mission', id, hard: q.v })); c.append(add(el('div', 'row foot'), seg('How hard', HARD, q.v, v => { q.v = v; put('hard', q); }), go)); focus(go);
}

// ---- quick match and survival: choose a map, a side, and who you play against
let Q = null; const ORE = [[1500, 'Little'], [2800, 'Normal'], [8000, 'A lot']], TEAMS = [['duel', '1 against 1'], ['team', '2 against 2'], ['all', 'All against all']];
function setup(kind, map) {
  Q = get(kind, { map: { id: 'gates' }, side: 0, lv: 0, ch: '', ore: 2800, teams: 'duel', hard: 1, watch: false }); if (map) Q.map = map; if (!OF.LEVELS[Q.lv]) Q.lv = 0; if (!Q.map || (Q.map.id && !OF.MAPS.some(m => m.id === Q.map.id)) || (Q.map.text && !OF.textMap(Q.map.text))) Q.map = { id: 'gates' };
  const wave = kind === 'waves', c = card('wide set-up', wave ? 'Survival' : 'Quick match', home, wave ? 'Build a base and hold out. Every wave is bigger than the last one.' : ''), maps = el('div', 'maps'), more = el('div'), keep = () => put(kind, Q);
  const same = (a, b) => (a.id && a.id === b.id) || (a.seed && a.seed === b.seed) || (a.text && a.text === b.text), own = OF.Edit ? OF.Edit.list() : [], all = [...OF.MAPS.map(m => [{ id: m.id }, m.name, m.players]), ...own.map(m => [{ text: m.text, name: m.name }, m.name, (OF.textMap(m.text) || { starts: [] }).starts.length])]; if (Q.map.text && !all.some(m => same(m[0], Q.map))) all.unshift([Q.map, Q.map.name || 'Map from a link', OF.textMap(Q.map.text).starts.length]);
  const players = () => { const m = all.find(m => same(m[0], Q.map)); return m ? m[2] : Q.map.players || 2; };
  const drawMaps = () => { maps.textContent = ''; const dice = btn('map dice' + (Q.map.seed ? ' on' : ''), '', () => { Q.map = { seed: 1 + Math.floor(Math.random() * 999999), players: Math.random() < .3 && !wave ? 4 : 2 }; keep(); drawMaps(); drawMore(); }); add(dice, Q.map.seed ? thumb(Q.map) : el('span', 'big-ic', '🎲'), el('span', '', Q.map.seed ? 'Again 🎲' : 'New land')); dice.setAttribute('aria-label', 'A new map made by the computer'); maps.append(dice); for (const [ref, name, n] of all) { const b = btn('map' + (same(ref, Q.map) ? ' on' : ''), '', () => { Q.map = ref; keep(); for (const o of maps.children) o.classList.toggle('on', o === b); drawMore(); }); add(b, thumb(ref), el('span', '', name)); b.setAttribute('aria-label', name + (n > 2 ? ', 4 players' : '')); if (n > 2 && !wave) b.append(el('i', 'badge', '4 👤')); maps.append(b); } };
  const drawMore = () => { more.textContent = ''; const sides = el('div', 'sides'); [0, 1].forEach(s => { const b = key(OF.icon(s ? 'facet' : 'tank', 0, 120), SIDE[s].name, SIDE[s].line, () => { Q.side = s; keep(); for (const o of sides.children) o.classList.toggle('on', o === b); }, Q.side === s); sides.append(b); }); more.append(label('You play', sides));
    if (wave) { more.append(label('How hard', seg('How hard', HARD, Q.hard, v => { Q.hard = v; keep(); }))); return; }
    const line = el('p', 'hint', LV[Q.lv].line); more.append(label('Computer', [seg('How good is the computer', LV.map((l, i) => [i, l.name]), Q.lv, v => { Q.lv = v; line.textContent = LV[v].line; keep(); }), line])); if (players() > 2) more.append(label('Teams', seg('Teams', TEAMS, Q.teams, v => { Q.teams = v; keep(); })));
    const adv = el('details', 'more'), ch = seg('Character of the computer', [['', 'Surprise me'], ...Object.entries(OF.CHARS).map(([k, o]) => [k, o.name])], Q.ch, v => { Q.ch = v; cl.textContent = v ? OF.CHARS[v].line : 'You find out in the match'; keep(); }), cl = el('p', 'hint', Q.ch && OF.CHARS[Q.ch] ? OF.CHARS[Q.ch].line : 'You find out in the match'); add(adv, el('summary', '', 'More options'), label('Its character', [ch, cl]), label('Ore at the start', seg('Ore at the start', ORE, Q.ore, v => { Q.ore = v; keep(); })), tick('Just watch', Q.watch, v => { Q.watch = v; keep(); }, 'A computer plays your side, too')); more.append(adv); };
  drawMaps(); drawMore(); const go = btn('btn gold', '▶ Start', () => wave ? startWaves() : startQuick(players())); c.append(label('Map', maps), more, add(el('div', 'row foot'), go)); focus(go); const on = maps.querySelector('.on'); if (on && on.offsetLeft > maps.clientWidth - 90) maps.scrollLeft = on.offsetLeft - 60;
}
const seed = () => 1 + Math.floor(Math.random() * 1e6);
function startQuick(n) {
  const S = seed(), keys = Object.keys(OF.CHARS), rnd = k => OF.hash(S, k, 5), four = n > 2, teams = four ? Q.teams : 'duel', used = {}, foe = (k, team, start) => { let ch = Q.ch || keys[Math.floor(rnd(k) * keys.length)]; while (used[ch] && !Q.ch) ch = keys[(keys.indexOf(ch) + 1) % keys.length]; used[ch] = 1; return { side: rnd(k + 9) < .5 ? 0 : 1, team, start, name: OF.CHARS[ch].name, money: Q.ore, ai: { lv: Q.lv, ch } }; };
  const me = { side: Q.side, team: 0, start: 0, money: Q.ore, ...(Q.watch ? { name: 'Marla', ai: { lv: Q.lv, ch: 'mix' } } : { human: true }) }, l = teams === 'team' ? [me, foe(1, 1, 2), foe(2, 1, 3), foe(3, 0, 1)] : teams === 'all' ? [me, foe(1, 1, 1), foe(2, 2, 2), foe(3, 3, 3)] : [me, foe(1, 1, four ? 2 : 1)];
  start({ mode: 'quick', map: Q.map.name ? { text: Q.map.text } : Q.map, seed: S, players: l, rules: {} }, { kind: 'quick', lv: Q.lv, teams });
}
function startWaves() { start({ mode: 'waves', map: Q.map.text ? { text: Q.map.text } : Q.map, seed: seed(), hard: [.7, 1, 1.4][Q.hard], easy: [.8, 1, 1.15][Q.hard], rules: {}, players: [{ human: true, side: Q.side, team: 0 }, { side: 1 - Q.side, team: 1, name: 'Wild ones' }] }, { kind: 'waves', hard: Q.hard }); }
function daily() {
  const d = OF.daily(new Date()), c = card('day-card', 'Daily match', home, new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })), old = get('daily', {}), row = el('div', 'today'), t = el('div'), go = btn('btn gold', old.day === d.day ? '▶ Play again' : '▶ Start', () => start(d.cfg, { kind: 'daily', day: d.day })); row.append(thumb(d.cfg.map), t);
  add(t, el('b', '', d.twist[0]), el('p', '', d.twist[1]), el('p', '', 'You are ' + SIDE[d.side].name + '. ' + OF.CHARS[d.ch].name + ' is your opponent: ' + LV[d.lv].name.toLowerCase() + '.'), old.day === d.day ? el('p', 'ok', '✓ Won in ' + clock(old.secs)) : null); c.append(row, el('p', 'hint', 'The same land for everybody, and a new one every day.'), add(el('div', 'row foot'), go)); focus(go);
}
OF.Menu = { home, missions, brief, setup, daily, start, resume, card, btn, add, key, seg, tick, label, focus, clock, get, put, wins, starRow, mapPic, thumb, esc: () => screen, state: () => last };
window.__t = { G, OF, start };
}
