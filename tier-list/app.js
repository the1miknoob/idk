'use strict';
// The board: rows, things, moving them around. The list is { title, tiers: [{ id, label, color, items: [] }], pool: [], items: { id: { text, bg, img | pic, icon } } }
const $ = id => document.getElementById(id);
const make = (tag, cls = '', words = '', act) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; if (tag === 'button') e.type = 'button'; if (act) e.onclick = act; return e; };
const TIER_COLORS = ['#ff7f7f', '#ffbf7f', '#ffdf7f', '#ffff7f', '#bfff7f', '#7fff7f', '#7fffff', '#7fbfff', '#bf7fff', '#ff7fbf', '#cfcfcf'];
const TILE_COLORS = ['#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff', '#ffadad'];
let L, held = null, going = false, past = [], future = [];   // held: the thing in your hand. going: the next one comes into your hand by itself
const { newId } = Brain, inGrid = () => !!(L.grid && L.grid.on), count = () => Object.keys(L.items).length, isEmpty = l => !Object.keys(l.items).length, things = n => `${n} thing${n === 1 ? '' : 's'}`;
const blank = (title = 'My Tier List') => ({ title, tiers: ROW_SETS[0].map(([label, color]) => ({ id: newId(), label, color, items: [] })), pool: [], items: {} });
function save() { try { localStorage.setItem('tierlist', JSON.stringify(L)); } catch (e) { GS.toast('There\'s no room left in this browser. Delete an old list or some pictures.', 3400); } }

// ---------- Undo for everything ----------
const copyOf = l => ({ ...l, tiers: l.tiers.map(t => ({ ...t, items: t.items.slice() })), pool: l.pool.slice(), items: Object.fromEntries(Object.entries(l.items).map(([k, v]) => [k, { ...v }])), ...(l.grid && { grid: { ...l.grid, names: l.grid.names.slice(), at: { ...l.grid.at } } }), ...(l.mates && { mates: { ...l.mates, got: l.mates.got.slice() } }) });
const backKeys = () => { $('undo').disabled = !past.length; $('redo').disabled = !future.length; };
function mark() { past.push(copyOf(L)); delete L.sample; if (past.length > 100) past.shift(); future = []; backKeys(); }   // call it before every change
function travel(from, to, word) { const l = from.pop(); if (!l) return; to.push(copyOf(L)); if (L.id) l.id = L.id; L = l; held = null; const was = spots(); save(); render(); glide(was); backKeys(); GS.sfx('click'); GS.say(word); }
const undo = () => travel(past, future, 'Undone'), redo = () => travel(future, past, 'Done again');

// ---------- Several lists: the open one is saved as "tierlist", the ones put away in "tierlists" (newest first) ----------
const others = () => { const l = GS.store.get('tierlists', []); return (Array.isArray(l) ? l : []).map(Brain.repair).filter(Boolean); };
function openList(next) {   // puts the open list away (unless it is empty, or just our example) and opens another one
  const rest = others().filter(l => l !== next && (!next.id || l.id !== next.id)); if (L && !isEmpty(L) && !L.sample && L !== next) { L.id ||= newId(); rest.unshift(L); }
  if (GS.store.set('tierlists', rest) === false) { GS.toast('There\'s no room to keep another list. Delete an old one first.', 3200); return false; }
  L = next; past = []; future = []; held = null; going = false; save(); render(); return true;
}
function drawLists() {
  const row = (l, on) => {
    const d = make('div'), n = Object.keys(l.items).length, b = make('button', 'open' + (on ? ' on' : ''), '', () => { if (on || openList(l)) $('lists-dlg').close(); }); b.append(make('b', '', l.title || 'My Tier List'), make('small', '', things(n) + (on ? ' · open now' : l.pool.length ? ` · ${l.pool.length} not ranked` : '') + (l.mates ? ' · with friends' : ''))); d.append(b);
    if (!on) { const x = make('button', 'btn', '🗑', () => { const was = others(); GS.store.set('tierlists', was.filter(q => q.id !== l.id)); drawLists(); SiteJump.undo('List deleted', () => { GS.store.set('tierlists', was); drawLists(); }); }); x.setAttribute('aria-label', 'Delete ' + (l.title || 'this list')); d.append(x); } return d;
  };
  $('lists-list').replaceChildren(row(L, true), ...others().map(l => row(l, false)));
}
const kept = () => GS.toast('Your other list is safe in 📂 My lists', 2600);
function fresh() { const had = !isEmpty(L); if (openList(blank()) && had) kept(); $('title').select(); }
function addItem(data, list = L) { const id = newId(); list.items[id] = { bg: TILE_COLORS[Object.keys(list.items).length % TILE_COLORS.length], ...data }; list.pool.push(id); return id; }

