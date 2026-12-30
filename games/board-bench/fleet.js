// Fleet battle on the page: how it looks, putting the ships, and handing over the device without seeing the other one's ships.
'use strict';
const on = (k, f) => { const before = Hook[k]; Hook[k] = (...a) => { const r = f(...a); return r === undefined || r === false || r === '' ? before ? before(...a) : undefined : r; }; };   // (several parts can plug into the same place; the first one with an answer wins)
const FL = Games.fleet, Fleet = { look: { sea: -1, show: false }, place: null };   // look: whose sea is on the board, and whether its ships can be seen

const boat = (c, x, y, len, up, p, { a = 1, s = 1, z = 0, sunk = false } = {}) => {
  c.save(); c.globalAlpha *= a; const L = len - .14; c.translate(x + (up ? 0 : (len - 1) / 2), y + (up ? (len - 1) / 2 : 0) - z * .4); if (up) c.rotate(-Math.PI / 2); c.scale(s, s); c.translate(-L / 2, 0);
  const hull = (d, col, k = 0) => { c.fillStyle = col; c.beginPath(); c.moveTo(.16 + k, -.33 + k); c.lineTo(L - .55, -.33 + k); c.quadraticCurveTo(L - .12 - k, -.27 + k, L - k * 1.4, 0); c.quadraticCurveTo(L - .12 - k, .27 - k, L - .55, .33 - k); c.lineTo(.16 + k, .33 - k); c.quadraticCurveTo(k, .3 - k, k, 0); c.quadraticCurveTo(k, -.3 + k, .16 + k, -.33 + k); c.closePath(); c.fill(); }, off = up ? [-.09, 0] : [0, .09];
  c.save(); c.translate(...off); hull(0, sunk ? '#39454f' : p.edge); c.restore(); hull(0, sunk ? '#5f6e7b' : p.top); hull(0, sunk ? '#7b8995' : '#f2dcae', .1);
  for (let k = 0; k < len - 1; k++) { const X = .42 + k * (L - .95) / Math.max(1, len - 1.6), w = k === (len > 2 ? 1 : 0) ? .4 : .24; c.fillStyle = sunk ? '#46525d' : p.edge; Draw.box(c, X - w / 2 + off[0] * .7, -w / 2 + off[1] * .7, w, w, .07); c.fill(); c.fillStyle = sunk ? '#8b98a3' : k === (len > 2 ? 1 : 0) ? '#fff6e0' : p.top; Draw.box(c, X - w / 2, -w / 2, w, w, .07); c.fill(); if (w > .3) { c.fillStyle = sunk ? '#46525d' : p.top; c.beginPath(); c.arc(X, 0, .09, 0, TAU); c.fill(); } } c.restore();
};
Looks.fleet = tray({
  turns: false, n: 64, showAll: false, r: .36, keys: () => range(64),
  items(s) {
    const L = s.look || Fleet.look, o = [], k0 = L.sea * 64; if (L.sea < 0) return o;
    FL.SHIPS.forEach((len, k) => { const own = range(64).filter(i => s.b[k0 + i] === 2 + k || s.b[k0 + i] === 8 + k), sunk = own.length > 0 && own.every(i => s.b[k0 + i] > 7); if (own.length && (L.show || sunk)) o.push({ c: own[0], o: L.sea, kind: 'ship', len, up: own[1] - own[0] === 8, sunk, k, z: -1 }); });
    for (let i = 0; i < 64; i++) { const x = s.b[k0 + i]; if (x === 1) o.push({ c: i, o: 0, kind: 'miss' }); else if (x > 7) o.push({ c: i, o: 0, kind: 'hit' }); } return o;
  },
  base(c, B) { Draw.slab(c, .1, .1, 8.64, 8.64, .3, PAINT.walnut, .24); for (let i = 0; i < 64; i++) { const [x, y] = this.at(i); c.fillStyle = (i >> 3) + (i & 7) & 1 ? PAINT.sea.top : PAINT.sea.alt; c.fillRect(x - .5, y - .5, 1.01, 1.01); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = .04; c.lineCap = 'round'; const q = (i * 37 % 11) / 11 * .4 - .2; c.beginPath(); c.moveTo(x - .2 + q, y + q); c.quadraticCurveTo(x - .1 + q, y - .08 + q, x + q, y + q); c.quadraticCurveTo(x + .1 + q, y + .08 + q, x + .2 + q, y + q); c.stroke(); } B.names(c, 8, 8, '#f0d3a4'); },
  item(c, it, B) {
    const { x, y } = it; if (it.kind === 'ship') return boat(c, x, y, it.len, it.up, B.hue(it.o), { a: it.a, s: it.s, z: it.held ? 1 : 0, sunk: it.sunk }); c.globalAlpha = Math.min(1, it.a);
    if (it.kind === 'miss') { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .08; c.beginPath(); c.arc(x, y, .2 * it.s, 0, TAU); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, .075 * it.s, 0, TAU); c.fill(); }
    else if (it.kind === 'hit') { for (const [r, col] of [[.42, '#c8341d'], [.36, '#ff8a1f'], [.2, '#ffe066']]) { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 14; k++) { const q = k * Math.PI / 7 + .2, R = r * it.s * (k & 1 ? .62 : 1); if (k) c.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); else c.moveTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } c.fill(); } }
    else if (it.kind === 'ring') { c.strokeStyle = it.col; c.lineWidth = .1 * (1 - it.s / 1.6); c.beginPath(); c.arc(x, y, it.s * .8, 0, TAU); c.stroke(); } else { c.fillStyle = 'rgba(0,20,40,.3)'; c.beginPath(); c.arc(x, y + .1, .14, 0, TAU); c.fill(); c.fillStyle = '#2b3040'; c.beginPath(); c.arc(x, y - it.z * .9, .17 + it.z * .05, 0, TAU); c.fill(); } c.globalAlpha = 1;
  },
  ghost(c, i) { const [x, y] = this.at(i); c.strokeStyle = '#fff'; c.lineWidth = .1; c.beginPath(); c.arc(x, y, .3, 0, TAU); c.moveTo(x - .46, y); c.lineTo(x - .14, y); c.moveTo(x + .14, y); c.lineTo(x + .46, y); c.moveTo(x, y - .46); c.lineTo(x, y - .14); c.moveTo(x, y + .14); c.lineTo(x, y + .46); c.stroke(); },
  acts(B, s0, m, s1) {
    const sea = 1 - s0.t, x = s0.b[sea * 64 + m], hit = x > 1; if (Fleet.look.sea !== sea) return; const ball = B.make({ c: m, kind: 'ball', a: 1, z: 3 }); B.add(0, 300, p => { ball.z = 3 * (1 - p * p); if (p >= 1) B.items = B.items.filter(i => i !== ball); }); GS.tone(700, .28, 'sine', .04, 0, 240);
    const o = B.make({ c: m, kind: hit ? 'hit' : 'miss', s: 0 }); B.add(300, 260, p => { o.a = 1; o.s = pop(p); }); for (const d of hit ? [0, 90] : [0, 130]) { const r = B.make({ c: m, kind: 'ring', col: hit ? '#ffe066' : '#fff', s: 0 }); B.add(300 + d, 420, p => { r.a = 1 - p; r.s = 1.6 * p; }); } if (hit) Sound.boom(B.sec(300)); else Sound.splash(B.sec(300));
    if (hit && FL.sunk(s1, sea, x - 2)) { const it = this.items(s1).find(i => i.kind === 'ship' && i.k === x - 2); if (it) { const b = B.make({ ...it, a: 0 }); B.add(430, 420, p => { b.a = Math.min(1, p * 2); b.s = pop(p); }); [330, 262, 196].forEach((f, k) => GS.tone(f, .16, 'triangle', .13, B.sec(480 + k * 110))); } }
  },
  last: (s0, m) => Fleet.look.sea === 1 - s0.t ? [m] : [], name: (s, i) => { const x = Fleet.look.sea < 0 ? 0 : s.b[Fleet.look.sea * 64 + i]; return `${FL.spot(i)}, ${x === 1 ? 'only water' : x > 7 ? 'a hit' : x > 1 && Fleet.look.show ? 'your ship' : 'not known yet'}`; },
});
const isFleet = () => g && g.id === 'fleet', afloat = p => FL.SHIPS.filter((_, k) => !FL.sunk(cur(), p, k)).length;
function look(sea, show) { Fleet.look = { sea, show }; if (g) { board.ui = {}; board.show(cur()); } }
function cover(p, text, label, then) {   // nobody sees anything until the right person says "it's me"
  g.cover = true; look(-1, false); const x = $('card'), b = el('button', { className: 'btn gold primary', textContent: label }); x.replaceChildren(el('h2', { textContent: `${nameOf(p)}, it's you` }), el('p', { textContent: text }), el('div', { className: 'row' }, b));
  b.onclick = () => { $('overlay').classList.remove('show'); g.cover = false; $('tools').hidden = false; GS.sfx('click'); then(); }; $('overlay').classList.add('show'); $('say').textContent = ''; $('tools').hidden = true; GS.say(`${nameOf(p)}, it's you. ${text}`); chips(); marks(); extras();
}
function putShips(p, then) {   // drag to move, tap to turn, or mix them all
  const at = g; let list = FL.layout(); g.cover = true; const show = () => { const other = FL.layout(); g.states = [FL.start({ fleets: p ? [other, list] : [list, other] })]; look(p, true); };
  Fleet.place = { get list() { return list; }, p, move(k, code) { const l = list.slice(); l[k] = code; if (!FL.fits(l)) return false; list = l; show(); return true; } }; show(); chips();
  say(`${g.foe === 'two' ? nameOf(p) + ', these are your ships.' : 'These are your ships.'} Drag them, or tap one to turn it.`); const box = $('extra'), mix = el('button', { className: 'btn', textContent: '🔀 Mix' }), ok = el('button', { className: 'btn gold', textContent: '▶ Ready' }); box.hidden = false; box.replaceChildren(mix, ok); $('tools').hidden = true;
  mix.onclick = () => { list = FL.layout(); GS.sfx('place'); show(); }; ok.onclick = () => { if (g !== at) return; Fleet.place = null; $('tools').hidden = false; box.hidden = true; g.cover = false; GS.sfx('click'); then(list); }; if (!matchMedia('(pointer: coarse)').matches) ok.focus({ preventScroll: true });
}
on('begin', () => {
  $('tools').hidden = false; Fleet.place = null; $('undo').hidden = isFleet(); if (!isFleet()) return; const at = g, start = fleets => { if (g !== at) return; g.fleets = fleets; g.states = [FL.start({ fleets })]; g.moves = []; next(); };
  g.cover = true; look(-1, false); if (g.foe !== 'two') return putShips(g.me, mine => start(g.me ? [FL.layout(), mine] : [mine, FL.layout()]));
  cover(0, `Put your ships. ${nameOf(1)}, look away!`, '👀 Show me', () => putShips(0, a => cover(1, `Now you put your ships. ${nameOf(0)}, look away!`, '👀 Show me', () => putShips(1, b => start([a, b])))));
});
function next() {   // shows the right sea for the one whose turn it is
  const s = cur(); g.cover = false; if (s.w >= 0) { look(1 - s.w, true); turn(); return; } if (g.foe !== 'two') { look(1 - s.t, !human(s.t)); turn(true); return; }
  const last = g.moves.length ? `${nameOf(1 - s.t)} has shot. Your turn!` : 'You shoot first.'; cover(s.t, `${last} ${nameOf(1 - s.t)}, look away!`, '👀 It\'s me', () => { look(1 - s.t, false); turn(true); });
}
on('after', (s0, m, s1) => {
  if (!isFleet()) return; const at = g, n = g.moves.length; if (s1.w >= 0) { Fleet.look = { sea: 1 - s1.w, show: true }; board.show(s1); return; } if (s1.t === s0.t) return;
  g.wait = true; chips(); say(human(s0.t) ? 'Only water.' : `${nameOf(s0.t)} hits only water.`, false); begin.t = setTimeout(() => { if (g !== at || g.moves.length !== n) return; g.wait = false; next(); }, g.foe === 'two' ? 1300 : 800); return true;
});
on('words', s => { if (!isFleet()) return; const m = g.moves[g.moves.length - 1], prev = g.states[g.states.length - 2], again = prev && prev.t === s.t, x = again ? prev.b[(s.t ? 0 : 64) + m] : 0; return again ? FL.sunk(s, 1 - s.t, x - 2) ? `You sank a ship of ${FL.SHIPS[x - 2]}! Shoot again.` : 'Hit! Shoot again.' : g.moves.length < 2 ? `${INFO.fleet.tip}` : `${isYou(s.t) ? 'Your turn' : nameOf(s.t) + '\'s turn'}. Tap the water to shoot.`; });
on('count', p => isFleet() ? afloat(p) : undefined); on('reason', () => isFleet() ? 'You already shot there.' : '');
const peek = () => { const s = cur(), own = Fleet.look.sea === s.t; look(own ? 1 - s.t : s.t, !own); g.peek = !own; g.cover = !own; marks(); say(own ? 'Tap the water to shoot.' : 'Your own ships, and where you were hit.'); extraFleet(); };
function extraFleet() { if (!isFleet() || Fleet.place) return; const s = cur(), box = $('extra'), can = s.w < 0 && human(s.t) && !g.wait && (!g.cover || g.peek); box.hidden = !can; if (!can) return; const b = el('button', { className: 'btn', textContent: g.peek ? '🎯 Back to shooting' : '⚓ My ships' }); b.onclick = peek; box.replaceChildren(b); }
{ let hold = null; const c = $('c'), cell = e => board.hit(e.clientX, e.clientY);   // moving the ships before the battle
  on('tap', i => { if (!Fleet.place || !isFleet()) return; const k = FL.SHIPS.findIndex((_, q) => FL.cells(q, Fleet.place.list[q]).includes(i)); if (k < 0) { say('Tap a ship to turn it, or drag it.'); return true; } hold = { k, i, code: Fleet.place.list[k], moved: false }; return true; });
  c.addEventListener('pointermove', e => { if (!hold || !Fleet.place) return; const i = cell(e); if (i < 0 || i === hold.i && !hold.moved) return; const at = (hold.code >> 1), r = (at >> 3) + (i >> 3) - (hold.i >> 3), q = (at & 7) + (i & 7) - (hold.i & 7); if (r < 0 || q < 0 || r > 7 || q > 7) return; hold.moved = true; const code = (r * 8 + q) * 2 + (hold.code & 1); if (code !== Fleet.place.list[hold.k] && Fleet.place.move(hold.k, code)) Sound.knock(1.4, 0, .3); });
  const drop = () => { if (!hold || !Fleet.place) { hold = null; return; } const { k, i, code, moved } = hold; hold = null; if (moved) return; const cells = FL.cells(k, code), j = cells.indexOf(i), up = !(code & 1), tries = [i - (up ? 8 : 1) * j, ...range(4).flatMap(d => [i - (up ? 8 : 1) * d, code >> 1])]; for (const at of tries) if (at >= 0 && FL.cells(k, at * 2 + (up ? 1 : 0)).includes(i) && Fleet.place.move(k, at * 2 + (up ? 1 : 0))) { Sound.knock(1.1); return; } say('There\'s no room to turn here. Move it first.'); GS.sfx('error'); };
  c.addEventListener('pointerup', drop); c.addEventListener('pointercancel', () => { hold = null; }); }
