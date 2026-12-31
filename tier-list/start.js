'use strict';
// The page's keys and boxes, pictures coming in, links, and the start (this file runs last)
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
const pageLink = (kind, data) => location.href.split(/[?#]/)[0] + `#${kind}=` + GS.pack(data);

// ---------- One thing: its row, name, color and picture ----------
let item = null, edits = 0, queue = [], total = 0;
const touchItem = () => { if (!edits++) mark(); };   // (everything you do in one visit is one step for undo)
const swatches = (box, colors, now, pick) => { box.replaceChildren(...colors.map(c => { const b = make('button', '', '', () => pick(c)); b.style.background = c; b.setAttribute('aria-label', 'Color ' + c); b.setAttribute('aria-pressed', c === now); return b; })); const any = make('input'); any.type = 'color'; any.value = Brain.hex(now) ? now : '#cfcfcf'; any.setAttribute('aria-label', 'Any color'); any.oninput = () => pick(any.value, true); box.append(any); };
function openItem(id) {
  const it = L.items[id]; if (!it) return; item = id; edits = 0; const n = rowOf(id), grid = inGrid(); $('move-to').hidden = grid || total > 0;
  $('item-h').textContent = total === 1 ? 'Your new picture' : total ? `Picture ${total - queue.length} of ${total}` : grid ? 'Change this thing' : it.text ? `Where does “${it.text}” go?` : 'Where does it go?'; $('item-text').value = it.text || ''; $('item-done').textContent = queue.length ? 'Next' : 'Done';
  $('move-to').replaceChildren(...[...L.tiers.map((t, i) => [t.label, t.color, i + 1]), ['Not ranked', '', 0]].map(([label, color, k]) => { const b = make('button', k ? '' : 'pool-b', label, () => { rename(); item = null; $('item-dlg').close(); held = null; putIn(id, k); }); b.style.background = color; b.setAttribute('aria-pressed', k === n); return b; }));
  drawCut(); itemColors(); $('item-pic').hidden = !!it.pic; if (!$('item-dlg').open) $('item-dlg').showModal();
}
const itemColors = () => swatches($('item-colors'), TILE_COLORS, L.items[item].bg, (c, soft) => { touchItem(); Object.assign(L.items[item], { bg: c, mine: 1 }); save(); render(); if (!soft) itemColors(); drawCut(); });
function rename() { const v = Brain.text($('item-text').value, 80), it = L.items[item]; if (it && v && v !== it.text) { touchItem(); it.text = v; save(); return true; } return false; }
$('item-done').onclick = () => $('item-dlg').close(); $('item-text').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('item-dlg').close(); } };
$('item-del').onclick = () => { const id = item; item = null; $('item-dlg').close(); removeItem(id); };
$('item-dlg').addEventListener('close', () => { const id = item; if (id) rename(); item = null; if (queue.length) { openItem(queue.shift()); return; } total = 0; if (id) render(id); });
$('item-dlg').addEventListener('cancel', () => { queue = []; });
// cutting: drag the picture, pinch or use the slider
function drawCut() { const it = L.items[item]; $('cutter').hidden = !it.pic; if (!it.pic) return; const im = $('cut').firstChild || $('cut').appendChild(new Image()), p = Pics.place(it.cut, it.ar), low = Pics.least(it.ar); im.alt = ''; im.draggable = false; im.src = Pics.url(it.pic); for (const k in p) im.style[k] = p[k] * 100 + '%'; $('cut').style.background = it.mine ? it.bg : ''; $('cut-zoom').value = Math.round(100 * Math.log(Pics.tame(it.cut, it.ar)[2] / low) / Math.log(5 / low)); }
const setCut = c => { touchItem(); const it = L.items[item]; it.cut = Pics.tame(c, it.ar); save(); drawCut(); }, cutBy = (dx, dy, zoom = 1) => { const it = L.items[item], c = Pics.tame(it.cut, it.ar), p = Pics.place(c, it.ar); setCut([c[0] - dx / p.width, c[1] - dy / p.height, c[2] * zoom]); };
$('cut-zoom').oninput = e => { const it = L.items[item], low = Pics.least(it.ar), c = Pics.tame(it.cut, it.ar); setCut([c[0], c[1], low * (5 / low) ** (e.target.value / 100)]); }; $('cut-all').onclick = () => setCut([.5, .5, 0.01]); $('cut-new').onclick = $('item-pic').onclick = () => { into = item; $('img-file').click(); };
const fingers = new Map(); $('cut').onpointerdown = e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); try { $('cut').setPointerCapture(e.pointerId); } catch (x) {} }; $('cut').onpointerup = $('cut').onpointercancel = e => fingers.delete(e.pointerId);
$('cut').onpointermove = e => { const a = fingers.get(e.pointerId); if (!a) return; const b = [e.clientX, e.clientY], w = $('cut').offsetWidth, other = [...fingers].find(f => f[0] !== e.pointerId); let zoom = 1; if (other) zoom = Math.hypot(b[0] - other[1][0], b[1] - other[1][1]) / Math.max(20, Math.hypot(a[0] - other[1][0], a[1] - other[1][1])); fingers.set(e.pointerId, b); cutBy((b[0] - a[0]) / w / fingers.size, (b[1] - a[1]) / w / fingers.size, zoom); };
$('cut').onkeydown = e => { const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05], '+': [0, 0, 1.12], '=': [0, 0, 1.12], '-': [0, 0, 1 / 1.12] }[e.key]; if (d) { e.preventDefault(); cutBy(...d); } }; $('cut').addEventListener('wheel', e => { e.preventDefault(); cutBy(0, 0, e.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });

// ---------- Rows ----------
let editing = null, rowEdits = 0; const touchRow = () => { if (!rowEdits++) mark(); };
function openTier(id) { editing = L.tiers.find(t => t.id === id); if (!editing) return; rowEdits = 0; $('tier-name').value = editing.label; rowColors(); $('tier-dlg').showModal(); }
const rowColors = () => swatches($('tier-colors'), TIER_COLORS, editing.color, (c, soft) => { touchRow(); editing.color = c; save(); render(); if (!soft) rowColors(); });
$('tier-name').oninput = e => { touchRow(); editing.label = e.target.value || ' '; save(); render(); }; $('tier-name').onkeydown = e => { if (e.key === 'Enter') $('tier-dlg').close(); };
const moveTier = by => { const i = L.tiers.indexOf(editing), j = i + by; if (j < 0 || j >= L.tiers.length) return; touchRow(); [L.tiers[i], L.tiers[j]] = [L.tiers[j], L.tiers[i]]; save(); render(); GS.say(`Row ${j + 1} of ${L.tiers.length}`); };
$('tier-up').onclick = () => moveTier(-1); $('tier-down').onclick = () => moveTier(1); $('tier-done').onclick = () => $('tier-dlg').close();
$('tier-del').onclick = () => { if (L.tiers.length <= 1) return GS.toast('You need at least one row'); mark(); L.pool.push(...editing.items); L.tiers = L.tiers.filter(t => t !== editing); $('tier-dlg').close(); save(); render(); };
$('add-tier').onclick = () => { if (L.tiers.length >= 20) return GS.toast('20 rows are the most'); if (inGrid()) $('way-rows').click(); mark(); const t = { id: newId(), label: 'New', color: TIER_COLORS[L.tiers.length % TIER_COLORS.length], items: [] }; L.tiers.push(t); save(); render(); openTier(t.id); rowEdits = 1; $('tier-name').select(); };
$('all-rows').onclick = () => { $('rows-list').replaceChildren(...ROW_SETS.map(set => { const b = make('button', '', '', () => { mark(); const old = L.tiers; L.tiers = set.map(([label, color]) => ({ id: newId(), label, color, items: [] })); old.forEach((t, i) => L.tiers[Math.min(i, set.length - 1)].items.push(...t.items)); if (L.grid) L.grid.on = false; $('rows-dlg').close(); save(); render(); }); b.setAttribute('aria-label', set.map(s => s[0]).join(', ')); b.append(...set.map(([label, color]) => { const s = make('span', '', label); s.style.background = color; return s; })); return b; })); $('rows-dlg').showModal(); };

// ---------- Adding ----------
function addLines(raw) { let lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 200); const dots = /^(?:[-*•–]\s+|\d{1,3}[.)]\s+)(?=\S)/; if (lines.length > 1 && lines.every(s => dots.test(s))) lines = lines.map(s => s.replace(dots, '')); if (!lines.length) return; mark(); lines.forEach(s => addItem({ text: Brain.text(s, 80) })); save(); render(); GS.toast(`Added ${things(lines.length)}`); }   // ("1. Pizza" and "- Pizza" are just Pizza)
$('add-form').onsubmit = e => { e.preventDefault(); const v = Brain.text($('add-text').value, 80); if (!v) return; mark(); const id = addItem({ text: v }); $('add-text').value = ''; save(); render(); GS.sfx('pop'); $('pool').scrollLeft = 1e5; $('pool').scrollTop = 1e5; GS.say('Added ' + L.items[id].text); };
$('add-text').onpaste = e => { const raw = e.clipboardData?.getData('text') || ''; if (raw.trim().split(/\r?\n/).filter(s => s.trim()).length < 2) return; e.preventDefault(); e.stopPropagation(); addLines(raw); };
let into = null; $('add-img').onclick = () => { into = null; $('img-file').click(); }; $('img-file').onchange = () => { const files = [...$('img-file').files]; $('img-file').value = ''; addFiles(files, into); into = null; };
const nameFrom = (file, n) => { const s = file.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(); return !s || /^(img|dsc|image|photo|picture|pic|screenshot|screen shot|pxl|whatsapp|signal|untitled|download)\b|^[\d\s.()]+$|^[0-9a-f ]{16,}$/i.test(s) ? 'Picture ' + n : s.slice(0, 40); };
async function addFiles(files, id) {
  const good = files.filter(f => /^image\//.test(f.type)).slice(0, 60); if (!good.length) { if (files.length) GS.toast('Only pictures can be added here', 2600); return; } if (good.length > 4) GS.toast('Making them small…', 6000);
  const made = []; let bad = 0, full = false; for (const f of good) { try { made.push([f, await Pics.add(f)]); } catch (e) { if (e.full) { full = true; break; } bad++; } }
  if (id && L.items[id] && made.length) { if (item === id) touchItem(); else mark(); delete L.items[id].img; Object.assign(L.items[id], made[0][1]); save(); render(); if (item === id) { drawCut(); $('item-pic').hidden = true; } return; }
  if (made.length) { mark(); const ids = made.map(([f, p]) => addItem({ text: nameFrom(f.name || '', count() + 1), ...p })); save(); render(); GS.sfx('pop'); const run = () => { total = ids.length; queue = ids.slice(1); openItem(ids[0]); }; if (ids.length === 1) run(); else SiteJump.toast(`Added ${ids.length} pictures`, 9000, { label: '✏ Cut and name them', run }); }
  if (full) GS.toast('This browser has no room for more pictures. Delete a few, or an old list, then try again.', 4200); else if (bad) GS.toast(bad === 1 ? 'One file isn\'t a picture this browser can read' : `${bad} files aren't pictures this browser can read`, 3000);
}
document.addEventListener('paste', e => { if (document.querySelector('dialog[open]')) return; const files = [...e.clipboardData?.files || []]; if (files.length) { e.preventDefault(); addFiles(files); } else if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { const raw = e.clipboardData?.getData('text') || ''; if (raw.trim() && !/^\s*https?:\S+\s*$/.test(raw)) { e.preventDefault(); addLines(raw); } } });
{ let over = 0; const has = e => [...e.dataTransfer?.types || []].includes('Files'), show = on => $('dropping').classList.toggle('on', on); addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); show(true); clearTimeout(over); over = setTimeout(() => show(false), 250); } }); addEventListener('drop', e => { show(false); if (has(e)) { e.preventDefault(); addFiles([...e.dataTransfer.files]); } }); }

