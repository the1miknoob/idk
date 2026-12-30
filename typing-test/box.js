// ⌨ The box you type in (words, cursor, keys from every kind of keyboard) and the drawn keyboard with hands
(function () {
  'use strict';
  const E = TypeEngine, L = TypeLayouts, SVG = 'http://www.w3.org/2000/svg';
  const now = e => { const t = e && e.timeStamp, n = performance.now(); return t && Math.abs(t - n) < 5000 ? t : n; };   // (the moment the key went down, even when the page is busy)
  const known = /^[\u0020-\u017f\u2018-\u201e\u2013\u2014\u2026\u20ac]*$/;   // letters our font has, all equally wide
  let current = null;   // the box that listens right now

  class Box {
    // on: { key(result, letter), second(ms), done(run), first(), esc(), line(text) }
    constructor(host, on = {}, { lines = 3 } = {}) {
      this.on = on; this.lines = lines; this.host = host; host.classList.add('typebox');
      host.innerHTML = '<div class="words" aria-hidden="true"><div class="roll"></div><div class="caret ghost" hidden></div><div class="caret"></div></div><div class="focus-hint" hidden></div><input class="keys-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Type here">';
      [this.words, this.hint, this.input] = [host.querySelector('.words'), host.querySelector('.focus-hint'), host.querySelector('input')];
      this.roll = this.words.firstChild; [this.ghostEl, this.caret] = this.words.querySelectorAll('.caret');
      this.hint.textContent = matchMedia('(pointer: coarse)').matches ? '👆 Tap here to type' : '👆 Click here, or just start typing';
      host.addEventListener('click', () => this.focus());
      const i = this.input;
      i.addEventListener('keydown', e => this.keydown(e));
      i.addEventListener('input', e => this.typed(e));
      i.addEventListener('compositionend', e => { if (this.dead) { this.dead = false; this.typed(e); } });
      for (const ev of ['paste', 'drop']) i.addEventListener(ev, e => { e.preventDefault(); GS.toast('Pasting doesn\'t count. Type it!'); });
      i.addEventListener('focus', () => { this.hint.hidden = true; this.words.classList.remove('blur'); });
      i.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== i && this.run && !this.run.over && host.offsetParent) { this.hint.hidden = false; this.words.classList.add('blur'); } }, 150));
      new ResizeObserver(() => { if (host.offsetWidth && host.offsetWidth !== this.wide && this.run) this.layout(); }).observe(host);
      document.fonts.load('500 24px "JetBrains Mono"').then(() => this.run && this.layout(), () => {});
    }
    // text: { words, br, indent } · limit: seconds · more(): called when the words run out
    load(text, { limit = 0, strict = false, more = null, ghost = null, focus = true } = {}) {
      clearTimeout(this.timer); cancelAnimationFrame(this.raf); this.dead = false;
      this.text = text; this.more = more; this.run = new E.Run(text.words, { limit, strict }); this.marks = ghost;
      this.input.value = ''; this.host.classList.remove('going'); this.layout(); current = this;
      this.ghostEl.hidden = !ghost; if (ghost) this.place(this.ghostEl, 0, 0);
      if (focus) this.focus();
      return this.run;
    }
    focus() { if (this.run && this.run.over) return; this.input.focus({ preventScroll: true }); this.hint.hidden = true; this.words.classList.remove('blur'); }
    stop() { clearTimeout(this.timer); cancelAnimationFrame(this.raf); if (current === this) current = null; }

    // ---------- Drawing: lines are built once, a key only touches its own letter ----------
    layout() {
      const probe = document.createElement('span'); probe.textContent = 'x'.repeat(50); probe.className = 'probe'; this.roll.replaceChildren(probe);
      this.cw = probe.getBoundingClientRect().width / 50 || 12; this.lh = parseFloat(getComputedStyle(this.words).lineHeight) || 40; this.wide = this.host.offsetWidth;
      this.cols = Math.max(8, Math.floor((this.words.clientWidth - 2) / this.cw)); this.els = []; this.rows = []; this.said = -1; this.roll.replaceChildren(); this.top = -1;
      this.room(this.run.wi); for (let i = 0; i <= this.run.wi; i++) this.paint(i); this.move();
    }
    room(wi) {   // enough lines on the page for word wi and what comes after it
      while (this.els.length < this.run.words.length && (!this.els[wi] || this.rows.length < this.els[wi].row + this.lines + 2)) this.addRow();
    }
    addRow() {
      const { words, br = new Set(), indent = {} } = this.text, row = document.createElement('div'), n = this.rows.length; row.className = 'ln';
      let i = this.els.length, col = Math.min(indent[i] || 0, this.cols >> 1), first = true; if (col) row.append(' '.repeat(col));
      for (; i < words.length; i++) {
        const w = words[i]; if (!first && col + w.length > this.cols) break;
        const el = document.createElement('span'), ls = []; el.className = 'word';
        for (const ch of w) { const s = document.createElement('i'); s.textContent = ch; el.append(s); ls.push(s); }
        // (letters like 🙂 are two signs for the computer: then every sign gets its place)
        row.append(el); this.els.push({ el, ls: ls.length === w.length ? ls : [...w].flatMap((c, k) => Array(c.length).fill(ls[k])), row: n, col, odd: !known.test(w), len: w.length }); col += w.length + 1; first = false;
        if (br.has(i)) { const s = document.createElement('span'); s.className = 'nl'; row.append(s); i++; break; }
        row.append(' ');
      }
      if (this.els.some(x => x.row === n && x.odd)) this.els.forEach(x => { if (x.row === n) x.odd = true; });   // (one letter that's wider moves the whole rest of the line)
      this.rows.push(row); this.roll.append(row);
    }
    paint(i) {   // one word, the way it was typed
      const x = this.els[i]; if (!x) return; const w = this.run.words[i], t = this.run.typed[i] ?? '', past = i < this.run.wi;
      for (let k = 0; k < x.len; k++) { const c = k >= t.length ? (past ? 'left' : '') : t[k] === w[k] ? 'ok' : 'bad'; if (x.ls[k].className !== c) x.ls[k].className = c; }
      const more = Math.max(0, t.length - x.len); while (x.ls.length > x.len + more) x.ls.pop().remove();
      while (x.ls.length < x.len + more) { const s = document.createElement('i'); s.className = 'extra'; s.textContent = t[x.ls.length]; x.el.append(s); x.ls.push(s); }
      const cls = past && t !== w ? 'word wrong' : 'word'; if (x.el.className !== cls) x.el.className = cls;
    }
    place(caret, wi, k) {
      const x = this.els[wi]; if (!x) return; let left;
      if (x.odd) { const l = x.ls[Math.min(k, x.ls.length - 1)], b = l && l.getBoundingClientRect(), r = this.words.getBoundingClientRect(); left = b ? (k < x.ls.length ? b.left : b.right) - r.left : 0; }
      else { let col = x.col + k; for (let j = wi - 1; j >= 0 && this.els[j].row === x.row; j--) col += this.els[j].ls.length - this.els[j].len; left = col * this.cw; const over = Math.max(0, left + this.cw - this.words.clientWidth); if (caret === this.caret) { const s = over ? `translateX(${-over}px)` : ''; if (this.rows[x.row].style.transform !== s) this.rows[x.row].style.transform = s; } left -= over; }
      caret.style.transform = `translate(${left.toFixed(1)}px, ${((x.row - Math.max(0, this.top)) * this.lh + this.lh * .13).toFixed(1)}px)`;
    }
    move() {   // the cursor, and the lines when it gets to the second one
      const r = this.run, wi = Math.min(r.wi, r.words.length - 1); this.room(wi); const x = this.els[wi]; if (!x) return;
      const top = Math.max(0, x.row - (this.shown() > 1 ? 1 : 0));
      if (top !== this.top) { this.top = top; this.roll.style.transform = `translateY(${-top * this.lh}px)`; }
      if (x.row !== this.said) { this.said = x.row; this.input.setAttribute('aria-label', 'Type here: ' + this.rows[x.row].textContent.trim()); if (this.on.line) this.on.line(this.rows[x.row].textContent); }
      this.place(this.caret, wi, r.have.length);
    }
    shown() { return Math.max(1, Math.round(this.words.clientHeight / this.lh)); }

    // ---------- Keys ----------
    keydown(e) {
      const r = this.run; if (!r) return;
      if (e.key === 'Escape') { if (this.on.esc) { e.preventDefault(); this.on.esc(); } return; }
      if (r.over) { if (e.key === ' ' || e.key.length === 1) e.preventDefault(); return; }
      if (e.key === 'Dead') { this.dead = true; return; }   // (´ waits for its letter)
      if (e.isComposing || e.keyCode === 229) return;       // (a phone's keyboard: typed() gets it)
      TT.learnKey(e);
      const t = now(e), soft = !e.code || e.code === 'Unidentified'; if (soft && e.isTrusted && document.activeElement === this.input) return;
      if (e.key === 'Backspace') { e.preventDefault(); const wi = r.wi; if (r.back(t, e.ctrlKey || e.altKey || e.metaKey)) { this.paint(wi); this.after('back', '', r.wi); } return; }
      const altGr = e.getModifierState && e.getModifierState('AltGraph');
      if (e.key === 'Enter' ? !(this.text.br && this.text.br.has(r.wi)) : e.key.length !== 1 || ((e.ctrlKey || e.metaKey) && !altGr)) return;
      e.preventDefault(); if (e.repeat) return;   // (a key that's held down counts once)
      const wi = r.wi, go = e.key === ' ' || e.key === 'Enter'; this.after(go ? r.space(t) : r.key(e.key, t), go ? ' ' : e.key, wi);
    }
    typed(e) {   // phones: compare the field with what we know, whatever the keyboard did (swiped words, suggestions, corrections)
      const r = this.run, i = this.input; if (!r || r.over) { i.value = ''; return; }
      if (/Paste|Drop|Yank/.test(e.inputType || '')) { i.value = r.mirror; GS.toast('Pasting doesn\'t count. Type it!'); return; }
      if (this.dead) return;
      const wi = r.wi, res = r.sync(i.value, now(e)); if (res === 'no' || res === 'same' || i.value !== r.mirror) i.value = r.mirror;
      for (let k = Math.min(wi, r.wi); k <= Math.max(wi, r.wi); k++) this.paint(k);
      if (res !== 'same' && res !== 'no') this.after(res, r.have.slice(-1) || ' ', r.wi);
    }
    after(res, ch, wi) {
      const r = this.run; if (res === 'empty' || res === 'full') return;
      this.paint(wi); if (r.wi !== wi) this.paint(r.wi);
      if (r.on && !this.host.classList.contains('going')) { this.host.classList.add('going'); this.tick(); if (this.marks) this.follow(); if (this.on.first) this.on.first(); }
      if (this.input.value !== r.mirror) this.input.value = r.mirror;
      if (this.more && r.words.length - r.wi < 40) this.more();
      if (!r.over) this.move();
      if (this.on.key && res !== 'over') this.on.key(res, ch);
      if (r.over) this.end();
    }
    tick() {   // once a second, and exactly when the time is up
      const r = this.run; if (!r || !r.on) return; const t = performance.now(), ms = t - r.t0;
      if (r.over || r.late(t)) return this.end();
      if (this.on.second) this.on.second(ms);
      this.timer = setTimeout(() => this.tick(), Math.max(4, Math.min(1000 - ms % 1000, r.limit ? r.limit - ms : 1e9) + 1));
    }
    follow() { const r = this.run; if (!r || r.over || !this.marks) return; const g = E.ghostAt(r.words, this.marks, performance.now() - r.t0); if (g.wi < this.els.length && g.wi < this.marks.length) this.place(this.ghostEl, g.wi, g.k); this.ghostEl.hidden = !this.els[Math.min(g.wi, this.els.length - 1)] || g.wi >= this.marks.length || this.els[Math.min(g.wi, this.els.length - 1)].row < this.top; this.raf = requestAnimationFrame(() => this.follow()); }
    end() { if (!this.run || this.ended === this.run) return; this.ended = this.run; this.run.finish(performance.now()); clearTimeout(this.timer); cancelAnimationFrame(this.raf); this.host.classList.remove('going'); if (this.on.done) this.on.done(this.run); }
  }
  // Just start typing: a key pressed anywhere goes to the box on the screen
  addEventListener('keydown', e => {
    const b = current; if (!b || !b.run || b.run.over || !b.host.offsetParent || document.activeElement === b.input || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const press = e.target.closest && e.target.closest('button, a, summary');
    if (e.key === 'Escape' || (e.key.length === 1 && !(e.key === ' ' && press))) { b.focus(); b.keydown(e); }
  });

  // ---------- The drawn keyboard. Colors say which finger; the hands show where it goes ----------
  const U = 44, el = (name, at = {}, up) => { const n = document.createElementNS(SVG, name); for (const k in at) n.setAttribute(k, at[k]); if (up) up.append(n); return n; };
  // Fingers from knuckle to home key, in key widths: [knuckle x, y, tip x, y]
  const HANDS = [[2.55, 4.75, 2.25, 2.55], [3.4, 4.5, 3.25, 2.5], [4.3, 4.45, 4.25, 2.5], [5.15, 4.6, 5.25, 2.55], [8.35, 4.6, 8.25, 2.55], [9.2, 4.45, 9.25, 2.5], [10.1, 4.5, 10.25, 2.5], [10.95, 4.75, 11.25, 2.55], [5.5, 5.5, 6.1, 4.55], [8, 5.5, 7.4, 4.55]];
  class Keys {
    constructor(host, { hands = true } = {}) { this.host = host; this.hands = hands; host.classList.add('kbd-draw'); }
    set(board) {
      this.board = board; const svg = el('svg', { viewBox: `-2 -2 ${15 * U + 4} ${(this.hands ? 6.1 : 5) * U + 4}`, 'aria-hidden': 'true' }); this.keys = {}; this.at = {};
      for (const k of board.shape) {
        const f = L.FINGER[k.code], g = el('g', { class: 'k' + (f === undefined ? ' side' : ' f' + f) }, svg), x = k.x * U, y = k.y * U, w = k.w * U - 4, h = k.h * U - 4;
        el('rect', { x, y: y + 3, width: w, height: h - 3, rx: 8, class: 'edge' }, g); const top = el('g', { class: 'top' }, g); el('rect', { x, y, width: w, height: h - 4, rx: 8, class: 'face' }, top);
        const lab = board.keys[k.code]; if (lab) { const [a, b] = lab, letter = a.toUpperCase() !== a && a.toUpperCase() === b; if (letter || !b) el('text', { x: x + w / 2, y: y + 26, class: 'big' }, top).textContent = (letter ? b : a); else { el('text', { x: x + w / 2, y: y + 15.5, class: 'small' }, top).textContent = b; el('text', { x: x + w / 2, y: y + 33, class: 'small' }, top).textContent = a; } } else if (k.label) el('text', { x: x + w / 2, y: y + h / 2 + 3, class: 'word' }, top).textContent = k.label;
        if (k.code === 'KeyF' || k.code === 'KeyJ') el('rect', { x: x + w / 2 - 7, y: y + h - 9, width: 14, height: 3, rx: 1.5, class: 'bump' }, top);
        this.keys[k.code] = g; this.at[k.code] = [(x + w / 2) / U, (y + h / 2) / U];
      }
      if (this.hands) {
        const layer = el('g', { class: 'hands' }, svg); for (const s of [0, 1]) el('path', { class: 'palm', d: s ? `M${7.95 * U} ${6.3 * U}Q${7.75 * U} ${4.9 * U} ${8.35 * U} ${4.55 * U}Q${9.7 * U} ${4.2 * U} ${10.95 * U} ${4.7 * U}Q${11.5 * U} ${5.3 * U} ${11.2 * U} ${6.3 * U}Z` : `M${5.55 * U} ${6.3 * U}Q${5.75 * U} ${4.9 * U} ${5.15 * U} ${4.55 * U}Q${3.8 * U} ${4.2 * U} ${2.55 * U} ${4.7 * U}Q${2 * U} ${5.3 * U} ${2.3 * U} ${6.3 * U}Z` }, layer);
        this.fing = HANDS.map((h, i) => { const g = el('g', { class: 'fin f' + Math.min(8, i) }, layer), l = el('line', { x1: h[0] * U, y1: h[1] * U, x2: h[2] * U, y2: h[3] * U }, g), n = el('circle', { cx: h[2] * U, cy: h[3] * U - 3, r: 5.5 }, g); return { g, l, n, x: h[2], y: h[3] }; });
      }
      this.host.replaceChildren(svg); this.svg = svg; this.lit = []; this.out = []; if (this.want) this.next(this.want);
    }
    next(ch) {   // shows the key for this letter (and the finger) → { finger, name } or null
      this.want = ch; for (const k of this.lit) k.classList.remove('next', 'also'); this.lit = [];
      const w = this.board.where[ch], light = (code, c) => { const k = this.keys[code]; if (k) { k.classList.add(c); this.lit.push(k); } };
      const use = []; if (w) { light(w.code, 'next'); use.push([w.finger === 8 ? 8 : w.finger, w.code]); if (w.shift) { light(w.shift, 'also'); use.push([w.shift === 'ShiftLeft' ? 0 : 7, w.shift]); } if (w.alt) { light('AltRight', 'also'); use.push([9, 'AltRight']); } }
      if (this.fing) this.fing.forEach((f, i) => { const u = use.find(x => x[0] === i), to = u ? this.at[u[1]] : null; f.g.classList.toggle('on', !!u); const home = HANDS[i]; this.reach(f, to ? (u[1] === 'Space' ? 6.1 : to[0]) : home[2], to ? to[1] : home[3]); });
      return w ? { finger: w.finger, name: L.FINGERS[w.finger], shift: w.shift, alt: w.alt } : null;
    }
    reach(f, x, y) {
      if (f.x === x && f.y === y) return; const x0 = f.x, y0 = f.y, t0 = performance.now(), calm = GS.calm(), my = f.id = (f.id || 0) + 1; f.x = x; f.y = y;
      const step = () => { if (f.id !== my) return; const p = calm ? 1 : Math.min(1, (performance.now() - t0) / 90), X = (x0 + (x - x0) * p) * U, Y = (y0 + (y - y0) * p) * U; f.l.setAttribute('x2', X.toFixed(1)); f.l.setAttribute('y2', Y.toFixed(1)); f.n.setAttribute('cx', X.toFixed(1)); f.n.setAttribute('cy', (Y - 3).toFixed(1)); if (p < 1) requestAnimationFrame(step); }; step();
    }
    press(code, ok) { const k = this.keys && this.keys[code]; if (!k) return; const c = ok ? 'down' : 'down no'; k.classList.add(...c.split(' ')); setTimeout(() => k.classList.remove('down', 'no'), ok ? 90 : 260); }
    heat(colors) { for (const code in this.keys) { const c = colors[code], f = this.keys[code].querySelector('.face'); f.style.fill = c || ''; this.keys[code].classList.toggle('hot', !!c); } }
  }
  window.TypeBox = { Box, Keys, now, get current() { return current; } };
})();
