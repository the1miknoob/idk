'use strict';
/* Solves equations the way you'd do it on paper and remembers every step. A step is [sentence, formula, …]; `…` inside of a sentence is a formula too. */
(function (root) {
const P = typeof window !== 'undefined' ? window.PC : Object.assign(root, require('./book.js'));
const { Oops, Q, Ex, parse, run, quick, letters, str, fmt, tree, answer, gcdB, absB } = P, { N, con, add, sub, mul, div, pow, neg, F } = tree;
const O = new Q(0), I = new Q(1), strip = n => { while (n.t === 'par') n = n.a; return n; }, tree1 = t => strip(parse(t).ast);

// ---------- polynomials: a list of fractions, the place is the power (6 - 5x + x² is [6, -5, 1]) ----------
const trim = p => { while (p.length && p[p.length - 1].zero) p.pop(); return p; }, at = (p, i) => p[i] || O;
const pAdd = (a, b) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => at(a, i).add(at(b, i)))), pScale = (a, q) => trim(a.map(c => c.mul(q))), pSub = (a, b) => pAdd(a, pScale(b, new Q(-1)));
const pMul = (a, b) => { if (!a.length || !b.length) return []; const r = Array(a.length + b.length - 1).fill(O); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] = r[i + j].add(x.mul(y)); })); return trim(r); };
function pDiv(a, b) { a = [...a]; const q = []; while (a.length >= b.length) { const k = a.length - b.length, c = a[a.length - 1].div(b[b.length - 1]); q[k] = c; b.forEach((x, i) => { a[i + k] = a[i + k].sub(x.mul(c)); }); a.pop(); trim(a); } return [trim(Array.from(q, c => c || O)), a]; }
const pGcd = (a, b) => { while (b.length) [a, b] = [b, pDiv(a, b)[1]]; return a.length ? pScale(a, I.div(a[a.length - 1])) : [I]; }, pAt = (p, q) => p.reduceRight((s, c) => s.mul(q).add(c), O);
/** a tree → a fraction of two polynomials in v, or null when it isn't one */
function rat(n, v) {
  if (n.t === 'par') return rat(n.a, v); if (!letters(n).has(v)) { if (letters(n).size) return null; const e = run(n, { deg: true }).e; return e && e.q ? [e.q.zero ? [] : [e.q], [I]] : null; }
  if (n.t === 'var') return [[O, I], [I]]; if (n.t === 'neg') { const a = rat(n.a, v); return a && [pScale(a[0], new Q(-1)), a[1]]; } if (n.t === 'post' && n.op === '%') { const a = rat(n.a, v); return a && [pScale(a[0], new Q(1, 100)), a[1]]; } if (n.t !== 'bin') return null;
  const a = rat(n.a, v); if (!a) return null; if (n.op === '^') { const k = con(n.b); if (!k || !k.int || k.abs().num() > 16) return null; let p = [I], q = [I]; for (let i = 0; i < Math.abs(Number(k.n)); i++) { p = pMul(p, a[0]); q = pMul(q, a[1]); } return k.sign < 0 ? [q, p] : [p, q]; }
  const b = rat(n.b, v); if (!b) return null; if (n.op === '*') return [pMul(a[0], b[0]), pMul(a[1], b[1])]; if (n.op === '/' || n.op === '÷') { if (!b[0].length) throw new Oops('You can\'t divide by 0.', n.at); return [pMul(a[0], b[1]), pMul(a[1], b[0])]; }
  const same = a[1].length === b[1].length && a[1].every((c, i) => c.eq(b[1][i])), t = n.op === '-' ? pSub : pAdd; return same ? [t(a[0], b[0]), a[1]] : [t(pMul(a[0], b[1]), pMul(b[0], a[1])), pMul(a[1], b[1])];
}
const poly = (n, v) => { const r = rat(n, v); return r && r[1].length === 1 ? pScale(r[0], I.div(r[1][0])) : null; };
const term = (c, v, i) => (i && c.eq(I) ? '' : String(c)) + (i ? v + (i > 1 ? '^' + i : '') : '');
function pText(p, v = 'x') { let s = ''; for (let i = p.length - 1; i >= 0; i--) if (!p[i].zero) s += (s ? (p[i].sign < 0 ? ' - ' : ' + ') : p[i].sign < 0 ? '-' : '') + term(p[i].abs(), v, i); return s || '0'; }
/** whole numbers without a common part, the biggest power positive: [the new list, what it was multiplied with] */
function whole(p) { let l = 1n, g = 0n; for (const c of p) l = l * c.d / gcdB(l, c.d); for (const c of p) g = gcdB(g, c.n * (l / c.d)); let k = new Q(l, g || 1n); if (p.length && p[p.length - 1].sign < 0) k = k.neg(); return [pScale(p, k), k]; }

