'use strict';
// The page around the tools: your list, saving, sharing, results, the row of tools, the big view.
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const lines = t => String(t).split('\n').map(s => s.trim()).filter(Boolean), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isHex = c => /^#[0-9a-f]{6}$/i.test(c), wait = ms => new Promise(r => setTimeout(r, ms)), plural = (n, one, many = one + 's') => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const ink = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150 ? '#10162b' : '#fff'; };   // (dark letters on light colors)
const LOOKS = {   // ✏️ EDIT: the looks (name, colors of the parts)
  blocks: ['Blocks', ['#dc2a4b', '#ffc21a', '#14854c', '#1766dc', '#d1540c', '#7446dc', '#a9d42f', '#c9357f', '#0b8280', '#2b3d9c']],
  candy: ['Candy', ['#ff9eb5', '#ffe08a', '#9be3b0', '#9cc9ff', '#ffbe94', '#cdb2ff', '#dcf08f', '#ffb0e0']],
  ocean: ['Ocean', ['#0b4f8a', '#3fc3d4', '#0a7a80', '#a5e6ee', '#1766dc', '#123a6b', '#7fdcbf']],
  sunset: ['Sunset', ['#ffb02e', '#cf4420', '#8a2a6b', '#ff9a70', '#5a2a82', '#ffd97a', '#c2334d']],
  forest: ['Forest', ['#1f6b3a', '#b4d254', '#7a4a2a', '#2f7d3e', '#e6b95c', '#2c4a2e', '#b05f28']],
  night: ['Night', ['#1b2145', '#4a3a98', '#22577a', '#6b329c', '#14323f', '#8a2a6b', '#2a3a9c']],
  chalk: ['Chalk', ['#10162b', '#f4f6fb', '#9aa3bb']],
  clear: ['Easy to tell', ['#0b5f98', '#f0a500', '#08704f', '#e39ac4', '#62b8ec', '#b8470a', '#f0e14a', '#3a3a3a']],
};
const START = 'Pizza\nTacos\nPasta\nSushi\nBurgers\nSalad';

// ---------- What's saved (survives anything broken) ----------
const cleanParts = p => { const out = {}; for (const [t, x] of Object.entries(obj(p)).slice(0, 500)) { const v = obj(x), a = {}; if (Number.isInteger(v.w) && v.w >= 0 && v.w <= 99 && v.w !== 1) a.w = v.w; if (isHex(v.c)) a.c = v.c; if (typeof v.to === 'string' && v.to) a.to = v.to.slice(0, 40); if (typeof v.pic === 'string') a.pic = v.pic; if (Object.keys(a).length) out[t] = a; } return out; };
const cleanWheel = v => ({ text: typeof v.text === 'string' ? v.text : '', parts: cleanParts(v.parts), out: (Array.isArray(v.out) ? v.out : []).filter(t => typeof t === 'string') });
const cleanMore = m => (Array.isArray(m) ? m : []).slice(0, 3).map(w => cleanWheel(obj(w))), cleanLinked = s => (Array.isArray(s) ? s : []).map(obj).filter(w => typeof w.n === 'string' && w.n && typeof w.text === 'string').slice(0, 12).map(w => ({ n: w.n.slice(0, 40), text: w.text, parts: cleanParts(w.parts) }));
let state = { secs: 5, history: [], after: 'keep', look: 'blocks', snd: 'click', ...obj(GS.store.get('wheel', { text: START })) };
Object.assign(state, cleanWheel(state), { more: cleanMore(state.more), s: cleanLinked(state.s), used: obj(state.used), name: typeof state.name === 'string' ? state.name : '' });
state.history = (Array.isArray(state.history) ? state.history : []).filter(h => h && isHex(h.color) && typeof h.pick === 'string'); if (!own(LOOKS, state.look)) state.look = 'blocks'; if (!['keep', 'take', 'last'].includes(state.after)) state.after = 'keep'; if (![3, 5, 8].includes(state.secs)) state.secs = 5;
const save = () => GS.store.set('wheel', state);
const opts = { ...obj(GS.store.get('wheel-tools', {})) };   // (the settings of all the other tools)
const filled = new Set(), opt = (id, start) => { if (!filled.has(id)) { filled.add(id); opts[id] = { ...start, ...obj(opts[id]) }; } return opts[id]; }, saveOpts = () => GS.store.set('wheel-tools', opts);
let pics = obj(GS.store.get('wheel-pics', {}));

