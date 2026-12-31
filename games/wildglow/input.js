'use strict';
// Wildglow, part 11: hands on the controls. Keys and mouse, fingers, gamepad. All of it ends up in I, which the rules read.
(() => {
  const WG = window.WG, $ = id => document.getElementById(id), I = WG.I = { mx: 0, mz: 0, jump: false, down: false, run: false, dig: false, aim: null, auto: true, zoom: false }, held = new Set();
  const K = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, ShiftLeft: 1, ShiftRight: 1, KeyC: 1, ControlLeft: 1, KeyG: 1, KeyX: 1 };
  let mouse = false, stick = null, look = null, pad = {}, lastSpace = 0, touchJump = false, touchDown = false, sprint = false, wheel = 0;
  WG.release = () => { held.clear(); mouse = false; stick = look = null; touchJump = touchDown = false; Object.assign(I, { mx: 0, mz: 0, jump: false, down: false, run: false, dig: false, aim: null, zoom: false }); $('stick').hidden = true; };
  WG.Input = (canvas, api) => {   // api: game(), view(), playing(), do(name, value)
    const turn = (dx, dy, k) => { const p = api.game().p, s = k * (WG.opt.sens || 1) * (I.zoom ? .3 : 1); p.yaw -= dx * s; p.pitch = Math.max(-1.55, Math.min(1.55, p.pitch - dy * s)); if (WG.count) WG.count('look', Math.abs(dx * s) + Math.abs(dy * s)); };
    const locked = () => document.pointerLockElement === canvas; WG.lock = () => { if (document.body.classList.contains('touching') || locked()) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { } canvas.focus({ preventScroll: true }); };
    const useNow = aim => { const r = api.game().use(aim); if (r) api.view().swing = 1; return r; };
    addEventListener('keydown', e => {
      if (!api.playing()) { if (api.sheet() && ['KeyE', 'KeyM', 'KeyB'].includes(e.code) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); api.do('close'); } return; } if (e.ctrlKey && e.code !== 'ControlLeft' && !K[e.code] || e.metaKey || e.altKey) return; const c = e.code; if (c === 'Tab') return; if (/^(Enter|NumpadEnter)$/.test(c) && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      if (K[c]) { e.preventDefault(); if (c === 'Space' && !e.repeat) { if (performance.now() - lastSpace < 280) api.do('fly'); lastSpace = performance.now(); } if (c === 'KeyW' && !e.repeat && held.lastW && performance.now() - held.lastW < 260) sprint = true; if (c === 'KeyW') held.lastW = performance.now(); held.add(c); return; } if (e.repeat) return;
      const n = /^Digit([1-8])$/.exec(c); if (n) { api.do('slot', +n[1] - 1); return; } const a = { KeyE: 'bag', KeyB: 'book', KeyM: 'map', KeyR: 'shape', KeyQ: 'drop', KeyV: 'camera', KeyP: 'pause', Escape: 'pause', KeyH: 'home' }[c]; if (a) { e.preventDefault(); api.do(a); } else if (c === 'KeyF' || c === 'Enter') { e.preventDefault(); useNow(null); }
    });
    addEventListener('keyup', e => { held.delete(e.code); if (e.code === 'KeyW') sprint = false; }); addEventListener('blur', () => WG.release());
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (api.playing() && locked()) { const m = Math.abs(e.movementX) + Math.abs(e.movementY); if (m < 400) turn(e.movementX, e.movementY, .0022); } });
    canvas.addEventListener('wheel', e => { if (!api.playing()) return; e.preventDefault(); wheel += e.deltaY; if (Math.abs(wheel) > 30) { api.do('slot', (api.game().sel + (wheel > 0 ? 1 : 7)) % 8); wheel = 0; } }, { passive: false });
    document.addEventListener('pointerlockchange', () => { if (!locked() && api.playing() && WG.wasLocked) api.do('pause'); WG.wasLocked = locked(); if (!locked()) mouse = false; });
    // mouse: with the pointer caught, left digs and right builds. Without it (some browsers) you drag to look
    canvas.addEventListener('pointerdown', e => {
      if (!api.playing()) return; if (e.pointerType !== 'mouse') { finger(e); return; } document.body.classList.remove('touching'); if (!locked()) { WG.lock(); look = { id: 'm', x: e.clientX, y: e.clientY }; }
      if (e.button === 0) mouse = true; else if (e.button === 2) useNow(null); else if (e.button === 1) { e.preventDefault(); api.do('pick'); }
    });
    addEventListener('mouseup', () => { mouse = false; if (look && look.id === 'm') look = null; }); addEventListener('mousemove', e => { if (look && look.id === 'm' && !locked() && api.playing()) { turn(look.x - e.clientX, look.y - e.clientY, -.004); look.x = e.clientX; look.y = e.clientY; } });
    // fingers: the left thumb walks, the right one looks. A short tap uses or builds, holding digs
    const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
    const finger = e => {
      e.preventDefault(); document.body.classList.add('touching'); const [x, y, w, h] = spot(e); try { canvas.setPointerCapture(e.pointerId); } catch { }
      if (!stick && x < w * .42 && y > h * .36) { stick = { id: e.pointerId, x, y, t: performance.now(), far: 0 }; return; } if (!look) look = { id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), far: 0, dig: false };
    };
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') return; const [x, y] = spot(e); if (stick && e.pointerId === stick.id) { const dx = x - stick.x, dy = y - stick.y, d = Math.hypot(dx, dy); stick.far = Math.max(stick.far, d); if (stick.far > 8) { const s = $('stick'); if (s.hidden) { s.hidden = false; s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; } const m = Math.min(1, d / 46), k = d ? m / d : 0; stick.mx = dx * k; stick.mz = -dy * k; stick.run = d > 62; s.firstChild.style.transform = `translate(${dx * k * 40}px,${dy * k * 40}px)`; if (d > 74) { stick.x += dx * (1 - 74 / d); stick.y += dy * (1 - 74 / d); s.style.left = stick.x + 'px'; s.style.top = stick.y + 'px'; } } }
      else if (look && e.pointerId === look.id) { const dx = x - look.x, dy = y - look.y; look.far = Math.max(look.far, Math.hypot(x - look.x0, y - look.y0)); if (look.far > 9 || look.dig) turn(dx, dy, .0062); look.x = x; look.y = y; }
    });
    const up = (e, ok) => {
      if (stick && e.pointerId === stick.id) { if (ok && stick.far < 9 && performance.now() - stick.t < 260 && api.playing()) tap(stick.x, stick.y); stick = null; $('stick').hidden = true; $('stick').firstChild.style.transform = ''; return; }
      if (look && e.pointerId === look.id) { const L = look; look = null; if (ok && L.far < 10 && !L.dig && performance.now() - L.t < 300 && api.playing()) tap(L.x, L.y); }
    }; const tap = (x, y) => useNow(api.view().aimAt(x, y));
    canvas.addEventListener('pointerup', e => up(e, true)); canvas.addEventListener('pointercancel', e => up(e, false)); for (const t of ['touchstart', 'touchmove', 'touchend']) canvas.addEventListener(t, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    const key = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('on'); on(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('on'); if (off) off(); }); b.addEventListener('contextmenu', e => e.preventDefault()); };
    key('p-jump', () => { if (performance.now() - lastSpace < 300) api.do('fly'); lastSpace = performance.now(); touchJump = true; }, () => { touchJump = false; }); key('p-down', () => { touchDown = true; }, () => { touchDown = false; }); $('p-shape').addEventListener('click', () => api.do('shape')); $('p-shape').addEventListener('pointerdown', e => e.stopPropagation());
    // once per picture: put everything together
    WG.poll = dt => {
      const h = k => held.has(k) ? 1 : 0, g = api.game(); let mx = h('KeyD') - h('KeyA'), mz = h('KeyW') - h('KeyS'), jump = h('Space'), down = h('KeyC') || h('ControlLeft'), run = h('ShiftLeft') || h('ShiftRight') || sprint, dig = mouse || h('KeyG') || h('KeyX'), aim = null; const tx = h('ArrowRight') - h('ArrowLeft'), ty = h('ArrowDown') - h('ArrowUp'); if (tx || ty) turn(tx, ty, dt * 2.1);
      if (stick && stick.mx !== undefined) { mx += stick.mx; mz += stick.mz; if (stick.run) run = 1; } if (touchJump) jump = 1; if (touchDown) down = 1; if (stick && !look && stick.far < 9 && performance.now() - stick.t > 380) { look = { id: stick.id, x: stick.x, y: stick.y, x0: stick.x, y0: stick.y, t: 0, far: 0, dig: false }; stick = null; }   // a finger that rests on the left side digs too
      if (look && look.id !== 'm' && look.far < 10 && !look.dig && performance.now() - look.t > 260) { look.dig = true; GS.buzz(12); } if (look && look.dig) { dig = 1; aim = api.view().aimAt(look.x, look.y); }
      const gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (gp) { const a = i => { const v = gp.axes[i] || 0; return Math.abs(v) < .16 ? 0 : v; }, b = i => gp.buttons[i] && gp.buttons[i].pressed, once = (i, n, v) => { if (b(i) && !pad[i]) api.do(n, v); pad[i] = b(i); }; mx += a(0); mz -= a(1); if (a(2) || a(3)) turn(a(2) * Math.abs(a(2)), a(3) * Math.abs(a(3)), dt * 3.2); if (b(0)) jump = 1; if (b(1)) down = 1; if (b(10) || b(6) && false) run = 1; if (b(7)) dig = 1; if (b(6) && !pad[6]) useNow(null); pad[6] = b(6); once(2, 'bag'); once(3, 'shape'); once(4, 'slot', (g.sel + 7) % 8); once(5, 'slot', (g.sel + 1) % 8); once(8, 'map'); once(9, 'pause'); once(12, 'book'); }
      const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } Object.assign(I, { mx, mz, jump: !!jump, down: !!down, run: !!run, dig: !!dig, aim, auto: WG.opt.autojump !== false }); return I;
    };
  };
})();
