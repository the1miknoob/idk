'use strict';
/* Night Swarm, part 7: menus, cards, keys and fingers, sound, saving. */
const G = NS.G, V = NS.V, $ = id => document.getElementById(id), { HEROES, ARMS, HELPERS, FOES, BOSSES, MAPS, STEPS, SHOP, TWISTS } = NS;
const cv = $('c'), fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, short = n => n < 1000 ? Math.round(n) : n < 1e6 ? (n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'k' : (n / 1e6).toFixed(1) + 'M', arm = id => ARMS.find(a => a.id === id), helper = id => HELPERS.find(h => h.id === id);

// ======================= What the page keeps =======================
const num = (v, d = 0) => typeof v === 'number' && isFinite(v) && v >= 0 ? v : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const D = (() => {
  const s = obj(GS.store.get('swarm-save', {})), pick = (o, list) => Object.fromEntries(list.filter(k => num(obj(o)[k]) > 0).map(k => [k, Math.floor(num(o[k]))])), st = obj(s.stat), seen = obj(s.seen), d = { v: 1, coins: Math.floor(num(s.coins)), shop: {}, heroes: ['lumi', 'bram', 'zip'], maps: {}, seen: {}, stat: {}, map: MAPS[s.map] ? s.map : 0, step: STEPS[s.step] ? s.step : 0, hero2: HEROES[s.hero2] ? s.hero2 : 1, daily: obj(s.daily), night: s.night && typeof s.night === 'object' ? s.night : null, nums: s.nums !== false };
  for (const it of SHOP) if (num(obj(s.shop)[it[0]])) d.shop[it[0]] = Math.min(it[4], Math.floor(s.shop[it[0]])); for (const h of HEROES) if (Array.isArray(s.heroes) && s.heroes.includes(h.id) && !d.heroes.includes(h.id)) d.heroes.push(h.id);
  for (const m of MAPS) { const o = obj(obj(s.maps)[m.id]); d.maps[m.id] = { best: num(o.best), won: typeof o.won === 'number' && o.won >= 0 && o.won < 8 ? Math.floor(o.won) : -1 }; }
  d.seen = { arms: pick(seen.arms, ARMS.map(a => a.id)), evos: pick(seen.evos, ARMS.map(a => a.id)), helps: pick(seen.helps, HELPERS.map(a => a.id)), foes: pick(seen.foes, FOES.map(a => a.id)), bosses: pick(seen.bosses, BOSSES.map(a => a.id)) };
  for (const k of ['games', 'time', 'kills', 'jobs', 'wins', 'level', 'evos']) d.stat[k] = num(st[k]); return d;
})();
const save = () => GS.store.set('swarm-save', D), oldBest = () => num(GS.best('nightswarm')) || 0;
let heroIdx = GS.store.get('swarm-hero', 0); if (!HEROES[heroIdx] || !D.heroes.includes(HEROES[heroIdx].id)) heroIdx = 0; if (!D.heroes.includes(HEROES[D.hero2].id)) D.hero2 = 1;
D.maps.grave.best = Math.max(D.maps.grave.best, Math.min(600, oldBest()));   // (nights from before there were maps count for the first one)
const mapOpen = i => i === 0 || D.maps[MAPS[i - 1].id].best >= 240 || D.maps[MAPS[i].id].best > 0, stepOpen = (m, s) => s === 0 || D.maps[MAPS[m].id].won >= s - 1;
const have = { kills: () => D.stat.kills, time: () => Math.max(oldBest(), ...MAPS.map(m => D.maps[m.id].best)), jobs: () => D.stat.jobs, boss: () => Object.values(D.seen.bosses).reduce((a, b) => a + b, 0), games: () => D.stat.games, level: () => D.stat.level, maps: () => MAPS.filter(m => D.maps[m.id].best > 0).length, wins: () => D.stat.wins };
const needText = ([k, n]) => ({ kills: `Pop ${n} enemies`, time: `Last ${fmt(n)} in one night`, jobs: `Do ${n} small jobs`, boss: n > 1 ? `Beat ${n} bosses` : 'Beat a boss', games: `Play ${n} nights`, level: `Reach level ${n}`, maps: `Play on ${n} maps`, wins: 'See the sun come up' })[k];
const armOpen = a => !a.need || have[a.need[0]]() >= a.need[1], known = () => ARMS.filter(armOpen).map(a => a.id);
if (!mapOpen(D.map)) D.map = 0; if (!stepOpen(D.map, D.step)) D.step = 0;

// ======================= Sound: soft and deep, and it grows with the swarm =======================
const NOTE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5], lastS = {}; let ac = null, hum = null, combo = 0, comboT = 0, beatT = 0, beatN = 0;
const often = (k, s) => { const t = performance.now() / 1000; if (t - (lastS[k] || 0) < s) return true; lastS[k] = t; return false; }, T = (...a) => GS.tone(...a);
function humSet(level) {   // level 0 to 1: how full the screen is
  const on = !GS.muted && state === 'play'; if (!hum) { if (!on || !touched) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 140; g.gain.value = 0; for (const [q, t] of [[55, 'triangle'], [55.4, 'sawtooth'], [82.5, 'triangle']]) { const o = ac.createOscillator(); o.type = t; o.frequency.value = q; o.connect(f); o.start(); } f.connect(g); g.connect(ac.destination); hum = { f, g }; } catch (e) { hum = { f: null }; } }
  if (!hum.f) return; const t = ac.currentTime; hum.g.gain.setTargetAtTime(on ? .018 + level * .05 : 0, t, on ? .8 : .12); hum.f.frequency.setTargetAtTime(130 + level * 420, t, 1); if (on && ac.state === 'suspended') ac.resume();
}
function music(dt) { const lv = Math.min(1, G.nE / 380), boss = G.bosses.length > 0; if (!often('hum', .4)) humSet(lv); if ((beatT -= dt) > 0) return; beatT = boss ? .4 : .82 - lv * .34; beatN++; T(72, .16, 'sine', .07 + lv * .05, 0, 40); if (beatN % 2 === 0) { const c = [[0, 3, 5], [1, 4, 6], [2, 5, 8], [0, 4, 7]][(beatN >> 3) % 4]; T(NOTE[c[(beatN >> 1) % 3]] / (boss ? 2 : 1), .5, 'sine', .022); } }
const HEAR = {
  pop() { if (!often('pop', .05)) T(200 + Math.random() * 160, .06, 'triangle', G.nE > 200 ? .022 : .035, 0, 110); }, take(x, y, k) { if (k === 1) { if (often('light', .045)) return; const t = performance.now(); combo = t - comboT < 700 ? Math.min(11, combo + .34) : 0; comboT = t; T(NOTE[Math.floor(combo)] * 2, .07, 'sine', .035); } else if (k === 2) { if (!often('coin', .05)) { T(988, .05, 'square', .018); T(1319, .1, 'square', .018, .05); } } else if (k !== 7) { [392, 523, 784].forEach((f, i) => T(f, .12, 'sine', .09, i * .05)); if (k === 5) T(90, .5, 'sawtooth', .08, 0, 30); } },
  ouch() { T(170, .2, 'sawtooth', .09, 0, 60); GS.buzz(30); }, boom() { if (!often('boom', .09)) T(105, .18, 'triangle', .06, 0, 42); }, bolt() { if (!often('bolt', .12)) T(1300, .08, 'sawtooth', .014, 0, 260); }, nova() { T(900, .3, 'sine', .04, 0, 300); }, hammer() { if (!often('ham', .1)) T(120, .16, 'square', .05, 0, 50); }, line() { if (!often('line', .1)) T(700, .14, 'sawtooth', .022, 0, 90); }, slam() { if (!often('slam', .12)) T(80, .3, 'sawtooth', .09, 0, 30); }, rush() { T(180, .6, 'sawtooth', .05, 0, 90); T(620, .3, 'triangle', .05); }, crate() { T(300, .08, 'square', .06, 0, 120); T(660, .12, 'sine', .08, .06); }, wrap() { T(500, .16, 'sine', .1, 0, 900); }, lamp() { T(660, .2, 'sine', .1); }, zap() { if (!often('zap', .16)) T(1500, .03, 'square', .008); }, beat(x, y, r, big) { T(big ? 70 : 100, .14, 'sine', big ? .13 : .06, 0, 40); },
  boss(x, y, i) { [98, 93, 87].forEach((f, k) => T(f, .5, 'sawtooth', .09, k * .28, f * .8)); tell(`👑 ${BOSSES[i].name}. ${BOSSES[i].tip}`, 6); }, bossdown(x, y, i) { GS.sfx('win'); tell(`👑 ${BOSSES[i].name} is beaten!`, 4); }, chiefin() { T(147, .3, 'square', .05, 0, 110); tell('⚠️ A chief! It carries a present.'); }, wave(x, y, k) { tell(['⚠️ They close in from all sides!', '⚠️ Here comes a stream of them!', '⚠️ They come from two sides!'][k]); T(196, .2, 'square', .04); T(147, .3, 'square', .04, .18); },
  job(x, y, k) { GS.sfx('point'); tell(k === 9 ? '🎁 A birthday present for you!' : ['📡 Small job: stand by the radio tower. Follow the green arrow.', '💡 Small job: light three lamps. Follow the green arrows.', '🔋 Small job: collect five batteries.', '🧲 Small job: catch the thief before it gets away!'][k], 5); }, jobdone() { GS.sfx('level'); tell('✅ Job done! Here is your present.'); }, jobgone() { tell('⏳ Too late. The next job will come.'); }, lane(x, y, car) { if (!car) { T(90, 1.2, 'sawtooth', .04, .4, 150); tell('⚠️ A plane is landing. Get off the red line!'); } else T(440, .16, 'square', .02); },
  rule() { tell({ fog: '🌫️ Fog! Light is worth double now.', tide: `🌊 The tide pushes ${['right', 'down', 'left', 'up'][Math.round(G.tideA / (Math.PI / 2)) % 4]}!`, pulse: '☢️ A wave is coming. Find the gap!' }[G.map.rule] || ''); }, spot(x, y, k) { GS.sfx('level'); tell(['🔥 Double damage for 20 seconds!', '💧 That feels much better.', '🔔 The bell calls three chiefs!', '🧲 All the light flies to you!'][k]); }, candle() { GS.sfx('win'); tell('🔥 You get up again!'); }, down() { GS.sfx('lose'); if (G.pl.length > 1 && !G.over) tell('🤝 Stand next to your friend to help them up.', 5); }, dawn() { GS.sfx('win'); },
};
V.hear = (k, ...a) => { if (!demo && HEAR[k]) HEAR[k](...a); };