let spinning = false, onWheel = null, sel = 0, visit = null, trail = [], rowsOn = false;   // sel = the wheel whose list you see, visit = a wheel that another one led to
const part = (w, t) => own(w.parts, t) ? w.parts[t] : {}, wheelData = i => i ? state.more[i - 1] : visit || state, edited = () => sel ? state.more[sel - 1] : state;
// The parts that are on a wheel right now: text, chance, color, next wheel, picture
function live(w) {
  const all = lines(w.text), n = all.length, pal = LOOKS[state.look][1], gone = {}; (w.out || []).forEach(t => gone['$' + t] = (gone['$' + t] || 0) + 1);
  return all.map((t, i) => { const p = part(w, t); return { t, w: p.w === undefined ? 1 : p.w, c: p.c || pal[(i + (n > 1 && n % pal.length === 1 && i === n - 1 ? 1 : 0)) % pal.length], to: p.to, pic: p.pic }; }).filter(p => p.w > 0 && !(gone['$' + p.t] > 0 && gone['$' + p.t]--));   // (the last part never gets the color of the first one next to it)
}
const options = () => onWheel || live(wheelData(0)).map(p => p.t);
// The list for the tools that work with names: everybody who's on the list, the second "Mia" becomes "Mia (2)"
const people = () => { const seen = {}; return live(state).map(p => { const k = '$' + p.t, n = seen[k] = (seen[k] || 0) + 1; return { ...p, t: n > 1 ? `${p.t} (${n})` : p.t }; }); };

// ---------- Ready wheels and saved wheels ----------
function ready(name) {
  for (const l of Object.values(READY)) if (own(l, name)) { const v = l[name], a = Array.isArray(v) ? { list: v } : v, parts = {}; a.list.forEach((t, i) => { const p = {}; if (a.colors) p.c = a.colors[i]; if (a.to && a.to[t]) p.to = a.to[t]; if (Object.keys(p).length) parts[t] = p; }); return { text: a.list.join('\n'), parts, more: (a.more || []).map(m => ({ text: m.join('\n'), parts: {}, out: [] })) }; }
  return null;
}
const mine = () => { const l = GS.store.get('wheel-lists', []); return (Array.isArray(l) ? l : []).filter(w => w && typeof w.name === 'string' && typeof w.text === 'string'); };
const findWheel = name => state.s.find(w => w.n === name) || mine().find(w => w.name === name) || ready(name);
const take = () => JSON.parse(JSON.stringify({ text: state.text, parts: state.parts, more: state.more, out: state.out, s: state.s, name: state.name, after: state.after, look: state.look }));
const same = (a, b) => { const k = v => JSON.stringify([v.text, cleanParts(v.parts), cleanMore(v.more).map(m => [m.text, m.parts])]); return k(a) === k(b); };
const known = () => (!state.text.trim() && !state.more.length) || same(state, { text: START }) || Object.values(READY).some(l => Object.keys(l).some(n => same(state, ready(n)))) || mine().some(w => same(state, w));
function put(v) { Object.assign(state, { ...cleanWheel(v), more: cleanMore(v.more), s: cleanLinked(v.s), name: v.name || '' }, v.after ? { after: v.after } : {}, own(LOOKS, v.look || '') ? { look: v.look } : {}); if (v.out) state.out = [...v.out]; sel = 0; visit = null; trail = []; save(); renderAll(); }
// Puts another list on the wheel. If yours isn't saved anywhere, you can get it back
function use(v) {
  if (spinning) return; const was = take(), lost = !known();
  if (sel && !(v.more || []).length) { Object.assign(state.more[sel - 1], cleanWheel(v)); save(); renderAll(); } else { if (same(state, v)) return; put(v); }
  if (lost) SiteJump.undo('List changed', () => { if (!spinning) put(was); });
}
function drawMine() {
  const list = mine(); $('mine-wrap').hidden = !list.length;
  $('mine').replaceChildren(...list.map((w, i) => {
    const a = el('button', { textContent: w.name, onclick: () => use(w) }), x = el('button', { textContent: '✕' }); x.setAttribute('aria-label', 'Delete ' + w.name);
    x.onclick = () => { const was = mine(); GS.store.set('wheel-lists', was.filter((_, k) => k !== i)); drawMine(); SiteJump.undo(`Deleted ${w.name}`, () => { GS.store.set('wheel-lists', was); drawMine(); }); }; return el('span', {}, a, x);
  }));
}