// ---------- finding places by getting closer and closer (for graphs and for equations without a neat way) ----------
function bisect(f, a, b) { let u = f(a); for (let i = 0; i < 200 && b - a > Math.abs(a + b) * 1e-16; i++) { const m = (a + b) / 2, w = f(m); if (m === a || m === b) break; if (w === 0) return m; if ((w < 0) === (u < 0)) { a = m; u = w; } else b = m; } return (a + b) / 2; }
const neat = x => { const r = Number(x.toPrecision(11)); return Math.abs(x) < 1e-11 ? 0 : Math.abs(r - x) <= Math.abs(x) * 1e-10 && String(r).length < 8 ? r : x; };
function low(f, a, b) { const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a), d = a + g * (b - a), u = f(c), w = f(d); for (let i = 0; i < 90; i++) { if (u < w) { b = d; d = c; w = u; c = b - g * (b - a); u = f(c); } else { a = c; c = d; u = w; d = a + g * (b - a); w = f(d); } } return (a + b) / 2; }
/** where f is 0 between a and b */
function zeros(f, a, b, n = 900) {
  const out = [], h = (b - a) / n, put = x => { x = neat(x); if (!out.some(o => Math.abs(o - x) < h * .02 + Math.abs(x) * 1e-9)) out.push(x); }; let x0 = a, y0 = f(a), py = NaN, scale = 0; const ys = []; for (let i = 0; i <= n; i += 9) { const y = Math.abs(f(a + i * h)); if (Number.isFinite(y)) ys.push(y); } ys.sort((p, q) => p - q); scale = ys[ys.length >> 1] || 1;
  if (ys.length && ys[Math.floor(ys.length * .7)] === 0) return [];      // it lies on the axis: every place is a zero, so none is special
  for (let i = 1; i <= n; i++) {
    const x1 = a + i * h, y1 = f(x1); if (y0 === 0) { if (!(py === 0 || y1 === 0)) put(x0); } else if (y1 !== 0 && (y0 < 0) !== (y1 < 0) && Number.isFinite(y0) && Number.isFinite(y1)) { const r = bisect(f, x0, x1), v = Math.abs(f(r)); if (v < Math.min(Math.abs(y0), Math.abs(y1)) * .5 + 1e-9 * scale || v < 1e-9) put(r); }
    else if (Number.isFinite(py) && Math.abs(y0) < Math.abs(py) && Math.abs(y0) < Math.abs(y1)) { const r = low(x => Math.abs(f(x)), x0 - h, x1); if (Math.abs(f(r)) < 1e-10 * scale) put(Math.abs(r) < 1e-7 ? 0 : Number(r.toPrecision(7))); }
    if (Number.isFinite(y0) !== Number.isFinite(y1)) { let p = x0, q = x1; const l = Number.isFinite(y0); for (let j = 0; j < 60; j++) { const m = (p + q) / 2; if (Number.isFinite(f(m)) === l) p = m; else q = m; } const e = l ? p : q; if (Math.abs(f(e)) < 1e-6 * scale) put(Math.abs(e) < 1e-9 ? 0 : e); }      // it starts or ends right at the axis, like √x
    py = y0; x0 = x1; y0 = y1;
  } if (y0 === 0 && py !== 0) put(x0); return out.sort((p, q) => p - q);
}
/** highest and lowest places between a and b: [x, y, 'high' | 'low'] */
function turns(f, a, b, n = 700) { const out = [], h = (b - a) / n; let p = f(a - h), q = f(a); for (let i = 0; i < n; i++) { const x = a + i * h, r = f(x + h), up = q > p && q >= r, dn = q < p && q <= r; if ((up || dn) && Number.isFinite(p + q + r)) { const m = low(up ? t => -f(t) : f, x - h, x + h), y = f(m), j = Math.max(Math.abs(p - q), Math.abs(r - q)); if (Number.isFinite(y) && Math.abs(y - q) <= j * 1.5) { const k = Number(m.toPrecision(7)), e = Math.abs(k) < h * 1e-4 ? 0 : k; out.push([neat(Math.abs(f(e) - y) <= Math.abs(y) * 1e-10 + 1e-12 ? e : m), neat(f(Math.abs(f(e) - y) <= Math.abs(y) * 1e-10 + 1e-12 ? e : m)), up ? 'high' : 'low']); } } p = q; q = r; } return out; }
/** area between f and the axis from a to b, parts below count as minus */
function area(f, a, b) { const G = [[.1488743389816312, .2955242247147529], [.4333953941292472, .2692667193099963], [.6794095682990244, .2190863625159820], [.8650633666889845, .1494513491505806], [.9739065285171717, .0666713443086881]], one = (l, r) => { const m = (l + r) / 2, h = (r - l) / 2; let s = 0; for (const [x, w] of G) s += w * (f(m - h * x) + f(m + h * x)); return s * h; }; const go = (l, r, all, d) => { const m = (l + r) / 2, p = one(l, m), q = one(m, r); return Math.abs(p + q - all) < 1e-12 * (1 + Math.abs(all)) || d > 22 ? p + q : go(l, m, p, d + 1) + go(m, r, q, d + 1); }; let s = 0; for (let i = 0; i < 8; i++) { const l = a + (b - a) * i / 8, r = a + (b - a) * (i + 1) / 8; s += go(l, r, one(l, r), 0); } return neat(s); }
/** all real zeros of a polynomial, from the zeros of its slope */
function realRoots(c) { while (c.length && c[c.length - 1] === 0) c.pop(); if (c.length < 2) return []; if (c.length === 2) return [-c[0] / c[1]]; const f = x => c.reduceRight((s, k) => s * x + k, 0), lim = 1 + Math.max(...c.map(k => Math.abs(k / c[c.length - 1]))), t = [-lim, ...realRoots(c.slice(1).map((k, i) => k * (i + 1))), lim], out = []; const eps = 1e-11 * Math.max(...c.map(Math.abs)); for (let i = 1; i < t.length; i++) { const u = f(t[i - 1]), w = f(t[i]); if (Math.abs(u) < eps && i > 1) out.push(t[i - 1]); else if ((u < 0) !== (w < 0) && Math.abs(w) >= eps) out.push(bisect(f, t[i - 1], t[i])); } return out.map(neat).filter((x, i, l) => !i || Math.abs(x - l[i - 1]) > 1e-9); }

