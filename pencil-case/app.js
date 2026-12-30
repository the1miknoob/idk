'use strict';
/* The page: the list of tools, the search box that also answers, opening a tool by its own link, saving, and the parts many tools share. */
(function (P) {
const $ = s => document.querySelector(s), tools = P.tools = [], byId = P.byId = {}, touch = matchMedia('(pointer: coarse)');
// ✏️ EDIT: the groups on the first page and the color of their blocks
const GROUPS = [['math', 'Math', '#1557ff'], ['science', 'Science', '#0f7a4c'], ['write', 'Grades and writing', '#b4470e'], ['class', 'In class', '#8a2fc4']];
// ✏️ EDIT: things people can try with one tap
const TRY = ['15% of 80', '5 miles in km', 'x^2-5x+6=0', 'sqrt(50)', 'Fe2O3'];

// ---------- builders ----------
/** makes an element: h('button', { class: 'btn', onclick }, 'text', child) */
function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const k in a || {}) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(3).filter(k => k !== null && k !== undefined && k !== false)); return e;
}
const M = (t, c = '') => h('span', { class: c, html: P.pretty(t) }), big = t => h('div', { class: 'big', tabindex: 0, role: 'group', 'aria-label': 'Answer' }, M(t));
const btn = (text, on, c = '', label) => h('button', { type: 'button', class: 'btn mini ' + c, onclick: on, 'aria-label': label }, text);
async function copy(text) { try { await navigator.clipboard.writeText(text); GS.toast('Copied'); } catch (e) { const t = h('textarea', { value: text, style: 'position:fixed;opacity:0' }); document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); GS.toast(ok ? 'Copied' : 'Copying is blocked here. Mark the text and copy it by hand.'); } }
const copyBtn = (get, text = '📋 Copy') => btn(text, () => copy(typeof get === 'function' ? get() : get));
/** a row of keys where one is chosen */
function seg(label, opts, v, on) { const box = h('div', { class: 'seg', role: 'group', 'aria-label': label }); opts.forEach(([id, t]) => box.append(h('button', { type: 'button', class: id === v ? 'on' : '', 'aria-pressed': String(id === v), onclick(e) { for (const b of box.children) { const me = b === e.currentTarget; b.classList.toggle('on', me); b.setAttribute('aria-pressed', String(me)); } on(id); } }, t))); return box; }
const pick = (label, opts, v, on, hide) => { const s = h('select', { class: 'field', 'aria-label': label, onchange() { on(s.value); } }, opts.map(([id, t]) => h('option', { value: id }, t))); s.value = v; return hide ? s : h('label', { class: 'fl' }, h('span', {}, label), s); };
/** a labelled box to type in, tied to s[key] */
function inp(label, s, key, redo, o = {}) { const i = h('input', { class: 'field', type: 'text', inputmode: o.mode || 'decimal', value: s[key] || '', placeholder: o.ph, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': o.aria, oninput() { s[key] = i.value; redo(i); }, onkeydown(e) { if (e.key === 'Enter') i.blur(); } }); const l = h('label', { class: 'fl' }, label ? h('span', {}, label) : null, o.after ? h('div', { class: 'wu' }, i, o.after) : i); l.input = i; return l; }
/** a sentence with `formulas` inside */
const rich = t => String(t).split('`').map((x, i) => i % 2 ? M(x) : x);
/** steps: each one is [sentence, formula, formula…] */
const steps = list => h('ol', { class: 'steps' }, list.map(([say, ...f]) => h('li', {}, h('p', {}, rich(say)), f.map(t => h('div', { class: 'ml' }, M(t))))));
const oops = e => { if (!(e instanceof P.Oops)) console.warn(e); return h('p', { class: 'err' }, e instanceof P.Oops ? e.say : 'I can\'t work with this. Check what you typed.'); };
/** runs fn and shows what it gives, or the friendly sentence when something is wrong with the input */
function show(box, fn) { let r; try { r = fn(); } catch (e) { r = oops(e); } box.replaceChildren(...[r].flat(3).filter(Boolean)); reach(box); }
/** parts that can be pushed sideways can also be reached with the Tab key */
const reach = box => requestAnimationFrame(() => { for (const e of box.querySelectorAll('.big, .bigm, .ml, .eqc, .scroll')) if (e.scrollWidth > e.clientWidth + 1) e.tabIndex = 0; });
/** a number somebody typed: 3.5, 3,5, 1/2 or 2*7. null when the box is empty */
const num = (t, name) => { t = String(t === undefined || t === null ? '' : t).trim(); if (!t) return null; try { return P.work(t, { deg: true }); } catch (e) { throw new P.Oops((name ? name + ': ' : '') + e.say, e.at); } };
const S = (x, d = 10) => P.fmt(x, d);

// ---------- a box for formulas ----------
const RELS = /[=<>≤≥;]/g;
/** the picture of what's typed so far, with the caret in it. Also works for equations (x^2 = 4). */
function live(text, caret, sel, err, cross) {
  let html = '', from = 0; const add = (t, s) => { const p = P.parse(t), here = caret >= s && caret <= s + t.length; html += P.draw(p, { caret: here ? caret - s : -9, off: s, cross, sel: sel && [sel[0] - s, sel[1] - s], err: err === undefined ? -9 : err - s, quiet: !here }); };
  for (const m of text.matchAll(RELS)) { add(text.slice(from, m.index), from); html += `<i class="l rel" data-s="${m.index}" data-e="${m.index + 1}">${P.esc(m[0])}</i>`; from = m.index + 1; } add(text.slice(from), from); return html;
}
/** places where the caret may stand: never inside of “sqrt(” */
function stops(src) { const s = new Set([0, src.length]), tk = P.lex(src); tk.forEach((t, i) => { const f = tk[i - 1]; if (t.k === 'num') for (let j = t.s; j <= t.e; j++) s.add(j); else { if (!(t.k === '(' && f && f.k === 'fn')) s.add(t.s); if (!(t.k === 'fn' && tk[i + 1] && tk[i + 1].k === '(')) s.add(t.e); } }); return [...s].sort((a, b) => a - b); }
function mathField({ value = '', label, on, enter, ph = '', pad = true, cross }) {
  const view = h('div', { class: 'mv live', 'aria-hidden': 'true' }), input = h('input', { class: 'ghost', type: 'text', 'aria-label': label, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' }), el = h('div', { class: 'mf' }, view, input), past = []; let err, last = '';
  if (touch.matches) input.inputMode = 'none';                                            // our own keys come instead of the phone's keyboard
  const f = {
    el, input, get value() { return input.value; }, set value(v) { input.value = v; input.setSelectionRange(v.length, v.length); last = v; err = undefined; draw(); },
    fail(at) { err = at; draw(); }, focus() { input.focus({ preventScroll: true }); },
    /** types something; a | in it says where the caret goes */
    put(t) { const [a, b] = [input.selectionStart, input.selectionEnd], v = input.value, k = t.indexOf('|'); t = t.replace('|', ''); set(v.slice(0, a) + t + v.slice(b), a + (k < 0 ? t.length : k)); },
    frac() { const c = input.selectionStart, v = input.value; let s = c, d = 0; if (/[\d.]/.test(v[s - 1])) while (/[\d.,]/.test(v[s - 1])) s--; else if (v[s - 1] === ')') { do { s--; if (v[s] === ')') d++; if (v[s] === '(') d--; } while (s > 0 && d); while (/[a-z]/i.test(v[s - 1])) s--; } else if (/[a-zπ]/i.test(v[s - 1])) s--; const top = v.slice(s, c), own = /^\((.*)\)$/.test(top) && !d; if (s < c) set(v.slice(0, s) + (own ? top : '(' + top + ')') + '/()' + v.slice(c), s + top.length + (own ? 2 : 4)); else f.put('(|)/()'); },
    back() { const [a, b] = [input.selectionStart, input.selectionEnd], v = input.value; if (a !== b) return set(v.slice(0, a) + v.slice(b), a); if (!a) return; const p = stops(v).filter(x => x < a).pop() || 0, pair = v[a - 1] === '(' && v[a] === ')'; set(v.slice(0, p) + v.slice(a + (pair ? 1 : 0)), p); },
    move(d) { const c = input.selectionStart, s = stops(input.value), n = d > 0 ? s.find(x => x > c) : s.filter(x => x < c).pop(); if (n !== undefined) { input.setSelectionRange(n, n); draw(); } },
    close() { const c = input.selectionStart; if (input.value[c] === ')') f.move(1); else f.put(')'); }, open() { const r = input.value.slice(input.selectionStart); f.put(!r || /^[),]/.test(r) ? '(|)' : '('); },
  };
  function set(v, c) { past.push([input.value, input.selectionStart]); if (past.length > 80) past.shift(); input.value = v.slice(0, 600); input.setSelectionRange(c, c); changed(); }
  function changed() { err = undefined; last = input.value; draw(); if (on) on(input.value); }
  function draw() {
    const v = input.value, a = input.selectionStart, b = input.selectionEnd; view.innerHTML = v ? '<div>' + live(v, a, a !== b && [a, b], err, cross) + '</div>' : '<div><b class="ct"></b><span class="ph">' + P.esc(ph) + '</span></div>';
    const ct = view.querySelector('.ct'); if (ct) { const r = ct.getBoundingClientRect(), w = view.getBoundingClientRect(); if (r.right > w.right - 14) view.scrollLeft += r.right - w.right + 40; else if (r.left < w.left + 10) view.scrollLeft -= w.left - r.left + 40; }
  }
  const near = (x, y, ok) => { let best = null, d0 = 1e9; for (const l of view.querySelectorAll('.l')) { const r = l.getBoundingClientRect(), s = +l.dataset.s, e = +l.dataset.e; if (ok && !ok(r)) continue; const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = dx + dy * 2 + (r.width ? 0 : 3); if (d < d0) { d0 = d; best = r.width ? s + Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * (e - s)) : e; } } if (best === null) return null; return stops(input.value).reduce((p, q) => Math.abs(q - best) < Math.abs(p - best) ? q : p); };
  let down = null; el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') e.preventDefault(); });
  el.addEventListener('click', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9) return; const p = near(e.clientX, e.clientY); f.focus(); if (p !== null) input.setSelectionRange(p, p); if (e.detail === 3) input.select(); draw(); });
  input.addEventListener('input', () => { past.push([last, last.length]); changed(); }); for (const t of ['keyup', 'focus', 'select']) input.addEventListener(t, draw);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); if (enter) enter(); return; } const cmd = e.ctrlKey || e.metaKey;
    if (cmd && e.key.toLowerCase() === 'z') { e.preventDefault(); const p = past.pop(); if (p) { input.value = p[0]; input.setSelectionRange(p[1], p[1]); changed(); } return; } if (cmd || e.altKey) return;
    if (e.key === 'Backspace') { e.preventDefault(); f.back(); } else if (!e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); f.move(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const c = view.querySelector('.ct'), r = c && c.getBoundingClientRect(), up = e.key === 'ArrowUp', p = r && near(r.left, up ? r.top - 4 : r.bottom + 4, q => up ? (q.top + q.bottom) / 2 < r.top + 2 : (q.top + q.bottom) / 2 > r.bottom - 2); e.preventDefault(); if (p !== null && p !== undefined) { input.setSelectionRange(p, p); draw(); } }
  });
  if (pad) input.addEventListener('focus', () => { if (touch.matches) P.dock(f); }); f.value = value; return f;
}