// ---------- Links ----------
const slim = w => { const all = lines(w.text), p = {}; all.forEach((t, i) => { const { w: k, c, to } = part(w, t); if ((k !== undefined || c || to) && all.indexOf(t) === i) p[i] = { w: k, c, to }; }); return Object.keys(p).length ? { t: all.join('\n'), p } : { t: all.join('\n') }; };
const tidy = t => String(t).split('\n').map(s => s.replace(/\s+/g, ' ').trim().slice(0, 120)).filter(Boolean).slice(0, 500);
const fat = v => { const all = tidy(obj(v).t || ''), parts = {}; for (const [i, a] of Object.entries(obj(obj(v).p))) if (all[i]) parts[all[i]] = a; return { text: all.join('\n'), parts: cleanParts(parts) }; };
function linked(v) { const out = [], seen = new Set(), walk = w => Object.values(cleanParts(w.parts)).forEach(({ to }) => { if (!to || seen.has(to) || out.length > 11) return; seen.add(to); const f = findWheel(to); if (!f || (ready(to) && !state.s.some(s => s.n === to) && !mine().some(m => m.name === to))) return; out.push({ n: to, ...slim(f) }); walk(f); }); [v, ...v.more].forEach(walk); return out; }
function toLink() {
  const a = slim(state), v = { ...a, n: state.name || undefined, m: state.more.length ? state.more.map(slim) : undefined, o: state.after === 'keep' ? undefined : state.after, k: state.look === 'blocks' ? undefined : state.look }, s = linked(state); if (s.length) v.s = s;
  const text = Object.values(v).filter(x => x !== undefined).length === 1 ? 'T' + v.t : 'J' + JSON.stringify(v); return location.href.split(/[?#]/)[0] + '#wheel=' + Short.pack(text);
}
function fromLink(code) {
  const text = Short.unpack(code);   // (new links)
  if (text && text[0] === 'T') { const l = tidy(text.slice(1)); return l.length ? { text: l.join('\n') } : null; }
  if (text && text[0] === 'J') { let v; try { v = obj(JSON.parse(text.slice(1))); } catch (e) { return null; } const w = fat(v); if (!w.text) return null; return { ...w, name: typeof v.n === 'string' ? v.n.slice(0, 40) : '', more: (Array.isArray(v.m) ? v.m : []).slice(0, 3).map(fat), after: ['take', 'last'].includes(v.o) ? v.o : 'keep', look: own(LOOKS, String(v.k)) ? v.k : 'blocks', s: (Array.isArray(v.s) ? v.s : []).slice(0, 12).filter(x => x && typeof x.n === 'string').map(x => ({ n: x.n, ...fat(x) })) }; }
  const v = GS.unpack(code), l = tidy((Array.isArray(v) ? v : []).filter(s => typeof s === 'string').map(s => s.replace(/\s+/g, ' ')).join('\n')); return l.length ? { text: l.join('\n') } : null;   // (links from before December 30, 2026)
}
function takeHash() {
  const m = location.hash.match(/^#wheel=(.+)$/); if (!m) { const id = location.hash.slice(1); if (own(TOOLS, id) && id !== tool) openTool(id); return; }
  history.replaceState(null, '', location.pathname); openTool('wheel'); let c = m[1]; try { c = decodeURIComponent(c); } catch (e) {} const v = fromLink(c); if (!v) return GS.toast('That link is broken, sorry', 2600); sel = 0; use(v);
}

// ---------- Results of every tool ----------
let how = 'list', today = { d: '', t: [] };
function record(pick, color = '#1766dc', by = tool) {
  state.history.unshift({ pick: String(pick).slice(0, 200), color, at: Date.now(), by }); state.history = state.history.slice(0, 100); state.used[by] = (state.used[by] || 0) + 1; save(); renderHistory();
  const d = new Date().toDateString(); if (today.d !== d) today = { d, t: state.history.filter(h => new Date(h.at).toDateString() === d).map(h => h.by || 'wheel') }; today.t.push(by); GS.result('wheel-tools', new Set(today.t).size); GS.result('wheel-' + by, 1);
}
function renderHistory() {
  const h = state.history, box = $('history'); $('res-row').hidden = $('res-how').hidden = !h.length; if (!h.length) return box.replaceChildren(el('li', { className: 'muted', textContent: 'Nothing yet. Give it a try!' }));
  const dot = c => { const i = el('i'); i.style.background = c; return i; };
  if (how === 'list') return box.replaceChildren(...h.map(x => el('li', {}, dot(x.color), el('span', { textContent: x.pick }), el('small', { textContent: new Date(x.at || 0).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }))));
  const n = {}; h.forEach(x => { const k = '$' + x.pick; (n[k] ||= { pick: x.pick, color: x.color, n: 0 }).n++; }); const l = Object.values(n).sort((a, b) => b.n - a.n), top = l[0].n;
  box.replaceChildren(...l.map(x => { const e = el('em'); e.style.cssText = `width:${x.n / top * 100}%;background:${x.color}`; return el('li', { className: 'bar' }, el('span', { textContent: x.pick }), e, el('b', { textContent: x.n })); }));
}
async function copyText(text) { try { await navigator.clipboard.writeText(text); GS.toast('📋 Copied!'); } catch (e) { prompt('Copy this:', text); } }

// ---------- Small parts all tools use ----------
// − 3 + (you can also type the number)
function stepper(host, { v, min = 0, max = 99, name, on }) {
  const box = el('input', { type: 'text', inputMode: 'numeric', value: v, maxLength: String(max).length + (min < 0 ? 1 : 0) }), less = el('button', { type: 'button', textContent: '➖' }), more = el('button', { type: 'button', textContent: '➕' }); box.setAttribute('aria-label', name); less.setAttribute('aria-label', 'Less: ' + name); more.setAttribute('aria-label', 'More: ' + name);
  const set = (x, tell = true) => { v = Math.max(min, Math.min(max, Math.round(x) || 0)); box.value = v; less.disabled = v <= min; more.disabled = v >= max; if (tell) on(v); }; less.onclick = () => set(v - 1); more.onclick = () => set(v + 1); box.onchange = () => set(+box.value); box.onfocus = () => box.select();
  host.classList.add('step'); host.replaceChildren(less, box, more); set(v, false); return { set: x => set(x, false) };
}
// A tray of keys, one of them is on. list = [[value, text], …]
function tray(host, list, get, on) { host.classList.add('seg'); const mark = () => [...host.children].forEach((b, i) => { const y = list[i][0] === get(); b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); }); host.replaceChildren(...list.map(([v, t]) => el('button', { type: 'button', textContent: t, onclick: () => { on(v); mark(); } }))); mark(); return mark; }
// Makes a canvas sharp and gives back its size on the page
function fit(cv) { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, w, h]; }
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function round(x, a, b, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); }

