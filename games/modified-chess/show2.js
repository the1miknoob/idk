// Modified Chess: what the newer battles show on the board. game.js calls this for the battles of battles2.js:
//   paint     the ground under the pieces: rails, asteroids, the black hole, mirrors and the laser's way, roads…
//   play      shows a special action (full steam, a tractor beam, turning a mirror…); null: game.js does it like always
//   after     what happens by itself after a move: the train rolls, the hole pulls, the laser fires, the trucks drive
//   then      a last touch, once the new position is on the board · tell: the lines for the battle report
(function () {
  'use strict';
  const R = window.CVT, NEWS = window.CVT_NEW, B = R.NEW, C = B.C, N = R.N, T = u => R.TANKS[u.k];
  const XY = i => { const [x, y] = R.xy(i); return [y * 100 + 50, (N - 1 - x) * 100 + 50]; };   // the middle of a square on the 800×800 drawing under the pieces
  const angle = (a, b) => { const [ax, ay] = R.xy(a), [bx, by] = R.xy(b); return Math.atan2(by - ay, bx - ax) * 57.2958; };   // (0: up the board, 90: right)
  const far = (a, b) => Math.max(Math.abs(a % N - b % N), Math.abs(Math.floor(a / N) - Math.floor(b / N)));
  const chev = (x, y, rot, cls) => `<path class="chev ${cls || ''}" d="M-10 7 L0 -7 L10 7" transform="translate(${x} ${y}) rotate(${rot.toFixed(0)})"/>`;
  const between = (a, b, cls) => { const [x1, y1] = XY(a), [x2, y2] = XY(b); return chev((x1 + x2) / 2, (y1 + y2) / 2, angle(a, b), cls); };

  // ---------- the ground ----------
  const STARS = (() => { let s = 7, h = ''; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 90; k++) h += `<circle cx="${Math.round(rnd() * 800)}" cy="${Math.round(rnd() * 800)}" r="${(.8 + rnd() * 2.2).toFixed(1)}" fill="${['#fff', '#cfd8ff', '#ffe9c2'][k % 3]}" opacity="${(.3 + rnd() * .5).toFixed(2)}"/>`; return `<g>${h}</g>`; })();
  const ROCK = '<path d="M-35 -8 L-22 -29 L6 -35 L29 -20 L37 6 L22 30 L-6 35 L-31 21 Z"/><path class="sh" d="M-34 -6 L-31 21 L-6 35 L22 30 L36 7 Q20 22 -4 19 Q-24 15 -34 -6 Z"/><circle cx="-9" cy="-11" r="8"/><circle cx="14" cy="3" r="5.5"/><circle cx="-13" cy="13" r="4.5"/><circle cx="9" cy="-22" r="4"/>';
  const CRYSTAL = '<ellipse cx="0" cy="33" rx="32" ry="8" fill="rgba(0,0,0,.28)"/><path d="M-6 32 L-32 28 L-27 5 L-15 -9 L-3 9 Z"/><path d="M8 32 L32 28 L29 9 L18 -4 L5 10 Z"/><path class="m" d="M-14 34 L-17 -12 L0 -39 L17 -12 L14 34 Z"/><path class="hl" d="M-17 -12 L0 -3 L17 -12 M0 -3 V34"/>';
  const LEVER = sw => `<circle class="lb" r="33"/><rect class="lp" x="-24" y="11" width="48" height="13" rx="4"/><path class="lh" d="M0 15 L${sw ? -17 : 17} -17"/><circle class="lk" cx="${sw ? -18 : 18}" cy="-20" r="8.5"/>`;
  const MIRROR = '<circle class="mb" r="31"/><g class="mir"><rect x="-43" y="-8" width="86" height="16" rx="6"/><path d="M-37 -2.5 H37"/><path class="g" d="M-20 3 H-4 M4 3 H9"/></g>';
  const mirrorAt = (i, o) => { const [x, y] = XY(i); return `<g transform="translate(${x} ${y})"><g data-m="${i}" style="transform:rotate(${o ? 45 : -45}deg)">${MIRROR}</g></g>`; };
  const at = (i, inner, cls) => { const [x, y] = XY(i); return `<g class="${cls || ''}" transform="translate(${x} ${y})">${inner}</g>`; };
  const each = (st, kind, f) => (st.terrain || []).map((g, i) => (typeof kind === 'string' ? g === kind : kind[g]) ? f(i, g) : '').join('');
  const mechPic = (k, colors, flip) => `<svg class="tk" viewBox="0 0 100 100" style="${colors}"><use href="#t-${NEWS.LOOK[k].draw}"${flip ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}/></svg>`;
  const EMPTY_PAINT = '--tb:#9aa0ab;--ts:#737985;--tt:#3a3e47;--tw:#dfe7ee', MY_PAINT = '--tb:#f4f1e7;--ts:#c9c4b4;--tt:#4b505c;--tw:#8fd0f2';
  const beamLine = b => { const p = [XY(b.from)].concat(b.path.map(XY)); if (b.out) { const [x, y] = p[p.length - 1]; p.push([x + b.out[1] * 50, y - b.out[0] * 50]); } return p.map(q => q.join(',')).join(' '); };
  const HOLE = (() => { const arm = (k, c, w, r) => `<path d="M400 ${300 - r} C ${400 + r * .62} ${300 - r * 1.02} ${400 + r * 1.06} ${300 - r * .42} ${400 + r * .98} ${300 + r * .22}" stroke="${c}" stroke-width="${w}" transform="rotate(${k} 400 300)"/>`; let h = ''; for (let k = 0; k < 6; k++) h += arm(k * 60, ['#ffcf7a', '#ff9a4a', '#b06bff'][k % 3], 15, 84) + arm(k * 60 + 26, ['#7f6bff', '#ffb35c', '#ff7a5c'][k % 3], 7, 102); return `<circle cx="400" cy="300" r="112" fill="#0b0c20"/><circle cx="400" cy="300" r="106" fill="#3b2360"/><g class="spin">${h}</g><circle cx="400" cy="300" r="72" fill="#ffd98a"/><circle cx="400" cy="300" r="66" fill="#050510"/>`; })();
  const CLOCK = `<g class="bigclock"><circle cx="400" cy="400" r="236"/>${Array.from({ length: 12 }, (_, k) => `<path d="M400 176 V${k % 3 ? 200 : 216}" transform="rotate(${k * 30} 400 400)"/>`).join('')}<path d="M400 400 L400 260 M400 400 L494 452"/></g>`;

  const PAINT = {
    train(st) {
      const sw = st.x.sw, { loop, short } = R.ARMIES.train.rails, run = B.trainLine(st.cells, st.x).length > 0, route = new Set(), next = [];
      for (let q = loop[0]; !route.has(q); q = B.railNext(q, sw)) route.add(q);
      B.railsAhead(st, C.roll, sq => next.push(sq));
      const track = d => `<path class="bal" d="${d}"/><path class="ties" d="${d}"/><path class="rail" d="${d}"/><path class="bal in" d="${d}"/><path class="ties in" d="${d}"/>`;
      const go = (a, b, on) => between(a, b, run && next.includes(b) && on ? 'next' : on && run ? '' : 'off');
      return `${track('M400 150 Q450 150 450 200 V400 Q450 450 400 450')}${track('M190 150 H610 Q650 150 650 190 V410 Q650 450 610 450 H190 Q150 450 150 410 V190 Q150 150 190 150 Z')}
        ${loop.map((q, k) => go(q, loop[(k + 1) % loop.length], route.has(loop[(k + 1) % loop.length]) && route.has(q) && !(sw && q === short[0]))).join('')}${short.slice(1).map((q, k) => go(short[k], q, !!sw)).join('')}${each(st, 'lever', i => at(i, LEVER(sw), 'lever'))}`;
    },
    zerog: st => STARS + each(st, 'rock', i => { const [x, y] = XY(i); return `<g class="rock" data-rock="${i}" transform="translate(${x} ${y}) rotate(${i * 47 % 360}) scale(${[1, .92, 1.06][i % 3]})">${ROCK}</g>`; }),
    blackhole(st) {
      const r = st.x.reach; let arrows = '';
      for (let i = 0; i < N * N; i++) if (B.RINGS[i] && B.RINGS[i] <= r) { const [x, y] = XY(i); arrows += chev(x, y, angle(i, B.inward(i)), B.RINGS[i] === 1 ? 'pull' : 'pull two'); }
      return `${STARS}<g class="hole">${HOLE}</g>${arrows}`;
    },
    time: st => CLOCK + each(st, 'crystal', i => at(i, CRYSTAL, 'crystal')),
    laser(st) {
      const b = B.beam(st.cells, st.x.m);
      return `${b ? `<polyline class="ray b" points="${beamLine(b)}"/><polyline class="ray" points="${beamLine(b)}"/>` : ''}${Object.entries(st.x.m).map(([i, o]) => mirrorAt(+i, o)).join('')}`;
    },
    mechs: st => each(st, B.EMPTY, (i, g) => { const [x, y] = XY(i); return `<circle class="free" cx="${x}" cy="${y}" r="44"/><svg class="tk" x="${x - 48}" y="${y - 48}" width="96" height="96" viewBox="0 0 100 100" style="${EMPTY_PAINT}"><use href="#t-${NEWS.LOOK[B.EMPTY[g]].draw}"/></svg>`; }),
    fortress(st) {
      if (!st.cells.some(u => u && u.s === 't')) return '';
      const [x, y] = R.xy(st.x.at);
      return `<g class="deck" style="transform:translate(${y * 100}px,${(5 - x) * 100}px)"><rect x="3" y="3" width="294" height="294" rx="34"/><path d="M100 12 V288 M200 12 V288 M12 100 H288 M12 200 H288"/><path class="z" d="M22 50 H78 M22 66 H78 M222 50 H278 M222 66 H278 M22 234 H78 M22 250 H78 M222 234 H278 M222 250 H278 M122 42 H178 M122 58 H178 M122 242 H178 M122 258 H178 M22 142 H78 M22 158 H78 M222 142 H278 M222 158 H278"/></g>`;
    },
    ambush(st) {
      const road = y => `<rect class="road" x="${y * 100 + 12}" y="0" width="76" height="800"/><path class="line" d="M${y * 100 + 50} 34 V800"/>${Array.from({ length: 12 }, (_, k) => `<rect x="${y * 100 + 14 + (k % 6) * 12}" y="${k < 6 ? 0 : 12}" width="12" height="12" fill="${(k + (k > 5)) % 2 ? '#fff' : '#22242b'}"/>`).join('')}`;
      return st.x.cols.map(road).join('') + st.cells.map((u, i) => {
        if (!u || u.t !== 'w' || i % N === N - 1) return '';
        const [x, y] = XY(i), blocked = !!st.cells[i + 1], go = !blocked && B.escorted(st.cells, i);
        return go ? chev(x, y - 62, 0, 'go') + chev(x, y - 78, 0, 'go') : `<path class="stop" d="M${x - 8} ${y - 78} V${y - 60} M${x + 8} ${y - 78} V${y - 60}"/>`;
      }).join('');
    },
  };

  window.CVT_SHOW = api => {
    const { center, fxEl, gone, pulse, explode, explodeSmall, floatText, dust, shoot, charge, lunge, ping, shakeBoard, sound, wait, calm, elOn, unitEls, tankSVG, pieceSVG } = api;
    const board = document.getElementById('board'), units = document.getElementById('units'), squares = document.getElementById('squares'), fx = document.getElementById('fx');
    // two layers under the pieces: the drawing, and on top of it the red stripes again (so rails and roads never hide them)
    const under = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), zones = document.createElement('div');
    under.setAttribute('viewBox', '0 0 800 800'); under.setAttribute('class', 'under'); under.setAttribute('aria-hidden', 'true'); zones.className = 'squares zones';
    for (let k = 0; k < N * N; k++) zones.appendChild(document.createElement('div'));
    units.before(under, zones);
    let was = '', deckAt = '';
    const isNew = st => !!(st && NEWS.TEXT[st.army]);
    function paint(st) {
      const on = isNew(st);
      board.classList.toggle('new', on);
      board.dataset.theme = on ? NEWS.TEXT[st.army].board || '' : ''; board.dataset.army = document.getElementById('tank-army').dataset.army = on ? st.army : '';
      const html = on ? PAINT[st.army](st) : '';
      if (html !== was) {
        under.innerHTML = was = html;
        const deck = under.querySelector('.deck'), to = deck ? deck.style.transform : '';   // (the fortress' deck walks along with its parts)
        if (deck && deckAt && deckAt !== to && !calm()) deck.animate([{ transform: deckAt }, { transform: to }], { duration: 420, easing: 'ease-in-out' });
        deckAt = to;
      }
      if (on) [...squares.children].forEach((sq, k) => { zones.children[k].className = ['dk', 'danger', 'from', 'to', 'sel'].filter(c => sq.classList.contains(c)).join(' '); });
      board.classList.toggle('sealed', st.army === 'fortress' && B.fortress.sealed(st));
      const heart = { fortress: 'fcore', laser: 'emitter' }[st.army];   // without its reactor the fortress is a wreck, and without the cannon the robots are switched off
      board.classList.toggle('wrecked', !!(st.over && heart && !st.cells.some(u => u && u.k === heart)));
    }

    // ---------- the pieces and units ----------
    // your trucks, and your pieces in a mech
    function pieceHTML(u) {
      if (u.t === 'w') return tankSVG('truck') + `<div class="hp"><i></i><i${u.hurt ? ' class="gone"' : ''}></i></div>${u.hurt ? '<div class="smoking"></div>' : ''}`;
      if (u.mech) return `<div class="mymech">${mechPic(u.mech, MY_PAINT)}</div><div class="driver">${pieceSVG(u.t)}</div>${u.cd ? `<div class="reload" title="Reloading">⟳${u.cd}</div>` : ''}`;
      return '';
    }
    const pieceKey = u => (u.mech || '') + (u.cd || '') + (u.hurt ? 'h' : '');
    // small touches on a unit's element: the train's cars turn along the rails, gliding takes longer the farther it goes
    function dress(el, u, i, st) {
      if (u.s === 't' && T(u).rail && !T(u).foot) {
        const all = R.ARMIES.train.rails.loop.concat(R.ARMIES.train.rails.short), next = B.railNext(i, st.x.sw);
        if (next === undefined) return;
        const from = el._from !== undefined && el._from !== i ? el._from : all.find(q => B.railNext(q, st.x.sw) === i && far(q, i) === 1), a = angle(i, next);
        let to = a; if (from !== undefined) { let d = angle(from, i) - a; while (d > 180) d -= 360; while (d < -180) d += 360; to = a + d / 2; }   // (halfway around in a curve)
        const old = el._rot === undefined ? to : el._rot; while (to - old > 180) to -= 360; while (to - old < -180) to += 360;
        if (el._at !== i) { el._from = el._at; el._at = i; }
        el._rot = to; el.style.setProperty('--rot', to.toFixed(0) + 'deg');
      }
      if (u.s === 't' && T(u).part) el.classList.add('plate');
      if (st.army === 'zerog') { if (el._at !== undefined && el._at !== i) { const ms = 160 + 60 * far(el._at, i); el.style.transition = `transform ${ms}ms cubic-bezier(.3,.1,.6,1)`; } el._at = i; }
    }
    // a unit's lines in the box next to the board
    function stats(T, u) {
      const move = T.rail && !T.foot ? '🚂 rolls with the train' : T.glide ? `🚀 glides ${T.glide === 'all' ? 'any way' : 'along rows and columns'}` : T.part ? '🏰 part of the fortress' : T.emits ? '🔦 fires after every move' : T.float ? `🚀 flies ${T.move}` : '', more = [];
      if (T.ram) more.push('💥 rams, no matter how far'); if (T.tow) more.push(T.tow.pull ? '🧲 drags a piece closer' : '🧲 throws a piece away'); if (T.rewind) more.push('⏮ takes back a move'); if (T.trample) more.push('🐾 charges 3 squares');
      if (T.turns) more.push(`🔄 turns mirrors ${T.turns} squares away`); if (T.mech) more.push('🕹️ knock it out with a move to drive it'); if (T.pilot) more.push('🕹️ climbs into empty mechs'); if (T.part && T.core || T.emits) more.push('🎯 destroy it and you win');
      if (!T.gun && !T.special && T.reload) more.push(u.cd ? `⟳ ready in ${u.cd} turn${u.cd > 1 ? 's' : ''}` : '✅ ready'); if (T.rewind) more.push(u.cd ? `⟳ rewinds again in ${u.cd} turn${u.cd > 1 ? 's' : ''}` : '✅ ready to rewind');
      return { move, more };
    }
    const GUN = { all: 'in any straight line', orth: 'along rows and columns', diag: 'diagonally' };
    function pieceInfo(u, st) {
      if (u.t === 'w') return { pic: tankSVG('truck'), title: 'Supply truck', text: 'It drives by itself: 1 square up the board after the raiders\' turn, if one of your other pieces is right next to it and the road is free.', stats: ['🚚 needs a guard', u.hurt ? '⚠ one more hit destroys it' : '🛡️ survives 1 hit'] };
      if (u.mech) { const G = B.MECH_GUN[u.mech]; return { pic: mechPic(u.mech, MY_PAINT), title: `${R.PIECE[u.t]} in a ${R.TANKS[u.mech].name}`, text: `Still moves like a ${R.PIECE[u.t].toLowerCase()}, but can also shoot ${G.range} squares ${GUN[G.dirs]} for ${G.dmg}. The first shot that hits it only destroys the mech.`, stats: [`💥 ${R.HIT[u.t]} by moving`, `🎯 ${G.dmg} by shooting`, u.cd ? `⟳ ready in ${u.cd} turn${u.cd > 1 ? 's' : ''}` : '✅ ready to shoot'] }; }
      if (st.army === 'zerog') return { text: u.t === 'n' ? `Jumps like a chess knight and lands exactly where it wants. Hits a raider for ${R.HIT.n}.` : u.t === 'p' ? 'Glides up the board until something stops it, and hits one square diagonally ahead, for 1.' : `Glides like a chess ${R.PIECE[u.t].toLowerCase()} until something stops it. Hits a raider for ${R.HIT[u.t]}.` };
      return null;
    }
    // one more line under "Your move"
    function status(st) {
      const x = st.x || {}, n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
      if (st.army === 'train') return B.trainLine(st.cells, x).length ? '' : ' The train has stopped for good.';
      if (st.army === 'blackhole') return x.round < C.grow ? ` The hole grows in ${n(C.grow - x.round, 'turn')}.` : ' The hole has grown: it pulls from 2 squares away now!';
      if (st.army === 'time') { const m = st.cells.find(u => u && u.k === 'tmachine'); return !m ? ' The time machine is gone.' : m.cd ? ` The time machine is ready in ${n(m.cd, 'turn')}.` : ' Careful: the time machine can take back your move.'; }
      if (st.army === 'laser') { const b = B.beam(st.cells, x.m), h = b && b.hits.map(i => st.cells[i]); return h && h.length ? ` The beam points at ${h.map(u => u.s === 'c' ? 'your ' + R.PIECE[u.t].toLowerCase() : T(u).name).join(' and ')}!`.replace('your', api.S.side === 't' ? 'the' : 'your') : ''; }
      if (st.army === 'fortress') return B.fortress.sealed(st) ? ` The reactor is sealed until ${n(C.seal - 9 + B.fortress.parts(st), 'more part')} ${C.seal - 9 + B.fortress.parts(st) === 1 ? 'is' : 'are'} broken.` : ' The reactor is open!';
      if (st.army === 'ambush') return ` Trucks through: ${x.saved} of ${x.need}.${C.help && x.round < C.help ? ` One more raider comes in ${n(C.help - x.round, 'turn')}.` : ''}`;
      return '';
    }
    // how the square of a special action looks (a.kind → css class), and its name in the menu when there's a choice
    const BUTTON = { steam: a => a.hits ? 'crush' : 'dot steam', bump: () => 'hit bump', ram: () => 'hit', tow: a => 'hit tow' + (a.hits ? '' : ' soft'), rewind: () => 'hit rew', trample: () => 'crush', flip: a => 'hit flip' + (a.burns ? ' burn' : ''), blast: () => 'hit', walk: a => a.hits ? 'crush' : 'dot', wait: () => 'dot' };
    const LABEL = { steam: '🚂 Full steam', bump: '🪐 Bump the asteroid', ram: '💥 Ram it', tow: '🧲 Grab it', rewind: '⏮ Take it back', trample: '🐾 Trample it', flip: '🔄 Turn the mirror', blast: '🎯 Shoot', walk: '🏰 Walk here', wait: '⏳ Wait', move: '🏁 Move here', attack: '💥 Move in and hit' };
    const button = a => BUTTON[a.kind] ? BUTTON[a.kind](a) : '';

    // ---------- moving things around ----------
    // glide an element to a square (in ms milliseconds)
    const place = (el, i, ms) => { if (!el) return; const [x, y] = R.xy(i); el.style.transition = `transform ${calm() ? 1 : ms}ms cubic-bezier(.35,.05,.65,1)`; el.style.setProperty('--x', y); el.style.setProperty('--y', N - 1 - x); el.dataset.sq = i; el._at = i; setTimeout(() => { el.style.transition = ''; }, ms + 60); };
    const crash = list => { for (const h of list) { explode(h.sq, true, h.unit.s === 'c'); sound('crunch'); } if (list.length) shakeBoard(); };
    // whirl something into the black hole
    async function fall(el) {
      if (!el) return;
      sound('gulp');
      if (calm()) { el.style.opacity = 0; return; }
      const w = el.clientWidth, s = board.clientWidth / N, m = new DOMMatrix(getComputedStyle(el).transform);
      el.style.zIndex = 4;
      el.animate([{ transform: `translate(${m.e}px, ${m.f}px) rotate(0deg) scale(1)`, opacity: 1 }, { transform: `translate(${4 * s - w / 2}px, ${3 * s - w / 2}px) rotate(560deg) scale(.05)`, opacity: .3 }], { duration: 620, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
      await wait(520);
    }
    // a straight beam of light between two squares
    function beam(from, to, cls, ms, h) {
      const a = center(from), b = center(to), ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y), f = document.createElement('div');
      f.className = 'beam ' + cls; f.style.width = len + 'px'; f.style.height = a.s * h + 'px'; f.style.transform = `translate(${a.x}px, ${a.y - a.s * h / 2}px) rotate(${ang}rad)`; fx.appendChild(f);
      gone(f, f.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: .9, offset: .8 }, { opacity: 0 }], { duration: ms }));
    }
    const turnMirror = i => { const m = under.querySelector(`[data-m="${i}"]`); if (m && !calm()) { const r = m.style.transform, o = /-/.test(r) ? 'rotate(45deg)' : 'rotate(-45deg)'; m.animate([{ transform: r }, { transform: o }], { duration: 220, easing: 'ease-in-out', fill: 'forwards' }); } sound('switch'); };
    // roll the train a number of squares, one after the other
    async function roll({ show, alive }, base, steps) {
      let cells = base.cells.slice();
      for (let k = 0; k < steps; k++) {
        const hit = []; cells = cells.slice(); B.rollOne(cells, base.x, hit);
        for (const h of hit) { const el = unitEls.get(h.unit.id); if (el) el.style.zIndex = 0; }
        show({ ...base, cells }); sound('chug'); if (hit.length) crash(hit);
        const loco = B.trainLine(cells, base.x)[0]; if (loco !== undefined) steamPuff(loco);
        await wait(hit.length ? 330 : 250); if (!alive()) return;
      }
    }
    function steamPuff(i) { if (calm()) return; const { x, y, s } = center(i); for (let k = 0; k < 2; k++) { const p = fxEl('steam', x + (Math.random() - .5) * s * .2, y - s * .2, s * .5), t0 = p.style.transform; gone(p, p.animate([{ transform: t0 + ' scale(.4)', opacity: .85 }, { transform: t0 + ` translate(${(Math.random() - .5) * s * .5}px, ${-s * .6}px) scale(1.7)`, opacity: 0 }], { duration: 800, delay: k * 90, easing: 'ease-out', fill: 'backwards' })); } }

    // ---------- the special actions ----------
    const PLAY = {
      async wait() { await wait(150); },
      async steam(ctx) { sound('whistle2'); await wait(320); if (ctx.alive()) await roll(ctx, ctx.before, ctx.a.steps); },
      async bump({ a }) { sound('glide'); await lunge(a.from, a.to, async () => { sound('clank'); }); },
      async ram({ a }) { const d = far(a.from, a.to), el = elOn(a.from); sound('glide'); if (el) el.style.zIndex = 3; place(el, a.to, 120 + 70 * d); await wait(110 + 70 * d); crash([{ sq: a.to, unit: { s: 'c' } }]); await wait(160); if (el) el.style.zIndex = ''; },
      async tow({ a, u }) {
        const pull = T(u).tow.pull, el = elOn(a.to);
        sound('tractor'); beam(a.from, a.to, 'tractor', 760, pull ? .34 : .6); await wait(260);
        if (el) el.style.zIndex = 3;
        if (a.falls) await fall(el); else { place(el, a.end, 380); await wait(400); if (el) el.style.zIndex = ''; }
      },
      async rewind({ a, ev }) {
        ping(a.from); sound('rewind'); board.classList.add('rewinding');
        const s = board.clientWidth, c = fxEl('clock', s / 2, s / 2, s * .5); c.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><path d="M50 10 V16 M50 84 V90 M10 50 H16 M84 50 H90"/><g class="h1"><path d="M50 50 V20"/></g><g class="h2"><path d="M50 50 V30"/></g></svg>';
        gone(c, c.animate([{ opacity: 0 }, { opacity: .95, offset: .15 }, { opacity: .95, offset: .8 }, { opacity: 0 }], { duration: calm() ? 80 : 1150 }));
        await wait(780); setTimeout(() => board.classList.remove('rewinding'), 420);
      },
      async trample({ a }) { const d = far(a.from, a.to), el = elOn(a.from); sound('trumpet'); if (el) el.style.zIndex = 3; await wait(200); dust(a.from); place(el, a.to, 120 + 90 * d); await wait(100 + 90 * d); crash([{ sq: a.to, unit: { s: 'c' } }]); await wait(150); if (el) el.style.zIndex = ''; },
      async flip({ a, u }) {
        if (a.side === 'c') { await lunge(a.from, a.to, async () => { turnMirror(a.to); await wait(170); }); return; }
        beam(a.from, a.to, 'tractor', 360, .16); sound('clink'); await wait(140); turnMirror(a.to); await wait(200);
      },
      async blast({ a, ev }) { await shoot(a.from, [a.to]); if (ev.damaged.length) { floatText(a.to, '−' + a.dmg); pulse(elOn(a.to), 'hurt', 400); } await wait(120); },
      async walk({ a }) { sound('servo'); if (!calm()) board.classList.add('stomping'); await wait(260); },
      async boulder({ a }) {
        const A = center(a.from), Z = center(a.to), s = A.s; sound('switch'); pulse(elOn(a.from), 'hurt', 300); await wait(120);
        const b = fxEl('boulder', A.x, A.y, s * .34), r = s * .17, frames = []; for (let f = 0; f <= 12; f++) { const t = f / 12; frames.push({ transform: `translate(${A.x + (Z.x - A.x) * t - r}px, ${A.y + (Z.y - A.y) * t - Math.sin(t * Math.PI) * s * 1.1 - r}px) rotate(${t * 500}deg) scale(${1 + Math.sin(t * Math.PI) * .5})` }); }
        sound('whoosh'); gone(b, b.animate(frames, { duration: calm() ? 40 : 520, easing: 'linear' })); await wait(510); explode(a.to, true, true); sound('boom'); await wait(100);
      },
      async drop({ a, u }) { sound(u.k === 'tmachine' ? 'crystal' : 'step'); ping(a.from); await wait(200); },
    };
    PLAY.zerog = {
      async move({ a }) { sound('glide'); },
      // a hit that doesn't destroy the unit: glide up to it, bump into it and stop right there
      async attack({ a, ev }) {
        const el = elOn(a.from), d = far(a.from, a.stop === undefined ? a.to : a.stop); sound('glide');
        if (a.stop !== undefined && a.stop !== a.from) { place(el, a.stop, 100 + 60 * d); await wait(100 + 60 * d); }
        await charge(a.stop === undefined ? a.from : a.stop, a.to, ev.destroyed.length > 0);
        if (!ev.destroyed.length) floatText(a.to, '−' + ev.damaged[0].dmg); else await wait(160);
      },
    };
    // walk up to a mech (or knock it out first), and only then climb in
    async function climb({ a, ev }) {
      const el = elOn(a.from), won = ev.destroyed.length > 0;
      if (won) await charge(a.from, a.to, true); else sound('step');
      if (el) el.style.zIndex = 3; place(el, a.to, 300); await wait(310); if (el) el.style.zIndex = '';
    }
    function play(ctx) {
      const { a, u, before, ev } = ctx, f = (PLAY[before.army] || {})[a.kind] || (typeof PLAY[a.kind] === 'function' ? PLAY[a.kind] : null);
      if (ev.took && (a.kind === 'move' || a.kind === 'attack')) return climb(ctx);
      if (a.kind === 'fire' && T(u).fx === 'boulder') return PLAY.boulder(ctx);
      return f ? f(ctx) : null;
    }

    // ---------- what happens by itself ----------
    const AFTER = {
      async train(ctx) { const { ev, next, show } = ctx; if (!ev.mid) return; const base = { ...next, ...ev.mid }; show(base); await wait(260); if (ctx.alive()) await roll(ctx, base, C.roll); },
      async zerog({ a, ev, next, show, alive }) {
        if (!ev.rocks) return;
        const terrain = ev.mid.terrain.slice(); show({ ...next, ...ev.mid }); await wait(a.kind === 'bump' ? 60 : 150 + 60 * far(a.from, a.to));
        for (const f of ev.rocks) {
          if (!alive()) return;
          terrain[f.from] = ''; show({ ...next, ...ev.mid, terrain: terrain.slice() }); sound('clank');
          const A = center(f.from), Z = center(f.hit === undefined ? f.to : f.hit), s = A.s, w = s * .8, d = far(f.from, f.hit === undefined ? f.to : f.hit), el = fxEl('astr', A.x, A.y, w); el.innerHTML = `<svg viewBox="-40 -40 80 80" class="rock">${ROCK}</svg>`;
          gone(el, el.animate([{ transform: `translate(${A.x - w / 2}px, ${A.y - w / 2}px) rotate(0deg)` }, { transform: `translate(${Z.x - w / 2}px, ${Z.y - w / 2}px) rotate(${d * 70}deg)` }], { duration: calm() ? 40 : 70 + 75 * d, easing: 'linear' }));
          await wait(60 + 75 * d);
          if (f.hit !== undefined) { const h = ev.extra[0]; explode(f.hit, true, h.unit.s === 'c'); sound('boom'); if (!h.dead) { floatText(f.hit, '−' + h.dmg); pulse(elOn(f.hit), 'hurt', 400); } await wait(260); }
          else { terrain[f.to] = 'rock'; show({ ...next, ...ev.mid, terrain: terrain.slice() }); }
        }
      },
      async blackhole({ a, ev, next, show, alive }) {
        if (ev.pushed && ev.pushed.falls) { place(elOn(ev.pushed.from), ev.pushed.from, 1); await fall(elOn(ev.pushed.from)); }
        if (!ev.mid || !alive()) return;
        show({ ...next, ...ev.mid }); await wait(330); if (!alive()) return;
        const s = board.clientWidth / N, r = fxEl('suck', 4 * s, 3 * s, s * (next.x.reach > 1 ? 7 : 5)), t0 = r.style.transform; gone(r, r.animate([{ transform: t0 + ' scale(1)', opacity: 0 }, { transform: t0 + ' scale(.75)', opacity: .9, offset: .3 }, { transform: t0 + ' scale(.12)', opacity: 0 }], { duration: 620, easing: 'ease-in' }));
        const gone_ = (ev.extra || []).map(e => ev.mid.cells.some(u => u && u.id === e.unit.id) && unitEls.get(e.unit.id)).filter(Boolean);
        if (gone_.length) await Promise.all(gone_.map(fall)); else { sound('gulp'); await wait(160); }
      },
      async laser({ ev, next, show, alive }) {
        const b = ev.beam; if (!b) return;
        show({ ...next, ...ev.mid }); await wait(130); if (!alive()) return;
        const hits = ev.extra || [], g = fxEl('ray', board.clientWidth / 2, board.clientWidth / 2, board.clientWidth), n = b.path.length, ms = 60 + n * 22;
        g.innerHTML = `<svg viewBox="0 0 800 800"><polyline class="o" pathLength="100" points="${beamLine(b)}"/><polyline class="i" pathLength="100" points="${beamLine(b)}"/></svg>`;
        if (!calm()) g.querySelectorAll('polyline').forEach(p => p.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: ms, easing: 'linear', fill: 'both' }));
        gone(g, g.animate([{ opacity: 1 }, { opacity: 1, offset: .65 }, { opacity: 0 }], { duration: calm() ? 60 : ms + (hits.length ? 320 : 160) }));
        sound(hits.length ? 'bigzap' : 'hum'); await wait(ms);
        for (const h of hits) { explode(h.sq, h.dead, h.unit.s === 'c'); if (!h.dead) { floatText(h.sq, '−' + h.dmg); pulse(elOn(h.sq), 'hurt', 400); } }
        if (hits.length) { sound('boom'); await wait(240); }
      },
      async ambush({ ev, next, show, alive }) {
        if (!ev.drove && !ev.home) return;
        show({ ...next, ...ev.mid }); await wait(300); if (!alive()) return; sound('engine');
        for (const h of ev.home || []) { const el = unitEls.get(h.unit.id); if (el) { const [x, y] = R.xy(h.sq); el.style.transition = 'transform .7s ease-in, opacity .7s'; el.style.setProperty('--x', y); el.style.setProperty('--y', -1); el.style.opacity = 0; } }
        if (ev.home) { sound('horn'); await wait(620); }
      },
    };
    const after = ctx => AFTER[ctx.before.army] ? AFTER[ctx.before.army](ctx) : null;

    // ---------- the last touch, with the new position on the board ----------
    async function then({ a, u, ev, before, next }) {
      board.classList.remove('stomping');
      const from = i => { const { x, y, s } = center(i); return `translate(${x - s / 2}px, ${y - s / 2}px)`; }, el = a.to >= 0 && elOn(a.to);
      if (a.kind === 'drop' && el && !calm()) el.animate([{ transform: from(a.from), opacity: .3 }, { transform: from(a.to), opacity: 1 }], { duration: 300, easing: 'ease-out' });
      if (ev.lever !== undefined) { sound('switch'); ping(ev.lever); }
      if (ev.took) { sound('climb'); ping(ev.took.sq); pulse(elOn(ev.took.sq), 'hurt', 400); }
      if (ev.crystal !== undefined) { sound('crystal'); ping(ev.crystal); board.classList.add('frozen'); setTimeout(() => board.classList.remove('frozen'), 900); }
      if (ev.home) sound('cheer');
      if (ev.arrived !== undefined) { ping(ev.arrived); sound('horn'); }
      if (a.kind === 'walk') { for (const i of a.hits || []) explode(i, false, true); await wait(380); sound('stomp'); shakeBoard(); [0, 2, 6, 8].forEach(k => dust(R.foot(next.x.at, 3)[k])); }
      const core = ev.destroyed.concat(ev.extra || []).find(d => d.unit.k === 'fcore' || d.unit.k === 'emitter' || d.unit.k === 'loco');
      if (core && core.dead !== false) {   // the heart of the army blows up, and everything goes with it
        const list = core.unit.k === 'fcore' ? R.foot(next.x.at, 3) : next.cells.map((v, i) => v && v.s === 't' && (core.unit.k === 'emitter' || T(v).rail && !T(v).foot) ? i : -1).filter(i => i >= 0);
        shakeBoard(); list.forEach((i, k) => setTimeout(() => { if (core.unit.k === 'loco') { explodeSmall(i); steamPuff(i); } else { explode(i, true, false); } if (k % 2 === 0) sound(core.unit.k === 'loco' ? 'hiss' : 'boom'); }, 90 + k * 110));
        await wait(core.unit.k === 'loco' ? 500 : 350 + list.length * 110);
      }
    }

    // ---------- the battle report ----------
    function tell({ a, u, ev, before, next }) {
      const S = api.S, out = [], my = side => S.side === side ? 'your ' : 'the ', cap = t => t[0].toUpperCase() + t.slice(1), say = (text, side) => out.push([cap(text), side || a.side]);
      const nm = v => v.s === 'c' ? my('c') + R.PIECE[v.t].toLowerCase() : (/\d$/.test(T(v).name) ? '' : my('t')) + T(v).name, names = l => l.map(nm).join(', ').replace(/, ([^,]*)$/, ' and $1'), who = nm(u), big = t => t.replace(/^(\S+ )(.)/, (_, e, c) => e + c.toUpperCase());
      const extra = by => (ev.extra || []).filter(e => e.by === by), dead = ev.destroyed.map(d => d.unit);
      if (a.kind === 'wait') { const the = NEWS.TEXT[before.army].the; say(`⏳ ${cap(the)} wait${/s$/.test(the) ? '' : 's'}…`); }
      if (a.kind === 'steam') { say(`🚂 Full steam!${dead.length ? ` The train ran over ${names(dead)}!` : ''}`); }
      if (extra('train').length) say(`🚂 The train ran over ${names(extra('train').map(e => e.unit))}!`, 't');
      if (ev.lever !== undefined) say(big(`🔧 ${who} threw the switch: the train takes ${next.x.sw ? 'the short cut' : 'the long way around'} now.`));
      if (a.kind === 'ram') say(`💥 ${T(u).name} rammed ${names(dead)}!`);
      if (ev.rocks) { const h = extra('rock')[0]; say(h ? `🪐 The asteroid ${h.dead ? 'smashed' : 'hit'} ${nm(h.unit)}!` : '🪐 An asteroid flies off…'); }
      if (a.kind === 'tow') say(`🧲 ${T(u).name} ${T(u).tow.pull ? 'dragged' : 'threw'} ${nm(ev.towed.unit)} ${a.falls ? 'into the black hole!' : T(u).tow.pull ? 'closer!' : 'away!'}`);
      const swallowed = extra('hole').filter(e => !(a.kind === 'tow' && e.from === a.to)); if (swallowed.length) say(`🕳️ The black hole swallowed ${names(swallowed.map(e => e.unit))}!`, 't');
      if (ev.grew) say('🕳️ The black hole grew! It pulls from 2 squares away now.', 't');
      if (a.kind === 'rewind') say(`⏮ The time machine took back ${my('c')}last move!`);
      if (a.kind === 'trample') say(`🐾 The war mammoth trampled ${names(dead)}!`);
      if (ev.crystal !== undefined) say(`💎 Time stands still! ${cap(a.side === 'c' ? my('c') + 'chess army' : NEWS.TEXT.time.the)} ${a.side === 'c' ? 'moves' : 'move'} again.`);
      for (const h of extra('laser')) say(`🔦 The laser ${h.unit.s === 'c' ? 'burned ' + nm(h.unit) : h.unit.k === 'emitter' ? (h.dead ? 'destroyed itself' : `shot itself (${h.unit.hp - h.dmg} armor left)`) : (h.dead ? 'destroyed ' : 'hit ') + nm(h.unit)}!`);
      if (a.kind === 'blast') say(big(`🕹️ ${who} ${ev.destroyed.length ? 'knocked out' : 'shot'} ${nm(before.cells[a.to])}${ev.empty !== undefined ? '. It\'s standing there empty now!' : ev.damaged.length ? ` for ${a.dmg} (${ev.damaged[0].unit.hp} left)` : '!'}`));
      if (ev.took) say(big(`🕹️ ${u.s === 'c' ? who : T(u).name} climbed into the ${R.TANKS[ev.took.k].name}!`));
      for (const s of ev.saved || []) say(s.unit.t === 'w' ? `🚚 ${cap(my('c'))}truck took a hit. One more and it's gone!` : `🛡️ ${T(u).name} hit ${my('c')}${R.PIECE[s.unit.t].toLowerCase()}, but only the mech is gone!`);
      if (a.kind === 'walk' && dead.length) say(`🏰 The fortress crushed ${names(dead)}!`);
      if (before.army === 'fortress' && B.fortress.sealed(before) && !B.fortress.sealed(next) && !next.over) say('🏰 The reactor is open! Get it!', 'c');
      if (ev.home) say(`🚚 ${ev.home.length > 1 ? ev.home.length + ' trucks' : 'A truck'} made it through! (${next.x.saved} of ${next.x.need})`, 'c');
      if (ev.arrived !== undefined) say('⚠️ One more raider showed up!', 't');
      if (a.kind === 'fire' && dead.length && ev.saved) say(`💥 ${T(u).name} hit ${names(dead)}!`);
      out.own = !!ev.saved || !['move', 'attack', 'fire', 'crush', 'drop'].includes(a.kind);
      return out;
    }

    // ✏️ EDIT: the sounds: tone(pitch, start, length, loudness, shape, slide to) and noise(length, filter, loudness, fade, kind of filter, sweep to)
    const sounds = {
      chug: (t, n) => { n(.16, 700, .32, 2); t(74, 0, .13, .28, 'square', 48); }, whistle2: (t, n) => { t(740, 0, .5, .08, 'square', 722); t(932, 0, .5, .06, 'square', 905); n(.45, 3000, .05, .5, 'highpass'); },
      switch: t => { t(300, 0, .05, .2, 'square', 180); t(160, .07, .08, .24, 'square', 90); }, glide: (t, n) => { n(.35, 500, .12, .8, 'bandpass', 1800); t(220, 0, .3, .04, 'sine', 520); },
      tractor: t => { t(180, 0, .6, .1, 'sine', 420); t(184, 0, .6, .07, 'triangle', 430); }, gulp: (t, n) => { t(420, 0, .5, .22, 'sine', 40); n(.5, 800, .18, 1, 'lowpass', 90); },
      rewind: t => { for (let k = 0; k < 9; k++) t(1250 - 95 * k, k * .075, .05, .06, 'square'); t(900, 0, .75, .07, 'sawtooth', 110); }, crystal: t => [1047, 1319, 1568, 2093].forEach((f, k) => t(f, k * .06, .5, .07, 'sine')),
      bigzap: (t, n) => { t(1800, 0, .24, .09, 'sawtooth', 220); t(900, 0, .2, .07, 'square', 140); n(.2, 3000, .1, 2, 'highpass'); }, hum: t => t(700, 0, .12, .025, 'sawtooth', 420), servo: t => { t(90, 0, .3, .13, 'sawtooth', 170); t(170, .2, .22, .1, 'sawtooth', 85); },
      engine: (t, n) => { t(60, 0, .5, .15, 'sawtooth', 96); n(.4, 250, .14, 1); }, horn: t => { t(311, 0, .28, .09, 'square'); t(392, 0, .28, .07, 'square'); }, cheer: t => [523, 659, 784, 1047].forEach((f, k) => t(f, k * .07, .16, .12, 'sine')),
      trumpet: t => { t(300, 0, .22, .12, 'sawtooth', 520); t(520, .2, .32, .12, 'sawtooth', 430); }, climb: (t, n) => { t(200, 0, .1, .14, 'square', 400); t(400, .1, .1, .11, 'square', 800); n(.2, 900, .14, 1, 'bandpass', 2000); },
    };
    // the little picture of a special square, for the box next to the board
    const groundPic = (st, g) => st.army === 'mechs' && B.EMPTY[g] ? mechPic(B.EMPTY[g], EMPTY_PAINT) : `<svg viewBox="${st.army === 'blackhole' ? '280 180 240 240' : '-50 -50 100 100'}" class="${{ zerog: 'rock', time: 'crystal', train: 'lever' }[st.army] || 'under'}">${{ zerog: ROCK, time: CRYSTAL, train: LEVER(st.x.sw), blackhole: HOLE, laser: `<g style="transform:rotate(-45deg)">${MIRROR}</g>` }[st.army] || ''}</svg>`;
    return { isNew, paint, pieceHTML, pieceKey, dress, stats, pieceInfo, status, button, LABEL, play, after, then, tell, sounds, groundPic };
  };
})();
