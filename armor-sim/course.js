// The course: a question, your guess, the shot, and why it happened
'use strict';
(() => {
  const { AR, el, btn, side, save, keep, S, show, fire, say } = App, X = window.ArmorCourse; let k = 0, today = 0;
  const jobs = x => x.s.map(([p, plates, v, d]) => ({ proj: p, plates, v: v || (d ? Math.round(AR.speedAt(AR.projOf(p), d)) : 0), budget: AR.FAIR }));
  const count = () => X.filter((_, i) => save.course[i] !== undefined).length, right = () => X.filter((_, i) => save.course[i] === 1).length;
  function dots() { const g = el('div', { cls: 'dots' }); X.forEach((x, i) => { const b = el('button', { type: 'button', text: String(i + 1), cls: (save.course[i] !== undefined ? 'done ' : '') + (i === k ? 'on' : ''), on: { click: () => ask(i) } }); b.setAttribute('aria-label', `Experiment ${i + 1}: ${x.n}${save.course[i] !== undefined ? ', done' : ''}`); g.append(b); }); return el('details', {}, el('summary', { text: 'All 24 experiments' }), el('div', {}, g)); }
  function ask(i) {
    k = i; save.courseAt = i; keep(); const x = X[i]; show(jobs(x)); side.textContent = '';
    const o = el('div', { cls: 'opts', role: 'group', 'aria-label': 'Your guess' }); x.o.forEach((t, j) => o.append(btn(t, () => guess(j, o))));
    side.append(el('div', { cls: 'fact', text: `Experiment ${i + 1} of ${X.length}${count() ? ` · ${right()} guessed right` : ''}` }), say(x.n, x.q), o, dots()); side.scrollTop = 0;
  }
  function guess(j, o) {
    const x = X[k]; for (const b of o.children) b.disabled = true; o.children[j].classList.add('primary'); if (S.fired) show(jobs(x));
    fire(res => {
      const ok = j === x.a, first = save.course[k] === undefined; if (first) save.course[k] = ok ? 1 : 0; keep(); GS.result('armor-exp', ++today); GS.sfx(ok ? 'point' : 'click');
      side.textContent = ''; const last = count() === X.length, next = () => { const n = X.findIndex((_, i) => i > k && save.course[i] === undefined), m = n < 0 ? X.findIndex((_, i) => save.course[i] === undefined) : n; ask(m < 0 ? (k + 1) % X.length : m); };
      const see = res.length > 1 ? res.map((r, i) => `${'AB'[i]}: ${tell(r)}`).join(' ') : tell(res[0]);
      side.append(say(ok ? '✓ Right!' : `Not quite: ${x.o[x.a].charAt(0).toLowerCase() + x.o[x.a].slice(1)}`, see), el('div', { cls: 'why' }, el('p', { text: x.w }), x.f ? el('p', { cls: 'fact', text: x.f }) : ''));
      if (last && first) { GS.confetti(); side.prepend(el('div', { cls: 'why' }, el('h2', { text: 'Course finished!' }), el('p', { text: `You guessed ${right()} of ${X.length} right. The challenges are next.` }), btn('🏆 Challenges', () => App.open('tasks'), 'gold wide'))); }
      side.append(btn('Next experiment', next, last && first ? 'wide' : 'gold fire'), btn('↺ Watch again', () => App.$('pp').click(), 'wide'), dots()); GS.say((ok ? 'Right. ' : 'Not quite. ') + see + ' ' + x.w); side.scrollTop = 0; const h = side.querySelector('.fire'); if (h) h.focus({ preventScroll: true });
    });
  }
  const tell = r => (r.v === 'pen' ? `went through, with ${Math.round(r.resid)} m/s left.` : r.v === 'rico' ? 'bounced off.' : r.v === 'spall' ? 'not through, but pieces flew off the back.' : `stopped, ${Math.round(r.depth)} mm deep.`);
  App.modes.course = { open() { const f = X.findIndex((_, i) => save.course[i] === undefined); ask(f < 0 ? App.clamp(save.courseAt | 0, 0, X.length - 1) : f); }, tell };
})();
