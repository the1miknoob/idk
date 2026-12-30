'use strict';
/* The page: modes, input, sounds, saving. The rules are in sim.js, the pictures in view.js, the menus in ui.js. */
const $ = id => document.getElementById(id), cv = $('c'), ctx = cv.getContext('2d'), { Sim, W, H, DT, RADII, BIG } = MD;
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); n.append(...kids.filter(k => k !== null && k !== undefined && k !== false)); return n; };

/* ---------- what the page remembers (the normal game and its record keep their old places) ---------- */
const num = (v, d = 0, top = 1e9) => Number.isFinite(v) && v >= 0 ? Math.min(top, v) : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const save = (() => {
  const s = obj(GS.store.get('mergedrop-save', null)), st = obj(s.st), h = obj(s.help), out = { v: 1, stars: {}, lost: {}, endless: {}, daily: {}, made: {}, duel: {}, seen: obj(s.seen), own: Array.isArray(s.own) ? s.own.slice(0, 11) : [] };
  for (const w of WORLDS) { w.levels.forEach((l, i) => { const k = w.id + '-' + (i + 1); if (num(obj(s.stars)[k])) out.stars[k] = Math.min(3, Math.floor(num(s.stars[k]))); if (num(obj(s.lost)[k])) out.lost[k] = num(s.lost[k]); }); if (num(obj(s.endless)[w.id])) out.endless[w.id] = num(s.endless[w.id]); }
  for (const [k, v] of Object.entries(obj(s.daily)).slice(-60)) if (/^\d{4}-\d\d-\d\d$/.test(k)) out.daily[k] = { best: num(obj(v).best), tries: num(obj(v).tries), big: num(obj(v).big, 0, BIG), chain: num(obj(v).chain) };
  for (const k of Object.keys(Balls.SETS)) { const m = obj(s.made)[k]; out.made[k] = RADII.map((_, t) => Array.isArray(m) ? num(m[t]) : 0); }
  for (const k of ['easy', 'medium', 'hard']) { const d = obj(s.duel)[k]; out.duel[k] = Array.isArray(d) ? [num(d[0]), num(d[1])] : [0, 0]; }
  out.st = Object.fromEntries(['games', 'drops', 'merges', 'chain', 'big', 'time'].map(k => [k, num(st[k])])); out.last = Array.isArray(s.last) ? s.last.map(v => num(v)).slice(-20) : [];
  out.help = { s: num(h.s, 1, 9), w: num(h.w, 1, 9), z: num(h.z, 1, 9) }; return out;
})();
let dirty = false; const keep = () => { dirty = false; GS.store.set('mergedrop-save', save); };
Balls.setOwn(save.own);

let theme = GS.store.get('merge-theme', 'space'); if (!Object.hasOwn(Balls.SETS, theme)) theme = 'space';
let run = null, sim = null, duel = null, classic = null, was = 0, eyes = [new View.Eye(), new View.Eye()], aims = [W / 2, W / 2], paused = false, picking = -1, tape = [], show = null, brain = null, slow = 0, changed = false;
const setNow = () => run && run.set ? run.set : theme, seedNow = () => (Math.random() * 4294967296) | 0;
/* old names, still used by goals and tests */
Object.defineProperty(window, 'score', { get: () => sim.score, set: v => { sim.score = v; }, configurable: true });
function gameOver() { sim.state = 'over'; finish(); }