// ---------- Drawing ----------
const EMO = /^((?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*){1,2})\s*(.*)$/u, parts = s => { const m = String(s || '').match(EMO); return m ? [m[1], m[2]] : ['', s || '']; };
const nameOf = id => { const it = L.items[id]; return it && (parts(it.text)[1] || it.text) || 'Picture'; }, iconAt = slug => `../icons/${slug}.svg`, capOf = it => it.text && (it.pic ? L.names !== false : L.names === true) ? parts(it.text)[1] || it.text : '';
function face(el, it) {   // what a thing looks like: a picture, an icon of this site, an emoji with its name, or words on a colored card
  const src = it.pic ? Pics.url(it.pic) : it.img, [emo, words] = parts(it.text); if (it.icon) el.classList.add('icon'); el.style.background = src || it.icon ? it.mine ? it.bg : '#202a4b' : it.bg || TILE_COLORS[0];
  if (src || it.icon) { const im = new Image(); im.alt = ''; im.draggable = false; im.src = src || iconAt(it.icon); if (src) { const p = it.pic ? Pics.place(it.cut, it.ar) : { left: 0, top: 0, width: 1, height: 1 }; for (const k in p) im.style[k] = p[k] * 100 + '%'; } el.append(im); const cap = it.icon ? it.text : capOf(it); if (cap) el.append(make('span', 'cap', cap)); }
  else { if (emo) el.append(make('span', 'emo emoji', emo)); else el.classList.add('plain'); if (words) el.append(make('span', '', words)); el.style.setProperty('--long', (Math.max(1, ...words.split(/\s+/).map(w => w.length)) * .62).toFixed(2)); }
  return el;
}
const rowOf = id => L.tiers.findIndex(t => t.items.includes(id)) + 1;   // 0: not ranked, 1: the top row…
function itemEl(id) { const it = L.items[id], el = face(make('div', 'item' + (id === held ? ' held' + (GS.calm() ? ' calm' : '') : '')), it), n = rowOf(id); el.dataset.id = id; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', `${it.text || 'Picture'}, ${inGrid() ? L.grid.at[id] ? 'on the grid' : 'not on the grid yet' : n ? 'row ' + L.tiers[n - 1].label : 'not ranked yet'}`); if (it.pic || it.img || it.icon) el.title = it.text; return el; }
const labelSize = s => Math.max(11, Math.min(24, 120 / Math.max(...s.split(/\s+/).map(w => w.length), 1))) + 'px';   // (smaller letters for long words)
const poolIds = () => inGrid() ? Object.keys(L.items).filter(id => !L.grid.at[id]) : L.pool;
function render(focusId) {
  if (document.activeElement !== $('title')) $('title').value = L.title; const pool = $('pool'), at = pool.scrollLeft, grid = inGrid(); if (held && !L.items[held]) held = null;
  $('board').hidden = grid; $('plane-box').hidden = !grid; for (const [k, on] of [['rows', !grid], ['grid', grid]]) { $('way-' + k).classList.toggle('on', on); $('way-' + k).setAttribute('aria-pressed', on); }
  if (grid) drawGrid(); else $('board').replaceChildren(...L.tiers.map(t => {
    const row = make('div', 'tier'), label = make('div', 'label', t.label), box = make('div', 'items'); label.dataset.tier = box.dataset.zone = t.id; label.tabIndex = 0; label.setAttribute('role', 'button'); label.style.background = t.color; label.style.fontSize = labelSize(t.label); label.setAttribute('aria-label', `Row ${t.label}: change it`); box.setAttribute('role', 'group'); box.setAttribute('aria-label', `Row ${t.label}`);
    box.append(...t.items.map(itemEl)); row.append(label, box); return row;
  }));
  const list = poolIds(); pool.replaceChildren(...list.map(itemEl)); if (!list.length) { const e = make('div', 'empty', count() ? '🎉 Everything is ranked!' : 'Add things below, or pick a ready list.'), r = make('div', 'row'); if (count()) r.append(make('button', 'btn', '▶ Show it', () => $('way-show').click()), make('button', 'btn', '⬇ Save picture', () => $('download').click())); else r.append(make('button', 'btn', '✨ Ready lists', () => $('templates').click())); e.append(r); pool.append(e); }
  pool.scrollLeft = at; drawTray(); backKeys(); document.body.classList.toggle('long-board', $('board').offsetHeight > innerHeight * .75);
  if (focusId) document.querySelector(`.item[data-id="${focusId}"]`)?.focus({ preventScroll: false });
  loadPics();
}
async function loadPics() { const mine = L; if (await Pics.load(Object.values(L.items).map(i => i.pic).filter(Boolean)) && mine === L && !drag) render(); }
const spots = () => new Map([...document.querySelectorAll('.desk .item')].slice(0, 160).map(e => [e.dataset.id, e.getBoundingClientRect()]));
function glide(was) {   // things slide to their new place instead of jumping there
  if (GS.calm() || !Element.prototype.animate) return;   // (first measure everything, then move: the other way round is ten times slower)
  const all = [...document.querySelectorAll('.desk .item')].map(e => { const a = was.get(e.dataset.id), b = a && e.getBoundingClientRect(); return a && [e, a.left - b.left, a.top - b.top, b.top < innerHeight && b.bottom > 0]; }).filter(q => q && q[3] && Math.hypot(q[1], q[2]) > 2);
  for (const [e, x, y] of all) { e.style.zIndex = 3; e.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2, .9, .3, 1.15)' }).onfinish = () => { e.style.zIndex = ''; }; }
}

// ---------- The tray: the thing in your hand, and where it can go ----------
function drawTray() {
  const t = $('tray'), it = held && L.items[held], n = poolIds().length; document.body.classList.toggle('aim', !!it); const p = make('p'); t.replaceChildren(p);
  if (!it) { p.textContent = !count() ? 'This list is empty' : n ? `${n} to go. Tap one, or drag it into ${inGrid() ? 'the grid' : 'a row'}.` : 'All done. Tap a thing to move it.'; return; }
  p.append('Where does ', make('b', 'emoji', it.text || 'the picture'), inGrid() ? ' go? Tap the grid.' : ' go?');
  if (!inGrid()) L.tiers.forEach((r, i) => { const b = make('button', 'to' + (r.label.length > 3 ? ' tight' : ''), r.label, () => { const f = held; place(f, i + 1); $('tray').querySelectorAll('.to')[i]?.focus({ preventScroll: true }); }); b.style.background = r.color; b.setAttribute('aria-label', 'Put it in row ' + r.label); t.append(b); });
  const edit = make('button', 'icon-btn', '✏', () => openItem(held)), stop = make('button', 'icon-btn', '✕', () => hold(null)); edit.setAttribute('aria-label', 'Change ' + (it.text || 'this picture')); stop.setAttribute('aria-label', 'Put it back'); t.append(edit, stop);
}
function hold(id, on) {   // take a thing into your hand
  const old = held; held = id; going = !!on; document.querySelectorAll('.desk .item').forEach(e => { e.classList.toggle('held', e.dataset.id === id); e.classList.toggle('calm', GS.calm()); }); drawTray(); if (!id) return;
  const el = document.querySelector(`.desk .item[data-id="${id}"]`), box = $('pool'); if (el && box.contains(el) && box.scrollWidth > box.clientWidth) box.scrollTo({ left: el.offsetLeft - box.offsetLeft - box.clientWidth / 2 + el.offsetWidth / 2, behavior: GS.calm() ? 'auto' : 'smooth' }); if (old !== id) GS.say(`${L.items[id].text || 'Picture'}. Pick a row.`);
}
const allLists = () => [L.pool, ...L.tiers.map(t => t.items)];
function takeOut(id) { allLists().forEach(l => { const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); }); }
function move(id, n, at) { mark(); const list = allLists()[n]; takeOut(id); list.splice(at ?? list.length, 0, id); GS.sfx('place'); GS.buzz(8); GS.say(`${L.items[id].text || 'Picture'}: ${n ? 'row ' + L.tiers[n - 1].label : 'not ranked'}`); }
function place(id, n) {   // from the tray, or by tapping a row
  if (!L.items[id]) return; const was = spots(), i = L.pool.indexOf(id), next = i >= 0 && n ? L.pool[i + 1] || L.pool[i - 1] : null; if (rowOf(id) !== n || !n) move(id, n); held = null; save(); render(); glide(was); if (next) hold(next, true); else going = false; done();
}
function done() { if (!inGrid() && count() > 2 && !L.pool.length && !L.cheered) { L.cheered = 1; save(); GS.sfx('win'); GS.confetti(70); GS.result('tier-list', 1); tick('ranked'); if (L.mates) setTimeout(() => { if (!document.querySelector('dialog[open]')) drawMates(); }, 900); } }
function putIn(id, n) { if (!allLists()[n]) return; const was = spots(); if (rowOf(id) !== n) { move(id, n); save(); } render(id); glide(was); done(); }   // with the keys
function removeItem(id) { const text = L.items[id].text; mark(); takeOut(id); delete L.items[id]; if (L.grid) delete L.grid.at[id]; if (held === id) held = null; GS.sfx('pop'); save(); render(); undoToast(`Deleted ${text || 'the picture'}`); }
function undoToast(msg) { const now = past.length, mine = L; SiteJump.undo(msg, () => { if (L === mine && past.length === now) undo(); else GS.toast('Press ↶ until it\'s back', 2200); }); }   // (you did something else since then: step by step)

