'use strict';
// A small JavaScript of our own: it reads a program and runs it. There is no eval anywhere, so a program
// can only reach the commands we hand it (`host`), never the page, the network or anything that's saved.
const Lang = (() => {
  class Oops extends Error { constructor(kind, line, data = {}) { super(kind); this.kind = kind; this.line = line; this.data = data; } }
  const WORDS = new Set('let const var function return if else for while do of in break continue true false null undefined typeof new class switch case default try catch finally throw async await import export this delete yield'.split(' '));
  const SIGNS = '... === !== **= => == != <= >= && || ?? ++ -- += -= *= /= %= ** { } ( ) [ ] ; , < > + - * / % = ! ? : .'.split(' ');
  const LATER = new Set('class switch case default try catch finally throw async await import export this delete yield do in'.split(' '));

  // ---- 1. cut the text into words, numbers and signs ----
  function tokens(src, line = 1, off = 0) {
    const out = []; let i = 0, nl = true, notes = [];
    const push = (k, v, s, l = line) => { out.push({ k, v, l, s: s + off, e: i + off, nl, notes }); nl = false; notes = []; };
    while (i < src.length) {
      const c = src[i], s = i;
      if (c === '\n') { line++; i++; nl = true; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; notes.push({ t: 'note', text: src.slice(s + 2, i).trim(), l: line }); continue; }
      if (src.startsWith('/*', i)) {
        const j = src.indexOf('*/', i + 2); if (j < 0) throw new Oops('comment', line);
        notes.push({ t: 'note', text: src.slice(i + 2, j).replace(/\s+/g, ' ').trim(), l: line }); line += src.slice(i, j).split('\n').length - 1; i = j + 2; continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(0x[\da-f]+|(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?)/i.exec(src.slice(i, i + 60))[0]; i += m.length;
        if (/[\p{L}_$]/u.test(src[i] || '')) throw new Oops('numname', line, { word: /^[\p{L}\p{N}_$]+/u.exec(src.slice(s))[0] });
        push('num', Number(m), s); continue;
      }
      const id = /^[\p{L}_$][\p{L}\p{N}_$]*/u.exec(src.slice(i, i + 200));
      if (id) { i += id[0].length; push(WORDS.has(id[0]) ? 'word' : 'id', id[0], s); continue; }
      if (c === '"' || c === "'") {
        let v = ''; i++;
        while (src[i] !== c) {
          if (i >= src.length || src[i] === '\n') throw new Oops('quote', line, { q: c, start: src.slice(s, s + 14).split('\n')[0] });
          if (src[i] === '\\') { [v, i] = escape(src, i, v); continue; }
          v += src[i++];
        }
        i++; push('str', v, s); continue;
      }
      if (c === '`') {   // `text with ${something} in it`
        const parts = [], l0 = line; let v = ''; i++;
        while (src[i] !== '`') {
          if (i >= src.length) throw new Oops('quote', l0, { q: '`', start: src.slice(s, s + 14).split('\n')[0] });
          if (src[i] === '\n') line++;
          if (src[i] === '\\') { [v, i] = escape(src, i, v); continue; }
          if (src.startsWith('${', i)) {
            let d = 1, j = i + 2; while (j < src.length && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; }
            if (d) throw new Oops('open', line, { sign: '${' });
            parts.push(v, { src: src.slice(i + 2, j - 1), line, off: off + i + 2 }); v = ''; i = j; continue;
          }
          v += src[i++];
        }
        parts.push(v); i++; push('tpl', parts, s, l0); continue;
      }
      if (/[“”„‘’‚«»´]/.test(c)) throw new Oops('curly', line, { c });
      if (src.startsWith('=<', i)) throw new Oops('flip', line);
      const sign = SIGNS.find(x => src.startsWith(x, i));
      if (!sign) throw new Oops('char', line, { c: String.fromCodePoint(src.codePointAt(i)) });
      i += sign.length; push('sign', sign, s);
    }
    out.push({ k: 'end', v: '', l: line, s: i + off, e: i + off, nl: true, notes });
    return out;
  }
  function escape(src, i, v) {
    const c = src[i + 1], simple = { n: '\n', t: '\t', r: '' };
    const u = /^\\u(?:\{([\da-f]{1,6})\}|([\da-f]{4}))/i.exec(src.slice(i, i + 12));
    if (u) { const n = parseInt(u[1] || u[2], 16); return [v + (n < 0x110000 ? String.fromCodePoint(n) : ''), i + u[0].length]; }
    return [v + (c in simple ? simple[c] : c || ''), i + 2];
  }

  // ---- 2. understand how the words belong together ----
  const LEVEL = { '??': 1, '||': 2, '&&': 3, '==': 6, '!=': 6, '===': 6, '!==': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '**': 11 };
  const SETS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=']);
  function parser(T, src) {
    let p = 0;
    const at = v => T[p].v === v && (T[p].k === 'sign' || T[p].k === 'word');
    const eat = v => at(v) ? T[p++] : null;
    const word = t => t.k === 'end' ? '' : src.slice(t.s, t.e);
    const node = (t, from, props) => ({ t, l: from.l, s: from.s, e: T[Math.max(0, p - 1)].e, ...props });
    const startsValue = t => ['num', 'str', 'id', 'tpl'].includes(t.k);
    const fail = (kind, t, data) => { throw new Oops(kind, t.l, data); };
    const close = (sign, open) => {     // the bracket that has to come now
      if (at(sign)) return T[p++]; const t = T[p];
      if (!t.nl && startsValue(t) && startsValue(T[p - 1])) fail('comma', t, { a: word(T[p - 1]), b: word(t) });
      if (t.v === '=' && open.v === '(') fail('ifset', t, { a: word(T[p - 1]) });
      fail('open', open, { sign: open.v, want: sign, got: t.l === open.l ? word(t) : '' });
    };
    const name = what => { const t = T[p]; if (t.k === 'id') { p++; return t; } if (t.k === 'word') fail('reserved', t, { word: t.v, what }); if (t.k === 'str') fail('nameq', t, { word: t.v }); fail('noname', T[p - 1] || t, { what, got: word(t) }); };

    function list(stop, open) {
      const out = [];
      for (;;) {
        out.push(...T[p].notes);
        if (stop ? at(stop) : T[p].k === 'end') return out;
        if (T[p].k === 'end') fail('open', open, { sign: '{', want: '}' });
        if (at('}')) fail('extra', T[p], { got: '}' });
        const s = stmt(); if (s) out.push(s);
      }
    }
    function block(what) {
      const open = T[p]; if (!eat('{')) fail('nobrace', T[p - 1], { what, got: word(open) });
      const b = list('}', open); p++; return b;
    }
    function body(what) {       // { … } or a single command
      const t = T[p]; if (at(';')) fail('semi', t, { what }); if (at(':') || t.v === 'then') fail('nobrace', t, { what, got: word(t) });
      return at('{') ? block(what) : [...t.notes, stmt()].filter(Boolean);
    }
    function done() {           // is the command over?
      if (eat(';') || at('}') || T[p].nl) return;
      const t = T[p], b = T[p - 1];
      if (at(')') || at(']')) fail('extra', t, { got: t.v });
      if (at(',')) fail('commaend', t, { num: b.k === 'num' && T[p + 1].k === 'num' ? word(b) + '.' + word(T[p + 1]) : '' });
      fail('glue', t, { a: word(b), b: word(t), first: b });
    }
    function decl(kw, inFor) {
      const out = [];
      do {
        const nm = name('box'); let v = null;
        if (eat('=')) v = expr(); else if (at('==') || at('===')) fail('letcmp', T[p], { name: nm.v }); else if (kw.v === 'const') fail('constempty', nm, { name: nm.v });
        if (v && v.t === 'fn' && !v.name) v.name = nm.v;
        out.push({ name: nm.v, v, l: nm.l });
        if (at(',') && (inFor || T[p + 1].k !== 'id')) { if (inFor) fail('forparts', T[p]); break; }
      } while (eat(','));
      return node('let', kw, { kind: kw.v, list: out });
    }
    function stmt() {
      const t = T[p];
      if (eat(';')) return null;
      if (at('{')) return node('block', t, { body: block('') });
      if (t.k === 'word') switch (t.v) {
        case 'let': case 'const': case 'var': { p++; const d = decl(t); done(); return d; }
        case 'function': { const f = fn(); if (!f.name) fail('fnname', t); f.t = 'def'; return f; }
        case 'return': { p++; const v = at(';') || at('}') || T[p].nl ? null : expr(); done(); return node('return', t, { v }); }
        case 'break': case 'continue': p++; done(); return node(t.v, t, {});
        case 'else': fail('else', t);
        case 'if': { p++; const c = cond(t); const a = body('if'); let b = null; if (eat('else')) { if (at('(')) fail('elsecond', T[p]); b = at('if') ? [stmt()] : body('else'); } return node('if', t, { c, a, b }); }
        case 'while': { p++; const c = cond(t); return node('while', t, { c, body: body('while') }); }
        case 'for': return loop(t);
      }
      if (t.k === 'id' && !WORDS.has(t.v) && WORDS.has(t.v.toLowerCase())) fail('capital', t, { word: t.v });
      if (t.k === 'id' && T[p + 1].k === 'id' && !T[p + 1].nl) fail('glue', t, { a: t.v, b: T[p + 1].v });
      const x = expr();
      if (x.t === 'id' && T[p].k === 'sign' && T[p].v === '{') fail('glue', t, { a: x.v, b: '{' });
      if (x.t === 'call' && at('{')) fail('callbrace', t, { name: word(t) });
      done();
      if (x.t === 'id') fail('brackets', t, { name: x.v });
      if (x.t === 'bin' || x.t === 'num' || x.t === 'mem') fail('noeffect', t, { eq: x.op === '==' || x.op === '===', a: x.a && src.slice(x.a.s, x.a.e), b: x.b && src.slice(x.b.s, x.b.e) });
      return node('do', t, { x });
    }
    function cond(t) {
      const open = T[p]; if (!eat('(')) fail('nocond', t, { word: t.v });
      if (at(')')) fail('emptycond', t, { word: t.v });
      const c = expr(); if (c.t === 'set') fail('ifset', c, { a: src.slice(c.to.s, c.to.e), b: src.slice(c.v.s, c.v.e) }); if (c.t === 'fn') fail('arrowcmp', c);
      close(')', open); return c;
    }
    function loop(t) {
      p++; const open = T[p]; if (!eat('(')) fail('nocond', t, { word: 'for' });
      let init = null;
      if (at('let') || at('const') || at('var')) {
        const kw = T[p++];
        if (T[p + 1].v === 'of' || T[p + 1].v === 'in') {
          const nm = name('box'); if (at('in')) fail('forin', T[p]); p++; const x = expr(); close(')', open);
          return node('each', t, { name: nm.v, x, body: body('for') });
        }
        init = decl(kw, true);
      } else if (!at(';')) init = expr();
      if (!eat(';')) fail('forparts', T[p].l === open.l ? T[p] : open);
      const c = at(';') ? null : expr(); if (c && c.t === 'set') fail('ifset', c, { a: src.slice(c.to.s, c.to.e), b: src.slice(c.v.s, c.v.e) });
      if (!eat(';')) fail('forparts', T[p].l === open.l ? T[p] : open);
      const up = at(')') ? null : expr(); close(')', open);
      return node('for', t, { init, c, up, body: body('for') });
    }
    function params() {
      const open = T[p]; p++; const out = [];
      while (!at(')')) { const nm = name('input'); out.push({ name: nm.v, def: eat('=') ? expr() : null }); if (!eat(',')) break; }
      close(')', open); return out;
    }
    function fn() {
      const t = T[p++], nm = T[p].k === 'id' ? T[p++].v : T[p].k === 'word' ? name('command') : '';
      if (!at('(')) fail('fnparens', t, { name: nm });
      const ps = params(); return node('fn', t, { name: nm, params: ps, body: block('function') });
    }
    function arrow(t, ps) { if (at('{')) return node('fn', t, { name: '', params: ps, body: block('=>') }); const x = expr(); return node('fn', t, { name: '', params: ps, x }); }
    function expr() {
      const t = T[p];
      if (t.k === 'id' && T[p + 1].v === '=>') { p += 2; return arrow(t, [{ name: t.v, def: null }]); }
      if (at('(')) { let d = 0, j = p; do { if (T[j].k === 'sign') { if (T[j].v === '(') d++; if (T[j].v === ')') d--; } j++; } while (d && j < T.length); if (T[j] && T[j].k === 'sign' && T[j].v === '=>') { const ps = params(); p++; return arrow(t, ps); } }
      const a = binary(0);
      if (at('?')) { p++; const x = expr(); if (!eat(':')) fail('ternary', t); const y = expr(); return node('cond', a, { c: a, a: x, b: y }); }
      if (T[p].k === 'sign' && SETS.has(T[p].v)) { const op = T[p].v; if (a.t !== 'id' && a.t !== 'mem') fail(a.t === 'bin' ? 'ifset' : 'assign', T[p], { a: src.slice(a.s, a.e), b: '' }); p++; const v = expr(); return node('set', a, { to: a, op, v }); }
      return a;
    }
    function binary(min) {
      let a = unary();
      for (;;) {
        const t = T[p], lv = t.k === 'sign' ? LEVEL[t.v] : 0; if (!lv || lv <= min) return a;
        p++; const b = binary(t.v === '**' ? lv - 1 : lv); a = node('bin', a, { op: t.v, a, b });
      }
    }
    function unary() {
      const t = T[p];
      if (t.k === 'sign' && (t.v === '!' || t.v === '-' || t.v === '+') || at('typeof')) { p++; const a = unary(); return node('un', t, { op: t.v, a }); }
      if (at('++') || at('--')) { p++; const a = unary(); if (a.t !== 'id' && a.t !== 'mem') fail('assign', t, { a: '' }); return node('up', t, { op: t.v, to: a, pre: true }); }
      let a = primary();
      for (;;) {
        const o = T[p];
        if (at('(')) { if (o.nl && a.t !== 'id') return a; p++; const args = []; while (!at(')')) { const s = T[p]; if (eat('...')) { const v = expr(); args.push(node('spread', s, { v })); } else args.push(expr()); if (!eat(',')) break; } close(')', o); a = node('call', a, { f: a, args }); }
        else if (at('.')) { p++; const k = T[p]; if (k.k !== 'id' && k.k !== 'word') fail('dot', o); p++; a = node('mem', a, { o: a, name: k.v }); }
        else if (at('[') && !o.nl) { p++; if (at(']')) fail('noindex', o); const k = expr(); close(']', o); a = node('mem', a, { o: a, k }); }
        else if ((at('++') || at('--')) && !o.nl) { if (a.t !== 'id' && a.t !== 'mem') fail('assign', o, { a: '' }); p++; a = node('up', a, { op: o.v, to: a }); }
        else return a;
      }
    }
    function primary() {
      const t = T[p];
      if (t.k === 'num' || t.k === 'str') { p++; return node(t.k, t, { v: t.v }); }
      if (t.k === 'id') { p++; return node('id', t, { v: t.v }); }
      if (t.k === 'tpl') { p++; return node('tpl', t, { parts: t.v.map(x => { if (typeof x === 'string') return x; if (!x.src.trim()) fail('odd', t, { got: '}' }); return parser(tokens(x.src, x.line, x.off), src).one(); }) }); }
      if (at('(')) { p++; if (at(')')) fail('odd', t, { got: '()' }); const x = expr(); close(')', t); return { ...x, s: t.s, e: T[p - 1].e }; }
      if (at('[')) { p++; const items = []; while (!at(']')) { const s = T[p]; if (eat('...')) { const v = expr(); items.push(node('spread', s, { v })); } else items.push(expr()); if (!eat(',')) break; } close(']', t); return node('arr', t, { items }); }
      if (at('{')) {
        p++; const props = [];
        while (!at('}')) {
          const k = T[p++]; let key = k.v, v;
          if (!['id', 'word', 'str', 'num'].includes(k.k)) fail('objkey', k, { got: word(k) });
          if (eat(':')) v = expr(); else if (at('=')) fail('objeq', T[p], { key }); else if (at('(')) { const ps = params(); v = node('fn', k, { name: key, params: ps, body: block('function') }); } else v = node('id', k, { v: key });
          if (v.t === 'fn' && !v.name) v.name = String(key);
          props.push({ key: String(key), v }); if (!eat(',')) break;
        }
        close('}', t); return node('obj', t, { props });
      }
      if (at('true') || at('false') || at('null') || at('undefined')) { p++; return node('lit', t, { v: { true: true, false: false, null: null }[t.v] }); }
      if (at('function')) return fn();
      if (at('new')) { p++; const nm = T[p]; if (nm.v !== 'Array') fail('later', t, { word: 'new' }); p++; const o = T[p]; if (!eat('(')) fail('later', t, { word: 'new' }); const args = []; while (!at(')')) { args.push(expr()); if (!eat(',')) break; } close(')', o); return node('newarr', t, { args }); }
      if (t.k === 'word' && LATER.has(t.v)) fail('later', t, { word: t.v });
      if (t.k === 'end') fail('stops', T[p - 1] || t, { after: p ? word(T[p - 1]) : '' });
      const b = T[p - 1]; if (b && b.k === 'sign' && t.nl) fail('stops', b, { after: b.v });
      fail('odd', t, { got: word(t), after: b ? word(b) : '' });
    }
    return { program: () => list(null), one: () => { const x = expr(); if (T[p].k !== 'end') fail('odd', T[p], { got: word(T[p]) }); return x; } };
  }
  const parse = src => parser(tokens(src), src).program();
  const parseOne = src => parser(tokens(src), src).one();

  const COUNTED = new Set(['let', 'do', 'if', 'for', 'each', 'while', 'def', 'return', 'break', 'continue']);
  function walk(n, f) { if (Array.isArray(n)) { for (const x of n) walk(x, f); return; } if (!n || typeof n !== 'object') return; if (n.t) f(n); for (const k in n) if (typeof n[k] === 'object') walk(n[k], f); }
  /** How long a program is: every command counts one, wherever it stands and however it's laid out. */
  function size(ast) { let n = 0; walk(ast, x => { if (COUNTED.has(x.t)) n++; }); for (const s of ast) void s; walk(ast, x => { if (x.t === 'for' && x.init && x.init.t === 'let') n--; }); return n; }
  return { Oops, WORDS, tokens, parse, parseOne, walk, size };
})();
if (typeof module !== 'undefined') module.exports = Lang;
