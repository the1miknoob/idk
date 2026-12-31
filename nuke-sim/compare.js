// Nuke Sim: two wars side by side, and your own scenarios (saved on this device, or sent as a link).
(function (root) {
  'use strict';
  const NS = root.NS = root.NS || {}, A = NS.After, World = NS.World, KEY = 'nuke-own-v1', MAX = 20;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), big = n => n >= 9.95e8 ? (n / 1e9).toFixed(1).replace('.0', '') + ' billion' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.0', '') + ' million' : n >= 1000 ? fmt(Math.round(n / 1000) * 1000) : fmt(n);
  let app = NS.app, shared = null;

  // ---------- your own scenarios ----------
  // Saved as [{ id, name, code }]; code is the same text as in a link, and it is checked every time it is read
  const saved = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(o => o && typeof o.id === 'string' && /^own-\w+$/.test(o.id) && A.unpackOwn(o.code)).slice(0, MAX) : []; } catch (e) { return []; } };
  const write = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
  const count = list => { const c = new NS.Casualties(NS.CITIES || []); list.slice().sort((a, b) => a.launchAt + a.flight - b.launchAt - b.flight).forEach(s => c.apply({ lat: s.to.lat, lon: s.to.lon, yieldKt: s.yieldKt, burst: s.burst })); return c.totals(); };
  const Own = NS.Own = {
    list: () => saved().map(o => ({ id: o.id, name: A.unpackOwn(o.code).name || 'Your own' })).concat(shared ? [{ id: 'own-link', name: 'Shared: ' + (shared.name || 'a scenario') }] : []),
    scenario(id) { const o = id === 'own-link' ? shared : (saved().find(o => o.id === id) || {}).code; const s = o && (typeof o === 'string' ? A.unpackOwn(o) : o); return s ? A.ownScenario(s, id) : null; },
    fromLink(a, link) {
      app = a; const s = A.unpackOwn(link.slice(5)); if (!s) { app.setCard('Link', 'This link is broken', 'The scenario in it could not be read. Ask for it again, or look at one of ours.', '', true); return; }
      shared = s; app.refill(); app.loadScenario('own-link', { instant: true }); history.replaceState(null, '', location.pathname + location.search + link); if (document.getElementById('intro').hidden) setTimeout(() => app.play(), 900); else if (NS.wish === 'start') document.getElementById('intro-start').click();
    },
  };
  let own = null;
  Own.open = a => {
    app = a; const live = app.mode() === 'custom' || app.mode() === 'sandbox', list = live ? app.strikes() : app.scenario().strikes || [];
    if (!own) { own = el('div', 'overlay'); own.id = 'own-panel'; own.hidden = true; own.setAttribute('role', 'dialog'); own.setAttribute('aria-modal', 'true'); own.setAttribute('aria-labelledby', 'own-title'); own.innerHTML = '<div class="card"><button class="close" type="button" aria-label="Close">✕</button><div class="card-kicker">Your own</div><h2 id="own-title">Save it or share it</h2><p class="own-what" style="color:#c5c7cb;line-height:1.55;margin:8px 0 12px"></p><label class="own-name">Name <input type="text" maxlength="40" autocomplete="off"></label><div class="intro-actions"><button type="button" class="btn-primary own-save">Save on this device</button><button type="button" class="btn-ghost own-link">Copy a link</button></div><p class="own-note" role="status" style="color:#8fd19e;min-height:1.5em;margin-top:10px"></p><ul class="own-list"></ul></div>'; document.body.append(own); own.querySelector('.close').onclick = () => app.closeOverlay('own-panel'); }
    const q = s => own.querySelector(s), note = t => { q('.own-note').textContent = t; }, name = q('input'), n = list.length, code = () => A.packOwn({ name: name.value.trim() || 'My scenario', strikes: list });
    q('.own-what').textContent = n ? 'A made-up scenario with ' + n + (n === 1 ? ' warhead' : ' warheads') + '. Saved, it gets the whole time line, with the ten years after.' + (n > A.MAX_OWN ? ' Only the first ' + A.MAX_OWN + ' warheads fit.' : '') : 'Nothing has been launched yet.'; name.value = ''; name.placeholder = 'My scenario'; note('');
    q('.own-save').disabled = q('.own-link').disabled = !n;
    const show = () => { const ul = q('.own-list'); ul.textContent = ''; saved().forEach(o => { const li = el('li'), s = A.unpackOwn(o.code), p = el('button', 'btn-ghost', s.name || 'My scenario'), d = el('button', 'btn-ghost', 'Delete'); p.title = 'Play it'; d.setAttribute('aria-label', 'Delete ' + (s.name || 'My scenario')); p.onclick = () => { app.closeOverlay('own-panel'); if (app.mode() !== 'scenario') app.setMode('scenario'); app.loadScenario(o.id); app.play(); }; d.onclick = () => { if (d.textContent === 'Delete') { d.textContent = 'Really?'; setTimeout(() => { d.textContent = 'Delete'; }, 3000); return; } write(saved().filter(x => x.id !== o.id)); app.refill(); show(); }; li.append(p, d); ul.append(li); }); };
    q('.own-save').onclick = () => { const l = saved(); if (l.length >= MAX) return note('You have ' + MAX + ' already. Delete one first.'); l.push({ id: 'own-' + Date.now().toString(36), name: '', code: code() }); note(write(l) ? 'Saved. You find it in the list of scenarios.' : 'This browser does not let pages save anything.'); app.refill(); show(); };
    q('.own-link').onclick = () => { const url = location.origin + location.pathname + '#own=' + code(); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => note('Copied. Paste it wherever you like.'), () => { note('Copy this: ' + url); }); };
    show(); app.openOverlay('own-panel');
  };

  // ---------- two wars side by side ----------
  let panel = null, pick = ['single', 'nato-russia'], u = A.uAt(2 * A.YEAR); const facts = {}, dots = {};
  const all = () => (NS.SCENARIOS || []).map(s => [s.id, s.name]).concat(Own.list().map(o => [o.id, o.name]));
  function of(id) {
    if (facts[id]) return facts[id]; const k = A.KNOWN[id]; let f;
    if (k) f = k; else { const s = Own.scenario(id); if (!s) return null; const t = count(s.strikes); f = { warheads: s.strikes.length, kt: s.strikes.reduce((a, x) => a + x.yieldKt, 0), deaths: t.deaths, injuries: t.injuries }; }
    return facts[id] = Object.assign({ S: A.soot(f.deaths) }, f);
  }
  function places(id) { if (dots[id]) return dots[id]; const s = Own.scenario(id) || NS.buildScenario(id, { seed: 1 }), set = new Set(); (s ? s.strikes : []).forEach(x => set.add(Math.floor(A.rowOf(x.to.lat)) * A.N + Math.floor(A.colOf(x.to.lon)))); return dots[id] = set; }
  const ROWS = [['Warheads', f => f.warheads, fmt], ['Killed in the first hours', f => f.deaths, big], ['Colder at the worst time', f => A.peak(f.S).cold, v => v < .1 ? 'as before' : (v < 1 ? v.toFixed(1) : Math.round(v * 2) / 2) + ' °C'], ['Less food from fields', f => A.peak(f.S).crops, v => v < .5 ? 'as before' : Math.round(v) + '%'], ['No food after two years', f => A.peak(f.S).hungry, v => v ? big(v) + ' people' : 'nobody because of the smoke']];
  function build() {
    panel = el('div', 'overlay'); panel.id = 'compare-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'compare-title');
    panel.innerHTML = '<div class="card wide-card"><button class="close" type="button" aria-label="Close">✕</button><div class="card-kicker">Compare</div><h2 id="compare-title">Two scenarios side by side</h2><div class="co-two"><div><select class="ctl" aria-label="First scenario"></select><canvas aria-hidden="true"></canvas></div><div><select class="ctl" aria-label="Second scenario"></select><canvas aria-hidden="true"></canvas></div></div><label class="co-time"><span></span><input type="range" min="0" max="1000" step="5" aria-label="Time after the war"></label><p class="src">Orange: where bombs fell. Blue to white: how much colder it is. Drag to move through the ten years after.</p><div class="co-rows"></div><p class="src">First hours: this page\'s own rough count. The years after: Xia, Robock and others, 2022; Toon and others, 2019; Robock and others, 2007. Some scientists expect much less smoke (Reisner and others, 2018), and then less cold and hunger.</p></div>';
    const st = el('style'); st.textContent = '.co-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; } .co-two select { width: 100%; height: 44px; } .co-two canvas { width: 100%; display: block; margin-top: 8px; border-radius: 8px; background: #0b1a24; } .co-time { display: grid; grid-template-columns: 118px 1fr; align-items: center; gap: 10px; min-height: 46px; margin-top: 8px; font-weight: 600; font-size: 14.5px; } .co-time input { width: 100%; height: 40px; accent-color: #ffc21a; } .co-rows > div { margin-top: 13px; } .co-rows h3 { margin: 0 0 4px; font-size: 14.5px; } .co-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } .co-bar span { font-size: 15.5px; font-weight: 600; } .co-bar i { display: block; height: 10px; border-radius: 3px; background: #ff8a5c; margin-top: 3px; min-width: 2px; }  #own-panel h2 { font-size: 23px; } .own-name { display: grid; gap: 5px; font-size: 14px; } .own-name input { height: 46px; border-radius: 10px; border: 1px solid #596070; background: #14181f; color: #fff; padding: 0 12px; font: inherit; font-size: 16px; } .own-list { list-style: none; display: grid; gap: 10px; } .own-list li { display: grid; grid-template-columns: 1fr auto; gap: 8px; } .own-list .btn-ghost { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #own-panel button:disabled { opacity: .45; }'; document.head.append(st);
    document.body.append(panel); panel.querySelector('.close').onclick = () => app.closeOverlay('compare-panel'); panel.addEventListener('click', e => { if (e.target === panel) app.closeOverlay('compare-panel'); });
    panel.querySelectorAll('select').forEach((s, i) => { s.onchange = () => { pick[i] = s.value; show(); }; }); const r = panel.querySelector('input'); r.value = u * 1000; let raf = 0; r.oninput = () => { u = r.value / 1000; if (!raf) raf = requestAnimationFrame(() => { raf = 0; maps(); }); };
  }
  function maps() {
    const h = A.hoursAt(u), P = A.patterns(World.mask()); panel.querySelector('.co-time span').textContent = A.when(h); panel.querySelector('input').setAttribute('aria-valuetext', A.when(h));
    panel.querySelectorAll('canvas').forEach((c, k) => {
      const f = of(pick[k]); if (!f) return; const cold = A.at(f.S, h).cold, C = ['#24394a', '#2f6ea8', '#5aa3dc', '#a5d5f5', '#f2fbff'];
      const ctx = World.draw(c, 4, i => { const x = cold * P.cold[i]; return C[x < 1 ? 0 : x < 3.5 ? 1 : x < 7.5 ? 2 : x < 14 ? 3 : 4]; }, 22, 142); ctx.fillStyle = '#ff7a3c'; places(pick[k]).forEach(i => { const y = Math.floor(i / 192) - 22; ctx.fillRect((i % 192) * 4 - 1, y * 4 - 1, 5, 5); });
    });
  }
  function show() {
    const list = all(); pick = pick.map((p, i) => list.some(x => x[0] === p) ? p : list[i][0]); panel.querySelectorAll('select').forEach((s, i) => { s.textContent = ''; list.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; s.append(o); }); s.value = pick[i]; });
    const F = pick.map(of), box = panel.querySelector('.co-rows'); box.textContent = '';
    ROWS.forEach(([name, val, say]) => { const d = el('div'), bar = el('div', 'co-bar'), v = F.map(f => f ? val(f) : 0), m = Math.max(...v) || 1; v.forEach(x => { const c = el('div'), i = el('i'); i.style.width = (x / m * 100).toFixed(1) + '%'; c.append(el('span', '', say(x)), i); bar.append(c); }); d.append(el('h3', '', name), bar); box.append(d); });
    setTimeout(maps, 30);
  }
  NS.Compare = { open(a) { app = a; if (!panel) build(); app.pause(); const now = app.mode() === 'scenario' && app.scenario().id; if (now && now !== pick[0]) pick[1] = now; app.openOverlay('compare-panel'); show(); }, of, all };
  if (app) app.refill();
})(typeof window !== 'undefined' ? window : globalThis);