// ---------- turning a formula around, one step at a time, until the letter stands alone ----------
const tk = v => tree1(v.e ? v.e.text() : fmt(v.x, 14));
function isolate(L, R, v, o = {}) {
  const st = [], deg = o.deg !== false, has = n => letters(n).has(v); let a = strip(L), br = [strip(R)], k = false;
  const lines = () => br.map(r => str(a) + ' = ' + str(r)).join(' or '), step = (say, next, f) => { br = br.flatMap(f); a = strip(next); st.push([say, lines()]); };
  if (!has(a)) { [a, br] = [br[0], [a]]; if (a.t !== 'var') st.push(['Swap the sides.', lines()]); }
  const number = r => !letters(r).size, value = r => run(r, { deg }), tidy = r => { if (number(r)) return tk(value(r)); const q = k && letters(r).size === 1 && poly(r, 'k'); return q ? tree1(q.length > 1 && !at(q, 0).zero ? q[0] + (q[1].sign < 0 ? ' - ' : ' + ') + term(q[1].abs(), 'k', 1) : pText(q, 'k')) : r; };
  const lost = (r, f) => number(r) && f(value(r).x);                                       // a case that can't happen is dropped
  for (let i = 0; a.t !== 'var'; i++) {
    if (i > 40) throw new Oops('This is too long for me.'); const t = a.a && strip(a.a), u = a.b && strip(a.b), l = t && has(t), say = n => '`' + str(n) + '`';
    if (a.t === 'neg') step('Change plus and minus on both sides.', t, r => [neg(r)]);
    else if (a.t === 'post' && a.op === '%') step('Percent means divided by 100, so both sides times 100.', t, r => [mul(N(100), r)]);
    else if (a.t === 'fn') {
      const f = a.n, u = strip(a.args[0]), inv = { sinh: 'asinh', cosh: 'acosh', tanh: 'atanh', asin: 'sin', acos: 'cos', atan: 'tan' }[f];
      if (a.args[1] && has(a.args[1])) throw new Oops('I can\'t get ' + v + ' out of the base of this logarithm.');
      if (f === 'sqrt') { if (br.every(r => number(r) && value(r).x < 0)) return { st: [...st, ['A root is never negative, so this has no solution.']], br: [], none: true }; step('Square both sides to get rid of the root.', u, r => lost(r, x => x < 0) ? [] : [pow(r, N(2))]); }
      else if (f === 'cbrt') step('Both sides to the power of 3.', u, r => [pow(r, N(3))]); else if (f === 'ln') step('The opposite of `ln` is `e^x`. Use it on both sides.', u, r => [{ t: 'bin', op: '^', a: tree1('e'), b: r }]); else if (f === 'exp') step('The opposite of `e^x` is `ln`. Use it on both sides.', u, r => [F('ln', r)]);
      else if (f === 'log') { const b = a.args[1] || N(10); step('The opposite of a log with base ' + say(b) + ' is ' + say(b) + ' to the power of it.', u, r => [pow(b, r)]); }
      else if (f === 'abs') { if (br.every(r => number(r) && value(r).x < 0)) return { st: [...st, ['An absolute value is never negative, so this has no solution.']], br: [], none: true }; step('Inside of | | can be plus or minus, so there are two cases.', u, r => lost(r, x => x < 0) ? [] : number(r) && value(r).x === 0 ? [r] : [r, neg(r)]); }
      else if (f === 'sin' || f === 'cos' || f === 'tan') {
        if (!br.every(number)) step('Use the opposite of ' + f + ' on both sides.', u, r => [F('a' + f, r)]);
        else { if (f !== 'tan' && br.every(r => Math.abs(value(r).x) > 1)) return { st: [...st, [f + ' is always between −1 and 1, so this has no solution.']], br: [], none: true }; const full = tree1(deg ? '360' : '2pi'), half = tree1(deg ? '180' : 'pi'), K = p => mul(p, tree1('k')); k = true; step('Use the opposite of ' + f + '. The curve repeats ' + (f === 'tan' ? '(every half turn)' : 'and gets to this height twice in a full turn') + ', so there are many answers. `k` is any whole number.', u, r => { if (f !== 'tan' && lost(r, x => Math.abs(x) > 1)) return []; const g = value(F('a' + f, r)), x = tk(g); if (f === 'tan') return [add(x, K(half))]; const y = f === 'sin' ? (deg && g.e ? tk(value(sub(half, x))) : tk(value({ t: 'bin', op: '-', a: half, b: x }))) : tk(value(neg(x))); return Math.abs(value(y).x - g.x) < 1e-12 || Math.abs(Math.abs(value(y).x - g.x) - value(full).x) < 1e-9 ? [add(x, K(full))] : [add(x, K(full)), add(y, K(full))]; }); }
      }
      else if (inv) step('Use the opposite of ' + f + ' (' + inv + ') on both sides.', u, r => [F(inv, r)]); else throw new Oops('I can\'t turn ' + f + '( ) around.');
    }
    else if (a.t !== 'bin') throw new Oops('I can\'t turn this around.');
    else if (a.op === '+') { const w = l ? u : t; step((con(w) || O).sign < 0 ? 'Add ' + say(neg(w)) + ' on both sides.' : 'Take ' + say(w) + ' away on both sides.', l ? t : u, r => [tidy(sub(r, w))]); }
    else if (a.op === '-') { if (l) step('Add ' + say(u) + ' on both sides.', t, r => [tidy(add(r, u))]); else step('Get ' + say(u) + ' to one side and everything else to the other.', u, r => [tidy(sub(t, r))]); }
    else if (a.op === '*') { const w = l ? u : t; if (number(w) && value(w).x === 0) throw new Oops('Both sides are 0, whatever ' + v + ' is.'); step('Divide both sides by ' + say(w) + '.', l ? t : u, r => [tidy(div(r, w))]); }
    else if (a.op === '/' || a.op === '÷') { if (l) step('Both sides times ' + say(u) + '.', t, r => [tidy(mul(r, u))]); else { if (br.every(r => number(r) && value(r).x === 0)) return { st: [...st, ['A fraction is only 0 when its top is 0, so this has no solution.']], br: [], none: true }; step('Both sides times ' + say(u) + ', then divide by the other side.', u, r => [tidy(div(t, r))]); } }
    else if (a.op === '^') {
      if (l) {
        const e = con(u); if (e && e.zero) throw new Oops('Anything to the power of 0 is 1.');
        if (e && e.int && e.n % 2n === 0n) { if (br.every(r => number(r) && value(r).x < 0)) return { st: [...st, ['An even power is never negative, so this has no real solution.']], br: [], none: true }; const two = e.eq(new Q(2)); step(two ? 'Take the square root on both sides. It can be plus or minus.' : 'Take the root (' + e + 'th) on both sides. It can be plus or minus.', t, r => { if (lost(r, x => x < 0)) return []; const x = tidy(two ? F('sqrt', r) : F('root', r, u)); return number(r) && value(r).x === 0 ? [r] : o.positive ? [x] : [x, neg(x)]; }); }
        else step(e && e.int ? 'Take the ' + (e.eq(new Q(3)) ? 'cube root' : 'root (' + e + 'th)') + ' on both sides.' : 'Both sides to the power of ' + say(div(N(1), u)) + '.', t, r => [tidy(e && e.eq(new Q(3)) ? F('cbrt', r) : e && e.int ? F('root', r, u) : pow(r, div(N(1), u)))]);
      } else { if (br.every(r => number(r) && value(r).x <= 0)) return { st: [...st, ['A positive number to any power stays above 0, so this has no solution.']], br: [], none: true }; const E = t.t === 'var' && t.n === 'e'; step(E ? 'Take `ln` on both sides.' : 'The letter is in the power, so take a log on both sides.', u, r => { if (lost(r, x => x <= 0)) return []; const x = E ? F('ln', r) : F('log', r, t), g = number(x) && value(x); return [g && g.e ? tk(g) : E ? F('ln', r) : div(F('ln', r), F('ln', t))]; }); }
    }
  } return { st, br, k };
}
Object.assign(root, { pText, poly, rat, pDiv, pMul, pAdd, pSub, pScale, pGcd, pAt, whole, trim, term, zeros, turns, area, realRoots, isolate, strip, tree1, neat, tk });
})(typeof module !== 'undefined' ? module.exports : window.PC);
