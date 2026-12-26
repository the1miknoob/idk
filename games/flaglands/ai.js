'use strict';
/* ai.js: the computer players. They only know what their army can see. AI.plan() gives a list of actions for one whole turn.
   How it thinks: a "pull" map tells every unit where it is needed, a danger map tells what it would lose there,
   and then always the best move of the whole army is made first. */
(function (root) {
const FL = root.FL || require('./rules.js'), U = FL.U, T = FL.T, B = FL.B, AI = {};

/* ✏️ EDIT: the 4 levels. noise = mistakes, fear = how careful, act = part of the army that moves, save = plans purchases, looks = how many whole turns it tries out */
AI.LEVEL = [null,
  { n: 'Easy', noise: 90, fear: .1, act: .6, buy: .55, save: 0, tech: 0, looks: 1, power: .2 },
  { n: 'Normal', noise: 45, fear: .25, act: .9, buy: .85, save: 0, tech: .25, looks: 1, power: .7 },
  { n: 'Hard', noise: 4, fear: .42, act: 1, buy: 1, save: 1, tech: .3, thrift: .5, looks: 1, power: 1 },
  { n: 'Expert', noise: 0, fear: .42, act: 1, buy: 1, save: 1, tech: .3, thrift: .5, looks: 5, power: 1 }];
/* ✏️ EDIT: characters: truce = likes peace, sly = breaks a promise when it pays, gift = loves presents */
AI.CHAR = {
  rosa: { truce: 25, sly: 0, gift: 1, c: 'Calm. Keeps every promise.' }, otto: { truce: -25, sly: .1, gift: .6, c: 'Loves a fight. Says what he thinks.' },
  ada: { truce: 5, sly: .5, gift: .8, c: 'Counts everything, then decides.' }, kit: { truce: 0, sly: .8, gift: 1, c: 'Funny, fast and not very loyal.' },
  marlow: { truce: 5, sly: .3, gift: 2, c: 'Does anything for coins.' }, nia: { truce: 10, sly: 0, gift: .7, c: 'Quiet. Never forgives a broken promise.' }
};

/* how strongly is each field pulled? seeds = [field, value]; the pull gets weaker with every step */
function pull(s, k, seeds) {
  const n = s.w * s.h, F = new Int16Array(n).fill(-999), K = U[k], g = s.g, ct = g.ct[K.mc], floats = K.mc < 3 || K.mc === 4, top = 420, Q = Array.from({ length: top + 1 }, () => []);
  for (const [i, v] of seeds) { const x = Math.max(1, Math.min(top, v | 0)); if (F[i] < x) { F[i] = x; Q[x].push(i); } }
  for (let v = top; v > 0; v--) for (let a = 0; a < Q[v].length; a++) {
    const i = Q[v][a]; if (F[i] !== v) continue; const si = T[s.t[i]].sea;
    for (let d = 0; d < 6; d++) { const j = g.nb[i * 6 + d]; if (j < 0) continue; const sj = T[s.t[j]].sea; if (!ct[j] && !(floats && sj)) continue;
      const c = floats && si ? 3 * si + (sj ? 0 : 12) : (ct[i] || 3) + (floats && sj ? 9 : 0), x = v - c; if (x > 0 && F[j] < x) { F[j] = x; Q[x].push(j); } }
  }
  return F;
}

function Think(s, me, P) {
  const te = s.teams[me], n = s.w * s.h, foes = s.units.filter(v => FL.war(s, v.team, me)), mine = s.units.filter(u => u.team === me), E = new Map(), TH = [], F = {}, claimed = {}, out = [], rnd = () => FL.rnd(s);
  const zoneE = {}; for (let c = 0; c < 8; c++) TH[c] = new Float32Array(n);
  for (const e of foes) { const z = zoneE[e.team] || (zoneE[e.team] = FL.guarded(s, e.team)); const V = FL.danger(s, e, z), a = U[e.t].a, h = (e.hp + 2) / 12; E.set(e.id, V); for (let c = 0; c < 8; c++) if (a[c]) { const H = TH[c], x = a[c] * h; for (let i = 0; i < n; i++) if (V[i]) H[i] += x; } }
  const forget = e => { const V = E.get(e.id); if (!V) return; const a = U[e.t].a, h = (e.hp + 2) / 12; for (let c = 0; c < 8; c++) if (a[c]) for (let i = 0; i < n; i++) if (V[i]) TH[c][i] -= a[c] * h; E.delete(e.id); };
  const myHq = s.b.find(b => b.o === me && b.k === 'hq'), open = b => b.o !== me && (b.o < 0 || FL.war(s, b.o, me));
  const aim = me === 0 && s.goals ? s.goals.win : [], star = new Set(aim.filter(c => c.at).flatMap(c => c.at));
  const seeds = k => {
    const K = U[k], L = [], sea = K.mc === 6, put = (i, v) => { if (sea) FL.around(s, i, K.r[1], j => { if (s.g.ct[6][j]) L.push([j, v]); }); else L.push([i, v]); };
    if (K.take) { for (const b of s.b) if (open(b)) { const o = s.g.at[b.i]; put(b.i, 330 + (star.has(b.i) ? 60 : 0) + (b.k === 'hq' ? 25 : b.k === 'mine' ? 12 : b.k === 'radar' || b.k === 'bunker' ? -25 : 0) - (claimed[b.i] || 0) - (o && o.team !== me ? 12 : 0)); } if (!L.length) for (const e of foes) put(e.i, 250); }
    else if (!K.r[1] && aim.some(c => c.k === 'reach')) { for (const i of star) put(i, 400); }
    else if (!K.r[1]) for (const u of s.units) { if (u.team === me && U[u.t].cost >= 400 && u.t !== k) put(u.i, 250 + U[u.t].cost / 50); }
    else { for (const e of foes) { if (!s.units.includes(e)) continue; const m = K.a[FL.cls(e)]; if (m > 5) put(e.i, 220 + (e.tag ? 40 : 0) + (te.hunts >= s.round && te.hunt === e.team ? 45 : 0) + m * .7 + U[e.t].cost / 60 + (myHq && FL.dist(s, e.i, myHq.i) < 5 ? 45 : 0)); }
      for (const b of s.b) if (open(b) && b.o >= 0 && K.a[0] > 20) put(b.i, (b.k === 'hq' ? 265 : 240) + (te.hunts >= s.round && te.hunt === b.o ? 45 : 0)); if (!L.length || (L.length < 3 && s.round > 12)) for (const b of s.b) if (open(b)) put(b.i, 200); if (!L.length) for (const u of mine) if (U[u.t].cost >= 400 && u.t !== k) put(u.i, 200); if (!L.length) for (const b of s.b) if (b.o < 0) put(b.i, 200); }
    if (P.side && L.length) { const cx = s.w / 2; for (const x of L) x[1] += ((x[0] % s.w) > cx ? 1 : -1) * P.side; }
    return L;
  };
  const place = (u, i) => {
    const K = U[u.t], f = F[u.t] || (F[u.t] = pull(s, u.t, seeds(u.t))), b = FL.bAt(s, i), sea = FL.isSea(s, i), boat = sea && (K.mc < 3 || K.mc === 4), cov = K.mc < 5 && !boat ? (b ? B[b.k].d : T[s.t[i]].d + (s.f[i] ? 25 : 0)) : 0;
    let v = (f[i] < 0 ? -40 : f[i] / 3) * (10 + K.cost * .035);
    v -= Math.min(1.2, TH[boat ? 7 : K.cl][i] / 100 * (1 - cov / 100) * (K.arm || 1) * 10 / Math.max(3, u.hp)) * K.cost * P.fear * (K.still || !K.r[1] ? 1.6 : 1) + (boat ? 30 : 0); v += cov * .3;
    if (b) { if (K.take && !boat && open(b)) v += b.k === 'hq' && b.o >= 0 ? 2500 : 260 + B[b.k].pay * 1.5 + (b.o >= 0 ? 80 : 0);
      else if (b.o === me) { const heals = K.mc === 5 ? b.k === 'airport' : K.mc === 6 ? b.k === 'harbor' : 1; if (heals && u.hp < 8) v += (10 - u.hp) * K.cost * .03; else if (B[b.k].make) v -= 70; if (b.k === 'hq' && TH[0][i] > 0 && K.mc < 5) v += 60; } }
    if (b && b.s === me && i === u.i) v += 2600; if (b && open(b) && !K.take && b.k !== 'bunker') v -= b.k === 'hq' ? 700 : 160; return v; // only soldiers can take it, so don't stand in their way
  };
  const best = u => {
    if (u.dn) return null; const K = U[u.t], here = place(u, u.i), R = u.mv ? { list: [u.i] } : FL.reach(s, u, z); let top = null; const base = here + (P.noise ? 0 : 0);
    if (u.stay && u.hp > 9 && !foes.some(e => s.units.includes(e) && FL.dist(s, e.i, u.i) <= Math.min(5, K.mv + K.r[1]))) return null; if (u.stay && u.stay > 1) R.list = [u.i];
    const near = foes.filter(e => e.hp > 0 && K.a[FL.cls(e)] && FL.dist(s, e.i, u.i) <= K.mv + K.r[1] + 5);
    for (const i of R.list) {
      const p = i === u.i ? here : place(u, i) + (P.noise ? (rnd() - .5) * P.noise : 0), dry = !(FL.isSea(s, i) && K.mc < 3 || FL.isSea(s, i) && K.mc === 4);
      if (!top || p - base > top.v) top = { v: p - base, i, t: null };
      if (!dry || (K.still && i !== u.i) || !K.r[1]) continue;
      for (const e of near) { if (!FL.canHit(s, u, e, i)) continue; const f = FL.fight(s, u, e, i), ce = U[e.t].cost, b = FL.bAt(s, e.i);
        let v = p - base + f.n / 10 * ce * 1.1 + (f.kill ? .35 * ce + 40 : 0) - f.back / 10 * K.cost * P.care - (f.dies ? .4 * K.cost : 0) + f.n * 3 + (P.noise ? (rnd() - .5) * P.noise : 0);
        if (b && b.o === me && U[e.t].take) v += b.k === 'hq' ? (f.kill ? 3000 : 700) : 60; if (e.tag) v += 40; if (v > top.v) top = { v, i, t: e }; }
    }
    return top && (top.t || top.i !== u.i) && top.v > 0 ? top : null;
  };
  let z = FL.guarded(s, me); const go = a => { const e = FL.act(s, a); if (e) out.push(a); return e; };

  // the general's big move
  if (te.gen && te.charge >= FL.power(te) && rnd() < P.power) { const g = te.gen, hurtN = mine.reduce((a, u) => a + (10 - u.hp), 0), close = foes.filter(e => mine.some(u => FL.dist(s, u.i, e.i) < 7)).length; if (g === 'rosa' ? hurtN > 9 : g === 'nia' ? false : close > 1) go({ k: 'power' }); }
  // move and fight: always the best move of the whole army first
  const run = () => {
    let L = []; for (const u of mine) { if (u.hp <= 0 || !s.units.includes(u) || rnd() > P.act) continue; const b = best(u); if (b) L.push([b.v, u]); }
    let guard = 0; while (L.length && guard++ < 400 && !s.over) {
      L.sort((a, b) => a[0] - b[0]); const [, u] = L.pop(); if (!s.units.includes(u)) continue; const b = best(u); if (!b) continue; if (L.length && b.v < L[L.length - 1][0] * .8) { L.push([b.v, u]); continue; }
      if (b.i !== u.i) { const f = F[u.t]; if (U[u.t].take) { let g = null, gv = -1; for (const q of s.b) if (open(q)) { const x = f[q.i] - FL.dist(s, q.i, b.i) * 4; if (x > gv) { gv = x; g = q; } } if (g) { claimed[g.i] = (claimed[g.i] || 0) + 45; for (const k in F) if (U[k].take) delete F[k]; } } if (!go({ k: 'move', u: u.id, to: b.i })) continue; }
      if (b.t) { const id = b.t.id, was = b.t.hp; forget(b.t); go({ k: 'hit', u: u.id, v: id }); if (b.t.hp > 0) { const V = FL.danger(s, b.t, null), a = U[b.t.t].a, h = (b.t.hp + 2) / 12; E.set(id, V); for (let c = 0; c < 8; c++) if (a[c]) for (let i = 0; i < n; i++) if (V[i]) TH[c][i] += a[c] * h; } else { z = FL.guarded(s, me); if (was) for (const k in F) delete F[k]; } }
    }
  };
  run();
  for (const u of mine) if (s.units.includes(u) && !u.dn && U[u.t].fix) { if (FL.fixable(s, u).length && go({ k: 'fix', u: u.id })) continue; const wet = [0, 1, 2, 3, 4, 5].map(d => s.g.nb[u.i * 6 + d]).find(j => j >= 0 && s.t[j] === 'r'); if (wet >= 0 && mine.some(v => U[v.t].mc === 2)) { let near = 0; FL.around(s, wet, 3, j => { if (s.t[j] === '=') near = 1; }); if (!near && go({ k: 'bridge', u: u.id, at: wet })) continue; } if (P.save && u.mv === 0 && TH[0][u.i] > 20 && !FL.bAt(s, u.i)) go({ k: 'dig', u: u.id }); }
  if (te.gen === 'nia' && te.charge >= FL.power(te) && rnd() < P.power && mine.filter(u => s.units.includes(u) && U[u.t].take && u.dn).length > 3) { go({ k: 'power' }); run(); }
  if (!s.over) spend(s, me, P, go, foes);
  return out;
}

/* what to buy: units that are good against the enemies it knows, enough soldiers to take cities */
function spend(s, me, P, go, foes) {
  const te = s.teams[me], rnd = () => FL.rnd(s), shops = s.b.filter(b => b.o === me && !s.g.at[b.i] && B[b.k].make), own = {}; for (const u of s.units) if (u.team === me) own[u.t] = (own[u.t] || 0) + 1;
  const free = s.b.filter(b => b.o !== me && (b.o < 0 || FL.war(s, b.o, me))), foe = s.b.filter(b => b.o >= 0 && FL.war(s, b.o, me)); shops.sort((a, b) => near(a) - near(b)); function near(b) { let m = 99; for (const f of foe) m = Math.min(m, FL.dist(s, f.i, b.i)); return m; }
  const foot = () => (own.inf || 0) + (own.eng || 0) + (own.rpg || 0) * .5, pay = FL.income(s, me);
  if (s.opt.tech && P.tech && rnd() < P.tech * .5 && te.money > 700 && s.round > 4) { const L = Object.keys(FL.TECH).filter(k => !te.tech[k] && (!FL.TECH[k].need || te.tech[FL.TECH[k].need]) && FL.techPrice(s, me, k) < te.money * .75 && !(k === 'keel' && !own.ship && !own.battle && !own.sub) && !(k === 'wings' && !own.heli && !own.jet && !own.bomber)); if (L.length) go({ k: 'tech', t: L[Math.floor(rnd() * L.length)] }); }
  const known = foes.filter(e => s.units.includes(e)), sum = known.reduce((a, e) => a + U[e.t].cost * e.hp, 0) || 1, sea = [...s.t].filter(c => T[c].sea).length / s.t.length;
  const rate = k => { const K = U[k]; let off = 0, vul = 0; for (const e of known) { const w = U[e.t].cost * e.hp / sum; off += K.a[FL.cls(e)] / 100 * w; vul += U[e.t].a[K.cl] / 100 * (K.arm || 1) * w; }
    if (sum < 4000) { off = off * .5 + (K.a[0] + K.a[1] + K.a[2]) / 600; vul = vul * .5 + .2; } let v = (.12 + off) / (.45 + vul) * (K.still ? 1.15 : K.r[1] > 1 ? 1.1 : 1) / (1 + .3 * (own[k] || 0) * K.cost / 500); if (k === 'shield') v = (own.tank || 0) + (own.heavy || 0) + (own.walker || 0) > 2 && !own.shield ? .9 : 0; if (K.mc === 6) v *= sea > .25 ? 1 : .15; if (k === 'eng') v *= own.eng ? .1 : .5; if (K.take) v *= .8; if (te.money < 1600) v *= Math.pow(500 / K.cost, P.thrift || .3); return v * (1 + (rnd() - .5) * P.noise / 90); };
  for (const b of shops) {
    if (rnd() > P.buy) continue; const L = FL.shop(s, me, b), want = Math.min(free.length, 3 + s.b.length / s.teams.length * .5); if (!L.length) continue;
    if (L.includes('inf') && foot() < want && te.money >= 100 && (foot() < 2 || rnd() < .75)) { if (go({ k: 'buy', at: b.i, t: 'inf' })) { own.inf = (own.inf || 0) + 1; continue; } }
    if (B[b.k].make === 'foot' && (foot() >= want || shops.some(q => q !== b && B[q.k].make === 'land')) && te.money < 1500) continue;
    let top = null, tv = -1; for (const k of L) { const c = FL.price(s, me, k); if (c > te.money + (P.save ? pay : 0)) continue; const v = rate(k); if (v > tv) { tv = v; top = k; } }
    if (!top) continue; if (FL.price(s, me, top) > te.money) { if (B[b.k].make === 'land') break; continue; } if (go({ k: 'buy', at: b.i, t: top })) own[top] = (own[top] || 0) + 1;
  }
}

/* how good does the war look for one army? */
AI.worth = (s, me) => {
  if (s.over) return s.teams[me].side === s.over.side ? 1e6 : -1e6; let v = 0;
  for (const u of s.units) { const c = U[u.t].cost * (u.hp + 1) / 11 * (1 + FL.level(u) * .05); if (u.team === me) v += c; else if (FL.war(s, u.team, me)) v -= c * .9; }
  for (const b of s.b) { const c = b.k === 'hq' ? 2500 : 220 + B[b.k].pay * 2; if (b.o === me) v += b.s >= 0 ? -c : c; else if (b.o >= 0 && FL.war(s, b.o, me)) v -= b.s === me ? -c : c * .8; } return v + s.teams[me].money * .7;
};
AI.view = (s, me) => { const c = FL.copy(s, u => FL.sees(s, me, u)); c.fog = 0; for (const u of c.units) if (u.team !== me) u.shown = 1; return c; };
/* one whole turn. Expert tries several plans, lets the strongest enemy answer, and takes the best one */
AI.plan = (real, me, lvl = 2, ms = 1500) => {
  const L = AI.LEVEL[lvl] || AI.LEVEL[2], P0 = Object.assign({ care: .85, side: 0 }, L), t0 = Date.now(); if (L.looks < 2) return Think(AI.view(real, me), me, P0);
  const tries = [{}, { fear: .15, care: .6 }, { fear: .8, care: 1 }, { side: 14 }, { side: -14 }]; let top = null, tv = -Infinity;
  for (const t of tries) {
    const s = AI.view(real, me); s.seed += tries.indexOf(t); const plan = Think(s, me, Object.assign({}, P0, t)); let v;
    if (!s.over) { FL.act(s, { k: 'end' }); let g = 0; while (!s.over && s.turn !== me && g++ < 6) { const w = s.turn; if (FL.war(s, w, me)) { for (const u of s.units) u.shown = 1; Think(s, w, Object.assign({}, P0, { looks: 1, tech: 0 })); } if (!s.over) FL.act(s, { k: 'end' }); } }
    v = AI.worth(s, me); if (v > tv) { tv = v; top = plan; } if (Date.now() - t0 > ms) break;
  }
  return top;
};

/* ---------- talking: truce, betrayal, presents ---------- */
AI.power = (s, t) => FL.army(s, t) + 350 * FL.cities(s, t) + s.teams[t].money * .5;
AI.likes = (s, me, other) => { const C = AI.CHAR[s.teams[me].gen] || AI.CHAR.ada, n = s.teams.length, a = AI.power(s, me), b = AI.power(s, other), third = s.teams.filter(t => !t.out && t.id !== other && FL.war(s, t.id, me)).reduce((m, t) => Math.max(m, AI.power(s, t.id)), 0); return s.mood[me * n + other] * C.gift * .8 + C.truce + (b / (a + 1) - 1) * 30 + (third ? (third / (a + 1) - .6) * 35 : -45); };
AI.says = (s, me, to, seed) => { // what a computer army wants to say at the start of its turn: null, or { k: 'offer' | 'war', to }
  const C = AI.CHAR[s.teams[me].gen]; if (!C || !s.opt.dip || s.round < 3) return null; const L = s.teams.filter(t => !t.out && t.id !== me && !FL.friends(s, t.id, me)); if (L.length < 2) { const t = L[0]; return t && !FL.war(s, t.id, me) ? { k: 'war', to: t.id } : null; }
  for (const t of L) { const v = AI.likes(s, me, t.id), r = Math.abs(Math.sin(seed * 12.9898 + me * 78.233 + t.id * 37.7) * 43758.5453) % 1; if (FL.war(s, t.id, me)) { if (v > 12 && r < .3) return { k: 'offer', to: t.id }; } else if (r < C.sly * .16 && AI.power(s, me) > AI.power(s, t.id) * 1.25) return { k: 'war', to: t.id }; } return null;
};
root.AI = AI; if (typeof module !== 'undefined') module.exports = AI;
if (typeof importScripts === 'function' && !root.document) root.onmessage = e => { const s = FL.wake(e.data.s); let p = []; try { p = AI.plan(s, e.data.me, e.data.lvl, e.data.ms); } catch (x) { p = []; } root.postMessage({ id: e.data.id, p }); };
})(typeof self !== 'undefined' ? self : globalThis);
