'use strict';
/* Chunkworks, part 7: what stays on this device and what leaves the page. The shelf with all your builds, links, pictures, films, and files for 3D printers */
{
const Y = globalThis.Y, A = Y.app, { SHAPES, MAT } = Y, KEY = 'chunkworks', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), slice = () => new Promise(r => setTimeout(r));

/* ---------- pictures ----------
   A picture of a world as a canvas, drawn by the same graphics code as the page. o: cam or yaw + pitch · scene (another world) · hour · bare (nothing behind it) · back (a color behind it) · into (draw into this) */
A.shot = (W, H, o = {}) => {
  const V = A.view, gl = V.gl, sc = o.scene || A.scene, w = sc.world, ow = V.canvas.width, oh = V.canvas.height, most = Math.min(4096, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)), k = Math.min(o.sharp || 2, most / W, most / H); let cam = o.cam;
  if (!cam) { const q = Y.frame(w.bounds() || [0, 0, 0, w.W - 1, 2, w.D - 1], o.yaw ?? .72, o.pitch ?? .42, 30, W / H, .93, .93); cam = Y.camera(A.eyeOf(q), q.yaw, q.pitch, 30, W / H, { near: Math.max(.3, q.dist * .02) }); }
  V.size(Math.round(W * k), Math.round(H * k)); V.draw(sc, cam, o.scene && !o.mood ? Y.light(o.hour ?? 10.5) : A.light(o.hour), { time: o.time || 0, solid: o.board ? A.board(w) : [], fog: [1e4, 2e4, 0], bare: o.bare });
  let g = o.into; if (!g) { const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); } g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, W, H); if (o.back) { g.fillStyle = o.back; g.fillRect(0, 0, W, H); } g.drawImage(V.canvas, 0, 0, W, H); V.size(ow, oh); A.need(); return g.canvas;
};
A.sceneOf = m => A.ghostOf(m.w, m.h, m.d, g => { for (let i = 0; i < m.cells.length; i++) if (m.cells[i]) g.set(i % m.w, i / (m.w * m.d) | 0, (i / m.w | 0) % m.d, m.cells[i]); });
const pics = {}; A.modelPic = (id, px = 260) => { if (!pics[id]) { const s = A.sceneOf(Y.build(id)); pics[id] = A.shot(px, px, { scene: s, bare: true, yaw: .62, pitch: .36, sharp: 2 }).toDataURL('image/webp', .86); s.free(); } return pics[id]; };
/* only the blocks, without what they stand on */
A.alone = () => { const w = A.world, b = w.bounds() || [0, 0, 0, 0, 0, 0]; return A.ghostOf(b[3] - b[0] + 1, b[4] - b[1] + 1, b[5] - b[2] + 1, g => { w.each((x, y, z, v) => g.set(x - b[0], y - b[1], z - b[2], v)); }); };

