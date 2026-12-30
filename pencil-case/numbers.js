'use strict';
/* Fractions, prime numbers, number systems, statistics and matrices: only the rules, no page. */
(function (root) {
const P = typeof window !== 'undefined' ? window.PC : Object.assign(root, require('./solve.js')), { Oops, Q, gcdB, absB, fmt } = P, O = new Q(0), I = new Q(1);
/** 1/6 → { a: '0', b: '1', r: '6' }: the part before the point, the part that stays, the part that repeats */
function repeat(q, max = 60) { let r = absB(q.n) % q.d; const a = (q.n < 0n ? '-' : '') + absB(q.n) / q.d, seen = new Map(); let s = ''; while (r && !seen.has(r) && s.length < max) { seen.set(r, s.length); r *= 10n; s += r / q.d; r %= q.d; } return !r ? { a, b: s, r: '' } : seen.has(r) ? { a, b: s.slice(0, seen.get(r)), r: s.slice(seen.get(r)) } : { a, b: s, r: '', cut: true }; }
/** 7/3 → 2 + 1/3 as text, or null */
const mixed = q => { const n = absB(q.n); if (q.d === 1n || n < q.d) return null; return (q.n < 0n ? '-(' : '') + n / q.d + ' + ' + n % q.d + '/' + q.d + (q.n < 0n ? ')' : ''); };
/** a and b are { w, n, d } with whole numbers; op is + - * / or '' */
function fracs(a, op, b) {
  const st = [], low = f => { if (!f.d) throw new Oops('The bottom of a fraction can\'t be 0.'); const g = f.w < 0 ? -1 : 1; return [g * (Math.abs(f.w) * f.d + f.n), f.d]; }, A = low(a), B = op ? low(b) : null; if (A[1] < 0) { A[0] *= -1; A[1] *= -1; } if (B && B[1] < 0) { B[0] *= -1; B[1] *= -1; } const t = f => f[0] + '/' + f[1], m = f => f.w && f.n ? (f.w < 0 ? '-(' + -f.w : f.w) + ' + ' + f.n + '/' + f.d + (f.w < 0 ? ')' : '') : null;
  for (const [f, x] of [[a, A], [b, B]]) if (x && m(f)) st.push(['Put the whole number into the fraction: ' + Math.abs(f.w) + ' times ' + f.d + ' plus ' + f.n + '.', m(f) + ' = ' + t(x)]);
  let r = A; const sg = x => x < 0 ? '(' + x + ')' : x;
  if (op === '+' || op === '-') { const g = Number(gcdB(BigInt(A[1]), BigInt(B[1]))), l = A[1] / g * B[1], x = [A[0] * l / A[1], l], y = [B[0] * l / B[1], l]; if (A[1] !== B[1]) st.push(['Both need the same bottom. The smallest number that ' + A[1] + ' and ' + B[1] + ' both go into is ' + l + '.', t(A) + ' = ' + t(x) + ' and ' + t(B) + ' = ' + t(y)]); r = [op === '+' ? x[0] + y[0] : x[0] - y[0], l]; st.push([(op === '+' ? 'Add' : 'Take away') + ' the tops. The bottom stays.', '(' + x[0] + ' ' + op + ' ' + sg(y[0]) + ')/' + l + ' = ' + t(r)]); }
  if (op === '*') { r = [A[0] * B[0], A[1] * B[1]]; st.push(['Top times top, bottom times bottom.', '(' + sg(A[0]) + ' * ' + sg(B[0]) + ')/(' + A[1] + ' * ' + B[1] + ') = ' + t(r)]); }
  if (op === '/') { if (!B[0]) throw new Oops('You can\'t divide by 0.'); st.push(['Dividing is the same as turning the second one upside down and multiplying.', t(A) + ' * ' + (B[0] < 0 ? -B[1] + '/' + -B[0] : B[1] + '/' + B[0])]); r = [A[0] * B[1], A[1] * B[0]]; if (r[1] < 0) r = [-r[0], -r[1]]; st.push(['Top times top, bottom times bottom.', t(r)]); }
  if (!r.every(Number.isSafeInteger)) throw new Oops('These numbers are too big for me.'); const q = new Q(BigInt(r[0]), BigInt(r[1])), g = Number(gcdB(BigInt(r[0]), BigInt(r[1]))); if (g > 1) st.push(['Make it as simple as possible: ' + g + ' goes into both, so divide top and bottom by ' + g + '.', t(r) + ' = ' + q]); if (mixed(q)) st.push(['Take out the whole numbers.', q + ' = ' + mixed(q)]); return { q, st, A, B, r };
}
const whole = (t, name = 'This') => { t = String(t).trim().replace(/[ \u2009,](?=\d{3}(\D|$))/g, ''); if (!/^[+-−]?\d+$/.test(t) || !/^[-+−]?\d+$/.test(t)) throw new Oops('“' + t + '” isn\'t a whole number.'); return BigInt(t.replace('−', '-')); };
/** 360 → [[2, 3], [3, 2], [5, 1]] */
function primes(n) { let x = Number(n); const o = []; if (x < 2) return o; if (x > 1e14) throw new Oops('That number is too big for me. I can do up to 14 zeros.'); const t = p => { let c = 0; while (x % p === 0) { x /= p; c++; } if (c) o.push([p, c]); }; t(2); t(3); for (let p = 5; p * p <= x; p += 6) { t(p); t(p + 2); } if (x > 1) o.push([x, 1]); return o; }
const primeText = f => f.map(([p, c]) => p + (c > 1 ? '^' + c : '')).join(' * ') || '1', divisors = f => f.reduce((l, [p, c]) => l.flatMap(d => Array.from({ length: c + 1 }, (_, i) => d * p ** i)), [1]).sort((a, b) => a - b);
// ---------- number systems ----------
const DIG = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', BN = { 2: 'binary', 8: 'octal', 10: 'decimal', 16: 'hex' };
function fromBase(t, b) { t = String(t).trim().replace(/[\s_]/g, '').toUpperCase().replace('−', '-'); if (b === 16) t = t.replace(/^(-?)(0X|#)/, '$1'); if (b === 2) t = t.replace(/^(-?)0B/, '$1'); const neg = t[0] === '-'; if (neg) t = t.slice(1); if (!t) throw new Oops('Type a number.'); if (t.length > 400) throw new Oops('That number is too long.'); let n = 0n; for (const c of t) { const v = DIG.indexOf(c); if (v < 0 || v >= b) throw new Oops('“' + c + '” isn\'t a digit in ' + (BN[b] || 'base ' + b) + '. Use ' + (b <= 10 ? '0 to ' + (b - 1) : '0 to 9 and A to ' + DIG[b - 1]) + '.'); n = n * BigInt(b) + BigInt(v); } return neg ? -n : n; }
const toBase = (n, b) => n.toString(b).toUpperCase();
const ROM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], toRoman = n => { if (!(n >= 1 && n <= 3999)) throw new Oops('Roman numbers go from 1 to 3999.'); let s = ''; for (const [v, r] of ROM) while (n >= v) { s += r; n -= v; } return s; };
function fromRoman(t) { t = t.trim().toUpperCase(); let n = 0, i = 0; for (const [v, r] of ROM) while (t.startsWith(r, i)) { n += v; i += r.length; } if (!t || i < t.length || toRoman(n) !== t) throw new Oops('“' + t + '” isn\'t a proper Roman number.'); return n; }
// ---------- statistics ----------
/** numbers out of any pasted text: 1, 2.5; 3 or 2,5 with spaces between */
function numbers(t) { t = String(t).replace(/−/g, '-'); const comma = /\d,\d/.test(t) && !/\d\.\d/.test(t) && (/;|\t|\n/.test(t) || /\d,\d+\s+-?\d/.test(t)) && !/,\s/.test(t) && !/\d,\d+,\d/.test(t); if (comma) t = t.replace(/(\d),(\d)/g, '$1.$2'); const out = [], bad = []; for (const w of t.split(/[\s,;|]+/)) if (w) { if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(w) && Math.abs(+w) < 1e100) out.push(+w); else bad.push(w); } return { out, bad }; }
const sumQ = l => { try { return l.reduce((s, x) => s.add(Q.of(String(x))), O); } catch (e) { return null; } }, med = l => l.length % 2 ? l[l.length >> 1] : P.neat((l[l.length / 2 - 1] + l[l.length / 2]) / 2);
function stats(list) {
  const l = [...list].sort((a, b) => a - b), n = l.length; if (!n) throw new Oops('Type or paste some numbers first.'); const sq = sumQ(l), sum = sq ? sq.num() : l.reduce((a, b) => a + b, 0), mean = sq ? sq.div(new Q(BigInt(n))).num() : sum / n, ss = l.reduce((a, x) => a + (x - mean) ** 2, 0), m = new Map(); for (const x of l) m.set(x, (m.get(x) || 0) + 1); const top = Math.max(...m.values()), h = n >> 1, q1 = n > 1 ? med(l.slice(0, h)) : l[0], q3 = n > 1 ? med(l.slice(n - h)) : l[0], iqr = q3 - q1;
  return { l, n, sum, mean, med: med(l), modes: top > 1 ? [...m].filter(([, c]) => c === top).map(([x]) => x) : [], top, count: m, min: l[0], max: l[n - 1], range: P.neat(l[n - 1] - l[0]), q1, q3, iqr: P.neat(iqr), ss, varP: ss / n, varS: n > 1 ? ss / (n - 1) : NaN, sdP: Math.sqrt(ss / n), sdS: n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, out: l.filter(x => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr) };
}
/** the straight line that fits best through points */
function fit(p) { const n = p.length; if (n < 2) throw new Oops('I need at least two pairs.'); const mx = p.reduce((s, a) => s + a[0], 0) / n, my = p.reduce((s, a) => s + a[1], 0) / n; let xy = 0, xx = 0, yy = 0; for (const [x, y] of p) { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; yy += (y - my) ** 2; } if (!xx) throw new Oops('All x values are the same, so there is no line y = mx + b.'); return { m: P.neat(xy / xx), b: P.neat(my - xy / xx * mx), r: yy ? xy / Math.sqrt(xx * yy) : 1, mx, my }; }
// ---------- matrices: rows of exact fractions ----------
const mul = (a, b) => { if (a[0].length !== b.length) throw new Oops('For A times B, A needs as many columns as B has rows. Here it\'s ' + a[0].length + ' and ' + b.length + '.'); return a.map(r => b[0].map((_, j) => r.reduce((s, x, k) => s.add(x.mul(b[k][j])), O))); }, same = (a, b) => { if (a.length !== b.length || a[0].length !== b[0].length) throw new Oops('Both need the same size for this.'); };
const square = a => { if (a.length !== a[0].length) throw new Oops('This only works when a matrix has as many rows as columns.'); }, plus = (a, b, k = I) => { same(a, b); return a.map((r, i) => r.map((x, j) => x.add(b[i][j].mul(k)))); }, turn = a => a[0].map((_, j) => a.map(r => r[j]));
/** makes zeros under (and with full also above) the diagonal. Steps are [sentence, matrix]. n: how many columns count */
function rows(a, { full, n = a[0].length } = {}) {
  let m = a.map(r => [...r]), top = 0, sign = 1; const st = [], lead = [], snap = () => m.map(r => [...r]), k = q => q.int && q.sign >= 0 ? String(q) : '(' + q + ')';
  for (let c = 0; c < n && top < m.length; c++) {
    let p = -1; for (let i = top; i < m.length; i++) if (!m[i][c].zero && (p < 0 || m[i][c].abs().eq(I) && !m[p][c].abs().eq(I))) p = i; if (p < 0) continue; if (p !== top) { [m[p], m[top]] = [m[top], m[p]]; sign = -sign; st.push(['Swap row ' + (top + 1) + ' and row ' + (p + 1) + '.', snap()]); }
    if (full && !m[top][c].eq(I)) { const d = m[top][c]; m[top] = m[top].map(x => x.div(d)); st.push(['Divide row ' + (top + 1) + ' by ' + d + '.', snap()]); } const did = [];
    for (let i = full ? 0 : top + 1; i < m.length; i++) if (i !== top && !m[i][c].zero) { const f = m[i][c].div(m[top][c]); m[i] = m[i].map((x, j) => x.sub(m[top][j].mul(f))); did.push('row ' + (i + 1) + (f.sign < 0 ? ' plus ' : ' minus ') + (f.abs().eq(I) ? '' : k(f.abs()) + ' times ') + 'row ' + (top + 1)); } if (did.length) st.push([did.join(', ').replace(/^r/, 'R') + '.', snap()]); lead.push(c); top++;
  } return { m, st, sign, rank: top, lead };
}
function det(a) { square(a); const r = rows(a), d = r.rank < a.length ? O : r.m.reduce((s, x, i) => s.mul(x[i]), new Q(r.sign)); return { d, st: r.st, sign: r.sign, m: r.m, sing: r.rank < a.length }; }
function inverse(a) { square(a); const n = a.length, r = rows(a.map((x, i) => [...x, ...x.map((_, j) => i === j ? I : O)]), { full: true, n }); if (r.rank < n) throw new Oops('This matrix has no inverse, because its determinant is 0.'); return { m: r.m.map(x => x.slice(n)), st: r.st }; }
Object.assign(root, { repeat, mixed, fracs, wholeN: whole, primes, primeText, divisors, fromBase, toBase, toRoman, fromRoman, numbers, stats, fit, mat: { mul, plus, turn, rows, det, inverse } });
})(typeof module !== 'undefined' ? module.exports : window.PC);