// ======================= A night: start, pause, end =======================
let state = 'menu', demo = false, waiting = false, daily = '', acc = 0, last = 0, counted = {}, slow = 0, touched = false, cardsAt = 0, banMode = false, byKeys = false, tellT = 0, tips = {};
const overlay = $('overlay'), card = $('card'), show = (html, cls = '') => { card.className = 'card wide ' + cls; card.innerHTML = html; overlay.classList.add('show'); overlay.scrollTop = 0; };
function tell(text, sec = 3) { if (!text || demo) return; $('banner').textContent = text; $('banner').hidden = false; tellT = sec; GS.say(text); }
function begin(o = {}) {
  const two = !!o.two, day = o.day ? today() : null; demo = V.demo = false; V.size(cv, two ? 2 : 1); daily = day ? day.id : ''; counted = { by: [], boss: {} };
  if (o.night) { if (!NS.unpack(o.night, { perm: o.night.day ? {} : D.shop, hw: V.hw, hh: V.hh })) { D.night = null; save(); return menu(); } daily = typeof o.night.day === 'string' ? o.night.day : ''; if (G.pl.length > 1) { V.size(cv, 2); } }
  else { if (D.night) D.coins += Math.round(num(D.night.coins)); NS.start(day ? { ...day, heroes: [day.hero], perm: {}, hw: V.hw, hh: V.hh } : { seed: Math.random() * 2 ** 31 | 0, map: D.map, step: D.step, heroes: two ? [heroIdx, D.hero2] : [heroIdx], perm: D.shop, hw: V.hw, hh: V.hh, known: known() }); GS.played('nightswarm'); }
  D.night = null; save(); V.nums = D.nums; V.clear(); state = 'play'; waiting = true; acc = 0; tips = {}; tellT = 0; joys.length = 0; V.joys = joys; for (const k in keys) keys[k] = false; $('banner').hidden = true; overlay.classList.remove('show'); $('hud').hidden = false; hudKey = ''; hud(true); cv.focus({ preventScroll: true });
}
function count(won) {   // adds what this night brought (only what's new since the last time, because you can go on after sunrise)
  const c = counted, news = [], before = { a: known(), m: MAPS.map((_, i) => mapOpen(i)) }, more = (k, v) => { const d = v - (c[k] || 0); c[k] = v; return d; }, m = D.maps[G.map.id], s = D.stat;
  s.games += more('games', 1); s.time += more('time', Math.round(G.t)); s.kills += more('kills', G.kills); s.jobs += more('jobs', G.jobs); s.evos += more('evos', G.evos); s.wins += more('wins', won || G.endless ? 1 : 0); s.level = Math.max(s.level, G.lvl); D.coins += more('coins', Math.round(G.coins));
  FOES.forEach((f, i) => { const d = G.by[i] - (c.by[i] || 0); c.by[i] = G.by[i]; if (d > 0) D.seen.foes[f.id] = (D.seen.foes[f.id] || 0) + d; }); for (const b in G.bossBy) { const d = G.bossBy[b] - (c.boss[b] || 0); c.boss[b] = G.bossBy[b]; D.seen.bosses[b] = (D.seen.bosses[b] || 0) + d; }
  for (const P of G.pl) { for (const w of P.arms) { D.seen.arms[w.def.id] = Math.max(D.seen.arms[w.def.id] || 0, w.lv); if (w.evo) D.seen.evos[w.def.id] = 1; } for (const h in P.helps) D.seen.helps[h] = Math.max(D.seen.helps[h] || 0, P.helps[h]); }
  m.best = Math.max(m.best, Math.floor(G.t)); if ((won || G.endless) && !daily && G.stepI > m.won) { m.won = G.stepI; if (STEPS[G.stepI + 1]) news.push(`🌙 ${G.map.name}: ${STEPS[G.stepI + 1].name}`); } if (daily) { const d = D.daily.d === daily ? D.daily : { d: daily, t: 0, k: 0 }; if (G.t > d.t || (Math.floor(G.t) === Math.floor(d.t) && G.kills > d.k)) { d.t = Math.floor(G.t); d.k = G.kills; } D.daily = d; }
  for (const a of ARMS) if (armOpen(a) && !before.a.includes(a.id)) news.push(`${a.icon} ${a.name}, a new weapon`); MAPS.forEach((q, i) => { if (mapOpen(i) && !before.m[i]) news.push(`${q.icon} ${q.name}, a new map`); }); save(); return news;
}
const secs = () => Math.floor(G.endless ? G.t : Math.min(G.t, NS.DAWN));
function gameOver(won, quit) {
  if (state === 'over') return; const sec = secs(), res = G.pl.length > 1 ? { best: oldBest() } : GS.best('nightswarm', sec), news = count(won); state = 'over'; humSet(0); D.night = null; save(); GS.result('swarm-popped', G.kills); GS.result('swarm-evo', G.evos); GS.result('swarm-jobs', G.jobs); if (won) GS.result('swarm-dawn', 1);
  $('best').textContent = fmt(res.best || oldBest()); $('banner').hidden = true; if (won) { GS.sfx('win'); GS.confetti(150); } else if (!quit) GS.sfx('lose');
  const P = G.pl[0], who = G.pl.map(p => p.hero.name).join(' and '), all = G.pl.flatMap(p => p.arms).filter(w => w.done > 0).sort((a, b) => b.done - a.done), sum = all.reduce((s, w) => s + w.done, 0) || 1, top = all[0] ? all[0].done : 1;
  show(`<h2>${won ? '🌅 You made it to sunrise!' : quit ? '🌙 You left the night early' : G.endless ? '🌙 What a long night!' : '💤 The swarm got you'}</h2><div class="big">${fmt(sec)}</div>
    <p>${won ? `${who} saw the sun come up.` : quit ? `${who} got away safely.` : `Last hit: <b>${P.by || 'the swarm'}</b>.`} ${res.isNew ? '' : `Best: ${fmt(res.best || 0)}`}</p>${res.isNew ? '<div class="new-best">🏆 New best time!</div>' : ''}
    <div class="stats-grid"><div><b>${G.kills}</b><small>Popped</small></div><div><b>${G.lvl}</b><small>Level</small></div><div><b>+${Math.round(G.coins)}</b><small>Coins</small></div></div>
    <div class="row end"><button class="btn primary" id="again">${won ? '🌙 One more night' : '↻ One more night'}</button>${won ? '<button class="btn gold" id="stay">⏩ Stay up, no end</button>' : ''}<button class="btn" id="menu">Menu</button></div>${news.length ? `<ul class="news">${news.map(n => `<li>✨ ${n}</li>`).join('')}</ul>` : ''}
    ${all.length ? `<div class="chart" role="list" aria-label="What each weapon did">${all.slice(0, 8).map(w => `<div role="listitem"><span class="tile${w.evo ? ' gold' : ''}" style="--c:${w.def.color}">${w.def.icon}</span><span class="n">${w.evo ? w.def.evo : w.def.name}</span><span class="b"><i style="width:${Math.max(3, w.done / top * 100)}%;background:${w.def.color}"></i></span><b>${Math.round(w.done / sum * 100)}%</b></div>`).join('')}</div>` : ''}`, 'tall');
  const two = G.pl.length > 1, day = !!daily; $('again').onclick = () => begin({ two, day }); $('menu').onclick = menu; if (won) $('stay').onclick = () => { NS.stay(); state = 'play'; overlay.classList.remove('show'); tell('🌙 The night goes on. A boss comes every two minutes.', 5); };
}
GS.shareText = () => state === 'over' ? `🌙 I lasted ${fmt(secs())} in Night Swarm and popped ${G.kills} of them. Can you last longer?` : null;
GS.leaving(() => { if (demo || !['play', 'cards', 'pause'].includes(state) || G.over) return; if (G.pl.length < 2) GS.best('nightswarm', secs()); if (G.t > 20) { D.night = NS.pack(); D.night.day = daily; save(); } });   // (your time counts even if you leave halfway, and the night waits for you)
function togglePause() {
  if (state === 'play') { state = 'pause'; humSet(0); const P = G.pl[0]; show(`<h2>⏸ Paused</h2><p>${fmt(G.t)} · Level ${G.lvl} · ${G.kills} popped</p><div class="owned">${G.pl.map(P => P.arms.map(w => `<span class="tile${w.evo ? ' gold' : ''}" style="--c:${w.def.color}" role="img" aria-label="${w.evo ? w.def.evo : w.def.name}, step ${w.lv}">${w.def.icon}<small>${w.evo ? '★' : w.lv}</small></span>`).join('') + Object.keys(P.helps).map(h => `<span class="tile soft" role="img" aria-label="${helper(h).name}, step ${P.helps[h]}">${helper(h).icon}<small>${P.helps[h]}</small></span>`).join('')).join('')}</div><p class="small">${G.map.icon} ${G.map.name}: ${G.map.line}</p><label class="toggle"><input type="checkbox" id="nums" ${D.nums ? 'checked' : ''}> Show damage numbers</label><div class="row end"><button class="btn primary" id="resume">▶ Go on</button><button class="btn" id="quit">End the night</button></div>`); $('resume').onclick = togglePause; $('quit').onclick = () => gameOver(false, true); $('nums').onchange = e => { D.nums = V.nums = e.target.checked; save(); }; }
  else if (state === 'pause') { state = 'play'; overlay.classList.remove('show'); last = performance.now(); }
}
GS.onAway(() => { if (state === 'play') togglePause(); });

