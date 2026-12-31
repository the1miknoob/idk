'use strict';
// Seek's answer cards: draws what answers.js worked out, and makes it something you can use
// (a converter, clocks, a calendar, dice, a timer, a graph you can move, equations with steps).
(function () {
  const A = window.SeekAnswers, $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };
  const lang = navigator.language || 'en', H12 = (() => { try { return /^h1[12]$/.test(new Intl.DateTimeFormat(lang, { hour: 'numeric' }).resolvedOptions().hourCycle); } catch (e) { return false; } })();
  const luck = () => { const a = new Uint32Array(1); try { crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } };
  const ask = q => A.answer(q, { now: Date.now(), tz: zone(), rnd: luck, h12: H12, mdy: /^en-(US|PH)|^en$/.test(lang) });
  // ✏️ EDIT: the picture and the color of each kind of card
  const LOOK = { sum: ['🧮', '#1557ff'], percent: ['🏷', '#b4570b'], unit: ['📐', '#0b7a79'], time: ['🕒', '#5b45d6'], date: ['📅', '#c92f66'], color: ['🎨', '#7a3cc4'], chance: ['🎲', '#c2410c'], number: ['🔢', '#1557ff'], base: ['🔢', '#1557ff'], text: ['🔤', '#0b7f4d'], shape: ['📐', '#0b7a79'], fact: ['💡', '#96650a'], timer: ['⏱', '#cf1f3c'], graph: ['📈', '#1557ff'], equation: ['🧮', '#5b45d6'], element: ['⚛', '#0b7f4d'] };
  const GROUP = { sum: 0, percent: 1, unit: 2, time: 3, date: 4, graph: 5, equation: 5, chance: 6, timer: 7, color: 8, number: 9, base: 9, text: 10, shape: 11, fact: 11, element: 11 };

  // ---------- small helpers ----------
  let note = 0;
  function toast(t) { let el = $('#seek-toast'); if (!el) { el = document.createElement('div'); el.id = 'seek-toast'; el.setAttribute('role', 'status'); document.body.append(el); } (document.querySelector('dialog[open]:last-of-type') || document.body).append(el); el.textContent = t; el.classList.add('on'); clearTimeout(note); note = setTimeout(() => el.classList.remove('on'), 2200); }
  async function copy(t, said) {
    try { await navigator.clipboard.writeText(t); } catch (e) { const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} i.remove(); if (!ok) return toast('Copying didn\'t work here'); }
    toast(said || 'Copied');
  }
  let sound = null;
  function beep(list) { try { sound = sound || new (window.AudioContext || window.webkitAudioContext)(); if (sound.state === 'suspended') sound.resume(); let t = sound.currentTime + .03; for (const [f, d, gap = 0] of list) { if (f) { const o = sound.createOscillator(), g = sound.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .01); g.gain.setValueAtTime(.16, t + d - .02); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + d); } t += d + gap; } return t - sound.currentTime; } catch (e) { return 0; } }
  const loaded = {}, script = src => loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; s.remove(); no(new Error('offline')); }; document.head.append(s); }));
  async function pencil(...f) { window.PC = window.PC || {}; for (const x of f) await script('../pencil-case/' + x + '.js'); return window.PC; }   // Pencil Case's own code does the solving
  const key = (act, ic, t, cls = '') => `<button type="button" class="btn ${cls}" data-do="${act}">${ic ? `<span aria-hidden="true">${ic}</span> ` : ''}${t}</button>`;
  const size = t => (t.length > 60 ? 19 : t.length > 34 ? 23 : t.length > 20 ? 29 : t.length > 12 ? 36 : 44);
  let stop = [];   // what has to be switched off when a new card comes (clocks, graphs)
  const every = (ms, f) => { const id = setInterval(() => { if (!document.hidden) f(); }, ms); stop.push(() => clearInterval(id)); };

  // For the daily goals: how many kinds of answers you used today (only on Seek's own page, not in a tab of the Browser)
  function used(type) {
    const day = new Date().toDateString(); let d = null; try { d = JSON.parse(localStorage.getItem('seek-day')); } catch (e) {} if (!d || d.day !== day || !Array.isArray(d.kinds)) d = { day, kinds: [] }; if (d.kinds.includes(type)) return; d.kinds.push(type); try { localStorage.setItem('seek-day', JSON.stringify(d)); } catch (e) {}
    if (window.top === window) setTimeout(() => (window.Goals ? Promise.resolve() : script('../games/goals.js')).then(() => window.Goals.record('seek-kinds', d.kinds.length)).catch(() => {}), 1200);
  }
  // ---------- one card ----------
  function show(a, o = {}) {
    clear(); used(a.type); const el = document.createElement('section'), [ic, col] = LOOK[a.type] || LOOK.sum; el.className = 'ans'; el.dataset.type = a.type; el.style.setProperty('--c', col); el.setAttribute('aria-label', a.label);
    el.innerHTML = `<header><span class="tile" aria-hidden="true">${ic}</span><b>${esc(a.label)}</b><small>On your device</small></header><div class="ask"></div><div class="big" aria-live="polite"></div><div class="lines"></div><div class="body"></div><div class="keys-row"></div>`;
    fill(el, a); const body = $('.body', el), keys = $('.keys-row', el);
    keys.innerHTML = (a.data && a.data.again ? key('again', '🔄', 'Again', 'primary') : '') + (a.copy && !a.oops ? key('copy', '📋', 'Copy') : '') + (a.data && a.data.morse ? key('play', '🔊', 'Listen') : '') + (a.type === 'sum' ? (a.copy ? '' : key('copy', '📋', 'Copy')) + key('steps', '📝', 'Show the steps') : '');
    (MORE[a.type] || (() => {}))(body, a, el, keys, o);
    keys.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset.do, now = el.now || a;
      if (d === 'copy') copy(now.copy); if (d === 'again') { const n = ask(a.q); if (n) { fill(el, n); el.now = n; chanceArt(body, n, true); } } if (d === 'steps') { b.hidden = true; steps($('.st', body), now.q); }
      if (d === 'play') { b.disabled = true; const l = []; for (const c of a.data.morse) l.push(c === '.' ? [620, .08, .06] : c === '-' ? [620, .22, .06] : c === '/' ? [0, .3] : [0, .14]); setTimeout(() => { b.disabled = false; }, beep(l) * 1000); } });
    const same = A.IDEAS[GROUP[a.type]]; if (same && o.go) { const t = document.createElement('div'); t.className = 'try'; t.innerHTML = '<span>Try also</span>' + same[2].filter(x => x !== a.q).slice(0, 4).map(x => `<button type="button" data-q="${esc(x)}">${esc(x)}</button>`).join(''); t.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) o.go(b.dataset.q); }); el.append(t); }
    return el;
  }
  function fill(el, a) { const b = $('.big', el); $('.ask', el).textContent = a.ask; b.textContent = a.big; b.hidden = !a.big; b.style.fontSize = size(a.big) + 'px'; b.classList.toggle('mono', !!(a.data && a.data.mono)); b.classList.toggle('oops', !!a.oops); $('.lines', el).innerHTML = a.more.map(t => `<p>${esc(t)}</p>`).join(''); }
  function clear() { stop.forEach(f => { try { f(); } catch (e) {} }); stop = []; }

  async function steps(body, q) {   // the order of a sum, step by step (Pencil Case)
    try { const P = await pencil('math', 'book', 'algebra', 'solve'), t = P.order(P.parse(A.signs(plain(q))).ast, { deg: true }); if (!t.length) throw 0; body.innerHTML = '<ol class="steps">' + t.map(r => stepHtml(P, r)).join('') + '</ol>'; } catch (e) { body.innerHTML = '<p class="small">First brackets, then powers and roots, then × and ÷, and + and − at the end.</p>'; }
  }
  const pretty = (P, t) => { try { return P.pretty(t); } catch (e) { return esc(t); } }, stepHtml = (P, r) => { const [say, ...f] = r.map(x => (typeof x === 'string' ? x : x && x.t || String(x))); return `<li><span>${say.split('`').map((p, i) => (i % 2 ? pretty(P, p) : esc(p))).join('')}</span>${f.map(x => `<div class="f">${pretty(P, x)}</div>`).join('')}</li>`; };

  const plain = q => String(q || '').replace(/^(what is|what's|what’s|how much is|calculate|calc|compute|work out) /i, '').replace(/\s*[=?]+$/, '');
  const MORE = {
    // ---------- the calculator: change the sum right here ----------
    sum(body, a, el, keys) {
      const tool = a.data && a.data.tool; body.innerHTML = `<div class="sumf"><input type="text" value="${tool ? '' : esc(plain(a.q))}" placeholder="Type a sum, like 12*(3+4)" aria-label="Your sum" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false"><div class="pad9">${'( ) ÷ × − + ^ √ % ⌫'.split(' ').map(k => `<button type="button" data-k="${k}"${k === '⌫' ? ' aria-label="Delete"' : ''}>${k === '⌫' ? '←' : k}</button>`).join('')}</div></div><div class="st"></div>`;
      const inp = $('input', body), st = $('.st', body), more = n => { const b = $('[data-do=steps]', keys); b.hidden = !n || n.oops || !/[+−×÷^(!%].*[+−×÷^(!%√]/.test(n.ask); };
      more(tool ? null : a); if (!tool) el.now = a; const draw = () => { const v = inp.value.trim(), n = A.sum(v) || (/^-?[\d.,]*$/.test(v) ? { ask: '', big: v || '0', more: [], copy: v } : null); st.innerHTML = ''; el.classList.toggle('dim', !n); if (!n) return more(null); n.q = v; el.now = n; fill(el, n); more(/[+−×÷^]/.test(n.ask) ? n : null); };
      inp.addEventListener('input', draw); $('.pad9', body).addEventListener('pointerdown', e => e.preventDefault());   // (the keyboard stays as it is)
      $('.pad9', body).addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; let s = inp.selectionStart, t = inp.selectionEnd; if (k === '⌫') { if (s === t && s > 0) s--; inp.setRangeText('', s, t, 'end'); } else inp.setRangeText(k === '√' ? '√(' : k, s, t, 'end'); draw(); });
      if (tool && matchMedia('(hover: hover)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 0);
    },
    // ---------- units: change the number or the units right here ----------
    unit(body, a, el) {
      if (!a.data || !a.data.fam) return; const F = A.FAM[a.data.fam].list, pick = (id, v, n) => `<select data-k="${n}" aria-label="${n === 'from' ? 'From' : 'To'}">${F.map(u => `<option value="${esc(u.id)}"${u.id === v ? ' selected' : ''}>${esc(u.many)}${u.id === u.many ? '' : ` (${esc(u.id)})`}</option>`).join('')}</select>`;
      body.innerHTML = `<div class="conv"><input type="number" inputmode="decimal" step="any" value="${+a.data.amount}" aria-label="How much">${pick('from', a.data.from, 'from')}<button type="button" class="icon-btn swap" aria-label="Swap the units" title="Swap">⇄</button>${pick('to', a.data.to, 'to')}</div><details><summary>In all other units</summary><div class="tab"></div></details>`;
      const inp = $('input', body), [f, t] = all('select', body), draw = first => {
        const v = parseFloat(inp.value), x = A.UNITS[f.value], y = A.UNITS[t.value], tab = $('.tab', body); if (!isFinite(v)) { tab.innerHTML = ''; return; }
        tab.innerHTML = F.filter(u => u !== x).map(u => `<div><b>${esc(A.tidy(A.convert(v, x, u)))}</b> <span>${esc(u.many)}</span></div>`).join(''); if (first) return;
        const n = A.units(`${v} ${x.id} in ${y.id}`) || { ask: `${A.tidy(v)} ${x.many} =`, big: `${A.tidy(A.convert(v, x, y))} ${y.many}`, more: [], copy: String(A.convert(v, x, y)) }; el.now = n; fill(el, n);
      };
      draw(true); body.addEventListener('input', () => draw()); $('.swap', body).addEventListener('click', () => { [f.value, t.value] = [t.value, f.value]; draw(); });
    },
    // ---------- clocks: they tick, and you can move the time ----------
    time(body, a, el) {
      const Z = a.data.zones; if (Z.length < 2) { every(1000, () => { const n = ask(a.q); if (n) fill(el, n); }); return; }
      body.innerHTML = `<div class="clocks">${Z.map((z, i) => `<div><b></b><span>${esc(i && z.name === 'where you are' ? 'You' : z.name === 'where you are' ? 'You' : z.name)}</span><small></small></div>`).join('')}</div><label class="slide"><span>Move the time</span><input type="range" min="-48" max="48" value="0" step="1" aria-label="Move the time, half an hour at a time"></label>`;
      const r = $('input', body), t0 = a.data.t, draw = () => { const t = (t0 || Date.now()) + r.value * 1800000, d0 = A.dayAt(t, Z[Z.length - 1].tz === zone() ? zone() : Z[0].tz); all('.clocks > div', body).forEach((d, i) => { const h = new Date(t + A.offset(t, Z[i].tz) * 60000).getUTCHours(); $('b', d).textContent = A.clock(t, Z[i].tz, H12); const k = A.dayAt(t, Z[i].tz) - d0; $('small', d).textContent = A.DAYS[A.wd(A.dayAt(t, Z[i].tz))] + (k > 0 ? ', a day later' : k < 0 ? ', a day earlier' : ''); d.dataset.night = h < 7 || h > 20 ? 1 : 0; }); r.setAttribute('aria-valuetext', A.clock(t, Z[0].tz, H12) + ' in ' + Z[0].name); };
      draw(); r.addEventListener('input', draw); if (!t0) every(5000, draw);
    },
    // ---------- days: a calendar page, or the moon ----------
    date(body, a) {
      const d = a.data || {}; if (d.moon !== undefined) { body.innerHTML = moonArt(d.moon); return; } const day = d.n !== undefined ? d.n : d.b; if (day === undefined && !d.month) return;
      let [y, m] = d.month ? [d.y, d.m] : A.ymd(day); const o = A.offset(Date.now(), zone()), today = Math.floor((Date.now() + (o || 0) * 60000) / 864e5), draw = () => {
        const f = A.dn(y, m, 1), lead = (A.wd(f) + 6) % 7, n = A.len(y, m); let g = 'Mo Tu We Th Fr Sa Su'.split(' ').map(x => `<i>${x}</i>`).join('') + '<span></span>'.repeat(lead); for (let k = 0; k < n; k++) { const x = f + k, c = (x === today ? 'today ' : '') + (!d.month && (x === day || x === d.a) ? 'hit ' : '') + (d.a !== undefined && x > Math.min(d.a, d.b) && x < Math.max(d.a, d.b) ? 'in' : ''); g += `<span${c ? ` class="${c}"` : ''}${x === today ? ' aria-current="date"' : ''}>${k + 1}</span>`; }
        $('.cal b', body).textContent = `${A.MON[m - 1]} ${y}`; $('.cal .grid', body).innerHTML = g;
      };
      body.innerHTML = '<div class="cal"><div class="bar"><button type="button" class="icon-btn" data-m="-1" aria-label="Month before">◀</button><b aria-live="polite"></b><button type="button" class="icon-btn" data-m="1" aria-label="Next month">▶</button></div><div class="grid"></div></div>'; draw();
      body.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { m += +b.dataset.m; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } draw(); } });
    },
    // ---------- colors ----------
    color(body, a, el) {
      const draw = n => { const d = n.data, sw = (h, big) => `<button type="button" data-hex="${h}" style="background:${h}" aria-label="Color ${h}" title="${h}"${big ? ' class="b"' : ''}></button>`; body.innerHTML = `<label class="swatch" style="background:${d.hex};color:${d.white ? '#fff' : '#000'}"><span>Tap to pick another color</span><input type="color" value="${d.hex}" aria-label="Pick a color"></label><div class="codes">${[d.hex.toUpperCase(), d.rgb, d.hsl].map(c => `<button type="button" class="btn" data-copy="${c}">${c}</button>`).join('')}</div><div class="strip"><span>Lighter and darker</span><div>${d.shades.map(h => sw(h)).join('')}</div></div><div class="strip"><span>Goes well with it</span><div>${d.friends.map(h => sw(h)).join('')}</div></div>`; };
      draw(a); const set = h => { const n = A.paint(A.rgbOf(h)); fill(el, n); el.now = n; draw(n); };
      body.addEventListener('click', e => { const c = e.target.closest('[data-copy]'), h = e.target.closest('[data-hex]'); if (c) copy(c.dataset.copy); if (h) set(h.dataset.hex); }); body.addEventListener('change', e => { if (e.target.type === 'color') set(e.target.value); });
    },
    chance(body, a) { chanceArt(body, a, true); },
    // ---------- equations with steps ----------
    async equation(body, a, el, keys, o) {
      body.innerHTML = '<p class="small">Working it out…</p>';
      try { const P = await pencil('math', 'book', 'algebra', 'solve'), r = P.solve(a.data.text), sol = (r.sols || []).map(s => s.t); let big = r.system || r.out ? (r.out || []).join(', ') : r.range ? r.range : r.none ? 'No solution' : sol.length ? `${r.v} = ${sol.join(' or ')}` : r.all || r.fact ? 'Always true' : 'No solution';
        if (!r.steps || !r.steps.length) throw 0; const b = $('.big', el); b.hidden = false; b.innerHTML = big.split(/( or |, )/).map(p => (/^( or |, )$/.test(p) ? esc(p) : /[a-z0-9]/i.test(p) && !/^(No|Always)/.test(p) ? pretty(P, p) : esc(p))).join(''); b.style.fontSize = Math.min(38, size(big)) + 'px'; a.copy = big; keys.innerHTML = key('copy', '📋', 'Copy'); $('.ask', el).innerHTML = a.data.text.split('; ').map(t => pretty(P, t)).join(', &nbsp;'); body.innerHTML = '<ol class="steps">' + r.steps.map(s => stepHtml(P, s)).join('') + '</ol>';
        const m = a.data.text.match(/^([^=<>;]+)=([^=<>;]+)$/); if (m && /x/.test(m[0]) && !/[a-wyz]/.test(m[0].replace(/sqrt|sin|cos|tan|log|ln|abs/g, '')) && o.go) { const k = document.createElement('button'); k.type = 'button'; k.className = 'btn'; k.textContent = '📈 See it as a graph'; k.addEventListener('click', () => o.go(`graph ${m[1].trim()}${m[2].trim() === '0' ? '' : ', ' + m[2].trim()}`)); keys.append(k); }
      } catch (e) { body.innerHTML = `<p class="small">${e && e.message === 'offline' ? 'The solver couldn\'t be loaded. Check your internet and try again.' : 'Seek can\'t solve this one. ' + esc(e && e.message && e.message.length < 140 ? e.message : '')}</p>`; if (o.failed) o.failed(); }
    },
    async element(body, a, el, keys, o) {
      try { const P = await pencil('elements'), n = a.data.name.toLowerCase(), e = P.EL.find(x => x.name.toLowerCase() === n || x.s.toLowerCase() === n || String(x.z) === n) || P.EL.find(x => x.name.toLowerCase() === n.replace('aluminum', 'aluminium').replace('sulphur', 'sulfur').replace('cesium', 'caesium')); if (!e) { el.remove(); return; }
        $('.ask', el).textContent = `Element number ${e.z}`; const b = $('.big', el); b.hidden = false; b.textContent = e.name; b.style.fontSize = '38px'; body.innerHTML = `<div class="elem"><div class="tile2"><small>${e.z}</small><b>${esc(e.s)}</b></div><dl><div><dt>Symbol</dt><dd>${esc(e.s)}</dd></div><div><dt>Atomic number</dt><dd>${e.z}</dd></div><div><dt>Atomic mass</dt><dd>${e.long ? '[' + e.mass + ']' : e.mass}</dd></div></dl></div><p>${esc(e.f)}</p>`; } catch (e) { el.remove(); }
    },
    timer(body, a) { a.data.watch ? watch(body) : timer(body, a.data.ms); },
    graph(body, a) { graph(body, a.data.f); },
  };

  function moonArt(p) { const lit = p < .5, r = 46, k = Math.cos(p * 2 * Math.PI), rx = Math.abs(k) * r, d = `M50 ${50 - r} A${r} ${r} 0 0 ${lit ? 1 : 0} 50 ${50 + r} A${rx} ${r} 0 0 ${(k > 0) === lit ? 0 : 1} 50 ${50 - r}`; return `<svg class="moon" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="#2b3350"/><path d="${d}" fill="#f4ecd0"/><g fill="#000" opacity=".07"><circle cx="38" cy="36" r="9"/><circle cx="62" cy="58" r="12"/><circle cx="40" cy="68" r="6"/><circle cx="66" cy="32" r="5"/></g></svg>`; }
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function chanceArt(body, a, move) {
    const d = a.data || {}, one = v => (d.sides === 6 ? `<svg viewBox="0 0 48 52"><rect x="1" y="5" width="46" height="46" rx="11" fill="var(--edge)"/><rect x="1" y="1" width="46" height="46" rx="11" fill="var(--face)"/>${PIPS[v].map(i => `<circle cx="${12 + i % 3 * 12}" cy="${12 + Math.floor(i / 3) * 12}" r="4.4" fill="var(--pip)"/>`).join('')}</svg>` : `<span class="num">${v}</span>`);
    body.innerHTML = d.dice ? `<div class="dice" aria-hidden="true">${d.dice.map(one).join('')}</div>` : d.coins ? `<div class="dice coins" aria-hidden="true">${d.coins.map(c => `<span class="coin${c ? '' : ' t'}">${c ? 'H' : 'T'}</span>`).join('')}</div>` : '';
    if (move && !calm()) all('.dice > *', body).forEach((x, i) => x.animate && x.animate([{ transform: 'translateY(-14px) rotate(-90deg)', opacity: .3 }, { transform: 'translateY(4px) rotate(8deg)', opacity: 1 }, { transform: 'none' }], { duration: 320 + i * 25, easing: 'ease-out' }));
  }

  // ---------- timer: keeps going while you search for other things, and after closing the page ----------
  const T = { total: 0, end: 0, left: 0, on: false, rang: false }; try { const s = JSON.parse(localStorage.getItem('seek-timer')); if (s && s.end > Date.now() - 6e5 && s.total > 0 && s.end - Date.now() <= s.total + 1000) Object.assign(T, { total: +s.total, end: +s.end, on: true }); } catch (e) {}
  const keep = () => { try { if (T.on) localStorage.setItem('seek-timer', JSON.stringify({ total: T.total, end: T.end })); else localStorage.removeItem('seek-timer'); } catch (e) {} }, left = () => (T.on ? Math.max(0, T.end - Date.now()) : T.left), hms = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  let tick = 0, title = '', tb = null;   // tb: the timer's card, when there is one
  function run() { clearInterval(tick); if (T.on) tick = setInterval(beat, 250); beat(); }
  function beat() {
    const l = left(), box = tb && $('.timer', tb), pill = $('#seek-pill'); if (T.on && l <= 0 && !T.rang) { T.on = false; T.left = 0; T.rang = true; keep(); clearInterval(tick); ring(); }
    if (box) { $('b', box).textContent = hms(l); const c = $('.ring', box); c.style.strokeDashoffset = 283 * (1 - (T.total ? l / T.total : 0)); const g = $('[data-t=go]', tb); if (g) g.innerHTML = T.on ? '⏸ Pause' : '▶ ' + (l > 0 && l < T.total ? 'Go on' : 'Start'); box.classList.toggle('done', T.rang); }
    if (pill) { pill.hidden = !(T.on || T.rang) || !!(box && box.isConnected); $('b', pill).textContent = T.rang ? 'Time\'s up' : hms(l); }
    if (T.on) { if (!title) title = document.title; document.title = hms(l) + ' · Timer'; } else if (title) { if (!T.rang) { document.title = title; title = ''; } }
  }
  let bell = 0;
  function ring() { let k = 0; const go = () => { if (!T.rang || k++ > 11) { clearInterval(bell); return; } beep([[880, .12, .05], [1175, .12, .05], [1568, .2]]); document.title = k % 2 ? 'Time\'s up!' : title || 'Seek'; }; clearInterval(bell); bell = setInterval(go, 1100); go(); toast('Time\'s up!'); if (navigator.vibrate) try { navigator.vibrate([200, 100, 200]); } catch (e) {} }
  function quiet() { T.rang = false; clearInterval(bell); if (title) { document.title = title; title = ''; } }
  function timer(body, ms) {
    if (!T.on && !(T.left > 0)) { quiet(); T.total = T.left = ms; } else if (Math.abs(T.total - ms) > 500 && !T.on) { T.total = T.left = ms; }
    body.innerHTML = `<div class="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="ring" cx="50" cy="50" r="45"/></svg><b role="timer"></b></div><div class="t-keys"><button type="button" class="btn primary" data-t="go"></button><button type="button" class="btn" data-t="plus">➕ 1 min</button><button type="button" class="btn" data-t="reset">↺ Reset</button></div><div class="t-set">${[1, 3, 5, 10, 25, 45].map(m => `<button type="button" class="btn" data-min="${m}">${m} min</button>`).join('')}</div>`;
    body.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.min) { quiet(); T.total = T.left = d.min * 60000; if (T.on) T.end = Date.now() + T.total; }
      if (d.t === 'go') { if (T.on) { T.left = left(); T.on = false; } else { quiet(); if (!(T.left > 0)) T.left = T.total; T.end = Date.now() + T.left; T.on = true; beep([[660, .06]]); } } if (d.t === 'plus') { if (T.rang) { quiet(); T.left = 0; T.total = 0; } T.total += 60000; if (T.on) T.end += 60000; else T.left += 60000; } if (d.t === 'reset') { quiet(); T.on = false; T.left = T.total; } keep(); run(); });
    tb = body; stop.push(() => { tb = null; setTimeout(beat, 0); }); run(); requestAnimationFrame(beat);
  }
  function watch(body) {
    let from = 0, sum = 0, laps = [], raf = 0; const now = () => sum + (from ? performance.now() - from : 0), f = ms => { const s = ms / 1000, m = Math.floor(s / 60); return (m > 59 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + (s % 60).toFixed(2).padStart(5, '0'); };
    body.innerHTML = '<div class="watch"><b role="timer">0:00.00</b></div><div class="t-keys"><button type="button" class="btn primary" data-w="go">▶ Start</button><button type="button" class="btn" data-w="lap">🏁 Lap</button><button type="button" class="btn" data-w="zero">↺ Reset</button></div><ol class="laps"></ol>';
    const b = $('.watch b', body), loop = () => { b.textContent = f(now()); raf = from ? requestAnimationFrame(loop) : 0; }; stop.push(() => cancelAnimationFrame(raf));
    body.addEventListener('click', e => { const k = e.target.closest('[data-w]'); if (!k) return; const d = k.dataset.w; if (d === 'go') { if (from) { sum = now(); from = 0; b.textContent = f(sum); } else { from = performance.now(); loop(); } k.textContent = from ? '⏸ Stop' : '▶ Go on'; } if (d === 'lap' && now() > 0) { laps.push(now()); $('.laps', body).insertAdjacentHTML('afterbegin', `<li value="${laps.length}">${f(now() - (laps[laps.length - 2] || 0))} <small>${f(now())}</small></li>`); } if (d === 'zero') { from = 0; sum = 0; laps = []; $('.laps', body).innerHTML = ''; b.textContent = f(0); $('[data-w=go]', body).textContent = '▶ Start'; } });
  }
  function pill() { if ($('#seek-pill')) return; const p = document.createElement('button'); p.type = 'button'; p.id = 'seek-pill'; p.hidden = true; p.innerHTML = '<span aria-hidden="true">⏱</span> <b></b><span class="sr-only"> on your timer. Open it</span>'; document.body.append(p); p.addEventListener('click', () => { if (T.rang) { quiet(); T.total = T.total || 300000; T.left = T.total; run(); return; } if (window.Seek) window.Seek.go('timer', 'web', true); }); run(); }

  // ---------- graph ----------
  const INK = ['#1557ff', '#d6336c', '#0b8a5b', '#c2570c', '#7a3cc4'], INKD = ['#7fa6ff', '#ff86ad', '#4fd6a0', '#ffab66', '#c3a0f5'];
  function graph(body, list) {
    body.innerHTML = '<div class="g"><canvas tabindex="0" role="img"></canvas><div class="g-keys"><button type="button" class="icon-btn" data-z=".6" aria-label="Zoom in">➕</button><button type="button" class="icon-btn" data-z="1.667" aria-label="Zoom out">➖</button><button type="button" class="icon-btn" data-z="0" aria-label="Back to the start">↺</button></div></div><div class="g-f"></div><p class="g-say" aria-live="polite"></p>';
    const cv = $('canvas', body), c = cv.getContext('2d'), box = $('.g-f', body), say = $('.g-say', body); let F = [], V = { x: 0, y: 0, k: 10 }, W = 0, H = 0, at = null, wait = 0, touched = false;
    const row = (t, i) => `<label class="fx"><i style="--i:${i}"></i><span>y =</span><input type="text" value="${esc(t)}" data-i="${i}" aria-label="Function ${i + 1}" autocapitalize="off" autocorrect="off" spellcheck="false"></label>`;
    const rows = () => { box.innerHTML = list.map(row).join('') + (list.length < 5 ? '<button type="button" class="btn" data-add>➕ Add a function</button>' : ''); };
    const build = () => { F = list.map(t => { try { return A.fast(A.read(A.signs(t).replace(/^(y|f\(x\)) ?= ?/, ''), 'x')); } catch (e) { return null; } }); all('input', box).forEach((n, i) => n.setAttribute('aria-invalid', String(!F[i] && !!list[i].trim()))); };
    const sx = x => W / 2 + (x - V.x) * W / (2 * V.k), sy = y => H / 2 - (y - V.y) * W / (2 * V.k), ux = p => V.x + (p - W / 2) * 2 * V.k / W, uy = p => V.y - (p - H / 2) * 2 * V.k / W, fine = x => A.num(+x.toFixed(Math.max(0, 3 - Math.floor(Math.log10(V.k)))), 5);
    const flat = f => { const a = f(ux(3)); return [.21, .43, .68, .97].every(k => f(ux(W * k)) === a); };   // (a line like y = 0 has no single points to show)
    function zeros() { const out = []; const root = (g, label) => { let a = ux(0), b = g(a); for (let p = 2; p <= W && out.length < 24; p += 2) { const x = ux(p), y = g(x); if (isFinite(y) && isFinite(b)) { if (y === 0) out.push([x, label]); else if (b * y < 0) { let l = a, r = x; for (let i = 0; i < 50; i++) { const m = (l + r) / 2; if (g(l) * g(m) <= 0) r = m; else l = m; } const v = g((l + r) / 2); if (Math.abs(v) < Math.abs(b) + 1e-9 && Math.abs(v) < V.k / 50) out.push([(l + r) / 2, label]); } } a = x; b = y; } }; F.forEach((f, i) => { if (f && !flat(f)) root(f, [i]); }); F.forEach((f, i) => F.forEach((g, j) => { if (f && g && j > i) root(x => f(x) - g(x), [i, j]); })); return out.filter((z, i) => out.findIndex(q => String(q[1]) === String(z[1]) && Math.abs(q[0] - z[0]) < V.k / 200) === i).map(([x, l]) => ({ x: Math.abs(x) < 1e-9 ? 0 : x, y: l.length > 1 ? F[l[0]](x) : 0, l })); }
    let Z = [];
    function draw() {
      wait = 0; const r = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } W = w; H = h; c.setTransform(r, 0, 0, r, 0, 0);
      const s = getComputedStyle(document.documentElement), v = n => s.getPropertyValue(n).trim(), dark = document.documentElement.dataset.theme === 'dark', ink = dark ? INKD : INK; c.fillStyle = v('--surface'); c.fillRect(0, 0, W, H);
      const raw = V.k * 2 / (W / 70), p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].find(m => m * p >= raw) * p; c.lineWidth = 1; c.font = '500 12px Rubik, sans-serif'; c.strokeStyle = v('--border'); c.beginPath(); const x0 = Math.ceil(ux(0) / step), x1 = Math.floor(ux(W) / step), y0 = Math.ceil(uy(H) / step), y1 = Math.floor(uy(0) / step); for (let i = x0; i <= x1; i++) { const q = Math.round(sx(i * step)) + .5; c.moveTo(q, 0); c.lineTo(q, H); } for (let i = y0; i <= y1; i++) { const q = Math.round(sy(i * step)) + .5; c.moveTo(0, q); c.lineTo(W, q); } c.stroke();
      const ax = Math.min(W - 1, Math.max(0, sx(0))), ay = Math.min(H - 1, Math.max(0, sy(0))); c.strokeStyle = v('--muted'); c.lineWidth = 2; c.beginPath(); c.moveTo(ax, 0); c.lineTo(ax, H); c.moveTo(0, ay); c.lineTo(W, ay); c.stroke(); c.fillStyle = v('--muted'); c.textAlign = 'center'; c.textBaseline = 'top'; for (let i = x0; i <= x1; i++) if (i) c.fillText(A.num(i * step, 5), sx(i * step), Math.min(H - 16, ay + 5)); c.textAlign = ax > W - 40 ? 'right' : 'left'; c.textBaseline = 'middle'; for (let i = y0; i <= y1; i++) if (i) c.fillText(A.num(i * step, 5), ax + (ax > W - 40 ? -6 : 6), sy(i * step));
      c.lineWidth = 3; c.lineJoin = 'round'; F.forEach((f, i) => { if (!f) return; c.strokeStyle = ink[i]; c.beginPath(); let on = false, last = 0; for (let q = 0; q <= W; q += .75) { const y = f(ux(q)), t = sy(y); if (!isFinite(y) || (on && Math.abs(t - last) > H * 1.5 && (t < 0) !== (last < 0))) { on = false; if (!isFinite(y)) continue; } const k = Math.max(-H, Math.min(2 * H, t)); if (on) c.lineTo(q, k); else c.moveTo(q, k); on = true; last = t; } c.stroke(); });
      for (const z of Z) { const x = sx(z.x), y = sy(z.y); c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = z.l.length > 1 ? v('--gold') : v('--surface'); c.strokeStyle = ink[z.l[0]]; c.lineWidth = 2.5; c.fill(); c.stroke(); }
      if (at) { const f = F[at.i]; if (f) { const y = f(at.x); if (isFinite(y)) { const x = sx(at.x), t = sy(y); c.beginPath(); c.arc(x, t, 7, 0, 7); c.fillStyle = ink[at.i]; c.fill(); const l = `${fine(at.x)} , ${fine(y)}`; c.font = '600 14px Rubik, sans-serif'; const w2 = c.measureText(l).width + 16, bx = Math.max(4, Math.min(W - w2 - 4, x - w2 / 2)), by = t < 44 ? t + 14 : t - 38; c.fillStyle = v('--text'); c.beginPath(); c.roundRect ? c.roundRect(bx, by, w2, 26, 8) : c.rect(bx, by, w2, 26); c.fill(); c.fillStyle = v('--bg'); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(l, bx + 8, by + 13.5); } } }
    }
    const redo = fresh => { if (fresh) { Z = zeros(); const n = Z.filter(z => z.l.length === 1), m = Z.filter(z => z.l.length > 1); say.textContent = [n.length ? `Crosses the x-axis at x = ${[...new Set(n.map(z => z.x).sort((a, b) => a - b).map(fine))].slice(0, 6).join(', ')}.` : '', m.length ? `The lines meet at ${m.slice(0, 4).map(z => `(${fine(z.x)}, ${fine(z.y)})`).join(', ')}.` : ''].filter(Boolean).join(' ') || (touched ? '' : 'Drag to move, use + and − to zoom, tap a line to read it.'); cv.setAttribute('aria-label', `Graph of ${list.filter(Boolean).map(t => 'y = ' + t).join(' and ')}. ${say.textContent} Arrow keys move it, plus and minus zoom.`); } if (!wait) wait = requestAnimationFrame(draw); };
    const zoom = (k, px = W / 2, py = H / 2) => { const x = ux(px), y = uy(py); V.k = Math.min(1e6, Math.max(1e-4, V.k * k)); V.x += x - ux(px); V.y += y - uy(py); redo(true); }, home = () => { V = { x: 0, y: 0, k: 10 }; at = null; redo(true); };
    const P = new Map(); let gap = 0, moved = 0; const near = (px, py) => { let b = null; F.forEach((f, i) => { if (!f) return; const d = Math.abs(sy(f(ux(px))) - py); if (d < 34 && (!b || d < b.d)) b = { d, i, x: ux(px) }; }); const z = Z.find(q => Math.hypot(sx(q.x) - px, sy(q.y) - py) < 16); at = z ? { i: z.l[0], x: z.x } : b; };
    const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} P.set(e.pointerId, spot(e)); moved = 0; gap = 0; touched = true; }); cv.addEventListener('pointermove', e => { const s = spot(e), o = P.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') { near(...s); redo(); } return; } if (P.size === 1) { V.x -= (s[0] - o[0]) * 2 * V.k / W; V.y += (s[1] - o[1]) * 2 * V.k / W; moved += Math.abs(s[0] - o[0]) + Math.abs(s[1] - o[1]); if (moved > 6) at = null; } P.set(e.pointerId, s); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; moved = 99; } redo(); });
    const up = e => { if (!P.delete(e.pointerId)) return; if (moved < 7) near(...spot(e)); redo(true); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { if (!touched && !e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, ...spot(e)); }, { passive: false });
    cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (m) { V.x += m[0] * V.k / 6; V.y += m[1] * V.k / 6; } else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); else if (e.key === '0') home(); else return; e.preventDefault(); e.stopPropagation(); redo(true); });
    body.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) { +z.dataset.z ? zoom(+z.dataset.z) : home(); } if (e.target.closest('[data-add]')) { list.push(''); rows(); build(); $(`input[data-i="${list.length - 1}"]`, box).focus(); } }); box.addEventListener('input', e => { const i = e.target.dataset.i; if (i !== undefined) { list[i] = e.target.value; build(); at = null; redo(true); } });
    list = list.slice(); rows(); build(); const ro = new ResizeObserver(() => { draw(); redo(true); }); ro.observe(cv); stop.push(() => ro.disconnect()); requestAnimationFrame(() => { draw(); redo(true); });
    body.graph = { get list() { return list; }, get view() { return V; }, get zeros() { return Z; }, draw };
  }
  if (document.body) pill(); else addEventListener('DOMContentLoaded', pill);
  window.SeekCards = { ask, show, clear, toast, copy, esc, LOOK, timer: T };
})();
