'use strict';
/* Writes formulas the way a book does (fractions, roots, small raised numbers), reads them out as words, and finds slopes. */
(function (root) {
const { Q, parse, letters } = root === (typeof window !== 'undefined' && window.PC) ? root : Object.assign(root, require('./math.js'));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
const NAME = { pi: 'π', ans: 'Ans', ncr: 'nCr', npr: 'nPr' };
/** 1234567.5 → 1 234 567.5 with thin spaces, easier to read */
const group = v => { const m = /^(\d{5,})(\..*)?$/.exec(v); return m ? m[1].replace(/\B(?=(\d{3})+$)/g, '\u2009') + (m[2] || '') : v; };
/** a number → short text. Very big and very small ones become 1.5*10^20 */
function fmt(x, d = 12) {
  if (typeof x !== 'number') x = Number(x); if (Number.isNaN(x)) return '?'; if (!Number.isFinite(x)) return x > 0 ? '∞' : '-∞'; const a = Math.abs(x); if (a < 1e-300) return '0';
  if (Number.isInteger(x) && a < 1e15) return String(x); if (a < 1e15 && a >= 1e-6) return String(Number(x.toPrecision(d)));
  const [m, e] = x.toExponential(d - 1).split('e'), k = String(Number(m)); return (k === '1' ? '' : k === '-1' ? '-' : k + '*') + '10^' + Number(e);
}
/** numbers for normal text: 1.5 × 10²⁰ */
const plain = (x, d) => group(fmt(x, d).replace('-', '−')).replace(/\*?10\^(-?)(\d+)/, (m, s, n) => (m[0] === '*' ? ' × ' : '') + '10' + (s ? '⁻' : '') + [...n].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''));

/** a fraction as a normal decimal number, when it ends after at most max places; otherwise null */
function dec(q, max = 12) { let d = q.d, k = 0; while (d % 10n === 0n) { d /= 10n; k++; } while (d % 2n === 0n) { d /= 2n; k++; } while (d % 5n === 0n) { d /= 5n; k++; } if (d !== 1n || k > max) return null; const n = q.n < 0n ? -q.n : q.n, s = String(n * 10n ** BigInt(k) / q.d).padStart(k + 1, '0'), t = k ? s.slice(0, -k) + '.' + s.slice(-k).replace(/0+$/, '') : s; return (q.n < 0n ? '-' : '') + t.replace(/\.$/, ''); }
/** an answer → what to show, best first: [['=', '3/4'], ['=', '0.75']] */
function answer(v, src = '') {
  const e = v.e, q = e && e.q, near = [Math.abs(v.x) < 1e15 && Number.isInteger(v.x) && !e ? '=' : '≈', fmt(v.x)]; if (!e) return [near];
  if (q && q.int) { const s = String(q.n); return s.length > 22 ? [['≈', fmt(v.x)], ['=', s]] : [['=', s]]; }
  if (q) { const d = dec(q), f = ['=', q.toString()], long = q.d > 99999n || (q.n < 0n ? -q.n : q.n) > 10n ** 12n; if (d) return long || /\d[.,]\d/.test(src) ? (long ? [['=', d]] : [['=', d], f]) : [f, ['=', d]]; return long ? [near] : [f, near]; }
  return e.t.length > 4 || e.text().length > 40 ? [near] : [['=', e.text()], near];
}

// ---------- the drawing ----------
const ROOT = '<svg class="rs" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.5 12.5 3 11l3.4 8L10 .7" vector-effect="non-scaling-stroke"/></svg>';
/** p comes from parse(). opt.caret (a place in the text) makes it live: every piece knows its place, so a tap can find it. */
function draw(p, opt = {}) {
  const leaves = [], live = opt.caret !== undefined, sel = opt.sel, off = opt.off || 0;
  const L = (text, s, e, c = '') => '\u0001' + (leaves.push({ text, s, e, c }) - 1) + '\u0002', Z = s => live ? L('', s, s + 1, 'z') : '';
  const tail = n => n.t === 'par' && n.closed ? Z(n.e - 1) : '', bare = n => n.t === 'par' ? Z(n.s) + D(n.a) : D(n);
  const pa = (inner, closed = true) => `<span class="pa${closed ? '' : ' open'}">${inner}</span>`;
  const sign = (n, c = 'op') => L({ '-': '−', '*': opt.cross ? '×' : '·' }[n.op] || n.op, n.at, n.at + 1, c);
  function fun(n, pw) {
    const inner = () => Z(n.open) + n.args.map((a, i) => (i ? L(', ', n.commas ? n.commas[i - 1] : 0, n.commas ? n.commas[i - 1] + 1 : 0) : '') + D(a)).join(''), end = () => n.closed ? Z(n.e - 1) : '';
    if (n.mid) return D(n.args[0]) + L(NAME[n.n] || n.n, n.mid.s, n.mid.e, 'op fn') + D(n.args[1]);
    if (n.n === 'abs') return n.bar ? `<span class="ab">${Z(n.s)}${D(n.args[0])}</span>${end()}` : `<span class="ab">${Z(n.open)}${D(n.args[0])}</span>${end()}`;
    if (n.n === 'sqrt' || n.n === 'cbrt' || n.n === 'root') { const k = n.n === 'cbrt' ? '<sup class="ri">3</sup>' : n.n === 'root' && n.args[1] ? '<sup class="ri">' + (n.commas ? Z(n.commas[0]) : '') + D(n.args[1]) + '</sup>' : ''; return `${k}<span class="rt">${ROOT}<span class="in">${n.bare ? Z(n.at) + bare(n.args[0]) : Z(n.open) + D(n.args[0])}</span></span>${n.bare ? tail(n.args[0]) : end()}` + (pw ? `<sup>${D(pw)}</sup>` : ''); }
    const nm = L(NAME[n.n] || (n.inv ? n.n.slice(1) : n.n), n.name ? n.name.s : n.s, n.name ? n.name.e : n.s + 1, 'fn') + (n.inv ? `<sup>${D(n.inv)}</sup>` : '') + (pw ? `<sup>${D(pw)}</sup>` : '');
    if (n.n === 'log' && n.args.length === 2) return nm + `<sub>${bare(n.args[1])}${tail(n.args[1])}</sub>` + (n.bare ? D(n.args[0]) : pa(Z(n.open) + D(n.args[0]), n.closed) + end());
    return n.bare ? nm + (n.args[0].t === 'par' ? '' : '<span class="gap"></span>') + D(n.args[0]) : nm + pa(inner(), n.closed) + end();
  }
  function D(n) {
    switch (n.t) {
      case 'hole': return L('', n.s, n.e, 'hole'); case 'raw': return L(n.v, n.s, n.e, 'bad');
      case 'num': { const m = /^(.+?)e([+-]?\d+)$/i.exec(live ? p.src.slice(n.s, n.e) : n.v); if (n.sup) return L(n.v.replace('-', '−'), n.s, n.e); return m ? L(group(m[1]) + '×10', n.s, n.s + m[1].length + 1) + `<sup>${L(m[2].replace('-', '−'), n.s + m[1].length + 1, n.e)}</sup>` : L(live ? p.src.slice(n.s, n.e) : group(n.v), n.s, n.e); }
      case 'var': return L(NAME[n.n] || n.n, n.s, n.e, NAME[n.n] || /^[Ω]/.test(n.n) ? 'n' : 'v');
      case 'neg': return L(n.pm ? '±' : '−', n.at, n.at + 1, 'neg') + D(n.a);
      case 'post': return D(n.a) + L(n.op, n.at, n.at + 1);
      case 'par': return pa(Z(n.s) + D(n.a), n.closed) + tail(n);
      case 'fn': return fun(n);
      case 'bin':
        if (n.op === '^') return n.early ? fun(n.a, n.b) : D(n.a) + `<sup>${Z(n.at)}${bare(n.b)}</sup>${tail(n.b)}`;
        if (n.op === '/') return `<span class="fr"><span class="nu">${bare(n.a)}${tail(n.a)}</span><span class="de">${Z(n.at)}${bare(n.b)}</span></span>${tail(n.b)}`;
        if (n.soft) return D(n.a) + (n.b.t === 'fn' && n.b.n !== 'sqrt' && n.b.n !== 'abs' || (n.a.t === 'num' && n.b.t === 'num') ? '<span class="gap"></span>' : '') + D(n.b);
        return D(n.a) + sign(n) + D(n.b);
    }
    return '';
  }
  const html = D(p.ast), bad = opt.err; let at = -1, before = false; const c = opt.caret;
  if (live && !sel && !opt.quiet) { at = leaves.findIndex(l => l.c === 'hole' && l.s <= c && !p.src.slice(l.s, c).trim() && !p.src.slice(c, l.s).trim()); if (at < 0) leaves.forEach((l, i) => { if (l.s < c && c <= l.e) at = i; }); if (at < 0) { at = leaves.findIndex(l => l.s >= c); before = true; } if (at < 0) { at = leaves.length - 1; before = false; } }
  return html.replace(/\u0001(\d+)\u0002/g, (m, i) => {
    const l = leaves[i], t = l.text; let o = esc(t); if (l.c === 'v' && t.length > 1) { const k = /^(Δ?.)_?(.*)$/.exec(t); o = esc(k[1]) + (k[2] ? '<sub>' + esc(k[2]) + '</sub>' : ''); }
    if (+i === at) { const k = before ? 0 : l.c === 'z' || l.c === 'hole' ? 0 : l.e - l.s === t.length ? c - l.s : t.length, cut = Math.max(0, Math.min(t.length, k)); o = l.c === 'v' ? (cut ? o + '<b class="ct"></b>' : '<b class="ct"></b>' + o) : esc(t.slice(0, cut)) + '<b class="ct"></b>' + esc(t.slice(cut)); }
    if (!live) return l.c && l.c !== 'z' ? `<i class="${l.c}">${o}</i>` : o; return `<i class="l ${l.c}${sel && l.s >= sel[0] && l.e <= sel[1] ? ' sel' : ''}${bad >= l.s && (bad < l.e || bad === l.s) && l.c !== 'z' ? ' bad' : ''}" data-s="${l.s + off}" data-e="${l.e + off}">${o}</i>`;
  });
}

// ---------- in words, for screen readers ----------
const FW = { sqrt: 'the square root of', cbrt: 'the cube root of', abs: 'the absolute value of', sin: 'sine of', cos: 'cosine of', tan: 'tangent of', asin: 'inverse sine of', acos: 'inverse cosine of', atan: 'inverse tangent of', ln: 'natural log of', log: 'log of' };
function say(n) {
  switch (n.t) {
    case 'hole': return 'empty'; case 'raw': return n.v; case 'num': return n.v.replace(/^-/, 'minus '); case 'var': return n.n === 'ans' ? 'the last answer' : n.n.replace('_', ' '); case 'neg': return (n.pm ? 'plus or minus ' : 'minus ') + say(n.a); case 'par': return 'bracket ' + say(n.a) + ' close bracket';
    case 'post': return say(n.a) + { '!': ' factorial', '%': ' percent', '°': ' degrees' }[n.op]; case 'fn': return n.mid ? say(n.args[0]) + ' ' + n.n + ' ' + say(n.args[1]) : n.n === 'log' && n.args[1] ? 'log base ' + say(n.args[1]) + ' of ' + say(n.args[0]) : (FW[n.n] || n.n + ' of') + ' ' + n.args.map(say).join(' and ');
    case 'bin': { const a = say(n.a), b = say(n.b.t === 'par' && '/^'.includes(n.op) ? n.b.a : n.b); return n.op === '^' ? a + (b === '2' ? ' squared' : b === '3' ? ' cubed' : ' to the power of ' + b) : a + ' ' + { '+': 'plus', '-': 'minus', '*': n.soft && n.b.t !== 'num' ? '' : 'times', '/': 'over', '÷': 'divided by', '±': 'plus or minus' }[n.op] + ' ' + b; }
  } return '';
}
const REL = /\s*(<=|>=|!=|≈|≤|≥|≠|=|<|>|→|\bor\b|\band\b|\bwith\b|,(?=\s)|;)\s*/, RW = { '=': 'equals', '≈': 'is about', '<': 'is less than', '>': 'is greater than', '≤': 'is at most', '≥': 'is at least', '≠': 'is not', '→': 'becomes', ',': ',', ';': ',' }, SAME = { '<=': '≤', '>=': '≥', '!=': '≠' };
const parts = t => String(t).split(REL).map((x, i) => i % 2 ? SAME[x] || x : x.trim());
const sayText = t => parts(t).map((x, i) => i % 2 ? RW[x] || x : x ? say(parse(x).ast) : '').join(' ').replace(/\s+/g, ' ').trim();
/** any formula or equation as text → HTML like in a book (made only from pieces the parser knows, everything else is escaped) */
const pretty = (t, o = {}) => `<span class="m" role="math" aria-label="${esc(sayText(t))}">` + parts(t).map((x, i) => i % 2 ? `<i class="rel${/^[a-z]/.test(x) ? ' wd' : x === ',' || x === ';' ? ' cm' : ''}">${esc(x)}</i>` : x ? draw(parse(x), o) : '').join('') + '</span>';

// ---------- a tree back into text, with as few brackets as possible ----------
const PR = { '+': 1, '-': 1, '±': 1, '*': 2, '/': 2, '÷': 2, '^': 4 };
function str(n, need = 0) {
  const wrap = (s, p) => p < need ? '(' + s + ')' : s;
  switch (n.t) {
    case 'num': return n.v; case 'k': return need > 1 && /[-+/]/.test(n.s) ? '(' + n.s + ')' : n.s; case 'var': return n.n; case 'par': return str(n.a, need); case 'neg': return wrap('-' + str(n.a, 2), 1.5); case 'post': return str(n.a, 5) + n.op;
    case 'fn': return n.n + '(' + n.args.map(a => str(a)).join(', ') + ')';
    case 'bin': {
      const p = PR[n.op]; if (p === 2 && n.a.t === 'neg' && !n.a.pm) return wrap('-' + str({ ...n, a: n.a.a }, 2), 1.5); if (n.op === '^') return wrap(str(n.a, 5) + '^' + (/^(\w|pi)$/.test(str(n.b)) || /^\d+$/.test(str(n.b)) ? str(n.b) : '(' + str(n.b) + ')'), p);
      if (n.op === '/') return wrap(str(n.a, 2) + '/' + str(n.b, 3), p); const a = str(n.a, p), b = str(n.b, p + (n.op === '-' ? .6 : n.op === '*' && !(n.b.t === 'bin' && n.b.op === '*') ? .1 : 0));
      if (n.op === '*') return wrap(/^[(a-zα-ω]/i.test(b) && !(/[a-zα-ω]$/i.test(a) && /^[a-zα-ω]/i.test(b)) ? a + b : a + '*' + b, p); return wrap(a + ' ' + n.op + ' ' + b, p);
    }
  } return '?';
}

// ---------- slopes (derivatives), kept short by adding up numbers on the way ----------
const N = q => { q = Q.of(q); return q.sign < 0 ? { t: 'neg', a: N(q.neg()) } : q.int ? { t: 'num', v: String(q.n) } : { t: 'bin', op: '/', a: N(q.n), b: N(q.d) }; };
const con = n => { if (n.t === 'par') return con(n.a); if (n.t === 'num') return Q.of(n.v); if (n.t === 'neg') { const a = con(n.a); return a && a.neg(); } if (n.t === 'bin' && (n.op === '/' || n.op === '÷')) { const a = con(n.a), b = con(n.b); return a && b && !b.zero ? a.div(b) : null; } return null; };
const B = (op, a, b) => ({ t: 'bin', op, a, b }), one = new Q(1), is1 = q => q && q.eq(one), F = (n, ...args) => ({ t: 'fn', n, args });
const add = (a, b) => { const x = con(a), y = con(b); return x && y ? N(x.add(y)) : x && x.zero ? b : y && y.zero ? a : b.t === 'neg' ? sub(a, b.a) : y && y.sign < 0 ? B('-', a, N(y.neg())) : B('+', a, b); };
const sub = (a, b) => { const x = con(a), y = con(b); return x && y ? N(x.sub(y)) : y && y.zero ? a : x && x.zero ? neg(b) : b.t === 'neg' ? add(a, b.a) : B('-', a, b); };
const neg = a => { const x = con(a); return x ? N(x.neg()) : a.t === 'neg' ? a.a : { t: 'neg', a }; };
const pw = n => n.t === 'par' ? pw(n.a) : n.t === 'bin' && n.op === '^' ? [n.a, n.b] : [n, N(1)];
function mul(a, b) {
  while (a.t === 'par') a = a.a; while (b.t === 'par') b = b.a; const x = con(a), y = con(b); if (x && y) return N(x.mul(y)); if (x && x.zero || y && y.zero) return N(0); if (is1(x)) return b; if (is1(y)) return a; if (y) return mul(b, a);
  if (a.t === 'neg') return neg(mul(a.a, b)); if (b.t === 'neg') return neg(mul(a, b.a)); if (x && x.sign < 0) return neg(mul(N(x.neg()), b));
  if (x && b.t === 'bin' && b.op === '*' && con(b.a)) return mul(N(x.mul(con(b.a))), b.b); if (b.t === 'bin' && b.op === '/') return div(mul(a, b.a), b.b); if (a.t === 'bin' && a.op === '/') return div(mul(a.a, b), a.b); if (!x && b.t === 'bin' && b.op === '*' && con(b.a)) return mul(b.a, mul(a, b.b)); if (a.t === 'bin' && a.op === '*' && con(a.a)) return mul(a.a, mul(a.b, b));
  const [p, i] = pw(a), [q, j] = pw(b); return !x && str(p) === str(q) ? pow(p, add(i, j)) : B('*', a, b);
}
function div(a, b) { const x = con(a), y = con(b); if (x && x.zero) return N(0); if (is1(y)) return a; if (x && y) return N(x.div(y)); if (a.t === 'neg') return neg(div(a.a, b)); if (b.t === 'neg') return neg(div(a, b.a)); if (y && a.t === 'bin' && a.op === '*' && con(a.a)) { const r = con(a.a).div(y); return r.int ? mul(N(r), a.b) : B('/', mul(N(r.n), a.b), N(r.d)); } if (a.t === 'bin' && a.op === '/') return div(a.a, mul(a.b, b)); return str(a) === str(b) ? N(1) : B('/', a, b); }
function pow(a, b) { const y = con(b), x = con(a); if (y && y.zero) return N(1); if (is1(y)) return a; if (is1(x)) return N(1); if (x && y && y.int && y.abs().num() < 20 && !x.zero) return N(x.pow(Number(y.n))); if (a.t === 'bin' && a.op === '^' && con(a.b) && y && con(a.b).int) return pow(a.a, N(con(a.b).mul(y))); if (y && y.sign < 0) return div(N(1), pow(a, N(y.neg()))); return B('^', a, b); }
const DF = { sin: u => F('cos', u), cos: u => neg(F('sin', u)), tan: u => div(N(1), pow(F('cos', u), N(2))), cot: u => neg(div(N(1), pow(F('sin', u), N(2)))), sec: u => div(F('sin', u), pow(F('cos', u), N(2))), csc: u => neg(div(F('cos', u), pow(F('sin', u), N(2)))), asin: u => div(N(1), F('sqrt', sub(N(1), pow(u, N(2))))), acos: u => neg(div(N(1), F('sqrt', sub(N(1), pow(u, N(2)))))), atan: u => div(N(1), add(pow(u, N(2)), N(1))), sinh: u => F('cosh', u), cosh: u => F('sinh', u), tanh: u => div(N(1), pow(F('cosh', u), N(2))), asinh: u => div(N(1), F('sqrt', add(pow(u, N(2)), N(1)))), acosh: u => div(N(1), F('sqrt', sub(pow(u, N(2)), N(1)))), atanh: u => div(N(1), sub(N(1), pow(u, N(2)))), ln: u => div(N(1), u), exp: u => F('exp', u), sqrt: u => div(N(1), mul(N(2), F('sqrt', u))), cbrt: u => div(N(1), mul(N(3), F('cbrt', pow(u, N(2))))), abs: u => div(u, F('abs', u)) };
/** the slope of n when v changes; null when there is no rule for it here */
function derive(n, v = 'x') {
  if (n.t === 'par') return derive(n.a, v); if (!letters(n).has(v)) return N(0); if (n.t === 'var') return N(1); if (n.t === 'neg') { const a = derive(n.a, v); return a && neg(a); } if (n.t === 'post') { const a = derive(n.a, v); return n.op === '%' && a ? div(a, N(100)) : null; }
  if (n.t === 'fn') { if (n.n === 'log') { const a = derive(n.args[0], v); return a && !(n.args[1] && letters(n.args[1]).has(v)) ? div(a, mul(strip(n.args[0]), F('ln', n.args[1] || N(10)))) : null; } const u = strip(n.args[0]), a = DF[n.n] && derive(u, v); return a ? mul(a, DF[n.n](u)) : null; }
  if (n.t !== 'bin') return null; const f = strip(n.a), g = strip(n.b), a = derive(f, v), b = derive(g, v); if (!a || !b) return null;
  if (n.op === '+') return add(a, b); if (n.op === '-') return sub(a, b); if (n.op === '*') return add(mul(a, g), mul(f, b));
  if (n.op === '^') { if (!letters(g).has(v)) return mul(mul(g, a), pow(f, sub(g, N(1)))); if (!letters(f).has(v)) return f.t === 'var' && f.n === 'e' ? mul(b, n) : mul(mul(b, n), F('ln', f)); return mul(n, add(mul(b, F('ln', f)), div(mul(g, a), f))); }
  return !letters(g).has(v) ? div(a, g) : div(sub(mul(a, g), mul(f, b)), pow(g, N(2)));
}
const strip = n => { while (n.t === 'par') n = n.a; return n; };
Object.assign(root, { esc, fmt, plain, group, dec, answer, draw, say, sayText, pretty, str, derive, tree: { N, con, B, F, add, sub, mul, div, pow, neg } });
})(typeof module !== 'undefined' ? module.exports : window.PC);
