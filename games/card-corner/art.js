'use strict';
// Card Corner: every card, card back and little picture is drawn here, in code (SVG, so it's sharp at any size).
// A card is 100 wide and 140 high. Colors come from the page (--s0 spades, --s1 hearts, --s2 clubs, --s3 diamonds, --card …), so looks can change at once.
const Art = (() => {
  const RANK = Rules.RANK, INK = '#1b2236', GOLD = '#ffc21a', GOLD2 = '#c98f00';
  const SHAPE = [
    '<path d="M0-38 35-3 35 13 23 25 9 23 14 40H-14L-9 23-23 25-35 13-35-3Z"/>',
    '<path d="M0 38-35 3-35-17-22-31-9-31 0-22 9-31 22-31 35-17 35 3Z"/>',
    '<path d="M-10-36H10L16-30V-12L10-6H26L34 2V16L27 24H12L9 20 14 40H-14L-9 20-12 24H-27L-34 16V2L-26-6H-10L-16-12V-30Z"/>',
    '<path d="M0-39 29 0 0 39-29 0Z"/>'];
  // one suit sign with its middle at x, y
  const suit = (s, x, y, size, fill = `var(--s${s})`) => `<g transform="translate(${x} ${y}) scale(${(size / 88).toFixed(3)})" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round">${SHAPE[s]}</g>`;
  const text = (t, x, y, size, fill, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${fill}" ${more}>${t}</text>`;
  const box = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

  // jack, queen and king: block people, one family for each suit
  const SKIN = ['#8d5a3b', '#f3c9a5', '#c98d5e', '#e7b48c'], HAIR = ['#2b1d18', '#b4552d', '#3a2a20', '#e3b04b'];
  function person(r, s) {
    const skin = SKIN[s], hair = HAIR[s], c = `var(--s${s})`;
    let o = r === 11 ? box(20, 57, 60, 56, 17, hair) : '';
    o += `<path d="M15 134V120a15 15 0 0 1 15-15H70a15 15 0 0 1 15 15V134Z" fill="${c}"/>` + box(42, 98, 16, 12, 4, skin) + box(28, 62, 44, 42, 11, skin);
    o += box(37, 79, 6.5, 9, 2.5, INK) + box(56.5, 79, 6.5, 9, 2.5, INK);
    if (r === 12) o += `<path d="M28 87H72V97a13 13 0 0 1-13 13H41A13 13 0 0 1 28 97Z" fill="${hair}"/>` + box(42, 93, 16, 5, 2.5, '#fff') + `<path d="M25 68V46L38 56 50 42 62 56 75 46V68Z" fill="${GOLD}" stroke="${GOLD}" stroke-width="4" stroke-linejoin="round"/>` + box(25, 62, 50, 7, 2, GOLD2) + box(47, 52, 6, 6, 2, '#e2384d');
    if (r === 11) o += `<path d="M27 74V66Q30 57 50 57T73 66V74Q62 64 50 64T27 74Z" fill="${hair}"/>` + box(31, 55, 38, 6, 3, GOLD) + box(35, 48, 7, 9, 2, GOLD) + box(45, 43, 10, 14, 3, GOLD) + box(58, 48, 7, 9, 2, GOLD) + box(48, 47, 4, 5, 2, '#e2384d') + box(43, 93, 14, 5, 2.5, '#d8384d') + box(40, 114, 20, 6, 3, GOLD);
    if (r === 10) o += box(26, 60, 48, 9, 3, hair) + `<path d="M22 66V58Q22 48 34 47L72 44Q79 44 79 52V66Z" fill="${c}"/>` + box(20, 61, 60, 7, 3, GOLD2) + `<path d="M66 52Q70 38 84 40 82 52 70 58Z" fill="${GOLD}"/>` + box(43, 93, 14, 4.5, 2, '#7a3a2a') + box(46, 110, 8, 24, 2, GOLD);
    return o;
  }
  // where the signs go on a big card
  const L = 26, C = 50, Q = 74, PIPS = { 2: [[C, 60], [C, 112]], 3: [[C, 54], [C, 86], [C, 118]], 4: [[L, 60], [Q, 60], [L, 112], [Q, 112]], 5: [[L, 58], [Q, 58], [C, 86], [L, 114], [Q, 114]], 6: [[L, 54], [Q, 54], [L, 86], [Q, 86], [L, 118], [Q, 118]],
    7: [[L, 54], [Q, 54], [C, 70], [L, 86], [Q, 86], [L, 118], [Q, 118]], 8: [[L, 54], [Q, 54], [C, 70], [L, 86], [Q, 86], [C, 102], [L, 118], [Q, 118]], 9: [[L, 51], [Q, 51], [L, 74], [Q, 74], [C, 86], [L, 98], [Q, 98], [L, 121], [Q, 121]], 10: [[L, 51], [Q, 51], [C, 62], [L, 74], [Q, 74], [L, 98], [Q, 98], [C, 110], [L, 121], [Q, 121]] };
  const blank = '<rect class="ce" width="100" height="140" rx="13"/><rect class="cf" x="1" y="1" width="98" height="132" rx="12"/>';

  // how: 'clear' one big sign (small screens) · 'classic' all the signs · 'num' very big number (games where the suit doesn't matter) · 'big' for the "big cards" switch
  function face(f, how = 'clear') {
    const r = f % 13, s = f / 13 | 0, c = `var(--s${s})`, t = RANK[r], ten = r === 9; let o = blank;
    if (how === 'num') return o + text(t, 50, 60, 60, c, `text-anchor="middle"${ten ? ' letter-spacing="-5"' : ''}`) + suit(s, 50, 98, 50);
    if (how === 'big') return o + text(t, ten ? 3 : 7, 54, ten ? 54 : 62, c, ten ? 'letter-spacing="-6"' : '') + suit(s, 78, 32, ten ? 32 : 40) + suit(s, 50, 98, 62);
    const small = how === 'clear';
    o += small ? text(t, ten ? 5 : 8, 43, ten ? 44 : 47, c, ten ? 'letter-spacing="-4"' : '') + suit(s, 76, 27, 33) : text(t, 9, 34, 34, c, ten ? 'letter-spacing="-3"' : '') + suit(s, ten ? 62 : 49, 22, 25);
    if (r > 9) return o + person(r, s);
    if (!r) return o + suit(s, 50, 89, 80) + suit(s, 50, s === 1 ? 86 : 90, 30, 'var(--card)');
    return o + (small ? suit(s, 50, 91, 64) : PIPS[r + 1].map(([x, y]) => suit(s, x, y, r > 7 ? 21 : 25)).join(''));
  }

  // ✏️ EDIT: card backs: [name, outer color, inner color, sign color, wins you need (0 = open from the start), picture]
  const grid = (cols, rows, fn) => { let o = ''; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) o += fn(x, y); return o; };
  const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
  const line = (d, w) => `<path d="${d}" fill="none" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" class="ln"/>`;
  const BACKS = {
    blocks: ['Blocks', '#1557ff', '#0f3fc4', '#6f9bff', 0, () => grid(4, 6, (x, y) => (x + y) % 2 ? box(16 + x * 17.5, 14 + y * 18.2, 15, 15.6, 4, 'currentColor') : '')],
    waves: ['Waves', '#0f8f86', '#0a6b66', '#6fded2', 0, () => [0, 1, 2, 3, 4].map(i => line(`M16 ${28 + i * 20}q8.5-11 17 0t17 0 17 0 17 0`, 6)).join('')],
    zigzag: ['Zigzag', '#e0483e', '#a92e2b', '#ffb199', 0, () => [0, 1, 2, 3, 4].map(i => line(`M17 ${32 + i * 19}l11-11 11 11 11-11 11 11 11-11 11 11`, 6)).join('')],
    snow: ['Snow', '#5b8def', '#2f5fc0', '#e6f0ff', 0, () => [[50, 67, 24], [27, 30, 10], [74, 32, 9], [28, 106, 9], [73, 104, 11]].map(([x, y, r]) => line(`M${x} ${y - r}V${y + r}M${x - r * .87} ${y - r / 2}L${x + r * .87} ${y + r / 2}M${x - r * .87} ${y + r / 2}L${x + r * .87} ${y - r / 2}`, r / 4)).join('')],
    cat: ['Cat', '#7a4fd8', '#5733a6', '#ffcf8a', 3, () => `<path d="M24 82V44l15 12H61L76 44V82a13 13 0 0 1-13 13H37A13 13 0 0 1 24 82Z"/>` + box(36, 66, 7, 11, 3, INK) + box(57, 66, 7, 11, 3, INK) + box(46, 80, 8, 6, 3, '#e2384d')],
    leaves: ['Leaves', '#2f9e52', '#1d6f39', '#b5ec8f', 7, () => [[34, 40, -30], [66, 52, 30], [34, 74, -30], [66, 86, 30], [36, 106, -30]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0-17Q15 0 0 17-15 0 0-17Z"/>`).join('')],
    fish: ['Fish', '#0e6fb8', '#0a4f86', '#ffb547', 12, () => [[52, 38, 1], [46, 68, -1], [54, 98, 1]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k} 1)"><path d="M-14 0Q0-15 18 0 0 15-14 0ZM-10 0-26-11V11Z"/>${box(7, -4, 4, 5, 2, INK)}</g>`).join('')],
    night: ['Night', '#27335c', '#141c38', '#ffe08a', 20, () => `<path d="M58 40A28 28 0 1 0 74 84 24 24 0 0 1 58 40Z"/>` + star(74, 34, 11) + star(28, 28, 8) + star(70, 108, 9) + star(28, 112, 6)],
    rainbow: ['Rainbow', '#ff7a59', '#fff4dc', '#ff7a59', 35, () => ['#e2384d', '#ff9a2e', '#ffd23f', '#38b26a', '#2f7bf6', '#8b5cf6'].map((c, i) => `<path d="M${15 + i * 5.6} 104V78A${35 - i * 5.6} ${35 - i * 5.6} 0 0 1 ${85 - i * 5.6} 78V104" fill="none" stroke="${c}" stroke-width="5.6"/>`).join('')],
    gold: ['Gold', '#ffc21a', '#d99a00', '#fff3c4', 60, () => `<path d="M24 86V48L37 61 50 42 63 61 76 48V86Z"/>` + box(24, 91, 52, 9, 3, 'currentColor') + star(30, 28, 8) + star(70, 28, 8) + star(50, 114, 9)],
  };
  function back(id) {
    const [, a, b, c, , draw] = BACKS[id] || BACKS.blocks;
    return `<rect width="100" height="140" rx="13" fill="color-mix(in srgb, ${a} 62%, #000)"/><rect x="1" y="1" width="98" height="132" rx="12" fill="#fff"/>` + box(5, 5, 90, 124, 9, a) + box(11, 11, 78, 112, 6, b) + `<g fill="${c}" color="${c}" class="bk" style="--ln:${c}">${draw()}</g>`;
  }
  const svg = (inner, cls = '') => `<svg viewBox="0 0 100 140" class="${cls}" aria-hidden="true" focusable="false">${inner}</svg>`;

  // the little pictures in the menu: a few real cards on a colored ground
  const at = (x, y, k, turn, inner) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k}) translate(-50 -70)">${inner}</g>`;
  const F = (s, r) => face(s * 13 + r - 1), mini = (x, y, c = '#fff') => `<rect x="${x}" y="${y}" width="15" height="20" rx="3" fill="#0003"/><rect x="${x}" y="${y}" width="15" height="18" rx="3" fill="${c}"/>`;
  const PICS = {
    klondike: () => at(45, 46, .5, 0, F(0, 13)) + at(80, 56, .5, 0, F(1, 12)) + at(115, 66, .5, 0, F(2, 11)),
    spider: () => [0, 1, 2, 3].map(i => at(80, 34 + i * 17, .52, 0, F(0, 9 - i))).join('') + [[-1, 0], [1, 0], [-1, 1], [1, 1], [-1, 2], [1, 2]].map(([k, i]) => `<path d="M${80 + k * 34} ${44 + i * 13}l${k * 13}-9 ${k * 9} 11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`).join(''),
    freecell: () => [0, 1, 2, 3].map(i => `<rect x="${18 + i * 32}" y="10" width="27" height="37" rx="5" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>`).join('') + at(31.5, 29, .26, 0, F(3, 5)) + at(62, 82, .42, -8, F(1, 10)) + at(98, 82, .42, 8, F(0, 9)),
    tripeaks: () => [[80, 14, 1], [36, 14, 1], [124, 14, 1]].map(([x]) => [0, 1, 2].map(r => Array.from({ length: r + 1 }, (_, i) => mini(x - 8 + (i - r / 2) * 16, 18 + r * 13, r < 2 ? '#cfe0ff' : '#fff')).join('')).join('')).join('') + at(80, 104, .4, 0, F(1, 7)),
    pyramid: () => [0, 1, 2, 3, 4].map(r => Array.from({ length: r + 1 }, (_, i) => mini(72 + (i - r / 2) * 19, 12 + r * 14, r === 4 && (i === 1 || i === 3) ? '#ffd76a' : '#fff')).join('')).join('') + `<text x="80" y="101" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">6 + 7 = 13</text>`,
    golf: () => at(60, 58, .52, -8, F(2, 4)) + at(98, 60, .52, 8, F(3, 5)) + `<path d="M136 92V22l-22 9 22 9" fill="#ffd23f" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`,
    yukon: () => at(50, 40, .46, 0, back('snow')) + at(50, 56, .46, 0, F(1, 13)) + at(50, 73, .46, 0, F(2, 4)) + at(108, 44, .46, 0, F(3, 9)) + at(108, 61, .46, 0, F(0, 8)),
    eights: () => at(52, 60, .54, -14, F(3, 8)) + at(80, 54, .54, 0, F(2, 8)) + at(108, 60, .54, 14, F(1, 8)),
    hearts: () => at(58, 58, .54, -10, F(0, 12)) + at(100, 58, .54, 10, F(1, 13)),
    battle: () => at(46, 58, .54, -8, F(1, 9)) + at(114, 58, .54, 8, F(0, 12)) + `<text x="80" y="64" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">vs</text>`,
    pairs: () => at(40, 54, .46, -6, back('blocks')) + at(82, 54, .46, 3, F(1, 7)) + at(122, 58, .46, 9, F(3, 7)),
    twentyone: () => at(62, 60, .56, -9, F(1, 1)) + at(98, 58, .56, 8, F(0, 13)),
  };
  const pic = id => `<svg viewBox="0 0 160 112" aria-hidden="true" focusable="false">${(PICS[id] || PICS.klondike)()}</svg>`;

  // the computer players: block heads with their own color and hat
  const BOTS = [['Pip', '#2f7bf6', '<path d="M50 22V8" stroke="#1b2236" stroke-width="5"/><circle cx="50" cy="8" r="6" fill="#ffd23f"/>'], ['Dot', '#e0579a', box(24, 13, 52, 10, 5, '#ffd23f')], ['Nib', '#1f9d63', '<path d="M26 24 50 4 74 24Z" fill="#ff9a2e"/>']];
  const bot = i => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${BOTS[i][2]}${box(14, 21, 72, 70, 17, `color-mix(in srgb, ${BOTS[i][1]} 65%, #000)`)}${box(14, 21, 72, 63, 17, BOTS[i][1])}${box(25, 36, 50, 30, 10, '#fff')}<g class="eyes">${box(35, 44, 9, 14, 4, INK)}${box(56, 44, 9, 14, 4, INK)}</g>${box(38, 72, 24, 6, 3, '#fff')}</svg>`;
  return { face, back, svg, suit, pic, bot, BACKS, BOTS };
})();
