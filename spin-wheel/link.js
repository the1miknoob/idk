'use strict';
// Short links. A small packer made for lists: it guesses every next bit from the letters before it and only writes down how wrong the guess was.
// It starts with some words it already knows, so even short lists get shorter.
// ❗ Never change WARM or a number in here: links people have shared would stop opening. (A new way of packing gets a new first letter.)
const Short = (() => {
  const WARM = 'TPizza\nTacos\nPasta\nSushi\nBurgers\nSalad\nNoodles\nChicken\nSoup\nYes\nNo\nMaybe\nRed\nBlue\nGreen\nYellow\nOrange\nPurple\nPink\nMonday\nFriday\nTeam 1\nTeam 2\nPlay a game\nRead a book\nGo for a walk\nListen to music\nClean the room\nWatch a movie\nDraw something\nAnna\nBen\nEmma\nLiam\nNoah\nMia\nLucas\nLeon\nSofia\nElias\nMarie\nMaria\nAli\nAhmed\nFatima\nOmar\nAlex\nMax\nSam\nTom\nLena\nLaura\nDaniel\nDavid\nJames\nJonas\nJulia\nSarah\nHannah\nOliver\nCharlotte\nMatteo\nAdam\nZoe\nChloe\nMohammed\nEthan\nOlivia\nIsabella\nBella\nChristian\nAlexander\nKevin\nRyan\nTim\nNina\nJack\nLily\nPaul\nNico\nElla\nLina\nFinn\nKarim\nAmina\nYusuf\nMohamed\nSophie\nJohn\nPeter\nMichael\nMartin\nAndrea\nCarlos\nLuis\nJana\n🍕 Pizza\n🎮 Games\n🌮 Lunch\n👻 Ghost\n🚀 Star\n⚽ Football\nHomework\nMath\nEnglish\nHistory\nScience\nMovie night\nDo the dishes\nTake out the trash\n1–10\nJJ{"n":"My wheel","t":"The \\nand a\\n1\\n2\\n3\\n4\\n5\\n10","p":{"0":{"w":2},"1":{"w":3,"c":"#dc2a4b"},"2":{"w":5,"to":"Who"}},"o":"last","k":"candy","m":[{"t":"Ann\\nCid","p":{}}],"s":[{"n":"Food","t":"Eat\\n';
  const N = 5, RATE = Array.from({ length: 32 }, (_, i) => Math.floor(65536 / (i + 1.6)));
  function coder(out, input) {
    const p = Array.from({ length: N }, () => new Uint16Array(65536).fill(32768)), n = Array.from({ length: N }, () => new Uint8Array(65536)), last = [0, 0, 0, 0], at = Array(N);
    let lo = 0, hi = 4294967295, x = 0, pos = 0; if (input) for (let i = 0; i < 4; i++) x = (x * 256 + (input[pos++] || 0)) >>> 0;
    function bit(node, y, quiet) {   // y = the bit to write (or -1: read it)
      let sum = 0, w = 0;
      for (let o = 0; o < N; o++) {
        let h = node + o * 7919; for (let k = 0; k < o; k++) h = Math.imul(h ^ (last[k] + 1), 0x2c9277b5 + k * 2) ^ (h >>> 15); const i = at[o] = (h ^ (h >>> 16)) & 65535;
        const c = n[o][i]; if (c || !o) { const k = (o ? 1 << (o * 1) : 1) * Math.min(c + 1, 12) * (c && (p[o][i] < 3000 || p[o][i] > 62535) ? 6 : 1); sum += p[o][i] * k; w += k; }
      }
      const guess = Math.max(64, Math.min(65472, Math.floor(sum / w)));
      if (!quiet) {
        const range = hi - lo, mid = lo + Math.floor(range / 65536) * guess + Math.floor(range % 65536 * guess / 65536);
        if (y < 0) y = x <= mid ? 1 : 0; if (y) hi = mid; else lo = mid + 1;
        while (((lo ^ hi) & 0xff000000) === 0) { if (out) out.push(hi >>> 24); lo = (lo << 8) >>> 0; hi = ((hi << 8) | 255) >>> 0; if (input) x = ((x << 8) | (input[pos++] || 0)) >>> 0; }
      }
      for (let o = 0; o < N; o++) { const i = at[o], c = n[o][i]; p[o][i] = Math.max(1, Math.min(65534, p[o][i] + Math.trunc(((y ? 65535 : 0) - p[o][i]) * RATE[c] / 65536))); if (c < 30) n[o][i]++; }
      return y;
    }
    function byte(b, quiet) { let node = 1; for (let k = 7; k >= 0; k--) node = node * 2 + bit(node, b < 0 ? -1 : (b >> k) & 1, quiet); node &= 255; last.unshift(node); last.pop(); return node; }
    for (const b of new TextEncoder().encode(WARM)) byte(b, true);
    return { byte, end() { let b = (lo >>> 24) + 1; if (b * 16777216 <= hi) out.push(b); else out.push(lo >>> 24, (lo >>> 16) & 255, (lo >>> 8) & 255, 255); while (out.length && !out[out.length - 1]) out.pop(); } };
  }
  const A62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', A64 = A62 + '-_';
  const check = bytes => { let h = 7; for (const b of bytes) h = (Math.imul(h, 31) + b) >>> 0; return A62[h % 62] + A62[Math.floor(h / 62) % 62]; };   // (two letters at the end that tell if a link got damaged)
  function pack(text) {
    const bytes = new TextEncoder().encode(text), out = [], c = coder(out); if (bytes.length > 65535) return null;
    const len = bytes.length; if (len < 128) c.byte(len); else if (len < 16384) { c.byte(128 | len >> 8); c.byte(len & 255); } else { c.byte(255); c.byte(len >> 8); c.byte(len & 255); }
    for (const b of bytes) c.byte(b); c.end();
    let s = '', acc = 0, n = 0; for (const b of out) { acc = acc * 256 + b; n += 8; while (n >= 6) { n -= 6; const p = 2 ** n; s += A64[Math.floor(acc / p)]; acc %= p; } } if (n) s += A64[acc * 2 ** (6 - n)];
    return 'a' + s + check(bytes);
  }
  function unpack(s) {
    if (!/^a[\w-]{2,}$/.test(s)) return null; const body = s.slice(1, -2), input = []; let acc = 0, n = 0;
    for (const ch of body) { acc = acc * 64 + A64.indexOf(ch); n += 6; if (n >= 8) { n -= 8; const p = 2 ** n; input.push(Math.floor(acc / p)); acc %= p; } }
    const c = coder(null, input); let len = c.byte(-1); if (len === 255) len = c.byte(-1) * 256 + c.byte(-1); else if (len > 127) len = (len & 127) * 256 + c.byte(-1);
    const bytes = new Uint8Array(len); for (let i = 0; i < len; i++) bytes[i] = c.byte(-1);
    if (check(bytes) !== s.slice(-2)) return null; try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { return null; }
  }
  return { pack, unpack };
})();
if (typeof module !== 'undefined') module.exports = Short;