let dragged = 0;   // when the last drag ended (the click after a drag isn't a tap)
document.addEventListener('click', e => {
  if (Date.now() - dragged < 80) return; const el = e.target.closest('.desk .item'), row = e.target.closest('.tier');
  if (el) { hold(el.dataset.id === held ? null : el.dataset.id, $('pool').contains(el)); return; }
  if (row && held) { place(held, [...$('board').children].indexOf(row) + 1); return; }
  const l = e.target.closest('.label'); if (l) openTier(l.dataset.tier);
});
document.addEventListener('keydown', e => {
  const box = document.querySelector('dialog[open]'), typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !typing && !box) { const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo(); } return; } if (e.ctrlKey || e.metaKey || e.altKey || box) return;
  if (e.key === 'Escape' && held) { hold(null); return; }
  const l = e.target.closest && e.target.closest('.label'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (held) place(held, L.tiers.findIndex(t => t.id === l.dataset.tier) + 1); else openTier(l.dataset.tier); return; }
  const el = e.target.closest && e.target.closest('.desk .item'); if (!el) return; const id = el.dataset.id, n = rowOf(id), list = allLists()[n], i = list.indexOf(id), k = e.key;
  if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E' || k === 'F2') openItem(id);
  else if (k === 'Delete' || k === 'Backspace') removeItem(id);
  else if (inGrid()) { const at = L.grid.at[id] || [.5, .5], d = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.04], ArrowDown: [0, .04] }[k]; if (k === '0') setSpot(id, null); else if (d) setSpot(id, [at[0] + d[0], at[1] + d[1]]); else return; render(id); }
  else if (/^[0-9]$/.test(k)) putIn(id, +k);
  else if (k === 'ArrowUp') { if (n !== 1) putIn(id, n ? n - 1 : L.tiers.length); }
  else if (k === 'ArrowDown') putIn(id, n && n < L.tiers.length ? n + 1 : 0);
  else if (k === 'ArrowLeft' || k === 'ArrowRight') { const j = i + (k === 'ArrowLeft' ? -1 : 1); if (j >= 0 && j < list.length) { const was = spots(); mark(); [list[i], list[j]] = [list[j], list[i]]; save(); render(id); glide(was); } }
  else return; e.preventDefault();
});