// ---------- The list ----------
function renderList() {
  const w = edited(), all = lines(w.text), on = live(w), n = all.length, wheel = tool === 'wheel'; if ($('options').value !== w.text) $('options').value = w.text; rowsOn = rowsOn && wheel;
  $('count').textContent = plural(n, wheel ? 'choice' : 'name') + (on.length < n ? `, ${on.length} still in` : ''); $('list-h').textContent = wheel ? 'Choices' : 'Names'; $('more').hidden = !wheel; $('more').setAttribute('aria-pressed', rowsOn); $('more').textContent = rowsOn ? '📝 Back to the list' : '🎨 Chances and colors';
  $('options').hidden = rowsOn; $('rows').hidden = !rowsOn; if (rowsOn) renderRows(w);
  const out = $('outs'); out.hidden = !w.out.length; if (w.out.length) out.replaceChildren(el('span', { textContent: 'Taken out (tap to bring back):' }), el('div', { className: 'picks' }, ...w.out.slice(-30).map(t => el('button', { textContent: '↺ ' + t, onclick: () => { if (spinning) return; w.out.splice(w.out.lastIndexOf(t), 1); save(); renderAll(); } })), el('button', { textContent: 'Bring all back', onclick: () => { if (spinning) return; w.out = []; save(); renderAll(); } })));
  $('which').hidden = !wheel || !state.more.length; if (wheel && state.more.length) tray($('which'), state.more.map((_, i) => [i + 1, `Wheel ${i + 2}`]).reduce((a, b) => [...a, b], [[0, 'Wheel 1']]), () => sel, v => { sel = v; renderList(); });
}
function renderRows(w) {
  const all = lines(w.text), sum = live(w).reduce((a, p) => a + p.w, 0) || 1, cols = Object.fromEntries(live({ ...w, out: [], parts: Object.fromEntries(Object.entries(w.parts).map(([k, v]) => [k, { ...v, w: 1 }])) }).map(p => ['$' + p.t, p]));
  const change = (t, v) => { const p = { ...part(w, t), ...v }; for (const k in p) if (p[k] === undefined || p[k] === '' || (k === 'w' && p[k] === 1)) delete p[k]; if (Object.keys(p).length) w.parts[t] = p; else delete w.parts[t]; save(); };
  const pcts = []; $('rows').replaceChildren(...[...new Set(all)].slice(0, 200).map(t => {
    const p = cols['$' + t] || { c: '#8791ad' }, dot = el('button', { className: 'dot', onclick: () => partDialog(w, t, change) }), pct = el('small'), st = el('div'), menu = el('button', { className: 'dots-key', textContent: '⚙', onclick: () => partDialog(w, t, change) }); dot.style.backgroundColor = p.c; if (p.pic && pics[p.pic]) dot.style.backgroundImage = `url(${pics[p.pic]})`; dot.setAttribute('aria-label', 'Color of ' + t); menu.setAttribute('aria-label', 'More about ' + t);
    const show = () => { const now = part(w, t), k = now.w === undefined ? 1 : now.w, all = live(w).reduce((a, q) => a + q.w, 0) || 1; pct.textContent = (k ? (k / all * 100).toFixed(k / all < 0.1 ? 1 : 0) + '%' : 'left out') + (now.to ? ' → ' + now.to : ''); }; pcts.push(show); show();
    stepper(st, { v: part(w, t).w === undefined ? 1 : part(w, t).w, max: 99, name: 'Chance of ' + t, on: v => { change(t, { w: v }); pcts.forEach(f => f()); drawAll(); } }); return el('div', { className: 'part' }, dot, el('div', {}, el('b', { textContent: t }), pct), st, menu);
  }));
}
// One part in detail: color, chance, next wheel, picture
function partDialog(w, t, change) {
  if (spinning) return; const now = () => part(w, t), redo = () => { renderRows(w); drawAll(); fill(); }, dlg = $('part-dlg'); $('part-h').textContent = t;
  function fill() {
    const c = (live(w).find(p => p.t === t) || {}).c, own_ = el('input', { type: 'color', value: c || '#1766dc', oninput: e => { change(t, { c: e.target.value }); drawAll(); }, onchange: redo }); own_.setAttribute('aria-label', 'Any other color');
    $('part-colors').replaceChildren(...LOOKS.blocks[1].map((k, i) => { const b = el('button', { className: 'dot' + (k === c ? ' on' : ''), onclick: () => { change(t, { c: k }); redo(); } }); b.style.background = k; b.setAttribute('aria-label', 'Color ' + (i + 1)); return b; }), own_);
    const sum = live(w).reduce((a, p) => a + p.w, 0) || 1, k = now().w === undefined ? 1 : now().w; stepper($('part-w'), { v: k, name: 'Chance', on: v => { change(t, { w: v }); redo(); } }); $('part-pct').textContent = k ? `${(k / sum * 100).toFixed(1)}% of all spins` : 'Left out for now';
    $('part-nopic').hidden = !now().pic;
  }
  const names = [...new Set([...state.s.map(s => s.n), ...mine().map(m => m.name)])], pick = $('part-to'); pick.replaceChildren(el('option', { value: '', textContent: 'No, stop here' }), ...(names.length ? [el('optgroup', { label: 'My wheels' }, ...names.map(n => el('option', { value: n, textContent: n })))] : []), ...Object.entries(READY).map(([c, l]) => el('optgroup', { label: c || 'More food' }, ...Object.keys(l).map(n => el('option', { value: n, textContent: n }))))); pick.value = now().to || ''; pick.onchange = () => { change(t, { to: pick.value }); redo(); };
  $('part-pic').onclick = () => $('part-file').click(); $('part-nopic').onclick = () => { delete pics[now().pic]; GS.store.set('wheel-pics', pics); change(t, { pic: '' }); redo(); };
  $('part-file').onchange = async e => {   // (made small and kept on this device only)
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const url = URL.createObjectURL(f), im = new Image(); im.src = url; try { await im.decode(); } catch (x) { return GS.toast('That file is not a picture'); }
    const c = el('canvas', { width: 112, height: 112 }), s = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 112, 112); URL.revokeObjectURL(url); if (Object.keys(pics).length > 80) return GS.toast('80 pictures is the most. Remove one first.');
    const id = 'p' + Date.now().toString(36); pics[id] = c.toDataURL('image/jpeg', .8); GS.store.set('wheel-pics', pics); change(t, { pic: id }); redo();
  };
  fill(); if (!dlg.open) dlg.showModal(); dlg.onclose = () => renderAll();
}

