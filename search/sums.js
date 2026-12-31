'use strict';
// Seek's instant answers, part 1: sums, percent, number facts, words, chance and shapes.
// Everything is worked out on your device, nothing is sent. It needs no page, so the tests run it in Node.
(function (A) {
  class Oops extends Error {}   // a sum that can't be worked out, with a sentence that says why
  // ---------- exact numbers ----------
  // A number is { x, n, d }: x is the ordinary, rounded number; n/d is the exact fraction when we know it (√2 has none)
  const big = v => (v < 0n ? -v : v), gcd = (a, b) => { a = big(a); b = big(b); while (b) [a, b] = [b, a % b]; return a; };
  const ratio = (n, d) => { const a = Number(n), b = Number(d); if (isFinite(a) && isFinite(b)) return a / b; const s = BigInt(Math.max(0, Math.max(n.toString(2).length, d.toString(2).length) - 1000)); return Number(n >> s) / Number(d >> s); };
  function ex(n, d = 1n) { if (!d) throw new Oops('You can\'t divide by 0.'); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; n /= g; d /= g; return { x: ratio(n, d), n, d }; }
  const fl = x => { if (Number.isNaN(x)) throw new Oops('That has no answer among the ordinary numbers.'); const k = x * 1e4; return Number.isSafeInteger(k) && (Number.isInteger(x) || Math.abs(x) < 1e6) ? ex(BigInt(k), 10000n) : { x, n: null, d: null }; };
  const both = (a, b) => a.n !== null && b.n !== null, whole = a => a.n !== null && a.d === 1n;
  function lit(s) {   // "12.5" → 125/10, "1.5e3" → 1500
    const [m, e] = s.toLowerCase().split('e'), [i, f = ''] = m.split('.'), p = +(e || 0) - f.length;
    if (Math.abs(p) > 400) return fl(+s);
    const v = BigInt((i || '0') + f); return p >= 0 ? ex(v * 10n ** BigInt(p)) : ex(v, 10n ** BigInt(-p));
  }
  function root(v, k) {   // the exact square root when there is one
    if (v < 0n) return null; if (v < 2n) return v;
    let r = BigInt(Math.round(Math.pow(Number(v), 1 / Number(k)))); if (!isFinite(Number(v))) return null;
    for (let i = 0; i < 60; i++) { const q = ((k - 1n) * r + v / r ** (k - 1n)) / k; if (q === r || q === r + 1n) break; r = q; }
    for (const t of [r - 1n, r, r + 1n]) if (t ** k === v) return t;
    return null;
  }
  const OPS = {
    '+': (a, b) => (both(a, b) ? ex(a.n * b.d + b.n * a.d, a.d * b.d) : fl(a.x + b.x)), '-': (a, b) => (both(a, b) ? ex(a.n * b.d - b.n * a.d, a.d * b.d) : fl(a.x - b.x)),
    '*': (a, b) => (both(a, b) ? ex(a.n * b.n, a.d * b.d) : fl(a.x * b.x)),
    '/': (a, b) => { if (b.x === 0) throw new Oops('You can\'t divide by 0.'); return both(a, b) ? ex(a.n * b.d, a.d * b.n) : fl(a.x / b.x); },
    mod: (a, b) => { if (b.x === 0) throw new Oops('You can\'t divide by 0.'); if (whole(a) && whole(b)) { const r = a.n % b.n; return ex(r && (r < 0n) !== (b.n < 0n) ? r + b.n : r); } return fl(a.x - b.x * Math.floor(a.x / b.x)); },
    '^': (a, b) => {
      if (whole(b) && a.n !== null) {
        const p = Number(b.n), size = Math.max(a.n.toString().length, a.d.toString().length) * Math.abs(p);
        if (p < 0 && !a.n) throw new Oops('You can\'t divide by 0.');
        if (size <= 3000) return p >= 0 ? ex(a.n ** BigInt(p), a.d ** BigInt(p)) : ex(a.d ** BigInt(-p), a.n ** BigInt(-p));
      }
      if (b.n === 1n && (b.d === 2n || b.d === 3n)) return FN[b.d === 2n ? 'sqrt' : 'cbrt'](a);
      return fl(Math.pow(a.x, b.x));
    },
  };
  const nth = (a, k) => { if (a.n === null) return null; const n = root(big(a.n), k), d = root(a.d, k); return n === null || d === null ? null : ex(a.n < 0n ? -n : n, d); };
  const RAD = Math.PI / 180, turn = f => a => fl(+f(a.x * RAD).toFixed(15)), back = f => a => fl(f(a.x) / RAD);
  const FN = {
    sqrt: a => { if (a.x < 0) throw new Oops('A negative number has no square root among the ordinary numbers.'); return nth(a, 2n) || fl(Math.sqrt(a.x)); }, cbrt: a => nth(a, 3n) || fl(Math.cbrt(a.x)),
    sin: turn(Math.sin), cos: turn(Math.cos), tan: a => { if (Math.abs(((a.x % 180) + 180) % 180 - 90) < 1e-12) throw new Oops('tan has no value at 90°.'); return turn(Math.tan)(a); },
    asin: back(Math.asin), acos: back(Math.acos), atan: back(Math.atan),
    log: a => log(a, Math.log10), ln: a => log(a, Math.log), exp: a => fl(Math.exp(a.x)),
    abs: a => (a.n === null ? fl(Math.abs(a.x)) : ex(big(a.n), a.d)), round: a => near(a, 'round'), floor: a => near(a, 'floor'), ceil: a => near(a, 'ceil'),
  };
  const near = (a, how) => { if (a.n === null) return fl(Math[how](a.x)); const f = (n, d) => { const q = n / d; return n % d && n < 0n ? q - 1n : q; }; return ex(how === 'floor' ? f(a.n, a.d) : how === 'ceil' ? -f(-a.n, a.d) : f(a.n * 2n + a.d, a.d * 2n)); };
  const log = (a, f) => { if (a.x <= 0) throw new Oops('Logarithms only work for numbers above 0.'); return fl(+f(a.x).toPrecision(15)); };
  const LIST = { min: l => l.reduce((a, b) => (b.x < a.x ? b : a)), max: l => l.reduce((a, b) => (b.x > a.x ? b : a)) };
  const fact = a => { if (!whole(a) || a.n < 0n) throw new Oops('“!” only works for whole numbers from 0.'); if (a.n > 1000n) throw new Oops('That number is too big to write down.'); let r = 1n; for (let i = 2n; i <= a.n; i++) r *= i; return ex(r); };
  const CONST = { pi: Math.PI, 'π': Math.PI, tau: 2 * Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2 };

  // ---------- reading a formula (no eval: letter by letter) ----------
  // It becomes a small tree: ['n', '12'], ['+', a, b], ['f', 'sqrt', [a]], ['v', 'x']…
  const NAMES = /^(sqrt|cbrt|asin|acos|atan|arcsin|arccos|arctan|sin|cos|tan|log|ln|exp|abs|round|floor|ceil|min|max|tau|phi|pi|mod)(?![a-z])/;
  function read(s, vars = '') {
    let i = 0; const skip = () => { while (s[i] === ' ') i++; return s[i]; }, bad = () => { throw 0; };
    const starts = () => { const c = skip(); return c !== undefined && (/[(a-zπ√]/.test(c) && !/^mod(?![a-z])/.test(s.slice(i))); };
    function atom() {
      const c = skip(), rest = s.slice(i); let m;
      if (c === '(') { i++; const v = sum(); if (skip() !== ')') bad(); i++; return ['par', v]; }
      if (c === '|') { i++; const v = sum(); if (skip() !== '|') bad(); i++; return ['f', 'abs', [v]]; }
      if ((m = rest.match(/^(\d+(\.\d+)?|\.\d+)(e[+-]?\d+)?/))) { i += m[0].length; return ['n', m[0]]; }
      if (c === '√') { i++; return ['f', 'sqrt', [post()]]; }
      if (c === 'π') { i++; return ['c', 'π']; }
      if ((m = rest.match(NAMES))) {
        const k = m[1].replace('arc', 'a'); i += m[1].length;
        if (k === 'mod') bad(); if (k in CONST) return ['c', k === 'pi' ? 'π' : k];
        if (k === 'sin' || k === 'cos' || k === 'tan') if (skip() === '^' && /^\^2(?!\d)/.test(s.slice(i))) { i += 2; return ['^', ['par', call(k)], ['n', '2']]; }
        return call(k);
      }
      if (c && vars.includes(c) && !/^[a-z]{2}/.test(rest.replace(/^x[xy]/, 'x'))) { i++; return ['v', c]; }
      if (c === 'e' && !/^e[a-z]/.test(rest)) { i++; return ['c', 'e']; }
      return bad();
    }
    function call(k) {
      if (skip() !== '(') return ['f', k, [post()]];
      i++; const l = [sum()]; while (skip() === ',' || skip() === ';') { i++; l.push(sum()); } if (skip() !== ')') bad(); i++;
      if (l.length > 1 && !LIST[k]) bad(); return ['f', k, l];
    }
    function post() { let v = atom(); for (;;) { const c = skip(); if (c === '!') { i++; v = ['!', v]; } else if (c === '%' && !/^%\s*[\d(]/.test(s.slice(i))) { i++; v = ['%', v]; } else if (c === '°') i++; else return v[0] !== '%' && c === '^' ? (i++, ['^', v, un()]) : v; } }
    function un() { const c = skip(); if (c === '-') { i++; return ['neg', un()]; } if (c === '+') { i++; return un(); } return post(); }
    function mul() {
      let v = un();
      for (;;) {
        const c = skip();
        if (c === '*' || c === '/') { i++; v = [c, v, un()]; } else if (c === '%') { i++; v = ['mod', v, un()]; } else if (/^mod(?![a-z])/.test(s.slice(i))) { i += 3; v = ['mod', v, un()]; }
        else if (starts()) v = ['.', v, post()]; else return v;
      }
    }
    function sum() { let v = mul(); for (;;) { const c = skip(); if (c !== '+' && c !== '-') return v; i++; v = [c, v, mul()]; } }
    const v = sum(); if (skip() !== undefined) bad(); return v;
  }
  const usesPi = t => Array.isArray(t) && ((t[0] === 'c' && t[1] !== 'e' && t[1] !== 'phi') || t.some(usesPi));
  let radians = false;   // sin(π/2) is meant in radians, sin(30) in degrees
  function work(t) {
    const [k, a, b] = t;
    if (k === 'n') return lit(a); if (k === 'c') return fl(CONST[a]); if (k === 'par') return work(a); if (k === 'neg') return OPS['-'](ex(0n), work(a));
    if (k === '!') return fact(work(a)); if (k === '%') return OPS['/'](work(a), ex(100n)); if (k === '.') return OPS['*'](work(a), work(b));
    if (k === 'f') { const l = b.map(work); if (LIST[a]) return LIST[a](l); if (/^(sin|cos|tan)$/.test(a) && (radians || usesPi(b[0]))) return fl(+Math[a](l[0].x).toFixed(15)); if (/^a(sin|cos|tan)$/.test(a) && radians) return fl(Math[a](l[0].x)); return FN[a](l[0]); }
    if ((k === '+' || k === '-') && b[0] === '%') { const v = work(a); return OPS[k](v, OPS['*'](v, work(b))); }   // 80 + 15% means 15% of the 80
    if (OPS[k]) return OPS[k](work(a), work(b)); throw 0;
  }
  // A formula with x as a quick function for graphs (ordinary numbers; angles in radians, like in every math book)
  const FAST = { sqrt: Math.sqrt, cbrt: Math.cbrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, log: Math.log10, ln: Math.log, exp: Math.exp, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil };
  function fast(t) {
    const [k, a, b] = t; if (k === 'n') { const v = +a; return () => v; } if (k === 'c') { const v = CONST[a]; return () => v; } if (k === 'v') return x => x; if (k === 'par') return fast(a);
    if (k === 'neg') { const f = fast(a); return x => -f(x); } if (k === '%') { const f = fast(a); return x => f(x) / 100; } if (k === '!') { const f = fast(a); return x => { const n = f(x); if (n < 0 || n > 170 || n % 1) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }; }
    if (k === 'f') { const l = b.map(fast); if (LIST[a]) return x => Math[a](...l.map(f => f(x))); const g = FAST[a], f = l[0]; return x => g(f(x)); }
    const f = fast(a), g = fast(b);
    return k === '+' ? x => f(x) + g(x) : k === '-' ? x => f(x) - g(x) : k === '/' ? x => f(x) / g(x) : k === '^' ? x => { const p = f(x), q = g(x); return p < 0 && Math.abs(q - 1 / 3) < 1e-12 ? Math.cbrt(p) : Math.pow(p, q); } : k === 'mod' ? x => { const p = g(x); return ((f(x) % p) + p) % p; } : x => f(x) * g(x);
  }
  const SIGN = { '*': ' × ', '/': ' ÷ ', '+': ' + ', '-': ' − ', '.': '', '^': '^', mod: ' mod ' };
  function show(t) {   // the tree as text, so you can see how it was read
    const [k, a, b] = t; if (k === 'n') return /e/.test(a) ? a : a.replace(/^\d+/, d => d.replace(/\B(?=(\d{3})+$)/g, ',')); if (k === 'c' || k === 'v') return a; if (k === 'par') return '(' + show(a) + ')'; if (k === 'neg') return '−' + show(a); if (k === '!' || k === '%') return show(a) + k;
    if (k === 'f') return a === 'sqrt' && b[0][0] !== 'par' ? '√' + (/^[nc]$/.test(b[0][0]) ? show(b[0]) : '(' + show(b[0]) + ')') : a + '(' + b.map(v => show(v[0] === 'par' ? v[1] : v)).join(', ') + ')';
    return show(a) + (k === '.' && b[0] === 'n' ? ' × ' : k === '.' && a[0] === 'n' && b[0] === 'f' ? ' × ' : SIGN[k]) + show(b);
  }

  // ---------- writing numbers ----------
  const group = s => s.replace(/^(-?\d+)/, d => d.replace(/\B(?=(\d{3})+$)/g, ','));
  const UP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }, power = e => '10' + String(e).replace(/[-\d]/g, c => UP[c]);
  function num(x, digits = 10) {   // an ordinary number, short and readable
    if (!isFinite(x)) return x > 0 ? '∞' : '−∞'; if (x === 0) return '0';
    const a = Math.abs(x); if (a >= 1e15 || a < 1e-6) { const [m, e] = x.toExponential(Math.min(digits, 6)).split('e'); return (m.includes('.') ? m.replace(/\.?0+$/, '') : m).replace('-', '−') + ' × ' + power(+e); }
    const s = +x.toPrecision(digits); return group(Math.abs(s) < 1e-6 ? s.toFixed(12).replace(/0+$/, '') : String(s)).replace('-', '−');
  }
  function write(v) {   // → { t: the text, about: true when it was rounded, more: lines, copy }
    if (v.n === null) return { t: num(v.x, 12), about: true, more: [], copy: String(+v.x.toPrecision(12)) };
    const s = big(v.n).toString(), sign = v.n < 0n ? '−' : '', minus = v.n < 0n ? '-' : '';
    if (v.d === 1n) { if (s.length <= 33) return { t: sign + group(s), about: false, more: [], copy: minus + s }; const m = (s[0] + '.' + s.slice(1, 7)).replace(/\.?0+$/, ''); return { t: sign + m + ' × ' + power(s.length - 1), about: true, more: [s.length + ' digits. Copy gives you all of them.'], copy: minus + s }; }
    let d = v.d, two = 0, five = 0; while (d % 2n === 0n) { d /= 2n; two++; } while (d % 5n === 0n) { d /= 5n; five++; }
    const f = v.d < 100000n && s.length < 9 ? `As a fraction: ${sign}${s}/${v.d}` + (big(v.n) > v.d ? `, or ${sign}${big(v.n) / v.d} ${big(v.n) % v.d}/${v.d}` : '') : '', len = Math.max(two, five);
    if (d === 1n && len <= 12 && s.length <= 20) { const dec = big(v.n) * 10n ** BigInt(len) / v.d, p = dec.toString().padStart(len + 1, '0'), out = p.slice(0, -len) + '.' + p.slice(-len); return { t: sign + group(out), about: false, more: f ? [f] : [], copy: minus + out }; }
    return { t: num(v.x, 12), about: true, more: f ? [f] : [], copy: String(+v.x.toPrecision(12)) };
  }

  // ---------- from words to signs ----------
  const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const HALF = { '½': '0.5', '¼': '0.25', '¾': '0.75', '⅓': '(1/3)', '⅔': '(2/3)', '⅛': '0.125' };
  function signs(s) {
    s = ' ' + s.toLowerCase().replace(/[−–—]/g, '-').replace(/[×·∙✕✖]/g, '*').replace(/[÷∶]/g, '/').replace(/\*\*/g, '^').replace(/[½¼¾⅓⅔⅛]/g, c => ' ' + HALF[c]).replace(/²/g, '^2').replace(/³/g, '^3') + ' ';
    s = s.replace(/ (zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?= )/g, (m, w) => ' ' + SMALL.indexOf(w)).replace(/ (thirty|forty|fifty|sixty|seventy|eighty|ninety)(?= )/g, (m, w) => ' ' + TENS.indexOf(w) * 10).replace(/ a hundred(?= )/g, ' 100');
    s = s.replace(/(?:the )?cube root(?: of)?/g, ' cbrt ').replace(/(?:the )?square root(?: of)?|\broot of|(?:the )?wurzel(?: aus)?/g, ' sqrt ').replace(/\b(multiplied by|times)\b/g, '*').replace(/\b(divided by|over)\b/g, '/').replace(/\bplus\b/g, '+').replace(/\b(minus|subtract|less)\b/g, '-')
      .replace(/\b(?:raised )?to the power(?: of)?\b|\bto the\b(?= \d+(?:th|nd|rd|st)?\b)/g, '^').replace(/(\^\s*\d+)(?:th|nd|rd|st)\b/g, '$1').replace(/\bsquared\b/g, '^2').replace(/\bcubed\b/g, '^3').replace(/\bper ?cent\b/g, '%').replace(/\bfactorial(?: of)?\s+(\d+)/g, '$1!').replace(/(\d)\s*factorial\b/g, '$1!').replace(/\bmodulo\b/g, 'mod').replace(/\bhalf of\b/g, '0.5 *').replace(/%\s*of\b/g, '% *').replace(/\bdegrees?\b/g, '°');
    s = s.replace(/\d{1,3}(?:,\d{3})+(?!\d)/g, m => m.replace(/,/g, '')); if (!/m(in|ax)\s*\(/.test(s)) s = s.replace(/(\d),(\d{1,2}|\d{4,})(?![\d,])/g, '$1.$2');   // "1,000" is a thousand, "3,5" is 3.5 in many countries
    return s.replace(/\s+/g, ' ').trim();
  }
  const card = (type, label, o) => Object.assign({ type, label, only: true, ask: '', big: '', more: [], copy: '' }, o);
  function sum(raw) {
    let s = signs(raw).replace(/[$€£]/g, ''); const s2 = s.replace(/([\d).!%])\s*x\s*(?=[\d(.\-])/g, '$1*');
    if (!/[xyz]/.test(s2.replace(/exp|max/g, ''))) s = s2; if (s.length > 300 || !/\d|π|pi\b|\be\b/.test(s) || !/[+\-*/^%!(√|]|sqrt|cbrt|sin|cos|tan|log|ln|exp|abs|round|floor|ceil|mod|pi\b/.test(s)) return null;
    if (/^\+?\d[\d ]*(-\d+)+$/.test(s) && !/ - /.test(raw) || /^\d{1,4}\/\d{1,2}\/\d{1,4}$/.test(s) || /^-?[\d.]+%?$/.test(s) || /^\+\d+$/.test(s)) return null;   // "9-11", "555-1234", "1/2/2027": not a sum
    if (/^(9\/11|24\/7|50\/50|7\/11|20\/20|4\/20)$/.test(raw.trim())) return null;   // (these are words)
    let t; try { t = read(s); } catch (e) { return null; }
    if (t[0] === 'n' || t[0] === 'par' && t[1][0] === 'n' || (t[0] === 'neg' && t[1][0] === 'n') || (t[0] === 'c' && t[1] !== 'π')) return null;
    const ask = show(t) + ' =', loose = /^\d+\/\d+$/.test(raw.trim());   // ("24/7" may be a word, so the web is searched too)
    try {
      radians = false; const v = work(t), w = write(v), more = [...w.more];
      if (/sin|cos|tan/.test(s) && !usesPi(t)) { try { radians = true; const r = write(work(t)).t; if (r !== w.t) more.push('The angle is read in degrees. In radians it would be ' + r + '.'); } catch (e) {} radians = false; }
      if (!isFinite(v.x) && v.n === null) throw new Oops('That number is too big to write down.');
      return card('sum', 'Calculator', { ask, big: (w.about ? '≈ ' : '') + w.t, more, copy: w.copy, only: !loose });
    } catch (e) { radians = false; return e instanceof Oops ? card('sum', 'Calculator', { ask, big: '?', more: [e.message], oops: true }) : null; }
  }

  // ---------- percent and money ----------
  const N = '[$€£¥]?\\s?(-?\\d[\\d,]*(?:\\.\\d+)?|-?\\.\\d+)\\s?[$€£¥]?', P = '(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)\\s?%', val = s => +String(s).replace(/,(?=\d{3})/g, '').replace(',', '.');
  function percent(raw) {
    const s = raw.toLowerCase().replace(/\bper ?cent(age)?\b/g, '%').replace(/\s+/g, ' ').trim(), sign = (s.match(/[$€£¥]/) || [''])[0], cash = v => (sign ? sign + group((Math.round(v * 100 + 1e-7) / 100).toFixed(2)) : num(v)); let m;
    const go = (re, f) => (m = s.match(new RegExp('^' + re + '$'))) && f(...m.slice(1).map(val)), out = (ask, big, ...more) => card('percent', 'Percent', { ask, big, more: more.filter(Boolean), copy: big.replace(/,/g, '').replace('−', '-') });
    return go(`${P} of ${N}`, (p, a) => out(`${num(p)}% of ${cash(a)} =`, cash(a * p / 100), `${cash(a)} + ${num(p)}% is ${cash(a * (1 + p / 100))}, and ${cash(a)} − ${num(p)}% is ${cash(a * (1 - p / 100))}.`))
      || go(`${P} (?:off|discount on|less than) ${N}`, (p, a) => out(`${num(p)}% off ${cash(a)} =`, cash(a * (1 - p / 100)), `You save ${cash(a * p / 100)}.`)) || go(`${N} (?:with )?${P} (?:off|discount)`, (a, p) => out(`${num(p)}% off ${cash(a)} =`, cash(a * (1 - p / 100)), `You save ${cash(a * p / 100)}.`))
      || go(`(?:increase|raise) ${N} by ${P}`, (a, p) => out(`${cash(a)} + ${num(p)}% =`, cash(a * (1 + p / 100)), `That's ${cash(a * p / 100)} more.`)) || go(`(?:decrease|reduce|lower) ${N} by ${P}`, (a, p) => out(`${cash(a)} − ${num(p)}% =`, cash(a * (1 - p / 100)), `That's ${cash(a * p / 100)} less.`))
      || go(`(?:tip )?${P} (?:tip )?(?:on|for) ${N}`, (p, a) => out(`${num(p)}% tip on ${cash(a)} =`, cash(a * p / 100), `Together: ${cash(a * (1 + p / 100))}.`)) || go(`tip (?:on|for) ${N}`, a => out(`Tip on ${cash(a)}`, `15% = ${cash(a * .15)}`, `10% is ${cash(a * .1)}, 18% is ${cash(a * .18)}, 20% is ${cash(a * .2)}.`))
      || go(`split ${N} (?:by|between|with|in|into) (\\d+)(?: people| ways| friends| parts)?`, (a, n) => (n > 0 ? out(`${cash(a)} for ${n} people =`, cash(a / n) + ' each') : null))
      || go(`${N} is (?:what|how many) %(?: of)? ${N}`, (a, b) => part(a, b)) || go(`(?:what|how many) % (?:is|are) ${N}(?: out)? of ${N}`, (a, b) => part(a, b)) || go(`(?:what|how many) % of ${N} (?:is|are) ${N}`, (b, a) => part(a, b)) || go(`${N} out of ${N}(?: (?:in|as)(?: an?)? %)?`, (a, b) => part(a, b)) || go(`${N} ?/ ?${N} (?:in|as|to)(?: an?)? %`, (a, b) => part(a, b))
      || go(`${N} is ${P} of (?:what|which number)`, (a, p) => (p ? out(`${cash(a)} is ${num(p)}% of`, cash(a / p * 100), `Because ${num(p)}% of ${cash(a / p * 100)} is ${cash(a)}.`) : null))
      || go(`(?:% (?:change|increase|decrease|difference) )?(?:from )?${N} to ${N}(?: (?:in )?%(?: change| increase| decrease| difference)?)?`, (a, b) => (/%/.test(s) && a ? out(`From ${cash(a)} to ${cash(b)}`, (b >= a ? '+' : '−') + num(Math.abs((b - a) / a * 100), 6) + '%', `The difference is ${cash(Math.abs(b - a))}. Divide it by the start (${cash(a)}).`) : null)) || null;
    function part(a, b) { return b ? out(`${cash(a)} of ${cash(b)} is`, num(a / b * 100, 6) + '%', a >= 0 && b > a ? `${cash(b - a)} left, that's ${num(100 - a / b * 100, 6)}%.` : '') : null; }
  }
  Object.assign(A, { Oops, read, work, fast, show, num, write, group, signs, sum, percent, card, SMALL, TENS, gcd, val });
})(typeof module !== 'undefined' ? module.exports : (window.SeekAnswers = window.SeekAnswers || {}));