// ======================= Cards at a new level, and presents =======================
const WORDS = { d: v => `${v}% more damage`, c: v => `${v}% faster`, r: v => `${v}% bigger`, t: v => `Lasts ${v}% longer`, p: v => `Goes through ${v} more`, v: v => `${v}% longer chain` };
const stepText = (a, lv) => a.steps[lv - 2].split(',').map(q => q[0] === 'n' ? `${q.slice(1)} more ${a.unit}${q[1] === '1' ? '' : 's'}` : WORDS[q[0]](q.slice(1))).join(', ').replace(/^./, c => c.toUpperCase());
function face(c, P) {   // name, line and little picture of a card
  if (c.k === 'evo') { const a = arm(c.id); return { icon: a.icon, name: a.evo, line: a.evoWhat, tag: 'Evolve!', cls: 'evo', color: a.color }; }
  if (c.k === 'arm') { const a = arm(c.id), h = helper(a.with); return { icon: a.icon, name: a.name, line: c.lv > 1 ? stepText(a, c.lv) : a.what, tag: c.lv > 1 ? `Step ${c.lv}` : 'New weapon', cls: c.lv > 1 ? '' : 'fresh', color: a.color, hint: c.lv > 4 && P ? `At step 8 it evolves with ${h.icon} ${h.name}` : '' }; }
  if (c.k === 'help') { const h = helper(c.id), w = P && P.arms.find(q => q.def.with === c.id && !q.evo); return { icon: h.icon, name: h.name, line: h.what, tag: c.lv > 1 ? `Step ${c.lv}` : 'New helper', cls: 'help', hint: w ? `Helps ${w.def.icon} ${w.def.name} to evolve` : '' }; }
  return c.k === 'coins' ? { icon: '🪙', name: 'A few coins', line: '15 coins for the shop', tag: '', cls: 'help' } : { icon: '❤️', name: 'A snack', line: 'Heals 35', tag: '', cls: 'help' };
}
const tile = f => `<span class="tile ${f.cls === 'evo' ? 'gold' : f.cls === 'help' ? 'soft' : ''}" style="--c:${f.color || '#8892b0'}">${f.icon}</span>`;
function offer(again) {
  const o = G.offer; state = 'cards'; humSet(.1); if (!again) { banMode = false; cardsAt = performance.now(); }
  if (o.kind === 'present') { const f = o.got.map(c => face(c, o.P)); GS.sfx('level'); if (f.some(q => q.cls === 'evo')) evolved(f.find(q => q.cls === 'evo')); show(`<canvas class="gift" width="120" height="120" aria-hidden="true"></canvas><h2>A present!</h2><div class="choices got">${f.map(q => `<div class="choice big-key ${q.cls}">${tile(q)}<span><b>${q.name} <em>${q.tag}</em></b><small>${q.line}</small></span></div>`).join('')}</div><p>and ${Math.round(o.coins)} 🪙 coins</p><div class="row end"><button class="btn primary" id="nice">Nice!</button></div>`, 'pop'); NS.icon(card.querySelector('.gift'), 'present', '#ff5a8a'); $('nice').onclick = () => pick(-1); return; }
  if (!again) [523, 659, 784, 1047].forEach((f, i) => T(f, .16, 'sine', .08, i * .055)); const two = G.pl.length > 1;
  show(`<h2>${two ? `${o.P.hero.name} picks` : `Level ${G.lvl}`}</h2><p class="pickline">${banMode ? 'Tap the card you never want to see again.' : 'Pick one.'}</p><div class="choices${banMode ? ' ban' : ''}">${o.cards.map((c, i) => { const f = face(c, o.P); return `<button class="choice big-key ${f.cls}" data-i="${i}" style="--i:${i}">${tile(f)}<span><b>${f.name} ${f.tag ? `<em>${f.tag}</em>` : ''}</b><small>${f.line}</small>${f.hint ? `<small class="hint">${f.hint}</small>` : ''}</span><kbd class="keys">${i + 1}</kbd></button>`; }).join('')}</div>
    <div class="row cardrow"><button class="btn" id="reroll" ${G.rerolls ? '' : 'disabled'}>🔄 New cards <small>${G.rerolls}</small></button><button class="btn" id="skip">⏭ Skip <small>+5 🪙</small></button><button class="btn" id="never" aria-pressed="${banMode}" ${G.bans ? '' : 'disabled'}>✕ Never again <small>${G.bans}</small></button></div>`, again ? 'levelup' : 'levelup pop');
  card.querySelectorAll('button.choice').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (banMode) { banMode = false; if (NS.never(i)) GS.sfx('place'); offer(true); } else pick(i); });
  $('reroll').onclick = () => { if (NS.reroll()) { GS.sfx('click'); offer(true); } }; $('skip').onclick = () => { NS.skip(); after(); }; $('never').onclick = () => { banMode = !banMode; offer(true); }; if (byKeys || again) { const f = card.querySelector('.choice'); if (f) f.focus({ preventScroll: true }); }
}
function evolved(f) { slow = GS.calm() ? 0 : 1; [262, 330, 392, 523, 659, 784, 1047].forEach((q, i) => T(q, .5, 'triangle', .07, i * .07)); GS.buzz(60); setTimeout(() => tell(`✨ ${f.name}! ${f.line}`, 5), 60); }
function pick(i) { const o = G.offer; if (!o) return; const c = o.kind === 'level' ? o.cards[i] : null; if (o.kind === 'level' && !c) return; if (c && c.k === 'evo') evolved(face(c, o.P)); else GS.sfx('place'); NS.choose(i); after(); }
function after() { if (G.offer) return offer(); state = 'play'; overlay.classList.remove('show'); last = performance.now(); hud(true); cv.focus({ preventScroll: true }); }
const levelKeys = i => pick(i);
card.addEventListener('click', e => { if (state === 'cards' && !byKeys && performance.now() - cardsAt < 420) { e.stopPropagation(); e.preventDefault(); } }, true);   // (your thumb is still on the screen when a card comes up: the first moment doesn't count)

