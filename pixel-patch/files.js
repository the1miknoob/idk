'use strict';
// Pixel Patch: writes PNG, GIF, SVG, icons and sprite sheets byte by byte, and packs pictures into short texts for links.
// A picture to export is { w, h, data } with data = Uint32Array (alpha, blue, green, red), like PX.compose makes it.
const Files = (() => {
  const P = typeof PX !== 'undefined' ? PX : require('./core.js');
  class Bytes { constructor(n = 1024) { this.a = new Uint8Array(n); this.n = 0; } push(...v) { for (const x of v) this.one(x); } one(x) { if (this.n === this.a.length) { const b = new Uint8Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = x; } all(v) { for (let i = 0; i < v.length; i++) this.one(v[i]); } u16(v) { this.push(v & 255, v >> 8 & 255); } u32(v) { this.push(v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255); } text(s) { for (const c of s) this.one(c.charCodeAt(0)); } done() { return this.a.slice(0, this.n); } }

  // ---- squeezing: looks for repeats and writes them short, in the way every PNG reader knows (zlib, fixed codes)
  const CODE = [], turned = (v, n) => { let r = 0; while (n--) { r = r * 2 + (v & 1); v >>= 1; } return r; };
  for (let i = 0; i < 288; i++) { const [v, n] = i < 144 ? [48 + i, 8] : i < 256 ? [400 + i - 144, 9] : i < 280 ? [i - 256, 7] : [192 + i - 280, 8]; CODE.push([turned(v, n), n]); }
  const LEN = [], DIST = []; { let b = 3; for (let i = 0; i < 28; i++) { const e = i < 8 ? 0 : (i >> 2) - 1; LEN.push([b, e]); b += 1 << e; } LEN.push([258, 0]); b = 1; for (let i = 0; i < 30; i++) { const e = i < 4 ? 0 : (i >> 1) - 1; DIST.push([b, e]); b += 1 << e; } }
  const find = (list, v) => { let a = 0, b = list.length - 1; while (a < b) { const m = a + b + 1 >> 1; if (list[m][0] <= v) a = m; else b = m - 1; } return a; };
  function zip(s) {
    const o = new Bytes(s.length / 4 + 64), N = s.length, head = new Int32Array(32768).fill(-1), prev = new Int32Array(N); let hold = 0, n = 0;
    const bits = (v, c) => { hold |= v << n; n += c; while (n > 7) { o.one(hold & 255); hold >>>= 8; n -= 8; } }, hash = i => (s[i] << 10 ^ s[i + 1] << 5 ^ s[i + 2]) & 32767, add = i => { if (i + 2 < N) { const h = hash(i); prev[i] = head[h]; head[h] = i; } };
    o.push(0x78, 0x9c); bits(3, 3);
    for (let i = 0; i < N;) {
      let best = 0, at = 0; if (i + 2 < N) for (let j = head[hash(i)], tries = 32; j >= 0 && i - j <= 32768 && tries--; j = prev[j]) { let k = 0; while (k < 258 && i + k < N && s[j + k] === s[i + k]) k++; if (k > best) { best = k; at = i - j; if (k === 258) break; } }
      if (best < 3) { bits(...CODE[s[i]]); add(i++); continue; }
      const l = best === 258 ? 28 : find(LEN, best), d = find(DIST, at); bits(...CODE[257 + l]); bits(best - LEN[l][0], LEN[l][1]); bits(turned(d, 5), 5); bits(at - DIST[d][0], DIST[d][1]);
      if (best < 40) for (let k = 0; k < best; k++) add(i + k); else { add(i); add(i + best - 2); add(i + best - 1); } i += best;
    }
    bits(...CODE[256]); if (n) bits(0, 8 - n); let a = 1, b = 0; for (let i = 0; i < N; i++) { a += s[i]; b += a; if ((i & 2047) === 2047) { a %= 65521; b %= 65521; } } o.u32((b % 65521 << 16 | a % 65521) >>> 0); return o.done();
  }
  const CRC = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ i >>> 1 : i >>> 1; return i; }); function crc(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; }

  // the list of all colors in some pictures, or null when there are more than 256
  function table(list) { const m = new Map(); for (const a of list) { let last = -1; for (let i = 0; i < a.length; i++) { if (a[i] === last) continue; last = a[i]; if (!m.has(last)) { if (m.size > 255) return null; m.set(last, m.size); } } } return m; }
  function png(im, k = 1, full = false) { // k: how many dots wide one block gets
    const { w, h, data } = im, W = w * k, H = h * k, o = new Bytes(4096), m = full ? null : table([data]), size = m ? 1 : 4, raw = new Uint8Array((W * size + 1) * H); let at = 0;
    const part = (name, body) => { const b = new Uint8Array(body.length + 4); for (let i = 0; i < 4; i++) b[i] = name.charCodeAt(i); b.set(body, 4); o.u32(body.length); o.all(b); o.u32(crc(b)); };
    for (let y = 0; y < h; y++) { raw[at++] = 0; for (let x = 0; x < w; x++) { const c = data[y * w + x], v = m && m.get(c); for (let j = 0; j < k; j++) if (m) raw[at++] = v; else { raw[at++] = c & 255; raw[at++] = c >> 8 & 255; raw[at++] = c >> 16 & 255; raw[at++] = c >>> 24; } } for (let j = 1; j < k; j++) { raw[at] = 2; at += W * size + 1; } } // 2 = "same as the row above"
    o.push(137, 80, 78, 71, 13, 10, 26, 10); const head = new Bytes(16); head.u32(W); head.u32(H); head.push(8, m ? 3 : 6, 0, 0, 0); part('IHDR', head.done());
    if (m) { const c = [...m.keys()]; part('PLTE', Uint8Array.from(c.flatMap(v => [v & 255, v >> 8 & 255, v >> 16 & 255]))); if (c.some(v => v >>> 24 < 255)) part('tRNS', Uint8Array.from(c, v => v >>> 24)); }
    part('IDAT', zip(raw)); part('IEND', new Uint8Array(0)); return o.done();
  }
  function gif(frames, w, h, k = 1) { // frames: [{ data, ms }], plays forever
    let pics = frames.map(f => f.data.map(v => v >>> 24 < 128 ? 0 : (v | 0xff000000) >>> 0)), m = table(pics); const clear = pics.some(p => p.includes(0));
    if (!m || (m.size > 255 && clear && !m.has(0))) { // too many colors: the most used ones stay, the others move to the closest
      const n = new Map(); pics.forEach(p => p.forEach(v => n.set(v, (n.get(v) || 0) + 1))); n.delete(0); const top = [...n].sort((a, b) => b[1] - a[1]).slice(0, 255).map(x => x[0]), rgb = top.map(P.rgb), to = new Map([[0, 0]]); for (const v of n.keys()) to.set(v, top[P.near(rgb, P.rgb(v))]); pics = pics.map(p => p.map(v => to.get(v))); m = table(pics);
    }
    const o = new Bytes(4096), list = [...m.keys()], depth = Math.max(1, Math.ceil(Math.log2(list.length))), none = m.has(0) ? m.get(0) : -1; o.text('GIF89a'); o.u16(w * k); o.u16(h * k); o.push(0xf0 | depth - 1, 0, 0); for (let i = 0; i < 1 << depth; i++) { const v = list[i] || 0; o.push(v & 255, v >> 8 & 255, v >> 16 & 255); }
    o.push(0x21, 0xff, 11); o.text('NETSCAPE2.0'); o.push(3, 1, 0, 0, 0);
    pics.forEach((p, f) => {
      let a = 0, b = 0, c = w - 1, d = h - 1; if (f && !clear) { const q = pics[f - 1]; a = w; b = h; c = d = -1; for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) { const x = i % w, y = (i - x) / w; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } if (c < 0) a = b = c = d = 0; } // only the part that changed
      o.push(0x21, 0xf9, 4, (clear ? 8 : 4) | (none >= 0 ? 1 : 0)); o.u16(Math.max(2, Math.round(frames[f].ms / 10))); o.push(none >= 0 ? none : 0, 0, 0x2c); o.u16(a * k); o.u16(b * k); o.u16((c - a + 1) * k); o.u16((d - b + 1) * k); o.push(0);
      const min = Math.max(2, depth), stop = 1 << min; let size = min + 1, next = stop + 2, dict = new Map(), hold = 0, n = 0, block = []; o.push(min);
      const code = v => { hold |= v << n; n += size; while (n > 7) { block.push(hold & 255); hold >>>= 8; n -= 8; if (block.length === 255) { o.one(255); o.all(block); block = []; } } }; code(stop); let pre = -1;
      for (let y = b; y <= d; y++) for (let j = 0; j < k; j++) for (let x = a; x <= c; x++) { const v = m.get(p[y * w + x]); for (let i = 0; i < k; i++) { if (pre < 0) { pre = v; continue; } const key = pre * 256 + v, hit = dict.get(key); if (hit !== undefined) { pre = hit; continue; } code(pre); if (next < 4096) { if (next === 1 << size) size++; dict.set(key, next++); } else { code(stop); dict = new Map(); size = min + 1; next = stop + 2; } pre = v; } }
      code(pre); if (next === 1 << size && size < 12) size++; code(stop + 1); if (n) block.push(hold & 255); if (block.length) { o.one(block.length); o.all(block); } o.one(0);
    });
    o.one(0x3b); return o.done();
  }
  // all frames in one picture, side by side
  function sheet(pics, w, h, cols = pics.length) { const rows = Math.ceil(pics.length / cols), W = w * cols, data = new Uint32Array(W * h * rows); pics.forEach((p, i) => { const X = i % cols * w, Y = Math.floor(i / cols) * h; for (let y = 0; y < h; y++) data.set(p.subarray(y * w, y * w + w), (Y + y) * W + X); }); return { w: W, h: h * rows, data }; }
  function square(im) { const n = Math.max(im.w, im.h), data = new Uint32Array(n * n), a = n - im.w >> 1, b = n - im.h >> 1; for (let y = 0; y < im.h; y++) data.set(im.data.subarray(y * im.w, (y + 1) * im.w), (y + b) * n + a); return { w: n, h: n, data }; }
  // every cell as a real block: darker edge below, light on top, a small gap around it
  function blocks(im, k = 16) { const { w, h } = im, W = w * k, data = new Uint32Array(W * h * k), gap = Math.max(1, Math.round(k / 14)), low = Math.max(1, Math.round(k * .2)), top = Math.max(1, Math.round(k * .08)), mix = (v, t, q) => { let r = v & 0xff000000; for (const s of [0, 8, 16]) r |= Math.round((v >> s & 255) * (1 - q) + (t >> s & 255) * q) << s; return r >>> 0; }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = im.data[y * w + x]; if (!(c >>> 24)) continue; const dark = mix(c, 0x201010, .26), light = mix(c, 0xffffff, .24); for (let j = 0; j < k - gap; j++) for (let i = 0; i < k - gap; i++) { if ((i === 0 || i === k - gap - 1) && (j === 0 || j === k - gap - 1) && k > 7) continue; data[(y * k + j) * W + x * k + i] = j >= k - gap - low ? dark : j < top ? light : c; } } return { w: W, h: h * k, data }; }
  function svg(im) { // cells next to each other become one bar, bars below each other one box
    const { w, h, data } = im, by = new Map(); let open = new Map(); const end = (r, y) => { const s = `M${r.x} ${r.y}h${r.n}v${y - r.y}h${-r.n}z`; by.set(r.c, (by.get(r.c) || '') + s); };
    for (let y = 0; y <= h; y++) { const now = new Map(); if (y < h) for (let x = 0; x < w;) { const c = data[y * w + x]; let n = 1; while (x + n < w && data[y * w + x + n] === c) n++; if (c >>> 24) { const key = x + ',' + n + ',' + c; now.set(key, open.get(key) || { x, y, n, c }); } x += n; } for (const [key, r] of open) if (!now.has(key)) end(r, y); open = now; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 16}" height="${h * 16}" shape-rendering="crispEdges">` + [...by].map(([c, d]) => `<path fill="${P.hex(P.rgb(c))}"${c >>> 24 < 255 ? ` fill-opacity="${((c >>> 24) / 255).toFixed(3)}"` : ''} d="${d}"/>`).join('') + '</svg>';
  }
  function ico(im) { const s = square(im), sizes = [1, 2, 3, 4, 6, 8, 12, 16, 32].filter(k => s.w * k <= 256 && s.w * k >= 16).slice(-3), pics = (sizes.length ? sizes : [1]).map(k => [s.w * k, png(s, k, true)]), o = new Bytes(1024); let at = 6 + 16 * pics.length; o.u16(0); o.u16(1); o.u16(pics.length); const le = v => o.push(v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24); for (const [n, b] of pics) { o.push(n & 255, n & 255, 0, 0); o.u16(1); o.u16(32); le(b.length); le(at); at += b.length; } pics.forEach(p => o.all(p[1])); return o.done(); }

  // ---- packing: guesses each block from its neighbors and only writes down how good the guess was.
  // Writing and reading go through the same function (walk), so they can't drift apart
  const model = n => ({ p: new Uint16Array(n).fill(32768), n: new Uint8Array(n) }), learn = (m, i, v) => { const r = 1 / (m.n[i] + 1.6); m.p[i] = Math.max(60, Math.min(65476, m.p[i] + (v ? 65535 - m.p[i] : -m.p[i]) * r)); if (m.n[i] < 28) m.n[i]++; };
  class Pen { constructor() { this.a = 0; this.b = 0xffffffff; this.o = new Bytes(256); } bit(m, i, v) { const mid = this.a + Math.floor((this.b - this.a) / 65536) * m.p[i]; if (v) this.b = mid; else this.a = mid + 1; learn(m, i, v); while (((this.a ^ this.b) & 0xff000000) === 0) { this.o.one(this.b >>> 24); this.a = this.a << 8 >>> 0; this.b = (this.b << 8 | 255) >>> 0; } return v; } done() { if (this.a) this.o.one((this.a >>> 24) + 1); return this.o.done(); } }
  class Eye { constructor(b) { this.a = 0; this.b = 0xffffffff; this.s = b; this.i = 0; this.x = 0; for (let k = 0; k < 4; k++) this.x = (this.x << 8 | this.next()) >>> 0; } next() { if (this.i > this.s.length + 8) throw new Error('short'); return this.s[this.i++] || 0; } bit(m, i) { const mid = this.a + Math.floor((this.b - this.a) / 65536) * m.p[i], v = this.x <= mid ? 1 : 0; if (v) this.b = mid; else this.a = mid + 1; learn(m, i, v); while (((this.a ^ this.b) & 0xff000000) === 0) { this.a = this.a << 8 >>> 0; this.b = (this.b << 8 | 255) >>> 0; this.x = (this.x << 8 | this.next()) >>> 0; } return v; } }
  function walk(io, src) {
    const d = src || {}, even = { p: new Uint16Array(1), n: new Uint8Array(1) }, num = (bits, v = 0) => { let r = 0; for (let i = bits - 1; i >= 0; i--) { even.p[0] = 32768; r = r * 2 + io.bit(even, 0, v >>> i & 1); } return r; };
    const word = s => { const b = src ? new TextEncoder().encode([...(s || '')].slice(0, 40).join('')) : [], n = num(8, b.length), out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = num(8, b[i]); return new TextDecoder().decode(out); };
    if (num(4, 1) !== 1) throw new Error('version'); const name = word(d.name), folder = word(d.folder), w = num(7, d.w - 1) + 1, h = num(7, d.h - 1) + 1, L = num(3, src && d.layers.length - 1) + 1, F = num(6, src && d.frames.length - 1) + 1, C = num(8, src && d.colors.length - 1), colors = [0]; if (F > P.MAX_FRAMES) throw new Error('frames');
    for (let i = 1; i <= C; i++) colors.push(num(24, src && d.colors[i])); const pal = [], N = num(7, src && d.keep ? Math.min(127, d.pal.length) : 0); for (let i = 0; i < N; i++) pal.push(num(24, src && d.pal[i]));
    const layers = Array.from({ length: L }, (_, i) => { const l = src ? d.layers[i] : 0; return { show: !!num(1, l && l.show), alpha: (num(2, l && Math.round(l.alpha * 4) - 1) + 1) / 4, name: L > 1 ? word(l && l.name) : 'Layer 1' }; }), bits = Math.ceil(Math.log2(C + 1)), same = model(1), gap = model(64), left = model(64), up = model(16), tree = model(512), frames = []; let sum = 7, ms = 15;
    for (let f = 0; f < F; f++) {
      if (!io.bit(same, 0, src && Math.round(d.frames[f].ms / 10) === ms ? 1 : 0)) ms = num(8, src && Math.max(2, Math.min(255, Math.round(d.frames[f].ms / 10)))); const cels = [];
      for (let l = 0; l < L; l++) {
        const c = src ? d.frames[f].cels[l] : new Uint8Array(w * h), o = f ? frames[f - 1].cels[l] : null;
        for (let i = 0; i < c.length; i++) {
          const x = i % w, a = x ? c[i - 1] : i >= w ? c[i - w] : 0, b = i >= w ? c[i - w] : a, e = x && i >= w ? c[i - w - 1] : b, g = i >= w && x < w - 1 ? c[i - w + 1] : b, v = c[i]; let r = -1, q = -1;
          if (o) { q = o[i]; const k = (x && o[i - 1] !== a ? 1 : 0) + (i >= w && o[i - w] !== b ? 2 : 0) + (x < w - 1 && i >= w && o[i - w + 1] !== g ? 4 : 0) + (q === a ? 8 : 0) + (q === b ? 16 : 0); if (io.bit(gap, k, v === q ? 1 : 0)) r = q; }
          if (r < 0 && a !== q && io.bit(left, (a === b ? 1 : 0) + (a === e ? 2 : 0) + (b === g ? 4 : 0) + (b === e ? 8 : 0) + (a === g ? 16 : 0) + (o ? 32 : 0), v === a ? 1 : 0)) r = a;
          if (r < 0 && b !== a && b !== q && io.bit(up, (b === g ? 1 : 0) + (b === e ? 2 : 0) + (a === e ? 4 : 0) + (o ? 8 : 0), v === b ? 1 : 0)) r = b;
          if (r < 0) { let node = 1; for (let k = bits - 1; k >= 0; k--) node = node * 2 + io.bit(tree, node, v >> k & 1); r = node - (1 << bits); if (r > C) throw new Error('color'); }
          c[i] = r; sum = (sum * 31 + r + 1) % 65521;
        }
        cels.push(c);
      }
      frames.push({ ms: ms * 10, cels });
    }
    if (num(16, sum) !== sum) throw new Error('sum'); return { name, folder, doc: { w, h, f: 0, l: L - 1, pal: pal.length ? pal : colors.slice(1), colors, layers, frames } };
  }
  function pack(d, name = '', folder = '', keep = false) { const p = new Pen(), t = P.tidy(d); walk(p, { ...t, frames: t.frames.map(f => ({ ms: f.ms, cels: f.cels })), name, folder, keep }); return p.done(); }
  function unpack(bytes) { if (!bytes || bytes.length < 4) throw new Error('empty'); return walk(new Eye(bytes), null); }
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function text(b) { let s = ''; for (let i = 0; i < b.length; i += 3) { const v = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); s += ABC[v >> 18] + ABC[v >> 12 & 63] + (i + 1 < b.length ? ABC[v >> 6 & 63] : '') + (i + 2 < b.length ? ABC[v & 63] : ''); } return s; }
  function bytes(s) { if (typeof s !== 'string' || !/^[\w-]{4,4000000}$/.test(s)) throw new Error('text'); const o = new Bytes(s.length); let v = 0, n = 0; for (const c of s) { v = (v << 6 | ABC.indexOf(c)) & 0xffffff; n += 6; if (n > 7) { n -= 8; o.one(v >> n & 255); } } return o.done(); }
  // many pictures in one file, for a backup
  function bundle(list) { const o = new Bytes(1 << 16); o.text('PIXPATCH'); for (const x of list) { const b = pack(x.doc, x.name, x.folder, true); o.u32(b.length); o.all(b); } return o.done(); }
  function unbundle(b) { if (String.fromCharCode(...b.slice(0, 8)) !== 'PIXPATCH') throw new Error('file'); const out = []; for (let i = 8; i + 4 <= b.length;) { const n = (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0; if (i + 4 + n > b.length) throw new Error('cut'); out.push(unpack(b.slice(i + 4, i + 4 + n))); i += 4 + n; } return out; }
  return { png, gif, sheet, square, blocks, svg, ico, pack, unpack, text, bytes, bundle, unbundle, table };
})();
if (typeof module !== 'undefined') module.exports = Files; else window.Files = Files;
