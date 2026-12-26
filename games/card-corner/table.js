'use strict';
// Card Corner: the table itself. Every card is one page element that glides to its place. Both kinds of games (solo.js and duel.js) use it.
const Felt = (() => {
  const el = document.getElementById('table'), stage = document.getElementById('stage');
  const lineEl = document.createElement('div'); lineEl.className = 'line'; stage.append(lineEl);
  const F = { el, stage, els: [], cw: 60, ch: 84, W: 0, H: 0, faces: [], how: 'clear', numbers: false };
  const clean = o => ({ back: Art.BACKS[o.back] ? o.back : 'blocks', felt: ['green', 'blue', 'plum', 'clay', 'slate'].includes(o.felt) ? o.felt : 'green', four: !!o.four, dark: !!o.dark, big: !!o.big, left: !!o.left, up: !!o.up });
  F.look = clean(GS.store.get('card-corner-look', {}));
  F.setLook = change => { F.look = clean({ ...F.look, ...change }); GS.store.set('card-corner-look', F.look); F.dress(); F.paint(); };
  F.dress = () => { const L = F.look, c = document.body.classList; c.forEach(x => { if (x.startsWith('f-')) c.remove(x); }); if (L.felt !== 'green') c.add('f-' + L.felt); c.toggle('four', L.four); c.toggle('darkcards', L.dark); c.toggle('lefty', L.left); c.toggle('calm', GS.calm()); };

  // sharp and readable at every size: small cards get one big sign, big cards the full picture
  const style = () => F.numbers && F.cw < 62 ? 'num' : F.look.big ? 'big' : F.cw >= 76 && !F.plain ? 'classic' : 'clear';
  F.paint = () => { F.how = style(); const b = Art.svg(Art.back(F.look.back), 'b'); F.els.forEach((e, i) => { e.innerHTML = b + Art.svg(Art.face(F.faces[i], F.how), 'f'); }); };
  F.size = (cw, ch = cw * 1.4) => { F.cw = cw; F.ch = ch; el.style.setProperty('--cw', cw + 'px'); el.style.setProperty('--ch', ch + 'px'); if (style() !== F.how) F.paint(); };
  F.room = () => { F.W = el.clientWidth; F.H = el.clientHeight; return F; };
  F.make = faces => {   // a fresh set of cards, all in one place
    el.replaceChildren(); F.els = []; F.faces = faces; moving.clear();
    faces.forEach((f, id) => { const e = document.createElement('div'); e.className = 'pc down'; e.card = id; e.down = true; e.setAttribute('role', 'button'); e.tabIndex = -1; el.append(e); F.els.push(e); });
    F.paint();
  };

  const moving = new Set(); let timer = 0;
  // puts a card at x, y. While it glides it is above all others
  F.put = (id, x, y, z, { down = false, deep = false, delay = 0, tilt = 0 } = {}) => {
    const e = F.els[id]; x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; e.z = z;
    if (e.x !== x || e.y !== y || e.tilt !== tilt || e.off) {
      e.style.transform = `translate3d(${x}px,${y}px,0)${tilt ? ` rotate(${tilt}deg)` : ''}`; e.style.transitionDelay = delay ? `${delay}ms, ${deep ? delay + 300 : 0}ms` : ''; e.style.zIndex = 1000 + z + (delay ? 200 - Math.min(199, delay / 10 | 0) : 0);
      e.x = x; e.y = y; e.tilt = tilt; e.off = false; moving.add(e);
    } else if (!moving.has(e)) e.style.zIndex = z;
    if (down !== e.down) { e.down = down; const turn = () => { e.classList.toggle('down', e.down); if (!e.down) { e.classList.add('turn'); setTimeout(() => e.classList.remove('turn'), 240); } }; if (delay) setTimeout(turn, delay); else turn(); }
    if (e.deep !== deep) { e.deep = deep; e.classList.toggle('deep', deep); }
  };
  F.settle = (ms = 230) => { clearTimeout(timer); timer = setTimeout(() => { moving.forEach(e => { e.style.zIndex = e.z; e.style.transitionDelay = ''; }); moving.clear(); }, ms); };
  F.still = fn => { el.style.setProperty('--t', '0s'); fn(); el.offsetWidth; requestAnimationFrame(() => el.style.removeProperty('--t')); };   // no gliding, for a new screen size

  let hide = 0;
  F.line = (text, ms = 2600) => { lineEl.textContent = text; lineEl.classList.toggle('show', !!text); clearTimeout(hide); if (text) { GS.say(text); hide = setTimeout(() => lineEl.classList.remove('show'), ms); } };
  F.lineAt = px => { lineEl.style.bottom = px + 'px'; };
  F.no = id => { const c = F.els[id] && F.els[id].classList; if (!c) return; c.remove('no'); void el.offsetWidth; c.add('no'); setTimeout(() => c.remove('no'), 320); };
  // short soft sounds; cards that go up play a scale from ace to king
  const SCALE = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784, 880];
  F.snd = { place: () => { GS.tone(240, .05, 'triangle', .13); GS.tone(120, .06, 'sine', .12, .01); }, draw: () => GS.tone(520, .045, 'triangle', .07, 0, 330), up: r => { GS.tone(SCALE[r], .16, 'sine', .13); GS.tone(SCALE[r] * 2, .1, 'triangle', .04, .02); }, no: () => GS.tone(150, .09, 'triangle', .1) };

  // the little party after a win: all cards fly up and dance in a shape
  const SHAPES = [
    (u, t, w, h) => { const a = 6.283 * u + t * .8; return [w * Math.cos(a), h * Math.sin(a), a * 57.3 + 90]; },
    (u, t, w, h) => { const a = 6.283 * u + t * .45, k = 1 + .05 * Math.sin(t * 5); return [w * .95 * k * Math.sin(a) ** 3, -h * k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15, 12 * Math.sin(t * 3 + u * 20)]; },
    (u, t, w, h) => [w * 1.15 * (2 * u - 1), h * .75 * Math.sin(u * 9 + t * 2.6), 28 * Math.cos(u * 9 + t * 2.6)],
    (u, t, w, h) => { const a = 6.283 * u + t * .5, r = .62 + .38 * Math.cos(5 * (a - t * .5)); return [w * r * Math.cos(a), h * r * Math.sin(a), a * 57.3 + 90]; }];
  F.party = done => {
    const list = F.els.slice(0, 104), n = list.length, shape = SHAPES[Math.floor(Math.random() * SHAPES.length)], w = (F.W - F.cw) / 2.4, h = (F.H - F.ch) / 2.4, r = Math.min(w, h * 1.5), t0 = performance.now(); let told = false, raf = 0;
    const from = list.map(e => [e.x, e.y]); el.classList.add('party'); list.forEach((e, i) => { e.style.transition = 'none'; e.classList.remove('deep', 'down'); e.style.zIndex = 500 + i; });
    const tell = () => { if (!told) { told = true; F.party.on = false; done(); } };
    const frame = now => { const t = (now - t0) / 1000; if (!list[0].isConnected || t > 14) { el.classList.remove('party'); cancelAnimationFrame(raf); return; }
      for (let i = 0; i < n; i++) { const k = Math.max(0, Math.min(1, (t - i * .008) / .75)), p = 1 - (1 - k) ** 3, [x, y, a] = shape(i / n, t, r, Math.min(h, r)); list[i].style.transform = `translate3d(${from[i][0] + (F.W / 2 - F.cw / 2 + x - from[i][0]) * p}px,${from[i][1] + (F.H / 2 - F.ch / 2 + y - from[i][1]) * p}px,0) rotate(${a * p}deg) scale(${1 - .25 * p})`; }
      if (t > 2.6) tell(); raf = requestAnimationFrame(frame); };
    F.party.on = true; F.party.skip = tell; raf = requestAnimationFrame(frame);
  };

  // the table is as big as fits under the top bar
  F.fit = () => {
    const wide = matchMedia('(orientation: landscape) and (max-height: 520px)').matches, top = stage.getBoundingClientRect().top + scrollY;
    stage.style.height = Math.max(270, innerHeight - top - (wide ? 12 : document.getElementById('tools').offsetHeight + 25)) + 'px'; F.room();
  };
  F.dress();
  return F;
})();
