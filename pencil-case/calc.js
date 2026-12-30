'use strict';
/* The calculator: big keys, formulas like in a book, exact answers, and a list of what you worked out. */
(function (P) {
const { h, btn, copy, seg, mathField, key, KEYS, M, work, answer, pretty } = P;
const ONE = ['2nd', 'sin', 'cos', 'tan', 'pi', 'sq', 'pow', 'root', 'lb', 'rb', 'log', 'ln', 'fact', 'pc', 'e'], TWO = ['2nd', 'asin', 'acos', 'atan', 'abs', 'cube', 'nrt', 'cbrt', 'inv', 'ten', 'logb', 'exp', 'ncr', 'npr', 'mod'];
const MAIN = ['7', '8', '9', 'del', 'ac', '4', '5', '6', 'mul', 'div', '1', '2', '3', 'add', 'sub', '0', 'dot', 'frac', 'ans', 'go'];
Object.assign(KEYS, { '2nd': ['2nd', null, 'more functions'], ac: ['AC', null, 'clear'], ans: ['Ans', 'Ans', 'last answer'], go: ['=', null, 'equals'] });
const asText = v => v.e ? v.e.text() : String(v.x).replace('e', 'E'), line = a => a.map(([r, t], i) => (i ? ' ' : '') + r + ' ' + t).join('');
P.MODEL.hist = { f: '', a: '' };
P.tool({
  id: 'calc', ic: '🧮', name: 'Calculator', line: 'With fractions, roots and everything you worked out before', words: 'scientific calculator sin cos tan log ln root power fraction pi plus minus times divide exact', group: 'math', focus: true, share: false,
  def: { t: '', deg: true, ans: '', hist: [], done: false }, eg: [{ t: '(sqrt(50)+√(2))/(3)', done: false }, { t: 'sin(60)^2+cos(60)^2', done: false, deg: true }, { t: '(3)/(4)+(5)/(6)', done: false }],
  ask(q) { if (!/[-+*/^×÷√%!(]|sqrt|sin|cos|tan|log|ln/i.test(q) || /[=<>]/.test(q)) return null; const v = work(q, { deg: true }), a = answer(v, q); return { show: M(q + ' ' + a[0][0] + ' ' + a[0][1]), go: { t: q, done: false, deg: true } }; },
  open(box, s, save) {
    let two = false; const out = h('div', { class: 'ans', role: 'status' }), hist = h('div', { class: 'hist' }), fk = h('div', { class: 'kg fk' }), why = h('div'), env = () => { const e = { deg: s.deg }; if (s.ans) try { e.ans = work(s.ans, {}); } catch (x) { } return e; };
    const f = mathField({ value: s.t, label: 'Formula', ph: 'Type or tap', pad: false, cross: true, on(v) { s.t = v; s.done = false; peek(); save(); }, enter: go });
    f.input.addEventListener('keydown', e => { if (s.done && e.key.length === 1 && !e.ctrlKey && !e.metaKey) { s.done = false; f.value = /[-+*/^!%]/.test(e.key) ? 'Ans' : ''; } }, true);      // the same with a real keyboard
    const calc = () => { const v = work(s.t, env()); return { v, a: answer(v, s.t) }; };
    function peek() { why.replaceChildren(); out.className = 'ans'; out.replaceChildren(); if (s.t.trim()) try { out.append(...calc().a.slice(0, 1).map(([r, t]) => M(r + ' ' + t))); } catch (e) { } }
    function done(r) { out.className = 'ans done'; out.replaceChildren(...r.a.map(([q, t]) => M(q + ' ' + t))); if (P.order) { const st = P.order(r.v.ast, env()); if (st.length > 1) why.replaceChildren(h('details', { class: 'panel' }, h('summary', {}, 'Show it step by step'), P.steps(st))); } }
    function go() { let r; try { r = calc(); } catch (e) { out.className = 'ans'; out.replaceChildren(P.oops(e)); if (e.at >= 0) f.fail(e.at); return; } const a = line(r.a); if (!s.hist[0] || s.hist[0].f !== s.t || s.hist[0].a !== a) s.hist.unshift({ f: s.t, a }); s.hist.length = Math.min(s.hist.length, 60); s.ans = asText(r.v); s.done = true; save(); done(r); past(); GS.say(P.sayText(s.t) + ' ' + P.sayText(a)); GS.result('pencil-case-calc', s.hist.length); }
    function press(id) {
      GS.buzz(6); if (id === 'go') return go(); if (id === '2nd') { two = !two; return funs(); } if (id === 'ac') { f.value = ''; s.t = ''; s.done = false; peek(); save(); return; }
      if (s.done && !['left', 'right', 'del'].includes(id)) { s.done = false; f.value = /^(mul|div|add|sub|sq|cube|pow|inv|fact|pc|ten|ncr|npr|mod|frac)$/.test(id) ? 'Ans' : ''; }      // go on with the answer, or start fresh
      if (!P.touch.matches) f.focus(); const a = KEYS[id][1]; if (typeof a === 'string') f.put(a); else a(f); if (two && id in KEYS && TWO.includes(id)) { two = false; funs(); }
    }
    const funs = () => fk.replaceChildren(...(two ? TWO : ONE).map(id => key(id, press, 'f' + (id === '2nd' && two ? ' on' : ''))));
    function past() {
      hist.replaceChildren(h('h3', {}, 'Before', s.hist.length ? btn('🗑 Clear', () => { s.hist = []; save(); past(); }) : null), ...(s.hist.length ? s.hist.map(x => h('button', { type: 'button', class: 'h', title: 'Use it again', onclick() { f.value = x.f; s.t = x.f; s.done = false; peek(); save(); scrollTo({ top: 0, behavior: GS.calm() ? 'auto' : 'smooth' }); f.focus(); } }, h('span', { html: pretty(x.f, { cross: true }) }), h('span', { html: pretty(x.a.split(/ (?=[=≈])/)[0]) }))) : [h('p', { class: 'muted sm' }, 'What you work out stays here. Tap a line to use it again.')]));
    }
    box.append(h('div', { class: 'calc' }, h('div', {}, h('div', { class: 'screen' }, f.el, out, h('div', { class: 'sbar' }, seg('Angles in', [['d', 'Deg'], ['r', 'Rad']], s.deg ? 'd' : 'r', v => { s.deg = v === 'd'; s.done = false; peek(); save(); }), h('div', { class: 'end' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move left', onpointerdown: e => e.preventDefault(), onclick: () => { f.focus(); f.move(-1); } }, '◀'), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move right', onpointerdown: e => e.preventDefault(), onclick: () => { f.focus(); f.move(1); } }, '▶'), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Copy the answer', onclick() { try { const t = calc().a; copy(t[0][1]); } catch (e) { GS.toast('There\'s no answer to copy yet.'); } } }, '📋')))), why), h('div', { class: 'pad' }, fk, h('div', { class: 'kg' }, MAIN.map(id => key(id, press, { mul: 'o', div: 'o', add: 'o', sub: 'o', go: 'eq', del: 'o', ac: 'o' }[id] || '')))), hist));
    funs(); past(); if (s.done) try { done(calc()); } catch (e) { peek(); } else peek(); if (!P.touch.matches) f.focus();
  },
});
})(window.PC);
