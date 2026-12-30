'use strict';
// Pixel Patch: keeps your pictures on this device (IndexedDB). After every stroke, without asking.
const DB = (() => {
  const mem = { pics: new Map(), films: new Map() }; let ready;
  const open = () => ready || (ready = new Promise(res => { try { const r = indexedDB.open('pixel-patch', 1); r.onupgradeneeded = () => { r.result.createObjectStore('pics', { keyPath: 'id' }); r.result.createObjectStore('films', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => res(null); } catch (e) { res(null); } }));
  // some private windows have no such storage: then everything stays in memory until the page closes
  const run = (store, mode, fn, plan) => open().then(d => d ? new Promise(res => { try { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q.result); t.onerror = t.onabort = () => { DB.full = true; res(plan(mem[store])); }; } catch (e) { res(plan(mem[store])); } }) : plan(mem[store]));
  return { full: false, put: (x, s = 'pics') => run(s, 'readwrite', o => o.put(x), m => m.set(x.id, x)), get: (id, s = 'pics') => run(s, 'readonly', o => o.get(id), m => m.get(id)), all: () => run('pics', 'readonly', o => o.getAll(), m => [...m.values()]), del: id => Promise.all([run('pics', 'readwrite', o => o.delete(id), m => m.delete(id)), run('films', 'readwrite', o => o.delete(id), m => m.delete(id))]) };
})();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let saveT = 0;
function save() { if (cur.nosave) return; cur.dirty = true; clearTimeout(saveT); saveT = setTimeout(flush, 160); }
const keepFilm = c => DB.put({ id: c.id, film: c.hist.film.map(s => s.all ? { size: s.size, all: s.all } : { i: s.i, b: s.b }) }, 'films');
function flush(now) {
  clearTimeout(saveT); if (!cur.dirty || cur.nosave) { if (now === true && cur.filmT && !cur.nosave && cur.id) { clearTimeout(cur.filmT); keepFilm(cur); } return Promise.resolve(); } cur.dirty = false; if (!cur.id) cur.id = newId(); const c = cur, t = Date.now();
  if (c.kind === 'draw') { let draft = ''; try { const d = doc(); if (window.Files && d.w * d.h * d.frames.length * d.layers.length <= 20000) draft = Files.text(Files.pack(d, c.name)); } catch (e) { /* too big: the other storage has it */ } GS.store.set('pixel-patch-now', { id: c.id, t, draft }); }
  // the film is bigger, so it's written a little later (or at once when the page closes)
  clearTimeout(c.filmT); if (now === true) keepFilm(c); else c.filmT = setTimeout(() => keepFilm(c), 900);
  return DB.put({ id: c.id, name: c.name, folder: c.folder, t, w: doc().w, h: doc().h, doc: doc(), from: c.from || '' });
}
GS.leaving(() => flush(true));
// is this really a picture? Old or broken saves must never break the page
function sane(d) { try { const ok = Number.isInteger(d.w) && Number.isInteger(d.h) && d.w > 0 && d.h > 0 && d.w <= P.MAX && d.h <= P.MAX && d.layers.length > 0 && d.layers.length <= P.MAX_LAYERS && d.frames.length > 0 && d.colors.length <= 256 && d.frames.every(f => f.cels.length === d.layers.length && f.cels.every(c => c instanceof Uint8Array && c.length === d.w * d.h)); if (!ok) return null; return { ...d, f: P.clamp(d.f | 0, 0, d.frames.length - 1), l: P.clamp(d.l | 0, 0, d.layers.length - 1), pal: Array.isArray(d.pal) && d.pal.length ? d.pal : PALS.all[0].list }; } catch (e) { return null; } }
function start(session) { settle(); flush(); cur = session; live = null; sel = null; cursor = null; S.wrap = false; view.pad = 0; studio.classList.toggle('task', !!cur.task); studio.classList.toggle('numbers', cur.kind === 'numbers'); $('#overlay').classList.remove('show'); $('#hint').classList.remove('show'); studio.classList.toggle('film', doc().frames.length > 1); if (S.exact) cursor = { x: doc().w >> 1, y: doc().h >> 1, big: true }; $('#pal').dataset.key = ''; view.fitted = true; view.set(doc().w, doc().h); view.fit(); drawTools(); buttons(); swatches(); if (window.Film) Film.draw(); if (window.Layers) Layers.draw(); refresh(); }
async function openPic(rec) { const d = sane(rec.doc); if (!d) return hint('This picture is broken and can’t be opened.'); const f = await DB.get(rec.id, 'films'); let film = f && Array.isArray(f.film) && f.film.length && f.film[0].all ? f.film : null; start({ kind: 'draw', id: rec.id, name: rec.name || '', folder: rec.folder || '', hist: new P.History(d, film) }); GS.store.set('pixel-patch-now', { id: rec.id, t: rec.t }); tab('draw'); }
function newPic(w, h, pal, name = '') { start({ kind: 'draw', id: '', name, folder: '', hist: new P.History(P.make(w, h, pal || PALS.get(S.pal).list)) }); GS.store.set('pixel-patch-now', {}); tab('draw'); }

// the four parts of the page
let back = null; // your own picture waits here while you play
function side(session) { if (cur.kind === 'draw') { settle(); flush(); back = cur; back.S = { ...S }; } start(session); main.dataset.on = 'draw'; view.size(); view.fit(); refresh(); scrollTo(0, 0); }
function tab(name) { if (name !== 'draw') { settle(); flush(); } if (cur.kind !== 'draw' && back) { if (cur.stop) cur.stop(); if (back.S) Object.assign(S, back.S, { areas: S.areas }); keep(); start(back); back = null; } main.dataset.on = name; document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === name); b.setAttribute('aria-pressed', b.dataset.tab === name); }); if (name === 'draw') { view.size(); refresh(); } else if (window[{ learn: 'Learn', play: 'Play', pics: 'Pics' }[name]]) window[{ learn: 'Learn', play: 'Play', pics: 'Pics' }[name]].show(); scrollTo(0, 0); }
document.querySelectorAll('#tabs button').forEach(b => { b.onclick = () => { GS.sfx('click'); tab(b.dataset.tab); }; });

async function boot() {
  S.wrap = false; theme(); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style', 'class'] }); drawTools(); buttons(); swatches();
  const now = GS.store.get('pixel-patch-now', null); if (window.Links && await Links.boot()) return;
  if (now && now.id) { const rec = await DB.get(String(now.id)); let d = null; if (now.draft && window.Files && (!rec || rec.t < now.t)) try { d = Files.unpack(Files.bytes(now.draft)).doc; } catch (e) { d = null; } if (doc().frames[0].cels[0].some(Boolean)) return; if (d && !rec) openPic({ id: now.id, doc: d, t: now.t }); else if (rec) { if (d) rec.doc = { ...d, pal: rec.doc.pal || d.pal }; openPic(rec); } }
  else hint('Draw something! The other half draws itself.', 6000);
}
window.__t = { get doc() { return doc(); }, S, view, get cur() { return cur; }, get sel() { return sel; }, get cursor() { return cursor; } };
addEventListener('load', boot);
