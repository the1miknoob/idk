// words.js: a tiny writing machine. It counts which letter (or word) came after which in a text, and then rolls dice with those numbers.
'use strict';
const Words = (() => {
  // ✏️ EDIT: short texts to learn from (all written for this page)
  const TEXTS = {
    Pirate: `Day one. The sea is wild and the captain is wilder. We sail to the island of the seven shells, where the old treasure sleeps under a crooked tree. The parrot says the map is wrong. The captain says the parrot is wrong. Day two. The wind sings in the sails and the cook sings in the kitchen. The soup is grey, the sky is grey, and the captain is happy. Day three. We see an island! The captain shouts, the parrot shouts, and the cook drops the soup. We dig under the crooked tree. We dig and dig until the moon shines on the sand. There is a chest under the tree. In the chest there is a map. The map shows another island. The captain laughs, the parrot sighs, and we sail again.`,
    Recipe: `Take a big bowl and three small eggs. Beat the eggs until your arm is tired. Add the sugar, add the butter, and add a little salt. Stir the flour into the bowl, slowly, or it will snow in your kitchen. Pour the milk into the flour and stir again. Bake the cake for thirty minutes, until it is brown and the whole house smells of sugar. Let the cake cool. Do not touch the cake. Take a small knife and a big plate. Cut the cake into eight pieces, one for you, one for every friend, and a small piece for the dog. Eat the cake slowly. Wash the bowl, wash the plate, and hide the last piece in the kitchen.`,
    Weather: `Good evening, here is the weather for the moon. Tonight it will be dark and very cold, with no wind and no rain. In the morning it will be dark again. In the north we expect some dust, in the south we expect more dust. Good evening, here is the weather for the sun. Tomorrow it will be hot. The day after tomorrow it will be hot again, with some big storms in the south. Please bring a hat. Good evening, here is the weather for the sea. Tonight there will be small waves in the north and big waves in the south. In the morning the wind will turn, and the rain will come from the west. Please bring a boat.`,
    Rules: `Rule one: do not feed the school robot. Rule two: the school robot is not hungry. Rule three: if the robot says it is hungry, do not feed the robot. Rule four: homework eaten by the robot is still homework. Rule five: do not race the robot in the corridor. Rule six: if you race the robot in the corridor, do not lose. Rule seven: the robot may not write your homework. Rule eight: if the robot writes your homework, it must write its own name. Rule nine: be kind to the robot, the teacher and the plants. Rule ten: the plants are real, the teacher is real, the robot is learning.`
  };
  const cut = (text, unit) => unit === 'words' ? text.match(/[\p{L}\p{M}\p{N}'’-]+|[^\s\p{L}\p{M}\p{N}'’-]|\n/gu) || [] : Array.from(text);
  const glue = (list, unit) => unit === 'words' ? list.reduce((s, t) => s + (s && !/^[.,;:!?)\]}…»”%\n]/u.test(t) && !/[\n([{«“]$/u.test(s) ? ' ' : '') + t, '') : list.join('');
  class Writer {
    constructor(text, o = {}) {
      this.unit = o.unit === 'words' ? 'words' : 'letters'; this.memory = Math.max(0, Math.min(8, Math.round(o.memory === undefined ? 3 : +o.memory || 0))); this.source = String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').slice(0, 40000);
      this.list = cut(this.source, this.unit); this.all = Array.from({ length: this.memory + 1 }, () => new Map());
      const L = this.list; for (let i = 0; i < L.length; i++) for (let k = 0; k <= this.memory && k <= i; k++) { const c = L.slice(i - k, i).join('\u0001'); let m = this.all[k].get(c); if (!m) this.all[k].set(c, m = new Map()); m.set(L[i], (m.get(L[i]) || 0) + 1); }
      this.start();
    }
    start() { this.out = []; this.text = ''; this.run = 0; this.copied = []; }
    // what could come next: looks for the longest ending it has seen before. wild: 0 = always the most common, 1 = as in the text, 2 = anything goes
    next(wild = 1) {
      for (let k = Math.min(this.memory, this.out.length); k >= 0; k--) { const m = this.all[k].get(this.out.slice(this.out.length - k).join('\u0001')); if (!m) continue; const T = Math.max(.05, wild); let sum = 0; const top = Math.max(...m.values()), l = [...m].map(([t, n]) => { const p = Math.pow(n / top, 1 / T); sum += p; return { t, n, p }; }); for (const q of l) q.p /= sum; l.sort((a, b) => b.p - a.p); return { used: k, list: l, after: this.out.slice(this.out.length - k) }; }
      return { used: 0, list: [], after: [] };
    }
    write(r, wild = 1) {
      const n = this.next(wild); if (!n.list.length) return null; let z = r(), t = n.list[n.list.length - 1].t; for (const q of n.list) { z -= q.p; if (z <= 0) { t = q.t; break; } }
      this.out.push(t); const was = this.text.length; this.text = glue([this.text, t], this.unit); const added = this.text.length - was;   // how long is the piece at the end that stands in the source word for word?
      let run = this.run + added; while (run > 0 && !this.source.includes(this.text.slice(this.text.length - run))) run--; this.run = run; this.copied.push(run); return { t, ...n, run };
    }
    // part of the text that is copied in pieces of 25 letters or more
    share() { const s = this.text, mark = this.marks(); let n = 0; for (let i = 0; i < s.length; i++) n += mark[i]; return s.length ? n / s.length : 0; }
    marks(min = 25) { const s = this.text, m = new Uint8Array(s.length); let i = 0; while (i < s.length) { let n = min; if (i + n > s.length || !this.source.includes(s.slice(i, i + n))) { i++; continue; } while (i + n < s.length && this.source.includes(s.slice(i, i + n + 1))) n++; m.fill(1, i, i + n); i += n; } return m; }
  }
  return { Writer, TEXTS, cut, glue };
})();
if (typeof module !== 'undefined') module.exports = Words;