// ---------- Dragging, with a mouse or a finger ----------
let drag = null;
function lift() {
  const d = drag, r = d.el.getBoundingClientRect(); d.started = true; clearTimeout(d.timer); d.ghost = d.el.cloneNode(true); d.ghost.classList.remove('held'); d.ghost.classList.add('ghost'); d.ghost.removeAttribute('data-id'); d.ghost.style.width = r.width + 'px'; d.ghost.style.height = r.height + 'px'; document.body.append(d.ghost);
  d.el.classList.add('placeholder'); document.body.classList.add('dragging'); if (held) hold(null); GS.buzz(12); follow();
}
function follow() {   // once per picture: the thing under your finger, and the gap where it would land
  const d = drag; if (!d || !d.started) return; d.frame = 0; const up = d.touch ? 26 : 0; d.ghost.style.transform = `translate(${d.x - d.dx}px, ${d.y - d.dy - up}px) rotate(4deg) scale(1.1)`;
  const under = document.elementFromPoint(d.x, d.y), z = under && (under.closest('[data-zone]') || under.closest('.tier')?.lastChild), floor = getComputedStyle($('hand')).bottom === '0px' && innerWidth < 900 ? Math.min(innerHeight, $('hand').getBoundingClientRect().top) : innerHeight;
  if (z !== d.over) { d.over?.classList.remove('over'); z?.classList.add('over'); d.over = z; } if (z) d.zone = z.dataset.zone;
  if (z && d.zone !== 'trash' && d.zone !== 'plane') { const before = [...z.querySelectorAll('.item:not(.placeholder)')].find(k => { const r = k.getBoundingClientRect(); return d.y < r.bottom && (d.y < r.top || d.x < r.left + r.width / 2); }) || null; if (d.el.parentElement !== z || d.el.nextElementSibling !== before) { z.querySelector('.empty')?.remove(); z.insertBefore(d.el, before); } }
  const go = d.y < 56 && d.zone !== 'trash' ? -9 : d.y > floor - 26 && d.y < floor + 20 && d.from !== 'pool' ? 9 : 0; if (go) { scrollBy(0, go); d.frame = requestAnimationFrame(follow); }
}
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.desk .item'); if (!el || drag || e.button > 0) return; const r = el.getBoundingClientRect(), touch = e.pointerType === 'touch'; if (!touch) e.preventDefault(); if (!touch) el.focus({ preventScroll: true });
  drag = { id: el.dataset.id, el, touch, pan: touch ? getComputedStyle(el).touchAction : 'none', pointer: e.pointerId, from: el.closest('[data-zone]')?.dataset.zone, dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, started: false }; if (touch) drag.timer = setTimeout(() => { if (drag && !drag.started) lift(); }, 260);
});
document.addEventListener('pointermove', e => {
  const d = drag; if (!d || e.pointerId !== d.pointer) return; d.x = e.clientX; d.y = e.clientY;
  if (!d.started) { const a = Math.abs(d.x - d.sx), b = Math.abs(d.y - d.sy); if (Math.hypot(a, b) < 5) return; if (d.pan === 'pan-x' && a > b || d.pan === 'pan-y' && b > a) { clearTimeout(d.timer); return; } lift(); return; }   // (along the strip you scroll, across it you drag)
  if (!d.frame) d.frame = requestAnimationFrame(follow);
});
document.addEventListener('touchmove', e => { if (drag && drag.started) e.preventDefault(); }, { passive: false });
function drop(cancel) {
  const d = drag; if (!d) return; drag = null; clearTimeout(d.timer); cancelAnimationFrame(d.frame); if (!d.started) return; d.over?.classList.remove('over'); document.body.classList.remove('dragging'); const g = d.ghost.getBoundingClientRect(); d.ghost.remove(); dragged = Date.now(); if (cancel || !L.items[d.id]) { render(); return; }
  if (d.zone === 'trash') { removeItem(d.id); return; }
  if (d.zone === 'plane') { const p = $('plane').getBoundingClientRect(); setSpot(d.id, [(d.x - p.left) / p.width, (d.y - (d.touch ? 26 : 0) - p.top) / p.height]); render(); return; }
  if (inGrid()) { if (d.zone === 'pool' && d.from !== 'pool') setSpot(d.id, null); render(); return; }
  const box = d.el.parentElement, n = box === $('pool') ? 0 : L.tiers.findIndex(t => t.id === box.dataset.zone) + 1, at = [...box.querySelectorAll('.item')].indexOf(d.el), old = allLists()[rowOf(d.id)]; if (old !== allLists()[n] || old.indexOf(d.id) !== at) { move(d.id, n, Math.max(0, at)); save(); }
  const was = new Map([[d.id, g]]); render(); glide(was); done();
}
document.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.pointer) drop(); }); document.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.pointer) drop(true); });   // (a call comes in, or the page scrolls: put it back)

