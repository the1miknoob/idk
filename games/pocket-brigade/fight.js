'use strict';
/* Pocket Brigade: the fight on the screen. The rules say what happens (PB.out), this file shows it: cards, numbers, bursting blocks. */
{
  const PB = globalThis.PB, UI = PB.UI = {}, $ = s => document.querySelector(s), stage = $('#stage'), view = $('#view'), tipBox = $('#tip');
  const make = UI.make = (html, tag = 'div') => { const t = document.createElement(tag); t.innerHTML = html; return tag === 'div' ? t.firstElementChild : t; };
  const calm = () => GS.calm(), WORDS = PB.WORDS;
  UI.speed = () => GS.store.get('pocket-brigade-speed', 1);
  let F = null, V = [], me = null, o = null, U = [], sel = -1, tgt = 0, queue = [], running = false, busy = false, size = {}, cards = [], drag = null, lastTap = 0, said = '', picking = null;

  /* ---------- a card as a key you can press ---------- */
  const short = (card, F, t) => { const d = PB.CARDS[card.c], out = [], c = { up: card.u, tgt: t, look: 1, attack: d.type === 'A', grow: card.g || 0 };
    for (const x of PB.fx(d.src)) { if (out.length > 1) break; if (x.only !== undefined && x.only !== (card.u ? 1 : 0)) continue; c.main = c.main || (/^(dmg|armor|toxin)$/.test(x.op) ? x : null); const v = F ? PB.val(F, x, c) : card.u ? x.nu : x.n;
      if (x.op === 'dmg') { const n = F ? PB.amount(F, F.me, x.to ? null : F.foes[t], v, c, false) : v, k = x.tsrc ? '×' : (card.u ? x.tu : x.t) > 1 ? '×' + (card.u ? x.tu : x.t) : ''; out.push('⚔' + n + k); }
      else if (x.op === 'armor') out.push('🛡' + v); else if (x.op === 'toxin') out.push('☣' + v); else if (x.op === 'draw') out.push('🃏' + v); else if (x.op === 'heal') out.push('❤' + v); else if (x.op === 'drone') out.push('🚁' + v); else if (x.op === 'aim') out.push('🎯' + v); else if (x.op === 'fuel') out.push('⛽' + v); else if (x.op === 'weak') out.push('👎' + v); else if (x.op === 'crack') out.push('💔' + v); else if (x.op === 'heat' && !out.length) out.push('🔥' + v); }
    return (out.length ? out : [d.type === 'S' ? '⚛' : d.type === 'J' ? '🗑' : '✨']).map(q => `<span>${q}</span>`).join(''); };
  UI.card = (card, F, t, tag = 'button') => {
    const d = PB.CARDS[card.c], cost = F ? PB.cost(F, card) : card.u ? d.costU : d.cost, txt = PB.text(card, F, t), e = document.createElement(tag), len = PB.plain(txt).length;
    if (tag === 'button') e.type = 'button'; e.className = `cd ${d.type} r-${d.rar}${card.u ? ' plus' : ''}`; e.dataset.c = card.c;
    e.innerHTML = `<span class="nm"><span>${d.name}${card.u ? '+' : ''}</span></span>${cost === null || cost === '-' ? '' : `<span class="co${F && cost !== 'X' && cost > F.fuel ? ' no' : F && cost < +(card.u ? d.costU : d.cost) ? ' free' : ''}">${cost}</span>`}<span class="ar">${PB.cardArt(d)}</span><span class="sm" aria-hidden="true">${short(card, F, t)}</span><span class="tx${len > 78 ? ' long' : ''}"><span>${txt}</span></span>`;
    e.setAttribute('aria-label', `${d.name}${card.u ? ' plus' : ''}, ${{ A: 'Attack', O: 'Order', S: 'System', J: 'Junk' }[d.type]}${cost === null || cost === '-' ? '' : ', ' + cost + ' Fuel'}. ${PB.plain(txt)}`); return e;
  };

  /* ---------- the small explaining bubble. It never covers the thing it talks about ---------- */
  let tipT = 0;
  UI.tip = (html, at) => {
    tipBox.innerHTML = html; tipBox.hidden = false; const s = stage.getBoundingClientRect(), r = at.getBoundingClientRect(), b = tipBox.getBoundingClientRect();
    // above it, or beside it, or below it: wherever there's room
    let y = r.top - s.top - b.height - 8, x = r.left - s.left + r.width / 2 - b.width / 2; const L = r.left - s.left, Rr = r.right - s.left;
    if (y < 4) { if (L > b.width + 14) { x = L - b.width - 8; y = r.top - s.top; } else if (s.width - Rr > b.width + 14) { x = Rr + 8; y = r.top - s.top; } else y = r.bottom - s.top + 8; y = Math.min(s.height - b.height - 4, y); }
    tipBox.style.left = Math.max(6, Math.min(s.width - b.width - 6, x)) + 'px'; tipBox.style.top = Math.max(4, y) + 'px'; clearTimeout(tipT); tipT = setTimeout(UI.untip, 9000);
  };
  UI.untip = () => { tipBox.hidden = true; };
  UI.explain = (k, at) => UI.tip(`<b>${WORDS[k][1]} ${WORDS[k][0]}</b><p>${WORDS[k][2]}</p>`, at);
  stage.addEventListener('pointerdown', e => { if (!tipBox.hidden && !e.target.closest('[data-w], #tip button')) UI.untip(); }, true);
  // a played card is gone when the finger lifts, and phones would then click on the key that lay under it. So no clicks right after touching the hand
  let quiet = 0; stage.addEventListener('click', e => { if (e.detail && performance.now() < quiet && !e.target.closest('.hand')) { e.stopPropagation(); e.preventDefault(); } }, true);
  // touching a word anywhere (outside of the hand, that has its own rules)
  stage.addEventListener('click', e => { const w = e.target.closest('[data-w]'); if (w && !w.closest('.hand')) { e.stopPropagation(); e.preventDefault(); UI.explain(w.dataset.w, w); } }, true);

  /* ---------- blocks that burst, numbers that fly ---------- */
  const cv = $('#fx'), ctx = cv.getContext('2d'); let bits = [], raf = 0, last = 0;
  UI.fit = () => { const r = stage.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); cv.width = r.width * k; cv.height = r.height * k; ctx.setTransform(k, 0, 0, k, 0, 0); size.W = r.width; size.H = r.height; stage.style.setProperty('--sh', Math.round(r.height) + 'px'); };
  const burst = UI.burst = (x, y, col, n, v = 1) => { if (calm()) n = Math.min(n, 6); for (let i = 0; i < n && bits.length < 220; i++) { const a = Math.random() * 6.3, s = (60 + Math.random() * 240) * v; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 130 * v, r: 4 + Math.random() * 8, a: Math.random() * 6, w: Math.random() * 10 - 5, t: .5 + Math.random() * .5, c: col[i % col.length] }); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function tick(now) {
    const dt = Math.min(.04, (now - last) / 1000); last = now; ctx.clearRect(0, 0, size.W, size.H);
    bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; ctx.save(); ctx.globalAlpha = Math.min(1, b.t * 4); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.fillStyle = b.c; ctx.fillRect(-b.r / 2, -b.r / 2, b.r, b.r); ctx.restore(); }
    raf = bits.length ? requestAnimationFrame(tick) : 0;
  }
  const mid = (e, up = .45) => { const s = stage.getBoundingClientRect(), r = e.getBoundingClientRect(); return [r.left - s.left + r.width / 2, r.top - s.top + r.height * up]; };
  UI.fly = (e, text, color = '#fff', big = 24, up = .4) => { const [x, y] = mid(e, up), f = make(`<span class="fly" style="left:${x + Math.random() * 26 - 13}px;top:${y}px;color:${color};font-size:${big}px">${text}</span>`); stage.append(f); f.animate([{ transform: 'translate(-50%,0) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-16px) scale(1.15)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-58px) scale(1)', opacity: 0 }], { duration: 950 / Math.sqrt(UI.speed()), easing: 'ease-out' }).onfinish = () => f.remove(); };
  const shake = (e, n) => { if (!calm() && e) e.animate([0, -1, 1, -.7, .5, 0].map(k => ({ transform: `translateX(${k * n}px)` })), { duration: 240 }); };
  const T = GS.tone, snd = { hit: () => { T(170, .1, 'square', .07, 0, 60); T(420, .05, 'sawtooth', .04, 0, 120); }, block: () => T(320, .08, 'triangle', .1, 0, 210), armor: () => { T(300, .09, 'triangle', .09); T(450, .1, 'triangle', .07, .05); }, st: () => T(520, .1, 'sine', .06, 0, 640), bad: () => T(300, .16, 'sawtooth', .04, 0, 150), card: () => T(700, .04, 'triangle', .06, 0, 500), boom: () => { T(120, .3, 'sawtooth', .1, 0, 40); T(70, .4, 'square', .08, .03, 30); }, drone: () => T(880, .06, 'square', .035, 0, 1200), heal: () => { T(520, .1, 'sine', .08); T(780, .14, 'sine', .08, .08); }, turn: () => T(440, .07, 'triangle', .06, 0, 560) };

  // something flies from your commander to the enemy
  const SHOT = { brick: '#f7bd3f', pip: '#6fd3f2', ember: '#ff7a2e', moss: '#6fd06a' };
  function shoot(v) {
    if (calm() || !v) return; const a = mid(me.el.querySelector('.pic'), .5), b = mid(v.el.querySelector('.pic'), .5), r = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const s = make(`<span class="shot" style="left:${a[0]}px;top:${a[1]}px;background:${SHOT[F.who]}"></span>`); stage.append(s);
    s.animate([{ transform: `translate(20px,0) rotate(${r}rad)` }, { transform: `translate(${b[0] - a[0] - 14}px,${b[1] - a[1]}px) rotate(${r}rad)` }], { duration: 110 / UI.speed(), easing: 'ease-in' }).onfinish = () => s.remove();
    me.el.querySelector('.pic').animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'none' }], 130);
  }

  /* ---------- the landscape behind ---------- */
  const SCENE = [
    `<rect width="800" height="400" fill="#f8e3b4"/><circle cx="620" cy="90" r="46" fill="#fff3cf"/><path d="M0 250L120 170L240 240L380 150L520 235L660 180L800 245V400H0Z" fill="#ebc98a"/><path d="M60 262h70v-60h34v-26h26v86h40v-34h52v60H60Z M560 268h40v-70h22v-30h40v44h28v56h40v20H560Z" fill="#c99a62"/><path d="M0 300Q200 270 400 296T800 290V400H0Z" fill="#d6a867"/><path d="M0 330Q240 306 500 328T800 322V400H0Z" fill="#c08c4e"/><path d="M90 352h46M330 366h60M600 350h50M700 376h40" stroke="#a5753c" stroke-width="7" stroke-linecap="round"/>`,
    `<rect width="800" height="400" fill="#1f5a5e"/><circle cx="170" cy="86" r="38" fill="#bff0c9"/><path d="M0 240Q90 160 190 230T400 214T610 220T800 200V400H0Z" fill="#1a4b4d"/><path d="M96 300V170q0-20 20-20M640 300V140q0-26-26-26M700 300V190" stroke="#143a3c" stroke-width="20" fill="none" stroke-linecap="round"/><path d="M36 214Q48 150 118 150T200 214Z M556 172Q566 104 640 104T724 172Z M660 230Q670 190 706 190T754 230Z" fill="#37a07e"/><g fill="#a6f0b0"><circle cx="92" cy="186" r="8"/><circle cx="140" cy="176" r="6"/><circle cx="612" cy="140" r="9"/><circle cx="668" cy="134" r="6"/><circle cx="320" cy="120" r="4"/><circle cx="450" cy="90" r="5"/><circle cx="520" cy="150" r="3"/></g><path d="M0 304Q200 280 400 302T800 296V400H0Z" fill="#2f7d5b"/><path d="M0 336Q240 316 480 334T800 326V400H0Z" fill="#256548"/>`,
    `<rect width="800" height="400" fill="#1b2142"/><g fill="#fff"><circle cx="80" cy="60" r="2"/><circle cx="210" cy="110" r="3"/><circle cx="330" cy="40" r="2"/><circle cx="470" cy="96" r="2"/><circle cx="560" cy="34" r="3"/><circle cx="740" cy="70" r="2"/><circle cx="400" cy="150" r="2"/><circle cx="130" cy="170" r="2"/></g><circle cx="650" cy="110" r="58" fill="#6f8ff0"/><path d="M560 122Q650 160 742 92Q656 128 560 122Z" fill="#a6bbff"/><path d="M0 292V190h70v-40h60v70h90v72M800 292V210h-70v-60h-50v90h-90v52" fill="#2b3468"/><path d="M96 170h16v16H96zM30 216h16v16H30zM700 176h16v16h-16zM612 256h16v16h-16z" fill="#ffd46b"/><rect y="290" width="800" height="110" fill="#454f86"/><rect y="290" width="800" height="12" fill="#6470b0"/><path d="M120 302L60 400M300 302L270 400M500 302L530 400M680 302L740 400M0 350H800" stroke="#38417a" stroke-width="5"/>`
  ];
  UI.scene = i => `<svg class="bg" viewBox="0 0 800 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENE[i]}</svg>`;

  /* ---------- units ---------- */
  const chips = u => Object.entries(u.s).filter(([k]) => WORDS[k]).map(([k, n]) => `<span class="${WORDS[k][3] ? '' : 'bad'}" data-w="${k}">${WORDS[k][1]}${n}</span>`).join('');
  function bars(v) { const u = v.u; v.el.querySelector('.hp i').style.width = Math.max(0, u.hp / u.max * 100) + '%'; v.el.querySelector('.hp b').textContent = Math.max(0, u.hp) + '/' + u.max; const a = v.el.querySelector('.arm'); a.hidden = !u.armor; a.textContent = '🛡' + u.armor; v.el.querySelector('.sts').innerHTML = (v === me ? sysChips() : '') + chips(u); }
  const sysChips = () => { const n = {}; for (const s of F.sys) n[s.c + '|' + s.u] = (n[s.c + '|' + s.u] || 0) + 1; return Object.entries(n).map(([k, c]) => `<span class="sys" data-sys="${k}">⚛${c > 1 ? c : ''}</span>`).join(''); };
  function sign(v, f) { const s = v.el.querySelector('.sign'), t = PB.intent(F, f); s.className = 'sign' + (t.n || t.boom ? ' hot' : ''); s.innerHTML = t.stun ? '💫' : (t.n ? '⚔' + (t.t > 1 && t.sum !== t.n * t.t ? t.sum : t.n + (t.t > 1 ? '×' + t.t : '')) : '') + (t.boom ? '💥' : '') + (t.armor ? '🛡' : '') + (t.good ? '⬆' : '') + (t.bad ? '⬇' : '') + (t.call ? '📣' : ''); s.hidden = !!f.dead; }
  function newFoe(f) { const d = PB.FOES[f.id], boss = PB.AREAS.some(a => a.boss.includes(f.id)), el = make(`<button type="button" class="unit foe${boss ? ' boss' : ''}"><span class="sign"></span><span class="pic">${PB.foeArt(f.id)}</span><span class="hpw"><span class="arm" hidden></span><span class="hp"><em></em><i></i><b></b></span></span><span class="sts"></span></button>`); return { el, u: { hp: f.hp, max: f.max, armor: f.armor, s: { ...f.s } }, id: f.id, dead: f.dead }; }
  function measure() {   // how big is everything? Depends only on the room there is
    const W = size.W, H = size.H - 46, wide = W > H * 1.12, flat = H < 330; size.wide = wide;
    size.cw = Math.round(wide ? Math.max(72, Math.min(150, H * (flat ? .27 : .25))) : Math.max(88, Math.min(150, W * .3, H * .2))); size.k = wide ? (flat ? Math.min(2.4, H * .74 / (size.cw * 1.42)) : size.cw > 120 ? 1.32 : 1.6) : Math.min(2, Math.max(1.35, Math.min(W * .5, 210) / size.cw));
    const box = view.firstElementChild; if (!box || !F) return; box.classList.toggle('wide', wide); box.classList.toggle('flat', wide && flat); box.classList.toggle('mini', size.cw < 126); stage.style.setProperty('--cw', size.cw + 'px');
    const fh = $('.field').clientHeight, n = Math.max(1, F.foes.filter(f => !f.dead).length), fw = (W - 14) * .72 / n, room = fh - (flat ? 84 : 104); $('.field').style.paddingBottom = Math.round(Math.max(6, Math.min(80, (fh - 230) * .36))) + 'px';
    V.forEach(v => { if (!v.dead) { const s = Math.max(48, Math.min(v.el.classList.contains('boss') ? 230 : 160, fw - 6, room)); v.el.style.setProperty('--ps', s + 'px'); v.el.style.width = Math.min(fw - 4, Math.max(s, 84)) + 'px'; } }); me.el.style.setProperty('--ps', Math.max(46, Math.min(140, W * .28, room - (F.who === 'pip' ? 24 : 0))) + 'px');
  }
  function incoming() { let n = 0; for (const f of F.foes) if (!f.dead) { const t = PB.intent(F, f); n += t.sum || 0; } return n; }
  function sync() {   // everything exactly as the rules say
    if (!F) return; const box = $('#foes');
    if (V.length !== F.foes.length || V.some((v, i) => v.id !== F.foes[i].id)) { box.textContent = ''; V = F.foes.map(newFoe); V.forEach(v => box.append(v.el)); }
    F.foes.forEach((f, i) => { const v = V[i]; v.u = { hp: f.hp, max: f.max, armor: f.armor, s: { ...f.s } }; v.dead = f.dead; v.el.dataset.i = i; v.el.hidden = !!f.dead; v.el.disabled = !!f.dead; if (!f.dead) { bars(v); sign(v, f); const t = PB.FOES[f.id].moves[f.plan]; v.el.setAttribute('aria-label', `${PB.FOES[f.id].name}, ${f.hp} of ${f.max} health${f.armor ? ', ' + f.armor + ' Armor' : ''}. Next: ${t ? PB.plain(PB.moveText(F, f, t)) : ''}`); } });
    if (!F.foes[tgt] || F.foes[tgt].dead) tgt = Math.max(0, F.foes.findIndex(f => !f.dead));
    me.u = { hp: F.me.hp, max: F.me.max, armor: F.me.armor, s: { ...F.me.s } }; bars(me); marks(); ctrl();
  }
  function ctrl() {
    const inc = incoming(), a = F.me.armor + (F.me.s.plate || 0) + F.drones.reduce((n, d) => n + (d.k === 'shield' ? d.n + (F.me.s.signal || 0) : 0), 0), b = Math.max(0, inc - a), nx = $('#next'); nx.hidden = !inc || busy; nx.className = 'next' + (b ? '' : ' ok'); nx.textContent = b ? '−' + b + ' next' : 'safe'; nx.title = 'What the enemies will take from you with your Armor as it is now';
    const fu = $('#fuel'); fu.textContent = '⛽' + F.fuel; fu.classList.toggle('none', !F.fuel); fu.setAttribute('aria-label', F.fuel + ' Fuel'); $('#pdraw b').textContent = F.draw.length; $('#pdisc b').textContent = F.disc.length; const g = $('#pgone'); g.hidden = !F.gone.length; g.querySelector('b').textContent = F.gone.length;
    $('#undo').disabled = !U.length || busy; const can = F.hand.some(c => !PB.why(F, c)); $('#end').disabled = busy; $('#end').classList.toggle('call', !can && !busy);
    $('#heat').hidden = F.who !== 'ember' && !F.heat; $('#heat').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < F.heat ? 'on' + (F.heat >= 5 ? ' x' : '') : ''}"></i>`).join(''); $('#heat').title = 'Heat ' + F.heat + ' of 10';
    $('#drones').innerHTML = F.drones.map(d => `<span title="${d.k} drone">${PB.motif(d.k === 'shield' ? 'sdrone' : d.k === 'zap' ? 'saucer' : d.k === 'scout' ? 'heli' : 'drone')}<b>${d.k === 'scout' ? '🃏' : d.n + (F.me.s.signal || 0)}</b></span>`).join('');
  }
  // which enemy is aimed at, and what the raised card would do
  function marks() {
    const c = F.hand[sel], need = c && PB.needsFoe(c), many = F.foes.filter(f => !f.dead).length > 1; let look = null;
    if (c && !PB.why(F, c)) { const l = PB.look(F, sel, tgt); if (l && l.F.r === F.r) look = l.F; }
    V.forEach((v, i) => { const f = F.foes[i]; if (!f || f.dead) return; v.el.classList.toggle('aim', !!(many && i === tgt && (need || !c))); let l = v.el.querySelector('.loss'); const g = look && (look.foes.find(x => x.k === f.k) || { hp: 0, dead: 1 }), d = g ? f.hp - g.hp : 0; v.el.querySelector('.hp i').style.width = Math.max(0, (g && d > 0 ? g.hp : f.hp) / f.max * 100) + '%'; v.el.querySelector('.hp em').style.width = d > 0 ? f.hp / f.max * 100 + '%' : 0;
      if (g && (d > 0 || g.dead || g.armor < f.armor)) { if (!l) { l = make('<span class="loss"></span>'); v.el.append(l); } l.textContent = g.dead ? '💀' : d > 0 ? '−' + d : '🛡−' + (f.armor - g.armor); } else if (l) l.remove(); });
  }

  /* ---------- your hand ---------- */
  function hand(fresh) {
    const box = $('#hand'), old = new Map(cards.map(e => [e.dataset.id, e])); box.textContent = '';
    cards = F.hand.map((c, i) => { const e = UI.card(c, F, tgt); e.dataset.id = c.i; e.dataset.i = i; e.classList.toggle('dim', !!PB.why(F, c)); e.classList.toggle('up', i === sel); const was = old.get(String(c.i)); if (was) e.style.transform = was.style.transform; else { e.style.transform = `translate(${size.wide ? -40 : 8}px, 70px) scale(.3)`; e.style.transitionDelay = (fresh ? i * 45 : 0) / UI.speed() + 'ms'; } box.append(e); return e; });
    if (cards.length) cards[0].getBoundingClientRect(); place(); setTimeout(() => cards.forEach(e => { e.style.transitionDelay = ''; }), 420);
  }
  function place() {
    const box = $('#hand'); if (!box) return; const W = box.clientWidth, n = cards.length, cw = size.cw, gap = Math.min(cw + 7, (W - cw - 12) / Math.max(1, n - 1)), x0 = (W - cw - gap * (n - 1)) / 2;
    cards.forEach((e, i) => { if (drag && drag.on && drag.i === i) return; const m = i - (n - 1) / 2, up = i === sel; let x = x0 + gap * i, y = Math.min(12, m * m * 1.3), r = n > 3 ? m * 1.5 : 0, k = 1; e.classList.toggle('up', up); e.classList.toggle('go', up && !PB.why(F, F.hand[i]));
      if (up) { k = size.k; r = 0; y = 0; const h = cw * k / 2, left = box.offsetLeft; let c = Math.max(h + 5 - left, Math.min(W - h - 5, x + cw / 2)); if (size.wide && size.H < 380) c = Math.min(c, size.W * .5 - h - left); x = c - cw / 2; }
      e.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${k})`; e.style.zIndex = up ? 50 : i; });
  }
  function select(i) { if (picking) return; if (sel !== i) UI.untip(); sel = i; if (i >= 0) { snd.card(); const c = F.hand[i], w = PB.why(F, c); if (w) hint(w, 1); else hint(o.coach || GS.store.get('pocket-brigade-plays', 0) < 12 ? 'Tap it again to play it, or pull it up.' : ''); } else hint(''); place(); marks(); coach(); }
  let hintT = 0;
  function hint(t, bad) { const h = $('#hint'); if (!h) return; h.textContent = t; h.className = 'hint' + (bad ? ' bad' : ''); clearTimeout(hintT); if (bad) hintT = setTimeout(() => { hint(''); coach(); }, 3200); }
  // the first fight explains itself, one line at a time. ✏️ EDIT: the lines
  function coach() {
    if (!o || !o.coach || busy || !F || F.over || $('#hint').classList.contains('bad')) return; const p = F.cnt.played, can = F.hand.some(c => !PB.why(F, c)); let t = '';
    if (F.turn === 1) t = !p ? (sel < 0 ? 'These are your cards. Tap one to see it big.' : 'Now tap it again to play it. Or pull it up.') : can ? (sel >= 0 ? '' : p === 1 ? `Cards cost Fuel ⛽. You have ${F.fuel} left, play more!` : F.me.armor ? 'Your Armor 🛡 stops the next hit. Play more, or end your turn.' : 'The red sign over it is its next hit. Blue Sandbags 🛡 stop it.') : 'No Fuel left. Now press End turn.';
    else if (F.turn === 2 && !F.cnt.cards && sel < 0) t = 'New turn: 5 new cards, 3 new Fuel. Your old Armor is gone.'; else if (F.turn === 3 && !F.cnt.cards && sel < 0) t = 'Touch an enemy or a word on a card to read about it.';
    if (t) { const h = $('#hint'); h.textContent = t; h.className = 'hint coach'; if (t !== said) { said = t; GS.say(t); } } else if (sel < 0) hint('');
  }

  /* ---------- playing ---------- */
  function flyCard(e, w) { const g = e.cloneNode(true), s = stage.getBoundingClientRect(), r = e.getBoundingClientRect(), k = r.width / size.cw, t = w >= 0 && V[w] ? mid(V[w].el) : w === -2 ? mid(me.el) : [size.W / 2, size.H * .4]; g.className = e.className + ' ghostcard'; g.style.cssText = `left:${r.left - s.left}px;top:${r.top - s.top}px;transform-origin:0 0;transform:scale(${k})`; stage.append(g); g.animate([{ transform: `scale(${k})`, opacity: 1 }, { transform: `translate(${t[0] - r.left + s.left - 20}px,${t[1] - r.top + s.top - 20}px) scale(.3)`, opacity: .3 }], { duration: 230 / UI.speed(), easing: 'ease-in' }).onfinish = () => g.remove(); }
  async function tryPlay(i, at) {
    const c = F.hand[i]; if (!c || busy || F.over || picking) return; const w = PB.why(F, c); if (w) { sel = i; place(); hint(w, 1); GS.sfx('error'); shake(cards[i], 6); return; }
    let pick; const p = PB.needsPick(F, c); if (p) { picking = p; pick = await o.pick(p, c); picking = null; if (pick === undefined) { place(); return; } }
    if (at !== undefined && F.foes[at] && !F.foes[at].dead) tgt = at; const e = cards[i], snap = JSON.stringify(F), r = F.r, seen = F.seen; flyCard(e, PB.needsFoe(c) ? tgt : -2);
    PB.out = []; PB.play(F, i, tgt, pick); const ev = PB.out; PB.out = null; sel = -1; if (F.r !== r || F.seen !== seen) U = []; else U.push(snap); if (U.length > 30) U.shift();
    if (GS.store.get('pocket-brigade-plays', 0) < 12) GS.store.set('pocket-brigade-plays', GS.store.get('pocket-brigade-plays', 0) + 1);
    hand(); ctrl(); go(ev); o.save(); if (!running) sync(); hint(''); coach();
  }
  function endTurn() { if (busy || F.over || picking) return; U = []; sel = -1; busy = true; UI.untip(); PB.out = []; PB.endTurn(F); const ev = PB.out; PB.out = null; o.save(); hint(''); $('#next').hidden = true; $('#end').disabled = true; $('#undo').disabled = true; $('#end').classList.remove('call'); go(ev); }
  function undo() { if (!U.length || busy) return; F = JSON.parse(U.pop()); o.F(F); queue = []; sel = -1; V = []; sync(); hand(); measure(); GS.sfx('click'); GS.say('Undone'); o.save(); coach(); }
  UI.use = id => { if (!F || busy || F.over) return false; PB.out = []; PB.use(F, id, tgt); const ev = PB.out; PB.out = null; U = []; sel = -1; hand(); ctrl(); go(ev); return true; };

  /* ---------- showing what happened, one thing after the other ---------- */
  const WAIT = { hit: 95, armor: 80, st: 70, heal: 130, die: 170, launch: 120, crash: 150, drone: 110, over: 350, move: 300, moved: 110, lunge: 90, enter: 150, turn: 180, discard: 130, stunned: 240, bubble: 100, junk: 120, strip: 80, heat: 50 };
  function go(ev) { queue.push(...ev); run(); }
  async function run() { if (running) return; running = true; const G = F; while (queue.length && F === G) { const e = queue.shift(); show(e); const w = e.t === 'play' ? (e.type === 'A' ? 100 : 0) : WAIT[e.t]; if (w) await new Promise(r => setTimeout(r, w * (busy ? 1.25 : .8) / UI.speed())); } running = false; if (F !== G) { if (queue.length) run(); return; } done(); }
  function done() { busy = false; sync(); if (cards.length !== F.hand.length || cards.some((e, i) => e.dataset.id !== String(F.hand[i].i))) hand(); else cards.forEach((e, i) => e.classList.toggle('dim', !!PB.why(F, F.hand[i]))); refreshTexts(); measure(); coach(); teach(); if (F.over && !o.over) { o.over = 1; const G = F, end = o.end; setTimeout(() => { if (F === G) end(G); }, (F.over === 'win' ? 650 : 900) / UI.speed()); } }
  function refreshTexts() { cards.forEach((e, i) => { const n = UI.card(F.hand[i], F, tgt); e.innerHTML = n.innerHTML; e.setAttribute('aria-label', n.getAttribute('aria-label')); }); }
  // a word you've never met: say in one line what it does, once
  function teach() {
    if (!F || F.over || o.coach) return; const known = GS.store.get('pocket-brigade-words', []), l = Array.isArray(known) ? known : [], all = [F.me, ...F.foes.filter(f => !f.dead)];
    const k = Object.keys(WORDS).find(k => !l.includes(k) && WORDS[k][3] !== undefined && all.some(u => u.s[k])); if (!k) return; GS.store.set('pocket-brigade-words', l.concat(k));
    const h = $('#hint'); h.textContent = `${WORDS[k][1]} ${WORDS[k][0]}: ${WORDS[k][2]}`; h.className = 'hint coach'; GS.say(h.textContent); clearTimeout(hintT); hintT = setTimeout(() => { if (h.isConnected) hint(''); }, 7000);
  }
  const unit = w => w === -1 ? me : V[w];
  function show(e) {
    const v = e.w !== undefined && e.w > -2 ? unit(e.w) : null; if (v && e.hp !== undefined) { v.u.hp = e.hp; v.u.armor = e.armor; }
    switch (e.t) {
      case 'play': if (e.type === 'A') { if (e.w >= 0) shoot(V[e.w]); else V.forEach(x => { if (!x.dead) shoot(x); }); } break;
      case 'hit': if (!v) return; bars(v); if (e.loss) { UI.fly(v.el, '−' + e.loss, e.w < 0 ? '#ff8d94' : e.how === 'toxin' ? '#c9a2ff' : '#ffe08a', Math.min(46, 22 + e.loss * .7)); e.how === 'toxin' ? snd.bad() : snd.hit(); shake(v.el.querySelector('.pic'), Math.min(14, 4 + e.loss * .5)); const [x, y] = mid(v.el); burst(x, y, e.w < 0 ? ['#ff8d94', '#ffd0d4'] : PB.foeColor(v.id), Math.min(16, 3 + (e.loss >> 1)), .7); if (e.w < 0) GS.buzz(Math.min(60, 10 + e.loss * 2)); if (e.loss >= 25 && !calm()) shake(view, 7); } else { UI.fly(v.el, '🛡', '#a9ccff', 24); snd.block(); } break;
      case 'armor': bars(v); UI.fly(v.el, '+' + e.n + '🛡', '#a9ccff', 21, .55); snd.armor(); break;
      case 'st': if (!v) return; v.u.s[e.k] = (v.u.s[e.k] || 0) + e.n; if (!v.u.s[e.k]) delete v.u.s[e.k]; bars(v); if (e.n > 0 && WORDS[e.k]) { UI.fly(v.el, '+' + e.n + ' ' + WORDS[e.k][0], WORDS[e.k][3] ? '#b8f5a8' : '#e7b5ff', 17, .2); WORDS[e.k][3] ? snd.st() : snd.bad(); } break;
      case 'heal': bars(v); UI.fly(v.el, '+' + e.n + '❤', '#9df58f', 22); snd.heal(); break;
      case 'bubble': bars(v); UI.fly(v.el, '🫧', '#bfe9ff', 26); snd.block(); break; case 'strip': bars(v); snd.block(); break;
      case 'lunge': if (v && !calm()) v.el.querySelector('.pic').animate([{ transform: 'none' }, { transform: 'translateX(-26px) scale(1.06)' }, { transform: 'none' }], { duration: 230 / UI.speed() }); break;
      case 'move': if (v) { UI.fly(v.el, e.name, '#fff', 17, .06); v.el.querySelector('.sign').hidden = true; } break; case 'moved': if (v) bars(v); break;
      case 'stunned': if (v) UI.fly(v.el, '💫 skips', '#fff', 18, .1); break;
      case 'die': if (!v) return; { const [x, y] = mid(v.el); burst(x, y, PB.foeColor(v.id), e.quiet ? 14 : 36, 1.1); snd.boom(); v.dead = 1; v.el.classList.add('gone'); setTimeout(() => { v.el.hidden = true; measure(); }, 280); } break;
      case 'enter': { const f = F.foes.find(x => x.k === e.k); if (!f || V.some(x => x.k === e.k)) return; const n = newFoe(f); n.k = e.k; n.u.s = {}; n.u.armor = 0; n.u.hp = n.u.max = e.hp; V.splice(e.w, 0, n); const b = $('#foes'); b.insertBefore(n.el, b.children[e.w] || null); bars(n); sign(n, f); measure(); n.el.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220 }); } break;
      case 'over': { const [x, y] = mid(me.el); burst(x, y, ['#ff5a36', '#ffb224', '#fff0b0'], 50, 1.7); UI.fly(me.el, '🌋 Overheat!', '#ffd46b', 24, .1); snd.boom(); if (!calm()) shake(view, 10); } break;
      case 'crash': { const d = $('#drones').firstElementChild, t = e.w >= 0 && V[e.w]; if (d) { if (t) { const a = mid(d), b = mid(t.el); d.animate([{ transform: 'none' }, { transform: `translate(${b[0] - a[0]}px,${b[1] - a[1]}px)` }], { duration: 160, fill: 'forwards' }); } setTimeout(() => d.remove(), 150); } snd.boom(); } break;
      case 'drone': snd.drone(); { const d = $('#drones').children[e.d]; if (d) d.animate([{ transform: 'none' }, { transform: 'translateX(10px) scale(1.2)' }, { transform: 'none' }], 180); } break;
      case 'launch': snd.drone(); ctrl(); break; case 'heat': if (!busy) ctrl(); if (e.n > 0) T(180, .12, 'sawtooth', .035, 0, 300); break;
      case 'junk': UI.fly(me.el, '+ ' + PB.CARDS[e.c].name, '#d9dde6', 16, .2); snd.bad(); break;
      case 'fire': if (e.id && UI.flash) UI.flash(e.id); break;
      case 'discard': cards.forEach((c, i) => { c.style.transitionDelay = i * 18 + 'ms'; c.style.transform = `translate(${size.W - 60}px, 90px) scale(.3)`; }); cards = cards.slice(); break;
      case 'turn': me.u.s = { ...F.me.s }; bars(me); if (F.turn > 1) { snd.turn(); hand(1); ctrl(); GS.say('Your turn ' + F.turn + '. ' + F.me.hp + ' health.'); } break;
      case 'win': GS.sfx('win'); break; case 'lose': GS.sfx('lose'); break;
    }
  }

  /* ---------- fingers, mouse, keys ---------- */
  function foeAt(x, y) { let best = -1, d = 1e9; V.forEach((v, i) => { if (F.foes[i].dead) return; const r = v.el.getBoundingClientRect(), k = Math.abs(x - r.left - r.width / 2) + Math.max(0, r.top - y) * .3; if (k < d) { d = k; best = i; } }); return best; }
  function onDown(e) { const c = e.target.closest('.cd'); if (!c || busy || e.button) return; const i = +c.dataset.i; drag = { i, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, word: e.target.closest('u') }; $('#hand').setPointerCapture(e.pointerId); }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) { if (e.pointerType === 'mouse' && !busy && !drag) { const c = e.target.closest('.cd'); if (c && +c.dataset.i !== sel) { sel = +c.dataset.i; UI.untip(); place(); marks(); const w = PB.why(F, F.hand[sel]); if (w) hint(w); else if (!$('#hint').classList.contains('coach')) hint(''); coach(); } } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 12) return; if (Math.abs(dx) > Math.abs(dy) * 1.6 && dy > -20) { const r = $('#hand').getBoundingClientRect(), c = cards.map((c, i) => [i, Math.abs(e.clientX - r.left - (r.width - size.cw - Math.min(size.cw + 7, (r.width - size.cw - 12) / Math.max(1, cards.length - 1)) * (cards.length - 1)) / 2 - size.cw / 2 - i * Math.min(size.cw + 7, (r.width - size.cw - 12) / Math.max(1, cards.length - 1)))]).sort((a, b) => a[1] - b[1])[0]; if (c && c[0] !== sel) select(c[0]); drag.slid = 1; return; } drag.on = true; if (drag.slid) drag.i = sel; sel = drag.i; UI.untip(); place(); marks(); }
    const box = $('#hand').getBoundingClientRect(), el = cards[drag.i]; el.classList.add('drag', 'up'); const k = Math.min(size.k, 1.3); el.style.transform = `translate(${e.clientX - box.left - size.cw / 2}px, ${e.clientY - box.bottom + 9 + size.cw * .5 * k}px) scale(${k})`;
    drag.high = e.clientY < box.top - 6; el.classList.toggle('go', drag.high && !PB.why(F, F.hand[drag.i])); if (drag.high && PB.needsFoe(F.hand[drag.i])) { const t = foeAt(e.clientX, e.clientY); if (t >= 0 && t !== tgt) { tgt = t; marks(); } }
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; quiet = performance.now() + 350; const el = cards[d.i]; if (el) el.classList.remove('drag');
    if (d.on) { if (d.high && e.type !== 'pointercancel') tryPlay(d.i); else { sel = -1; place(); marks(); } return; } if (e.type === 'pointercancel') { place(); return; } if (d.slid) return;
    const now = performance.now(), quick = now - lastTap < 380; lastTap = now;
    if (e.pointerType === 'mouse') { sel = d.i; if (d.word) return UI.explain(d.word.dataset.w, d.word); if (!o.coach && PB.needsFoe(F.hand[d.i]) && F.foes.filter(f => !f.dead).length > 1 && !d.armed) { hint('Click the enemy you mean, or the card again.'); if (el.dataset.armed) tryPlay(d.i); else { cards.forEach(c => delete c.dataset.armed); el.dataset.armed = 1; place(); marks(); } } else tryPlay(d.i); return; }
    if (sel === d.i) { if (d.word && !quick) UI.explain(d.word.dataset.w, d.word); else tryPlay(d.i); } else select(d.i);
  }
  function foeInfo(i) { const f = F.foes[i], d = PB.FOES[f.id], m = d.moves[f.plan], p = PB.pasText(d); return `<b>${d.name}</b> ${f.hp}/${f.max}<p>Next: ${m ? m.name + '. ' + PB.moveText(F, f, m) : ''}</p>${p ? `<p>⚠ ${p}</p>` : ''}${Object.entries(f.s).filter(([k]) => WORDS[k]).map(([k, n]) => `<p>${WORDS[k][1]} ${n} <u>${WORDS[k][0]}</u>: ${WORDS[k][2]}</p>`).join('')}`; }
  function onFoe(e) { const b = e.target.closest('.foe'); if (!b || busy) return; const i = +b.dataset.i, c = F.hand[sel]; if (c && PB.needsFoe(c) && !PB.why(F, c)) { tryPlay(sel, i); return; } tgt = i; marks(); refreshTexts(); UI.tip(foeInfo(i), b); }
  UI.key = e => {   // true: used
    if (!F || !o || !$('#hand')) return false; const k = e.key.toLowerCase(), live = F.foes.map((f, i) => i).filter(i => !F.foes[i].dead);
    if (/^[0-9]$/.test(k)) { const i = k === '0' ? 9 : +k - 1; if (i < F.hand.length && !busy) { if (sel === i) tryPlay(i); else select(i); } return true; }
    if (k === 'e') { endTurn(); return true; } if (k === 'z' || k === 'u') { undo(); return true; }
    if (k === 'arrowup' || k === 'arrowdown') { if (F.hand.length && !busy) select((sel + (k === 'arrowup' ? 1 : F.hand.length - 1) + (sel < 0 && k === 'arrowdown' ? 1 : 0)) % F.hand.length); return true; }
    if (k === 'arrowleft' || k === 'arrowright') { const c = F.hand[sel]; if (c && !PB.needsFoe(c) || live.length < 2) { if (F.hand.length && !busy) select((Math.max(0, sel) + (k === 'arrowright' ? 1 : F.hand.length - 1)) % F.hand.length); } else { tgt = live[(live.indexOf(tgt) + (k === 'arrowright' ? 1 : live.length - 1)) % live.length]; marks(); refreshTexts(); const f = F.foes[tgt]; hint('Aiming at ' + PB.FOES[f.id].name); GS.say(PB.plain(foeInfo(tgt))); } return true; }
    if ((k === 'enter' || k === ' ') && sel >= 0 && !(document.activeElement && document.activeElement.closest('button:not(.cd)'))) { tryPlay(sel); return true; }
    if (k === 'escape' && sel >= 0) { select(-1); return true; } return false;
  };

  /* ---------- start and stop ---------- */
  // opt: area, coach, F(new state after undo), save(), end(F), pick(what, card) → id of a card, pile(title, cards)
  UI.fight = (f, opt) => {
    F = f; o = opt; U = []; V = []; sel = -1; tgt = 0; queue = []; busy = false; running = false; cards = []; picking = null; said = ''; view.className = 'fix';
    view.innerHTML = `<div class="fight"><div class="field">${UI.scene(o.area)}<div class="unit me" id="me"><div class="drones" id="drones"></div><span class="next" id="next" hidden></span><span class="pic">${PB.heroArt(F.who)}</span><span class="heat" id="heat" data-w="heat" hidden></span><span class="hpw"><span class="arm" hidden></span><span class="hp"><i></i><b></b></span></span><span class="sts"></span></div><div class="foes" id="foes"></div></div><p class="hint" id="hint" role="status"></p><div class="left"><span class="fuel" id="fuel" role="img"></span><button type="button" class="pile" id="pdraw"><b>0</b><small>Draw</small></button><button type="button" class="pile" id="pgone" hidden><b>0</b><small>Used</small></button></div><div class="right"><button type="button" class="pile" id="undo" aria-label="Undo"><b>↶</b><small>Undo</small></button><button type="button" class="pile" id="pdisc"><b>0</b><small>Played</small></button><button type="button" class="btn gold endturn" id="end">End turn</button></div><div class="hand" id="hand"></div></div>`;
    me = { el: $('#me'), u: null }; UI.fit(); sync(); measure(); hand(1); measure();
    const h = $('#hand'); h.addEventListener('pointerdown', onDown); h.addEventListener('pointermove', onMove); h.addEventListener('pointerup', onUp); h.addEventListener('pointercancel', onUp); h.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); h.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag && sel >= 0 && !(cards[sel] && cards[sel].dataset.armed)) { sel = -1; place(); marks(); coach(); } });
    h.addEventListener('click', e => { if (e.detail === 0) { const c = e.target.closest('.cd'); if (c) { if (sel === +c.dataset.i) tryPlay(sel); else select(+c.dataset.i); } } }); h.addEventListener('focusin', e => { const c = e.target.closest('.cd'); if (c && c.matches(':focus-visible') && !busy && sel !== +c.dataset.i) select(+c.dataset.i); });
    $('#foes').addEventListener('click', onFoe); $('#end').onclick = endTurn; $('#undo').onclick = undo; $('.field').addEventListener('pointerdown', e => { if (!e.target.closest('.foe') && sel >= 0) select(-1); const s = e.target.closest('[data-sys]'); if (s) { const [c, u] = s.dataset.sys.split('|'); UI.tip(`<b>${PB.CARDS[c].name}</b><p>${PB.text({ c, u: +u })}</p>`, s); } });
    $('#pdraw').onclick = () => o.pile('Cards still to draw', F.draw.slice().sort((a, b) => a.c < b.c ? -1 : 1)); $('#pdisc').onclick = () => o.pile('Played cards. They come back when the draw pile is empty', F.disc); $('#pgone').onclick = () => o.pile('Used up for this fight', F.gone);
    coach(); teach(); if (F.over) done();
  };
  UI.state = () => ({ busy, running, sel, tgt, picking: !!picking, left: queue.length, undo: U.length });   // for tests
  UI.stop = () => { F = null; o = null; queue = []; UI.untip(); };
  UI.resize = () => { UI.fit(); if (F && $('#hand')) { measure(); place(); } };
}
