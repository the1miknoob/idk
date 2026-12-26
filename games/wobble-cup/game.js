/* Wobble Cup · one match: rounds, keys, camera, sounds, score, slow replay. The menus are in menu.js. */
'use strict';
const GAME = (() => {
  const $ = id => document.getElementById(id), cv = $('c'), P = PHYS, { S, TW } = SPORTS, clamp = P.clamp, { box, block } = ART;
  // ✏️ EDIT: big words after a point
  const WOW = { goal: ['GOAL!', 'IT IS IN!', 'BOOM, GOAL!'], own: ['OWN GOAL!', 'WRONG SIDE!'], basket: ['BASKET!', 'SWISH!'], floor: ['POINT!', 'DOWN IT GOES!'], twice: ['BOUNCED TWICE!'], ring: ['OUT!', 'BYE BYE!'], boom: ['POP!', 'KABOOM!'], save: ['SAVED!', 'NO WAY!'], out: ['ALL OUT!', 'WHACK!'], mud: ['SPLAT!', 'MUD BATH!'], hole: ['IN THE HOLE!', 'PLOP!'], finish: ['FINISH!'], crown: ['CROWNED!'], pop: ['POP STAR!'] };
  let g = cv.getContext('2d'), W = 0, H = 0, k = 1, dpr = 1, top = 0, last = 0, raf = 0;
  const G = { w: null, sp: null, phase: 'idle', pt: 0, score: [0, 0], round: 0, cfg: null, vis: [], looks: [], bots: [null, null], acc: 0, rec: [], ri: 0, st: null, paused: false, cam: { x: 380, y: 215, z: 1 }, down: [0, 0] };
  const fx = { t: 0, net: [0, 0], nx: 0, ny: 0, cols: ['#2f6bff', '#ff7a1a'], joy: [0, 0], shake: 0, night: false, big: '', sub: '', bt: 9, trail: [] };
  const pick = a => a[Math.random() * a.length | 0], calm = () => GS.calm();

  function size() { const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); k = W / 760; top = Math.min(0, 430 - H / k); if (G.w) draw(); }

  // ---------- a match ----------
  // cfg = { sports: ['soccer'…], to, twists: true or a list, sides: [{ name, kind: 'me'|'bot', lvl, looks }], done(result), replay, demo }
  function start(cfg) { G.cfg = cfg; G.score = [0, 0]; G.round = 0; G.bag = []; G.used = []; G.paused = false; G.st = { hits: [0, 0], fast: 0, own: [0, 0], long: 0, time: 0, ko: 0, hops: [0, 0], rally: 0, by: {} }; fx.cols = cfg.sides.map(s => s.looks[0].c); for (const p of $('pads').children) p.classList.remove('on'); pads(); if (!cfg.demo) GS.played('wobble-cup'); next(); loop(); }
  function next() {
    const c = G.cfg; if (!G.bag.length) { G.bag = c.sports.slice(); for (let i = G.bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [G.bag[i], G.bag[j]] = [G.bag[j], G.bag[i]]; } if (G.bag.length > 1 && G.w && G.bag[0] === G.w.id) G.bag.push(G.bag.shift()); }
    const id = G.bag.shift(), sp = S[id], all = sp.twists.split(' ').filter(t => !G.used.includes(t)), fresh = !G.w || G.w.id !== id || G.round === 0; G.round++;
    let tw = 'none'; if (Array.isArray(c.twists)) tw = c.twists[(G.round - 1) % c.twists.length]; else if (c.twists && (G.round > 1 || c.sports.length > 1 && G.round > 2)) tw = pick(all.length ? all : sp.twists.split(' ')); if (!TW[tw] || tw !== 'none' && !sp.twists.split(' ').includes(tw)) tw = 'none'; G.used.push(tw); if (G.used.length > 6) G.used.shift();
    const seed = Math.random() * 1e9 | 0; G.w = SPORTS.round(id, tw, seed, { serve: G.lost === undefined ? seed & 1 : G.lost, round: G.round }); G.sp = sp; G.rec.length = 0; ART.bits.length = 0; fx.trail.length = 0; fx.net = [0, 0]; fx.joy = [0, 0]; G.show = null;
    G.vis = G.w.men.map(() => ART.loose()); const no = [0, 0]; G.looks = G.w.men.map(m => { const L = c.sides[m.team].looks; return L[no[m.team]++ % L.length]; }); G.bots = c.sides.map((s, i) => { if (s.kind !== 'bot') return null; BOTS.ready(G.w, i, s.lvl); return BOTS.bot(i, s.lvl, seed); });
    if (!c.demo) { const seen = Object.assign({}, GS.store.get('wobble-cup-seen', {})); G.tip = !(seen[id] >= 2); if (G.tip) { seen[id] = (+seen[id] || 0) + 1; GS.store.set('wobble-cup-seen', seen); } }   // the first two rounds of every sport: what to do stays on the screen for a while
    for (const b of G.w.balls) b.dead = 2; G.phase = 'intro'; G.long = fresh ? 2.3 : 1.25; G.pt = 0; fx.big = fresh ? sp.name : TW[tw].name; fx.sub = fresh ? sp.how : TW[tw].line; fx.tw = tw === 'none' ? '' : TW[tw].name; fx.bt = 0; if (c.demo) { G.long = .3; fx.big = fx.sub = ''; }
    if (!c.demo) { GS.say(`Round ${G.round}. ${sp.name}. ${tw === 'none' ? sp.how : TW[tw].name + '. ' + TW[tw].line}`); jingle(); } if (c.round) c.round(G);
  }
  function point() {
    const w = G.w, s = w.win, c = G.cfg; G.score[s]++; G.lost = 1 - s; G.phase = 'point'; G.pt = 0; fx.joy[s] = 2.4; G.st.long = Math.max(G.st.long, w.t); G.st.by[w.id] = (G.st.by[w.id] || 0) + (s === 0 ? 1 : 0);
    const own = w.s.why === 'goal' && w.s.kicked === 1 - s; if (own) G.st.own[1 - s]++; fx.big = pick(WOW[own ? 'own' : w.s.why] || G.sp.wow || ['POINT!']); fx.sub = c.sides[s].name + ' ' + (c.sides[s].name === 'You' ? 'score' : 'scores'); fx.bt = 0; if (c.demo) fx.big = fx.sub = '';
    w.men.forEach((m, i) => { G.vis[i].mood = m.team === s ? 'happy' : 'sad'; if (m.team !== s && Math.random() < .5 && !m.out) { m.ko = 1.1; m.w += (Math.random() - .5) * 8; } });
    if (!c.demo) { GS.say(`${fx.sub}. ${G.score[0]} to ${G.score[1]}.`); cheer(c.sides[s].kind !== 'bot' || c.sides[1 - s].kind === 'bot'); GS.buzz(60); } if (!calm()) fx.shake = 9; if (c.point) c.point(G, s);
  }
  const over = () => Math.max(...G.score) >= G.cfg.to || (G.cfg.end && G.cfg.end(G));
  function finish() { G.phase = 'over'; $('pause').hidden = true; const s = G.score[0] === G.score[1] ? -1 : G.score[0] > G.score[1] ? 0 : 1; if (G.cfg.demo) return start(G.cfg); G.cfg.done({ win: s, score: G.score.slice(), st: G.st, cfg: G.cfg }); }

  // ---------- slow replay: the last seconds are kept as plain numbers ----------
  function keep() { const w = G.w, f = []; for (const m of w.men) f.push(m.x, m.y, m.a, m.q, m.key, m.air, m.ko, m.f, m.vx, m.vy); for (const b of w.balls) f.push(b.x, b.y, b.a, b.dead, b.fuse || 0); G.rec.push(f); if (G.rec.length > 280) G.rec.shift(); }
  function replay(on) { $('skip').hidden = !on; if (!on) { G.show = null; return over() ? finish() : next(); } G.phase = 'replay'; G.pt = 0; G.ri = Math.max(0, G.rec.length - 175); G.show = P.copy(G.w); G.show.s = Object.assign({}, G.w.s); fx.big = fx.sub = ''; fx.trail.length = 0; }
  function playBack(dt) { G.ri += dt * 60 * .42; const a = G.rec[Math.floor(G.ri)]; if (!a || G.ri > G.rec.length - 12) return replay(false); const w = G.show; let i = 0; for (const m of w.men) { m.x = a[i++]; m.y = a[i++]; m.a = a[i++]; m.q = a[i++]; m.key = a[i++]; m.air = a[i++]; m.ko = a[i++]; m.f = a[i++]; m.vx = a[i++]; m.vy = a[i++]; P.swing(m, 0); P.turn(m); } for (const b of w.balls) { b.x = a[i++]; b.y = a[i++]; b.a = a[i++]; b.dead = a[i++]; b.fuse = a[i++]; } }

  // ---------- time ----------
  function tick(dt) {
    const w = G.w, sp = G.sp, c = G.cfg; G.pt += dt; fx.bt += dt; fx.t += dt;
    if (G.phase === 'intro' && G.pt > G.long) { G.phase = 'play'; for (const b of w.balls) b.dead = 0; whistle(); fx.bt = Math.max(fx.bt, 1.3); }
    if (G.phase === 'replay') playBack(dt); else if (G.phase !== 'over' && G.phase !== 'idle') {
      let speed = w.speed; if (G.phase === 'point') speed *= G.pt < .5 && !c.demo ? .22 : 1; G.acc = Math.min(G.acc + dt * speed, .05); const lock = G.phase === 'intro' && !w.balls.length;
      while (G.acc >= P.DT) {
        G.acc -= P.DT; if (w.n % 4 === 0) { for (const s of [0, 1]) { const b = G.bots[s]; if (b) b.steps = G.ms > 7 ? 26 : 60; w.keys[s] = lock ? 0 : b ? (G.phase === 'play' ? BOTS.drive(b, w, 1 / 60) : G.phase === 'point' && w.win === s && fx.t * 3 % 1 < .3 ? 1 : 0) : G.down[s]; } if (G.phase !== 'intro') keep(); }
        P.step(w, P.DT, sp); if (G.phase === 'intro') { w.t = 0; continue; } sp.tick(w, P.DT); if (w.win >= 0 && G.phase === 'play') { G.st.time += w.t; events(); point(); break; }
      }
      events(); for (const s of [0, 1]) if (fx.keys && fx.keys[s] !== w.keys[s]) { const p = $('pads').children[s]; p.classList.toggle('on', !!w.keys[s]); } fx.keys = w.keys.slice();
      if (G.phase === 'point' && G.pt > (c.demo ? 1.4 : 2)) { if (over()) { if (c.replay !== 'off' && !c.demo && !G.sp.scene) replay(true); else finish(); } else if (c.replay === 'all' && !c.demo && !G.sp.scene) replay(true); else next(); }
    }
    const v = G.show || G.w; v.men.forEach((m, i) => ART.loosen(G.vis[i], m, dt)); ART.moveBits(dt); for (const s of [0, 1]) { fx.net[s] *= 1 - 2.6 * dt; fx.joy[s] = Math.max(0, fx.joy[s] - dt); } fx.shake = Math.max(0, fx.shake - dt * 22);
    const b = v.balls.find(q => !q.dead); if (b) { fx.trail.push(b.x, b.y); if (fx.trail.length > 24) fx.trail.splice(0, 2); }
    camera(v, dt);
  }
  function camera(w, dt) {
    let x0 = 1e9, x1 = -1e9, y0 = 330; for (const m of w.men) if (!m.out) { x0 = Math.min(x0, m.x - 70); x1 = Math.max(x1, m.x + 70); y0 = Math.min(y0, m.y - 90); } for (const b of w.balls) if (!b.dead) { x0 = Math.min(x0, b.x - 60); x1 = Math.max(x1, b.x + 60); y0 = Math.min(y0, b.y - 50); }
    const see = Math.max(x1 - x0, (430 - y0) * W / H, 470), C = G.cam; let z = calm() || G.sp.cam === 0 ? 1 : clamp(760 / see, 1, 1.42), x = (x0 + x1) / 2; if (x0 > 1e8) x = 380; if (G.phase === 'intro' || G.cfg.demo && z < 1.1) z = Math.min(z, 1.12); if (z === 1) x = 380; const e = Math.min(1, dt * 2.6);
    C.z += (z - C.z) * e; C.x += (x - C.x) * e; const hw = 380 / C.z; C.x = clamp(C.x, hw, 760 - hw); C.top = 430 - (430 - top) / C.z;
  }

  // ---------- what one hears and sees when things bump ----------
  let quiet = 0; const T = (...a) => { if (!G.cfg.demo) GS.tone(...a); };
  function events() {
    const w = G.w, now = performance.now(); for (const e of w.ev) {
      const v = clamp(e.v / 900, .1, 1), col = e.o === 0 || e.o === 1 ? fx.cols[e.o] : '#fff', soft = now - quiet < 45;
      if (e.k === 'hop') { G.st.hops[e.o]++; T(210 + Math.random() * 60, .09, 'sine', .06, 0, 420); ART.spray(e.x, e.y, 4, { c: 'rgba(255,255,255,.75)', v: 90, g: 60, t: .4, s: 6, a: -1.57, wide: 2.6, k: 'puff' }); }
      else if (e.k === 'kick') { quiet = now; G.st.hits[e.o]++; G.st.fast = Math.max(G.st.fast, e.v); T(170 + v * 60, .12, 'triangle', .1 + v * .1, 0, 60); T(900, .02, 'square', .03 * v); ART.spray(e.x, e.y, 3 + v * 6 | 0, { c: ['#fff', '#ffe25c'], v: 160 + v * 200, t: .35, s: 5, k: 'star', g: 200 }); if (v > .75 && !calm()) fx.shake = Math.max(fx.shake, 3); }
      else if (e.k === 'nod' || e.k === 'thud') { if (soft) continue; quiet = now; G.st.hits[e.o]++; T(330, .08, 'triangle', .09, 0, 190); } else if (e.k === 'bounce') { if (soft || e.v < 120) continue; quiet = now; T(150 + v * 160, .06, 'sine', .05 + v * .08, 0, 90); if (e.v > 330) ART.spray(e.x, e.y, 3, { c: 'rgba(255,255,255,.6)', v: 80, g: 80, t: .3, s: 5, k: 'puff' }); }
      else if (e.k === 'post') { T(980, .22, 'square', .05); T(1470, .18, 'sine', .06); if (!calm()) fx.shake = Math.max(fx.shake, 4); ART.spray(e.x, e.y, 7, { c: '#ffe25c', k: 'star', v: 220, t: .4, s: 6 }); }
      else if (e.k === 'net') T(120, .08, 'sine', .05); else if (e.k === 'bonk') { G.st.ko++; T(760, .3, 'sine', .11, 0, 160); T(420, .25, 'square', .04, .05, 90); ART.spray(e.x, e.y, 8, { c: '#ffd53d', k: 'star', v: 240, t: .6, s: 8, g: 300 }); }
      else if (e.k === 'bump') { if (!soft) { quiet = now; T(130, .1, 'square', .06 + v * .05, 0, 60); ART.spray(e.x, e.y, 4, { c: '#fff', v: 160, t: .3, s: 5 }); } } else if (e.k === 'take') T(520, .05, 'triangle', .08, 0, 700); else if (e.k === 'throw') T(320, .16, 'sine', .09, 0, 760);
      else if (e.k === 'land') { const i = w.men.findIndex(m => Math.abs(m.x - e.x) < 40 && m.team === e.o); if (i >= 0) G.vis[i].sv += v * 5; } else if (e.k === 'nudge') whistle(); else if (e.k === 'grow' || e.k === 'shrink' || e.k === 'closer') { fx.big = e.k === 'grow' ? 'GOALS GROW!' : e.k === 'closer' ? 'GOALS COME CLOSER!' : 'THE RING SHRINKS!'; fx.sub = 'Hurry up'; fx.bt = 0; if (!G.cfg.demo) GS.sfx('level'); }
      else if (e.k === 'rally') { G.st.rally = Math.max(G.st.rally, e.v); fx.big = e.v + ' HITS!'; fx.sub = ''; fx.bt = .3; T(500 + e.v * 20, .1, 'sine', .1); } else if (e.k === 'boom') { T(110, .6, 'sawtooth', .16, 0, 28); T(70, .7, 'square', .1, .02, 24); if (!calm()) fx.shake = 16; ART.spray(e.x, e.y, 60, { c: ['#ff7a1a', '#ffe25c', '#fff', '#e5383b', '#2f6bff'], v: 520, t: 1.1, s: 9 }); for (const m of w.men) { const d = Math.hypot(m.x - e.x, m.y - e.y); if (d < 240) { m.vx += (m.x - e.x) / d * 420; m.vy -= 420; m.ko = 1.3; m.w += (Math.random() - .5) * 14; } } }
      else if (e.k === 'win') { fx.nx = e.x; fx.ny = e.y; if (w.s.why === 'goal') { fx.net[1 - e.o] = 34; ART.spray(e.x, e.y, 40, { c: [fx.cols[e.o], '#fff', '#ffd53d'], v: 420, t: 1.2, s: 8 }); } else if (w.s.why === 'basket') { fx.net[1 - e.o] = 22; ART.spray(e.x, e.y + 30, 34, { c: [fx.cols[e.o], '#fff', '#ffd53d'], v: 340, t: 1.1, s: 8 }); } else if (w.s.why !== 'boom') ART.spray(e.x, e.y - 20, 26, { c: [fx.cols[e.o], '#fff', '#ffd53d'], v: 330, t: 1, s: 8 }); }
      else if (G.sp.event) G.sp.event(e, w, fx, T, ART, G);
    } w.ev.length = 0;
    if (G.phase === 'play' && w.s.first < 6) { const q = w.s.first; if (fx.t > (fx.beep || 0)) { fx.beep = fx.t + clamp(q * .13, .07, .8); T(q < 2.5 ? 1320 : 990, .035, 'square', .045); } } else fx.beep = 0;
  }
  const whistle = () => { T(2350, .1, 'sine', .07, 0, 2500); T(2350, .16, 'sine', .07, .12, 2550); }, jingle = () => [392, 523, 494, 659].forEach((f, i) => { T(f, .11, 'square', .035, i * .09); T(f / 2, .11, 'triangle', .08, i * .09); });
  function cheer(good) { [523, 659, 784].forEach((f, i) => { T(f, .45, 'sawtooth', .035, i * .05); T(f * 2, .3, 'triangle', .04, .15 + i * .05); }); for (let i = 0; i < 9; i++) T(260 + Math.random() * 620, .5 + Math.random() * .5, 'sawtooth', .012, Math.random() * .35, 300 + Math.random() * 500); if (!good) T(300, .5, 'triangle', .08, .3, 120); }

  // ---------- drawing ----------
  let dim = null; function shadow(w, x, y, r) { const f = P.floorY(w, x), yy = w.s.edge && y < w.s.top && x > w.s.edge && x < 760 - w.s.edge ? w.s.top : f, h = clamp(1 - (yy - y) / 420, .25, 1); if (y > yy + 4) return; box(g, x - r * h, yy + 3, r * 2 * h, 7, 4, `rgba(11,16,48,${.26 * h})`); }
  function draw() {
    const w = G.show || G.w; if (!w || !W) return; const C = G.cam, z = C.z, s = k * z * dpr, th = document.documentElement.dataset.theme, night = th ? th === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, sh = fx.shake, ox = sh ? Math.sin(fx.t * 71) * sh * .6 : 0, oy = sh ? Math.cos(fx.t * 57) * sh * .5 : 0; fx.night = night;
    if (G.sp.scene) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); G.sp.scene(g, w, { W, H, dpr, fx, looks: G.looks, vis: G.vis, night }); g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!G.snap) hud(w); return; }
    g.setTransform(s, 0, 0, s, (-(C.x - 380 / z) + ox) * s, H * dpr - 430 * s + oy * s); const id = G.sp.arena, bd = ARENA.backdrop(id, top, night, k * dpr); g.drawImage(bd, 0, top, 760, 430 - top); if (sh) { g.fillStyle = '#0b1030'; g.fillRect(-20, 430, 800, 20); }
    const A = ARENA.A[id]; if (A.crowd) ARENA.crowd(g, A.crowd, fx.t, fx.joy, fx.cols, night); ARENA.back(g, w, fx);
    for (const m of w.men) shadow(w, m.x, m.y, 24 * m.size * m.wide); for (const b of w.balls) if (b.dead !== 1) shadow(w, b.x, b.y, b.r);
    const b0 = w.balls.find(b => b.dead !== 1), look = b0 || { x: 380, y: 200 }, t = fx.trail; if (b0 && t.length > 6 && Math.abs(t[t.length - 2] - t[t.length - 4]) + Math.abs(t[t.length - 1] - t[t.length - 3]) > 6) for (let i = 0; i < t.length - 2; i += 2) { g.globalAlpha = i / t.length * .3; ART.dot(g, t[i], t[i + 1], b0.r * (.3 + i / t.length * .6), '#fff'); } g.globalAlpha = 1;
    w.men.forEach((m, i) => { const foe = w.balls.length ? look : w.men.find(q => q.team !== m.team && !q.out) || look; ART.figure(g, m, G.vis[i], G.looks[i], m.see || foe, fx.t); });
    for (const b of w.balls) if (b.dead !== 1) ART.ball(g, G.phase === 'intro' ? Object.assign({}, b, { y: b.y + Math.sin(fx.t * 5) * 5 }) : b, fx.t); ARENA.front(g, w, fx); ART.drawBits(g); if (w.o.fog && G.phase !== 'over') fog(w); if (w.o.night) lamps(w);
    for (const b of w.balls) if (b.dead !== 1 && b.y < C.top - b.r * .4) { const y = C.top + 12 / z; ART.poly(g, '#fff', b.x, y, b.x - 11, y + 17, b.x + 11, y + 17); ART.poly(g, '#e5383b', b.x, y + 5, b.x - 6, y + 14, b.x + 6, y + 14); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!G.snap) hud(w);
  }
  function fog() { for (let i = 0; i < 13; i++) { const x = (i * 97 + fx.t * (8 + i % 3 * 5)) % 1000 - 120, y = 150 + i * 53 % 210; box(g, x, y, 230, 74, 37, `rgba(236,241,250,${calm() ? .5 : .5 + Math.sin(fx.t * .8 + i) * .22})`); } }
  function lamps(w) { if (!dim) { dim = document.createElement('canvas'); dim.width = 190; dim.height = 160; } const q = dim.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 190, 160); q.fillStyle = 'rgba(8,11,36,.9)'; q.fillRect(0, 0, 190, 160); q.globalCompositeOperation = 'destination-out'; const lamp = (x, y, r) => { const X = x / 4, Y = (y - 430) / 4 + 160, R = r / 4, a = q.createRadialGradient(X, Y, R * .25, X, Y, R); a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = a; q.fillRect(X - R, Y - R, R * 2, R * 2); }; for (const m of w.men) lamp(m.x, m.y - 10, 105); for (const b of w.balls) if (b.dead !== 1) lamp(b.x, b.y, 80); g.drawImage(dim, 0, -210, 760, 640); if (top < -210) { g.fillStyle = 'rgba(8,11,36,.9)'; g.fillRect(0, top, 760, -210 - top); } }
  function text(t, x, y, px, c, al = 'center', edge) { g.font = `800 ${px}px Rubik, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; if (edge) { g.lineJoin = 'round'; g.lineWidth = px * .22; g.strokeStyle = edge; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); }
  function hud(w) {
    const c = G.cfg; if (c.demo) return; const u = clamp(W / 620, .72, 1.15), m = W / 2, y = 9 * u, INK = '#10142e';
    if (G.phase === 'replay') { g.fillStyle = 'rgba(8,11,36,.85)'; g.fillRect(0, 0, W, 34 * u); g.fillRect(0, H - 34 * u, W, 34 * u); text('SLOW REPLAY', m, 18 * u, 17 * u, '#fff'); return; }
    for (const s of [0, 1]) { const d = s ? 1 : -1, x = m + d * 34 * u; block(g, x - 27 * u, y, 54 * u, 46 * u, 11 * u, fx.cols[s], 5 * u); text(G.score[s], x, y + 22 * u, 28 * u * (G.phase === 'point' && w.win === s && G.pt < .5 ? 1.25 : 1), '#fff', 'center', 'rgba(11,16,48,.35)'); const nm = c.sides[s].name; g.font = `700 ${14 * u}px Rubik, sans-serif`; const nw = Math.min(g.measureText(nm).width + 18 * u, m - 70 * u - (s ? 58 : 8)); box(g, s ? m + 66 * u : m - 66 * u - nw, y + 9 * u, nw, 25 * u, 8 * u, 'rgba(16,20,46,.72)'); g.save(); g.beginPath(); g.rect(s ? m + 66 * u : m - 66 * u - nw, y, nw, 44 * u); g.clip(); text(nm, s ? m + 66 * u + 9 * u : m - 66 * u - 9 * u, y + 22 * u, 14 * u, '#fff', s ? 'left' : 'right'); g.restore(); }
    if (fx.tw && G.phase !== 'intro') { g.font = `700 ${13 * u}px Rubik, sans-serif`; const q = g.measureText(fx.tw).width + 20 * u; box(g, m - q / 2, y + 52 * u, q, 22 * u, 8 * u, '#ffce2e'); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fx.tw, m, y + 63.5 * u); }
    if (c.label) { const l = c.label(G); g.font = `700 ${14 * u}px Rubik, sans-serif`; const q = g.measureText(l).width + 20 * u, yy = fx.tw && G.phase !== 'intro' ? 78 : 52; box(g, m - q / 2, y + yy * u, q, 24 * u, 8 * u, 'rgba(16,20,46,.8)'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, m, y + (yy + 12.5) * u); if (G.phase === 'point' && G.plus) text(G.plus, m, H * .36 + 74 * u, 30 * u, '#ffe25c', 'center', INK); }
    if (G.sp.hud) G.sp.hud(g, w, { W, H, u, m, y, text, box, block, cols: fx.cols, t: fx.t, sx: X => (X - (G.cam.x - 380 / G.cam.z)) * k * G.cam.z, sy: Y => H - (430 - Y) * k * G.cam.z });
    const q = fx.bt, life = G.phase === 'intro' ? G.long : 1.35; if (fx.big && q < life) { const pop = calm() ? 1 : q < .16 ? .6 + q * 3 : Math.max(1, 1.08 - (q - .16) * .6), size = Math.min(54 * u, W / (fx.big.length * .68)) * pop, by = Math.max(H * .36, 112 * u); g.globalAlpha = clamp((life - q) * 5, 0, 1); text(fx.big, m, by, size, '#fff', 'center', INK); if (fx.sub) { g.font = `700 ${17 * u}px Rubik, sans-serif`; const parts = wrap(fx.sub, W - 40 * u); parts.forEach((p, i) => text(p, m, by + size * .5 + (16 + i * 23) * u, 17 * u, '#fff', 'center', INK)); } g.globalAlpha = 1; }
    if (G.tip && G.phase === 'play' && w.t < 9) { g.font = `600 ${15 * u}px Rubik, sans-serif`; const ls = wrap(G.sp.how, W - (touch && W < H * 1.3 ? 30 : 150) * u), lh = 20 * u, q = Math.max(...ls.map(l => g.measureText(l).width)) + 22 * u, bh = ls.length * lh + 10 * u, y0 = H - bh - 9 * u; g.globalAlpha = clamp((9 - w.t) * 2, 0, 1); box(g, m - q / 2, y0, q, bh, 9 * u, 'rgba(16,20,46,.82)'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; ls.forEach((l, i) => g.fillText(l, m, y0 + 5 * u + lh * (i + .52))); g.globalAlpha = 1; }
    if (!touch || W > H * 1.3) for (const s of [0, 1]) { if (c.sides[s].kind === 'bot') continue; const on = w.keys[s], r = (touch ? 58 : 42) * u, x = s ? W - r - 12 * u : 12 * u, yy = H - r - 12 * u + (on ? 5 * u : 0); if (!on) box(g, x, yy + 6 * u, r, r, 11 * u, ART.dark(fx.cols[s], .5)); box(g, x, yy, r, r, 11 * u, fx.cols[s]); text(touch ? 'TAP' : one() >= 0 ? 'SPACE' : s ? '↑' : 'W', x + r / 2, yy + r / 2, (touch ? 17 : one() >= 0 ? 11 : 21) * u, '#fff'); }
  }
  function wrap(t, w) { const out = []; let l = ''; for (const q of t.split(' ')) { if (g.measureText(l + ' ' + q).width > w && l) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } out.push(l); return out; }

  // ---------- keys and fingers ----------
  const LEFT = 'KeyQ KeyW KeyE KeyR KeyT KeyA KeyS KeyD KeyF KeyG KeyZ KeyX KeyC KeyV KeyB ShiftLeft ControlLeft Tab_'.split(' '), RIGHT = 'ArrowUp ArrowDown ArrowLeft ArrowRight KeyY KeyU KeyI KeyO KeyH KeyJ KeyK KeyL KeyN KeyM Enter ShiftRight Numpad0 Numpad5 Numpad8 NumpadEnter'.split(' ');
  let touch = matchMedia('(pointer: coarse)').matches; const held = new Map();
  const one = () => { const h = G.cfg ? G.cfg.sides.map(s => s.kind !== 'bot') : [1, 1]; return h[0] && h[1] ? -1 : h[0] ? 0 : 1; };      // the only person playing, or -1 for two
  const sync = () => { G.down[0] = G.down[1] = 0; for (const s of held.values()) G.down[s] = 1; };
  const live = () => !G.paused && G.cfg && !G.cfg.demo && G.phase !== 'over' && G.phase !== 'idle';
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !live()) return; if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); return pause(); }
    if (e.target.closest && e.target.closest('button, a, input, select') && (e.code === 'Space' || e.code === 'Enter')) return; const o = one(), s = e.code === 'Space' ? Math.max(0, o) : LEFT.includes(e.code) ? (o < 0 ? 0 : o) : RIGHT.includes(e.code) ? (o < 0 ? 1 : o) : -1; if (s < 0) return; e.preventDefault(); if (e.repeat) return; if (G.phase === 'replay' && G.pt > .4) return replay(false); held.set(e.code, s); sync(); if (touch) { touch = false; }
  });
  addEventListener('keyup', e => { if (held.delete(e.code)) sync(); }); addEventListener('blur', () => { held.clear(); sync(); });
  function finger(el, side) {
    el.addEventListener('pointerdown', e => { if (!live() || (e.target.closest('button') && !e.target.closest('.pad')) || e.target.closest('.overlay, a')) return; e.preventDefault(); if (e.pointerType !== 'mouse') touch = true; if (G.phase === 'replay' && G.pt > .4) return replay(false); const o = one(), s = o >= 0 ? o : side !== undefined ? side : e.clientX < innerWidth / 2 ? 0 : 1; held.set(e.pointerId, s); sync(); });
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  finger($('game')); [...$('pads').children].forEach((p, i) => { p.onclick = e => { if (!e.detail && live()) { held.set('pad', i); sync(); setTimeout(() => { held.delete('pad'); sync(); }, 160); } }; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (held.delete(e.pointerId)) sync(); });
  let padOn = 0; function gamepads() { if (!navigator.getGamepads || !padOn) return; const o = one(); [...navigator.getGamepads()].filter(Boolean).slice(0, 2).forEach((p, i) => { const id = 'gp' + i, on = p.buttons.some(b => b.pressed); if (on !== held.has(id)) { on ? held.set(id, o >= 0 ? o : i) : held.delete(id); sync(); if (on && G.phase === 'replay' && G.pt > .4) replay(false); } }); }
  addEventListener('gamepadconnected', () => { padOn = 1; });
  function pads() { const o = one(); [...$('pads').children].forEach((p, i) => { p.style.setProperty('--c', fx.cols[o >= 0 ? o : i]); p.style.setProperty('--d', ART.dark(fx.cols[o >= 0 ? o : i], .4)); p.hidden = false; p.innerHTML = ''; const b = document.createElement('span'), s = document.createElement('small'); b.textContent = o >= 0 ? 'Hop!' : G.cfg.sides[i].name; s.textContent = o >= 0 ? 'Tap or hold' : 'Tap or hold here'; p.append(b, s); p.style.display = o >= 0 && i !== o ? 'none' : ''; }); }

  // ---------- the loop ----------
  function loop() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); $('pause').hidden = !!G.cfg.demo; }
  function frame(now) { raf = 0; if (G.paused || G.phase === 'idle') return; const t0 = performance.now(), dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden) return; gamepads(); tick(dt); draw(); G.ms = (G.ms || 1) * .95 + (performance.now() - t0) * .05; if (G.ms > 9) ART.few = true; if (G.phase === 'over' && !G.cfg.demo) return; raf = requestAnimationFrame(frame); }
  function pause() { if (!live()) return; G.paused = true; held.clear(); sync(); $('pause').hidden = true; MENU.pause(); }
  function resume() { G.paused = false; loop(); cv.focus({ preventScroll: true }); }
  function stop() { G.phase = 'idle'; G.paused = false; $('skip').hidden = true; $('pause').hidden = true; }
  $('pause').onclick = pause; $('skip').onclick = () => { if (G.phase === 'replay') replay(false); }; GS.onAway(pause); document.addEventListener('visibilitychange', () => { if (!document.hidden && G.cfg && G.cfg.demo && G.phase !== 'idle') loop(); });
  new ResizeObserver(size).observe(cv); new MutationObserver(() => { if (G.w) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  // a small real picture of a sport, for the menu
  function snap(id, looks) { const e = document.createElement('canvas'), old = [g, W, H, k, dpr, top, G.w, G.sp, G.vis, G.looks, G.show, G.phase, G.cam, fx.trail, fx.cols, fx.shake, fx.joy], z = SPORTS.S[id].cam === 0 ? 1 : 1.22; e.width = 320; e.height = 181; const w = SPORTS.round(id, 'none', 5), A = [0, 1].map(s => BOTS.bot(s, 2, 9)); for (let i = 0; i < 260 && w.win < 0 && (i < 84 || w.balls[0] && w.balls[0].y > 240); i++) { for (const s of [0, 1]) w.keys[s] = BOTS.drive(A[s], w, 1 / 60); for (let j = 0; j < 2; j++) { P.step(w, 1 / 120, SPORTS.S[id]); SPORTS.S[id].tick(w, 1 / 120); } }
    g = e.getContext('2d'); W = 160; H = 90.5; k = W / 760; dpr = 2; top = 0; G.w = w; G.sp = SPORTS.S[id]; G.vis = w.men.map(() => ART.loose()); G.looks = w.men.map(m => looks[m.team][m.i % looks[m.team].length]); G.show = null; G.phase = 'play'; G.cam = { x: 380, y: 0, z, top: 0 }; fx.trail = []; fx.cols = looks.map(l => l[0].c); fx.shake = 0; fx.joy = [0, 0]; G.snap = true; try { draw(); } finally { G.snap = false; [g, W, H, k, dpr, top, G.w, G.sp, G.vis, G.looks, G.show, G.phase, G.cam, fx.trail, fx.cols, fx.shake, fx.joy] = old; } return e; }
  return { G, fx, snap, start, pause, resume, stop, size, draw, tick, loop, one, get touch() { return touch; } };
})();