// ---------- The tools ----------
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TOOLS = {}, ROW = [   // id, name, icon, one line
  ['wheel', 'Wheel', svg('<circle cx="12" cy="13.500" r="8.500"/><path d="M12 5v17M3.500 13.500h17"/><path d="M9.500 1.500h5L12 5z" fill="currentColor" stroke-width="2"/>'), 'Type your choices and spin'], ['dice', 'Dice', '🎲', 'Every kind, from 4 to 100 sides'], ['coin', 'Coin', '🪙', 'Heads or tails, up to 10 at once'], ['cards', 'Cards', '🃏', 'Draw cards, or your names as cards'], ['number', 'Number', '🔢', 'Any number, or many different ones'],
  ['yesno', 'Yes or no', svg('<path d="M2.500 8l3 3 5-6"/><path d="M14.500 13.500l7 7M21.500 13.500l-7 7"/><path d="M20 3L4 21" stroke-width="2"/>'), 'The ball rolls to one side'], ['straws', 'Straws', svg('<path d="M5 3v18M12 3v18M19 3v8" stroke-width="4"/>'), 'Who pulls the short one?'], ['bottle', 'Bottle', svg('<path d="M10 2.500h4V8l2.500 3.500V21h-9v-9.500L10 8z" fill="currentColor" stroke-width="2"/>'), 'It turns and points at somebody'],
  ['race', 'Race', '🏁', 'Your names as marbles, first one down wins'], ['drop', 'Name drop', svg('<g fill="currentColor" stroke="none"><circle cx="12" cy="4" r="3"/><circle cx="7.500" cy="11.500" r="1.900"/><circle cx="16.500" cy="11.500" r="1.900"/><circle cx="3.500" cy="18.500" r="1.900"/><circle cx="12" cy="18.500" r="1.900"/><circle cx="20.500" cy="18.500" r="1.900"/></g>'), 'A ball falls through the pegs onto a name'],
  ['teams', 'Teams', '👥', 'Fair teams, with rules if you like'], ['seats', 'Seats', svg('<g fill="currentColor" stroke="none"><rect x="2" y="3" width="5.500" height="7" rx="1.500"/><rect x="9.250" y="3" width="5.500" height="7" rx="1.500"/><rect x="16.500" y="3" width="5.500" height="7" rx="1.500"/><rect x="2" y="13.500" width="5.500" height="7" rx="1.500"/><rect x="9.250" y="13.500" width="5.500" height="7" rx="1.500"/><rect x="16.500" y="13.500" width="5.500" height="7" rx="1.500"/></g>'), 'A seating plan for the class'], ['class', 'Class', '🎓', 'Everybody gets a turn'], ['matches', 'Matches', '🏆', 'Everybody against everybody, or knockout'], ['timer', 'Timer', '⏱', 'Countdown and stopwatch, big'],
];
let tool = 'wheel';
function openTool(id, focus) {
  if (!own(TOOLS, id)) id = 'wheel'; const T = TOOLS[id], old = TOOLS[tool]; if (id !== tool && old && old.hide) old.hide(); tool = id;
  if (!T.ready) { T.ready = true; if (T.stage) { const s = el('section', { className: 'tool', innerHTML: T.stage }); s.dataset.tool = id; $('stage').append(s); } if (T.side) { const s = el('div', { className: 'opt', innerHTML: T.side }); s.dataset.tool = id; $('side').prepend(s); } if (T.init) T.init(); }
  document.querySelectorAll('.tool, .opt').forEach(s => s.hidden = s.dataset.tool !== id); $('list-box').hidden = !T.list; $('res-box').hidden = !!T.noResults; $('side').hidden = !T.list && !T.side && !!T.noResults; $('fair-open').hidden = !T.fair; if (id !== 'wheel') sel = 0;
  document.querySelectorAll('#tools button').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) { const box = $('tools'); box.scrollLeft = b.offsetLeft - box.offsetLeft - box.clientWidth / 2 + b.offsetWidth / 2; if (focus) b.focus(); } });
  if (!/^#wheel=/.test(location.hash)) history.replaceState(null, '', location.pathname + (id === 'wheel' ? '' : '#' + id)); renderList(); if (T.show) T.show();
}
function drawAll() { const T = TOOLS[tool]; if (T.draw) T.draw(); }
function renderAll() { renderList(); if (window.renderWheels) renderWheels(); drawAll(); }

