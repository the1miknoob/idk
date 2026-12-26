'use strict';
// Pause, settings, the end of a match with its numbers, replays, records and the list of units
{
const OF = globalThis.OF, { T, I, TPS } = OF, G = OF.G, el = OF.el, set = OF.set, M = OF.Menu, { card, btn, add, key, seg, tick, label, focus, clock, get, put, home } = M, over = document.getElementById('overlay');
const SIDE = OF.SIDES, LV = OF.LEVELS;

// ---- pause and settings
// ✏️ EDIT: the speeds of the game
const SPEEDS = [[.7, 'Calm'], [1, 'Normal'], [1.4, 'Fast']];
M.pause = () => {
  const c = card('', 'Paused', () => G.pause(false)), s = G.sim, h = OF.MODES[s.cfg.mode] && s.cfg.mode === 'mission' ? OF.MODES.mission.hud(s) : null; c.querySelector('.head .icon-btn').remove(); if (h && h.list.length) { const l = el('ul', 'want'); for (const o of h.list) add(l, add(el('li', o.ok ? 'got' : ''), el('i', '', o.ok ? '✓' : '▶'), el('span', '', o.t))); c.append(l); }
  const go = btn('btn gold play', '▶ Go on', () => G.pause(false)); c.append(go, seg('Speed', SPEEDS, set.speed, v => { set.speed = v; OF.saveSet(); })); add(c, add(el('div', 'row'), btn('btn', '❓ Controls', () => controls(M.pause)), btn('btn', '⚙ Settings', () => settings(M.pause)), !G.watch && btn('btn', '↻ Start again', () => { const q = M.state(); M.start(q.cfg, q.info); }), btn('btn', '🏠 Menu', home)), G.watch ? null : el('p', 'hint', 'Your match is saved. You can go on another time.')); focus(go);
};
function settings(back) {
  const c = card('', 'Settings', back), save = (k, v) => { set[k] = v; OF.saveSet(); }; c.append(label('Speed of the game', seg('Speed', SPEEDS, set.speed, v => save('speed', v))), tick('Tips while you play', set.hints, v => save('hints', v)), tick('Repair buildings by themselves', set.fix, v => save('fix', v)), tick('Music', set.music, v => save('music', v)), tick('Move the map at the edge', set.edge, v => save('edge', v), 'With a mouse: push it to the edge of the screen')); focus(c.querySelector('.seg .on'));
}
const HELP = { mouse: [['Choose units', 'Click one, or drag a box around many'], ['All of a kind', 'Double-click one of them'], ['Send them', 'Right-click a place or an enemy'], ['Move the map', 'Arrow keys, or hold the right button and pull'], ['Zoom', 'Mouse wheel'], ['All fighters', 'E'], ['Build, troops, vehicles, aircraft, powers', 'B T V G C'], ['Run, hold, stop', 'R H X'], ['Save a group, call it', 'Shift + 1, then 1'], ['Your base, the last alarm', 'F and L'], ['Pause', 'Space']], touch: [['Choose units', 'Tap one. Hold and pull for a box'], ['All fighters', 'The crossed swords'], ['Send them', 'Tap a place or an enemy'], ['Move the map', 'Pull with one finger'], ['Zoom', 'Two fingers'], ['Look somewhere else', 'Tap the small map'], ['What is this?', 'Hold a button to read about it'], ['Meeting point', 'Tap a factory, then a place'], ['Take one back', 'Hold the button of a unit you ordered']] };
function controls(back) { const c = card('', 'Controls', back), d = el('dl', 'ctl'); for (const [a, b] of HELP[G.touch ? 'touch' : 'mouse']) d.append(el('dt', '', a), el('dd', '', b)); c.append(d); focus(c.querySelector('button')); }

// ---- who beats whom
const PALS = { bullet: 'troops', shell: 'vehicles' };
function units(side, back = home) {
  const c = card('wide', 'Units', back), g = el('div', 'units'); c.append(add(el('div', 'row'), seg('Side', [[0, 'Anvil'], [1, 'Prism']], side, v => units(v, back)), el('p', 'hint', SIDE[side].line)));
  const draw = (keys, t) => { const l = el('div', 'units'); for (const k of keys) { const u = T[I[k]], b = el('div', 'u'), x = el('div'), good = OF.goodAt(u); add(x, el('b', '', u.name), el('p', '', u.line)); const f = el('p', 'fact'); add(f, el('span', '', '💰 ' + u.cost), good.length ? el('span', 'good', '⚔ ' + good.join(', ')) : null, u.w ? el('span', '', '🎯 ' + u.w.reach) : null, u.needs ? el('span', '', '🔒 ' + T[I[u.needs + side]].name) : null); x.append(f); b.append(OF.icon(k, 0, 120), x); l.append(b); } c.append(label(t, l)); };
  const by = at => OF.UNITS.filter(k => T[I[k]].side === side && T[I[k]].at === at); draw(by('barracks'), T[I['barracks' + side]].name); draw(by('factory'), T[I['factory' + side]].name); draw(by('airfield'), T[I['airfield' + side]].name); draw(OF.HOUSES.map(k => k + side), 'Buildings'); focus(c.querySelector('.seg .on'));
}

// ---- records
const EMPTY = { n: 0, w: 0, secs: 0, made: 0, kills: 0, razed: 0, dug: 0, by: {}, lv: {} };
function records() {
  const r = get('rec', EMPTY), c = card('', 'Records', home), d = el('dl', 'nums'), best = Object.entries(r.by || {}).filter(([k]) => I[k] !== undefined && !T[I[k]].load).sort((a, b) => b[1] - a[1])[0], num = n => Math.round(n || 0).toLocaleString('en'), put2 = (a, b) => d.append(add(el('div'), el('dt', '', a), el('dd', '', b)));
  put2('Matches', num(r.n)); put2('Won', num(r.w)); put2('Time played', r.secs > 3600 ? (r.secs / 3600).toFixed(1) + ' h' : Math.round(r.secs / 60) + ' min'); put2('Best wave', num(GS.best('orefront-wave'))); put2('Units made', num(r.made)); put2('Enemies beaten', num(r.kills)); put2('Buildings destroyed', num(r.razed)); put2('Ore dug', num(r.dug)); if (best) put2('Your favorite', T[I[best[0]]].name + ' × ' + num(best[1])); c.append(d);
  const l = el('ul', 'want'); LV.forEach((q, i) => add(l, add(el('li', r.lv[i] ? 'got' : ''), el('i', '', r.lv[i] ? '🏆' : '🔒'), el('span', '', 'Beat the computer on ' + q.name.toLowerCase() + (r.lv[i] ? ' (' + r.lv[i] + ' ×)' : ''))))); c.append(label('Trophies', l)); focus(c.querySelector('button'));
}

// ---- the end of a match
const KEEP = 'orefront-last';
function chart(s) {   // how strong everybody was, from start to end
  const c = el('canvas', 'chart'), W = 640, H = 200, g = (c.width = W, c.height = H, c.getContext('2d')), css = getComputedStyle(document.documentElement), pl = s.P.filter(P => P.hist.length), n = Math.max(2, ...pl.map(P => P.hist.length)), top = Math.max(1000, ...pl.map(P => Math.max(...P.hist))) * 1.08, X = i => 10 + i / (n - 1) * (W - 20), Y = v => H - 30 - v / top * (H - 44);
  g.strokeStyle = css.getPropertyValue('--border'); g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, Y(top * k / 3.3)); g.lineTo(W, Y(top * k / 3.3)); g.stroke(); } g.lineJoin = 'round'; s.P.forEach((P, p) => { if (P.hist.length < 2) return; g.strokeStyle = OF.TEAM[p % 4]; g.lineWidth = p ? 5 : 8; g.beginPath(); P.hist.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke(); });
  g.fillStyle = css.getPropertyValue('--muted'); g.font = '600 20px Rubik, sans-serif'; g.fillText('0:00', 8, H - 6); g.textAlign = 'right'; g.fillText(clock(s.tick / TPS), W - 8, H - 6); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'How strong the armies were over time'); return c;
}
function table(s) { const t = el('table', 'score'), head = el('tr'), who = (P, p) => P.human ? 'You' : P.name || SIDE[P.side].name; head.append(el('th', '')); s.P.forEach((P, p) => { const h = el('th', '', who(P, p)); h.style.setProperty('--c', OF.TEAM[p % 4]); head.append(h); }); t.append(head); for (const [name, f] of [['Units made', q => q.made], ['Units lost', q => q.lost], ['Enemies beaten', q => q.kills], ['Ore dug', q => Math.round(q.dug)]]) { const r = el('tr'); r.append(el('th', '', name)); s.P.forEach(P => r.append(el('td', '', Number(f(P.st) || 0).toLocaleString('en')))); t.append(r); } return t; }
// ✏️ EDIT: one of these is shown after a lost match
const ADVICE = ['More trucks mean more ore. Four or five are a good start.', 'Units on a hill shoot further and hit harder.', 'Rockets beat tanks, squads beat rockets, tanks beat trucks.', 'Damaged units? Bring them home, buildings near them help.', 'Do not let ore pile up. Spend it on units.', 'A few gun towers at the entrance stop most early attacks.', 'Attack with many units at once, never one by one.'];
let shown = null;
M.ended = r => {
  const q = M.state(), s = r.sim, info = q.info || {}, cfg = q.cfg; if (r.watch) return watched(r);
  const tape = { cfg, tape: s.log.slice(), ticks: s.tick, info }, rec = get('rec', EMPTY), st = s.P[0].st; rec.n++; if (r.won) rec.w++; rec.secs += r.secs; rec.made += st.made; rec.kills += st.kills; rec.razed += st.razed; rec.dug += st.dug; rec.by = rec.by || {}; for (const k in st.by) rec.by[k] = (rec.by[k] || 0) + st.by[k]; if (r.won && info.kind === 'quick' && info.teams !== 'team') { rec.lv = rec.lv || {}; rec.lv[info.lv] = (rec.lv[info.lv] || 0) + 1; } put('rec', rec); try { localStorage.removeItem('orefront-save'); } catch (e) {}
  shown = { r, tape }; GS.shareText = null; const o = { won: r.won, secs: r.secs, s }; if (info.kind === 'mission') { const m = OF.MISSIONS.find(m => m.id === info.id); if (r.won) { const D = M.wins(), a = D[m.id] || { s: 0, t: 0 }; o.stars = OF.stars(s, m); D[m.id] = { s: Math.max(a.s, o.stars), t: a.t ? Math.min(a.t, Math.round(r.secs)) : Math.round(r.secs) }; put('done', D); GS.result('orefront-miss', Object.keys(D).length); } }
  if (info.kind === 'waves') { o.wave = Math.max(0, s.ms.n); o.best = GS.best('orefront-wave', o.wave); GS.shareText = () => 'I held out until wave ' + o.wave + ' in Orefront'; } if (info.kind === 'daily' && r.won) { const d = get('daily', {}); if (d.day !== info.day || r.secs < d.secs) put('daily', { day: info.day, secs: Math.round(r.secs) }); } if (r.won) { GS.result('orefront-won', rec.w); OF.snd('win'); if (!GS.calm()) GS.confetti(); } else OF.snd(info.kind === 'waves' ? 'win' : 'lose');
  shown.o = o; endCard();
};
function endCard() {
  const { r, o, tape } = shown, info = tape.info, s = r.sim, wave = info.kind === 'waves', c = card('end-card', wave ? 'You held out until' : r.won ? 'You won!' : 'Not this time', null), row = el('div', 'row'); let go; const again = () => M.start(tape.cfg, info), i = OF.MISSIONS.findIndex(m => m.id === info.id), next = OF.MISSIONS[i + 1];
  if (wave) { c.append(el('div', 'big', 'Wave ' + o.wave)); if (o.best && o.best.isNew) c.append(el('div', 'new-best', '🏆 New best')); } if (o.stars) c.append(M.starRow(o.stars, true));
  const why = s.over.why; c.append(el('p', '', info.kind === 'mission' ? r.won ? OF.MISSIONS[i].name + ' in ' + clock(r.secs) : why || 'Your base is gone.' : wave ? 'In ' + clock(r.secs) : r.won ? 'In ' + clock(r.secs) : 'After ' + clock(r.secs))); if (!r.won && !wave) c.append(el('p', 'hint', '💡 ' + ADVICE[Math.floor(OF.hash(s.tick, 3, 9) * ADVICE.length)]));
  if (s.P.length > 1 && s.P[0].hist.length > 5) c.append(chart(s), table(s)); else if (s.P.length > 1) c.append(table(s));
  if (info.kind === 'mission' && r.won) { go = next ? btn('btn gold', '▶ Next mission', () => { home(); M.brief(next.id); }) : btn('btn gold', '🏆 The end. Thank you!', () => { home(); M.missions(); }); row.append(go, btn('btn', '↻ Again', again)); } else { go = btn('btn gold', '↻ Try again', again); if (r.won || wave) go.textContent = '↻ Play again'; row.append(go); if (info.kind === 'mission' && !r.won && info.hard > 0) row.append(btn('btn', '🙂 Relaxed', () => M.start(OF.missionCfg(info.id, 0), { ...info, hard: 0 }))); }
  if (info.kind === 'quick' || info.kind === 'waves') row.append(btn('btn', '⚙ Change', () => { home(); M.setup(info.kind); })); row.append(btn('btn', '🎥 Replay', replay), btn('btn', '🏠 Menu', home)); c.append(row); GS.say((r.won ? 'You won' : 'The match is over') + ' after ' + clock(r.secs)); if (!wave) focus(go);   // (after a survival match the shared card adds its button for a friend and sets the focus)
}
function replay() { const t = shown.tape; G.start(t.cfg, { tape: t.tape, ticks: t.ticks, info: t.info, done: () => { G.live = true; endCard(); } }); GS.say('Replay started'); }
function watched(r) { const s = r.sim, w = s.over.team, l = s.P.filter(P => P.team === w).map(P => P.name || SIDE[P.side].name), c = card('end-card', (l.join(' and ') || 'Nobody') + ' won', null); c.append(el('p', '', 'In ' + clock(r.secs)), chart(s), table(s)); const q = M.state(), go = btn('btn gold', '↻ Watch another', () => M.start({ ...q.cfg, seed: 1 + Math.floor(Math.random() * 1e6) }, q.info)); c.append(add(el('div', 'row'), go, btn('btn', '🏠 Menu', home))); focus(go); }

Object.assign(M, { settings, controls, units, records, replay, chart, table });
addEventListener('keydown', e => { if (!over.classList.contains('show') || e.altKey || e.ctrlKey || e.metaKey) return; const back = M.esc(); if (e.key === 'Escape' && back) { e.preventDefault(); e.stopPropagation(); back(); } else if (G.paused && G.live && !G.over && (e.key === 'p' || (e.key === ' ' && !e.target.closest('button,input,a')))) { e.preventDefault(); G.pause(false); } });
}
