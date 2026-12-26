'use strict';
// The box where you type JavaScript: colors, line numbers, and buttons for the signs that are hard to find on a phone.
const CodeBox = (() => {
  const h = Editor.h;
  // ✏️ EDIT: what the buttons above the box write. | is where the cursor goes
  const SNIP = {
    read: 'read()', for: 'for (let i = 0; i < 4; i++) {\n  |\n}', while: 'while (|) {\n  \n}', if: 'if (|) {\n  \n}', else: 'else {\n  |\n}', function: 'function hop() {\n  |\n}', let: 'let n = 0;|', return: 'return |;',
    push: 'list.push(|);', includes: 'list.includes(|)', sort: 'list.sort((a, b) => a - b);', walk: 'walk(|);', paint: "paint('red');", say: 'say(|);', key: "if (key('left')) {\n  |\n}", tick: 'function tick() {\n  clear();\n  |\n}', distance: 'distance(x1, y1, x2, y2)', random: 'random(1, 6)', text: "text('Hi', 160, 40, 24, 'white');", clear: 'clear();', repeat: 'for (let i = 0; i < 4; i++) {\n  |\n}', count: 'for (let i = 0; i < 4; i++) {\n  |\n}', ifelse: 'if (|) {\n  \n} else {\n  \n}', def: 'function hop() {\n  |\n}', set: 'n = |;', add: 'n += 1;', print: 'print(|);', change: 'x += 1;',
  };
  const LABEL = { repeat: 'for', count: 'for', ifelse: 'if … else', def: 'function', set: 'n = …', add: 'n += 1', change: 'x += 1', key: 'if key' };
  const SIGNS = ['(', ')', '{', '}', ';', '=', "'", '<', '>', '+', '-', '!', '[', ']', ','];
  const RE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:\\.|[^'\\\n])*'?|"(?:\\.|[^"\\\n])*"?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([\p{L}_$][\p{L}\p{N}_$]*)/gu;
  /** Colors a program. Only text nodes are made, so nothing in it can turn into a part of the page. */
  function colors(src, known) {
    const out = document.createDocumentFragment(); let at = 0;
    for (const m of src.matchAll(RE)) { const c = m[1] ? 'co' : m[2] ? 'st' : m[3] ? 'nu' : Lang.WORDS.has(m[4]) ? 'kw' : known.has(m[4]) ? 'fn' : ''; if (!c) continue; out.append(src.slice(at, m.index)); out.append(h('span', c, m[0])); at = m.index + m[0].length; }
    out.append(src.slice(at) + '\n '); return out;
  }
  function make(el, { changed, thaw }) {
    const bar = h('div', 'snips'), nums = h('div', 'nums'), pre = h('pre'), t = h('textarea'), hl = h('div', 'hl'), area = h('div', 'area', hl, pre, t), ed = h('div', 'ed', nums, area); let known = new Set(), chips = [], esc = false, bad = 0, now = 0;
    t.spellcheck = false; t.wrap = 'off'; t.setAttribute('autocapitalize', 'off'); t.setAttribute('autocomplete', 'off'); t.setAttribute('autocorrect', 'off'); t.setAttribute('aria-label', 'Your JavaScript program. Press Escape and then Tab to leave.'); nums.setAttribute('aria-hidden', 'true'); pre.setAttribute('aria-hidden', 'true'); el.append(bar, ed);
    const lh = () => parseFloat(getComputedStyle(t).lineHeight) || 23;
    function draw() {
      const v = t.value, n = v.split('\n').length; pre.replaceChildren(colors(v, known)); if (nums.children.length !== n) nums.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', '', String(i + 1))));
      [...nums.children].forEach((s, i) => { s.className = i + 1 === bad ? 'bad' : i + 1 === now ? 'now' : ''; }); const l = now || bad; hl.hidden = !l || l > n; hl.className = 'hl' + (now ? ' now' : ' bad'); hl.style.top = 10 + (l - 1) * lh() + 'px';
    }
    function write(s, a = t.selectionStart, b = t.selectionEnd) { if (t.readOnly) thaw(); t.focus({ preventScroll: true }); t.setSelectionRange(a, b); let ok = false; try { ok = document.execCommand(s ? 'insertText' : 'delete', false, s); } catch (e) { /* old way */ } if (!ok) { t.setRangeText(s, a, b, 'end'); edited(); } }
    function edited() { bad = 0; draw(); suggest(); changed(); }
    const lineAt = p => { const v = t.value, a = v.lastIndexOf('\n', p - 1) + 1; return v.slice(a, p); };
    function insert(s) {      // a command from the buttons: gets its own line where it needs one
      let p = t.selectionStart; const cur = lineAt(p), ind = /^ */.exec(cur)[0], own = /[;}]$/.test(s.replace('|', '')) && s.length > 1; const rest = t.value.slice(p).split('\n')[0]; let pre0 = '';
      if (own && cur.trim() && !/[({]\s*$/.test(cur)) { p += rest.length; pre0 = '\n' + ind; t.setSelectionRange(p, p); } const txt = pre0 + s.replace(/\n/g, '\n' + ind), at = txt.indexOf('|'); const a = t.selectionStart; write(txt.replace('|', '')); if (at >= 0) t.setSelectionRange(a + at, a + at); suggest();
    }
    function word() { const m = /[\p{L}_$][\p{L}\p{N}_$]*$/u.exec(lineAt(t.selectionStart)); return m && t.selectionStart === t.selectionEnd && !/[\p{L}\p{N}]/u.test(t.value[t.selectionStart] || '') ? m[0] : ''; }
    function matches() { const w = word(); if (w.length < 2) return []; const own = [...t.value.matchAll(/[\p{L}_$][\p{L}\p{N}_$]{2,}/gu)].map(m => m[0]); return [...new Set([...known, ...Lang.WORDS, ...own])].filter(k => k !== w && k.toLowerCase().startsWith(w.toLowerCase())).slice(0, 4); }
    function complete(k) { const p = t.selectionStart, w = word(); write(k, p - w.length, p); }
    function suggest() {
      const m = document.activeElement === t ? matches() : []; const btn = (label, f, cls) => { const b = h('button', cls, label); b.onpointerdown = e => e.preventDefault(); b.onclick = f; return b; };
      bar.replaceChildren(...m.map(k => btn(k, () => complete(k), 'sug')), ...(m.length ? [] : chips.map(k => btn(LABEL[k] || k, () => k.includes('(') ? write(k) : insert(SNIP[k] || (Blocks.CALLS[k] ? `${k}(${(Blocks.CALLS[k][3] || []).join(', ')});` : k + '();')), 'snip'))), ...SIGNS.map(s => btn(s, () => write(s), 'sig')));
    }
    t.addEventListener('beforeinput', e => {
      if (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph') return; e.preventDefault(); const p = t.selectionStart, cur = lineAt(p), ind = /^ */.exec(cur)[0], v = t.value;
      if (/\{\s*$/.test(cur)) { const open = (v.match(/\{/g) || []).length - (v.match(/\}/g) || []).length, next = v[p] === '}'; write('\n' + ind + '  ' + (open > 0 || next ? '\n' + ind + (next ? '' : '}') : '')); if (open > 0 || next) { const q = p + 1 + ind.length + 2; t.setSelectionRange(q, q); } } else write('\n' + ind);
    });
    t.addEventListener('keydown', e => {
      if (e.key === 'Escape') { esc = true; return; } if (e.key === 'Tab' && !esc && !e.ctrlKey && !e.altKey) { e.preventDefault(); const m = matches(); if (e.shiftKey) { const p = t.selectionStart, c = lineAt(p); if (/^ {2}/.test(c)) { const a = p - c.length; write('', a, a + 2); t.setSelectionRange(p - 2, p - 2); } } else if (m.length) complete(m[0]); else write('  '); }
      else if (e.key === '}' && /^ +$/.test(lineAt(t.selectionStart))) { e.preventDefault(); const p = t.selectionStart, c = lineAt(p); write(c.slice(2) + '}', p - c.length, p); } esc = false;
    });
    for (const ev of ['pointerdown', 'keydown']) t.addEventListener(ev, e => { if (t.readOnly && !['Tab', 'Escape', 'Control', 'Shift', 'Alt', 'Meta'].includes(e.key) && !(e.ctrlKey && e.key !== 'v')) thaw(); }, true);
    t.addEventListener('input', edited); t.addEventListener('focus', suggest); t.addEventListener('blur', () => setTimeout(suggest, 150)); t.addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) suggest(); }); t.addEventListener('click', suggest);
    return {
      set(s, soft) { if (soft) { write(s, 0, t.value.length); return; } t.value = s; bad = now = 0; draw(); }, get: () => t.value,
      mark(l) { now = l; draw(); if (l) { const y = 10 + (l - 1) * lh(); if (ed.scrollHeight > ed.clientHeight + 4 && (y < ed.scrollTop || y > ed.scrollTop + ed.clientHeight - 40)) ed.scrollTop = y - ed.clientHeight / 3; } }, wrong(l) { bad = l; draw(); },
      tools(names, cs) { known = new Set(names); chips = cs; suggest(); draw(); }, freeze(v) { t.readOnly = v; }, undo() { t.focus(); try { document.execCommand('undo'); } catch (e) { /* no way back then */ } }, focus: () => t.focus(),
    };
  }
  return { make, colors };
})();
