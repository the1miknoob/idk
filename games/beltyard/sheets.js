/* sheets.js: the clever cards: graphs, the ratio helper and saved plans. */
'use strict';
const SHEETS = (() => {
  const { K, KIND, ITEMS, RECIPES, madeBy } = DATA, { HIST, TPS, GAP, SPEED, NI } = SIM, { el, pic, btn } = UI;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), num = v => v >= 100 || v === Math.round(v) ? Math.round(v) + '' : v.toFixed(1);

  /* ---- graphs ---- */
  let what = 'made';
  function graphs(sim) {
    const box = el('div', 'sheetbox'), seg = el('div', 'seg'), c = el('canvas', 'graph'), list = el('div', 'list small'), miss = el('p', 'why');
    for (const [k, n] of [['made', 'Made'], ['used', 'Used'], ['got', 'Brought home']]) { const b = btn(k === what ? 'on' : '', n, () => { what = k; for (const q of seg.children) q.classList.toggle('on', q === b); draw(); }); seg.append(b); }
    // what do the most machines wait for?
    const wait = {}; for (const m of sim.machs) if (m.st === 1 && m.miss && m.r) wait[m.miss] = (wait[m.miss] || 0) + 1;
    const worst = Object.keys(wait).sort((a, b) => wait[b] - wait[a])[0], np = sim.machs.filter(m => m.st === 3).length;
    miss.textContent = np ? '⚡ Not enough power for ' + np + (np > 1 ? ' machines.' : ' machine.') : worst ? '💡 ' + wait[worst] + (wait[worst] > 1 ? ' machines wait' : ' machine waits') + ' for ' + ITEMS[worst].many + '. Make more of that.' : '✓ No machine waits for anything.';
    box.append(miss, seg, c, list);
    function draw() {
      const h = sim.hist, n = Math.min(h.n, HIST), rate = i => sim.perMin(what, i, 30);
      const sum = i => { let s = 0; for (let q = 0; q < n; q++) s += h[what][i * HIST + (h.at - 1 - q + HIST) % HIST]; return s; };
      const top = ITEMS.map((_, i) => i).filter(i => i && sum(i)).sort((a, b) => rate(b) - rate(a) || sum(b) - sum(a));
      list.textContent = ''; const show = top.slice(0, 6);
      for (const i of top) { const r = el('div', 'row line'), dot = el('i', 'dot'); dot.style.background = show.includes(i) ? ITEMS[i].c : 'transparent'; r.append(dot, pic(i, 26), el('span', 'grow', ITEMS[i].name), el('b', '', num(rate(i)) + ' a minute')); list.append(r); }
      if (!top.length) list.append(el('p', 'muted', 'Nothing yet. Let it run for a few seconds.'));
      const dpr = Math.min(2, devicePixelRatio || 1), W = c.width = Math.round((c.clientWidth || 300) * dpr), H = c.height = Math.round(170 * dpr), g = c.getContext('2d'), N = Math.max(15, n), sm = 4;
      const val = (i, q) => { let s = 0, d = 0; for (let k = 0; k < sm; k++) if (q + k < n) { s += h[what][i * HIST + (h.at - 1 - q - k + HIST * 2) % HIST]; d++; } return d ? s / d * 30 : 0; };
      let max = 10; for (const i of show) for (let q = 0; q < n; q++) max = Math.max(max, val(i, q)); max *= 1.1;
      g.font = `600 ${12 * dpr}px Rubik, sans-serif`; g.fillStyle = css('--muted'); g.strokeStyle = css('--border'); g.lineWidth = dpr;
      for (const f of [0, .5, 1]) { const y = 14 * dpr + (H - 34 * dpr) * (1 - f); g.beginPath(); g.moveTo(40 * dpr, y); g.lineTo(W, y); g.stroke(); g.textAlign = 'right'; g.fillText(Math.round(max * f), 34 * dpr, y + 4 * dpr); }
      g.textAlign = 'left'; g.fillText(N >= 30 ? Math.round(N / 30) + ' min ago' : N * 2 + ' s ago', 40 * dpr, H - 3 * dpr); g.textAlign = 'right'; g.fillText('now', W, H - 3 * dpr);
      g.lineJoin = 'round'; for (const i of show.slice().reverse()) for (const [col, w] of [[ITEMS[i].d, 5], [ITEMS[i].c, 3]]) { g.strokeStyle = col; g.lineWidth = w * dpr; g.beginPath(); for (let q = 0; q < n; q++) g.lineTo(W - 3 * dpr - q / (N - 1) * (W - 46 * dpr), 14 * dpr + (H - 34 * dpr) * (1 - val(i, q) / max)); g.stroke(); }
      c.setAttribute('role', 'img'); c.setAttribute('aria-label', show.map(i => ITEMS[i].name + ': ' + num(rate(i)) + ' a minute').join(', ') || 'No data yet');
    }
    requestAnimationFrame(draw); return box;
  }

  /* ---- the ratio helper: how many machines for how much? ---- */
  const belt = sim => SPEED[sim.up.belt] / GAP * TPS * 60, boost = (sim, k) => 1 + (sim.up[KIND[k].up] || 0) / 2;
  function count(sim, item, perMin) {                     // everything needed, from the end back to the ore
    const need = new Float64Array(NI), rows = []; need[item] = perMin; let power = 0;
    for (let i = NI - 1; i > 0; i--) {
      if (!need[i]) continue;
      const r = madeBy[i]; let k, per;
      if (r) { k = r.by; per = r.n / r.time * 60 * boost(sim, k); for (const [q, n] of r.in) need[q] += need[i] / r.n * n; }
      else { k = i > 6 ? K.PUMP : K.DRILL; per = KIND[k].mine * 4 * 60 * boost(sim, k); }
      const m = need[i] / per; rows.push({ item: i, k, m, perMin: need[i] }); power += (KIND[k].power || 0) * m;
    }
    return { rows, power };
  }
  let want = 0, amount = 60;
  function helper(sim, items) {
    const box = el('div', 'sheetbox'), grid = el('div', 'grid'), seg = el('div', 'seg'), out = el('div', 'list small'); if (!items.includes(want)) want = items[items.length - 1] || 0;
    for (const i of items) { const b = btn('tool' + (i === want ? ' on' : ''), undefined, () => { want = i; for (const q of grid.children) q.classList.toggle('on', q === b); fill(); }, ITEMS[i].name); b.append(pic(i, 32), ITEMS[i].name); grid.append(b); }
    for (const a of [30, 60, 120, 0]) { const b = btn(a === amount ? 'on' : '', a ? a + '' : 'Full belt', () => { amount = a; for (const q of seg.children) q.classList.toggle('on', q === b); fill(); }); seg.append(b); }
    function fill() {
      out.textContent = ''; if (!want) { out.append(el('p', 'muted', 'Open a machine first.')); return; }
      const n = amount || belt(sim), { rows, power } = count(sim, want, n);
      for (const r of rows) {
        const d = el('div', 'row line'), c = Math.ceil(r.m - 1e-9), t = el('span', 'grow'); t.append(el('b', '', c + ' × ' + KIND[r.k].name + (c > 1 && r.k !== K.DRILL ? 's' : c > 1 ? 's' : '')), el('small', 'muted', ITEMS[r.item].name + ', ' + num(r.perMin) + ' a minute' + (r.perMin > belt(sim) + .1 ? ' (' + Math.ceil(r.perMin / belt(sim)) + ' belts)' : '')));
        d.append(pic(-r.k, 36), t, pic(r.item, 28)); out.append(d);
      }
      out.append(el('p', 'muted', (power ? '⚡ ' + Math.ceil(power) + ' power. ' : '') + 'Counted with your research. A drill counts with ore on all 4 blocks.'));
    }
    box.append(el('p', 'muted', 'What do you want, and how many a minute?'), grid, seg, out); fill(); return box;
  }

  /* ---- plans: save, use, share ---- */
  const KEY = 'beltyard-plans', all = () => { const a = GS.store.get(KEY, []); return Array.isArray(a) ? a.filter(p => p && typeof p.n === 'string' && Array.isArray(p.p)).slice(0, 60) : []; };
  // ✏️ EDIT: plans everybody has from the start. [name, parts: what, x, y, way, setting]
  const READY = [
    { n: '4 smelters in a row', p: [[2, 1, 0, 0], [2, 3, 0, 0], [2, 5, 0, 0], [1, 0, 0, 0], [1, 2, 0, 0], [1, 4, 0, 0], [1, 6, 0, 0], [1, 7, 0, 1], [11, 0, 1, 0], [11, 2, 1, 0], [11, 4, 1, 0], [11, 6, 1, 0]].concat([0, 1, 2, 3, 4, 5, 6, 7].map(x => [1, x, 3, 0])).map(q => q.concat([0, 0]).slice(0, 6)) },
    { n: 'Gears for wheels', p: [[1, 0, 1, 0], [2, 1, 1, 0], [12, 2, 0, 0, 6], [1, 1, 2, 1], [1, 1, 3, 0], [1, 2, 3, 0], [1, 3, 3, 0], [1, 4, 3, 3], [12, 4, 1, 0, 8], [1, 6, 1, 0]].map(q => q.concat([0, 0]).slice(0, 6)) },
  ];
  function thumb(parts, px) {
    const l = BUILD.open(parts), [w, h] = BUILD.size(l), c = el('canvas'), dpr = 2; c.width = c.height = px * dpr; c.style.width = c.style.height = px + 'px'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'), z = px * dpr / Math.max(w, h, 3); g.translate((px * dpr - w * z) / 2, (px * dpr - h * z) / 2);
    for (const p of l) {
      const s = KIND[p.k].s, x = p.x * z, y = p.y * z; g.fillStyle = p.k < 10 ? p.k === K.SPLIT ? '#ffd25e' : p.k === K.FILTER ? '#3fc07c' : '#66718c' : (ART.COLOR[p.k] || ['#888'])[0]; g.beginPath(); g.roundRect(x + z * .04, y + z * .04, s * z - z * .08, s * z - z * .08, z * .2); g.fill();
      if (p.k === K.BELT) { ART.use(g); g.save(); g.translate(x + z / 2, y + z / 2); g.rotate(p.d * Math.PI / 2); ART.line([[-z * .12, -z * .2], [z * .1, 0], [-z * .12, z * .2]], '#dfe5ee', z * .11); g.restore(); }
      else if (RECIPES[p.set] && RECIPES[p.set].by === p.k) g.drawImage(ART.big(RECIPES[p.set].out), x + z * .3, y + z * .3, (s - .6) * z, (s - .6) * z);
    }
    return c;
  }
  function plans(ctx) {                                   // ctx: { clip, use(parts), again() }
    const box = el('div', 'sheetbox'), list = el('div', 'list'), mine = all();
    if (ctx.clip) {
      const f = el('form', 'row'), i = el('input', 'field'); i.maxLength = 30; i.placeholder = 'Name of your plan'; i.setAttribute('aria-label', 'Name of your plan'); f.append(thumb(BUILD.pack(ctx.clip), 54), i, el('button', 'btn gold', 'Save'));
      f.onsubmit = e => { e.preventDefault(); mine.unshift({ n: i.value.trim() || 'My plan ' + (mine.length + 1), p: BUILD.pack(ctx.clip) }); GS.store.set(KEY, mine); GS.sfx('win'); ctx.clear(); ctx.again(); }; box.append(el('p', 'muted', 'You copied this. Keep it as a plan?'), f);
    } else box.append(el('p', 'muted', 'Copy a part of your factory (📋), then come back here to save it.'));
    mine.concat(READY).forEach((p, i) => {
      const own = i < mine.length, d = el('div', 'panel item'), t = el('div', 'grow'), r = el('div', 'row'), n = BUILD.open(p.p).length; t.append(el('b', '', p.n), el('p', 'muted', n + (n === 1 ? ' part' : ' parts')), r);
      r.append(btn('btn primary', 'Use it', () => ctx.use(BUILD.open(p.p))));
      if (own) r.append(btn('btn', '🔗 Share', () => GS.copyLink(location.origin + location.pathname + '#plan=' + GS.pack({ n: p.n, p: p.p }))), btn('btn', '🗑', () => { mine.splice(i, 1); GS.store.set(KEY, mine); ctx.again(); }, 'Delete ' + p.n));
      d.append(thumb(p.p, 76), t); list.append(d);
    });
    box.append(list); return box;
  }
  function add(o) { const l = o && BUILD.open(o.p); if (!l || !l.length) return null; const mine = all(), n = String(o.n || 'A plan').slice(0, 30); mine.unshift({ n, p: BUILD.pack(l) }); GS.store.set(KEY, mine); return n; }
  return { graphs, helper, plans, add, count, belt, thumb, READY };
})();