// ---------- The keys at the top ----------
$('undo').onclick = undo; $('redo').onclick = redo; { let on = 0; $('title').onfocus = () => { on = 0; }; $('title').oninput = e => { if (!on++) mark(); L.title = e.target.value; save(); }; $('title').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; $('title').onblur = () => { if (!L.title.trim()) $('title').placeholder = 'Name your list'; }; }
$('unrank').onclick = () => { if (inGrid() ? !Object.keys(L.grid.at).length : !L.tiers.some(t => t.items.length)) return; const was = spots(); mark(); if (inGrid()) L.grid.at = {}; else { L.tiers.forEach(t => { L.pool.push(...t.items); t.items = []; }); } save(); render(); glide(was); undoToast('Everything is unranked'); };
$('clear').onclick = fresh; $('lists').onclick = () => { drawLists(); $('lists-dlg').showModal(); }; $('lists-new').onclick = () => { $('lists-dlg').close(); fresh(); }; $('lists-done').onclick = () => $('lists-dlg').close();
$('lists-copy').onclick = () => { if (isEmpty(L)) return; const c = copyOf(L); delete c.id; delete c.mates; delete c.sample; c.title = Brain.text((L.title || 'My Tier List') + ' copy', 60); if (openList(c)) { $('lists-dlg').close(); GS.toast('This is the copy. The first one is safe in 📂 My lists', 2800); } };
$('share').onclick = () => { if (isEmpty(L)) return GS.toast('Add a few things first'); const { out, pics } = Brain.listOut(L), url = pageLink('list', out); if (url.length > 12000) return GS.toast('This list is too long for a link. Save it as a picture instead.', 3200); GS.copyLink(url, pics ? `🔗 Link copied. Your pictures stay on this device, the link only has ${pics === 1 ? 'its name' : 'their names'}` : undefined); };
$('way-rows').onclick = () => { if (!inGrid()) return; L.grid.on = false; held = null; save(); render(); }; $('way-grid').onclick = () => { if (inGrid()) return; L.grid ||= { names: GRIDS[0].slice(), at: {} }; L.grid.on = true; held = null; save(); render(); if (poolIds().length) hold(poolIds()[0], true); };
function drawReady() {
  const find = $('tpl-find').value.trim().toLowerCase(), box = $('tpl-list'), all = [...ownLists(), ...READY].filter(l => !find || (l.name + ' ' + l.things.map(t => t.text || t).join(' ')).toLowerCase().includes(find)); box.replaceChildren(); let group = '', picks;
  for (const l of all) { if (l.group !== group) { group = l.group; picks = make('div', 'picks'); box.append(make('h3', '', group), picks); } const b = make('button', '', '', () => { const had = !isEmpty(L) && !L.sample, next = blank(l.name + ' tier list'); l.things.forEach(t => addItem(t.text ? { ...t } : { text: t }, next)); if (!openList(next)) return; $('tpl-dlg').close(); hold(L.pool[0], true); if (had) kept(); }), s = make('span', '', l.name); s.append(make('small', '', things(l.things.length))); b.dataset.t = l.name; b.append(make('span', 'emoji', l.emoji), s); picks.append(b); }
  if (!all.length) box.append(make('p', 'muted', 'Nothing found. Close this and add your own things.'));
}
$('templates').onclick = () => { $('tpl-find').value = ''; drawReady(); $('tpl-dlg').showModal(); $('tpl-list').scrollTop = 0; }; $('tpl-find').oninput = drawReady;