// ---------- Is it fair? ----------
let fairNow = null;
function fairOpen() { const f = TOOLS[tool].fair(); if (typeof f === 'string') return GS.toast(f); fairNow = { ...f, counts: f.shares.map(() => 0) }; $('fair-what').textContent = f.what; $('fair-run').textContent = `▶ ${f.verb || 'Spin'} 10,000 times`; $('fair-out').replaceChildren(); $('fair-dlg').showModal(); }
function fairRun() {
  const f = fairNow; for (let i = 0; i < 10000; i++) f.counts[f.one()]++; const n = f.counts.reduce((a, b) => a + b, 0), all = f.shares.reduce((a, b) => a + b, 0), want = f.shares.map(s => s / all * n), top = Math.max(...f.counts, ...want) * 1.04, r = Luck.chi(f.counts, f.shares); let far = 0; want.forEach((w, i) => { if (Math.abs(f.counts[i] - w) > Math.abs(f.counts[far] - want[far])) far = i; });
  const bar = (c, i) => { const e = el('em'), u = el('u'); e.style.cssText = `width:${c / top * 100}%;background:${f.colors ? f.colors[i] : 'var(--accent)'}`; u.style.left = want[i] / top * 100 + '%'; return el('div', {}, el('span', { textContent: f.labels[i] }), el('i', {}, e, u), el('b', { textContent: c.toLocaleString('en') })); };
  const show = f.counts.length > 40 ? f.counts.slice(0, 40).map(bar).concat(el('p', { className: 'muted', textContent: `… and ${f.counts.length - 40} more` })) : f.counts.map(bar);
  $('fair-out').replaceChildren(el('p', { style: 'margin:16px 0 0', textContent: `${n.toLocaleString('en')} times done. The black or white line shows where each bar should end. Biggest difference: “${f.labels[far]}” came ${f.counts[far].toLocaleString('en')} times, about ${Math.round(want[far]).toLocaleString('en')} were expected. ${r.p > 0.01 ? 'That is normal luck.' : 'That much luck is rare (less than 1 in 100). Run it again and watch it even out.'}` }), el('div', { className: 'chart' }, ...show)); $('fair-run').textContent = `▶ ${f.verb || 'Spin'} 10,000 more`;
}