// ---------- keys for formulas, used by the calculator and by the little keyboard under other formula boxes ----------
const RS = '<svg class="rs" viewBox="0 0 14 20" aria-hidden="true"><path d="M.5 12.5 3 11l3.4 8L10 1.2h4"/></svg>';
const KEYS = P.KEYS = {
  sin: ['sin', 'sin(|)', 'sine'], cos: ['cos', 'cos(|)', 'cosine'], tan: ['tan', 'tan(|)', 'tangent'], asin: ['sin<sup>−1</sup>', 'asin(|)', 'inverse sine'], acos: ['cos<sup>−1</sup>', 'acos(|)', 'inverse cosine'], atan: ['tan<sup>−1</sup>', 'atan(|)', 'inverse tangent'],
  sq: ['x<sup>2</sup>', '^2', 'squared'], cube: ['x<sup>3</sup>', '^3', 'cubed'], pow: ['x<sup>y</sup>', '^(|)', 'to the power of'], inv: ['x<sup>−1</sup>', '^(-1)', 'one divided by it'], root: [RS, 'sqrt(|)', 'square root'], cbrt: ['<sup>3</sup>' + RS, 'cbrt(|)', 'cube root'], nrt: ['<sup>n</sup>' + RS, 'root(|,)', 'any root'],
  log: ['log', 'log(|)', 'log, base 10'], ln: ['ln', 'ln(|)', 'natural log'], logb: ['log<sub>a</sub>', 'log_(|)()', 'log with any base'], exp: ['e<sup>x</sup>', 'e^(|)', 'e to the power of'], ten: ['×10<sup>x</sup>', '*10^(|)', 'times ten to the power of'], fact: ['n!', '!', 'factorial'], pc: ['%', '%', 'percent'], abs: ['|x|', 'abs(|)', 'absolute value'],
  pi: ['π', 'π', 'pi'], e: ['e', 'e', 'the number e'], ncr: ['nCr', ' nCr ', 'n choose r'], npr: ['nPr', ' nPr ', 'permutations'], mod: ['mod', ' mod ', 'remainder'], lb: ['(', f => f.open(), 'open bracket'], rb: [')', f => f.close(), 'close bracket'], frac: ['<span class="fr"><span class="nu">a</span><span class="de">b</span></span>', f => f.frac(), 'fraction'],
  mul: ['×', '*', 'times'], div: ['÷', '÷', 'divided by'], add: ['+', '+', 'plus'], sub: ['−', '-', 'minus'], dot: ['.', '.', 'point'], del: ['⌫', f => f.back(), 'delete'], left: ['◀', f => f.move(-1), 'move left'], right: ['▶', f => f.move(1), 'move right'], eq: ['=', '=', 'equals'], lt: ['&lt;', '<', 'less than'], gt: ['&gt;', '>', 'greater than'], comma: [',', ',', 'comma'], x: ['<i class="v">x</i>', 'x', 'x'], y: ['<i class="v">y</i>', 'y', 'y'],
};
for (const c of '0123456789abckmnz') KEYS[c] = KEYS[c] || [/\d/.test(c) ? c : `<i class="v">${c}</i>`, c, c];
const key = (id, press, c = '') => h('button', { type: 'button', class: 'k mv0 ' + c, 'data-k': id, 'aria-label': KEYS[id][2], html: '<span class="m">' + KEYS[id][0] + '</span>', onpointerdown(e) { e.preventDefault(); }, onclick: () => press(id) });
const DOCK = [['x', '7', '8', '9', 'frac', 'lb', 'rb', 'y', '4', '5', '6', 'mul', 'pow', 'sq', 'eq', '1', '2', '3', 'sub', 'root', 'pi', 'more', '0', 'dot', 'del', 'add', 'left', 'right'], ['a', 'b', 'c', 'k', 'm', 'n', 'z', 'sin', 'cos', 'tan', 'ln', 'log', 'exp', 'abs', 'asin', 'acos', 'atan', 'cbrt', 'nrt', 'lt', 'gt', 'more', 'e', 'comma', 'del', 'fact', 'left', 'right']];
let dock = null, dockF = null, page = 0;
P.dock = f => { dockF = f; if (!dock) { dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Keys for formulas' }); document.body.append(dock); } if (!dock.childElementCount) fill(); dock.hidden = false; document.body.classList.add('docked'); const r = f.el.getBoundingClientRect(), top = innerHeight - dock.offsetHeight; if (r.bottom > top - 8) scrollBy({ top: r.bottom - top + 60, behavior: GS.calm() ? 'auto' : 'smooth' }); };
function fill() { dock.replaceChildren(...DOCK[page].map(id => id === 'more' ? h('button', { type: 'button', class: 'k f', 'aria-label': page ? 'back to numbers' : 'more keys', onpointerdown: e => e.preventDefault(), onclick() { page = 1 - page; fill(); } }, page ? '123' : 'abc') : key(id, k => { const a = KEYS[k][1]; dockF.focus(); if (typeof a === 'string') dockF.put(a); else a(dockF); GS.buzz(6); }, /^(\d|dot)$/.test(id) ? '' : 'f'))); }
const undock = () => { if (dock && !dock.hidden) { dock.hidden = true; document.body.classList.remove('docked'); } };
document.addEventListener('pointerdown', e => { if (dock && !dock.hidden && !e.target.closest('.dock, .mf')) { undock(); if (document.activeElement && document.activeElement.classList.contains('ghost')) document.activeElement.blur(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') undock(); });
/** the key next to a formula box for people with a mouse: opens the same keys */
const padBtn = f => btn('⌨', () => { if (dock && !dock.hidden) undock(); else { f.focus(); P.dock(f); } }, 'pb', 'Show keys for formulas');

// ---------- saving: only what has the right shape comes back, everything else is ignored ----------
function clean(d, g, m) {
  if (Array.isArray(d)) return Array.isArray(g) ? g.slice(0, 300).filter(x => m === undefined || x !== null && typeof x === typeof m && Array.isArray(x) === Array.isArray(m)).map(x => m === undefined ? (typeof x === 'string' ? x.slice(0, 500) : typeof x === 'number' && Number.isFinite(x) ? x : '') : clean(m, x)) : d.map(x => typeof x === 'object' ? clean(x, x) : x);
  if (d && typeof d === 'object') { const o = {}, ok = g && typeof g === 'object' && !Array.isArray(g); if (m !== undefined && typeof m !== 'object') { if (!ok) return { ...d }; for (const k of Object.keys(g).slice(0, 400)) if (/^[\wα-ωΑ-Ω.-]{1,40}$/.test(k) && k !== '__proto__' && typeof g[k] === typeof m) o[k] = clean(m, g[k]); return o; } for (const k in d) o[k] = clean(d[k], ok ? g[k] : undefined, MODEL[k]); return o; }
  if (typeof d === 'string') return typeof g === 'string' ? g.slice(0, 60000) : d; if (typeof d === 'number') return Number.isFinite(g) ? g : d; return typeof g === typeof d ? g : d;
}
/** what the entries of lists look like, by the name of the list */
const MODEL = P.MODEL = {};
const load = (id, got) => clean(byId[id].def || {}, got === undefined ? GS.store.get('pencil-case-' + id, null) : got);

// ---------- the list and the search ----------
P.tool = t => { tools.push(t); byId[t.id] = t; };
const card = t => { const c = GROUPS.find(g => g[0] === t.group); return h('a', { class: 'tl', href: '#' + t.id, 'data-id': t.id, style: '--c:' + c[2] }, h('span', { class: 'ti' + (t.tx ? ' tx' : ''), 'aria-hidden': 'true' }, t.ic), h('span', {}, h('b', {}, t.name), h('small', {}, t.line))); };
const box = $('#tool'), find = $('#find'), low = s => s.toLowerCase();
function list() {
  const q = low(find.value.trim()).split(/\s+/).filter(Boolean), hit = t => q.every(w => (' ' + low([t.name, t.id, t.words, t.line].join(' '))).includes(' ' + w)), out = [], now = box.hidden ? '' : box.dataset.id;
  const seen = GS.store.get('pencil-case-seen', []), last = Array.isArray(seen) ? seen.filter(id => byId[id]).slice(0, 4) : []; if (!q.length && box.hidden && last.length > 1) out.push(['Used lately', last.map(id => byId[id])]);
  for (const [g, name] of GROUPS) { const l = tools.filter(t => t.group === g && (!q.length || hit(t))); if (l.length) out.push([name, l]); }
  $('#list').replaceChildren(...out.flatMap(([n, l]) => [h('h2', {}, n), h('div', { class: 'tls' }, l.map(t => { const a = card(t); if (t.id === now) { a.classList.add('on'); a.setAttribute('aria-current', 'page'); } return a; }))]), ...(q.length || !box.hidden ? [] : [h('p', { class: 'muted more' }, 'More for school: ', h('a', { href: '../study/' }, 'Study Buddy'), ' (topics and cards), ', h('a', { href: '../typing-test/' }, 'Typing Test'), ', ', h('a', { href: '../spin-wheel/' }, 'Spin the Wheel'), '.')])); return out.length ? out[0][1][0] : null;
}
let ans = null;
function ask() {
  const q = find.value.trim(), first = list(); ans = null; if (q) for (const t of [...tools].sort((a, b) => (b.first || 0) - (a.first || 0))) { if (!t.ask) continue; try { const r = t.ask(q); if (r) { ans = { ...r, t }; break; } } catch (e) { if (!(e instanceof P.Oops)) console.warn(e); } }
  $('#quick').replaceChildren(...(ans ? [h('a', { class: 'qa', href: '#' + ans.t.id, onclick(e) { e.preventDefault(); goAns(); } }, card(ans.t).firstChild, h('div', {}, h('div', { class: 'big' }, ans.show), h('small', {}, ans.say || 'Open in ' + ans.t.name)), h('span', { 'aria-hidden': 'true' }, '→'))] : q && !first ? [h('p', { class: 'muted none' }, 'Nothing found. Try “triangle”, “percent”, “H2O” or “3*(4+5)”.')] : []));
  const ic = $('#quick .ti'); if (ic) ic.style.setProperty('--c', GROUPS.find(g => g[0] === ans.t.group)[2]); return first;
}
const goAns = () => { const a = ans; find.value = ''; P.go(a.t.id, a.go); };
find.addEventListener('input', ask); find.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = ask(); if (ans) goAns(); else if (f) { find.value = ''; P.go(f.id); } } if (e.key === 'Escape') { find.value = ''; ask(); } });
document.addEventListener('keydown', e => { if ((e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && find.offsetParent) { e.preventDefault(); find.focus(); } });

// ---------- opening a tool ----------
let state = null, live0 = null;
const save = () => { if (state) GS.store.set('pencil-case-' + box.dataset.id, state); };
/** opens a tool; put says what should be filled in */
P.go = (id, put) => { if (put) { const s = load(id); GS.store.set('pencil-case-' + id, clean(byId[id].def || {}, { ...s, ...put })); } if (location.hash === '#' + id) route(); else location.hash = id; };
async function route() {
  const [id, pack] = decodeURIComponent(location.hash.slice(1)).split('~'), t = Object.prototype.hasOwnProperty.call(byId, id) ? byId[id] : null; undock(); if (live0) { live0(); live0 = null; }
  if (pack && t) { let got = null; try { got = await GS.unpack(pack); } catch (e) { } if (got && typeof got === 'object') { GS.store.set('pencil-case-' + id, load(id, got)); } else GS.toast('This link is broken, so I opened the empty tool.'); history.replaceState(null, '', '#' + id); }
  $('#pc').classList.toggle('open', !!t); document.body.classList.toggle('in-tool', !!t); box.hidden = !t; box.dataset.id = t ? id : ''; document.title = (t ? t.name + ' · ' : '') + 'Pencil Case · Mishmash'; state = null; box.replaceChildren();
  if (t) { const seen = GS.store.get('pencil-case-seen', []); GS.store.set('pencil-case-seen', [id, ...(Array.isArray(seen) ? seen : []).filter(x => x !== id && byId[x])].slice(0, 6)); const used = GS.store.get('pencil-case-used', []); if (!Array.isArray(used) || !used.includes(id)) GS.store.set('pencil-case-used', [...(Array.isArray(used) ? used : []), id].slice(-60)); build(t); scrollTo(0, 0); const a = $('#list .on'); if (a) a.scrollIntoView({ block: 'nearest' }); scrollTo(0, 0); } ask();
}
function build(t, keep) {
  state = keep || load(t.id); let eg = 0; const body = h('div', { class: 't-body' }), title = h('h2', { tabindex: -1 }, t.name), ex = [].concat(t.eg || []), acts = h('div', { class: 't-act' });
  if (ex.length) acts.append(h('button', { type: 'button', class: 'btn mini', onclick() { const e = ex[eg++ % ex.length]; state = clean(t.def || {}, { ...state, ...e }); save(); again(); GS.say('Example filled in'); } }, '💡 Example'));
  if (t.share !== false) acts.append(h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Copy a link with what you typed', title: 'Copy a link with what you typed', async onclick() { save(); GS.copyLink(location.origin + location.pathname + '#' + t.id + '~' + await GS.pack(state)); } }, '🔗'));
  box.replaceChildren(h('div', { class: 't-head' }, h('a', { class: 'icon-btn t-back', href: '#', 'aria-label': 'All tools', style: 'display:grid;place-items:center' }, '←'), h('div', {}, title), acts), h('p', { class: 't-line' }, t.line), body);
  const again = () => { if (live0) { live0(); live0 = null; } body.replaceChildren(); start(); }, start = () => { live0 = t.open(body, state, save, again) || null; }; start(); if (!t.focus || touch.matches) title.focus({ preventScroll: true }); P.now = { t, state, again };
}
addEventListener('hashchange', route); GS.leaving(() => save());
P.start = () => { $('#try').replaceChildren(h('span', {}, 'Try:'), ...TRY.map(t => h('button', { type: 'button', onclick() { find.value = t; ask(); } }, t))); route(); };
Object.assign(P, { h, M, big, btn, copy, copyBtn, rich, seg, pick, inp, steps, oops, show, num, S, mathField, key, padBtn, live, stops, touch });
})(window.PC);
