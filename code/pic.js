'use strict';
// Puts the drawing commands of a program on the screen (320 by 200, made as big as it fits).
const Pic = (() => {
  const W = 320, H = 200, PAPER = '#141b34', EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';   // ✏️ EDIT: PAPER is the color of the empty screen
  function put(g, m) {
    const col = c => { g.fillStyle = '#ffffff'; g.fillStyle = c; return g.fillStyle; };
    switch (m[0]) {
      case 'x': g.fillStyle = PAPER; g.fillRect(0, 0, W, H); break; case 'b': col(m[1]); g.fillRect(0, 0, W, H); break;
      case 'c': col(m[4]); g.beginPath(); g.arc(m[1], m[2], m[3], 0, 7); g.fill(); break; case 'r': col(m[5]); g.fillRect(m[1], m[2], m[3], m[4]); break;
      case 'l': g.strokeStyle = col(m[5]); g.lineWidth = m[6]; g.lineCap = 'round'; g.beginPath(); g.moveTo(m[1], m[2]); g.lineTo(m[3], m[4]); g.stroke(); break;
      case 'w': col(m[5]); g.font = `600 ${Math.max(1, Math.min(300, m[4]))}px Rubik, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(m[1], m[2], m[3]); break;
      case 's': g.fillStyle = '#ffffff'; g.font = `${Math.max(1, m[4]) * .86}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m[1], m[2], m[3] + m[4] * .04); break;
    }
  }
  function make(canvas) {
    const c = canvas.getContext('2d'), paper = document.createElement('canvas'), g = paper.getContext('2d'); let k = 1, w = 0, h = 0, d = 1, hist = [], bix = null, lastBix = null;
    const box = () => ({ x: (w - W * k) / 2, y: (h - H * k) / 2, k });
    function size() { const r = canvas.getBoundingClientRect(); if (!r.width) return; d = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; k = Math.min(w / W, h / H); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); paper.width = Math.round(W * k * d); paper.height = Math.round(H * k * d); g.setTransform(k * d, 0, 0, k * d, 0, 0); put(g, ['x']); for (const m of hist) put(g, m); show(); }
    function show() {
      const b = box(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(paper, Math.round(b.x * d), Math.round(b.y * d));
      if (bix) { c.setTransform(k * d, 0, 0, k * d, b.x * d, b.y * d); c.fillStyle = '#ffd23d'; c.beginPath(); c.arc(bix[0], bix[1], 3, 0, 7); c.fill(); c.translate(bix[0], bix[1] - 2); c.scale(34, 34); Art.bix(c, (90 - bix[2]) * Math.PI / 180, {}); }
    }
    new ResizeObserver(size).observe(canvas);
    return {
      reset() { hist = []; bix = null; if (!w) size(); put(g, ['x']); show(); }, show, size, bix(b) { bix = b; }, canvas,
      put(m) { if (m[0] === 't') { bix = [m[1], m[2], m[3]]; return; } if (m[0] === 'x' || m[0] === 'b') hist = []; else if (hist.length > 7000) hist.splice(0, 2000); hist.push(m); put(g, m); },
      where(e) { const r = canvas.getBoundingClientRect(), b = box(); return { x: Math.round((e.clientX - r.left - b.x) / b.k), y: Math.round((e.clientY - r.top - b.y) / b.k) }; },
    };
  }
  /** A finished little picture, for the goal and the examples. */
  function still(canvas, cmds, px = 320) { canvas.width = px; canvas.height = px * H / W; const g = canvas.getContext('2d'); g.scale(px / W, px / W); put(g, ['x']); for (const m of cmds) put(g, m); }
  return { make, still };
})();
