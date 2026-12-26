'use strict';
/* Pocket Brigade: the rules of a fight. Knows nothing about the page, so it also runs in Node, where computer players test it.
   A fight F is plain data (can be saved, copied, undone). Everything that happens goes to PB.out, the page turns it into pictures. */
globalThis.PB = globalThis.PB || {};
{
  const PB = globalThis.PB, CARDS = PB.CARDS;

  /* ---------- reading the data lines ---------- */
  const NUM = /^(-?\d+)?(?:\/(\d+))?(?:\+?(\d+)(?:\/(\d+))?\*(\w+))?$/, TO = { all: 1, rnd: 1, team: 1, self: 1 };
  function one(s) {
    s = s.trim(); const o = {}; let m;
    if (s[0] === '+') { o.only = 1; s = s.slice(1); } else if (s[0] === '-') { o.only = 0; s = s.slice(1); }
    if (s[0] === '@') {
      m = /^@(\w+)(?:([=%])(\d+))?\s+(.*)$/.exec(s); o.op = 'on'; o.trig = m[1];
      if (m[2] === '=') o.at = +m[3]; if (m[2] === '%') o.every = +m[3];
      o.fx = m[4].split('&').map(one); return o;
    }
    if (s[0] === '[') { m = /^\[(\w+)\]\s+(.*)$/.exec(s); o.op = 'if'; o.cond = m[1]; o.fx = m[2].split('&').map(one); return o; }
    o.n = o.nu = 1;
    for (const w of s.split(' ')) {
      if (!o.op) o.op = w;
      else if ((m = /^x(\d*)(?:\/(\d+))?([a-z]\w*)?$/.exec(w))) { o.t = +(m[1] || 1); o.tu = +(m[2] || m[1] || 1); o.tsrc = m[3]; }
      else if (TO[w]) o.to = w;
      else if ((m = NUM.exec(w))) {
        o.n = m[1] !== undefined ? +m[1] : 0; o.nu = m[2] !== undefined ? +m[2] : o.n;
        if (m[3]) { o.per = +m[3]; o.peru = m[4] ? +m[4] : o.per; o.src = m[5]; }
      } else o.arg = w;
    }
    return o;
  }
  const memo = {};
  const fx = PB.fx = s => memo[s] || (memo[s] = s && s.trim() ? s.split(',').map(one) : []);
  const has = PB.has = (card, op) => fx(CARDS[card.c].src).some(o => o.op === op && (o.only === undefined || o.only === (card.u ? 1 : 0)));
  // the first number of a card is the one that grows
  const mainOp = d => d.main !== undefined ? d.main : (d.main = fx(d.src).find(o => o.op === 'dmg' || o.op === 'armor' || o.op === 'toxin') || null);

  /* ---------- luck, always the same for the same start number ---------- */
  const rnd = PB.rnd = F => { F.r = (F.r + 0x6D2B79F5) | 0; let t = Math.imul(F.r ^ F.r >>> 15, 1 | F.r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = PB.pick = (F, a) => a[Math.floor(rnd(F) * a.length)];
  const shuffle = PB.shuffle = (F, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(F) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  PB.hash = (...p) => { let h = 2166136261; for (const c of p.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) | 0; };
  const clone = PB.clone = o => { if (Array.isArray(o)) { const a = new Array(o.length); for (let i = 0; i < a.length; i++) a[i] = clone(o[i]); return a; } if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = clone(o[k]); return r; } return o; };

  PB.out = null;
  const emit = e => { if (PB.out) PB.out.push(e); };
  const alive = PB.alive = F => F.foes.filter(f => !f.dead);
  const mod = (F, k) => F.mods[k] || 0;
  const S = (u, k) => u.s[k] || 0;
  const who = (F, u) => u === F.me ? -1 : F.foes.indexOf(u);
  const show = (F, u) => ({ w: who(F, u), hp: u.hp, armor: u.armor });

  /* ---------- damage ---------- */
  function hurtUnit(F, t, d, how) {   // Armor first, then health
    if (S(t, 'bubble') && d > 0) { t.s.bubble--; emit({ t: 'bubble', ...show(F, t) }); return 0; }
    const stop = Math.min(t.armor, d); t.armor -= stop; let loss = d - stop;
    if (t === F.me && mod(F, 'maxhit')) loss = Math.min(loss, mod(F, 'maxhit'));
    t.hp -= loss; emit({ t: 'hit', n: d, stop, loss, how, ...show(F, t) });
    if (loss > 0) hurtNow(F, t, loss); return loss;
  }
  function lose(F, t, n, how) { if (n <= 0 || t.dead) return; t.hp -= n; emit({ t: 'hit', n, stop: 0, loss: n, how, ...show(F, t) }); hurtNow(F, t, n); }
  function hurtNow(F, t, n) {
    if (t === F.me) {
      F.cnt.lost += n;
      if (t.hp <= 0 && mod(F, 'revive') && !F.revived) { F.revived = 1; t.hp = Math.round(t.max * mod(F, 'revive') / 100); emit({ t: 'heal', n: t.hp, ...show(F, t) }); }
      if (t.hp <= 0) { t.hp = 0; F.over = 'lose'; emit({ t: 'lose' }); return; }
      fire(F, 'hurt', {});
    } else {
      F.cnt.dealt += n; if (n > F.cnt.big) F.cnt.big = n;
      if (t.hp <= 0) return die(F, t);
      if (!t.half && t.hp <= t.max / 2) { t.half = 1; t.pi = 0; foeFire(F, t, 'half'); }
    }
  }
  function die(F, t, quiet) {
    if (t.dead) return; t.dead = 1; t.hp = 0; t.armor = 0; emit({ t: 'die', w: who(F, t), quiet });
    if (!quiet) { F.cnt.kills++; F.killed = 1; foeFire(F, t, 'death'); }
    for (const f of alive(F)) foeFire(F, f, 'friend');
    if (!quiet && alive(F).length) fire(F, 'kill', {});
    if (!alive(F).length && !F.over) { F.over = 'win'; fire(F, 'win', {}, 1); emit({ t: 'win' }); }
  }
  // how much one hit does: also used for the numbers on cards and over enemies
  function amount(F, from, to, v, c, first) {
    if (from === F.me) { if (c.attack) { v += S(F.me, 'power') + (first ? c.aim || 0 : 0) + (F.heat >= 5 ? 2 + mod(F, 'hot') : 0) + (c.bonus || 0); if (S(F.me, 'weak')) v *= .75; } }
    else { v = Math.round(v * F.dm) + S(from, 'power') + (first ? S(from, 'aim') : 0); if (S(from, 'weak')) v *= .75; }
    if (to) { if (S(to, 'crack') && (c.attack || to === F.me)) v *= 1.5; if (S(to, 'ghost')) v *= .5; }
    return Math.max(0, Math.floor(v));
  }
  function hit(F, from, to, v, c, first) {
    if (to.dead || F.over) return; const d = amount(F, from, to, v, c, first);
    if (from !== F.me) emit({ t: 'lunge', w: who(F, from) });
    hurtUnit(F, to, d, c.how || (c.attack ? 'attack' : 'foe'));
    if (F.over) return;
    if ((c.attack || from !== F.me) && S(to, 'spikes')) { if (from === F.me) hurtUnit(F, F.me, S(to, 'spikes'), 'spikes'); else if (!from.dead) hurtUnit(F, from, S(to, 'spikes'), 'spikes'); }
    if (to !== F.me && !to.dead) foeFire(F, to, 'hit');
  }

  /* ---------- what cards, gadgets and enemies can do ---------- */
  const source = (F, k, c) => k === 'armor' ? F.me.armor : k === 'heat' ? F.heat : k === 'drones' ? F.drones.length : k === 'hand' ? F.hand.length - (c.look ? 1 : 0) : k === 'attacks' ? F.cnt.att
    : k === 'toxin' ? (F.foes[c.tgt] ? S(F.foes[c.tgt], 'toxin') : 0) : k === 'cooled' ? (c.look ? F.heat : F.cooled) : k === 'fuel' ? (c.x || 0) : 0;
  const val = PB.val = (F, o, c) => (c.up ? o.nu : o.n) + (o.per ? (c.up ? o.peru : o.per) * source(F, o.src, c) : 0) + (c.grow && o === c.main ? c.grow : 0);
  const times = PB.times = (F, o, c) => (o.t ? (c.up ? o.tu : o.t) : 1) * (o.tsrc ? source(F, o.tsrc, c) : 1);
  const isFoe = c => c.foe !== undefined;
  const test = PB.test = (F, k, c) => { const t = F.foes[c.tgt], m = /^(\D+)(\d+)$/.exec(k);
    if (m) return (m[1] === 'heat' ? F.heat : m[1] === 'armor' ? F.me.armor : m[1] === 'drones' ? F.drones.length : 0) >= +m[2];
    return k === 'combo' ? F.cnt.att > 0 : k === 'low' ? F.me.hp <= F.me.max / 2 : k === 'hot' ? F.heat >= 5 : k === 'kill' ? !!F.killed : t ? S(t, k) > 0 : false; };
  function aims(F, o, c) {   // who gets it
    if (isFoe(c)) return o.to === 'self' ? [F.foes[c.foe]] : [F.me];
    if (o.to === 'all') return alive(F);
    const t = F.foes[c.tgt]; if (o.to !== 'rnd' && t && !t.dead) return [t];
    if (o.to !== 'rnd' && c.card) return [];
    const a = alive(F); return a.length ? [pick(F, a)] : [];
  }
  function give(F, u, k, n) { if (!n || u.dead) return; u.s[k] = (u.s[k] || 0) + n; if (!u.s[k]) delete u.s[k]; emit({ t: 'st', k, n, ...show(F, u) }); }
  const mine = k => (F, o, c, v) => { for (const u of isFoe(c) ? (o.to === 'team' ? alive(F) : [F.foes[c.foe]]) : [F.me]) give(F, u, k, v); };
  const theirs = k => (F, o, c, v) => { for (const u of aims(F, o, c)) give(F, u, k, v + (k === 'toxin' && u !== F.me ? mod(F, 'toxinplus') : 0)); };
  const newCard = (F, id, u) => ({ i: ++F.uid, c: id, u: u ? 1 : 0 });
  const toHand = (F, card) => { if (F.hand.length < 10) { F.hand.push(card); emit({ t: 'draw', i: card.i }); } else F.disc.push(card); };
  const useUp = (F, card) => { F.gone.push(card); emit({ t: 'gone', i: card.i }); fire(F, 'gone', {}); };
  const chosen = (F, from, c) => { let k = from.findIndex(x => x.i === c.pick); if (k < 0) k = from.length - 1; return k; };
  function crash(F, o, c, v, to) {
    const d = F.drones.shift(); if (!d) return;
    const a = alive(F), t = to && !to.dead ? to : a.length ? pick(F, a) : null; emit({ t: 'crash', k: d.k, w: t ? who(F, t) : -2 });
    if (t) hit(F, F.me, t, v * (d.n + S(F.me, 'signal')), { ...c, how: 'crash' });
  }
  function dronesAct(F) {
    for (const d of F.drones.slice()) {
      if (F.over) return; const n = d.n + S(F.me, 'signal'), a = alive(F); emit({ t: 'drone', k: d.k, d: F.drones.indexOf(d) });
      if (d.k === 'gun') hit(F, F.me, a.reduce((x, y) => y.hp < x.hp ? y : x), n, { how: 'drone' });
      else if (d.k === 'zap') { for (const t of a) hit(F, F.me, t, n, { how: 'drone' }); }
      else if (d.k === 'shield') { F.me.armor += n; emit({ t: 'armor', n, ...show(F, F.me) }); }
    }
  }
  const OPS = {
    dmg(F, o, c, v) {
      const n = times(F, o, c);
      for (let i = 0; i < n && !F.over; i++) {
        if (isFoe(c)) { const f = F.foes[c.foe]; if (f.dead) return; hit(F, f, F.me, v, c, i === 0); if (i === 0 && S(f, 'aim')) delete f.s.aim; continue; }
        for (const t of aims(F, o, c)) hit(F, F.me, t, v, c, i === 0); if (i === 0) c.aim = 0;
      }
    },
    armor(F, o, c, v) {
      const us = isFoe(c) ? (o.to === 'team' ? alive(F) : [F.foes[c.foe]]) : [F.me];
      if (c.card) { v += S(F.me, 'grit'); if (S(F.me, 'rusty')) v = Math.floor(v * .75); }
      for (const u of us) if (v > 0 && !u.dead) { u.armor += v; emit({ t: 'armor', n: v, ...show(F, u) }); }
    },
    draw: (F, o, c, v) => draw(F, v), fuel(F, o, c, v) { F.fuel = Math.max(0, F.fuel + v); emit({ t: 'fuel', n: v }); },
    weak: theirs('weak'), crack: theirs('crack'), rusty: theirs('rusty'), toxin: theirs('toxin'), stun: theirs('stun'), jam: theirs('jam'), leak: theirs('leak'),
    power: mine('power'), grit: mine('grit'), aim: mine('aim'), plate: mine('plate'), spikes: mine('spikes'), dug: mine('dug'), signal: mine('signal'), bubble: mine('bubble'), later: mine('later'), echo: mine('echo'), regen: mine('regen'), ghost: mine('ghost'),
    heat(F, o, c, v) {
      F.heat += v; emit({ t: 'heat', n: v, h: F.heat }); if (F.heat < 10) return;
      fire(F, 'over', {}); emit({ t: 'over' }); F.heat = 0; F.cnt.over++;
      for (const t of alive(F)) hurtUnit(F, t, 10 + mod(F, 'overdmg'), 'over');
      if (!F.over || F.over === 'win') { const d = 10 - mod(F, 'overself'); if (d > 0 && !F.over) hurtUnit(F, F.me, d, 'over'); }
    },
    cool(F, o, c, v) { F.cooled = Math.min(v, F.heat); F.heat -= F.cooled; emit({ t: 'heat', n: -F.cooled, h: F.heat }); },
    drone(F, o, c, v) {
      if (F.drones.length >= 4 + mod(F, 'slots')) crash(F, o, {}, 2);
      if (F.over) return; F.drones.push({ k: o.arg, n: o.arg === 'scout' ? 2 : v }); emit({ t: 'launch', k: o.arg }); fire(F, 'launch', {});
    },
    act(F, o, c, v) { for (let i = 0; i < v; i++) dronesAct(F); if (F.drones.some(d => d.k === 'scout')) draw(F, v * F.drones.filter(d => d.k === 'scout').length); },
    boost(F, o, c, v) { for (const d of F.drones) if (d.k !== 'scout') d.n += v; emit({ t: 'boost' }); },
    double(F) { for (const d of F.drones) if (d.k !== 'scout') d.n *= 2; emit({ t: 'boost' }); },
    crash(F, o, c, v) { crash(F, o, c, v, F.foes[c.tgt]); },
    crashall(F, o, c, v) { while (F.drones.length && !F.over) crash(F, o, c, v); },
    zapdrone(F, o, c, v) { while (v-- > 0 && F.drones.length) { const d = F.drones.shift(); emit({ t: 'crash', k: d.k, w: -2 }); } },
    add(F, o, c, v) {
      for (let i = 0; i < v; i++) { const card = newCard(F, o.arg, 0);
        if (!isFoe(c)) toHand(F, card); else if (o.arg === 'glitch') { F.draw.splice(Math.floor(rnd(F) * (F.draw.length + 1)), 0, card); emit({ t: 'junk', c: o.arg }); } else { F.disc.push(card); emit({ t: 'junk', c: o.arg }); } }
    },
    useup(F, o, c) { if (F.hand.length) useUp(F, F.hand.splice(chosen(F, F.hand, c), 1)[0]); },
    fetch(F, o, c) { if (F.disc.length) toHand(F, F.disc.splice(chosen(F, F.disc, c), 1)[0]); },
    tune(F, o, c) { if (!F.hand.length) return; const x = F.hand[chosen(F, F.hand, c)]; if (CARDS[x.c].type !== 'J') { x.u = 1; emit({ t: 'tune', i: x.i }); } },
    copy(F, o, c) { if (!F.hand.length) return; const x = F.hand[chosen(F, F.hand, c)]; toHand(F, { ...x, i: ++F.uid }); },
    gift(F, o, c, v) { const l = PB.pool(F.who, F.lock).filter(d => d.rar !== 'b'); for (let i = 0; i < v; i++) toHand(F, { ...newCard(F, pick(F, l).id), free: F.turn }); },
    clean(F, o, c) { const j = F.hand.filter(x => CARDS[x.c].type === 'J'); F.hand = F.hand.filter(x => !j.includes(x)); for (const x of j) useUp(F, x); if (j.length) draw(F, j.length); },
    shed(F, o, c, v) { const h = F.hand; F.hand = []; for (const x of h) useUp(F, x); OPS.armor(F, o, c, v * h.length); },
    strip(F, o, c) { for (const t of aims(F, o, c)) if (t.armor) { t.armor = 0; emit({ t: 'strip', ...show(F, t) }); } },
    burst(F, o, c) { for (const t of aims(F, o, c)) lose(F, t, S(t, 'toxin'), 'toxin'); },
    heal(F, o, c, v) { for (const u of isFoe(c) ? (o.to === 'team' ? alive(F) : [F.foes[c.foe]]) : [F.me]) { const n = Math.min(v, u.max - u.hp); if (n > 0 && !u.dead) { u.hp += n; emit({ t: 'heal', n, ...show(F, u) }); } } },
    maxhp(F, o, c, v) { F.me.max += v; F.me.hp += v; emit({ t: 'heal', n: v, ...show(F, F.me) }); },
    hurt(F, o, c, v) { lose(F, F.me, v, 'self'); },
    call(F, o, c, v) { for (let i = 0; i < v; i++) if (alive(F).length < 4) enter(F, o.arg); },
    split(F, o, c, v) { const f = F.foes[c.foe]; f.dead = 1; f.hp = 0; emit({ t: 'die', w: c.foe, quiet: 1 }); for (let i = 0; i < v; i++) enter(F, o.arg, c.foe + 1 + i); },
    die(F, o, c) { die(F, F.foes[c.foe], 1); }
  };
  function act(F, list, c) {
    for (const o of list) {
      if (F.over === 'lose' || (F.over && !c.after)) return;
      if (o.only !== undefined && o.only !== (c.up ? 1 : 0)) continue;
      if (o.op === 'if') { if (test(F, o.cond, c)) act(F, o.fx, c); } else if (OPS[o.op]) OPS[o.op](F, o, c, val(F, o, c));
    }
  }
  // things that wait for something to happen: played Systems and your gadgets
  function fire(F, trig, c, after) {
    F.cnt['@' + trig] = (F.cnt['@' + trig] || 0) + 1;
    for (const s of F.sys.concat(F.gad)) for (const o of s.c ? fx(CARDS[s.c].src) : PB.GADGETS[s.id].fx) {
      if (o.op !== 'on' || o.trig !== trig || (o.only !== undefined && o.only !== (s.u ? 1 : 0))) continue;
      if (o.at && F.cnt['@' + trig] !== o.at) continue;
      if (o.every) { s.n = (s.n || 0) + 1; if (s.n % o.every) continue; }
      if (F.over && !after) return;
      emit({ t: 'fire', id: s.id, c: s.c }); act(F, o.fx, { ...c, card: null, attack: false, up: s.u, after });
    }
  }
  function foeFire(F, f, trig) {
    for (const o of PB.FOES[f.id].pas) if (o.op === 'on' && o.trig === trig) {
      if (o.every) { f.n = (f.n || 0) + 1; if (f.n % o.every) continue; }
      if (F.over) return; act(F, o.fx, { foe: F.foes.indexOf(f) });
    }
  }

  /* ---------- the course of a fight ---------- */
  function draw(F, n) {
    for (let i = 0; i < n && F.hand.length < 10; i++) {
      if (!F.draw.length) { if (!F.disc.length) return; F.draw = shuffle(F, F.disc); F.disc = []; emit({ t: 'shuffle' }); }
      const card = F.draw.pop(); F.seen++; F.hand.push(card); emit({ t: 'draw', i: card.i });
      for (const o of fx(CARDS[card.c].src)) if (o.op === 'on' && o.trig === 'drawn') act(F, o.fx, { card });
      if (CARDS[card.c].type === 'J') fire(F, 'junk', {});
    }
  }
  function plan(F, f) {   // what will it do next? Never the same more than two times in a row, if it has a choice
    const d = PB.FOES[f.id], p = f.half && d.pat2 ? d.pat2 : d.pat, w = f.pi < p.first.length ? p.first[f.pi] : p.loop[(f.pi - p.first.length) % p.loop.length];
    let l = [...w]; if (l.length > 1 && f.h1 === f.h2) l = l.filter(x => x !== f.h1);
    f.plan = l.length > 1 ? pick(F, l) : l[0]; f.h2 = f.h1; f.h1 = f.plan; f.pi++;
  }
  function enter(F, id, at) {
    const d = PB.FOES[id], hp = Math.round((d.hp[0] + Math.floor(rnd(F) * (d.hp[1] - d.hp[0] + 1))) * F.hm), f = { id, hp, max: hp, armor: 0, s: {}, pi: 0, k: ++F.uid };
    if (at === undefined) F.foes.push(f); else F.foes.splice(at, 0, f);
    emit({ t: 'enter', w: F.foes.indexOf(f), k: f.k, hp }); act(F, d.start, { foe: F.foes.indexOf(f) }); plan(F, f);
  }
  // o: who, hp, max, deck [{c,u}], gad [ids], lock (cards not found yet), hm / dm: how much health and damage enemies have
  PB.fight = (o, foes, seed) => {
    const F = { r: seed | 0, who: o.who, lock: o.lock, hm: o.hm || 1, dm: o.dm || 1, turn: 0, fuel: 0, heat: 0, cooled: 0, seen: 0, uid: 0, over: '', me: { hp: o.hp, max: o.max, armor: 0, s: {} }, drones: [], hand: [], draw: [], disc: [], gone: [], foes: [], sys: [], mods: {}, revived: o.revived,
      gad: o.gad.map(id => ({ id })), cnt: { att: 0, cards: 0, played: 0, lost: 0, dealt: 0, big: 0, kills: 0, over: 0 } };
    for (const g of F.gad) for (const m of PB.GADGETS[g.id].fx) if (m.op === 'mod') F.mods[m.arg] = (F.mods[m.arg] || 0) + m.n;
    F.draw = shuffle(F, o.deck.map(c => newCard(F, c.c, c.u))); const r = F.draw.filter(c => has(c, 'ready')); if (r.length) F.draw = F.draw.filter(c => !r.includes(c)).concat(r);
    for (const id of foes) enter(F, id);
    if (o.foePower) for (const f of F.foes) give(F, f, 'power', o.foePower);
    fire(F, 'start', {}); startTurn(F); return F;
  };
  function startTurn(F) {
    const me = F.me; F.turn++; F.cnt.att = F.cnt.cards = 0;
    if (S(me, 'dug')) give(F, me, 'dug', -1); else if (F.turn > 1 && !mod(F, 'keep')) me.armor = Math.min(me.armor, mod(F, 'keeparmor'));
    emit({ t: 'turn', n: F.turn, ...show(F, me) });
    if (S(me, 'toxin')) { lose(F, me, S(me, 'toxin'), 'toxin'); if (F.over) return; give(F, me, 'toxin', -1); }
    if (S(me, 'regen')) { OPS.heal(F, {}, {}, S(me, 'regen')); give(F, me, 'regen', -1); }
    F.fuel = Math.max(0, 3 + mod(F, 'fuel') + S(me, 'later') - S(me, 'leak') + (mod(F, 'fuelkeep') ? F.fuel : 0)); delete me.s.later; delete me.s.leak;
    const n = 5 + mod(F, 'hand') + F.drones.filter(d => d.k === 'scout').length - S(me, 'jam'); delete me.s.jam;
    draw(F, Math.max(1, n)); fire(F, 'turn', {});
  }
  PB.cost = (F, card) => { const d = CARDS[card.c], c = card.u ? d.costU : d.cost; return c === '-' ? null : card.free === F.turn && c !== 'X' ? 0 : c === 'X' ? 'X' : +c; };
  // does it need an enemy to aim at? does it want one of your cards?
  const FOEOP = { dmg: 1, weak: 1, crack: 1, toxin: 1, stun: 1, strip: 1, burst: 1, crash: 1 };
  PB.needsFoe = card => fx(CARDS[card.c].src).some(o => (FOEOP[o.op] && !o.to) || o.src === 'toxin');
  PB.needsPick = (F, card) => { for (const o of fx(CARDS[card.c].src)) if (o.op === 'useup' || o.op === 'tune' || o.op === 'copy' || o.op === 'fetch') {
    const from = o.op === 'fetch' ? F.disc : F.hand.filter(x => x.i !== card.i && (o.op !== 'tune' || (!x.u && CARDS[x.c].type !== 'J'))); return from.length ? { op: o.op, from } : null; } return null; };
  PB.why = (F, card) => { const c = PB.cost(F, card);   // why can't I play it?
    if (c === null) return 'Junk can’t be played. It’s gone after the fight.';
    if (c !== 'X' && c > F.fuel) return 'Not enough Fuel: this needs ' + c + ', you have ' + F.fuel + '.';
    if ((has(card, 'crash') || has(card, 'crashall') || has(card, 'act') && !has(card, 'dmg') || has(card, 'double')) && !F.drones.length) return 'You have no drone in the air.';
    return ''; };
  // play card number k of your hand. tgt: number of the enemy, chosenCard: id of a card if it wants one
  PB.play = (F, k, tgt, chosenCard) => {
    const card = F.hand[k]; if (!card || F.over || PB.why(F, card)) return false;
    if (!F.foes[tgt] || F.foes[tgt].dead) tgt = F.foes.findIndex(f => !f.dead);
    const d = CARDS[card.c], cost = PB.cost(F, card), x = cost === 'X' ? F.fuel : 0, list = fx(d.src), attack = d.type === 'A'; F.fuel -= cost === 'X' ? F.fuel : cost;
    F.hand.splice(k, 1); F.killed = 0; emit({ t: 'play', i: card.i, w: PB.needsFoe(card) ? tgt : -2, type: d.type });
    const c = { card, up: card.u, tgt, x, attack, grow: card.g || 0, main: mainOp(d), pick: chosenCard, bonus: attack ? (cost === 0 ? mod(F, 'zerodmg') : cost >= 2 ? mod(F, 'bigdmg') : 0) : 0 };
    const reps = S(F.me, 'echo') && !has(card, 'echo') ? 2 : 1; if (reps > 1) give(F, F.me, 'echo', -1);
    if (d.type === 'S') { const s = { c: card.c, u: card.u }; F.sys.push(s); for (const o of list) if (o.op === 'mod') { const v = card.u ? o.nu : o.n; F.mods[o.arg] = (F.mods[o.arg] || 0) + v; } }
    for (let i = 0; i < reps; i++) { if (attack) { c.aim = S(F.me, 'aim'); delete F.me.s.aim; } act(F, list, c); }
    const g = list.find(o => o.op === 'grow'); if (g) { card.g = (card.g || 0) + (card.u ? g.nu : g.n) + mod(F, 'grow'); emit({ t: 'grow', i: card.i }); }
    F.cnt.cards++; F.cnt.played++;
    if (!F.over) {
      if (d.type !== 'S') { if (has(card, 'once')) useUp(F, card); else F.disc.push(card); } else fire(F, 'system', { tgt });
      if (attack) { F.cnt.att++; fire(F, 'attack', { tgt }); } else if (d.type === 'O') fire(F, 'order', { tgt });
      fire(F, 'card', { tgt }); for (const f of alive(F)) { foeFire(F, f, 'card'); foeFire(F, f, d.type === 'A' ? 'attack' : 'order'); }
    }
    return true;
  };
  PB.endTurn = F => {
    if (F.over) return; const me = F.me; emit({ t: 'end' });
    for (const card of F.hand.slice()) for (const o of fx(CARDS[card.c].src)) if (o.op === 'on' && o.trig === 'held') act(F, o.fx, { card });
    if (F.over) return; fire(F, 'end', {}); dronesAct(F); if (F.over) return;
    if (S(me, 'plate')) { me.armor += S(me, 'plate'); emit({ t: 'armor', n: S(me, 'plate'), ...show(F, me) }); }
    const h = F.hand; F.hand = []; for (const card of h) if (has(card, 'fleet')) useUp(F, card); else if (has(card, 'keep') || mod(F, 'handkeep')) F.hand.push(card); else F.disc.push(card);
    emit({ t: 'discard' });
    const old = {}; for (const k of ['weak', 'crack', 'rusty']) old[k] = S(me, k);
    delete me.s.echo;
    for (const f of F.foes.slice()) {   // now the enemies, one after the other
      if (f.dead || F.over) continue; f.armor = 0; const c = { foe: F.foes.indexOf(f) };
      if (S(f, 'toxin')) { lose(F, f, S(f, 'toxin'), 'toxin'); if (!f.dead && !mod(F, 'toxinstay')) give(F, f, 'toxin', -1); if (f.dead) continue; }
      if (F.over) return;
      if (S(f, 'regen')) { OPS.heal(F, {}, c, S(f, 'regen')); give(F, f, 'regen', -1); }
      if (S(f, 'stun')) { give(F, f, 'stun', -1); emit({ t: 'stunned', w: c.foe }); f.pi = Math.max(0, f.pi - 1); f.h1 = f.h2; }
      else { const m = PB.FOES[f.id].moves[f.plan]; if (m) { emit({ t: 'move', w: c.foe, name: m.name }); act(F, m.fx, c); } }
      c.foe = F.foes.indexOf(f); if (F.over) return; if (!f.dead) for (const k of ['weak', 'crack', 'ghost']) if (S(f, k) && !(k === 'ghost' && f.fresh)) give(F, f, k, -1);
      if (!f.dead) emit({ t: 'moved', ...show(F, f) });
    }
    if (F.over) return; for (const k in old) if (old[k]) give(F, me, k, -1);
    for (const f of alive(F)) { if (F.turn >= 14) give(F, f, 'power', 2); plan(F, f); }   // nobody waits forever
    startTurn(F);
  };
  // using a supply (one-time things): same words as cards
  PB.use = (F, id, tgt) => { if (F.over) return false; const d = PB.SUPPLIES[id]; if (!F.foes[tgt] || F.foes[tgt].dead) tgt = F.foes.findIndex(f => !f.dead); emit({ t: 'use', id }); F.killed = 0; act(F, d.fx, { tgt, how: 'supply' }); if (d.src.includes('tune')) for (const x of F.hand) if (CARDS[x.c].type !== 'J') x.u = 1; return true; };
  // what an enemy will do, for the sign over its head
  PB.intent = (F, f) => {
    const m = PB.FOES[f.id].moves[f.plan], r = { name: m ? m.name : '', n: 0, t: 0 }; if (!m) return r; if (S(f, 'stun')) return { name: 'Stunned', n: 0, t: 0, stun: 1 };
    for (const o of m.fx) { const c = { foe: F.foes.indexOf(f) };
      if (o.op === 'dmg') { r.n = amount(F, f, F.me, o.n, c, false); r.t = times(F, o, c); r.sum = r.n * (r.t - 1) + amount(F, f, F.me, o.n, c, true); if (r.t === 1) r.n = r.sum; }
      else if (o.op === 'armor') r.armor = 1; else if (/^(weak|crack|rusty|toxin|jam|leak|add|zapdrone|stun)$/.test(o.op)) r.bad = 1; else if (/^(call|split)$/.test(o.op)) r.call = 1; else if (o.op === 'die') r.boom = 1; else r.good = 1; }
    return r; };
  // try a card on a copy: what would it do?
  PB.look = (F, k, tgt, pickCard) => { const G = clone(F), o = PB.out; PB.out = null; const ok = PB.play(G, k, tgt, pickCard); PB.out = o; return ok ? { F: G, luck: G.r !== F.r || G.seen !== F.seen } : null; };
  PB.amount = amount;
  // the cards somebody can get: own ones and the ones for everybody, without those not found yet
  PB.pool = (w, lock) => Object.values(CARDS).filter(d => (d.who === w || d.who === 'all') && d.rar !== 't' && !(lock && lock.includes(d.id)));
}
