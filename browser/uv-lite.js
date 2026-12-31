// Ultraviolet's way of scrambling addresses, on its own. The Browser's page needs only this from uv.bundle.js (370 KB),
// so it starts much sooner. Pages opened through Ultraviolet and the proxy worker still load the whole engine themselves.
self.Ultraviolet = self.Ultraviolet || { codec: { xor: {
  encode: function (s) { return s ? encodeURIComponent(s.toString().split('').map(function (c, i) { return i % 2 ? String.fromCharCode(c.charCodeAt(0) ^ 2) : c; }).join('')) : s; },
  decode: function (s) { if (!s) return s; var p = s.split('?'), a = p.shift(); return decodeURIComponent(a).split('').map(function (c, i) { return i % 2 ? String.fromCharCode(c.charCodeAt(0) ^ 2) : c; }).join('') + (p.length ? '?' + p.join('?') : ''); },
} } };
