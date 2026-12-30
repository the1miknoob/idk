'use strict';
// Putting a program together from blocks: tap, drag or keys. Works the same with a finger and with a mouse.
const Editor = (() => {
  const { CALLS, SENSE, TOOLS, GROUP, pretty, names, each } = Blocks;
  const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; for (const k of kids) if (k !== null && k !== undefined && k !== '') e.append(k); return e; };
  // ✏️ EDIT: colors to pick from in drawings
  const COLORS = 'white silver gray black red tomato orange gold yellow lime green teal cyan skyblue blue navy purple magenta pink brown'.split(' '), TILES = ['red', 'blue', 'yellow', 'green'];

  // ---- the little window that opens when you tap a field ----
  const dlg = h('dialog', 'pick'); let finish = null;
  addEventListener('DOMContentLoaded', () => document.body.append(dlg)); if (document.body) document.body.append(dlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener('close', () => { finish = null; });
  const isName = s => /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(s) && !Lang.WORDS.has(s);
  function openPick(at, kind, val, ctx, done) {
    const title = { num: 'Which number?', cond: 'When?', tile: 'Which color?', color: 'Which color?', value: 'What?', name: 'What’s its name?', var: 'Which box?', words: 'Your note' }[kind];
    const inp = h('input', 'field'); inp.value = val; inp.spellcheck = false; inp.autocapitalize = 'off'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', title); inp.maxLength = 200;
    const bad = h('p', 'bad'), chips = h('div', 'chips'), chip = (label, v, on) => { const c = h('button', 'opt' + (on ? ' on' : ''), label); c.onclick = () => ok(v); chips.append(c); return c; };
    const ok = v => {
      v = String(v).trim();
      if (kind === 'name') { const w = v.split(/[^\p{L}\p{N}_$]+/u).filter(Boolean).map((x, i) => i ? x[0].toUpperCase() + x.slice(1) : x).join(''); if (!isName(w)) return void (bad.textContent = 'Use letters, and no word that JavaScript needs itself.'); v = w; }
      else if (kind !== 'words' && v) {
        let ast = null; try { ast = Lang.parseOne(v); } catch (e) { /* it's a text then */ }
        if (kind === 'value' && ast) Lang.walk(ast, n => { if (n.t === 'id' && !ctx.known.includes(n.v)) ast = null; });
        if (!ast) { if (kind !== 'value') return void (bad.textContent = kind === 'num' ? 'That isn’t a number or a sum.' : 'I can’t read that yet. Try something like n > 3'); v = "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; }
      }
      const f = finish; dlg.close(); if (f) f(v);
    };
    finish = done;
    if (kind === 'num') {
      const step = d => { const n = Number(inp.value); if (Number.isFinite(n)) inp.value = n + d; };
      const m = h('button', 'btn', '➖'), p = h('button', 'btn', '➕'), big = Math.abs(Number(val)) >= 20 ? 10 : 1; m.onclick = () => step(-big); p.onclick = () => step(big); m.setAttribute('aria-label', 'Less'); p.setAttribute('aria-label', 'More');
      for (const v of ctx.vars) chip('📦 ' + v, v); if (ctx.read) chip(SENSE.read, 'read()');
      if (big === 1) for (let i = 1; i <= 10; i++) chip(i, i, String(i) === val);
      dlg.replaceChildren(h('b', '', title), h('div', 'line', m, inp, p), chips, bad);
    } else if (kind === 'cond') {
      const not = /^!/.test(val), cur = val.replace(/^!\s*/, ''), tg = h('button', 'opt' + (not ? ' on' : ''), 'not'); let neg = not; tg.setAttribute('aria-pressed', not);
      const set = v => ok((neg ? '!' : '') + v); tg.onclick = () => { neg = !neg; tg.classList.toggle('on', neg); tg.setAttribute('aria-pressed', neg); };
      for (const s of ctx.senses) { const v = s.includes('(') ? s : s + '()'; const c = h('button', 'opt' + (v === cur ? ' on' : ''), pretty(v)); c.onclick = () => set(v); chips.append(c); }
      dlg.replaceChildren(h('b', '', title), h('div', 'line', tg, h('span', 'muted', 'Turns it around: “not wall ahead” means the way is free.')), chips, ...(ctx.expr ? [h('div', 'line', inp)] : []), bad);
    } else if (kind === 'tile' || kind === 'color') {
      for (const c of kind === 'tile' ? TILES : COLORS) { const b = chip('', `'${c}'`, val === `'${c}'`); b.style.setProperty('--c', c); b.classList.add('sw'); b.setAttribute('aria-label', c); b.title = c; }
      dlg.replaceChildren(h('b', '', title), chips, ...(ctx.expr ? [h('div', 'line', inp)] : []), bad);
    } else {
      if (kind === 'value') { inp.value = /^'[^'\\]*'$/.test(val) ? val.slice(1, -1) : val; for (const v of ctx.vars) chip('📦 ' + v, v); if (ctx.read) chip(SENSE.read, 'read()'); }
      if (kind === 'var') for (const v of ctx.vars) chip('📦 ' + v, v, v === val);
      dlg.replaceChildren(h('b', '', title), ...(kind === 'var' && ctx.vars.length ? [] : [h('div', 'line', inp)]), chips, bad);
    }
    const okb = h('button', 'btn primary', '✓ OK'), no = h('button', 'btn', 'Cancel'); okb.onclick = () => ok(kind === 'cond' && !ctx.expr ? val : inp.value); no.onclick = () => dlg.close();
    if (dlg.contains(inp)) dlg.append(h('div', 'line end', no, okb)); else dlg.append(h('div', 'line end', no));
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(inp.value); } };
    dlg.style.cssText = ''; dlg.showModal();
    if (innerWidth > 700 && innerHeight > 480) { const r = at.getBoundingClientRect(), q = dlg.getBoundingClientRect(); dlg.style.cssText = `margin:0;left:${Math.max(8, Math.min(innerWidth - q.width - 8, r.left - 20))}px;top:${Math.max(8, Math.min(innerHeight - q.height - 8, r.bottom + 8))}px`; }
    if (matchMedia('(hover: hover)').matches && dlg.contains(inp)) { inp.focus(); inp.select(); }
  }

  function make({ tools, prog, changed, thaw }) {
    let list = [], allowed = [], senses = [], cur = { ls: list, i: 0 }, sel = null, past = [], later = [], els = new Map(), now = null, frozen = false;
    const snap = () => JSON.stringify(list);
    const save = () => { past.push(snap()); if (past.length > 80) past.shift(); later = []; };
    const vars = () => [...names(list, 'let'), ...names(list, 'repeat'), ...names(list, 'each')];
    const ctx = () => { const v = vars(), all = allowed.includes('*'), box = all || allowed.some(a => a === 'let' || a === 'add' || a === 'set' || a === 'count'); return { vars: v, senses, expr: box, read: senses.includes('read'), known: [...v, ...Object.keys(SENSE), 'Math', 'onColor', 'random', 'key', 'mouse'] }; };
    const drop = h('div', 'drop'); drop.hidden = true;

    // ---- drawing the program ----
    function field(b, val, set, kind, label) {
      const e = h('button', 'fld' + (String(val || '') === '' ? ' empty' : ''), pretty(val) || '?'); e.setAttribute('aria-label', `${label}: ${pretty(val) || 'empty'}`);
      if (/^'\w+'$/.test(val) && (kind === 'tile' || kind === 'color')) { e.classList.add('sw'); e.style.setProperty('--c', val.slice(1, -1)); }
      e.onclick = () => openPick(e, kind, String(val ?? ''), ctx(), v => { save(); set(v); done(); }); return e;
    }
    function rename(b, key, to) {
      const from = b[key]; b[key] = to; if (!from || from === to) return; const re = new RegExp('(^|[^\\p{L}\\p{N}_$.\'"])' + from.replace(/\$/g, '\\$') + '(?![\\p{L}\\p{N}_$\'"])', 'gu');
      each(list, x => { if (x === b) return; if (b.t === 'def') { if (x.t === 'use' && x.name === from) x.name = to; return; } if ((x.t === 'set' || x.t === 'add') && x.v === from) x.v = to; for (const k of ['n', 'c', 'e']) if (typeof x[k] === 'string') x[k] = x[k].replace(re, (m, before) => before + to); if (x.args) x.args = x.args.map(a => a.replace(re, (m, before) => before + to)); });
    }
    function head(b) {
      const f = (k, kind, label) => field(b, b[k], v => { if (kind === 'name') rename(b, k, v); else b[k] = v; }, kind, label), arg = (i, kind) => field(b, b.args[i], v => { b.args[i] = v; }, kind, 'Value ' + (i + 1));
      switch (b.t) {
        case 'call': { const [, words, kinds = []] = CALLS[b.name]; return words.split(/\{(\d)\}/).map((w, i) => i % 2 ? arg(+w, kinds[+w]) : w); }
        case 'use': return ['⭐ ' + b.name, ...(b.args || []).map((_, i) => arg(i, 'value'))];
        case 'repeat': return b.v ? ['🔁 count ', f('v', 'name', 'Name'), ' from 0, ', f('n', 'num', 'How often'), ' times'] : ['🔁 repeat ', f('n', 'num', 'How often'), ' times'];
        case 'while': return ['🔄 while ', f('c', 'cond', 'While')]; case 'if': return ['❓ if ', f('c', 'cond', 'If')];
        case 'each': return ['🔁 for each ', f('v', 'name', 'Name'), ' of ', f('e', 'value', 'List')];
        case 'def': return ['⭐ new command ', f('name', 'name', 'Name'), b.p ? `(${b.p})` : null]; case 'return': return ['📤 answer ', f('e', 'value', 'Answer')];
        case 'let': return ['📦 new box ', f('v', 'name', 'Name'), ' = ', f('e', 'value', 'Value')]; case 'set': return ['📦 set ', f('v', 'var', 'Box'), ' to ', f('e', 'value', 'Value')];
        case 'add': return ['➕ change ', f('v', 'var', 'Box'), ' by ', f('e', 'num', 'By')]; case 'note': return ['📝 ', f('text', 'words', 'Note')];
        default: return [h('code', '', b.code)];
      }
    }
    const words = b => head(b).map(x => typeof x === 'string' ? x : x ? x.textContent : '').join('').replace(/[^\p{L}\p{N}\s.,()=<>+*/%!'-]/gu, '').replace(/\s+/g, ' ').trim();
    function blockEl(b, ls) {
      const hd = h('div', 'hd', ...head(b)), e = h('div', 'blk g-' + GROUP[b.t](b), hd); e._b = b; e._ls = ls; els.set(b, e);
      hd.tabIndex = 0; hd.setAttribute('role', 'group'); hd.setAttribute('aria-label', words(b) + (b.body ? `, with ${b.body.length} inside` : ''));
      if (b.body) { e.classList.add('box'); const l = h('div', 'lst'); build(b.body, l); e.append(l); if (b.alt) { const m = h('div', 'mid', 'else'), k = h('div', 'lst'); build(b.alt, k); e.append(m, k); } e.append(h('div', 'ft')); }
      return e;
    }
    function build(ls, el) {
      el._ls = ls; el.replaceChildren(); const mark = i => { if (!frozen && cur.ls === ls && cur.i === i) el.append(h('div', 'cur')); };
      ls.forEach((b, i) => { mark(i); el.append(blockEl(b, ls)); }); mark(ls.length); el.classList.toggle('hollow', !ls.length);
    }
    function draw() {
      const had = prog.contains(document.activeElement), top = prog.scrollTop; els = new Map(); if (!inside(cur.ls)) cur = { ls: list, i: list.length }; cur.i = Math.min(cur.i, cur.ls.length);
      build(list, prog); prog.append(drop); if (!list.length) prog.append(h('p', 'empty-note', 'Tap a block above, or drag it in here.')); prog.scrollTop = top;
      if (sel && els.has(sel)) select(sel, had); else sel = null; if (now) mark(now);
    }
    const inside = ls => { if (ls === list) return true; let ok = false; each(list, b => { if (b.body === ls || b.alt === ls) ok = true; }); return ok; };
    function select(b, focus) {
      for (const e of prog.querySelectorAll('.sel')) { e.classList.remove('sel'); const a = e.querySelector(':scope > .hd > .acts'); if (a) a.remove(); }
      sel = b; if (!b || frozen) return; const e = els.get(b); if (!e) return; e.classList.add('sel');
      const x = h('button', 'mini', '✕'), c = h('button', 'mini', '📋'); x.setAttribute('aria-label', 'Remove this block'); c.setAttribute('aria-label', 'Copy this block'); x.onclick = () => remove(b); c.onclick = () => copy(b);
      e.firstChild.append(h('span', 'acts', c, x)); if (focus) e.firstChild.focus({ preventScroll: true });
    }
    const done = () => { draw(); renderTools(); changed(); };
    function put(b, ls, i) { save(); ls.splice(i, 0, b); cur = b.body && !b.body.length ? { ls: b.body, i: 0 } : { ls, i: i + 1 }; sel = b; done(); const e = els.get(b); if (e) e.scrollIntoView({ block: 'nearest' }); GS.sfx('place'); }
    function remove(b) { const e = els.get(b); if (!e) return; save(); const ls = e._ls, i = ls.indexOf(b); ls.splice(i, 1); cur = { ls, i }; sel = null; done(); GS.sfx('pop'); const n = els.get(ls[i] || ls[i - 1]); if (n && matchMedia('(hover: hover)').matches) n.firstChild.focus({ preventScroll: true }); }
    function copy(b) { const ls = els.get(b)._ls; put(JSON.parse(JSON.stringify(b)), ls, ls.indexOf(b) + 1); }
    function undo(a, b) { if (!a.length) return; b.push(snap()); list = JSON.parse(a.pop()); cur = { ls: list, i: list.length }; sel = null; done(); GS.sfx('click'); }

    // ---- the box of blocks to use ----
    function items() {
      const own = names(list, 'def'), defs = {}; each(list, b => { if (b.t === 'def') defs[b.name] = b.p ? b.p.split(',').length : 0; });
      const all = allowed.includes('*') ? [...Object.keys(CALLS).filter(c => allowed.includes('robot') ? ['go', 'do'].includes(CALLS[c][0]) && c !== 'beep' && c !== 'stop' : !['move', 'turnLeft', 'turnRight', 'take', 'place', 'paint', 'say'].includes(c)), ...Object.keys(TOOLS)] : allowed;
      return [...all.map(a => CALLS[a] ? { group: CALLS[a][0], label: CALLS[a][1].split('{')[0].replace(/ at $/, '').trim(), make: () => ({ t: 'call', name: a, args: [...(CALLS[a][3] || [])] }) } : TOOLS[a] ? { group: TOOLS[a][0], label: TOOLS[a][1], make: () => fresh(a) } : null).filter(Boolean),
        ...own.map(n => ({ group: 'own', label: '⭐ ' + n, make: () => ({ t: 'use', name: n, args: new Array(defs[n]).fill('1') }) }))];
    }
    function fresh(a) {
      const b = TOOLS[a][2](), v = vars(); if (b.t === 'def') { const n = names(list, 'def'); let k = 1; while (n.includes(b.name)) b.name = 'hop' + ++k; }
      if (b.t === 'let') { let k = 1; while (v.includes(b.v)) b.v = 'n' + ++k; } if ((b.t === 'set' || b.t === 'add') && v.length) b.v = names(list, 'let').pop() || v[0];
      if ('c' in b && senses.length) b.c = senses[0].includes('(') ? senses[0] : senses[0] + '()'; return b;
    }
    function renderTools() {
      tools.replaceChildren(...items().map((t, i) => { const b = h('button', 'tool g-' + t.group, t.label); b._make = t.make; b.setAttribute('aria-label', 'Add: ' + t.label.replace(/^\S+ /, '')); if (i < 9) b.title = `Key ${i + 1}`; b.onclick = () => { if (frozen) thaw(); put(t.make(), cur.ls, cur.i); }; return b; }), h('div', 'binword', '🗑 Drop here to remove'));
    }

    // ---- dragging ----
    let drag = null, block = false;
    const gaps = skip => {
      const out = []; const box = prog.getBoundingClientRect();
      for (const el of [prog, ...prog.querySelectorAll('.lst')]) {
        if (skip && skip.contains(el)) continue; const r = el.getBoundingClientRect(), x = r.left + (el === prog ? 12 : 6), kids = [...el.children].filter(k => k.classList.contains('blk'));
        kids.forEach((k, i) => out.push({ ls: el._ls, i, x, y: k.getBoundingClientRect().top })); const l = kids[kids.length - 1]; out.push({ ls: el._ls, i: kids.length, x, y: l ? l.getBoundingClientRect().bottom : r.top + 8 });
      }
      return { out, box };
    };
    function down(e) {
      if (e.button) return; if (frozen) thaw(); const t = e.target.closest('.tool, .blk > .hd'); if (!t || e.target.closest('.mini')) { if (!t && e.currentTarget === prog && !e.target.closest('.blk')) { cur = { ls: list, i: list.length }; sel = null; draw(); } return; }
      const src = t.classList.contains('tool') ? null : t.parentElement; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, src, t, on: false };
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < (e.pointerType === 'mouse' ? 5 : 9)) return;
        drag.on = true; const from = drag.src || drag.t, r = from.getBoundingClientRect(); drag.b = drag.src ? drag.src._b : drag.t._make();
        const g = drag.src ? drag.src.cloneNode(true) : blockEl(drag.b, []); g.classList.add('ghost'); g.style.width = drag.src ? r.width + 'px' : ''; document.body.append(g); drag.g = g; drag.dx = Math.min(drag.x - r.left, 120); drag.dy = Math.min(drag.y - r.top, 30);
        if (drag.src) { drag.src.classList.add('lift'); document.body.classList.add('dragging'); } try { (drag.src ? prog : tools).setPointerCapture(e.pointerId); } catch (x) { /* the pointer is gone */ } GS.buzz(8);
      }
      e.preventDefault(); const x = e.clientX - drag.dx, y = e.clientY - drag.dy; drag.g.style.transform = `translate(${x}px,${y}px)`;
      const { out, box } = gaps(drag.src), over = e.clientX > box.left - 24 && e.clientX < box.right + 24 && e.clientY > box.top - 26 && e.clientY < Math.max(box.bottom, box.top + 60) + 40;
      let best = null, bd = 1e9; if (over) for (const g of out) { const d = Math.abs(g.y - y - 4) + Math.abs(g.x - x) * .45; if (d < bd) { bd = d; best = g; } } drag.gap = best;
      drop.hidden = !best; if (best) { drop.style.top = best.y - box.top + prog.scrollTop - 3 + 'px'; drop.style.left = best.x - box.left + 'px'; }
      if (over && prog.scrollHeight > prog.clientHeight + 4) { if (e.clientY < box.top + 30) prog.scrollTop -= 9; else if (e.clientY > box.bottom - 30) prog.scrollTop += 9; }
      else if (e.clientY > innerHeight - 90) scrollBy(0, 7); else if (e.clientY < 70) scrollBy(0, -7);
    }
    function up(e, cancel) {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
      if (!d.on) { if (d.src && !e.target.closest('.fld')) { const ls = d.src._ls, b = d.src._b; cur = b.body ? { ls: b.body, i: b.body.length } : { ls, i: ls.indexOf(b) + 1 }; sel = b; draw(); } return; }
      block = true; setTimeout(() => { block = false; }, 60); d.g.remove(); drop.hidden = true; document.body.classList.remove('dragging'); if (d.src) d.src.classList.remove('lift'); if (cancel) return;
      if (!d.gap) { if (d.src) remove(d.b); return; }
      let { ls, i } = d.gap; if (d.src) { const a = d.src._ls, j = a.indexOf(d.b); if (a === ls && (i === j || i === j + 1)) return; save(); past.pop(); const before = snap(); a.splice(j, 1); if (a === ls && j < i) i--; ls.splice(i, 0, d.b); past.push(before); later = []; cur = { ls, i: i + 1 }; sel = d.b; done(); GS.sfx('place'); } else put(d.b, ls, i);
    }
    for (const el of [tools, prog]) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true)); el.addEventListener('click', e => { if (block) { e.stopPropagation(); e.preventDefault(); } }, true); }
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', e => up(e));

    // ---- keys ----
    prog.addEventListener('focusin', e => { const hd = e.target; if (hd.classList.contains('hd') && !drag) { const b = hd.parentElement._b, ls = hd.parentElement._ls; if (sel !== b) select(b); cur = { ls, i: ls.indexOf(b) + 1 }; prog.querySelectorAll('.cur').forEach(x => x.remove()); hd.parentElement.after(h('div', 'cur')); } });
    prog.addEventListener('keydown', e => {
      const hd = e.target; if (!hd.classList.contains('hd')) return; if (frozen && e.key !== 'Tab') thaw(); const el = hd.parentElement, b = el._b, ls = el._ls, i = ls.indexOf(b), hds = [...prog.querySelectorAll('.hd')], k = e.key;
      const shift = (to, j) => { save(); past.pop(); const before = snap(); ls.splice(i, 1); to.splice(j, 0, b); past.push(before); later = []; sel = b; cur = { ls: to, i: j + 1 }; done(); els.get(b).firstChild.focus(); };
      if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) {
        const d = k === 'ArrowUp' ? -1 : 1, n = ls[i + d], par = el.parentElement.closest('.blk');
        if (n && n.body) shift(d < 0 && n.alt ? n.alt : n.body, d < 0 ? (n.alt || n.body).length : 0); else if (n) shift(ls, i + d); else if (par) { const pl = par._ls, pi = pl.indexOf(par._b); shift(pl, d < 0 ? pi : pi + 1); }
      } else if (k === 'ArrowDown' || k === 'ArrowUp') { const n = hds[hds.indexOf(hd) + (k === 'ArrowDown' ? 1 : -1)]; if (n) n.focus(); }
      else if (k === 'Delete' || k === 'Backspace') remove(b); else if (k === 'Enter') { const f = hd.querySelector('.fld'); if (f) f.click(); } else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'd') copy(b); else return;
      e.preventDefault(); e.stopPropagation();
    });
    function mark(b) { now = b; for (const e of prog.querySelectorAll('.now')) e.classList.remove('now'); const e = b && els.get(b); if (e) { e.classList.add('now'); const r = e.firstChild.getBoundingClientRect(), q = prog.getBoundingClientRect(); if (prog.scrollHeight > prog.clientHeight + 4 && (r.top < q.top || r.bottom > q.bottom)) prog.scrollTop += r.top - q.top - q.height / 3; } }
    return {
      set(ls, keep) { if (!keep) { past = []; later = []; } else save(); list = ls; cur = { ls: list, i: list.length }; sel = null; now = null; draw(); renderTools(); },
      allow(a, s) { allowed = a; senses = s || []; renderTools(); }, get list() { return list; }, draw, mark, undo: () => undo(past, later), redo: () => undo(later, past), get canUndo() { return past.length > 0; }, get canRedo() { return later.length > 0; },
      add(i) { const t = tools.querySelectorAll('.tool')[i]; if (t) t.click(); return !!t; }, clear() { if (!list.length) return; save(); list = []; cur = { ls: list, i: 0 }; sel = null; done(); }, wrong(b) { for (const e of prog.querySelectorAll('.wrong')) e.classList.remove('wrong'); const e = b && els.get(b); if (e) e.classList.add('wrong'); },
      badge(b, t) { const e = els.get(b); if (!e) return; let x = e.querySelector(':scope > .hd > .badge'); if (!t) { if (x) x.remove(); return; } if (!x) { x = h('span', 'badge'); e.firstChild.append(x); } x.textContent = t; }, freeze(v) { frozen = v; prog.classList.toggle('frozen', v); prog.querySelectorAll('.cur').forEach(x => { x.hidden = v; }); },
    };
  }
  return { make, h, COLORS, isName };
})();
