'use strict';
// Wildglow, the helper that works beside the page: makes the ground, its light and its triangles, so the picture never waits.
importScripts('core.js', 'land.js', 'world.js', 'mesh.js');
let w = null, cx = 0, cz = 0, R = 5, todo = [], on = false, run = 0; const sent = new Set(), ch = new MessageChannel(), K = WG.ckey;
const again = () => { if (!on) { on = true; ch.port2.postMessage(0); } };
const plan = () => { todo = []; for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = x * x + z * z; if (d <= (R + .5) * (R + .5) && !sent.has(K(cx + x, cz + z))) todo.push([d, cx + x, cz + z]); } todo.sort((a, b) => b[0] - a[0]); for (const c of [...w.map.values()]) if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > R + 3) { w.drop(c); sent.delete(K(c.cx, c.cz)); } again(); };
const pack = secs => secs.filter(s => s.buf).map(s => s.buf.buffer);
const redraw = () => { for (const c of w.touched) { if (!c.dirty) continue; if (sent.has(K(c.cx, c.cz))) { const secs = WG.mesh(w, c, c.dirty), l = c.l.slice(); postMessage({ t: 'mesh', run, cx: c.cx, cz: c.cz, secs, l }, [...pack(secs), l.buffer]); } c.dirty = 0; } w.touched.clear(); };
ch.port1.onmessage = () => {
  on = false; if (!w) return; const j = todo.pop(); if (!j) return; const [, x, z] = j;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!w.chunkAt(x + a, z + b)) { w.ensure(x + a, z + b); if (a || b) { todo.push(j); again(); return; } }   // one piece of work at a time, so changes are never kept waiting
  const c = w.chunkAt(x, z), secs = WG.mesh(w, c), b = c.b.slice(), l = c.l.slice(); c.dirty = 0; sent.add(K(x, z)); postMessage({ t: 'chunk', run, cx: x, cz: z, b, l, secs, left: todo.length }, [b.buffer, l.buffer, ...pack(secs)]); again();
};
onmessage = e => {
  const m = e.data;
  if (m.t === 'init') { run = m.run; w = new WG.World(new WG.Land(m.seed)); w.track = true; w.touched = new Set(); sent.clear(); for (const [k, list] of m.edits || []) { const q = new Map(); for (let i = 0; i < list.length; i += 2) q.set(list[i], list[i + 1]); w.edits.set(k, q); } cx = m.cx; cz = m.cz; R = m.r; plan(); }
  else if (!w) return; else if (m.t === 'at') { cx = m.cx; cz = m.cz; R = m.r; plan(); }
  else if (m.t === 'set') { for (let i = 0; i < m.list.length; i += 4) w.set(m.list[i], m.list[i + 1], m.list[i + 2], m.list[i + 3]); redraw(); }
};