/* ---------- the shelf: all builds, in the browser's own database. When that's not allowed (some private windows), they stay until the page closes ---------- */
let opened = null; const mem = new Map();
const db = () => opened || (opened = new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('builds', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(Error('blocked')); }));
const ask = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('builds', mode), q = f(t.objectStore('builds')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
A.shelf = {
  all: () => ask('readonly', s => s.getAll()).catch(() => [...mem.values()]).then(l => l.filter(b => b && b.id && b.bytes instanceof Uint8Array).sort((a, b) => b.at - a.at)),
  get: id => ask('readonly', s => s.get(id)).catch(() => mem.get(id)), put: b => ask('readwrite', s => s.put(b)).catch(() => { mem.set(b.id, b); }), del: id => ask('readwrite', s => s.delete(id)).catch(() => { mem.delete(id); }),
};
let timer = 0, picAt = -1e9;
const metaOf = w => ({ hour: w.meta.hour, sky: w.meta.sky || '', folk: w.meta.folk | 0 });
A.save = async loud => {
  clearTimeout(timer); const F = A.file, w = A.world; if (!F || !w || !F.dirty && !loud) return; F.dirty = false; if (!w.count && !F.saved && !loud) return; const bytes = Y.pack(w);
  if (!A.walk && !document.hidden && (!F.pic || loud || performance.now() - picAt > 9000)) { picAt = performance.now(); F.pic = A.shot(288, 180, { board: true, sharp: 1.5 }).toDataURL('image/webp', .8); }
  const b = { id: F.id, name: F.name, made: F.made, at: Date.now(), n: w.count, bytes, pic: F.pic || '', meta: metaOf(w), guide: F.guide || null, day: F.day || 0 }; F.saved = true;
  try { GS.store.set(KEY + '-last', { id: b.id, at: b.at, name: b.name, made: b.made, meta: b.meta, guide: b.guide, day: b.day, b: bytes.length < 120000 ? Y.toText(bytes) : '' }); } catch (e) {} await A.shelf.put(b); if (loud) GS.toast('Saved on this device.');
};
A.on.change = () => { const F = A.file; if (!F) return; F.dirty = true; clearTimeout(timer); timer = setTimeout(() => A.save(), 1500); if (A.on.built) A.on.built(); };
GS.leaving(() => { A.save(); });
/* what you built last, or null */
A.lastBuild = async () => { const l = GS.store.get(KEY + '-last', null); if (!l || typeof l !== 'object' || typeof l.id !== 'string') return null; const b = await Promise.race([A.shelf.get(l.id), new Promise(r => setTimeout(r, 700))]).catch(() => null); if (b && b.bytes && !(l.b && l.at > b.at + 5)) return b; try { return l.b ? { ...l, bytes: Y.fromText(l.b) } : null; } catch (e) { return null; } };
const tidy = (m, w) => { m = m && typeof m === 'object' ? m : {}; w.meta = { hour: Number.isFinite(+m.hour) && m.hour !== null && m.hour !== '' ? clamp(+m.hour, 0, 24) : 10.5, sky: ['rain', 'snow', 'fire'].includes(m.sky) ? m.sky : '', folk: clamp(m.folk | 0, 0, 20) }; return w; };
A.worldOf = b => tidy(b.meta, Y.unpack(b.bytes));

/* ---------- links and files that carry a whole build. Everything that comes in is checked by Y.unpack ---------- */
A.link = () => { const w = A.world, m = metaOf(w); return location.href.split('#')[0] + '#b=' + Y.toText(Y.pack(w)) + (Number.isFinite(m.hour) && m.hour !== 10.5 ? '&h=' + (+m.hour).toFixed(1) : '') + (m.sky ? '&w=' + m.sky : '') + (m.folk ? '&p=' + m.folk : '') + '&n=' + encodeURIComponent(A.file.name); };
A.readLink = hash => { if (!/^#b=/.test(hash)) return null; try { if (hash.length > 600000) throw Error('too long'); const q = {}; for (const p of hash.slice(1).split('&')) { const i = p.indexOf('='); q[p.slice(0, i)] = p.slice(i + 1); } const w = tidy({ hour: q.h, sky: q.w, folk: q.p }, Y.unpack(Y.fromText(q.b))); let name = ''; try { name = decodeURIComponent(q.n || ''); } catch (e) {} return { w, name: name.replace(/\s+/g, ' ').trim().slice(0, 40) }; } catch (e) { return { bad: true }; } };
A.fileText = () => JSON.stringify({ chunkworks: 1, name: A.file.name, meta: metaOf(A.world), b: Y.toText(Y.pack(A.world)) });
A.readFile = text => { const o = JSON.parse(text); if (!o || o.chunkworks !== 1 || typeof o.b !== 'string') throw Error('not a build'); return { w: tidy(o.meta, Y.unpack(Y.fromText(o.b))), name: String(o.name || '').slice(0, 40) }; };
A.slug = () => (A.file.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'build';
A.download = (blob, name) => { const a = A.el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
/* on phones: the phone's own share menu (it can save to the photos too). On computers: a download */
A.give = async (blob, name) => { const f = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } A.download(blob, name); };

/* ---------- files for 3D printers and other 3D programs ----------
   All sides of a build that can be seen from outside. f gets the corners in blocks, the direction and the material */
Y.outside = (w, f, water) => { const no = v => !v || v === 0xFFFF || !water && MAT[v & 255].liq, sh = v => v >> 8 > 63 ? 0 : v >> 8; w.each((x, y, z, v, i) => { if (no(v)) return; const s = sh(v), S = SHAPES[s]; for (const p of S.pieces) { if (p.side >= 0 && !(y === 0 && p.side === 3)) { const n = w.data[i + w.off[p.side]]; if (!no(n)) { const q = sh(n), N = SHAPES[q]; if (S.cov[p.side] === 0xFFFF && N.cov[p.side ^ 1] === 0xFFFF || q === s && S.cov[p.side] === S.cov[p.side ^ 1]) continue; } } f(p.pts.map(c => [x + c[0] / 16, y + c[1] / 16, z + c[2] / 16]), p.n, v & 255); } }); };
/* STL: only triangles, in millimeters, with "up" where printers have it */
Y.stl = (w, mm) => {
  let n = 0; Y.outside(w, p => { n += p.length - 2; }); const buf = new ArrayBuffer(84 + n * 50), d = new DataView(buf); 'Chunkworks'.split('').forEach((c, i) => d.setUint8(i, c.charCodeAt(0))); d.setUint32(80, n, true); let o = 84;
  Y.outside(w, (p, ni) => { const N = Y.NORMALS[ni]; for (let k = 1; k < p.length - 1; k++) { for (const v of [N, p[0], p[k], p[k + 1]]) { const m = v === N ? 1 : mm; d.setFloat32(o, v[0] * m, true); d.setFloat32(o + 4, -v[2] * m, true); d.setFloat32(o + 8, v[1] * m, true); o += 12; } o += 2; } }); return { buf, n };
};
/* OBJ: every corner has its color, and every material its name */
Y.obj = w => { const by = new Map(); let n = 0; Y.outside(w, (p, ni, m) => { if (!by.has(m)) by.set(m, []); by.get(m).push(p); }, true); const out = ['# made with Chunkworks']; for (const [m, l] of by) { const c = Y.sample[m].map(v => v.toFixed(3)).join(' '); out.push('g ' + MAT[m].name.replace(/\W+/g, '_')); for (const p of l) { for (const v of p) out.push('v ' + v.map(a => +a.toFixed(4)).join(' ') + ' ' + c); out.push('f ' + p.map((_, i) => n + i + 1).join(' ')); n += p.length; } } return out.join('\n') + '\n'; };

/* ---------- GIF, written by hand: 255 colors that fit the film best, and only what changes from picture to picture ---------- */
const colorsOf = hist => {
  const used = [], ch = [i => i >> 10, i => i >> 5 & 31, i => i & 31]; for (let i = 0; i < 32768; i++) if (hist[i]) used.push(i);
  const box = l => { const lo = [31, 31, 31], hi = [0, 0, 0]; let n = 0; for (const i of l) { n += hist[i]; for (let c = 0; c < 3; c++) { const v = ch[c](i); if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } } const r = hi.map((v, c) => (v - lo[c]) * [1, 1.25, .8][c]), a = r.indexOf(Math.max(...r)); return { l, n, a, s: r[a] * Math.sqrt(n) }; }, all = [box(used)];
  while (all.length < 255) { let b = 0; for (let i = 1; i < all.length; i++) if (all[i].s > all[b].s) b = i; const x = all[b]; if (x.s <= 0) break; x.l.sort((p, q) => ch[x.a](p) - ch[x.a](q)); let k = 0, n = 0; do n += hist[x.l[k++]]; while (k < x.l.length - 1 && n < x.n / 2); all.splice(b, 1, box(x.l.slice(0, k)), box(x.l.slice(k))); }
  const pal = new Uint8Array(768), map = new Int16Array(32768).fill(-1); all.forEach((b, i) => { const s = [0, 0, 0]; for (const c of b.l) { map[c] = i; for (let k = 0; k < 3; k++) s[k] += ch[k](c) * hist[c]; } for (let k = 0; k < 3; k++) pal[i * 3 + k] = Math.round(s[k] / b.n * 255 / 31); });
  return { pal, find(c) { let i = map[c]; if (i < 0) { const r = ch[0](c) * 8.2, g = ch[1](c) * 8.2, b = ch[2](c) * 8.2; let best = 1e9; for (let k = 0; k < all.length; k++) { const d = (pal[k * 3] - r) ** 2 + 1.5 * (pal[k * 3 + 1] - g) ** 2 + (pal[k * 3 + 2] - b) ** 2; if (d < best) { best = d; i = k; } } map[c] = i; } return i; } };
};
class Bytes { constructor() { this.a = new Uint8Array(1 << 20); this.n = 0; } put(v) { if (this.n === this.a.length) { const b = new Uint8Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } all(l) { for (const v of l) this.put(v); } two(v) { this.put(v & 255); this.put(v >> 8); } }
const TAB = new Int32Array(1 << 20); let gen = 0;
const lzw = (px, out) => {   // px → codes of 9 to 12 bits, in packets of at most 255 bytes
  let bits = 9, next = 258, acc = 0, n = 0, start = out.n, cur = px[0]; out.put(0); const byte = v => { if (out.n - start === 256) { out.a[start] = 255; start = out.n; out.put(0); } out.put(v); }, code = c => { acc |= c << n; n += bits; while (n >= 8) { byte(acc & 255); acc >>>= 8; n -= 8; } if (next > (1 << bits) - 1 && bits < 12) bits++; };
  if (++gen > 5e5) { TAB.fill(0); gen = 1; } code(256); for (let i = 1; i < px.length; i++) { const k = cur << 8 | px[i], t = TAB[k]; if (t >>> 12 === gen) { cur = t & 4095; continue; } code(cur); if (next < 4096) TAB[k] = gen << 12 | next++; else { code(256); gen++; next = 258; bits = 9; } cur = px[i]; }
  code(cur); code(257); if (n) byte(acc & 255); out.a[start] = out.n - start - 1; out.put(0);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - .47) * 9);
Y.gif = async (W, H, count, ms, draw, tell = () => {}) => {   // draw(i) gives the dots of picture i (RGBA)
  const hist = new Uint32Array(32768), few = Math.min(6, count); for (let f = 0; f < few; f++) { const d = draw(Math.floor(f * count / few)); for (let i = 0; i < d.length; i += 12) hist[(d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3]++; tell(f / few * .1); await slice(); }
  const C = colorsOf(hist), out = new Bytes(), was = new Uint8Array(W * H).fill(255), now = new Uint8Array(W * H), px = new Uint8Array(W * H); out.all([71, 73, 70, 56, 57, 97]); out.two(W); out.two(H); out.all([0xF7, 0, 0]); out.all(C.pal); out.all([0x21, 0xFF, 11, ...'NETSCAPE2.0'].map(c => typeof c === 'string' ? c.charCodeAt(0) : c)); out.all([3, 1, 0, 0, 0]);
  for (let f = 0; f < count; f++) {
    const d = draw(f), q = v => v < 0 ? 0 : v > 255 ? 31 : v >> 3; if (d === null) return null; for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) { const i = k * 4, b = BAYER[(y & 3) * 4 + (x & 3)]; now[k] = C.find(q(d[i] + b) << 10 | q(d[i + 1] + b) << 5 | q(d[i + 2] + b)); px[k] = f && now[k] === was[k] ? 255 : now[k]; } was.set(now);
    out.all([0x21, 0xF9, 4, f ? 5 : 4]); out.two(Math.round(ms / 10)); out.all([255, 0, 0x2C, 0, 0, 0, 0]); out.two(W); out.two(H); out.all([0, 8]); lzw(px, out); tell(.1 + (f + 1) / count * .9); await slice();
  } out.put(0x3B); return out.a.slice(0, out.n);
};

/* ---------- films ----------
   o: kind 'turn' (once around), 'grow' (builds itself, layer by layer) or 'day' (24 hours) · type 'gif' or 'video' · size · alone (without the ground) · to (a canvas to watch it) · stop() */
A.film = async (o, tell) => {
  const W = o.size, H = o.size, world = A.world, hour = world.meta.hour ?? 10.5, sc = o.alone ? A.alone() : A.scene, w = sc.world, b = w.bounds() || [0, 0, 0, w.W - 1, 2, w.D - 1], cut = w.cut, pitch = clamp(A.goal.pitch, .16, .85), yaw = A.goal.yaw, t = [0, 1, 2].map(i => (b[i] + b[i + 3] + 1) / 2); let dist = 0; for (let i = 0; i < 12; i++) dist = Math.max(dist, Y.frame(b, i * Math.PI / 6, pitch, 30, 1, .94, .94).dist);
  const g = o.to.getContext('2d', { willReadFrequently: true }); o.to.width = W; o.to.height = H; const back = g.createLinearGradient(0, 0, 0, H); back.addColorStop(0, '#8fd0ff'); back.addColorStop(1, '#e3f4ff'); let layer = -1;
  const one = (k, s) => { let a = yaw, h = hour; if (o.kind === 'turn') a += k * Math.PI * 2; if (o.kind === 'grow') { a += (k - 1) * 2.2; const n = Math.max(1, Math.ceil(b[1] + (b[4] + 1 - b[1]) * Math.min(1, k * 1.22))); if (n !== layer) { layer = n; w.setCut(n); sc.refresh(); } } if (o.kind === 'day') { h = (hour + k * 24) % 24; a += Math.sin(k * Math.PI * 2) * .3; } const c = { yaw: a, pitch, dist, t }; A.shot(W, H, { scene: sc, mood: true, cam: Y.camera(A.eyeOf(c), a, pitch, 30, 1, { near: Math.max(.3, dist * .02) }), hour: h, time: s, into: g, bare: o.alone && o.kind !== 'day', back: o.alone && o.kind !== 'day' ? back : '', board: !o.alone, sharp: o.type === 'gif' ? 2 : 1.25 }); };
  try {
    if (o.type === 'gif') { const n = o.kind === 'turn' ? 40 : 48; const u = await Y.gif(W, H, n, o.kind === 'turn' ? 90 : 100, i => { if (o.stop()) return null; one(i / (o.kind === 'grow' ? n - 1 : n), i * .09); return g.getImageData(0, 0, W, H).data; }, tell); return u && new Blob([u], { type: 'image/gif' }); }
    const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), secs = 7; one(0, 0); const rec = new MediaRecorder(o.to.captureStream(30), { mimeType: type, videoBitsPerSecond: 9e6 }), parts = [], end = new Promise(r => { rec.onstop = r; }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; rec.start(500); const t0 = performance.now();
    await new Promise(r => { const go = () => { const k = (performance.now() - t0) / 1000 / secs; if (o.stop() || k >= 1) { one(o.kind === 'grow' ? 1 : .999, secs); return r(); } one(k, k * secs); tell(k); requestAnimationFrame(go); }; requestAnimationFrame(go); }); rec.stop(); await end; return o.stop() ? null : new Blob(parts, { type: type.split(';')[0] });
  } finally { if (o.alone) sc.free(); else { w.setCut(cut); A.need(); } }
};
A.canFilm = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
}