// ======================= What you see on top of the game =======================
let hudKey = '', hudT = 0;
function hud(force) {
  $('timer').textContent = fmt(G.t); $('kills').textContent = G.kills; $('coins').textContent = Math.round(G.coins); $('lvl').textContent = G.lvl; $('xpbar').style.width = Math.min(100, G.xp / G.need * 100) + '%';
  const k = G.pl.map(P => P.arms.map(w => w.def.id + w.lv + w.evo).join() + JSON.stringify(P.helps)).join('|'); if (k !== hudKey || force) { hudKey = k; $('icons').innerHTML = G.pl.map(P => P.arms.map(w => `<span class="${w.evo ? 'gold' : ''}">${w.def.icon}<small>${w.evo ? '★' : w.lv}</small></span>`).join('')).join('<i></i>'); }
  const b = G.bosses[0]; $('boss').hidden = !b; if (b) { $('bossname').textContent = b.D.name; $('bossbar').style.width = Math.max(0, NS.A.ehp[b.i] / NS.A.emax[b.i] * 100) + '%'; }
  const J = G.job, el = $('job'); el.hidden = !J; if (J) el.textContent = { tower: `📡 Radio tower ${Math.round(J.p * 100)}%`, lamps: `💡 Lamps ${J.n}/3`, cells: `🔋 Batteries ${J.n}/5`, thief: '🧲 Catch the thief' }[J.k] + ` · ${fmt(Math.max(0, J.t))}`;
}

