/* 2048: a race. Two boards with the same tiles, the first one to make the goal tile wins. A big merge throws a crate onto the other board. */
'use strict';
const Race = (() => {
  const R = typeof Rules !== 'undefined' ? Rules : require('./rules.js');
  // ✏️ EDIT: the computer players (seconds for one move, and how well they play: 1 easy, 2 middle, 3 strong), from which merge a crate flies (6 = 64), and how long you wait when you're stuck
  const BOTS = { easy: { wait: 1.5, level: 1, name: 'Easy' }, middle: { wait: .8, level: 2, name: 'Middle' }, hard: { wait: .4, level: 3, name: 'Hard' } }, CRATE_FROM = 6, PAUSE = 2.5;
  const start = (goal, seed) => ({ goal, won: -1, p: [0, 1].map(() => ({ g: R.start({ ...R.BOARDS[4], seed }), free: 0, stuck: false })) });
  const check = (race, now) => { for (const p of race.p) if (!p.stuck && R.stuck(p.g.G, p.g.cells)) { p.stuck = true; p.free = now + PAUSE; } };
  function move(race, who, d, now) {   // now in seconds
    const me = race.p[who], you = race.p[1 - who]; if (race.won >= 0 || me.stuck) return null;
    const r = R.act(me.g, String(d)); if (!r) return null; const out = { r, crate: null }, made = Math.max(0, ...r.trace.filter(t => t[2] === 1).map(t => me.g.cells[t[1]]));
    if (R.biggest(me.g.cells) >= race.goal) race.won = who; else if (made >= CRATE_FROM && R.count(you.g.cells, v => v === R.CRATE) < 2) out.crate = R.act(you.g, 'c');
    check(race, now); return out;
  }
  function help(race, who, now) {   // stuck: after a short wait the four smallest tiles go away
    const p = race.p[who], out = []; if (!p.stuck || now < p.free) return null;
    for (let k = 0; k < 4; k++) { let at = -1; p.g.cells.forEach((v, i) => { if (v && (v < R.ICE ? v : .5) < (at < 0 ? 99 : p.g.cells[at] < R.ICE ? p.g.cells[at] : .5)) at = i; }); if (at >= 0) out.push(R.act(p.g, 'h' + R.cellChar(at))); }
    p.stuck = false; check(race, now); return out;
  }
  return { BOTS, start, move, help };
})();
if (typeof module !== 'undefined') module.exports = Race;
else {
  let race = null, foe = null, foeView = null, twoViews = null, goal = 8, timer = 0, moving = false, begun = false; const secs = () => performance.now() / 1000, views = () => foe === 'friend' ? twoViews : [view, foeView];
  const score = () => { const s = store.get('2048-race', {}); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; };
  function menu() {
    stop(); g = null; race = null; $('duel').hidden = true; const s = score(), won = k => { const n = s[k] && +s[k].won; return n ? `Won ${n}` : { easy: 'Takes its time', middle: 'Quick and careful', hard: 'Very fast, very good' }[k]; };
    showCard('Race to the tile', 'Same tiles for both. Every merge of 64 or more throws a crate at the other one!', [], { html: `<div class="seg" id="r-goal" aria-label="Goal tile">${[7, 8, 9].map(k => `<button data-g="${k}" class="${k === goal ? 'on' : ''}">${2 ** k}</button>`).join('')}</div><div class="r-pick">${['easy', 'middle', 'hard', 'friend'].map((k, i) => `<button class="big-key${i ? '' : ' first'}" data-r="${k}"><span><b>${k === 'friend' ? '👥 A friend' : '🤖 ' + Race.BOTS[k].name}</b><small>${k === 'friend' ? 'On this screen' : won(k)}</small></span></button>`).join('')}</div>` });
    $('r-goal').onclick = e => { const b = e.target.closest('button'); if (!b) return; goal = +b.dataset.g; chips('Goal', 2 ** goal); $('r-goal').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
    $('card').querySelectorAll('[data-r]').forEach(b => { b.onclick = () => start(b.dataset.r); });
    if (!foeView) foeView = new View($('foe')); const pic = R.start({ ...R.BOARDS[4], seed: 11 }); view.set(pic); foeView.set(pic); bars([0, 0]); chips('Goal', 2 ** goal); tip('First to make the goal tile wins.');
  }
  function start(who) {
    foe = who; hideCard(); $('d-over').classList.remove('show'); race = Race.start(goal, freshSeed()); begun = moving = false; GS.played('2048');
    if (who === 'friend') { $('duel').hidden = false; if (!twoViews) { twoViews = [new View($('d-a')), new View($('d-b'))]; swipes($('h-a'), () => race && race.p[0].g.G, d => go2(0, d)); swipes($('h-b'), () => race && race.p[1].g.G, d => go2(1, d)); } $('h-a').dataset.turned = turned() ? 1 : ''; $('d-goal').textContent = 'First to ' + 2 ** goal; g = null; }
    else { g = race.p[0].g; tip(`You start it: <b>the clock runs from your first move.</b>`); }
    $('game').classList.add('racing'); views().forEach((v, i) => { v.fit(); v.set(race.p[i].g, true); }); hud(); clearInterval(timer); timer = setInterval(tick, 200); GS.say(`Race to ${2 ** goal}. The other one starts when you move.`);
  }
  const turned = () => matchMedia('(pointer: coarse) and (orientation: portrait)').matches;
  function bars(b) { ['you', 'it'].forEach((n, i) => { $('bar-' + n).style.width = b[i] / goal * 100 + '%'; $('txt-' + n).textContent = b[i] ? num(2 ** b[i]) : ''; }); }
  function hud() { if (!race) return; const b = race.p.map(p => R.biggest(p.g.cells)); if (foe === 'friend') { $('s-a').textContent = race.p[0].stuck ? 'Stuck! Wait …' : 'Biggest: ' + 2 ** b[0]; $('s-b').textContent = race.p[1].stuck ? 'Stuck! Wait …' : 'Biggest: ' + 2 ** b[1]; } else { chips('Goal', 2 ** goal, 'You', 2 ** b[0]); $('it-name').textContent = 'Computer, ' + Race.BOTS[foe].name.toLowerCase(); bars(b); } }
  function go2(who, d) {
    if (!race || race.won >= 0) return; if (race.p[who].stuck) return; const o = Race.move(race, who, d, secs()); if (!o) return views()[who].nudge(d);
    views()[who].move(o.r, race.p[who].g); if (who === 0 || foe === 'friend') { const h = g; g = race.p[who].g; sound(o.r); g = h; } if (o.crate) { views()[1 - who].move(o.crate, race.p[1 - who].g); if (who === 1 || foe === 'friend') GS.tone(120, .12, 'square', .07, .1, 60); if (who === 1 && foe !== 'friend') GS.say('A crate landed on your board.'); }
    if (!begun) { begun = true; if (foe !== 'friend') { tip('Merge next to a crate to break it.'); bot(); } } hud(); if (race.won >= 0) end();
  }
  function tick() { if (!race || document.hidden) return; for (const who of [0, 1]) { const l = Race.help(race, who, secs()); if (l) { l.forEach(r => r && views()[who].move(r, race.p[who].g)); hud(); if (who === 0 && foe !== 'friend') tip('Four small tiles are gone. <b>Go on!</b>'); } else if (race.p[who].stuck && who === 0 && foe !== 'friend') tip('<b>Stuck!</b> Wait a moment, four small tiles go away.'); } }
  async function bot() {
    if (moving) return; moving = true; const me = race, B = Race.BOTS[foe]; while (race === me && me.won < 0 && mode === 'race') {
      const t0 = performance.now(), p = me.p[1]; let d = -1; if (!document.hidden && !p.stuck && !cardOpen()) { const log = p.g.log, a = await Brain.ask({ ask: 'pick', level: B.level, map: p.g.map, cells: Array.from(p.g.cells), seed: p.g.seed, moves: p.g.moves }); if (race !== me) break; if (p.g.log === log) d = a.d; }
      await new Promise(ok => setTimeout(ok, Math.max(20, B.wait * 1000 * (.75 + Math.random() * .5) - (performance.now() - t0)))); if (race === me && d >= 0 && !document.hidden) go2(1, d);
    } moving = false;
  }
  function end() {
    const w = race.won, me = race; clearInterval(timer); if (foe !== 'friend') { const s = score(); s[foe] = s[foe] && typeof s[foe] === 'object' ? s[foe] : { won: 0, lost: 0 }; s[foe][w ? 'lost' : 'won'] = (+s[foe][w ? 'lost' : 'won'] || 0) + 1; store.set('2048-race', s); if (!w) GS.result('2048-race-' + foe, 1); }
    setTimeout(() => {
      if (race !== me) return; const line = `${2 ** goal} in ${me.p[w].g.moves} moves.`; if (foe === 'friend') { $('d-title').textContent = `${matchMedia('(orientation: portrait)').matches ? ['Top', 'Bottom'][w] : ['Left', 'Right'][w]} wins!`; $('d-text').textContent = line; $('d-over').classList.add('show'); GS.sfx('win'); GS.confetti(120); return; }
      GS.sfx(w ? 'lose' : 'win'); if (!w) GS.confetti(120); showCard(w ? 'The computer was faster' : 'You win the race!', (w ? 'It made ' : 'You made ') + line, [['Race again', () => start(foe), true], ['Change', menu]]);
    }, 600);
  }
  function stop() { clearInterval(timer); $('game').classList.remove('racing'); race = null; $('duel').hidden = true; }
  MODES.race = {
    open: menu, close: stop, leave() {}, can: () => !!race && race.won < 0 && foe !== 'friend' && !race.p[0].stuck, fresh() { menu(); }, act: d => go2(0, d),
    key(e) {
      if (foe !== 'friend' || !race || $('d-over').classList.contains('show')) return false; if (e.code === 'Escape') { menu(); return true; }
      const n = KEYS[e.code]; if (!n) return false; go2(e.code.startsWith('Key') ? 0 : 1, R.shape(R.BOARDS[4].map).dirs.indexOf(n)); return true;
    },
  };
  $('r-new').onclick = menu; $('d-stop').onclick = menu; $('d-again').onclick = () => start('friend'); $('d-menu').onclick = menu;
  addEventListener('resize', () => { if (foeView && mode === 'race') foeView.fit(); if (twoViews && !$('duel').hidden) { $('h-a').dataset.turned = turned() ? 1 : ''; twoViews.forEach(v => v.fit()); } });
}
