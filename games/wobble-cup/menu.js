/* Wobble Cup · all the cards: start, sports, looks, career, tournament, solo run, numbers. Everything people do is saved by itself. */
'use strict';
const MENU = (() => {
  const $ = id => document.getElementById(id), card = $('card'), ov = $('overlay'), S = SPORTS.S, IDS = Object.keys(S), { COLORS, SKINS, FACES, SHIRTS, HATS } = ART, KEY = 'wobble-cup-';
  const load = (k, d) => { const v = GS.store.get(KEY + k, null); return v && typeof v === 'object' ? Object.assign({}, d, v) : Object.assign({}, d); }, save = (k, v) => GS.store.set(KEY + k, v), num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
  // ✏️ EDIT: how many stars every hat needs (in this order)
  const NEED = { none: 0, cap: 0, cone: 0, party: 2, banana: 4, beanie: 6, pot: 9, cat: 12, prop: 15, flower: 19, chef: 23, egg: 28, bunny: 33, fish: 39, shroom: 45, phones: 52, top: 60, duck: 68, cactus: 77, antenna: 87, burger: 98, fin: 110, cake: 123, bulb: 137, ufo: 152, halo: 170 }, CROWN = 20;
  const look = (v, c, hat) => { v = v && typeof v === 'object' ? v : {}; return { c: COLORS.some(q => q[1] === v.c) ? v.c : c, skin: SKINS.includes(v.skin) ? v.skin : SKINS[c === '#2f6bff' ? 0 : 3], hat: HATS[v.hat] ? v.hat : hat, face: num(v.face, 0, 7, 0) | 0, pat: num(v.pat, 0, 6, 1) | 0 }; };
  const me = load('me', { lvl: 0, to: 3, tw: true, replay: 'end', two: false, n1: 'Blue', n2: 'Orange' }), st = load('stats', { games: 0, wins: 0, stars: 0, points: 0, lost: 0, hits: 0, hops: 0, own: 0, ko: 0, fast: 0, long: 0, rally: 0, time: 0, runs: 0, by: {}, lvl: [0, 0, 0, 0], cups: 0 }), car = load('career', { n: 0, s: [] });
  me.lvl = num(me.lvl, 0, 3, 0) | 0; me.to = [3, 5, 7].includes(me.to) ? me.to : 3; for (const k in st) if (typeof st[k] === 'number') st[k] = num(st[k], 0, 1e9, 0); if (!st.by || typeof st.by !== 'object') st.by = {}; if (!Array.isArray(st.lvl)) st.lvl = [0, 0, 0, 0]; car.n = num(car.n, 0, 20, 0) | 0; if (!Array.isArray(car.s)) car.s = []; me.a = look(me.a, '#2f6bff', 'cap'); me.b = look(me.b, '#ff7a1a', 'cone'); const nm = (v, d) => typeof v === 'string' && v.trim() ? v.trim().slice(0, 12) : d; me.n1 = nm(me.n1, 'Blue'); me.n2 = nm(me.n2, 'Orange');
  const has = h => h === 'crown' ? car.n >= CROWN : st.stars >= NEED[h], stars = () => { $('stars').textContent = st.stars; $('best').textContent = GS.best('wobble-cup') || 0; };

  // ---------- small helpers: h('button', { class, onclick }, 'text', …) makes a piece of the page, texts are always safe ----------
  function h(tag, o, ...kids) { const e = document.createElement(tag); for (const k in o || {}) { if (k.startsWith('on')) e[k] = o[k]; else if (o[k] === true) e.setAttribute(k, ''); else if (o[k] !== false && o[k] !== undefined) e.setAttribute(k, o[k]); } for (const q of kids.flat()) if (q !== null && q !== undefined && q !== false) e.append(q); return e; }
  const btn = (t, f, c = '') => h('button', { type: 'button', class: 'btn ' + c, onclick: f }, t), row = (...k) => h('div', { class: 'row' }, ...k);
  const seg = (label, list, now, f) => { const s = h('div', { class: 'seg', role: 'group', 'aria-label': label }); list.forEach(([v, t]) => s.append(h('button', { type: 'button', class: v === now() ? 'on' : '', 'aria-pressed': v === now() ? 'true' : 'false', onclick: e => { f(v); for (const b of s.children) { const on = b === e.currentTarget; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } GS.sfx('click'); } }, t))); return s; };
  function show(cls, ...kids) { card.className = 'card ' + cls; card.replaceChildren(...kids.flat().filter(Boolean)); ov.classList.add('show'); card.scrollTop = 0; stars(); const b = card.querySelector('.gold') || card.querySelector('button'); if (b && document.activeElement !== document.body) setTimeout(() => { if (b.isConnected) b.focus({ preventScroll: true }); }, 450); }
  const hide = () => { ov.classList.remove('show'); $('c').focus({ preventScroll: true }); }, head = (t, back) => h('div', { class: 'top' }, back && h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Back', onclick: back }, '←'), h('h2', {}, t));

  // a head (or a whole figure) as a small picture
  function face(L, px, whole) { const e = h('canvas', { width: px * 2, height: px * 2, 'aria-hidden': 'true', style: `width:${px}px;height:${px}px` }), g = e.getContext('2d'); stand(g, L, px * 2, whole, 1.2, ART.loose()); return e; }
  function stand(g, L, px, whole, t, v, m) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); const k = px / (whole ? 150 : 84), w = { land: null, hill: 0, floor: 50, men: [], W: 0 }; m = m || PHYS.man(w, 0, 0, { limb: 'leg' }); m.x = m.y = 0; m.air = 0; v.blink = Math.max(v.blink, .1); g.setTransform(k, 0, 0, k, px / 2, whole ? px * .64 : px * 1.13); ART.figure(g, m, v, L, { x: 90, y: -30 }, t); }
  // your mates wear your shirt, but look a bit different
  function team(L, seed) { const q = SKINS.filter(s => s !== L.skin), n = seed || 3; return [L, { c: L.c, skin: q[(n * 3) % q.length], hat: 'none', face: (L.face + 2 + n) % 8, pat: 0 }, { c: L.c, skin: q[(n * 5 + 2) % q.length], hat: 'none', face: (L.face + 5 + n) % 8, pat: L.pat }]; }
  const other = (c, b) => b.c === c.c ? Object.assign({}, b, { c: COLORS.find(q => q[1] !== c.c && q[1] !== b.c)[1] }) : b, LV = BOTS.LEVELS.map(l => l.name);

  // ---------- start ----------
  let demo = false;
  function show0() { demo = true; const a = { c: '#2f6bff', skin: SKINS[0], hat: 'cap', face: 0, pat: 1 }, b = { c: '#ff7a1a', skin: SKINS[2], hat: 'cone', face: 2, pat: 5 }; GAME.start({ demo: true, sports: ['soccer', 'basket', 'volley', 'boom', 'dodge'], to: 3, twists: true, sides: [{ name: '', kind: 'bot', lvl: 2.2, looks: team(a) }, { name: '', kind: 'bot', lvl: 2.2, looks: team(b, 2) }], done() {} }); }
  const tile = (ic, t, s, f, extra) => h('button', { type: 'button', class: 'big-key', onclick: f }, h('span', { class: 'ic', 'aria-hidden': 'true' }, ic), h('span', {}, h('b', {}, t), h('small', {}, s), extra));
  function home() {
    if (!demo || GAME.G.phase === 'idle' || GAME.G.phase === 'over') show0(); const nx = nextHat(), dare = GS.dare;
    show('menu', h('h2', { class: 'logo' }, 'Wobble Cup'), h('p', {}, '15 silly sports, one key each. Hop, kick, fall over, win.'),
      h('div', { class: 'row main' }, btn('▶ Play', () => st.games ? sports(false) : quick(['soccer'], false), 'gold big-b'), btn('👥 2 players', () => sports(true), 'primary big-b')),
      h('div', { class: 'tiles' }, tile('🎯', 'Solo run', dare ? `Beat ${dare.score} points!` : 'Three lives. How far can you get?', run), tile('🗺', 'Career', car.n >= 20 ? 'All 20 teams beaten!' : `Team ${car.n + 1} of 20 is waiting`, career), tile('🏆', 'Tournament', '2 to 8 friends, one winner', cup), tile('👑', 'Hats and looks', nx ? `Next hat: ${NEED[nx] - st.stars} more ★` : 'You have every hat', () => looks(0)), tile('📊', 'Numbers', 'What you did so far', numbers)));
  }
  const nextHat = () => Object.keys(NEED).find(k => !has(k));

  // ---------- pick a sport ----------
  const snaps = {}; let twoNow = false;
  function sports(two) {
    twoNow = !!two; const grid = h('div', { class: 'sports' }), lv = seg('How good is the computer?', LV.map((n, i) => [i, n]), () => me.lvl, v => { me.lvl = v; save('me', me); });
    grid.append(h('button', { type: 'button', class: 'sp mix', onclick: () => quick(IDS, twoNow) }, h('span', { class: 'ic', 'aria-hidden': 'true' }, '🔀'), h('b', {}, 'Mix'), h('small', {}, 'Every round another sport')));
    IDS.forEach(id => { const pic = h('span', { class: 'pic' }), q = st.by[id]; grid.append(h('button', { type: 'button', class: 'sp', onclick: () => quick([id], twoNow) }, pic, h('b', {}, S[id].name, q && q.w ? h('i', {}, ' ' + q.w + ' 🏆') : null))); if (snaps[id]) pic.append(snaps[id]); else pic.dataset.id = id; });
    const lvr = h('div', { class: 'opt' }, h('span', {}, 'Computer'), lv); lvr.hidden = twoNow;
    show('menu wide', head('Pick a sport', home), h('div', { class: 'opts' }, seg('Players', [[false, '1 player'], [true, '2 players']], () => twoNow, v => { twoNow = v; lvr.hidden = v; }), lvr), grid,
      h('div', { class: 'opts low' }, h('div', { class: 'opt' }, h('span', {}, 'First to'), seg('First to', [[3, '3'], [5, '5'], [7, '7']], () => me.to, v => { me.to = v; save('me', me); })), h('div', { class: 'opt' }, h('span', {}, 'Surprises'), seg('Surprises', [[true, 'On'], [false, 'Off']], () => me.tw, v => { me.tw = v; save('me', me); })), h('div', { class: 'opt' }, h('span', {}, 'Slow replay'), seg('Slow replay', [['end', 'Last point'], ['all', 'Every point'], ['off', 'Off']], () => me.replay, v => { me.replay = v; save('me', me); }))));
    fill();
  }
  function fill() { const p = card.querySelector('.pic[data-id]'); if (!p) return; const id = p.dataset.id; delete p.dataset.id; if (!snaps[id]) { const a = team(me.a), b = team(other(me.a, me.b), 2); snaps[id] = GAME.snap(id, [a, b]); snaps[id].setAttribute('aria-hidden', 'true'); } p.append(snaps[id]); setTimeout(fill, 30); }
  function go(cfg) { demo = false; hide(); GS.shareText = null; GAME.start(Object.assign({ replay: me.replay, twists: me.tw, to: me.to }, cfg)); }
  const person = (two, i) => ({ name: two ? (i ? me.n2 : me.n1) : 'You', kind: 'me', looks: team(i ? other(me.a, me.b) : me.a, i ? 2 : 3) }), robot = lvl => { const L = other(me.a, { c: '#ff7a1a', skin: SKINS[6], hat: ['antenna', 'pot', 'prop', 'halo'][Math.min(3, lvl | 0)], face: [1, 4, 2, 5][Math.min(3, lvl | 0)], pat: 5 }); return { name: LV[Math.round(lvl)] + ' bot', kind: 'bot', lvl, looks: team(L, 1) }; };
  function quick(ids, two) { const sides = two ? [person(1, 0), person(1, 1)] : [person(0, 0), robot(me.lvl)], again = () => quick(ids, two); go({ sports: ids, sides, done: r => over(r, { again, two }) }); }

  // ---------- after a match ----------
  function count(r, two) {      // everything that is written down after a match; gives back the new stars
    const s = r.st, won = r.win === 0; let got = 1 + (won || two ? 1 : 0) + (won && !r.score[1] ? 1 : 0); st.games++; if (won && !two) { st.wins++; st.lvl[Math.min(3, Math.round(r.cfg.sides[1].lvl))]++; } st.points += r.score[0]; st.lost += r.score[1]; st.hits += s.hits[0]; st.hops += s.hops[0]; st.own += s.own[0]; st.ko += s.ko; st.fast = Math.max(st.fast, kmh(s.fast)); st.long = Math.max(st.long, Math.round(s.long)); st.rally = Math.max(st.rally, s.rally); st.time += Math.round(s.time);
    if (r.cfg.sports.length === 1) { const q = st.by[r.cfg.sports[0]] = st.by[r.cfg.sports[0]] || { n: 0, w: 0 }; q.n++; if (won) q.w++; } const before = Object.keys(NEED).filter(has); st.stars += got; save('stats', st); if (won && !two) GS.result('wobble-win', 1); GS.result('wobble-games', 1); stars(); return { got, hat: Object.keys(NEED).find(k => has(k) && !before.includes(k)) };
  }
  const kmh = v => Math.round(v * .115);
  // people still press like mad when a match ends: the card doesn't listen for a moment
  let deaf = 0; for (const k of ['click', 'keydown', 'keyup']) addEventListener(k, e => { if (performance.now() < deaf && card.contains(e.target) && (k === 'click' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); if (k !== 'click') deaf = performance.now() + 600; } }, true);
  function over(r, o) { deaf = performance.now() + 800;
    const n = count(r, o.two), a = r.cfg.sides, w = r.win, t = w < 0 ? 'A draw' : a[w].name === 'You' ? 'You win!' : a[w].name + (o.two || o.names ? ' wins!' : ' wins'), s = r.st; if (o.two || w === 0) { GS.sfx('win'); if (!GS.calm()) GS.confetti(); } else GS.sfx('lose'); GS.say(t + ' ' + r.score.join(' to '));
    const facts = [kmh(s.fast) > 20 && ['Fastest hit', kmh(s.fast) + ' km/h'], s.long > 1 && ['Longest round', Math.round(s.long) + ' s'], [`Hops`, a[0].name + ' ' + s.hops[0] + ', ' + a[1].name + ' ' + s.hops[1]], s.own[0] + s.own[1] > 0 && ['Own goals', s.own[0] + s.own[1]], s.rally > 4 && ['Longest rally', s.rally + ' hits'], s.ko > 0 && ['Bonked heads', s.ko]].filter(Boolean).slice(0, 4);
    show('menu', h('h2', {}, t), h('div', { class: 'final' }, face(a[0].looks[0], 76), h('b', { style: `background:${r.cfg.sides[0].looks[0].c}` }, r.score[0]), h('b', { style: `background:${r.cfg.sides[1].looks[0].c}` }, r.score[1]), face(a[1].looks[0], 76)), o.line && h('p', {}, o.line), h('dl', { class: 'facts' }, facts.map(f => h('div', {}, h('dt', {}, f[0]), h('dd', {}, f[1])))), starLine(n), row(o.next ? btn(o.next[0], o.next[1], 'gold') : btn('↻ Again', o.again, 'gold'), o.next && o.again && btn('↻ Again', o.again), btn(o.back ? '← Back' : '🎮 Other sport', o.back || (() => sports(o.two))), btn('🏠 Menu', home)));
  }
  function starLine(n) { const nx = nextHat(), box = h('div', { class: 'stars' }, h('span', {}, `+${n.got} ★`), nx && h('span', { class: 'muted' }, `Next hat in ${NEED[nx] - st.stars} ★`)); if (n.hat) { const p = h('button', { type: 'button', class: 'btn new-hat', onclick: () => { me.a.hat = n.hat; save('me', me); p.replaceChildren(face(me.a, 44), 'Looks good!'); p.disabled = true; GS.sfx('place'); } }, face(Object.assign({}, me.a, { hat: n.hat }), 44), `New: ${HATS[n.hat][0]}. Put it on`); box.append(p); } return box; }

  // ---------- solo run: three lives, a new sport every round, the computer gets better ----------
  function run() {
    let pts = 0, lives = 3; const side = robot(0), rounds = { n: 0 }; side.name = 'Bots';
    go({ sports: IDS, twists: true, to: 1e9, replay: 'off', sides: [person(0, 0), side], label: () => `${pts} points · ${'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}`, end: () => lives <= 0,
      point(G, s) { rounds.n++; if (s === 0) { const quickB = Math.max(0, 50 - Math.round(G.w.t * 2)), add = 100 + quickB + Math.round(side.lvl * 40); pts += add; G.plus = '+' + add; } else { lives--; G.plus = lives ? (lives === 1 ? 'Last life!' : lives + ' lives left') : 'The end'; } side.lvl = Math.min(3, rounds.n * .13); side.looks = team(CAREER[rounds.n % 20].look, rounds.n); },
      done(r) {
        deaf = performance.now() + 800; const b = GS.best('wobble-cup', pts), n = count(Object.assign({}, r, { win: -1 }), false); st.runs++; save('stats', st); GS.shareText = () => `I got ${pts} points with three lives in Wobble Cup`; GS.sfx(b.isNew ? 'win' : 'lose'); if (b.isNew && pts && !GS.calm()) GS.confetti();
        show('menu', h('h2', {}, (b.isNew || b.first) && pts ? 'New best!' : 'Good run!'), h('div', { class: 'big' }, pts), h('p', {}, `${r.score[0]} ${r.score[0] === 1 ? 'round' : 'rounds'} won. Your best: ${Math.max(b.best || 0, pts)}.`), starLine(n), row(btn('↻ Again', run, 'gold'), btn('🏠 Menu', home)));
      } });
  }

  // ---------- pause ----------
  function pause() { show('menu', h('h2', {}, 'Pause'), h('p', {}, GAME.G.sp.how), row(btn('▶ Go on', () => { hide(); GAME.resume(); }, 'gold'), btn('🏠 Menu', () => { GAME.stop(); home(); }))); }
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !ov.classList.contains('show')) return; const b = [...card.querySelectorAll('button')].find(q => q.getAttribute('aria-label') === 'Back' || q.textContent === '▶ Go on'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }, true);
  const X = { h, btn, row, seg, show, head, face, stand, team, other, go, over, person, robot, home, me, st, car, save, load, has, NEED, LV, IDS, num, nm, COLORS, SKINS, FACES, SHIRTS, HATS, tile }; let career, cup, looks, numbers, CAREER;
  addEventListener('DOMContentLoaded', () => { ({ career, cup, looks, numbers, CAREER } = MODES(X)); stars(); GAME.size(); home(); });
  window.__t = { GAME, MENU: X, quick, run: () => run(), sports }; return { pause, home, X };
})();