let byKey = false; addEventListener('keydown', () => { byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
function toGlass() { if (byKey) cv.focus({ preventScroll: true }); else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }   // (the keys always work; a ring around the glass only for those who play with keys)

/* ---------- starting ---------- */
function begin(next, s) {
  if (run && run.mode === 'classic') saveClassic();
  run = { done: false, party: 0, ...next }; sim = s; duel = next.duel || null; brain = next.brain || null; paused = false; picking = -1; tape = []; show = null; slow = 0; aims = [W / 2, W / 2]; eyes.forEach(e => e.clear());
  hideCard(); UI.view('play'); UI.tabs(run.mode); size(); hud(true); tip(''); toGlass();
}
function newGame() {   // the normal game: no end, no rules to learn
  if (classic && classic.score > 0 && !classic.state) GS.best('mergedrop', classic.score);
  was = GS.best('mergedrop') || 0; changed = false; classic = new Sim({}, seedNow()); run = null; begin({ mode: 'classic', helpers: true }, classic); GS.played('mergedrop'); GS.store.set('mergedrop-state', null);
  if (!save.st.drops) tip(matchMedia('(pointer: coarse)').matches ? 'Slide to aim, let go to drop' : 'Move to aim, click to drop', 'Two of the same become a bigger one.');   // (only for somebody who has never played)
}
function goOn() { begin({ mode: 'classic', helpers: true }, classic); }   // back to the normal game where you left it
function startLevel(w, i) {
  const l = w.levels[i]; begin({ mode: 'level', world: w, i, level: l, id: w.id + '-' + (i + 1), set: w.set, helpers: !l.safe }, new Sim(rulesFor(w, l), seedNow())); GS.played('mergedrop-levels');
  tip(sim.goals.map(g => goalText(g, w.set)).join(' and '), l.tip || '');
}
function startEndless(w) { begin({ mode: 'endless', world: w, set: w.set, helpers: true }, new Sim(endlessRules(w), seedNow())); tip(w.name, w.rule + '.'); }
function startDaily(key) { const d = dailyFor(key); begin({ mode: 'daily', world: d.world, key, set: d.world.set }, new Sim(d.rules, d.seed)); GS.played('mergedrop-daily'); tip(DAILY_BALLS + ' balls, as many points as you can', d.world.rule + '.'); }
function startDuel(skill) {
  const d = new MD.Duel(seedNow(), { cool: 50 }); begin({ mode: 'duel', skill, set: theme, duel: d, brain: skill === 'friend' ? null : { wait: 200, x: W / 2 } }, d.s[0]);
  tip(skill === 'friend' ? 'Left: A D and S. Right: arrow keys. Or tap in your own glass.' : 'Chains and big balls throw rocks at the computer', 'Whoever overflows first loses.');
}
const goalText = (g, set) => { const n = g.n, name = g.t === undefined ? '' : Balls.SETS[set].names[g.t]; return g.k === 'make' ? (n > 1 ? `Make ${n} × ${name}` : `Make: ${name}`) : g.k === 'chain' ? `Make a chain of ${n}` : g.k === 'score' ? `Get ${n} points` : g.k === 'rocks' ? `Break ${n} rocks` : g.k === 'thaw' ? `Melt ${n} ice balls` : g.k === 'feed' ? `Feed the hole ${n} balls` : 'Drop all balls without an overflow'; };

/* ---------- the normal game is saved every second, so it's still here when you come back ---------- */
function saveClassic() {
  const s = classic; if (!s || s.state || !changed) return; changed = false; if (s.score) GS.best('mergedrop', s.score);   // (a record, a goal or a trophy counts right away)
  const cut = v => Math.round(v * 10) / 10;
  GS.store.set('mergedrop-state', { bodies: s.bodies.map(b => ({ x: cut(b.x), y: cut(b.y), vx: cut(b.vx), vy: cut(b.vy), t: b.t, a: cut(b.a % Balls.TAU) })), score: s.score, current: s.cur, next: s.next, was, rng: s.rng, longest: s.longest, big: s.big, dropped: s.dropped, merges: s.merges });
}
setInterval(() => { saveClassic(); if (dirty) keep(); }, 1000); GS.leaving(() => { if (classic && classic.bodies.length) changed = true; saveClassic(); keep(); });
function comeBack() {
  const s = GS.store.get('mergedrop-state', null), tier = t => Number.isInteger(t) && t >= 0 && t < RADII.length;
  if (!s || !Array.isArray(s.bodies) || !s.bodies.length || s.bodies.length > 400 || !s.bodies.every(b => b && [b.x, b.y, b.vx, b.vy].every(Number.isFinite) && tier(b.t)) || !Number.isFinite(s.score) || !tier(s.current) || !tier(s.next)) return false;
  const g = classic = new Sim({}, Number.isFinite(s.rng) ? s.rng : seedNow()); if (Number.isFinite(s.rng)) g.rng = s.rng | 0;
  for (const b of s.bodies) { const o = g.put(b.t, g.clampX(b.x, RADII[b.t]), Math.max(20, Math.min(610 - RADII[b.t], b.y)), b.vx, b.vy); o.age = 200; o.hit = 1; o.a = Number.isFinite(b.a) ? b.a : 0; }
  Object.assign(g, { score: s.score, cur: s.current, next: s.next, longest: num(s.longest), big: num(s.big, Math.max(...s.bodies.map(b => b.t)), BIG), dropped: num(s.dropped, s.bodies.length), merges: num(s.merges) });
  was = Number.isFinite(s.was) ? s.was : GS.best('mergedrop') || 0; goOn(); return true;
}

/* ---------- sounds: every merge of a chain is one step higher ---------- */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28]; let lastHit = 0, lastNote = 0;
function noteFor(t, chain) { const now = performance.now(); if (now - lastNote < 35) return; lastNote = now; const f = 420 * 2 ** ((STEPS[Math.min(12, chain - 1)] - t * 1.3) / 12); GS.tone(f * 1.7, 0.06, 'sine', 0.12, 0, f * 0.9); GS.tone(f, 0.17, 'triangle', 0.17, 0.015); if (t >= 5) GS.tone(f / 2, 0.24, 'sine', 0.14, 0.02); if (chain > 2) GS.tone(f * 1.5, 0.14, 'sine', 0.09, 0.06); }
function thud(v, x) { const now = performance.now(); if (now - lastHit < 55 || v < 190) return; lastHit = now; GS.tone(150 + (x % 60), 0.045, 'sine', Math.min(0.09, v / 9000), 0, 85); }

/* ---------- what just happened: sounds, counters, helpers ---------- */
function happen(s, eye, me = true) {
  const ev = s.ev, set = setNow(); if (!ev.length) return; eye.feed(ev, set, GS.calm()); if (me && !show && s === classic) changed = true;
  for (const e of ev) {
    if (e.e === 'merge' || e.e === 'two') {
      if (me) { noteFor(e.t, e.chain); if (e.chain > 2 || e.t > 5) GS.buzz(e.t > 6 ? 40 : 18); if (e.t >= 8 && !duel && !GS.calm() && !show) slow = 0.26; } if (show || !me) continue;
      if (e.e === 'merge') { save.made[set][e.t]++; if (save.made[set][e.t] === 1 && e.t > 6) GS.toast(`New in your collection: ${Balls.SETS[set].names[e.t]}`); } else { GS.sfx('win'); GS.confetti(); }
      save.st.merges++; save.st.chain = Math.max(save.st.chain, e.chain); save.st.big = Math.max(save.st.big, e.t); dirty = true; if (e.t >= 5 || e.chain > 2) GS.say(`${Balls.SETS[set].names[e.t]}${e.chain > 1 ? ', chain of ' + e.chain : ''}`);
      if (run.helpers && (e.chain === 4 || e.chain === 7)) gift('Chain of ' + e.chain);
    } else if (e.e === 'hit') { if (me) thud(e.v, e.x); } else if (!me) continue;
    else if (e.e === 'drop') { GS.tone(300, 0.06, 'triangle', 0.13, 0, 240); if (!show) { save.st.drops++; dirty = true; } } else if (e.e === 'boom') { GS.tone(120, 0.4, 'sawtooth', 0.16, 0, 38); GS.buzz(60); }
    else if (e.e === 'crack') GS.tone(e.ice ? 1500 : 260, 0.07, 'triangle', 0.1, 0, e.ice ? 900 : 120); else if (e.e === 'eat') GS.tone(320, 0.22, 'sine', 0.13, 0, 70); else if (e.e === 'pop' || e.e === 'zap') GS.tone(620, 0.07, 'sine', 0.12, 0, 260);
    else if (e.e === 'fuse') GS.tone(900, 0.5, 'square', 0.02, 0, 1300); else if (e.e === 'shake') { GS.tone(90, 0.3, 'triangle', 0.16, 0, 60); GS.buzz(50); } else if (e.e === 'swap') GS.sfx('click');
  }
  ev.length = 0; hud();
}
function gift(why) { const k = 'swz'[Math.floor(Math.random() * 3)]; if (save.help[k] >= 9) return; save.help[k]++; dirty = true; GS.toast(`${why}! You got a helper: ${{ s: 'Shake', w: 'Swap', z: 'Pop one' }[k]}`); hud(); }

/* ---------- time ---------- */
let last = performance.now(), acc = 0, heart = 0;
function tick() {
  if (show) { while (show.i < show.log.length && show.log[show.i][0] <= show.sim.n) { const [, k, v] = show.log[show.i++]; show.sim.act(k, v); } show.sim.step(); happen(show.sim, eyes[0]); if (show.sim.n >= show.end) endShow(); return; }
  if (duel) {
    if (brain && duel.won < 0) { const s = duel.s[1]; if (--brain.wait === 40) brain.x = Bot.pick(s, run.skill, Math.random); aims[1] += (brain.x - aims[1]) * 0.09; if (brain.wait <= 0 && s.cur >= 0) { duel.act(1, 'd', brain.x); brain.wait = Bot.SKILL[run.skill].wait * 120 * (0.8 + Math.random() * 0.4); } }
    duel.step(); happen(duel.s[0], eyes[0]); happen(duel.s[1], eyes[1], !brain); if (duel.won >= 0 && !run.done) finish(); return;
  }
  if (sim.state && sim.state !== 'won') { if (!run.done) finish(); return; }
  if (!sim.state && sim.n % 120 === 0) { tape.push([sim.n, sim.save()]); if (tape.length > 8) tape.shift(); }
  sim.step(); happen(sim, eyes[0]);
  if (sim.state === 'won') { if (!run.done) { run.done = true; run.party = 1; GS.sfx('clear'); } if (sim.n % 7 === 0 && run.party) { const b = sim.bodies.find(o => !o.dead); if (b && run.party++ < 34) { b.dead = 1; sim.sweep(); sim.tell({ e: 'pop', x: b.x, y: b.y, r: b.r, k: b.k, t: b.t }); } else { run.party = 0; run.done = false; finish(); run.done = true; } } }
  else if (sim.state && !run.done) finish();
  else if (sim.danger > 60 && sim.n - heart > 66) { heart = sim.n; GS.tone(96, 0.12, 'sine', 0.16, 0, 60); }
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; if (!sim || document.body.dataset.view !== 'play') return;
  const go = !paused && !(run.done && !run.party && !show);
  if (go) { slow = Math.max(0, slow - dt); acc += dt * (show ? 0.65 : slow ? 0.35 : 1); let n = 0; while (acc >= DT && n++ < 8) { acc -= DT; tick(); } if (n > 7) acc = 0; if (!show) { save.st.time += dt; keys(dt); } }
  eyes[0].move(dt, show ? show.sim.cur < 0 ? W / 2 : aims[0] : aims[0]); eyes[1].move(dt, aims[1]); const t = performance.now(); paint(go ? Math.min(1, acc / DT) : 1); cost += (performance.now() - t - cost) * 0.03; if (cost > 9 && crisp > 1) { crisp -= 0.5; cost = 0; size(); }
}

/* ---------- picture ---------- */
let wide = W, sharp = 2, crisp = 2, cost = 0, bgNow = '';   // (crisp goes down by itself on a slow device)
function size() {
  wide = !duel ? W : brain ? 580 : 880; const st = $('stage'); st.style.setProperty('--ar', wide / H); const w = st.clientWidth || W; sharp = Math.min(2.5, Math.max(0.5, w * Math.min(crisp, devicePixelRatio || 1) / wide));
  const cw = Math.round(wide * sharp), ch = Math.round(H * sharp); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } Balls.sharpen(Math.round(sharp * 20) / 20); if (sim) paint(1);
}
new ResizeObserver(size).observe($('stage'));
function paint(f) {
  const s = show ? show.sim : sim, set = setNow(), calm = GS.calm(), wait = q => Math.max(0, 1 - (q.n - q.lastDrop + f) / q.R.cool), o = { set, sharp, calm, aim: !show && !run.done, wait: wait(s), pick: picking };
  ctx.setTransform(sharp, 0, 0, sharp, 0, 0); if (!duel) { const k = set + sharp + Look.isDark(); if (bgNow !== k) { bgNow = k; const b = $('bg'); b.width = cv.width; b.height = cv.height; b.getContext('2d').drawImage(View.scene(set, sharp), 0, 0, b.width, b.height); } ctx.clearRect(0, 0, W, H); o.bare = true; eyes[0].draw(ctx, s, f, o); if (show) eyes[0].text(ctx, 'Replay', W / 2, 30, 20, '#fff'); return; }
  ctx.fillStyle = Look.isDark() ? '#1d2233' : '#dfe4f0'; ctx.fillRect(0, 0, wide, H); eyes[0].draw(ctx, duel.s[0], f, o);
  ctx.save(); if (brain) { ctx.translate(430, 74); ctx.scale(0.345, 0.345); } else ctx.translate(460, 0); eyes[1].draw(ctx, duel.s[1], f, { ...o, aim: !brain && !run.done, wait: wait(duel.s[1]), pick: -1 }); ctx.restore();
  const ink = Look.isDark() ? '#eef1fb' : '#23283a', say = (t, x, y, z, w = 700) => { ctx.font = `${w} ${z}px Rubik, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ink; ctx.fillText(t, x, y); }, rocks = (n, x, y, d) => { const p = Balls.special(3, 2); for (let i = 0; i < Math.min(n, 6); i++) ctx.drawImage(p, x + i * d - 11, y - 11, 22, 22); if (n > 6) say('+' + (n - 6), x + 6 * d + 8, y, 15); };
  if (brain) { say('Computer', 502, 26, 21); say({ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[run.skill], 502, 50, 15, 500); say('Coming for it', 502, 316, 15, 500); rocks(duel.wait[1], 446, 342, 19); if (!duel.wait[1]) say('nothing', 502, 342, 16); say('Coming for you', 502, 398, 15, 500); rocks(duel.wait[0], 446, 424, 19); if (!duel.wait[0]) say('nothing', 502, 424, 16); say('Your points', 502, 482, 15, 500); say(duel.s[0].score, 502, 508, 26, 800); const x = 502; Balls.icon(nextPic, set, duel.s[0].next); say('Next', x - 24, 572, 15, 500); ctx.drawImage(nextPic, x + 6, 552, 40, 40); }
  else { for (const p of [0, 1]) { const x = p ? 460 : 0; if (duel.wait[p]) { eyes[0].text(ctx, 'Rocks coming', x + 74, 24, 15, '#fff'); rocks(duel.wait[p], x + 28, 48, 20); } } }
}
const nextPic = document.createElement('canvas'); nextPic.width = nextPic.height = 80;

/* ---------- score chips, goals, helpers ---------- */
let shown = '';
function hud(all) {
  if (!run) return; const m = run.mode, best = m === 'classic' ? Math.max(sim.score, GS.best('mergedrop') || 0) : m === 'endless' ? Math.max(sim.score, save.endless[run.world.id] || 0) : m === 'daily' ? Math.max(sim.score, (save.daily[run.key] || {}).best || 0) : 0;
  $('score').textContent = sim.score; $('best').textContent = best; $('left').textContent = Math.max(0, sim.left);
  if (all) { $('hud').hidden = m === 'duel'; $('game').classList.toggle('duel', m === 'duel'); $('hud').classList.toggle('goal', m === 'level'); $('chip-score').hidden = m === 'level' && !sim.goals.some(g => g.k === 'score'); $('chip-best').hidden = m === 'level'; $('chip-left').hidden = sim.left === Infinity || false; $('tray').hidden = !run.helpers; $('restart').lastElementChild.textContent = m === 'level' ? 'Try again' : m === 'duel' ? 'New duel' : 'New game'; $('back').hidden = m !== 'level' && m !== 'endless'; $('where').textContent = m === 'level' ? `${run.world.name} ${run.i + 1}: ${run.level.name}` : m === 'endless' ? `${run.world.name}, no end` : m === 'daily' ? `Daily drop: ${run.world.name}` : ''; $('where').hidden = !$('where').textContent; UI.ladder(setNow());
    $('goals').replaceChildren(...(m === 'level' ? sim.goals.map(g => { const c = el('canvas', { width: 64, height: 64, 'aria-hidden': 'true' }); if (g.k === 'make') Balls.icon(c, run.set, g.t); else if (g.k === 'rocks') Balls.icon(c, run.set, MD.ROCK); else if (g.k === 'thaw') Balls.icon(c, run.set, MD.ICE + 3); return el('div', { className: 'chip goalchip', title: goalText(g, run.set) }, g.k === 'make' || g.k === 'rocks' || g.k === 'thaw' ? c : null, el('div', {}, el('small', { textContent: g.k === 'make' ? Balls.SETS[run.set].names[g.t] : { rocks: 'Rocks', thaw: 'Melted', feed: 'Fed', chain: 'Longest chain', score: 'Points', last: 'Drop them all' }[g.k] }), el('b'))); }) : [])); shown = ''; }
  sim.goals.forEach((g, i) => { const b = $('goals').children[i]; if (b && g.k !== 'last') { b.querySelector('b').textContent = `${Math.min(g.n, g.have)} / ${g.n}`; b.classList.toggle('done', g.have >= g.n); } else if (b) b.querySelector('b').textContent = Math.max(0, sim.left) + ' left'; });
  const key = sim.next + setNow(); if (key !== shown) { shown = key; Balls.icon($('next'), setNow(), sim.next); $('chip-next').title = Balls.nameOf(setNow(), sim.next); }
  for (const k of 'swz') { const b = $('h-' + k); b.querySelector('b').textContent = save.help[k]; b.classList.toggle('none', !save.help[k]); b.classList.toggle('on', k === 'z' && picking >= 0); }
}
function help(k) {
  if (!run.helpers || sim.state || paused || show) return; if (!save.help[k]) return GS.toast('None left. Chains of 4 and won levels bring new helpers.');
  if (k === 'z') { if (picking >= 0) { picking = -1; hud(); return; } if (!sim.bodies.length) return GS.toast('The glass is empty.'); picking = sim.bodies[sim.bodies.length - 1].id; tip('Tap the ball you want to pop', 'With keys: arrows choose, Enter pops.'); hud(); return; }
  if (sim.act(k)) { save.help[k]--; dirty = true; hud(); }
}
function popPicked() { if (sim.act('z', picking)) { save.help.z--; dirty = true; } picking = -1; tip(''); hud(); }
let tipT; function tip(big, small = '') { clearTimeout(tipT); const t = $('tip'); t.classList.toggle('show', !!big); if (!big) return; t.replaceChildren(el('b', { textContent: big }), small ? el('span', { textContent: small }) : ''); GS.say(big + '. ' + small); tipT = setTimeout(() => t.classList.remove('show'), 6500); }

/* ---------- the end of a game ---------- */
function finish() {
  run.done = true; const m = run.mode, won = m === 'duel' ? duel.won === 0 : sim.state === 'won'; tip(''); picking = -1; if (tape.length && !duel) { const from = tape.find(t => t[0] >= sim.n - 120 * 7) || tape[tape.length - 1]; run.film = { snap: from[1], log: sim.log.filter(l => l[0] >= from[0]), end: sim.n }; }
  save.st.games++; dirty = true; run.result = UI.record(won);
  if (m === 'classic') { const isNew = was > 0 && sim.score > was, best = GS.best('mergedrop', sim.score).best; GS.store.set('mergedrop-state', null); save.last.push(sim.score); save.last = save.last.slice(-20); GS.sfx('lose'); if (isNew) GS.confetti(); keep(); return UI.over(sim, best, isNew); }
  keep(); setTimeout(() => { if (run.done) UI.end(won); }, m === 'level' && won ? 150 : 650); if (won) GS.confetti(); else GS.sfx(m === 'daily' && sim.state === 'out' ? 'level' : 'lose');
}
function replay() { if (!run.film) return; hideCard(); eyes[0].clear(); show = { sim: Sim.load(run.film.snap), log: run.film.log, end: run.film.end, i: 0 }; acc = 0; GS.say('Replay of the last seconds'); }
function endShow() { show = null; $('overlay').classList.add('show'); }
function hideCard() { $('overlay').classList.remove('show'); }
GS.shareText = () => run && run.mode === 'classic' && sim.state ? `🪐 I scored ${sim.score.toLocaleString('en')} in Merge Drop. Can you beat it?` : null;

/* ---------- input: move to aim, tap or let go to drop ---------- */
const spot = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * wide, (e.clientY - r.top) / r.height * H]; };
const side = x => duel && !brain ? (x > 440 ? 1 : 0) : 0;
function aimAt(e) { const [x] = spot(e), p = side(x); aims[p] = Math.max(0, Math.min(W, p ? x - 460 : x)); return p; }
function drop(p = 0) { if (!sim || paused || show || run.done) return; const ok = duel ? duel.act(p, 'd', aims[p]) : sim.act('d', aims[0]); if (ok && run.mode === 'level' && sim.dropped === 3) tip(''); return ok; }
cv.addEventListener('pointermove', e => { if (picking < 0) aimAt(e); });
cv.addEventListener('pointerdown', e => { if (show) return endShow(); if (picking >= 0) return; const p = aimAt(e); if (e.pointerType === 'mouse' && !e.button) drop(p); });
cv.addEventListener('pointerup', e => { if (picking >= 0) { const [x, y] = spot(e), b = sim.bodies.reduce((m, o) => { const d = Math.hypot(o.x - x, o.y - y) - o.r; return d < (m ? m[1] : 16) ? [o, d] : m; }, null); if (b) { picking = b[0].id; popPicked(); } return; } if (e.pointerType !== 'mouse') drop(aimAt(e)); });
const held = new Map(), SIDE = { ArrowLeft: [0, -1], ArrowRight: [0, 1], KeyA: [0, -1], KeyD: [0, 1] };
function keys(dt) { for (const [k, t] of held) { let [p, d] = SIDE[k]; if (duel && !brain) p = k.startsWith('Arrow') ? 1 : 0; const n = t + dt; held.set(k, n); aims[p] = Math.max(MD.WALL, Math.min(W - MD.WALL, aims[p] + d * dt * Math.min(520, 130 + n * 900))); } }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || document.body.dataset.view !== 'play' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const card = $('overlay').classList.contains('show'), key = e.target.closest && e.target.closest('button, a');
  if (show && (e.code === 'Escape' || e.code === 'Space')) { e.preventDefault(); return endShow(); }
  if ((e.code === 'KeyP' || (e.code === 'Escape' && picking < 0)) && !e.repeat) { if (paused) UI.resume(); else if (!card) UI.pause(); return; } if (card || paused) return;
  if (picking >= 0) { const B = sim.bodies, i = B.findIndex(b => b.id === picking); if (e.code.startsWith('Arrow')) { e.preventDefault(); const order = B.slice().sort((a, b) => a.x - b.x || a.y - b.y), k = order.indexOf(B[i]), n = order[(k + (e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : -1) + order.length) % order.length]; picking = n.id; GS.say(Balls.nameOf(setNow(), n.k ? 19 + n.k : n.t)); } else if (e.code === 'Escape') { picking = -1; tip(''); hud(); } else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); popPicked(); } return; }
  if (SIDE[e.code]) { if (!held.has(e.code)) { held.set(e.code, 0); const two = duel && !brain, p = two && e.code.startsWith('Arrow') ? 1 : 0; aims[p] = Math.max(MD.WALL, Math.min(W - MD.WALL, aims[p] + SIDE[e.code][1] * 7)); } e.preventDefault(); }
  if (e.repeat) return; if (e.code === 'ArrowDown') { e.preventDefault(); drop(duel && !brain ? 1 : 0); } else if (e.code === 'KeyS') drop(0); else if (e.code === 'Space' && !key) { e.preventDefault(); drop(0); }
  if (e.code === 'Digit1') help('s'); if (e.code === 'Digit2') help('w'); if (e.code === 'Digit3') help('z');
});
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
GS.onAway(() => { held.clear(); if (duel && !run.done) UI.pause(); });
