// Nuke Sim: the first thing that loads. It paints the world out of blocks right away, makes the Start button work
// from the first moment, and then loads the rest one after the other (a slow phone needs a few seconds for the big map).
(function (root) {
  'use strict';
  const NS = root.NS = root.NS || {}, N = 192;
  // The land of the world as 192 × 192 blocks, as run lengths (made from the Natural Earth shapes in ../lib)
  const LAND = 'ho17v58Y58BCW5A9Ez411B8Ez4D611Cz4E2Iz4E2L32s4D3L14r411D1Rq421C1Rw12v231A1SX12M3u25371RI5B1N4t2E2RH7Y14u2D3PG413a13v2A5PG5d13p224A3RG5e15i2132121A2RH4h13n2421162TH311f13h22C62TH312p3221C55RH2k11e22A2354SI1j13c233163164Rk12H5a2122113322BQh14G9a2412132232BLg14ECC4q172416CLe13EEC412p137116CKf12EEE141k12Y1Je12FDZ248123IJe12CHF1n164122121214BIe12DL2272m171313112511CHe12724Q61n1317221128AHf12721T56G1TA3111299Ie126X11118G1B2J8421AAGP3D25n1A1A7I7322B7HO4Kn1KC4728143325711EN8E22n121349Q1411221313259DNBC3131o1166S32321313348DND213C1w16f11321155CPE121D1y15h1564BPF1k22h1674A6212FB211g2223i154116795D6162h2313g1122776A4E5261h2Bc1234476B2E61p29d1B384R61r28c174C4Q62p2Ac184C3Q62e22115BA1S94D1Q7221a235F4116O8521b173Y21232L29N89U151234-1A2L111AM88U264211z194K1DO68U2552-1A4I1GQ2AT251114-1A3a1Q2CP212521X21183Z111P2CP61g272d1P1CP1141g271e1a111R31g211l1W152Si211n1W124Qj2p1W151Rh221n1Y1VH12162j1r1U11X1817552k122n1TW174216732j132n1SX16531523242f1v1RY1541351D1a11461o1QZ1581221C2Z14162p1PZ1481321D1b12242q1Pd17Dj13233r1Nb1ADj163u1Kc1D317k142x1Jc1E2s1X211A1132c1V1c1Y211781a1P171c1Z2881Z1Q183Y1a2116i1R18116R11c2573X1S2B5P21d244242VT1B5A2811j252282ST29865711l27c1U18956771h2115a1U25B49661k25Z1V13E39662m2161TW1H39114u2248OZ1D3D181o211APY1E11182B2q2APW1H1918131q2DN26NP11262t2FW1KR11153t2FW1JT2351131m2IUIU3251151k2LRHW12331265f2NQFY11G6d2OQEZ1211E5d2NQEd11E211d2NQFv11d2LRFm13k2KRG41e111431h2JRG23d1723i2HRE33d1Dj2GSC52c1Fi2FTC43a1Ig2GUB43Z1Jg2DX1B42a1Kf2CY1Ah1Le2CY19i1Le2CZ18i1Le2Ba17j1Le2Ac15l154Ae2Ad12o1289e29e36f29f35D1x17z32w16-31w15m32C2y15m31C1y15z32y14z32z15x55x54f21o33z5441u53z53-52as11zB1-52z12O241B1p22z14F254152814k21y17218Z1k21w1E5c1g2112q113F5f1d25o1K3j1b25b11253L3l1a25Z1Z12p1-17Rh11r1k13C313Rh11r1X23QY3k13211286OZ3a119E18NZ3d136LPX3TG4KPX3Q11g1OY3Qh1OZ3Qf1Oa3Qf1Nc3Pd1Pd3Li1Nf3Kj1Lg3H12h1F25i3G22f1F44i3G22f1F44h3H25d1E4421c3Rc1E47c3Sb181457c3Sd143358c3Rf133348d3Rg141427e3Ok1Hg3Nm1Di3Om1731j3On15p3On13q3No12s3Mp11s3Mh5Li5Ki5Ki5Li592Ai54114Ai51127Ak517Di58Cr5Bi5';
  let land = null;
  function mask() {
    if (land) return land;
    land = new Uint8Array(N * N);
    const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'; let at = 0, on = 0, n = 0, m = 1;
    for (const c of LAND) { const v = A.indexOf(c); n += (v % 32) * m; if (v >= 32) { m *= 32; continue; } if (on) land.fill(1, at, at + n); at += n; on ^= 1; n = 0; m = 1; }
    return land;
  }
  // Draws the world in blocks: canvas, px per block, color of a block (a text, or a function (index) → color), rows from … to
  function draw(canvas, px, color, from, to) {
    const M = mask(), ctx = canvas.getContext('2d'); from = from || 0; to = to || N; canvas.width = N * px; canvas.height = (to - from) * px;
    const s = px > 2 ? px - 1 : px, by = new Map(), f = typeof color === 'function' ? color : () => color;
    for (let i = from * N; i < to * N; i++) if (M[i]) { const c = f(i); if (!c) continue; let l = by.get(c); if (!l) by.set(c, l = []); l.push(i); }
    by.forEach((l, c) => { ctx.fillStyle = c; ctx.beginPath(); for (const i of l) ctx.rect((i % N) * px, (Math.floor(i / N) - from) * px, s, s); ctx.fill(); });
    return ctx;
  }
  NS.World = { N, mask, draw };
  if (typeof module !== 'undefined' && module.exports) module.exports = NS;
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  let seen = false; try { seen = localStorage.getItem('nuke-intro-seen') === '1'; } catch (e) { /* private mode */ }
  if (seen) $('intro').hidden = true; else document.body.classList.add('intro-on');
  // the block world stands in for the big map until that has its first shapes
  const place = $('world0'); if (place) { try { draw(place, innerWidth * (root.devicePixelRatio || 1) > 1500 ? 8 : 4, '#24394a', 22, 142); } catch (e) { /* only a picture */ } }

  if (/[?&]s=(?!single)\w/.test(location.search)) { $('intro-start').textContent = 'Start the simulation'; $('intro-example').textContent = 'It is a war that never happened.'; }
  if (location.hash.startsWith('#own=')) { $('intro-start').textContent = 'Show me'; $('intro-example').textContent = 'Somebody made up a scenario on this page and shared it with you.'; }

  // Loads a script once; the page's parts ask for what they need with NS.load(file)
  const files = {};
  NS.load = f => files[f] || (files[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.async = false; s.onload = () => ok(); s.onerror = () => { delete files[f]; s.remove(); no(new Error('not loaded: ' + f)); }; document.head.append(s); }));
  const all = list => Promise.all(list.map(NS.load));
  // A tap on Start before everything is there isn't lost: the button says so, and it starts by itself
  NS.wish = ''; NS.whenReady = new Promise(r => { NS.nowReady = r; });
  $('intro-start').addEventListener('click', () => { if (NS.ready) return; NS.wish = 'start'; const b = $('intro-start'); b.textContent = 'Getting the map ready…'; b.setAttribute('aria-busy', 'true'); });
  $('intro-learn').addEventListener('click', () => { if (!NS.ready) NS.wish = 'learn'; });
  const go = () => all(['../lib/leaflet.js', '../lib/topojson-client.min.js', 'content.js', 'maplayer.js', 'app.js'])
    .then(() => all(['effects.js', 'data/targets.js', 'data/cities.js', 'scenarios.js', 'render.js', 'camera.js', 'after.js', 'timeline.js']))
    .then(() => NS.begin())
    .then(() => { const idle = root.requestIdleCallback || (f => setTimeout(f, 1500)); idle(() => all(['custom.js', 'sandbox.js', 'stories.js', 'numbers.js', 'compare.js']).catch(() => {}), { timeout: 4000 }); })
    .catch(e => { console.warn(e); const box = document.createElement('div'); box.className = 'fatal-msg'; box.innerHTML = '<div><b>The map could not load.</b><br>Nuke Sim needs an internet connection the first time it opens.<br><button class="btn-ghost" type="button">Try again</button></div>'; box.querySelector('button').onclick = () => location.reload(); document.body.append(box); });
  // (one picture first, then the work)
  requestAnimationFrame(() => setTimeout(go, 0));
})(typeof window !== 'undefined' ? window : globalThis);