// ======================= Keys, fingers, gamepads =======================
const keys = {}, joys = [], CODE = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'U', ArrowLeft: 'L', ArrowDown: 'D', ArrowRight: 'R' };
addEventListener('keydown', e => {
  touched = true; if (e.ctrlKey || e.metaKey || e.altKey || $('dlg').open) return; const k = CODE[e.code];
  if (k && (state === 'play' || state === 'cards')) { e.preventDefault(); byKeys = true; if (!e.repeat) { keys[k] = true; if (state === 'cards') { const l = [...card.querySelectorAll('.choice:not(div), .row .btn:not([disabled])')], i = l.indexOf(document.activeElement); if (l.length) l[(i + (k === 'w' || k === 'a' || k === 'U' || k === 'L' ? -1 : 1) + l.length) % l.length].focus(); } } }
  if (e.repeat) return; if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P' || (e.key === ' ' && state === 'play')) && (state === 'play' || state === 'pause') && !(e.key === ' ' && state === 'pause')) { e.preventDefault(); togglePause(); }
  if (state === 'cards') { byKeys = true; if (/^[1-5]$/.test(e.key)) { if (banMode) { const b = card.querySelector(`.choice[data-i="${e.key - 1}"]`); if (b) b.click(); } else pick(+e.key - 1); } else if (e.key === 'r' || e.key === 'R') { const b = $('reroll'); if (b && !b.disabled) b.click(); } }
});
addEventListener('keyup', e => { if (CODE[e.code]) keys[CODE[e.code]] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); addEventListener('pointerdown', () => { touched = true; byKeys = false; }, true);
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width]; };
cv.addEventListener('pointerdown', e => { if (state !== 'play') return; const [x, y, w] = at(e), i = G.pl.length > 1 && x > w / 2 ? 1 : 0; if (joys[i]) return; joys[i] = { id: e.pointerId, sx: x, sy: y, x, y }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
cv.addEventListener('pointermove', e => { for (const j of joys) if (j && j.id === e.pointerId) { [j.x, j.y] = at(e); const dx = j.x - j.sx, dy = j.y - j.sy, d = Math.hypot(dx, dy); if (d > 62) { j.sx = j.x - dx / d * 62; j.sy = j.y - dy / d * 62; } } });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => joys.forEach((j, i) => { if (j && j.id === e.pointerId) joys[i] = null; })); $('pause').onclick = togglePause;
const padWas = [];
function inputs() {
  const two = G.pl.length > 1, ax = (a, b, c, d) => ({ x: (keys[b] ? 1 : 0) - (keys[a] ? 1 : 0), y: (keys[d] ? 1 : 0) - (keys[c] ? 1 : 0) }), a = ax('a', 'd', 'w', 's'), b = ax('L', 'R', 'U', 'D'), I = two ? [a, b] : [{ x: a.x + b.x, y: a.y + b.y }]; I.forEach((q, i) => { const j = joys[i]; if (j) { const dx = j.x - j.sx, dy = j.y - j.sy, d = Math.hypot(dx, dy); if (d > 7) { const m = Math.min(1, d / 34) / d; q.x = dx * m; q.y = dy * m; } } });
  pads().forEach((p, k) => { const q = I[two ? 1 - k : 0]; if (q && Math.hypot(p.axes[0], p.axes[1]) > .22) { q.x = p.axes[0]; q.y = p.axes[1]; } }); return I;
}
const pads = () => navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.axes.length > 1).slice(0, 2) : [];
function padMenu() { pads().forEach((p, i) => { const w = padWas[i] || {}, n = { a: p.buttons[0] && p.buttons[0].pressed, s: p.buttons[9] && p.buttons[9].pressed, y: Math.abs(p.axes[1]) > .6 ? Math.sign(p.axes[1]) : Math.abs(p.axes[0]) > .6 ? Math.sign(p.axes[0]) : 0 }; padWas[i] = n; if (n.s && !w.s) togglePause(); if (state === 'play') return; const l = [...card.querySelectorAll('button:not([disabled])')], k = l.indexOf(document.activeElement); if (n.y && !w.y && l.length) l[(k + n.y + l.length) % l.length].focus(); if (n.a && !w.a) { const b = l[k] || card.querySelector('.primary, .choice'); if (b) b.click(); } }); }

