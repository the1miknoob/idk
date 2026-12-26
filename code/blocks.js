'use strict';
// Blocks and JavaScript are two pictures of the same program. This file knows every block, turns blocks into
// JavaScript and back, and nothing about the page (that's in editor.js).
const Blocks = (() => {
  const L = typeof Lang === 'undefined' ? require('./lang.js') : Lang;
  // ✏️ EDIT: the commands. name: [group, words (0 and 1 are the fields), kinds of fields, what's in them at first]
  const CALLS = {
    move: ['go', '⬆ move'], turnLeft: ['go', '↺ turn left'], turnRight: ['go', '↻ turn right'],
    take: ['do', '💎 take gem'], place: ['do', '🧱 place plank'], paint: ['do', '🎨 paint {0}', ['tile'], ["'red'"]], say: ['do', '💬 say {0}', ['value'], ["'Hi!'"]],
    forward: ['pen', '⬆ forward {0}', ['num'], ['50']], right: ['pen', '↻ right {0} degrees', ['num'], ['90']], left: ['pen', '↺ left {0} degrees', ['num'], ['90']], pen: ['pen', '🖌 pen {0}, {1} wide', ['color', 'num'], ["'blue'", '4']],
    penUp: ['pen', '🖌 pen up'], penDown: ['pen', '🖌 pen down'], goTo: ['pen', '📍 go to {0}, {1}', ['num', 'num'], ['160', '100']],
    background: ['draw', '🖼 background {0}', ['color'], ["'navy'"]], circle: ['draw', '🎨 circle at {0}, {1}, size {2}, {3}', ['num', 'num', 'num', 'color'], ['160', '100', '30', "'gold'"]],
    rect: ['draw', '🎨 box at {0}, {1}, {2} by {3}, {4}', ['num', 'num', 'num', 'num', 'color'], ['100', '100', '60', '40', "'tomato'"]], line: ['draw', '📐 line {0}, {1} to {2}, {3}, {4}', ['num', 'num', 'num', 'num', 'color'], ['20', '20', '300', '180', "'white'"]],
    text: ['draw', '🔤 write {0} at {1}, {2}, size {3}', ['value', 'num', 'num', 'num'], ["'Hello'", '160', '40', '24']], sprite: ['draw', '🙂 picture {0} at {1}, {2}, size {3}', ['value', 'num', 'num', 'num'], ["'🚀'", '160', '100', '40']],
    beep: ['do', '🔊 beep {0}', ['num'], ['440']], stop: ['do', '🛑 stop'],
  };
  const SENSE = { wallAhead: 'wall ahead', waterAhead: 'water ahead', gemHere: 'gem here', atFlag: 'on the flag', read: 'number here' };
  // ✏️ EDIT: the other blocks: [group, words, a new one]
  const TOOLS = {
    repeat: ['loop', '🔁 repeat', () => ({ t: 'repeat', n: '3', body: [] })], count: ['loop', '🔁 count with i', () => ({ t: 'repeat', n: '5', v: 'i', body: [] })],
    while: ['loop', '🔄 while', () => ({ t: 'while', c: '', body: [] })], each: ['loop', '🔁 for each', () => ({ t: 'each', v: 'thing', e: 'list', body: [] })],
    if: ['if', '❓ if', () => ({ t: 'if', c: '', body: [], alt: null })], ifelse: ['if', '❓ if … else', () => ({ t: 'if', c: '', body: [], alt: [] })],
    def: ['own', '⭐ new command', () => ({ t: 'def', name: 'hop', p: '', body: [] })], return: ['own', '📤 answer', () => ({ t: 'return', e: '0' })],
    let: ['box', '📦 new box', () => ({ t: 'let', v: 'n', e: '0' })], set: ['box', '📦 set', () => ({ t: 'set', v: 'n', e: '0' })], add: ['box', '➕ change', () => ({ t: 'add', v: 'n', e: '1' })],
    note: ['note', '📝 note', () => ({ t: 'note', text: 'What happens here' })],
  };
  const GROUP = { call: b => CALLS[b.name][0], use: () => 'own', repeat: () => 'loop', while: () => 'loop', each: () => 'loop', if: () => 'if', def: () => 'own', return: () => 'own', let: () => 'box', set: () => 'box', add: () => 'box', note: () => 'note', raw: () => 'raw' };
  const each = (ls, f) => { for (const b of ls) { f(b); if (b.body) each(b.body, f); if (b.alt) each(b.alt, f); } };
  const count = ls => { let n = 0; each(ls, b => { if (b.t !== 'note') n++; }); return n; };
  const names = (ls, t) => { const out = []; each(ls, b => { const v = b.t === t && (t === 'def' ? b.name : b.v); if (v && !out.includes(v)) out.push(v); }); return out; };

  /** Blocks → JavaScript. `at` says which block stands on which line. */
  function toJS(prog) {
    const out = [], at = new Map(), used = new Set([...names(prog, 'let'), ...names(prog, 'repeat')]);
    const free = 'i j k m p q'.split(' ').filter(v => !used.has(v));
    const put = (d, s, b) => { for (const l of s.split('\n')) { out.push('  '.repeat(d) + l); if (b) at.set(out.length, b); } };
    const go = (ls, d, loops) => { for (const b of ls) one(b, d, loops); };
    const or = (s, x) => String(s || '').trim() || x;
    function branch(b, d, loops, head) {
      put(d, head + `if (${or(b.c, 'false')}) {`, b); go(b.body, d + 1, loops);
      if (!b.alt) return put(d, '}');
      if (b.alt.length === 1 && b.alt[0].t === 'if' && b.chain) return branch(b.alt[0], d, loops, '} else ');
      put(d, '} else {'); go(b.alt, d + 1, loops); put(d, '}');
    }
    function one(b, d, loops) {
      switch (b.t) {
        case 'call': case 'use': return put(d, `${b.name}(${(b.args || []).map(a => or(a, '0')).join(', ')});`, b);
        case 'repeat': { const v = b.v || free[loops % free.length] + (loops >= free.length ? loops : ''); put(d, `for (let ${v} = 0; ${v} < ${or(b.n, '0')}; ${v}++) {`, b); go(b.body, d + 1, loops + (b.v ? 0 : 1)); return put(d, '}'); }
        case 'while': put(d, `while (${or(b.c, 'false')}) {`, b); go(b.body, d + 1, loops); return put(d, '}');
        case 'each': put(d, `for (const ${or(b.v, 'thing')} of ${or(b.e, '[]')}) {`, b); go(b.body, d + 1, loops); return put(d, '}');
        case 'if': return branch(b, d, loops, '');
        case 'def': put(d, `function ${or(b.name, 'hop')}(${b.p || ''}) {`, b); go(b.body, d + 1, loops); return put(d, '}');
        case 'return': return put(d, `return${b.e ? ' ' + b.e : ''};`, b);
        case 'let': return put(d, `${b.k || 'let'} ${or(b.v, 'n')} = ${or(b.e, '0')};`, b);
        case 'set': return put(d, `${or(b.v, 'n')} = ${or(b.e, '0')};`, b);
        case 'add': { const e = or(b.e, '1'), m = /^-\s*([\w.]+)$/.exec(e); return put(d, m ? `${or(b.v, 'n')} -= ${m[1]};` : `${or(b.v, 'n')} += ${e};`, b); }
        case 'note': return put(d, '// ' + String(b.text).replace(/\n/g, ' '));
        case 'raw': return put(d, b.code, b);
      }
    }
    go(prog, 0, 0); return { src: out.join('\n'), at };
  }
  /** JavaScript → blocks. What no block can say stays as a block of code, so nothing gets lost. */
  function fromJS(src) {
    const ast = L.parse(src), txt = n => src.slice(n.s, n.e), own = new Set(); L.walk(ast, n => { if (n.t === 'def') own.add(n.name); });
    const go = ls => ls.flatMap(n => { const b = one(n); return Array.isArray(b) ? b : [b]; });
    function one(n) {
      const raw = { t: 'raw', code: txt(n).split('\n').map((l, i) => i ? l.replace(/^ {1,8}/, m => m.slice(Math.min(m.length, indent(n)))) : l).join('\n') };
      if (n.t === 'note') return { t: 'note', text: n.text };
      if (n.t === 'let') return n.list.map(d => ({ t: 'let', v: d.name, e: d.v ? txt(d.v) : 'undefined', ...(n.kind === 'let' ? {} : { k: n.kind }) }));
      if (n.t === 'if') { const b = { t: 'if', c: txt(n.c), body: go(n.a), alt: n.b ? go(n.b) : null }; if (n.b && n.b.length === 1 && n.b[0].t === 'if') b.chain = true; return b; }
      if (n.t === 'while') return { t: 'while', c: txt(n.c), body: go(n.body) };
      if (n.t === 'each') return { t: 'each', v: n.name, e: txt(n.x), body: go(n.body) };
      if (n.t === 'def') return { t: 'def', name: n.name, p: n.params.map(q => q.name + (q.def ? ' = ' + txt(q.def) : '')).join(', '), body: go(n.body) };
      if (n.t === 'return') return { t: 'return', e: n.v ? txt(n.v) : '' };
      if (n.t === 'for') {
        const i = n.init, v = i && i.t === 'let' && i.kind === 'let' && i.list.length === 1 && i.list[0], c = n.c, u = n.up;
        if (v && v.v && v.v.t === 'num' && v.v.v === 0 && c && c.t === 'bin' && c.op === '<' && c.a.t === 'id' && c.a.v === v.name && u && u.t === 'up' && u.op === '++' && u.to.v === v.name) {
          let shown = false; L.walk(n.body, x => { if (x.t === 'id' && x.v === v.name) shown = true; });
          return { t: 'repeat', n: txt(c.b), ...(shown ? { v: v.name } : {}), body: go(n.body) };
        }
        return raw;
      }
      if (n.t === 'do') {
        const x = n.x;
        if (x.t === 'call' && x.f.t === 'id' && !x.args.some(a => a.t === 'spread')) {
          const d = CALLS[x.f.v]; if (!own.has(x.f.v) && d && (d[2] || []).length === x.args.length) return { t: 'call', name: x.f.v, args: x.args.map(txt) };
          if (own.has(x.f.v)) return { t: 'use', name: x.f.v, args: x.args.map(txt) };
        }
        if (x.t === 'set' && x.to.t === 'id') { if (x.op === '=') return { t: 'set', v: x.to.v, e: txt(x.v) }; if (x.op === '+=') return { t: 'add', v: x.to.v, e: txt(x.v) }; if (x.op === '-=' && (x.v.t === 'num' || x.v.t === 'id')) return { t: 'add', v: x.to.v, e: '-' + txt(x.v) }; }
        if (x.t === 'up' && x.to.t === 'id') return { t: 'add', v: x.to.v, e: x.op === '++' ? '1' : '-1' };
      }
      return raw;
    }
    const indent = n => { const a = src.lastIndexOf('\n', n.s - 1) + 1; return /^ */.exec(src.slice(a))[0].length; };
    return go(ast);
  }
  /** What stands in a field, in words where there are words for it. */
  function pretty(s) {
    const t = String(s || '').trim(); let m = /^(!?)\s*(\w+)\(\)$/.exec(t); if (m && SENSE[m[2]]) return (m[1] ? 'not ' : '') + SENSE[m[2]];
    m = /^(!?)\s*onColor\(\s*['"](\w+)['"]\s*\)$/.exec(t); if (m) return (m[1] ? 'not ' : '') + 'on ' + m[2];
    m = /^(['"])([^'"\\]*)\1$/.exec(t); return m ? (m[2] || ' ') : t;
  }
  return { CALLS, SENSE, TOOLS, GROUP, toJS, fromJS, pretty, count, each, names };
})();
if (typeof module !== 'undefined') module.exports = Blocks;
