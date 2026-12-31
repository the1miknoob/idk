// Nuke Sim: how many nuclear weapons there were since 1945, what the treaties changed, and what people can do.
(function (root) {
  'use strict';
  const NS = root.NS = root.NS || {};
  // ✏️ EDIT: all nuclear warheads in the world, rounded (old ones that wait to be taken apart are included).
  // From Norris and Kristensen, Bulletin of the Atomic Scientists, 2006 and 2010, and the SIPRI Yearbooks 2010 to 2025
  const WORLD = [[1945, 2], [1950, 300], [1955, 2600], [1960, 20000], [1965, 38000], [1970, 38000], [1975, 47000], [1980, 55000], [1986, 70000], [1990, 58000], [1995, 40000], [2000, 32000], [2006, 27000], [2010, 22600], [2015, 15850], [2020, 13400], [2025, 12200]];
  // The nine countries, January 2025 (SIPRI Yearbook 2025)
  const NINE = [['Russia', 5459], ['United States', 5177], ['China', 600], ['France', 290], ['United Kingdom', 225], ['India', 180], ['Pakistan', 170], ['Israel', 90], ['North Korea', 50]];
  // What happened, for the line under the chart and the marks on it (true = a treaty)
  const EVENTS = [[1945, 'The first bombs. Two cities are destroyed.'], [1949, 'The Soviet Union has the bomb too. The race begins.'], [1955, 'Einstein and ten other scientists warn the world.'], [1963, 'Test ban: no more tests in the air, in space or under water.', true], [1968, 'Non-Proliferation Treaty: stop the spread. Nine countries have nuclear weapons today; Kennedy had feared 15 to 25.', true], [1972, 'First limits for the United States and the Soviet Union (SALT).', true], [1986, 'The most there ever were: about 70,000.'], [1987, 'INF treaty: a whole kind of missile disappears.', true], [1991, 'START: both sides take thousands of warheads apart.', true], [1996, 'Treaty against all tests. Almost everybody keeps to it.', true], [2010, 'New START: 1,550 warheads ready for use for each side.', true], [2021, 'The UN treaty that bans nuclear weapons is in force.', true], [2025, 'About 12,200 are left. In some countries the number grows again.']];
  // ✏️ EDIT: what people can do
  const DO = [
    ['Know what it is about', 'You have just seen what these weapons do. Most people never have. Tell somebody, or read one of the stories here with a friend.'],
    ['Ask the people you vote for', 'Or will vote for. Write to them: What do you do for talks, for new treaties, for the ban on tests? In the 1980s letters and marches helped to bring both sides to the table.'],
    ['Join others', 'There are groups in most countries: doctors (IPPNW, Nobel Peace Prize 1985), scientists (Pugwash, 1995), young people and many others (ICAN, 2017).'],
    ['Check before you share', 'In a crisis, wrong news travels fast. Petrov and Arkhipov took their time. You can do that too.'],
    ['Know people on the other side', 'School exchanges, sports, games, science: it is harder to be afraid of a country when you have a friend there.'],
    ['If it scares you', 'That is normal, and you are not alone with it. Talk to somebody you trust. Doing one small thing helps more than reading about it all night.']];

  const at = y => { for (let i = 1; i < WORLD.length; i++) if (y <= WORLD[i][0]) { const [a, b] = WORLD[i - 1], [c, d] = WORLD[i]; return b + (d - b) * (y - a) / (c - a); } return WORLD[WORLD.length - 1][1]; };
  const round = n => { if (n < 100) return Math.round(n); const p = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  NS.Numbers = { WORLD, NINE, EVENTS, at, round };
  if (typeof module !== 'undefined' && module.exports) { module.exports = NS; return; }

  let app = null, panel = null, year = 1986, same = false;
  const $ = s => panel.querySelector(s);
  function build() {
    panel = document.createElement('div'); panel.className = 'overlay'; panel.id = 'numbers-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'numbers-title');
    panel.innerHTML = `<div class="card wide-card"><button class="close" type="button" aria-label="Close">✕</button><div class="card-kicker">Numbers</div>
<h2 id="numbers-title">From 70,000 down to 12,000</h2><p>All nuclear warheads in the world, year by year. Each gold mark is a treaty. Drag to look at a year.</p>
<div class="nu-now"><b></b> <span></span></div><div class="nu-chart"><input type="range" min="1945" max="2025" step="1" aria-label="Year"><canvas aria-hidden="true"></canvas></div><p class="nu-ev" aria-live="polite"></p>
<label class="nu-if"><input type="checkbox"> <span>What if nothing had changed after 1986?</span></label><p class="nu-iftext" hidden></p>
<p class="src">Rounded. Nobody outside knows the exact numbers, and studies differ by some percent. Sources: Norris and Kristensen, Bulletin of the Atomic Scientists, 2006 and 2010; SIPRI Yearbooks 2010 to 2025.</p>
<h3>Who has them (January 2025)</h3><div class="nu-nine"></div><p class="src">Source: SIPRI Yearbook 2025</p>
<h3>What people can do</h3><p>More than 4 out of 5 nuclear weapons are gone. That didn't happen by itself: people asked for it, for years.</p><div class="nu-do"></div>
<p>Experts don't agree on everything. Some say nuclear weapons keep big countries from attacking each other. Others say that luck has kept us safe, and that luck ends. But on this almost all of them agree: talk to each other, keep the hotlines open, no new tests, and fewer weapons.</p>
<div class="intro-actions"><button type="button" class="btn-primary nu-st">Stories of people who said no</button></div></div>`;
    document.body.append(panel);
    const st = document.createElement('style'); st.textContent = `.nu-now { margin-top: 14px; font-size: 15px; color: #d6d8dc; } .nu-now b { font-size: 30px; color: #fff; font-variant-numeric: tabular-nums; } .nu-chart { position: relative; height: 210px; margin-top: 6px; } .nu-chart canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .nu-chart input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; } .nu-chart input:focus-visible + canvas { outline: 2px solid var(--accent); outline-offset: 3px; } .nu-ev { min-height: 3.1em; margin-top: 6px; }
.nu-if { display: inline-flex; align-items: center; gap: 9px; min-height: 44px; cursor: pointer; font-size: 14.5px; } .nu-if input { width: 20px; height: 20px; accent-color: #ffc21a; } .nu-nine div { display: grid; grid-template-columns: 118px 1fr 52px; align-items: center; gap: 8px; font-size: 13.5px; margin-top: 5px; } .nu-nine i { display: block; height: 12px; border-radius: 3px; background: #7f8896; min-width: 2px; } .nu-nine b { text-align: right; font-variant-numeric: tabular-nums; } .nu-do { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; margin: 12px 0; } .nu-do div { background: rgba(255,255,255,.05); border-radius: 12px; padding: 12px 14px; } .nu-do b { display: block; font-size: 15px; margin-bottom: 3px; } .nu-do p { font-size: 14px; }`; document.head.append(st);
    $('.close').onclick = () => app.closeOverlay('numbers-panel'); panel.addEventListener('click', e => { if (e.target === panel) app.closeOverlay('numbers-panel'); });
    NINE.forEach(([n, v]) => { const d = document.createElement('div'); d.innerHTML = '<span></span><i></i><b></b>'; d.children[0].textContent = n; d.children[1].style.width = (v / 5459 * 100).toFixed(1) + '%'; d.children[2].textContent = fmt(v); $('.nu-nine').append(d); });
    DO.forEach(([h, t]) => { const d = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p'); b.textContent = h; p.textContent = t; d.append(b, p); $('.nu-do').append(d); });
    const r = $('input[type=range]'); r.value = year; r.addEventListener('input', () => { year = +r.value; show(); });
    $('.nu-if input').addEventListener('change', e => { same = e.target.checked; show(); });
    $('.nu-st').onclick = () => { app.closeOverlay('numbers-panel'); NS.load('stories.js').then(() => NS.Stories.play(app, 'people')); };
    addEventListener('resize', () => { if (!panel.hidden) show(); });
  }
  function show() {
    const v = round(at(year)), ev = EVENTS.filter(e => e[0] <= year).pop(); $('.nu-now b').textContent = v < 10 ? fmt(v) : 'about ' + fmt(v); $('.nu-now span').textContent = 'warheads in ' + year; $('input[type=range]').setAttribute('aria-valuetext', year + ': about ' + fmt(v) + ' warheads'); $('.nu-ev').textContent = ev[0] + ': ' + ev[1];
    const t = $('.nu-iftext'); t.hidden = !same; if (same) t.textContent = 'Nobody can know what would have happened. The pale blocks simply keep the number of 1986. They stand for about ' + fmt(70000 - 12200) + ' warheads that no longer exist, because both sides signed treaties, checked each other and took them apart.';
    const c = $('canvas'), W = c.clientWidth, H = c.clientHeight, d = Math.min(2, root.devicePixelRatio || 1); if (!W) return; c.width = W * d; c.height = H * d; const x = c.getContext('2d'); x.scale(d, d);
    const n = 81, w = W / n, base = H - 20, top = 14, px = Math.max(3, Math.min(7, w)), yy = v => (base - top) * v / 72000;
    for (let i = 0; i < n; i++) { const y = 1945 + i, h = Math.max(1, yy(at(y))), on = y <= year; if (same && y > 1986) { x.fillStyle = 'rgba(255,255,255,.17)'; x.fillRect(i * w, base - yy(70000), Math.max(1.5, w - 1), yy(70000) - h); } x.fillStyle = y === year ? '#fff' : on ? '#ff8a5c' : '#5c3f38'; for (let k = 0; k < h; k += px) x.fillRect(i * w, base - Math.min(h, k + px - 1), Math.max(1.5, w - 1), Math.min(px - 1, h - k)); }
    x.fillStyle = '#ffc21a'; EVENTS.forEach(e => { if (e[2]) x.fillRect((e[0] - 1945) * w, base - yy(at(e[0])) - 10, Math.max(3, w - 1), 6); });
    x.fillStyle = '#b3b8c1'; x.font = '500 12px Rubik, sans-serif'; [1945, 1965, 1986, 2005, 2025].forEach((y, i) => { x.textAlign = i === 0 ? 'left' : i === 4 ? 'right' : 'center'; x.fillText(y, i === 4 ? W : (y - 1945) * w, H - 4); });
  }
  NS.Numbers.open = a => { app = a; if (!panel) build(); app.pause(); app.openOverlay('numbers-panel'); show(); };
})(typeof window !== 'undefined' ? window : globalThis);