// ======================= The loop =======================
const demoIn = { x: 0, y: 0 }; let pace = .016, late = 0;
function demoWalk() { const P = G.pl[0]; P.hp = P.maxHp; let fx = Math.cos(G.t * .4) * .5, fy = Math.sin(G.t * .4) * .5; for (const i of NS.nearest(P.x, P.y, 110, 8)) { const dx = P.x - NS.A.ex[i], dy = P.y - NS.A.ey[i], d = Math.hypot(dx, dy) || 1; fx += dx / d * (1 - d / 160); fy += dy / d * (1 - d / 160); } demoIn.x = fx; demoIn.y = fy; if (G.offer) { const o = G.offer; NS.choose(o.kind === 'level' ? Math.max(0, o.cards.findIndex(c => c.k === 'arm')) : -1); } if (G.t > 420 || G.over) startDemo(); }
function startDemo() { demo = V.demo = true; V.size(cv, 1); NS.start({ seed: 77 + Math.floor(Math.random() * 1000), map: D.map, step: 1, heroes: [heroIdx], perm: { start: 2 }, hw: V.hw, hh: V.hh }); G.t = 100; G.bossAt = 9; G.nextJob = 1e9; V.clear(); }
function loop(t) {
  requestAnimationFrame(loop); if (document.hidden) { last = t; return; } const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; padMenu();
  if (state === 'play') {
    const I = inputs(); if (waiting) { if (I.some(q => Math.hypot(q.x, q.y) > .1)) waiting = false; $('go').hidden = !waiting; }
    if (!waiting) { slow = Math.max(0, slow - dt); acc = Math.min(.075, acc + dt * (slow > 0 ? .35 : 1)); while (acc >= NS.DT) { acc -= NS.DT; NS.step(I); V.news(); if (G.offer || G.over) break; } music(dt); if (D.stat.games < 2 && !tips.a && G.kills > 1) { tips.a = 1; tell('💡 Pick up the light. It makes you stronger.', 5); } if (tellT > 0 && (tellT -= dt) <= 0) $('banner').hidden = true; }
    if ((hudT -= dt) <= 0) { hudT = .15; hud(); } if (G.over) { hud(); if (G.over === 'dawn') gameOver(true); else { state = 'falling'; setTimeout(() => { if (state === 'falling') gameOver(false); }, 900); } } else if (G.offer) { hud(); offer(); }
  } else if (demo && !V.calm) { acc = Math.min(.05, acc + dt); while (acc >= NS.DT) { acc -= NS.DT; demoWalk(); NS.step([demoIn]); V.news(); } }
  V.draw(dt);
  // a slow phone gets a slightly coarser picture instead of a jerky one (only when it stays slow for two seconds)
  if (state === 'play' && !waiting && dt < .1) { pace += (dt - pace) * .04; if (pace > .024) { if (++late > 110 && V.q > .55) { V.q -= .2; late = 0; pace = .016; V.size(cv, G.pl.length); } } else late = 0; }
}
let sizeT = 0; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { V.size(cv, G.pl.length); }, 90); });
window.__t = { NS, D, begin, state: () => state, go: s => { for (let i = 0; i < s * 60 && !G.over; i++) { if (G.offer) NS.choose(0); G.pl.forEach(P => { P.hp = P.maxHp; }); NS.step([{ x: Math.cos(i / 80), y: Math.sin(i / 80) }]); G.ev.length = 0; } last = performance.now(); } };