// ---------- Big view ----------
function big(on) { document.body.classList.toggle('big', on); $('unbig').hidden = !on; const d = document.documentElement; if (on) { if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => {}); $('unbig').focus(); } else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('big').focus(); } requestAnimationFrame(renderAll); }

function begin() {
  const key = ([id, name, ic, line], wide) => { const b = el('button', { className: wide ? 'big-key' : '', innerHTML: `<span class="ic">${ic}</span>${wide ? `<span><b>${name}</b><small>${line}</small></span>` : name}`, onclick: () => { if (wide) $('all-dlg').close(); openTool(id); if (wide) $('stage').scrollIntoView({ block: 'nearest' }); } }); b.dataset.id = id; return b; };
  const have = ROW.filter(r => own(TOOLS, r[0])); $('tools').replaceChildren(...have.map(r => key(r))); $('all').replaceChildren(...have.map(r => key(r, true)));
  $('all-open').onclick = () => { $('all-dlg').showModal(); }; $('fair-open').onclick = fairOpen; $('fair-run').onclick = fairRun; $('big').onclick = () => big(true); $('unbig').onclick = () => big(false);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('big')) big(false); });
  document.addEventListener('click', e => { const x = e.target.closest('[data-close]'); if (x) x.closest('dialog').close(); });
  $('options').addEventListener('input', e => { const w = edited(); w.text = e.target.value; const l = lines(w.text); w.out = w.out.filter(t => l.includes(t)); visit = null; trail = []; save(); renderAll(); });
  $('shuffle').onclick = () => { if (spinning) return; const w = edited(); w.text = Luck.shuffle(lines(w.text)).join('\n'); save(); renderAll(); };
  $('sort').onclick = () => { if (spinning) return; const w = edited(); w.text = lines(w.text).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join('\n'); save(); renderAll(); };
  $('more').onclick = () => { rowsOn = !rowsOn; renderList(); };
  $('presets').replaceChildren(...QUICK.map(k => { const b = el('button', { textContent: k, onclick: () => use(ready(k)) }); b.dataset.p = k; return b; }), el('button', { textContent: `▦ All ${Object.entries(READY).reduce((n, [c, l]) => n + (c ? Object.keys(l).length : 0), 0)} ready wheels`, onclick: () => $('ready-dlg').showModal() }));
  $('ready').replaceChildren(...Object.entries(READY).filter(([c]) => c).flatMap(([c, l]) => [el('h3', { textContent: c }), el('div', { className: 'picks' }, ...Object.keys(l).map(k => el('button', { textContent: k + (l[k].about ? ` (${l[k].about})` : ''), onclick: () => { $('ready-dlg').close(); use(ready(k)); } })))]));
  $('keep').onclick = () => { if (!lines(state.text).length) return GS.toast('Add some choices first'); $('name-in').value = state.name; $('name-dlg').showModal(); }; $('name-no').onclick = () => $('name-dlg').close();
  $('name-form').addEventListener('submit', e => {
    e.preventDefault(); const name = $('name-in').value.trim(); if (!name) return $('name-in').focus(); const w = { name, text: state.text }, v = take(), s = linked(state).map(x => ({ n: x.n, ...fat(x) })); if (Object.keys(v.parts).length) w.parts = v.parts; if (v.more.length) w.more = v.more.map(m => ({ text: m.text, parts: m.parts })); if (v.after !== 'keep') w.after = v.after; if (v.look !== 'blocks') w.look = v.look; if (s.length) w.s = s;
    GS.store.set('wheel-lists', [w, ...mine().filter(o => o.name.toLowerCase() !== name.toLowerCase())].slice(0, 60)); state.name = name; save(); $('name-dlg').close(); drawMine(); GS.toast(`Saved “${name}”`);   // (the same name replaces the old one)
  });
  $('share').onclick = () => { if (!lines(state.text).length) return GS.toast('Add some choices first'); const url = toLink(); if (url.length > 12000 || url.endsWith('null')) return GS.toast('This list is too long for a link'); GS.copyLink(url); };
  $('res-how').onclick = e => { const b = e.target.closest('button'); if (!b) return; how = b.dataset.v; [...$('res-how').children].forEach(x => x.classList.toggle('on', x === b)); renderHistory(); };
  $('res-copy').onclick = () => copyText(state.history.map(h => h.pick).join('\n')); $('res-clear').onclick = () => { const was = state.history; state.history = []; save(); renderHistory(); SiteJump.undo('Results cleared', () => { state.history = [...state.history, ...was]; save(); renderHistory(); }); };
  // Space does what the big key of the tool does
  addEventListener('keydown', e => { if (e.code === 'Space' && !document.querySelector('dialog[open]') && (e.target === document.body || e.target.matches('canvas'))) { e.preventDefault(); if (!e.repeat && TOOLS[tool].go) TOOLS[tool].go(); } if (e.key === 'Escape' && document.body.classList.contains('big') && !document.querySelector('dialog[open]')) big(false); });
  document.addEventListener('themechange', drawAll); let timer = 0; new ResizeObserver(() => { cancelAnimationFrame(timer); timer = requestAnimationFrame(() => { if (!TOOLS[tool].dom) drawAll(); }); }).observe($('stage'));   // (tools made of buttons stay as they are, or a button could be swapped right under a finger)
  const keys = $('fair-open').parentElement, small = matchMedia('(max-width: 560px)'), title = keys.parentElement, place = () => { keys.classList.toggle('under', small.matches); if (small.matches) $('stage').after(keys); else title.append(keys); }; small.addEventListener('change', place); place();   // (on a phone these two keys stand under the picture)
  renderWheels(); renderHistory(); drawMine(); openTool(own(TOOLS, location.hash.slice(1)) ? location.hash.slice(1) : 'wheel'); if (/^#wheel=/.test(location.hash) || location.hash.length > 1) addEventListener('load', takeHash); addEventListener('hashchange', takeHash);   // (after the whole page is there, so the Undo button is too)
  if (document.fonts) document.fonts.ready.then(() => { wheels.forEach(w => w.drawn = ''); drawAll(); });   // (again with the right letters)
}
