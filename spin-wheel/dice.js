'use strict';
// Dice of every kind. The numbers are drawn first (rules.js). Then the throw is calculated ahead, and every die is held at the start in just the way that makes it end on its number.
// Plays something for ms milliseconds, f gets 0 to 1. Opening another tool stops it (then the promise says false)
let playing = null, busy = false;
function play(ms, f) { const me = playing = {}; return new Promise(done => { let t0 = 0; const step = now => { if (playing !== me) return done(false); t0 ||= now; const k = Math.min(1, (now - t0) / ms); f(k); if (k < 1) requestAnimationFrame(step); else done(true); }; requestAnimationFrame(step); }); }
const quit = () => { playing = null; busy = false; };

const Solid = (() => {
  const P = (1 + Math.sqrt(5)) / 2, pm = [1, -1], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const POINTS = {
    4: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], 6: pm.flatMap(a => pm.flatMap(b => pm.map(c => [a, b, c]))), 8: [0, 1, 2].flatMap(i => pm.map(s => [0, 1, 2].map(k => k === i ? s : 0))),
    10: [[0, 0, 1], [0, 0, -1], ...Array.from({ length: 10 }, (_, k) => [Math.cos(k * Math.PI / 5), Math.sin(k * Math.PI / 5), k % 2 ? .10557 : -.10557])],
    12: [...pm.flatMap(a => pm.flatMap(b => pm.map(c => [a, b, c]))), ...pm.flatMap(a => pm.flatMap(b => [[0, a / P, b * P], [a / P, b * P, 0], [a * P, 0, b / P]]))], 20: pm.flatMap(a => pm.flatMap(b => [[0, a, b * P], [a, b * P, 0], [a * P, 0, b]])),
  }, SIZE = { 4: .3, 6: .62, 8: .5, 10: .42, 12: .5, 20: .36 }, cache = {};
  // Finds the flat sides of a body from its corners
  return n => cache[n] ||= (() => {
    const v = POINTS[n].map(p => n === 10 ? p : unit(p)), faces = [];
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) {
      let m = unit(cross(v[j].map((x, q) => x - v[i][q]), v[k].map((x, q) => x - v[i][q]))), d = dot(m, v[i]); if (Math.abs(d) < 1e-6) continue; if (d < 0) { m = m.map(x => -x); d = -d; } if (v.some(p => dot(m, p) > d + 1e-3) || faces.some(f => dot(f.n, m) > .9999)) continue;
      const on = v.map((p, q) => q).filter(q => dot(m, v[q]) > d - 1e-3), c = [0, 1, 2].map(q => on.reduce((s, x) => s + v[x][q], 0) / on.length), far = on.reduce((a, b) => Math.hypot(...v[b].map((x, q) => x - c[q])) > Math.hypot(...v[a].map((x, q) => x - c[q])) + 1e-3 ? b : a), to = n === 6 ? v[on[0]].map((x, q) => (x + v[on.find(o => o !== on[0] && Math.abs(Math.hypot(...v[o].map((y, r) => y - v[on[0]][r])) - 1.1547) < .01)][q]) / 2) : v[far], u = unit(to.map((x, q) => x - c[q])), r = cross(m, u);
      const ang = q => { const w = v[q].map((x, z) => x - c[z]); return Math.atan2(dot(w, r), dot(w, u)); }; faces.push({ v: on.sort((a, b) => ang(a) - ang(b)), n: m, c, u, r });
    }
    const label = Array(faces.length).fill(0); let a = 1; faces.forEach((f, i) => { if (label[i]) return; const j = faces.findIndex(g => dot(g.n, f.n) < -.999); label[i] = a % 2 ? a : faces.length + 1 - a; if (j >= 0) label[j] = faces.length + 1 - label[i]; a++; });   // (sides across from each other always add up to the same)
    return { n, v, faces, label: n === 4 ? [1, 2, 3, 4] : label, size: SIZE[n] };
  })();
})();
const mul = (a, b) => { const o = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; }, flip = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]], turn3 = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
const DICE_COLORS = { 4: '#14854c', 6: '#dc2a4b', 8: '#7446dc', 10: '#1766dc', 12: '#c9357f', 20: '#d1540c', 100: '#0b8280', any: '#2b3d9c' };   // ✏️ EDIT: the color of every kind
const Dice = {
  // Which body shows a die with s sides, and what's written on it
  bodies(d) {
    if (d.sides === 100) { const t = Math.floor(d.v % 100 / 10), o = d.v % 10, two = n => ({ s: Solid(10), c: DICE_COLORS[100], text: Array.from({ length: 10 }, (_, i) => n ? i * 10 ? i * 10 + '' : '00' : i + '') }); return [{ ...two(1), top: t }, { ...two(0), top: o }]; }
    const k = [4, 6, 8, 10, 12, 20].includes(d.sides) ? d.sides : d.sides < 4 ? 6 : d.sides <= 5 ? 10 : d.sides <= 10 ? 10 : d.sides <= 12 ? 12 : 20, s = Solid(k), text = Array.from({ length: k }, (_, i) => String(k === d.sides ? i + 1 : k % d.sides ? Luck.int(d.sides) + 1 : i % d.sides + 1)); if (k !== d.sides) text[d.v - 1 < k ? d.v - 1 : 0] = String(d.v);
    return [{ s, c: DICE_COLORS[d.sides] || DICE_COLORS.any, text, top: text.indexOf(String(d.v)) }];
  },
  // The whole throw: rolls over the table, bumps into the edges and into each other
  plan(dice, W, H) {
    const bs = dice.flatMap((d, i) => Dice.bodies(d).map(b => ({ ...b, d, i }))), n = bs.length, r = Math.min(H * .2, W * .2, Math.sqrt(W * H * .17 / n)), HG = H / .866, F = Luck.float, st = bs.map((_, i) => ({ x: r * 1.2 + (W - 2.4 * r) * ((i * .618 + F() * .2) % 1), y: HG + r * (1 + (i % 3)), a: -Math.PI / 2 + (F() - .5) * 1.1, z: r * (1 + F()), w: r * 5, D: [1, 0, 0, 0, 1, 0, 0, 0, 1] })), film = [], hits = [], dt = 1 / 120;
    st.forEach(s => { const v = HG * (2.1 + F() * .8); s.u = Math.cos(s.a) * v; s.v = Math.sin(s.a) * v; }); const slow = HG * 1.55; let still = 0;
    for (let t = 0; t < 4 && still < 14; t += dt) {
      let move = false;
      for (const s of st) {
        const v = Math.hypot(s.u, s.v), k = v > slow * dt ? 1 - slow * dt / v : 0; s.u *= k; s.v *= k; s.x += s.u * dt; s.y += s.v * dt; if (k) move = true; const low = HG - r * .95; if (s.x < r) { s.x = r; if (s.u < 0) { s.u *= -.75; hits.push(t); } } if (s.x > W - r) { s.x = W - r; if (s.u > 0) { s.u *= -.75; hits.push(t); } } if (s.y < r * 1.5) { s.y = r * 1.5; if (s.v < 0) { s.v *= -.75; hits.push(t); } } if (s.y > low && s.v >= 0) { s.y = Math.max(low, s.y - 3); s.v *= -.6; }
        s.w -= r * 42 * dt; s.z += s.w * dt; if (s.z < 0) { s.z = 0; if (s.w < -r * 3) { hits.push(t); s.w *= -.42; } else s.w = 0; }
        if (k) { const a = v * dt / (r * .82), c = Math.cos(a) - 1, q = Math.sin(a), x = s.u / v / k, y = s.v / v / k; s.D = mul([1 + c * x * x, c * x * y, q * x, c * x * y, 1 + c * y * y, q * y, -q * x, -q * y, 1 + c], s.D); }
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const A = st[i], C = st[j], x = C.x - A.x, y = C.y - A.y, d = Math.hypot(x, y) || 1, o = 1.95 * r - d; if (o <= 0) continue; const p = x / d, q = y / d; A.x -= p * o / 2; A.y -= q * o / 2; C.x += p * o / 2; C.y += q * o / 2; move = true; const vn = (C.u - A.u) * p + (C.v - A.v) * q; if (vn < 0) { A.u += vn * .85 * p; A.v += vn * .85 * q; C.u -= vn * .85 * p; C.v -= vn * .85 * q; hits.push(t); } }
      still = move ? 0 : still + 1; film.push(st.map(s => [s.x, s.y, s.z, s.D]));
    }
    // How it has to lie at the end: the drawn number on top, easy to read. Rolled back from there you get how it has to start
    bs.forEach((b, i) => {
      const s = b.s, yaw = (F() - .5) * .7, cy = Math.cos(yaw), sy = Math.sin(yaw); let n, u, r; if (s.n === 4) { n = s.v[b.top]; const f = s.faces.find(f => f.v.includes(b.top)), k = n[0] * f.c[0] + n[1] * f.c[1] + n[2] * f.c[2], w = f.c.map((x, q) => k * n[q] - x), l = Math.hypot(...w); u = w.map(x => x / l); r = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; } else ({ n, u, r } = s.faces[s.label.indexOf(b.top + 1)]);
      const to = [cy, sy, 0, sy, -cy, 0, 0, 0, 1], Q = mul(to, [...r, ...u, ...n]); b.start = mul(flip(st[i].D), Q);   // (rows of the last one: right, up, out of the side)
    });
    return { bs, r, film, hits };
  },
  draw(x, plan, f) {
    const { bs, r, film } = plan, now = film[Math.min(film.length - 1, f)], S = .866, C = .5, all = bs.map((b, i) => [b, now[i]]).sort((a, b) => a[1][1] - b[1][1]);
    all.forEach(([, [px, py, z]]) => { x.beginPath(); x.ellipse(px + z * .35, py * S + r * .12, r * .92, r * .66, 0, 0, Luck.TAU); x.fillStyle = `rgba(5,8,20,${.3 / (1 + z / r)})`; x.fill(); });
    for (const [b, [px, py, z, D]] of all) {
      const M = mul(D, b.start), s = b.s, v = s.v.map(p => turn3(M, p)), low = -Math.min(...v.map(p => p[2])), X = p => px + p[0] * r, Y = p => py * S + p[1] * r * S - (p[2] + low) * r * C - z * C, base = [1, 3, 5].map(i => parseInt(b.c.slice(i, i + 2), 16)), dim = b.d.out ? .45 : 1;
      s.faces.forEach((f, k) => {
        const n = turn3(M, f.n); if (n[1] * C + n[2] * S <= .02) return; const l = .6 + .46 * Math.max(0, n[0] * -.35 + n[1] * -.25 + n[2] * .9), col = `rgb(${base.map(q => Math.min(255, q * l * dim + (l > .95 ? 14 : 0)) | 0)})`; x.beginPath(); f.v.forEach((q, i) => i ? x.lineTo(X(v[q]), Y(v[q])) : x.moveTo(X(v[q]), Y(v[q]))); x.closePath(); x.fillStyle = col; x.strokeStyle = col; x.lineWidth = r * .1; x.lineJoin = 'round'; x.fill(); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = Math.max(1, r * .035); x.stroke();
        const ink_ = b.d.out ? '#c9cede' : '#fff', put = (text, at, u, rr, size) => { const c = turn3(M, at), R = turn3(M, rr), d = turn3(M, u).map(q => -q); x.save(); x.transform(R[0], R[1] * S - R[2] * C, d[0], d[1] * S - d[2] * C, X(c), Y(c)); x.fillStyle = ink_; if (text === null) { const P = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][size]; P.forEach(([a, c]) => { x.beginPath(); x.arc(a * r * .29, c * r * .29, r * .105, 0, Luck.TAU); x.fill(); }); } else { x.font = `800 ${size * r}px Rubik, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text + (/^[69]$/.test(text) && s.n > 8 ? '.' : ''), 0, size * r * .05); } x.restore(); };
        if (s.n === 4) f.v.forEach(q => { const w = s.v[q].map((p, i) => p - f.c[i]), l = Math.hypot(...w), u = w.map(p => p / l), rr = [f.n[1] * u[2] - f.n[2] * u[1], f.n[2] * u[0] - f.n[0] * u[2], f.n[0] * u[1] - f.n[1] * u[0]]; put(b.text[q], f.c.map((p, i) => p + w[i] * .48), u, rr, .34); });
        else { const t = b.text[s.label[k] - 1]; if (b.d.sides === 6) put(null, f.c, f.u, f.r, +t); else put(t, s.n === 10 ? f.c.map((p, i) => p + f.u[i] * -.06) : f.c, f.u, f.r, s.size * (t.length > 2 ? .62 : 1)); }
      });
    }
  },
};
{ let plan = null, sum = null; const o = () => opt('dice', { kinds: [6, 6], keep: 'all', plus: 0, any: 30 });
  const cv = () => $('dice-cv'), show = f => { const [x, w, h] = fit(cv()); x.clearRect(0, 0, w, h); if (plan) { if (plan.w !== w) { x.translate(w / 2, h / 2); x.scale(w / plan.w, w / plan.w); x.translate(-plan.w / 2, -h / 2 * plan.w / w); } Dice.draw(x, plan, f); } };
  const sides = () => o().kinds.map(s => s === 'any' ? o().any : s), named = () => { const n = {}; sides().forEach(s => n[s] = (n[s] || 0) + 1); return Object.entries(n).map(([s, k]) => `${k}d${s}`).join(' + '); };
  const chips = () => { $('dice-now').textContent = o().kinds.length ? named() + (o().plus ? (o().plus > 0 ? ' + ' : ' − ') + Math.abs(o().plus) : '') : 'Tap a die to add it'; saveOpts(); };
  async function go() {
    const k = sides(); if (busy) return; if (!k.length) return GS.toast('Tap a die to add it'); busy = true; const dice = Luck.keep(Luck.roll(k), o().keep); dice.forEach(d => { d.late = d.out; d.out = false; }); sum = Luck.total(dice.map(d => ({ ...d, out: d.late })), o().plus); $('dice-sum').replaceChildren('…'); $('dice-parts').textContent = '';
    const c = cv(); plan = Dice.plan(dice, c.clientWidth, c.clientHeight); plan.w = c.clientWidth; const N = plan.film.length, ms = GS.calm() ? 1 : N / 120 * 1000; let h = 0, lastT = -1; const done = await play(ms, q => { const f = GS.calm() ? N - 1 : Math.floor(q * (N - 1)); while (h < plan.hits.length && plan.hits[h] <= f / 120) { if (plan.hits[h] - lastT > .04) { lastT = plan.hits[h]; GS.tone(900 + Math.random() * 700, .025, 'square', .05); } h++; } show(f); }); if (!done) return; dice.forEach(d => d.out = d.late); show(1e9); busy = false;
    $('dice-sum').textContent = sum; const parts = dice.map(d => d.out ? `(${d.v})` : d.v).join(' + '); $('dice-parts').textContent = dice.length > 1 || o().plus ? parts + (o().plus ? (o().plus > 0 ? ' + ' : ' − ') + Math.abs(o().plus) : '') + ' = ' + sum : ''; GS.sfx(k.length === 1 && dice[0].v === k[0] ? 'win' : 'pop'); GS.say(`${sum}. ${dice.map(d => d.v).join(', ')}`); record(`${sum} (${named()})`, DICE_COLORS[k[0]] || DICE_COLORS.any);
  }
  TOOLS.dice = { go, draw: () => show(1e9), hide: quit, show: () => { if (!plan && sides().length) { plan = Dice.plan(Luck.roll(sides()), cv().clientWidth, cv().clientHeight); plan.w = cv().clientWidth; } show(1e9); },
    stage: '<div class="board"><canvas id="dice-cv" class="scene" tabindex="0" role="img" aria-label="Dice"></canvas></div><div class="sum"><b id="dice-sum"></b><span id="dice-parts"></span></div><div class="row mid"><button class="btn gold wide" id="dice-go">🎲 Roll</button></div><p class="help"><span class="keys">Click the table or press <kbd>Space</kbd>.</span><span class="touch">Tap the table to roll.</span></p>',
    side: '<h2>Your dice</h2><p class="now" id="dice-now"></p><div class="picks" id="dice-add"></div><div class="row gap"><button class="btn" id="dice-less">➖ Remove one</button><button class="btn" id="dice-none">🗑 Remove all</button></div><h2>Which ones count?</h2><div id="dice-keep"></div><h2>Add to the result</h2><div id="dice-plus"></div><h2>Sides of the “any” die</h2><div id="dice-any"></div>',
    init() {
      const add = s => { if (o().kinds.length >= 24) return GS.toast('24 dice is the most'); o().kinds.push(s); chips(); GS.sfx('place'); fresh(); }, fresh = () => { if (busy) return; plan = null; $('dice-sum').textContent = $('dice-parts').textContent = ''; if (sides().length) TOOLS.dice.show(); else show(0); }; if (!Array.isArray(o().kinds)) o().kinds = [6, 6]; o().kinds = o().kinds.filter(k => k === 'any' || Number.isInteger(k) && k > 1 && k <= 1000).slice(0, 24); if (!Number.isInteger(o().any) || o().any < 2 || o().any > 1000) o().any = 30; if (!Number.isInteger(o().plus)) o().plus = 0;
      $('dice-add').replaceChildren(...[4, 6, 8, 10, 12, 20, 100, 'any'].map(s => { const b = el('button', { textContent: s === 'any' ? '+ any' : '+ d' + s, onclick: () => add(s) }); b.setAttribute('aria-label', s === 'any' ? 'Add the die with any number of sides' : `Add a die with ${s} sides`); return b; })); $('dice-go').onclick = cv().onclick = go; $('dice-less').onclick = () => { o().kinds.pop(); chips(); fresh(); }; $('dice-none').onclick = () => { o().kinds = []; chips(); fresh(); };
      tray($('dice-keep'), [['all', 'All'], ['high', 'Highest'], ['low', 'Lowest'], ['drop', 'All but the lowest']], () => o().keep, v => { o().keep = v; saveOpts(); }); stepper($('dice-plus'), { v: o().plus, min: -99, max: 99, name: 'Add to the result', on: v => { o().plus = v; chips(); } }); stepper($('dice-any'), { v: o().any, min: 2, max: 1000, name: 'Sides', on: v => { o().any = v; chips(); fresh(); } }); chips();
    },
    fair() { const k = sides(); if (!k.length) return 'Tap a die to add it'; if (o().keep !== 'all' || k.length > 6 || k.reduce((a, b) => a + b, 0) > 130) { const s = k[0]; return { verb: 'Roll', what: `One die with ${s} sides. Every side has the same chance.`, labels: Array.from({ length: s }, (_, i) => i + 1), shares: Array(s).fill(1), one: () => Luck.roll([s])[0].v - 1 }; } const q = Luck.sums(k); return { verb: 'Roll', what: k.length > 1 ? `The sum of ${named()}. Sums in the middle come more often because there are more ways to get them.` : 'Every side has the same chance.', labels: q.share.map((_, i) => i + q.low), shares: q.share, one: () => Luck.total(Luck.roll(k)) - q.low }; } };
}
