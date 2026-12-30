// The window behind ⚙: name, colors, background, clock, timer lengths, reminders.
'use strict';
(function () {
  const D = Dash, { $, esc, set, S } = D, W = { true: true, false: false };
  const ACCENTS = ['#e5484d', '#ff8a3d', '#ffc53d', '#30a46c', '#12a594', '#0090ff', '#5b5bd6', '#8e4ec6', '#d946ef', '#d6409f'];   // ✏️ EDIT: the colors to pick from
  const seg = (k, l) => `<div class="seg" data-seg="${k}" role="group">${l.map(([v, n, s]) => `<button type="button" data-v="${v}" ${s ? `style="${s}"` : ''}>${n}</button>`).join('')}</div>`, num = (k, n, max) => `<label class="in">${n}<input class="field" type="number" min="1" max="${max}" data-setting="${k}"></label>`, tick = (k, n) => `<label class="toggle gap">${n} <input type="checkbox" data-setting="${k}"></label>`;
  const slide = (k, n, max, flip) => `<div class="srow"><label for="s-${k}">${n} <span class="val" id="v-${k}"></span></label><input type="range" id="s-${k}" data-setting="${k}" ${flip ? 'data-flip' : ''} min="0" max="${max}"></div>`;
  D.custom = { open() {
    D.FONTS.forEach(f => D.loadFont(f[0]));
    const d = D.dialog('Customize', `<div class="srow"><label for="s-name">Your name</label><input class="field" id="s-name" data-setting="name" maxlength="30" placeholder="Alex"></div>
      <div class="srow"><div class="label">Background</div><div class="bg-grid" id="bg-grid">${Object.entries(D.BACKGROUNDS).filter(([k]) => k !== 'image').map(([k, [n, css]]) => `<button type="button" class="bg-opt" data-bg="${k}" style="background:${k === 'sky' ? 'linear-gradient(#3d6fd0 55%,#2e8b57 55%)' : css || 'var(--surface-2)'};${k === 'none' ? 'color:var(--text);text-shadow:none' : ''}">${n}</button>`).join('')}</div>
        <p class="muted gap">The living sky follows the time of day${D.get('place') ? ' and your weather' : '. Pick a place in the Weather tile and it follows your weather too'}.</p><div class="row-form gap"><button type="button" class="btn" id="bg-upload">🖼️ Use my own picture</button><input type="file" id="bg-file" accept="image/*" hidden></div></div>
      <div class="srow"><div class="label">Theme</div>${seg('theme', [['auto', 'Auto'], ['light', '☀️ Light'], ['dark', '🌙 Dark']])}</div>
      <div class="srow"><div class="label">Accent color</div><div class="swatches" id="swatches"><button type="button" class="swatch default" aria-label="Usual color"></button>${ACCENTS.map(c => `<button type="button" class="swatch" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" class="color-input" aria-label="Any color"></div></div>
      <div class="srow"><div class="label">Font</div>${seg('font', D.FONTS.map(([f, n]) => [f, n, `font-family:'${f}'`]))}</div>
      ${slide('bgDim', 'Darken background', 80)}${slide('cardAlpha', 'Tiles see-through', 100, true)}${slide('radius', 'Corner roundness', 32)}
      <div class="srow"><div class="label">Clock</div>${seg('clock24', [['false', '12-hour'], ['true', '24-hour']])}${tick('seconds', 'Show seconds')}</div>
      <div class="srow"><div class="label">Week starts on</div>${seg('weekStart', [['1', 'Monday'], ['0', 'Sunday']])}</div>
      <div class="srow"><div class="label">Temperature</div>${seg('unit', [['c', '°C'], ['f', '°F']])}</div>
      <div class="srow"><div class="label">Focus timer lengths (minutes)</div><div class="row-form">${num('focusMin', 'Focus', 120)}${num('shortMin', 'Short break', 60)}${num('longMin', 'Long break', 60)}</div></div>
      <div class="srow"><div class="label">Remind me of events</div>${seg('remind', [['-1', 'Never'], ['0', 'On time'], ['10', '10 min before'], ['30', '30 min before']])}${tick('sound', 'Play a sound when time is up')}${tick('notify', "Show a notification if you're in another tab or app")}<p class="muted gap">Reminders only ring while this page is open in a tab.</p></div>
      <div class="srow"><div class="row-form keys-row"><button type="button" class="btn" id="c-tiles">✏ Arrange tiles</button><button type="button" class="btn" id="reset">↺ Reset look</button></div></div>`), all = q => d.querySelectorAll(q);
    d.id = 'settings';
    const sync = () => {
      const s = S(); all('[data-setting]').forEach(e => { const k = e.dataset.setting; if (e.type === 'checkbox') e.checked = !!s[k]; else if (document.activeElement !== e) e.value = 'flip' in e.dataset ? 100 - s[k] : s[k]; });
      all('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(b => { const is = (g.dataset.seg === 'theme' ? Look.theme : String(s[g.dataset.seg])) === b.dataset.v; b.classList.toggle('on', is); b.setAttribute('aria-pressed', is); }));
      all('.swatch').forEach(b => b.classList.toggle('on', (b.dataset.c || null) === s.accent)); all('.bg-opt').forEach(b => { b.classList.toggle('on', b.dataset.bg === s.bg); b.setAttribute('aria-pressed', b.dataset.bg === s.bg); });
      $('v-bgDim').textContent = s.bgDim + '%'; $('v-cardAlpha').textContent = (100 - s.cardAlpha) + '%' + (D.solid > s.cardAlpha ? ` (stops at ${100 - D.solid}% so you can still read them)` : ''); $('v-radius').textContent = s.radius + 'px';
    }, put = (k, v) => { set(k, v); sync(); };
    d.addEventListener('input', e => {
      const t = e.target, k = t.dataset.setting; if (t.classList.contains('color-input')) return put('accent', t.value); if (!k) return;
      if (k === 'notify' && t.checked && 'Notification' in window && Notification.permission !== 'granted') { t.checked = false; Notification.requestPermission().then(p => { if (p === 'granted') put('notify', true); else D.toast('Your browser is blocking notifications for this site. You can allow them in its settings.', 5000); }); return; }   // (asks only now, when you turned it on)
      let v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value; if ('flip' in t.dataset) v = 100 - v; if (t.type === 'number') { v = Math.round(+t.value); if (!(v >= +t.min && v <= +t.max)) return; } put(k, v);
    });
    d.addEventListener('click', e => {
      const b = e.target.closest('button'), g = b && b.closest('[data-seg]'); if (!b) return;
      if (g) { const k = g.dataset.seg, v = b.dataset.v; if (k === 'theme') { Look.setTheme(v); sync(); } else put(k, v in W ? W[v] : k === 'remind' || k === 'weekStart' ? +v : v); }
      else if (b.classList.contains('swatch')) put('accent', b.dataset.c || null);
      else if (b.dataset.bg) { const s = S(); if (!['none', 'sky'].includes(b.dataset.bg) && ['none', 'sky'].includes(s.bg)) { if (!s.bgDim) s.bgDim = 15; if (s.cardAlpha === 100) s.cardAlpha = 80; } put('bg', b.dataset.bg); }
      else if (b.id === 'bg-upload') $('bg-file').click(); else if (b.id === 'c-tiles') { d.close(); D.open('arrange', a => a.start()); }
      else if (b.id === 'reset' && confirm('Reset the look back to default? Your to-dos, notes and everything else stay.')) { const s = S(); Look.setTheme('auto'); D.put('settings', { ...structuredClone(D.DEFAULTS), name: s.name, unit: s.unit, clock24: s.clock24, weekStart: s.weekStart, order: s.order, hidden: s.hidden }); sync(); }
    });
    $('bg-file').onchange = e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return; const img = new Image();   // (made smaller, so it fits in the storage of the browser)
      img.onload = () => { const k = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); if (!D.put('bg-image', c.toDataURL('image/jpeg', .82))) return; const s = S(); if (!s.bgDim) s.bgDim = 25; if (s.cardAlpha === 100) s.cardAlpha = 80; put('bg', 'image'); };
      img.onerror = () => D.toast('That file isn\'t a picture this browser can open.'); img.src = URL.createObjectURL(f);
    };
    sync();
  } };
})();
