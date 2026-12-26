/* game.js: the big factory with its goals, the cards, saving and the clock. */
'use strict';
(() => {
  const $ = id => document.getElementById(id), { K, KIND, ITEMS, RECIPES, madeBy } = DATA, { Sim, TPS } = SIM, { el, pic, btn } = UI, ID = 'beltyard';
  const stage = $('stage'), overlay = $('overlay'), card = $('card'), info = $('info'), sheet = $('sheet');
  let sim = new Sim(160, 160), mode = 'main', playing = false, speed = 1, acc = 0, prev = 0, me = null, pulse = 0, tick = 0;
  const fresh = () => ({ v: 1, seed: Math.random() * 1e9 | 0, goal: 0, done: [], seen: {}, sim: null, at: 0 });
  let S = load(), free = null;
  function load() { const o = GS.store.get(ID + '-main', null); return o && typeof o === 'object' && Number.isInteger(o.goal) && o.goal >= 0 ? Object.assign(fresh(), o) : fresh(); }

  /* ---- what is open ---- */
  const goal = () => GOALS.at(S.goal);
  let kinds = new Set(), recs = new Set();
  function opens() {
    if (mode === 'puzzle') { kinds = new Set(pz.kinds.concat(K.CROSS, pz.kinds.includes(K.TIN) ? K.TOUT : K.BELT)); recs = new Set(pz.recipes); return; }
    kinds = new Set([K.TOUT, K.CROSS]); recs = new Set(); if (sim.raid && sim.raid.on) kinds.add(K.TURRET); if (mode === 'free') { ORDER.filter(k => k !== K.TURRET).concat(K.SOURCE).forEach(k => kinds.add(k)); RECIPES.forEach(r => r && recs.add(r.id)); return; }
    for (let i = 0; i <= S.goal && i < GOALS.list.length; i++) { for (const k of GOALS.list[i].kinds || []) kinds.add(k); for (const r of GOALS.list[i].recipes || []) recs.add(r); }
    for (const id of S.done) { const r = GOALS.research.find(q => q.id === id); if (r) { for (const k of r.kinds || []) kinds.add(k); if (r.up) sim.up[r.up[0]] = Math.max(sim.up[r.up[0]], r.up[1]); } }
  }
  const ORDER = [K.BELT, K.DRILL, K.SMELT, K.MAKER, K.SPLIT, K.TIN, K.FILTER, K.BOX, K.PUMP, K.MIXER, K.BUILDER, K.BIGDRILL, K.BURNER, K.WHEEL, K.SOLAR, K.STEAM, K.REACTOR, K.DRONE, K.TURRET, K.BIN, K.SOURCE];

  /* ---- goals ---- */
  const have = (g, i) => Math.floor(g.big ? sim.stock[i] : sim.total[i]);
  function part(g) { if (g.power) return Math.min(1, sim.supply / g.power); let a = 0, b = 0; for (const i in g.need) { a += Math.min(have(g, i), g.need[i]); b += g.need[i]; } return b ? a / b : 0; }
  let goalKey = '', pz = null, beat = 0, hints = 0, won = false;
  function showGoal() {
    const g = goal(), box = $('goal'); if (mode === 'puzzle') return showPuzzle(); if (mode !== 'main') { if (mode === 'free' && !box.firstChild) box.append(el('b', '', 'Free build'), el('small', '', 'Everything is open. A supply gives you anything you want.')); return; }
    const key = S.goal + ':' + (g.power ? Math.min(sim.supply, g.power) : '') + Object.keys(g.need).map(i => Math.min(have(g, i), g.need[i])).join();
    if (key === goalKey) return;
    if (!goalKey.startsWith(S.goal + ':') || !box.firstChild) {
      box.textContent = ''; const need = el('span', 'need'); box.append(el('b', '', g.t), need, el('small', '', g.tip), el('i'));
      if (g.power) need.append(el('span', 'pw'));
      for (const i in g.need) { const s = el('span'), n = el('em'); n.style.fontStyle = 'normal'; s.title = ITEMS[i].name; s.append(pic(+i, 24), n); s.dataset.i = i; need.append(s); }
    }
    goalKey = key;
    if (g.power) box.querySelector('.pw').textContent = '⚡ ' + Math.min(sim.supply, g.power) + ' / ' + g.power;
    for (const s of box.querySelectorAll('.need span[data-i]')) { const i = s.dataset.i, h = have(g, i), n = g.need[i]; s.lastChild.textContent = Math.min(h, n) + ' / ' + n; s.classList.toggle('done', h >= n); }
    box.lastChild.style.setProperty('--p', part(g) * 100 + '%');
    box.setAttribute('aria-label', 'Goal: ' + g.t + '. ' + Object.keys(g.need).map(i => Math.min(have(g, i), g.need[i]) + ' of ' + g.need[i] + ' ' + ITEMS[i].many).join(', ') + '. ' + g.tip);
  }
  function checkGoal() {
    const g = goal(); if (mode !== 'main' || part(g) < 1) return;
    if (g.big) for (const i in g.need) sim.stock[i] -= g.need[i];
    S.goal++; opens(); const n = goal(), open = (n.kinds || []).map(k => KIND[k].name).concat((n.recipes || []).filter(r => RECIPES[r].by !== K.SMELT || r > 2).map(r => ITEMS[RECIPES[r].out].name));
    GS.sfx('level'); if (g.big) { GS.confetti(); if (g.big !== 'order') { BIG.leave(g.big, performance.now()); GS.result(ID + '-big', 1); } if (g.big === 'rocket') launch(); } GS.best(ID, S.goal); GS.say('Goal reached. Next: ' + n.t);
    UI.build(); showGoal(); save(); guide(true);
    UI.say(open.length ? 'New: ' + open.join(', ') : 'Done! Next: ' + n.t, 4200);
  }

  /* ---- the first steps: the right tool is already in your hand, and a hand shows where ---- */
  let ironSpot = null, tipKey = 0, tipOn = null;
  function findIron() { let b = 1e9; for (let y = 80; y < 100; y++) for (let x = 66; x < 96; x++) { let c = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c += sim.ground[(y + j) * sim.w + x + i] === 1 ? 1 : 0; const d = Math.hypot(x + 1 - 80, y + 1 - 80) - c * 3; if (c > 2 && d < b) { b = d; ironSpot = [x, y]; } } }
  function guide(pickTool) {
    tipKey = 0; tipOn = null;
    if (mode === 'puzzle' && pz.id === 1 && !won) { if (!sim.parts()) { tipKey = K.BELT; tipOn = { from: [0, 2, 2], to: [6, 2, 2], hand: [[1, 3], [7, 3]] }; if (pickTool) { UI.choose('part', K.BELT, true); UI.say(pz.tip, 0); } } UI.keys(); return; }
    if (mode !== 'main' || S.goal > 1) { UI.keys(); return; }
    const drill = sim.machs.find(m => m.k === K.DRILL && m.item === 1), smelt = sim.machs.some(m => m.k === K.SMELT);
    if (sim.dirty) sim.link();
    if (S.goal === 0) {
      if (!drill) { tipKey = K.DRILL; tipOn = { to: [ironSpot[0], ironSpot[1], 2], hand: [[ironSpot[0] + 1, ironSpot[1] + 1]] }; }
      else if (!leads(drill)) { tipKey = K.BELT; tipOn = { from: [drill.x, drill.y, 2], to: [78, 78, 4], hand: [[drill.x + 1, drill.y + 1], [80, 80.6]] }; }
    } else if (!smelt) {
      let b = null; for (let y = 82; y < 100; y++) for (let x = 60; x < 100; x++) if (sim.kind[y * sim.w + x] === K.BELT && sim.n[y * sim.w + x] && (!b || Math.abs(y - 84) < Math.abs(b[1] - 84))) b = [x, y];
      if (b) { tipKey = K.SMELT; tipOn = { to: [b[0], b[1], 1], hand: [[b[0] + .5, b[1] + .5]] }; }
    }
    if (pickTool) UI.choose(tipKey ? 'part' : 'look', tipKey, true);
    const say = S.goal === 0 ? !drill ? 'Tap the iron ore to put a drill on it.' : tipKey ? 'Now drag from the drill to the yard.' : 'It works! Your ore rides to the yard.' : tipKey ? 'Tap the belt: the smelter goes right on it.' : S.goal === 1 && smelt ? 'Ore goes in, plates come out!' : '';
    if (say && playing) UI.say(say, tipKey ? 0 : 3500);
    UI.keys();
  }
  function leads(m) { let q = m.outs[0]; if (!q) return false; for (let i = 0, t = q.to; i < 200; i++) { if (t < -1) return sim.machs[-2 - t].k === K.HUB; if (t < 0 || sim.kind[t] !== K.BELT) return false; t = sim.nx[t * 4 + sim.dir[t]]; } return false; }

  // power: shown as soon as something makes or needs it
  function power() {
    const r = $('raid'), R = sim.raid; r.hidden = !(R && R.on); if (R && R.on) r.textContent = R.bots.length ? '🤖 ' + R.bots.length + ' robots' : '🤖 Wave ' + (R.wave + 1) + ' in ' + Math.max(0, Math.ceil((R.next - sim.tick) / TPS)) + ' s';
    const p = $('pow'), on = sim.supply || sim.demand; p.hidden = !on; if (on) { p.textContent = '⚡ ' + Math.round(sim.demand) + ' of ' + Math.round(sim.supply) + ' used'; p.classList.toggle('low', sim.sat < .99); } }

  /* ---- what the tool row asks and tells ---- */
  const host = {
    on: () => playing && !overlay.classList.contains('show'), can: k => kinds.has(k), parts: () => ORDER.filter(k => kinds.has(k)),
    recipes: k => RECIPES.filter(r => r && r.by === k && recs.has(r.id)), tipKey: () => tipKey,
    snap: () => mode === 'main' && S.goal < 6,
    changed() { if (mode === 'puzzle') { for (const m of sim.machs) if (m.k === K.SINK) m.fill = 0; won = false; keep(); showGoal(); } guide(); save(); }, hint: () => mode === 'puzzle' && hints ? ghosts() : null, tapped() {}, home, key() {}, pause: () => pause(),
    built(k) { if (mode === 'main' && S.goal < 2) guide(true); },
    info: showInfo,
  };
  function home() { if (mode === 'puzzle') return VIEW.fit(-.4, -.4, pz.w + .4, pz.h + .4, 64); const g = VIEW.h > VIEW.w; VIEW.fit(74.5, 77.5, 85.5, g ? 91 : 90.5, 60, playing); }

  /* ---- the card of one machine ---- */
  const face = r => { const d = el('div', 'recipe'); r.in.forEach(([i, n], j) => { const s = el('span'); s.append(pic(i, 24), n + ''); s.title = ITEMS[i].name; if (j) d.append('+'); d.append(s); }); if (r.out) { const s = el('span'); s.append('→', pic(r.out, 24), r.n + ''); d.append(s, el('span', 'muted', 'in ' + r.time + ' s')); } return d; };
  function showInfo(p) {
    info.textContent = ''; info.hidden = !p; me = p; if (!p) return;
    const d = KIND[p.k], h = el('h3'), m = sim.at[p.y * sim.w + p.x];
    h.append(pic(p.k === K.TOUT ? -K.TIN : -p.k, 34), d.name, btn('icon-btn', '✕', () => UI.pick(null), 'Close')); info.append(h, el('p', 'why'));
    const list = host.recipes(p.k);
    if (m && m.r && RECIPES[m.r].out) info.append(face(RECIPES[m.r]));
    if ([K.MAKER, K.MIXER, K.BUILDER].includes(p.k)) grid('What should it make?', list.map(r => r.out), m.set ? RECIPES[m.set].out : 0, i => set(madeBy[i].id));
    if (p.k === K.FILTER) grid('What goes straight on?', ITEMS.map((_, i) => i).filter(i => i && (mode === 'puzzle' ? pz.src.some(a => a[0] === i || a[4] === i) || pz.recipes.some(r => RECIPES[r].out === i) : sim.total[i] || sim.made[i] || i === p.set || mode !== 'main')), p.set, i => set(i));
    if (p.k === K.SOURCE && !p.fixed) grid('What should it give?', ITEMS.map((_, i) => i).filter(i => i), p.set, i => set(i));
    if (p.k === K.DRONE) { const s = el('div', 'seg'); for (let v = 1; v < 7; v++) s.append(btn(p.set === v ? 'on' : '', v + '', () => set(v), 'Number ' + v)); info.append(el('h4', '', 'Flies to the pad with the same number'), s); }
    if (p.k === K.SPLIT) { const s = el('div', 'seg'); [['In turn', 0], ['Straight on first', 1]].forEach(([n, v]) => s.append(btn(p.set === v ? 'on' : '', n, () => set(v)))); info.append(el('h4', '', 'Who gets it?'), s); }
    if (m && KIND[p.k].makes && !p.fixed) { const s = el('div', 'seg'); [['Any', 0], ['→', 1], ['↓', 2], ['←', 3], ['↑', 4]].forEach(([n, v]) => s.append(btn((p.out || 0) === v ? 'on' : '', n, () => { UI.act([Object.assign({}, me, { out: v })], [[p.x, p.y]], true); UI.pick([p.x, p.y]); }, ['Any side', 'Right side', 'Below', 'Left side', 'Above'][v]))); info.append(el('h4', '', 'Where does it come out?'), s); }
    if (p.k < 10) { const r = el('div', 'row'); r.append(btn('btn', '↺ Empty this belt', () => { for (const t of BUILD.line(sim, p.y * sim.w + p.x)) sim.clear(t); GS.sfx('clear'); why(); })); info.append(r); }
    if (!p.fixed) { const r = el('div', 'row'); r.append(btn('btn', '🗑 Remove', () => UI.act([], [[p.x, p.y]]))); if (host.can(p.k)) r.append(btn('btn', '➕ One more', () => { UI.last[p.k] = p.set; UI.choose('part', p.k, true); })); info.append(r); }
    why();
  }
  function grid(title, items, now, f) { const g = el('div', 'grid'); info.append(el('h4', '', title), g); for (const i of items) { const b = btn('tool' + (i === now ? ' on' : ''), undefined, () => f(i), ITEMS[i].name); b.append(pic(i, 32), ITEMS[i].name); g.append(b); } if (!items.length) g.append(el('p', 'muted', 'Nothing yet.')); }
  function set(v) { const p = Object.assign({}, me, { set: v }); UI.last[p.k] = v; UI.act([p], [[p.x, p.y]], true); GS.sfx('click'); UI.pick([p.x, p.y]); }
  function why() { if (!me || info.hidden) return; const m = sim.at[me.y * sim.w + me.x], w = info.querySelector('.why'); if (w) w.textContent = m ? sim.why(m) : me.k === K.SPLIT || me.k === K.CROSS ? KIND[me.k].line : BUILD.whyBelt(sim, me.x, me.y); }

  /* ---- the yard shows what it wants ---- */
  function hub(g, x, y, Z) {
    const G = goal(); if (mode !== 'main') { if (lastIn) { const w = 1.6 * (1 + pulse * .13) * Z; g.drawImage(ART.big(lastIn), x + 2 * Z - w / 2, y + 1.92 * Z - w / 2, w, w); } return; }
    const left = Object.keys(G.need).find(i => have(G, i) < G.need[i]) || Object.keys(G.need)[0], w = 1.5 * (1 + pulse * .13) * Z;
    g.lineCap = 'round'; g.strokeStyle = '#cfc8f7'; g.lineWidth = .2 * Z; g.beginPath(); g.arc(x + 2 * Z, y + 1.94 * Z, 1.12 * Z, 0, ART.TAU); g.stroke();
    g.strokeStyle = '#ffc93c'; g.beginPath(); g.arc(x + 2 * Z, y + 1.94 * Z, 1.12 * Z, -Math.PI / 2, -Math.PI / 2 + ART.TAU * Math.max(.001, part(G))); g.stroke();
    if (left) g.drawImage(ART.big(left), x + 2 * Z - w / 2, y + 1.92 * Z - w / 2, w, w);
    else { ART.use(g); g.save(); g.translate(x + 2 * Z, y + 1.94 * Z); g.scale(Z * .9, Z * .9); ART.poly([[.15, -.75], [-.45, .15], [-.05, .15], [-.15, .75], [.45, -.15], [.05, -.15]], '#f2b01e'); g.restore(); }
  }

  /* ---- the clock ---- */
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - prev || 16); prev = now;
    if (document.hidden) return;
    const paused = !playing || overlay.classList.contains('show') || sheet.open;
    if (!paused) {
      acc += dt / 1000 * TPS * speed; const t0 = performance.now();
      while (acc >= 1) { sim.step(); acc--; if (performance.now() - t0 > 14) { acc = Math.min(acc, 1); break; } }
      UI.frame(dt); pulse *= .86;
      if (sim.ev.length) { for (const e of sim.ev) e[0] ? news(e, now) : got(e[2]); sim.ev.length = 0; checkGoal(); showGoal(); }
      if (now - tick > 300) { tick = now; why(); power(); if (mode === 'main') { checkGoal(); showGoal(); } dots(); if (mode === 'puzzle') { showGoal(); if (!won && sim.solved()) win(); } }
    }
    VIEW.draw(Math.min(1, acc), now, UI.extras({ paused, hub, above: mode === 'main' ? (g, X, Y, Z) => { const G = goal(); BIG.draw(g, X, Y, Z, now, G.big || (GOALS.list.slice(S.goal).find(q => q.big) || {}).big, G.big ? part(G) : 0, S.goal > 30, GS.calm()); } : null, tip: playing && !paused && !UI.busy && tipKey && UI.tool.k === tipKey ? tipOn : null }));
  }
  function news(e, now) {                                 // things that happen in a raid
    const boom = (x, y, c) => { for (let i = 0; i < 9; i++) { const a = i * .7; VIEW.add({ t0: now, d: 420, x, y, x2: x + Math.cos(a) * 1.1, y2: y + Math.sin(a) * 1.1, r: .13, c }); } };
    if (e[0] === 2) { const s = ['the right', 'below', 'the left', 'above'][Math.round(e[1] / 1.571) & 3]; UI.say('Robots are coming from ' + s + '!', 6000); GS.tone(300, .3, 'sawtooth', .05, 0, 500); GS.tone(300, .3, 'sawtooth', .05, .35, 500); }
    else if (e[0] === 3) UI.say('Wave ' + e[1] + ' is here!', 3000);
    else if (e[0] === 4) { if (Math.random() < .3) GS.tone(140, .06, 'square', .04); }
    else if (e[0] === 5) { boom(e[1], e[2], '#ff8a3c'); GS.tone(120, .3, 'sawtooth', .07, 0, 50); wreck(); }
    else if (e[0] === 6) { if (now - beep > 70) { beep = now; GS.tone(700, .05, 'square', .03, 0, 200); } }
    else if (e[0] === 7) { boom(e[1], e[2], '#ffd25e'); VIEW.add({ t0: now, d: 900, x: e[1], y: e[2] - .5, x2: e[1], y2: e[2] - 1.6, text: '+5' }); GS.sfx('point'); }
    else if (e[0] === 8) { UI.say('Wave ' + e[1] + ' beaten! Robots leave iron plates in your store.', 5000); GS.sfx('win'); GS.result(ID + '-wave', e[1]); wreck(); }
  }
  function wreck() { const b = $('fix'), n = sim.raid ? sim.raid.broken.length : 0; b.hidden = !n; b.textContent = '🔧 Rebuild ' + n; }
  let beep = 0, lastIn = 0;
  function got(i) { pulse = 1; lastIn = i; const n = performance.now(); if (n - beep > 130) { beep = n; GS.tone(420 + 420 * part(goal()), .07, 'triangle', .035); } }

  /* ---- saving and cards ---- */
  function save() {
    if (!playing || mode !== 'main' && mode !== 'free') return;
    const rate = {}; for (let i = 1; i < ITEMS.length; i++) { const r = sim.perMin('got', i, 60); if (r) rate[i] = Math.round(r * 10) / 10; }
    if (mode === 'free') { GS.store.set(ID + '-free', { sim: sim.save(), seed: free.seed }); return; }
    S.sim = sim.save(); S.at = Date.now(); if (sim.hist.n > 9) S.rate = rate; GS.store.set(ID + '-main', S);
  }
  // ✏️ EDIT: while you're away the factory brings things home for up to 2 hours
  function away() {
    const min = Math.min(120, (Date.now() - (S.at || Date.now())) / 60000), got = []; if (min < 1 || !S.rate || typeof S.rate !== 'object') return '';
    for (const i in S.rate) if (ITEMS[i] && S.rate[i] > 0) { const n = Math.floor(Math.min(1500, S.rate[i]) * min); if (n) { sim.stock[i] += n; got.push(n + ' ' + ITEMS[i].many); } }
    S.at = Date.now(); return got.length ? 'While you were away: ' + got.slice(0, 3).join(', ') + '.' : '';
  }
  setInterval(() => { if (playing && !document.hidden) save(); }, 15000); GS.leaving(save);
  function freely() {
    setTimeout(side);                                     // free build: own land, own save
    mode = 'free'; free = GS.store.get(ID + '-free', null); if (!free || typeof free !== 'object') free = { seed: 4 };
    ground(free.seed, free.sim); go();
  }
  function ground(seed, saved) {
    sim = new Sim(160, 160); BUILD.land(sim, seed);
    if (saved) { try { sim.restore(Object.assign({}, saved, { m: (saved.m || []).filter(q => q[0] !== K.HUB) })); } catch (e) { /* broken save: the land stays empty */ } }
    if (mode === 'free') for (const k in sim.up) sim.up[k] = Math.max(1, sim.up[k]);
    opens(); VIEW.use(sim); UI.use(sim, host); goalKey = ''; $('goal').textContent = ''; $('rs').hidden = mode !== 'main'; showGoal(); power(); wreck(); acc = 0;
  }
  function go() { playing = true; overlay.classList.remove('show'); layout(); home(); guide(true); GS.played(ID); focus(); }
  function begin() {
    mode = 'main'; sim = new Sim(160, 160); BUILD.land(sim, S.seed); sim.site = 1; BIG.ground(sim, 160);
    if (S.sim) { try { sim.restore(Object.assign({}, S.sim, { m: (S.sim.m || []).filter(q => q[0] !== K.HUB) })); } catch (e) { /* a broken save: a fresh start on the same land */ } }
    findIron(); opens(); VIEW.use(sim); UI.use(sim, host); goalKey = ''; $('goal').textContent = ''; showGoal(); dots(); power(); wreck(); acc = 0;
  }
  function play() { if (mode !== 'main') begin(); side(); playing = true; overlay.classList.remove('show'); document.body.classList.add('play'); layout(); home(); guide(true); GS.played(ID); focus(); const a = away(); if (a) UI.say(a, 6000); }
  const focus = () => $('c').focus({ preventScroll: true, focusVisible: false });
  function layout() { VIEW.pads.t = VIEW.w > 700 ? 10 : Math.max($('goal').offsetHeight, mode === 'puzzle' ? $('side').offsetHeight : 0) + 12; VIEW.pads.b = $('dock').querySelector('.bar').offsetHeight + 22; }
  function show(title, text, ...rows) { card.textContent = ''; card.append(el('h2', '', title), el('p', '', text)); for (const r of rows) { const d = el('div', 'row'); d.append(...r); card.append(d); } overlay.classList.add('show'); }
  /* ---- puzzles ---- */
  const PKEY = ID + '-puz', saved = () => { const o = GS.store.get(PKEY, {}); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
  const pid = () => pz.id === 'day' ? 'd' + pz.day : 'p' + pz.id, starRow = n => '⭐'.repeat(n);
  function keep() { const o = saved(), k = pid(); o[k] = Object.assign({}, o[k], { l: BUILD.pack(BUILD.cut(sim, 0, 0, sim.w - 1, sim.h - 1).parts), x: BUILD.cut(sim, 0, 0, sim.w - 1, sim.h - 1).x | 0, y: BUILD.cut(sim, 0, 0, sim.w - 1, sim.h - 1).y | 0 }); for (const q in o) if (q[0] === 'd' && +q.slice(1) < today() - 8) delete o[q]; GS.store.set(PKEY, o); }
  function puzzle(p, than) {
    mode = 'puzzle'; pz = p; beat = than | 0; hints = 0; won = false; sim = PUZZLES.make(p);
    const o = saved()[pid()]; if (o && Array.isArray(o.l)) sim.edit(BUILD.move(BUILD.open(o.l), o.x | 0, o.y | 0));
    opens(); VIEW.use(sim); UI.use(sim, host); goalKey = ''; $('goal').textContent = ''; $('rs').hidden = true; $('pow').hidden = $('raid').hidden = $('fix').hidden = true; side(); showGoal(); acc = 0; playing = true; overlay.classList.remove('show'); layout(); home(); GS.played(ID);
    guide(true); if (p.id !== 1) UI.say(p.tip, 5000); focus();
  }
  function showPuzzle() {
    const box = $('goal'), t = sim.machs.filter(m => m.k === K.SINK), n = sim.parts(), key = n + t.map(m => Math.min(m.need, Math.floor(m.fill + .01))).join(); if (key === goalKey) return;
    if (!box.firstChild) { const need = el('span', 'need'); box.append(el('b', '', (pz.id === 'day' ? '' : pz.id + '. ') + pz.name), need, el('small'), el('i')); for (const m of t) { const s = el('span'); s.append(pic(m.set, 24), el('em')); s.lastChild.style.fontStyle = 'normal'; need.append(s); } }
    goalKey = key; box.querySelectorAll('.need span').forEach((s, i) => { const m = t[i], v = Math.min(m.need, Math.floor(m.fill + .01)); s.lastChild.textContent = v + ' / ' + m.need; s.classList.toggle('done', v >= m.need); });
    box.querySelector('small').textContent = n + (n === 1 ? ' part' : ' parts') + (beat ? '. Your friend needed ' + beat + '.' : '. 3 stars with ' + pz.best + '.');
    box.lastChild.style.setProperty('--p', t.reduce((a, m) => a + Math.min(1, m.fill / m.need), 0) / t.length * 100 + '%'); box.setAttribute('aria-label', pz.name + '. ' + pz.tip);
  }
  // hints: the first parts of a good solution that you don't have yet
  function ghosts() { const l = pz.sol.filter(q => { const h = sim.part(q.x, q.y); return !(h && h.k === q.k && h.x === q.x && h.y === q.y && (KIND[q.k].s > 1 || h.d === q.d)); }); return l.slice(0, hints); }
  function hint() { hints = Math.min(pz.sol.length, ghosts().length + 1); UI.choose('look', 0, true); UI.say('Build what you see in green. With hints you get up to 2 stars.', 4000); GS.sfx('click'); }
  function empty() { sim.flush(); won = false; GS.sfx('clear'); UI.say('All belts are empty again.'); }
  function win() {
    won = true; const n = sim.parts(), o = saved(), k = pid(), old = o[k] || {}, st = Math.min(PUZZLES.stars(pz, n), hints ? 2 : 3), less = old.p && n < old.p;
    o[k] = Object.assign({}, old, { s: Math.max(st, old.s | 0), p: old.p ? Math.min(old.p, n) : n }); GS.store.set(PKEY, o); GS.sfx('win'); if (st === 3) GS.confetti();
    const all = PUZZLES.list.filter(p => (o['p' + p.id] || {}).s), sum = all.reduce((a, p) => a + o['p' + p.id].s, 0); GS.best(ID + '-stars', sum); GS.result(ID + '-solved', all.length); if (pz.id === 'day') GS.result(ID + '-daily', 1);
    setTimeout(() => {
      if (mode !== 'puzzle' || !won) return; UI.drop();
      const next = PUZZLES.list[pz.id], row = [next && pz.id !== 'day' ? btn('btn gold', '▶ Next puzzle', () => puzzle(next)) : btn('btn gold', '🧩 All puzzles', puzzles), btn('btn', '↺ Try with fewer', () => { overlay.classList.remove('show'); focus(); })];
      show(st === 3 ? 'Perfect!' : 'Solved!', beat && n < beat ? 'You beat your friend!' : n < pz.best ? 'Wow: fewer parts than our own solution!' : st === 3 ? 'It can hardly be done with less.' : less ? 'Better than last time. 3 stars with ' + pz.best + '.' : 'You get 3 stars with ' + pz.best + ' parts.', [el('p', 'stars', starRow(st) + '')], row,
        [btn('btn', '🔗 Challenge a friend', () => GS.copyLink(location.origin + location.pathname + '#puzzle=' + (pz.id === 'day' ? 'd' + pz.day : pz.id) + '.' + n)), btn('btn', '🏠 Start page', leave)]);
      card.querySelector('.stars').textContent = ''; for (let i = 0; i < 3; i++) card.querySelector('.stars').append(el('span', i < st ? 'yes' : 'no', '⭐')); card.querySelector('.stars').setAttribute('aria-label', st + ' of 3 stars, ' + n + ' parts'); card.querySelector('.stars').append(el('b', '', n + ' parts'));
    }, 900);
  }
  function puzzles() {
    const o = saved(), g = el('div', 'levels'), next = PUZZLES.list.find(p => !(o['p' + p.id] || {}).s);
    for (const p of PUZZLES.list) { const s = (o['p' + p.id] || {}).s | 0, b = btn('tool' + (p === next ? ' tip' : ''), undefined, () => puzzle(p), p.id + '. ' + p.name + (s ? ', ' + s + ' of 3 stars' : '')); b.append(el('b', '', p.id), el('span', 'st', s ? starRow(s) : '')); g.append(b); }
    show('Puzzles', 'Bring every truck what it wants, with as few parts as you can.', [g], [btn('btn', '📅 Puzzle of the day', () => puzzle(PUZZLES.daily(today()))), btn('btn', '← Back', leave)]);
  }
  function leave() { playing = false; UI.pick(null); begin(); start(); side(); layout(); home(); }
  $('fix').onclick = () => { const n = sim.rebuild(); wreck(); GS.sfx('place'); UI.say(n + ' built again.'); save(); };
  function side() { const p = mode === 'puzzle'; $('side').classList.toggle('four', p); for (const q of document.querySelectorAll('.pz')) q.hidden = !p; }
  function start() { show('Beltyard', 'Dig ore, build belts and machines, and feed the yard.', [btn('btn gold', S.goal || S.sim ? '▶ Carry on' : '▶ Play', play)], [btn('btn', '🧩 Puzzles', puzzles), btn('btn', '🏗 Free build', freely)], [btn('btn', '📅 Puzzle of the day', () => puzzle(PUZZLES.daily(today())))]); }
  function pause() { if (!playing || overlay.classList.contains('show')) return; save(); UI.drop(); const back = () => { overlay.classList.remove('show'); focus(); }, seg = el('div', 'seg');
    for (const v of [1, 2, 4]) seg.append(btn(speed === v ? 'on' : '', v + '×', () => { speed = v; for (const q of seg.children) q.classList.toggle('on', q.textContent === v + '×'); }, 'Speed ' + v));
    const R = sim.raid && sim.raid.on, raid = mode === 'free' || mode === 'main' && S.goal > 15 ? [btn('btn', R ? '🤖 Robot raids: on' : '🤖 Robot raids: off', () => { sim.raids(!R); opens(); UI.build(); power(); save(); back(); UI.say(R ? 'The robots stay at home.' : 'Raids are on. Build turrets and feed them shells!', 5000); })] : null;
    const row = [btn('btn', '📊 Graphs', graphs), btn('btn', '🧮 Helper', helper), btn('btn', '📐 Plans', plans)];
    show('Paused', mode === 'puzzle' ? '' : 'Your factory is saved.', [btn('btn gold', '▶ Carry on', back)], [el('span', 'muted', 'Speed'), seg], mode === 'puzzle' ? [btn('btn', '🧩 All puzzles', puzzles)] : row, ...(raid ? [raid] : []), [btn('btn', '🏠 Start page', () => { save(); leave(); })]);
    const k = el('p', 'muted keys', 'Keys: 1 to 9 parts, R turn, E erase, C copy, V paste, Z undo, N speed, Q take the part under the mouse, WASD move, + and − zoom, arrows and Enter build, H home.'); k.style.fontSize = '14px'; card.append(k);
  }
  const graphs = () => open('Graphs', SHEETS.graphs(sim));
  const helper = () => { opens(); open('Ratio helper', SHEETS.helper(sim, RECIPES.filter(r => r && r.out && recs.has(r.id)).map(r => r.out))); };
  const plans = () => open('Plans', SHEETS.plans({ clip: UI.clip, clear: () => UI.setClip(null), again: plans, use: l => { sheet.close(); overlay.classList.remove('show'); if (!playing) play(); UI.setClip(l); focus(); } }));
  host.key = k => { if (k === 't' && !$('rs').hidden) research(); else if (k === 'g') graphs(); else if (k === 'b') helper(); else if (k === 'l') plans(); else if (k === 'n') { if (mode === 'puzzle') fast.click(); else { speed = speed > 3 ? 1 : speed * 2; UI.say('Speed ' + speed + '×', 1200); } } };
  // a link with a plan in it
  function link() {
    const q = /^#puzzle=(d?)(\d{1,6})(?:\.(\d{1,3}))?$/.exec(location.hash); if (q) { const p = q[1] ? PUZZLES.daily(+q[2]) : PUZZLES.list[q[2] - 1]; history.replaceState(null, '', location.pathname); if (p) puzzle(p, q[3]); return; }
    const m = /^#plan=(.+)$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname); const n = SHEETS.add(GS.unpack(m[1])); if (n) { GS.toast('New plan: ' + n); plans(); } else GS.toast('This link has no plan in it.'); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && playing && !sheet.open && overlay.classList.contains('show')) { e.stopImmediatePropagation(); const b = card.querySelector('.gold'); if (b) b.click(); } }, true);
  GS.onAway(pause);
  $('goal').onclick = home;

  /* ---- research: pay with things from the yard's store ---- */
  const known = () => GOALS.research.filter(r => r.from <= S.goal && !S.done.includes(r.id) && !(r.up && r.up[1] > 1 && !S.done.includes(r.up[0] + (r.up[1] - 1))));
  const canPay = r => Object.keys(r.cost).every(i => sim.stock[i] >= r.cost[i]);
  function dots() { if (mode !== 'main') return; const b = $('rs'); b.hidden = S.goal < 4; const on = known().some(canPay); if (on !== !!b.querySelector('.new')) { on ? b.append(el('span', 'new')) : b.querySelector('.new').remove(); } }
  function open(title, ...parts) { sheet.textContent = ''; const h = el('div', 'row head'); h.append(el('h2', '', title), btn('icon-btn', '✕', () => sheet.close(), 'Close')); sheet.append(h, ...parts); if (!sheet.open) sheet.showModal(); UI.drop(); }
  function research() {
    const list = el('div', 'list'), k = known(); if (!k.length) list.append(el('p', 'muted', 'Nothing right now. New ideas come with the next goals.'));
    for (const r of k) {
      const d = el('div', 'panel item'), c = el('div', 'recipe'), ok = canPay(r), p = pic(r.kinds ? -r.kinds[0] : -({ belt: K.BELT, drill: K.DRILL, smelt: K.SMELT, maker: K.MAKER })[r.up[0]], 44);
      for (const i in r.cost) { const s = el('span', sim.stock[i] >= r.cost[i] ? 'ok' : ''); s.title = ITEMS[i].name; s.append(pic(+i, 24), Math.min(r.cost[i], Math.floor(sim.stock[i])) + ' / ' + r.cost[i]); c.append(s); }
      const b = btn('btn' + (ok ? ' gold' : ''), ok ? 'Get it' : 'Not yet', () => { if (!canPay(r)) { UI.say(''); GS.sfx('error'); return; } for (const i in r.cost) sim.stock[i] -= r.cost[i]; S.done.push(r.id); opens(); UI.build(); GS.sfx('win'); GS.toast(r.name + ': done!'); save(); dots(); research(); }); b.disabled = !ok;
      const t = el('div', 'grow'); t.append(el('b', '', r.name), el('p', 'muted', r.line), c); d.append(p, t, b); list.append(d);
    }
    open('Research', el('p', 'muted', 'Pay with things that you brought to the yard.'), list);
  }
  function launch() { UI.say('Lift-off!', 5000); }
  const rs = btn('icon-btn', '🧪', research, 'Research (T)'); rs.id = 'rs'; rs.hidden = true;
  const fast = btn('icon-btn pz', '⏩', () => { speed = speed > 1 ? 1 : 4; fast.classList.toggle('on', speed > 1); UI.say(speed > 1 ? 'Fast' : 'Normal speed', 1200); }, 'Fast (N)');
  $('side').append(rs, btn('icon-btn pz', '💡', hint, 'Hint'), btn('icon-btn pz', '↺', empty, 'Empty all belts'), fast, btn('icon-btn', '⏸', pause, 'Pause (P)'));

  VIEW.init($('c')); VIEW.theme(); new MutationObserver(VIEW.theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(() => { layout(); if (!playing) home(); }).observe(stage);
  begin(); start(); side(); link(); window.addEventListener('hashchange', link); layout(); VIEW.snap(); home(); requestAnimationFrame(frame);
  window.__t = { puzzle, puzzles, win, hint, get pz() { return pz; }, graphs, helper, plans, freely, get mode() { return mode; }, research, BIG, set goal(v) { S.goal = v; opens(); UI.build(); goalKey = ''; showGoal(); dots(); }, get sim() { return sim; }, get S() { return S; }, get goal() { return S.goal; }, view: VIEW, ui: UI, play, begin, fast(n) { for (let i = 0; i < n; i++) sim.step(); }, reset() { S = fresh(); begin(); } };
})();
