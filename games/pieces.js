// The chess pieces, used by Chess and Modified Chess. These are our own drawings: chunky, modern shapes with wide bases
// and soft shading. Every piece is a stack of parts, drawn from back to front on a 100 x 100 square.
//
// Colors come from CSS variables, so each piece set only has to pick colors:
//   --pf body, --ps outline, --pd details (eye, mane, cross…), --sh shadow on the right, --hi light on the left
(function () {
  'use strict';
  // A part that's the same on both sides: write its right half from the top middle to the bottom middle, and this adds
  // the left half. A step is [x, y] for a straight line or [x1, y1, x2, y2, x, y] for a curve.
  const both = (top, ...steps) => {
    const m = x => +(100 - x).toFixed(2);
    let d = `M50 ${top}`, at = [50, top];
    const back = [];
    for (const s of steps) {
      d += s.length === 2 ? `L${s.join(' ')}` : `C${s.join(' ')}`;
      back.unshift(s.length === 2 ? `L${m(at[0])} ${at[1]}` : `C${m(s[2])} ${s[3]} ${m(s[0])} ${s[1]} ${m(at[0])} ${at[1]}`);
      at = s.slice(-2);
    }
    return d + back.join('') + 'Z';
  };
  const ball = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
  // a flat ring with round ends, from x = 50 - w to 50 + w
  const ring = (y, w, h) => { const r = h / 2; return `M${50 - w + r} ${y}H${50 + w - r}a${r} ${r} 0 0 1 0 ${h}H${50 - w + r}a${r} ${r} 0 0 1 0 ${-h}Z`; };
  const foot = (w, y) => both(y, [50 + w - 9, y], [50 + w - 3, y, 50 + w, y + 4, 50 + w, y + 9], [50 + w, 89], [50 + w, 91, 50 + w - 1.5, 92.5, 50 + w - 3.5, 92.5], [50, 92.5]);

  const PARTS = {
    p: [
      both(48, [58, 48], [59, 60, 63, 69, 71, 78], [71, 84], [50, 84]),
      foot(28, 76), ball(50, 30, 15.5), ring(45, 17, 8),
    ],
    r: [
      both(38, [66, 38], [66.5, 54, 68, 66, 73, 78], [73, 84], [50, 84]),
      foot(31, 76),
      'M23 16.5Q23 14 25.5 14H34.5Q37 14 37 16.5V21.5H43.5V16.5Q43.5 14 46 14H54Q56.5 14 56.5 16.5V21.5H63V16.5Q63 14 65.5 14H74.5Q77 14 77 16.5V32C77 38 73 41.5 67 41.5H33C27 41.5 23 38 23 32Z',
    ],
    b: [
      both(56, [57.5, 56], [59, 66, 64, 72, 72, 78], [72, 84], [50, 84]),
      foot(30, 76), ball(50, 12.5, 5.6),
      both(17, [59, 22, 69, 32, 69, 43], [69, 50.5, 65, 55.5, 59, 58], [50, 58]),
      ring(54, 18, 8),
    ],
    n: [
      'M28 80C28 70 33 65 39 60C43 56.6 45 54 45.5 50.500C41 54.5 36.5 56 32.5 56.500L29 60.500C26.5 63.2 21.5 62.5 19 59.500C16.3 56.3 16.5 52.5 18.5 49C22 43 25.5 39 27.5 33C29.5 27 33.5 22.5 39 20L40.5 11.500C40.8 9.5 43 9 44.3 10.500L51 17.500C67 19 77 33 77 53C77 63 75 71 74 80Z',
      foot(31, 76),
    ],
    q: [
      both(52, [64, 52], [64.5, 62, 67.5, 71, 74, 78], [74, 84], [50, 84]),
      foot(32, 76),
      'M50 20L59.5 41L72.5 24.500L71 43.500L85.5 34L73.5 58C73 59.3 72 60 70.5 60H29.500C28 60 27 59.3 26.5 58L14.5 34L29 43.500L27.5 24.500L40.5 41Z',
      ball(14.5, 31, 4.6), ball(28, 20.5, 4.9), ball(50, 15.5, 5.4), ball(72, 20.5, 4.9), ball(85.5, 31, 4.6),
      ring(56.5, 23, 7.5),
    ],
    k: [
      both(54, [63, 54], [64, 63, 67.5, 71, 74, 78], [74, 84], [50, 84]),
      foot(32, 76),
      'M46 6.500Q46 5 47.5 5H52.500Q54 5 54 6.500V11.500H59Q60.5 11.5 60.5 13V17.500Q60.5 19 59 19H54V28H46V19H41Q39.5 19 39.5 17.500V13Q39.5 11.5 41 11.500H46Z',
      both(30, [55, 24.5, 62, 23, 68.5, 25], [79, 28.5, 82.5, 39, 77.5, 48], [75, 52.5, 71, 55, 69, 60], [50, 60]),
      ring(56.5, 23, 7.5),
    ],
  };
  // lines and dots on top
  const DETAILS = {
    b: '<path d="M57.5 28L46 41.5" style="fill:none;stroke:var(--pd);stroke-width:3.4"/>',
    n: '<path d="M54 25C64 30 69.5 41 69.5 55" style="fill:none;stroke:var(--pd);stroke-width:2.6;opacity:.55"/><circle cx="39.5" cy="32.5" r="3.1" style="fill:var(--pd);stroke:none"/><circle cx="23.5" cy="53.5" r="1.5" style="fill:var(--pd);stroke:none"/>',
    k: '<path d="M50 32V54" style="fill:none;stroke:var(--pd);stroke-width:2.6;opacity:.55"/>',
  };
  // one part: the body, a shadow along its right edge and light along its left edge (both cut to the part's shape), the outline
  const part = (d, id) => `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" style="stroke:none"/>
    <g clip-path="url(#${id})" style="stroke:none;fill-rule:evenodd"><path d="M-20-20H140V140H-20Z${d}" transform="translate(-7 -1.5)" style="fill:var(--sh,rgba(0,0,0,.13));fill-rule:evenodd"/><path d="M-20-20H140V140H-20Z${d}" transform="translate(4.5 2)" style="fill:var(--hi,rgba(255,255,255,.4));fill-rule:evenodd"/></g>
    <path d="${d}" style="fill:none"/>`;

  window.CHESS_PIECES = {
    // <symbol id="p-k">… for every piece, to put inside <defs>
    symbols: () => Object.entries(PARTS).map(([t, parts]) => `<symbol id="p-${t}" viewBox="0 0 100 100" overflow="visible">${parts.map((d, i) => part(d, `pp-${t}${i}`)).join('')}${DETAILS[t] || ''}</symbol>`).join(''),
  };
})();
