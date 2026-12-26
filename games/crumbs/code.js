'use strict';
/* Crumbs, part 6: makes a world small enough for a link. It guesses every block from the ones next to it:
   where the guess is right (nearly always) it costs almost nothing. The same program reads and writes. */
const Squeeze = (() => {
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', HEAD = 10;
  function walk(b, n, w, size, bit) {
    const same = new Uint16Array(192).fill(32768), up = new Uint16Array(192).fill(32768), tree = new Uint16Array(768).fill(32768);
    for (let i = 0, miss = 0; i < n; i++) {
      const p = i / size | 0, q = i - p * size, x = q % w, at = i + HEAD, L = x ? b[at - 1] : 0, U = q >= w ? b[at - w] : 0, V = x && q >= w ? b[at - w - 1] : 0, R = q >= w && x < w - 1 ? b[at - w + 1] : 0;
      const e = p ? (x && b[HEAD + q] === b[HEAD + q - 1] ? 1 : 0) : R === U ? 1 : 0, c = p << 6 | (L === U ? 1 : 0) | (U === V ? 2 : 0) | (L === V ? 4 : 0) | e << 3 | (miss & 3) << 4, v = b[at];
      let got;
      if (bit(same, c, v === L)) { got = L; miss <<= 1; }
      else {
        miss = miss << 1 | 1;
        if (U !== L && bit(up, c, v === U)) got = U;
        else { let k = 1; for (let s = 7; s >= 0; s--) k = k << 1 | bit(tree, p << 8 | k, v >> s & 1); got = k & 255; }
      }
      b[at] = got;
    }
  }
  const learn = (t, i, v) => { if (v) t[i] += 65535 - t[i] >> 4; else t[i] -= t[i] >> 4; if (t[i] < 40) t[i] = 40; else if (t[i] > 65495) t[i] = 65495; };
  const middle = (a, z, p) => { const r = z - a; return a + Math.floor(r / 65536) * p + Math.floor((r % 65536) * p / 65536); };
  const shape = b => { const w = (b[1] | b[2] << 8) - 2, h = (b[3] | b[4] << 8) - 2; return [w, w * h]; };
  function pack(bytes) {
    const [w, size] = shape(bytes), out = [bytes.length >= HEAD + size * 3 ? 3 : 2, ...bytes.subarray(0, HEAD)]; let a = 0, z = 0xffffffff;
    walk(bytes.slice(), size * out[0], w, size, (t, i, v) => {
      const m = middle(a, z, t[i]); if (v) z = m; else a = m + 1; learn(t, i, v);
      while (((a ^ z) >>> 24) === 0) { out.push(z >>> 24); a = a * 256 % 4294967296; z = z * 256 % 4294967296 + 255; }
      return v ? 1 : 0;
    });
    for (let k = 0; k < 4; k++) { out.push(Math.floor(a / 16777216) % 256); a = a * 256 % 4294967296; }
    let s = ''; for (let i = 0; i < out.length; i += 3) { const v = out[i] << 16 | (out[i + 1] || 0) << 8 | (out[i + 2] || 0); s += ABC[v >> 18] + ABC[v >> 12 & 63] + (i + 1 < out.length ? ABC[v >> 6 & 63] : '') + (i + 2 < out.length ? ABC[v & 63] : ''); }
    return s;
  }
  function unpack(text) {                               // careful: this text can come from anybody
    if (typeof text !== 'string' || text.length < 20 || text.length > 400000 || /[^\w-]/.test(text)) return null;
    const all = []; for (let i = 0; i < text.length; i += 4) { const [p, q, r, s] = [0, 1, 2, 3].map(k => i + k < text.length ? ABC.indexOf(text[i + k]) : 0), v = p << 18 | q << 12 | r << 6 | s; all.push(v >> 16 & 255, v >> 8 & 255, v & 255); }
    const planes = all[0], head = all.slice(1, 1 + HEAD), [w, size] = shape(head);
    if ((planes !== 2 && planes !== 3) || head[0] !== 1 || w < 62 || w > 638 || size < 62 * 62 || size > 638 * 638) return null;
    const b = new Uint8Array(HEAD + size * planes); b.set(head); let a = 0, z = 0xffffffff, at = 1 + HEAD, x = 0;
    for (let k = 0; k < 4; k++) x = x * 256 + (all[at++] || 0);
    walk(b, size * planes, w, size, (t, i) => {
      const m = middle(a, z, t[i]), v = x <= m; if (v) z = m; else a = m + 1; learn(t, i, v);
      while (((a ^ z) >>> 24) === 0) { a = a * 256 % 4294967296; z = z * 256 % 4294967296 + 255; x = x * 256 % 4294967296 + (all[at++] || 0); }
      return v ? 1 : 0;
    });
    return b;
  }
  return { pack, unpack };
})();
if (typeof module !== 'undefined') module.exports = Squeeze;