// ---------- Links and the start ----------
function openHash() {
  const m = location.hash.match(/^#(list|friends)=(.+)$/); if (!m) return; history.replaceState(null, '', location.pathname); const v = GS.unpack(m[2]); if (m[1] === 'friends') { openMates(v); return; }
  const next = Brain.listIn(v, TILE_COLORS), had = !isEmpty(L) && !L.sample; if (!next) { GS.toast('That link is broken, sorry', 2600); return; } if (openList(next)) GS.toast(had ? '👋 Here\'s the shared list. Yours is safe in 📂 My lists' : '👋 Here\'s the shared list', 3200);
}
{ let raw = null; try { raw = localStorage.getItem('tierlist'); L = Brain.repair(JSON.parse(raw)); } catch (e) { L = null; }
  if (!L) { if (raw && raw !== 'null') try { localStorage.setItem('tierlist-broken', raw); } catch (e) {} L = blank('Best snacks'); READY[0].things.forEach(text => addItem({ text })); L.sample = 1; } }
render(); if (L.sample) hold(L.pool[0], true); openHash(); addEventListener('hashchange', openHash);
addEventListener('storage', e => { if (e.key !== 'tierlist' || !e.newValue || document.querySelector('dialog[open]') || drag) return; try { const l = Brain.repair(JSON.parse(e.newValue)); if (l) { L = l; past = []; future = []; held = null; render(); } } catch (x) {} });   // (the same page in another tab: both show the same list)
addEventListener('resize', () => document.body.classList.toggle('long-board', $('board').offsetHeight > innerHeight * .75));
setTimeout(() => { const used = new Set(); for (const k of ['tierlist', 'tierlists', 'tierlist-broken']) for (const m of (localStorage.getItem(k) || '').matchAll(/"pic":"(p\w+)"/g)) used.add(m[1]); Pics.tidy(used); }, 5000);
