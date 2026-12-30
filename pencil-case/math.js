'use strict';
/* The calculator's brain. It reads a formula letter by letter (never with eval), works it out exactly when it can
   (fractions, roots, π), and writes it the way a book does. Nothing in here needs the page, so the tests run it in Node. */
(function (root) {
// Every mistake somebody can make ends as one of these: a sentence a person understands, and the place where it happened.
class Oops extends Error { constructor(say, at = -1) { super(say); this.say = say; this.at = at; } }

// ---------- exact fractions ----------
const big = BigInt, absB = n => n < 0n ? -n : n, gcdB = (a, b) => { a = absB(a); b = absB(b); while (b) [a, b] = [b, a % b]; return a; };
const HUGE = 10n ** 400n;
class Q {
  constructor(n, d = 1n) { n = big(n); d = big(d); if (!d) throw new Oops('You can\'t divide by 0.'); if (d < 0n) { n = -n; d = -d; } const g = gcdB(n, d) || 1n; this.n = n / g; this.d = d / g; }
  static of(s) {                                     // '12.50', '-3', '3/4', '1.5E3'
    if (s instanceof Q) return s; if (typeof s === 'bigint') return new Q(s);
    s = String(s).trim(); if (s.includes('/')) { const [a, b] = s.split('/'); return Q.of(a).div(Q.of(b)); }
    const m = /^([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(s); if (!m || !(m[2] + m[3])) throw new Oops('“' + s + '” is not a number.');
    const e = Number(m[4] || 0) - m[3].length, n = big(m[1] + (m[2] + m[3])); if (Math.abs(e) > 380) throw new Oops('That number is too big for me.');
    return e >= 0 ? new Q(n * 10n ** big(e)) : new Q(n, 10n ** big(-e));
  }
  add(b) { return new Q(this.n * b.d + b.n * this.d, this.d * b.d); } sub(b) { return new Q(this.n * b.d - b.n * this.d, this.d * b.d); }
  mul(b) { return new Q(this.n * b.n, this.d * b.d); } div(b) { return new Q(this.n * b.d, this.d * b.n); } neg() { return new Q(-this.n, this.d); }
  pow(k) { return k < 0 ? new Q(this.d, this.n).pow(-k) : new Q(this.n ** big(k), this.d ** big(k)); }
  cmp(b) { const x = this.n * b.d - b.n * this.d; return x < 0n ? -1 : x > 0n ? 1 : 0; } eq(b) { return this.n === b.n && this.d === b.d; }
  get zero() { return this.n === 0n; } get int() { return this.d === 1n; } get sign() { return this.n < 0n ? -1 : this.n > 0n ? 1 : 0; } abs() { return this.n < 0n ? this.neg() : this; }
  num() { let a = Number(this.n), b = Number(this.d); if (Number.isFinite(a) && Number.isFinite(b)) return a / b; const s = big(Math.max(0, Math.max(absB(this.n).toString(2).length, this.d.toString(2).length) - 1000)); return Number(this.n >> s) / Number(this.d >> s); }
  toString() { return this.d === 1n ? String(this.n) : this.n + '/' + this.d; }
}
const isqrt = n => { if (n < 2n) return n; let x = big(Math.floor(Math.sqrt(Number(n > HUGE ? 1n : n)))) || 1n; if (n > HUGE) x = 10n ** big(Math.ceil(n.toString().length / 2)); for (;;) { const y = (x + n / x) >> 1n; if (absB(y - x) <= 1n) { x = y; break; } x = y; } while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; };
/** √N = out · √inside, with nothing left to take out. null when N is too big to split. */
function rootOut(N) {
  if (N > 9000000000000000n) { const r = isqrt(N); return r * r === N ? [r, 1n] : null; }
  let n = Number(N), o = 1, i = 1; for (let p = 2; p * p * p <= n; p++) { let c = 0; while (n % p === 0) { n /= p; c++; } if (c) { o *= p ** (c >> 1); if (c & 1) i *= p; } }
  const r = Math.round(Math.sqrt(n)); if (r * r === n) o *= r; else i *= n; return [big(o), big(i)];
}

// ---------- exact numbers with roots and π: a sum of fraction · √k · π^p ----------
class Ex {
  constructor(t) { this.t = t; }
  static of(q) { q = Q.of(q); return new Ex(q.zero ? [] : [{ q, k: 1n, p: 0 }]); }
  static make(list) { const m = new Map(); for (const { q, k, p } of list) { const id = k + '|' + p, o = m.get(id); m.set(id, { q: o ? o.q.add(q) : q, k, p }); } return new Ex([...m.values()].filter(t => !t.q.zero).sort((a, b) => b.p - a.p || (a.k < b.k ? -1 : 1))); }
  add(b) { return Ex.make([...this.t, ...b.t]); } neg() { return new Ex(this.t.map(t => ({ ...t, q: t.q.neg() }))); } sub(b) { return this.add(b.neg()); }
  mul(b) { const out = []; for (const x of this.t) for (const y of b.t) { const g = gcdB(x.k, y.k); out.push({ q: x.q.mul(y.q).mul(new Q(g)), k: x.k * y.k / (g * g), p: x.p + y.p }); } return Ex.make(out); }
  inv() { const t = this.t; if (!t.length) throw new Oops('You can\'t divide by 0.'); if (t.length === 1) return new Ex([{ q: new Q(1).div(t[0].q.mul(new Q(t[0].k))), k: t[0].k, p: -t[0].p }]); if (t.length > 2) return null; const c = new Ex([t[0], { ...t[1], q: t[1].q.neg() }]), low = this.mul(c); return low.t.length === 1 ? c.mul(low.inv()) : null; }
  pow(n) { if (n < 0) { const i = this.inv(); return i && i.pow(-n); } if (this.t.length === 1) { const { q, k, p } = this.t[0]; return Ex.make([{ q: q.pow(n).mul(new Q(k ** big(n >> 1))), k: n & 1 ? k : 1n, p: p * n }]); } if (n > 12 && this.t.length > 1) return null; let r = Ex.of(1); for (let i = 0; i < n; i++) r = r.mul(this); return r; }
  sqrt() { if (!this.t.length) return this; const { q, k, p } = this.t[0]; if (this.t.length > 1 || k !== 1n || p % 2 || q.sign < 0) return null; const r = rootOut(q.n * q.d); return r && new Ex([{ q: new Q(r[0], q.d), k: r[1], p: p / 2 }]); }
  /** the plain fraction, or null when there's a root or π in it */
  get q() { return !this.t.length ? new Q(0) : this.t.length === 1 && this.t[0].k === 1n && !this.t[0].p ? this.t[0].q : null; }
  num() { let s = 0; for (const { q, k, p } of this.t) s += q.num() * Math.sqrt(Number(k)) * Math.PI ** p; return s; }
  eq(b) { return !this.sub(b).t.length; }
  get tooBig() { return this.t.some(({ q }) => q.n > HUGE || q.n < -HUGE || q.d > HUGE); }
  /** as a formula: (1+sqrt(5))/2 */
  text() {
    if (!this.t.length) return '0'; let D = 1n; for (const { q } of this.t) D = D * q.d / gcdB(D, q.d); const low = Math.max(0, ...this.t.map(t => -t.p));
    const parts = this.t.map(({ q, k, p }) => { const c = q.n * (D / q.d), a = absB(c), pp = p + low, rest = (pp ? 'pi' + (pp > 1 ? '^' + pp : '') : '') + (k !== 1n ? 'sqrt(' + k + ')' : ''); return [c < 0n, (a !== 1n || !rest ? String(a) : '') + rest]; });
    const top = parts.map(([m, s], i) => (m ? '-' : i ? '+' : '') + s).join(''), under = (D !== 1n || !low ? String(D) : '') + (low ? 'pi' + (low > 1 ? '^' + low : '') : '');
    return under === '1' ? top : (parts.length > 1 ? '(' + top + ')' : top) + '/' + (D !== 1n && low ? '(' + under + ')' : under);
  }
}

// ---------- letters → pieces ----------
const R = Math.PI / 180, fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const choose = (n, k) => { if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) return NaN; if (k > n) return 0; k = Math.min(k, n - k); let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r) < 2 ** 53 ? Math.round(r) : r; };
/** all functions with plain numbers; d says whether angles are in degrees */
const FN = {
  sin: (d, x) => Math.sin(d ? x * R : x), cos: (d, x) => Math.cos(d ? x * R : x), tan: (d, x) => Math.tan(d ? x * R : x), cot: (d, x) => 1 / Math.tan(d ? x * R : x), sec: (d, x) => 1 / Math.cos(d ? x * R : x), csc: (d, x) => 1 / Math.sin(d ? x * R : x),
  asin: (d, x) => Math.asin(x) / (d ? R : 1), acos: (d, x) => Math.acos(x) / (d ? R : 1), atan: (d, x) => Math.atan(x) / (d ? R : 1),
  sinh: (d, x) => Math.sinh(x), cosh: (d, x) => Math.cosh(x), tanh: (d, x) => Math.tanh(x), asinh: (d, x) => Math.asinh(x), acosh: (d, x) => Math.acosh(x), atanh: (d, x) => Math.atanh(x),
  ln: (d, x) => x > 0 ? Math.log(x) : NaN, log: (d, x, b) => !(x > 0) ? NaN : b === undefined ? Math.log10(x) : b > 0 && b !== 1 ? Math.log(x) / Math.log(b) : NaN, exp: (d, x) => Math.exp(x),
  sqrt: (d, x) => Math.sqrt(x), cbrt: (d, x) => Math.cbrt(x), root: (d, x, n) => x < 0 && Math.abs(n % 2) === 1 ? -((-x) ** (1 / n)) : x ** (1 / n), abs: (d, x) => Math.abs(x), sign: (d, x) => Math.sign(x),
  floor: (d, x) => Math.floor(x), ceil: (d, x) => Math.ceil(x), round: (d, x, n = 0) => Math.round(x * 10 ** n) / 10 ** n, min: (d, ...a) => Math.min(...a), max: (d, ...a) => Math.max(...a), mod: (d, a, b) => a - b * Math.floor(a / b),
  gcd: (d, ...a) => a.every(Number.isInteger) ? a.reduce(gcd) : NaN, lcm: (d, ...a) => a.every(Number.isInteger) ? a.reduce((x, y) => x && y ? Math.abs(x * y) / gcd(x, y) : 0) : NaN, ncr: (d, n, k) => choose(n, k), npr: (d, n, k) => choose(n, k) * fact(k),
};
const MANY = { log: [1, 2], root: [2, 2], round: [1, 2], min: [1, 99], max: [1, 99], mod: [2, 2], gcd: [2, 99], lcm: [2, 99], ncr: [2, 2], npr: [2, 2] }, MID = { mod: 1, ncr: 1, npr: 1 };
const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', lg: 'log', sgn: 'sign', cosec: 'csc', '√': 'sqrt', '∛': 'cbrt' };
const WORDS = [...Object.keys(FN), ...Object.keys(ALIAS).filter(a => a.length > 1), 'pi', 'ans'].sort((a, b) => b.length - a.length);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', OPS = { '×': '*', '·': '*', '⋅': '*', '∙': '*', '*': '*', '−': '-', '–': '-', '-': '-', '+': '+', '/': '/', '÷': '÷', ':': '÷', '^': '^', '±': '±' };
function lex(src) {
  const out = [], bad = [], open = []; let i = 0;
  const put = (k, v, len) => { out.push({ k, v, s: i, e: i + len }); i += len; };
  while (i < src.length) {
    const c = src[i], rest = src.slice(i), list = open[open.length - 1]; let m;
    if (/\s/.test(c)) { i++; continue; }
    if (!list && (m = /^[1-9]\d{0,2}(?:,\d{3})+(?![\d,])(?:\.\d+)?/.exec(rest))) { put('num', m[0].replace(/,/g, ''), m[0].length); continue; }     // 1,000,000
    if (m = (list ? /^(?:\d+\.?\d*|\.\d+)/ : /^(?:\d+(?:[.,]\d+|\.)?|[.,]\d+)/).exec(rest)) {                                                         // 3.5 and 3,5
      const x = /^(?:E[+-−]?\d+|e\d+)(?![\d.])/.exec(rest.slice(m[0].length)); put('num', m[0].replace(',', '.').replace(/^\./, '0.').replace(/\.$/, '') + (x ? x[0].replace('−', '-') : ''), m[0].length + (x ? x[0].length : 0)); continue;
    }
    if (m = /^(?:Δ[A-Za-z]|[A-Za-zα-ωΑ-Ω])_(?:[A-Za-z0-9]+)/.exec(rest) || /^Δ[A-Za-z]/.exec(rest)) { put('id', m[0], m[0].length); continue; }
    if (m = /^[A-Za-z]+/.exec(rest)) {
      const low = m[0].toLowerCase(), w = WORDS.find(w => low.startsWith(w));
      if (!w) put('id', c, 1); else if (w === 'pi' || w === 'ans') put('id', w, w.length); else { const f = ALIAS[w] || w; put(MID[f] && !/^\s*\(/.test(rest.slice(w.length)) ? 'mid' : 'fn', f, w.length); }
      continue;
    }
    if (c === 'π') { put('id', 'pi', 1); continue; } if (/[α-ωΑ-Ω]/.test(c)) { put('id', c, 1); continue; }
    if (ALIAS[c]) { put('fn', ALIAS[c], 1); continue; }
    if (rest.startsWith('**')) { put('op', '^', 2); continue; }
    if (OPS[c]) { put('op', OPS[c], 1); continue; }
    if ('([{'.includes(c)) { const p = out[out.length - 1]; open.push(!!(p && p.k === 'fn' && MANY[p.v])); put('(', '(', 1); continue; }
    if (')]}'.includes(c)) { open.pop(); put(')', ')', 1); continue; }
    if (c === ',' || c === ';') { put(',', ',', 1); continue; }
    if ('!%°'.includes(c)) { put('post', c, 1); continue; } if (c === '|') { put('|', '|', 1); continue; }
    if (c === '_') { put('_', '_', 1); continue; }
    if (m = /^[⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/.exec(rest)) { put('sup', [...m[0]].map(x => x === '⁻' ? '-' : SUP.indexOf(x)).join(''), m[0].length); continue; }
    bad.push({ say: c === '=' ? 'This has an equals sign. Take it out, or solve it with “Equations”.' : 'I can\'t read “' + c + '” here.', at: i }); put('raw', c, 1);
  }
  out.bad = bad; return out;
}

// ---------- pieces → a tree. It always gives a tree, even for half a formula: what's missing becomes a "hole" ----------
function parse(src) {
  src = String(src); const tk = lex(src), bad = tk.bad; let i = 0, bars = 0;
  const at = () => tk[i] ? tk[i].s : src.length, is = (k, v) => tk[i] && tk[i].k === k && (!v || v.includes(tk[i].v));
  const hole = say => { bad.push({ say: say || 'Something is missing here.', at: at() }); return { t: 'hole', s: at(), e: at() }; };
  const bin = (op, a, b, p, o) => ({ t: 'bin', op, a, b, at: p, s: a.s, e: b.e, ...o });
  const starts = () => tk[i] && (['num', 'id', 'fn', '('].includes(tk[i].k) || (is('|') && !bars));
  function sum() { let a = term(); while (is('op', '+-±')) { const o = tk[i++]; a = bin(o.v, a, term(), o.s); } return a; }
  function term() {
    let a = unary();
    for (;;) {
      if (is('op', '*/÷') || is('mid')) { const o = tk[i++], b = unary(); a = o.k === 'mid' ? { t: 'fn', n: o.v, args: [a, b], mid: o, s: a.s, e: b.e, at: o.s } : bin(o.v, a, b, o.s); }
      else if (starts()) { if (is('num') && tk[i - 1].k === 'num') bad.push({ say: 'A sign is missing between ' + tk[i - 1].v + ' and ' + tk[i].v + '.', at: at() }); const p = at(); a = bin('*', a, power(), p, { soft: true }); }
      else return a;
    }
  }
  function unary() { if (is('op', '-±')) { const o = tk[i++], a = unary(); return { t: 'neg', a, pm: o.v === '±', at: o.s, s: o.s, e: a.e }; } if (is('op', '+')) { i++; return unary(); } return power(); }
  function power() { const a = postfix(); if (!is('op', '^')) return a; const o = tk[i++], neg = is('op', '-') ? tk[i++] : null; let b = power(); if (neg) b = { t: 'neg', a: b, at: neg.s, s: neg.s, e: b.e }; return bin('^', a, b, o.s); }
  function postfix() { let a = atom(); for (;;) { if (is('post')) { const o = tk[i++]; a = { t: 'post', op: o.v, a, at: o.s, s: a.s, e: o.e }; } else if (is('sup')) { const o = tk[i++]; a = bin('^', a, { t: 'num', v: o.v, s: o.s, e: o.e, sup: true }, o.s, { sup: true }); } else return a; } }
  function inside(o) { const a = is(')') || !tk[i] ? hole('There\'s nothing in the brackets.') : sum(); const c = is(')') ? tk[i++] : null; return { t: 'par', a, s: o.s, e: c ? c.e : a.e, closed: !!c }; }
  function atom() {
    const o = tk[i]; if (!o) return hole(src.trim() ? 'The formula stops too early. Something is missing at the end.' : 'Type something first.');
    if (o.k === 'num') { i++; return { t: 'num', v: o.v, s: o.s, e: o.e }; } if (o.k === 'id') { i++; return { t: 'var', n: o.v, s: o.s, e: o.e }; }
    if (o.k === '(') { i++; return inside(o); }
    if (o.k === '|') { i++; bars++; const a = sum(); bars--; const c = is('|') ? tk[i++] : null; return { t: 'fn', n: 'abs', args: [a], bar: true, s: o.s, e: c ? c.e : a.e, closed: !!c, at: o.s }; }
    if (o.k === 'fn') {
      i++; let pw = null, base = null; if (is('_')) { i++; base = atom(); }
      if (is('op', '^') || is('sup')) { const h = tk[i++]; if (h.k === 'sup') pw = { t: 'num', v: h.v, s: h.s, e: h.e, sup: true }; else { const neg = is('op', '-') ? tk[i++] : null; pw = atom(); if (neg) pw = { t: 'neg', a: pw, at: neg.s, s: neg.s, e: pw.e }; } pw.at = h.s; }
      const f = { t: 'fn', n: o.v, args: [], s: o.s, at: o.s, name: o };
      if (is('(')) { const p = tk[i++]; f.open = p.s; f.args.push(is(')') || !tk[i] ? hole('There\'s nothing in the brackets.') : sum()); while (is(',')) { f.commas = [...f.commas || [], tk[i++].s]; f.args.push(sum()); } const c = is(')') ? tk[i++] : null; f.closed = !!c; f.e = c ? c.e : f.args[f.args.length - 1].e; }
      else { let a = is('op', '-') ? unary() : power(); while (o.v !== 'sqrt' && o.v !== 'cbrt' && starts() && !is('fn') && !is('(')) a = bin('*', a, power(), at(), { soft: true }); f.args.push(a); f.bare = true; f.e = a.e; }
      if (base) f.args.push(base), f.under = true;
      const [lo, hi] = MANY[o.v] || [1, 1]; if (f.args.length < lo || f.args.length > hi) bad.push({ say: f.args.length < lo ? o.v + '( ) needs ' + lo + ' numbers with a comma between them.' : o.v + '( ) takes only ' + (hi === 1 ? 'one number. Use a point for decimals, like 3.5.' : hi + ' numbers.'), at: o.s });
      if (!pw) return f; const inv = (pw.t === 'neg' ? '-' + pw.a.v : pw.v) === '-1' && FN['a' + o.v]; if (inv) { f.n = 'a' + o.v; f.inv = pw; return f; } return bin('^', f, pw, pw.at, { early: true, e: f.e });
    }
    if (o.k === ')') return hole(tk[i - 1] ? 'Something is missing before this bracket.' : 'It can\'t start with ).');
    if (o.k === 'op' || o.k === 'post' || o.k === 'mid') return hole('A number is missing before “' + (o.v === '*' ? '×' : o.v) + '”.'); i++; return { t: 'raw', v: src.slice(o.s, o.e), s: o.s, e: o.e };
  }
  let a = sum(); while (tk[i]) { const o = tk[i]; if (o.k === ')') bad.push({ say: 'There\'s one ) too many.', at: o.s }); else if (o.k !== 'raw') bad.push({ say: o.k === ',' ? 'I don\'t know what to do with this comma.' : 'I can\'t read “' + src.slice(o.s, o.e) + '” here.', at: o.s }); i++; a = bin('*', a, { t: 'raw', v: src.slice(o.s, o.e), s: o.s, e: o.e }, o.s, { soft: true }); if (tk[i] && !is(')') && !is(',') && !is('raw')) a = bin('*', a, sum(), at(), { soft: true }); }
  return { ast: a, bad: bad.sort((x, y) => x.at - y.at), src };
}

// ---------- working it out ----------
const NEEDS = { sqrt: 'A minus number has no real square root.', ln: 'ln only works for numbers above 0.', log: 'A logarithm needs numbers above 0 (and the base can\'t be 1).', asin: 'sin⁻¹ only takes numbers from −1 to 1.', acos: 'cos⁻¹ only takes numbers from −1 to 1.', gcd: 'gcd only works with whole numbers.', lcm: 'lcm only works with whole numbers.', ncr: 'nCr only works with whole numbers from 0 up.', npr: 'nPr only works with whole numbers from 0 up.', acosh: 'acosh needs a number from 1 up.', atanh: 'atanh needs a number between −1 and 1.', root: 'This root isn\'t a real number.' };
const s3 = { q: new Q(1, 2), k: 3n, p: 0 }, s2 = { q: new Q(1, 2), k: 2n, p: 0 }, q6 = { q: new Q(1, 4), k: 6n, p: 0 }, q2 = { q: new Q(1, 4), k: 2n, p: 0 }, m2 = { q: new Q(-1, 4), k: 2n, p: 0 };
const SIN = { 0: Ex.of(0), 15: Ex.make([q6, m2]), 30: Ex.of('1/2'), 45: new Ex([s2]), 60: new Ex([s3]), 75: Ex.make([q6, q2]), 90: Ex.of(1) };
/** exact sine of whole multiples of 15 degrees */
const sin15 = g => { g = ((g % 360) + 360) % 360; return g > 180 ? sin15(g - 180).neg() : SIN[g > 90 ? 180 - g : g]; };
const val = e => e && !e.tooBig ? { x: e.num(), e } : e ? { x: e.num(), e: null } : null, flo = x => ({ x, e: null });
function rootInt(n, k) { if (n < 0n) return k % 2 ? (r => r === null ? null : -r)(rootInt(-n, k)) : null; const g = big(Math.round(Number(n) ** (1 / k)) || 0); for (const c of [g, g + 1n, g - 1n]) if (c >= 0n && c ** big(k) === n) return c; return null; }
function powEx(a, b) {                               // exact powers, or null
  const q = b.e && b.e.q; if (!a.e || !q) return null; const n = Number(q.n), d = Number(q.d); if (Math.abs(n) > 1400 || d > 60) return null;
  if (d === 1) return a.e.pow(n); if (d === 2) { const s = a.e.sqrt(); return s && s.pow(n); }
  const z = a.e.q; if (!z || z.zero) return null; const u = rootInt(z.n, d), v = rootInt(z.d, d); return u === null || v === null ? null : Ex.of(new Q(u, v)).pow(n);
}
function logEx(x, b) { const a = x.e && x.e.q, c = b.e && b.e.q; if (!a || !c || a.sign <= 0 || c.sign <= 0) return null; const r = Math.log(x.x) / Math.log(b.x); for (let d = 1; d < 9; d++) { const n = Math.round(r * d); if (Math.abs(r * d - n) < 1e-9 && Math.abs(n) < 1200) return c.pow(n).eq(a.pow(d)) ? Ex.of(new Q(n, d)) : null; } return null; }
/** env: { deg, vars: { x: {x, e} or a number }, ans } → { x: the number, e: exact or null } */
function run(n, env) {
  const deg = env.deg, go = m => run(m, env), fail = (say, p) => { throw new Oops(say, p === undefined ? n.at : p); };
  switch (n.t) {
    case 'hole': fail('Something is missing here.', n.s); break; case 'raw': fail('I can\'t read “' + n.v + '” here.', n.s); break;
    case 'num': { const e = /e([+-]?\d+)$/i.exec(n.v); if (e && Math.abs(e[1]) > 300) return Number.isFinite(+n.v) ? flo(+n.v) : fail('That number is too big for me.', n.s); return val(Ex.of(n.v)); }
    case 'par': return go(n.a);
    case 'var': {
      if (n.n === 'pi') return { x: Math.PI, e: new Ex([{ q: new Q(1), k: 1n, p: 1 }]) }; const v = n.n === 'ans' ? (env.ans || 0) : env.vars && Object.prototype.hasOwnProperty.call(env.vars, n.n) ? env.vars[n.n] : undefined;
      if (v !== undefined) return typeof v === 'object' ? v : Number.isInteger(v) && Math.abs(v) < 2 ** 53 ? val(Ex.of(v)) : flo(v); if (n.n === 'e') return flo(Math.E);
      const w = env.src && (/[A-Za-z]+$/.exec(env.src.slice(0, n.s)) || [''])[0] + (/^[A-Za-z]+/.exec(env.src.slice(n.s)) || [n.n])[0]; return fail(w && w.length > 1 ? 'I don\'t know “' + w + '”.' : 'I don\'t know what “' + n.n + '” is. Put a number there.', n.s);
    }
    case 'neg': { if (n.pm) fail('Choose + or − instead of ±.'); const a = go(n.a); return { x: -a.x, e: a.e && a.e.neg() }; }
    case 'post': {
      const a = go(n.a); if (n.op === '%') return a.e ? val(a.e.mul(Ex.of('1/100'))) : flo(a.x / 100); if (n.op === '°') return deg ? a : a.e ? val(a.e.mul(new Ex([{ q: new Q(1, 180), k: 1n, p: 1 }]))) : flo(a.x * R);
      if (!Number.isInteger(a.x) || a.x < 0) fail('Only whole numbers from 0 up have a factorial (!).'); if (a.x > 170) fail('That factorial is too big for me. 170! is the biggest.'); let f = 1n; for (let i = 2; i <= a.x; i++) f *= big(i); return val(Ex.of(f));
    }
    case 'bin': {
      if (n.op === '±') fail('Choose + or − instead of ±.');
      const a = go(n.a), pc = (n.op === '+' || n.op === '-') && n.b.t === 'post' && n.b.op === '%'; let b = go(n.b); if (pc) b = a.e && b.e ? val(a.e.mul(b.e)) || flo(a.x * b.x) : flo(a.x * b.x);     // 50 + 10% means 10% of the 50, like on every phone
      let x, e = null; const both = a.e && b.e;
      if (n.op === '+') { x = a.x + b.x; e = both && a.e.add(b.e); } else if (n.op === '-') { x = a.x - b.x; e = both && a.e.sub(b.e); } else if (n.op === '*') { x = a.x * b.x; e = both && a.e.mul(b.e); }
      else if (n.op === '^') { if (a.x === 0 && b.x <= 0) fail(b.x ? 'You can\'t divide by 0 (that\'s what a minus power does).' : '0 to the power of 0 has no fixed value.'); x = a.x ** b.x; e = powEx(a, b); if (Number.isNaN(x) && !e) fail('A minus number with this power isn\'t a real number.'); }
      else { if (b.x === 0) fail('You can\'t divide by 0.', n.b.s); x = a.x / b.x; const i = both && b.e.inv(); e = i && a.e.mul(i); }
      const v = e && val(e); if (v) x = v.x; if (!Number.isFinite(x)) fail('That number is too big for me.'); return v || flo(x);
    }
    case 'fn': {
      const a = n.args.map(go), x = a.map(v => v.x), one = a[0], f = n.n; let e = null;
      const g = one.e && (deg ? one.e.q : one.e.t.length === 0 ? new Q(0) : one.e.t.length === 1 && one.e.t[0].p === 1 && one.e.t[0].k === 1n ? one.e.t[0].q.mul(new Q(180)) : null), m15 = g && g.int && g.n % 15n === 0n ? Number(g.n % 360n) : null;
      if (m15 !== null && 'sin cos tan cot sec csc'.includes(f) && f.length === 3) { const s = sin15(m15), c = sin15(m15 + 90), over = (p, q) => q.t.length ? p.mul(q.inv()) : fail(f + ' of ' + (deg ? g + '°' : 'this angle') + ' has no value.'); e = f === 'sin' ? s : f === 'cos' ? c : f === 'tan' ? over(s, c) : f === 'cot' ? over(c, s) : over(Ex.of(1), f === 'sec' ? c : s); }
      else if (f === 'asin' || f === 'acos' || f === 'atan') { const r = FN[f](true, x[0]), k = Math.round(r / 15) * 15; if (one.e && Math.abs(r - k) < 1e-9) { const s = sin15(k), c = sin15(k + 90); if (f === 'atan' ? c.t.length && s.mul(c.inv()).eq(one.e) : (f === 'asin' ? s : c).eq(one.e)) e = deg ? Ex.of(k) : new Ex(k ? [{ q: new Q(k, 180), k: 1n, p: 1 }] : []); } }
      else if (f === 'sqrt') e = one.e && one.e.sqrt(); else if (f === 'cbrt') e = one.e && one.e.t.length ? powEx(one, val(Ex.of('1/3'))) : one.e; else if (f === 'root' && Number.isInteger(x[1]) && x[1]) e = powEx(one, val(Ex.of(new Q(1, x[1]))));
      else if (f === 'abs') e = one.e && (one.x < 0 ? one.e.neg() : one.e); else if (f === 'log') e = logEx(one, a[1] || val(Ex.of(10)));
      else if (f === 'min' || f === 'max') return a.reduce((p, q) => (f === 'min' ? q.x < p.x : q.x > p.x) ? q : p); else if ((f === 'floor' || f === 'ceil') && one.e && one.e.q) { const { n: u, d } = one.e.q, lo = u >= 0n ? u / d : -((-u + d - 1n) / d); e = Ex.of(f === 'floor' || u % d === 0n ? lo : lo + 1n); }
      else if ((f === 'mod' || f === 'gcd' || f === 'lcm') && a.every(v => v.e && v.e.q && v.e.q.int)) { const w = a.map(v => v.e.q.n); if (f === 'mod' && !w[1]) fail('You can\'t divide by 0.'); e = Ex.of(f === 'mod' ? ((w[0] % w[1]) + w[1]) % w[1] : w.reduce((p, q) => f === 'gcd' ? gcdB(p, q) : p && q ? absB(p * q) / gcdB(p, q) : 0n)); }
      else if ((f === 'ncr' || f === 'npr') && x.every(v => Number.isInteger(v) && v >= 0 && v < 3000)) { let r = x[1] > x[0] ? 0n : 1n; for (let i = 0; r && i < x[1]; i++) r = r * big(x[0] - i) / (f === 'ncr' ? big(i + 1) : 1n); e = Ex.of(r); }
      if (e) { const v = val(e); if (Number.isFinite(v.x)) return v; } const y = FN[f](deg, ...x); if (Number.isNaN(y)) fail(NEEDS[f] || f + ' doesn\'t work with this number.'); if (!Number.isFinite(y) || Math.abs(y) > 1e300) fail(f === 'atanh' ? NEEDS.atanh : 'That number is too big for me.'); return flo(y);
    }
  }
}
/** a formula as text → its answer. Throws an Oops that says what's wrong and where. */
function work(src, env = {}) { const p = parse(src); if (p.bad.length) throw new Oops(p.bad[0].say, p.bad[0].at); return { ...run(p.ast, { ...env, src: p.src }), ast: p.ast }; }

/** a tree → a quick function for graphs. env holds the letters and { deg }; no answer is NaN, never an error */
function quick(n, env) {
  if (n.t === 'num') { const v = +n.v; return () => v; } if (n.t === 'par') return quick(n.a, env); if (n.t === 'neg') { const a = quick(n.a, env); return () => -a(); }
  if (n.t === 'var') { const k = n.n; if (k === 'pi') return () => Math.PI; if (k === 'e' && !('e' in env)) return () => Math.E; return () => env[k] === undefined ? NaN : env[k]; }
  if (n.t === 'post') { const a = quick(n.a, env); return n.op === '%' ? () => a() / 100 : n.op === '°' ? () => env.deg ? a() : a() * R : () => { const v = a(); return Number.isInteger(v) && v >= 0 && v < 171 ? fact(v) : NaN; }; }
  if (n.t === 'fn') { const f = FN[n.n], a = n.args.map(x => quick(x, env)); return a.length === 1 ? () => f(env.deg, a[0]()) : () => f(env.deg, ...a.map(x => x())); }
  if (n.t !== 'bin') return () => NaN; const a = quick(n.a, env), b = quick(n.b, env);
  if (n.op === '^') { const odd = oddRoot(n.b); return odd ? () => { const x = a(); return x < 0 ? (odd[0] % 2 ? -1 : 1) * (-x) ** (odd[0] / odd[1]) : x ** (odd[0] / odd[1]); } : () => a() ** b(); }
  return n.op === '+' ? () => a() + b() : n.op === '-' ? () => a() - b() : n.op === '*' ? () => a() * b() : () => a() / b();
}
const oddRoot = b => { while (b.t === 'par') b = b.a; if (b.t !== 'bin' || b.op !== '/' || b.a.t !== 'num' || b.b.t !== 'num') return null; const p = +b.a.v, q = +b.b.v; return Number.isInteger(p) && Number.isInteger(q) && q % 2 && gcd(p, q) === 1 ? [p, q] : null; };
/** which letters are in it (without π and e) */
function letters(n, set = new Set()) { if (n.t === 'var') { if (n.n !== 'pi' && n.n !== 'e' && n.n !== 'ans') set.add(n.n); } else for (const k of [n.a, n.b, ...(n.args || [])]) if (k) letters(k, set); return set; }
Object.assign(root, { Oops, Q, Ex, lex, parse, run, work, quick, letters, FN, rootOut, gcdB, absB, isqrt });
})(typeof module !== 'undefined' ? module.exports : (window.PC = window.PC || {}));