// ---------- The grid: two questions at once, like cheap or expensive and good or bad ----------
// ✏️ EDIT: names for the four sides: top, bottom, left, right
const GRIDS = [['Good', 'Bad', 'Cheap', 'Expensive'], ['Fun', 'Boring', 'Easy', 'Hard'], ['Tasty', 'Yuck', 'Healthy', 'Not healthy'], ['Love it', 'Hate it', 'Rare', 'Everywhere'], ['Useful', 'Useless', 'Small', 'Big'], ['Calm', 'Wild', 'Old', 'New']], SIDES = ['Top', 'Bottom', 'Left', 'Right'];
function setSpot(id, at) { mark(); if (at) { L.grid.at[id] = at.map(v => Math.min(.97, Math.max(.03, v))); GS.sfx('place'); GS.say(`${nameOf(id)}: ${L.grid.at[id][1] < .5 ? L.grid.names[0] : L.grid.names[1]}, ${L.grid.at[id][0] < .5 ? L.grid.names[2] : L.grid.names[3]}`); } else delete L.grid.at[id]; save(); }
function drawGrid() {
  const box = $('plane-box'); if (!box.firstChild) {
    const plane = make('div', 'plane'); plane.id = 'plane'; plane.dataset.zone = 'plane'; plane.setAttribute('role', 'group'); plane.setAttribute('aria-label', 'Grid'); const names = SIDES.map((s, i) => { const f = make('input', 'side side-' + s.toLowerCase()); f.maxLength = 20; f.setAttribute('aria-label', s + ' side'); f.autocomplete = 'off'; f.onfocus = () => { f.once = 0; }; f.oninput = () => { if (!f.once) { mark(); f.once = 1; } L.grid.names[i] = Brain.text(f.value, 20); save(); }; return f; });
    const sets = make('div', 'grid-sets'); GRIDS.forEach(g => sets.append(make('button', 'chip-key', `${g[0]} / ${g[2]}`, () => { mark(); L.grid.names = g.slice(); save(); render(); }))); box.append(names[0], names[2], plane, names[3], names[1], sets);
    plane.onclick = e => { if (!held || e.target.closest('.item') || Date.now() - dragged < 80) return; const r = plane.getBoundingClientRect(), id = held, list = poolIds(), next = list[list.indexOf(id) + 1] || list[0]; setSpot(id, [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]); held = null; render(); if (list.includes(id) && next !== id) hold(next, true); };
  }
  box.querySelectorAll('.side').forEach(f => { const v = L.grid.names[SIDES.findIndex(s => f.classList.contains('side-' + s.toLowerCase()))]; if (document.activeElement !== f) f.value = v; });
  $('plane').replaceChildren(...Object.keys(L.grid.at).filter(id => L.items[id]).map(id => { const e = itemEl(id); e.style.left = L.grid.at[id][0] * 100 + '%'; e.style.top = L.grid.at[id][1] * 100 + '%'; return e; }));
}
