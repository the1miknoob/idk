'use strict';
// Pictures never leave this device. They live in the browser's own small database (IndexedDB "tierlist-pics"); a list only remembers which one it uses and how it's cut.
const Pics = (() => {
  const urls = new Map(); let db = null;
  const answer = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('tierlist-pics', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'id' }); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; });
  async function put(blob, w, h) {
    const buf = await blob.arrayBuffer(), id = 'p' + Date.now().toString(36) + Brain.newId(), d = await open();
    await new Promise((ok, no) => { const t = d.transaction('pics', 'readwrite'); t.objectStore('pics').put({ id, buf, type: blob.type, w, h, at: Date.now() }); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error || new Error('no room')); });
    urls.set(id, URL.createObjectURL(blob)); return id;
  }
  async function load(ids) {   // true: there are new ones to show
    const need = [...new Set(ids)].filter(id => !urls.has(id)); if (!need.length) return false;
    try { const s = (await open()).transaction('pics').objectStore('pics'); await Promise.all(need.map(async id => { const r = await answer(s.get(id)); urls.set(id, r ? URL.createObjectURL(new Blob([r.buf], { type: r.type })) : ''); })); } catch (e) { return false; } return true;
  }
  async function tidy(used) {   // throws away pictures no list uses any more (not the ones from today: you may still press undo)
    try { const d = await open(), all = await answer(d.transaction('pics').objectStore('pics').getAllKeys()), t = d.transaction('pics', 'readwrite').objectStore('pics'); for (const id of all) if (!used.has(id)) { const r = await answer(t.get(id)); if (r && Date.now() - r.at > 864e5) t.delete(id); } } catch (e) {}
  }
  const picture = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('not a picture')); im.src = src; });
  const canvas = (im, w, h, white) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); } x.drawImage(im, 0, 0, w, h); return c; };
  async function add(file) {   // makes it small and keeps it → what a thing needs to remember about it
    const url = URL.createObjectURL(file); try {
      const im = await picture(url), W = im.naturalWidth || 512, H = im.naturalHeight || 512, tiny = canvas(im, 24, 24).getContext('2d').getImageData(0, 0, 24, 24).data; let clear = false; for (let i = 3; i < tiny.length; i += 4) if (tiny[i] < 250) clear = true;
      const s = Math.min(1, (clear ? 420 : 640) / Math.max(W, H)), w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s)), c = canvas(im, w, h, !clear), blob = await new Promise(ok => c.toBlob(ok, clear ? 'image/png' : 'image/jpeg', .86));
      try { return { pic: await put(blob, w, h), ar: w / h, cut: [.5, .5, 1] }; }
      catch (e) { if (e && /quota|room|full/i.test(e.name + e.message)) throw Object.assign(new Error('full'), { full: true }); const k = Math.min(W, H), q = document.createElement('canvas'); q.width = q.height = 160; q.getContext('2d').drawImage(im, (W - k) / 2, (H - k) / 2, k, k, 0, 0, 160, 160); return { img: q.toDataURL('image/jpeg', .8) }; }   // (no database here, like in some private windows: a small one goes into the list itself)
    } finally { URL.revokeObjectURL(url); }
  }
  // A cut is [middle x, middle y, zoom]. Zoom 1: the biggest square that fits; smaller: with a border, so all of it is there
  const sides = ar => ar >= 1 ? [ar, 1] : [1, 1 / (ar || 1)], least = ar => 1 / Math.max(...sides(ar));
  function tame(cut, ar) { const S = sides(ar), z = Math.min(5, Math.max(least(ar), +cut?.[2] || 1)); return [0, 1].map(i => { const a = S[i] * z, c = +cut?.[i]; return a <= 1.001 ? .5 : Math.min(1 - .5 / a, Math.max(.5 / a, c >= 0 ? c : .5)); }).concat(z); }
  function place(cut, ar) { const [x, y, z] = tame(cut, ar), [w, h] = sides(ar); return { left: .5 - x * w * z, top: .5 - y * h * z, width: w * z, height: h * z }; }   // (parts of the tile: 1 is its whole side)
  return { add, load, tidy, place, tame, least, picture, url: id => urls.get(id) || '' };
})();
