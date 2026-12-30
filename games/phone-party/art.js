'use strict';
// All the pictures: the faces of the players and one picture for every game. Drawn as SVG, all in blocks.
const Art = (() => {
  const INK = '#14182b';
  // ✏️ EDIT: the twelve faces: color, name of the color, what they wear
  const LOOKS = [['#ff7f74', 'red', 'cap'], ['#ffa24a', 'orange', 'fox'], ['#ffd43b', 'yellow', 'star'], ['#b4e34f', 'lime', 'sprout'], ['#55d37f', 'green', 'frog'], ['#3dd8c2', 'teal', 'phones'],
    ['#62c8ff', 'sky blue', 'cloud'], ['#8cacff', 'blue', 'glasses'], ['#bd9dff', 'purple', 'wizard'], ['#ff96d1', 'pink', 'bow'], ['#deb78e', 'sand', 'bear'], ['#bcc7da', 'silver', 'robot']];
  const mix = (hex, to, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - f) + parseInt(to.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const R = (x, y, w, h, r, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
  const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const P = (d, f = 'none', s = '', w = 5) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`;
  const G = (x, y, s, inner, rot = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${rot})">${inner}</g>`;
  const T = (x, y, size, text, f = INK, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" font-family="Rubik, sans-serif" text-anchor="${anchor}" fill="${f}">${text}</text>`;
  const wear = {
    cap: c => P('M18 22Q22-8 50-8Q78-8 82 22Z', mix(c, INK, .55)) + R(58, 14, 42, 9, 4.5, mix(c, INK, .7)),
    fox: c => P('M12 26L14-10L40 14Z M88 26L86-10L60 14Z', mix(c, INK, .28)) + P('M19 14L20 0L31 11Z M81 14L80 0L69 11Z', '#fff3e0'),
    star: () => P('M50-20L56-7L70-5L60 5L62 19L50 12L38 19L40 5L30-5L44-7Z', '#fff7d1', '#b98900', 3),
    sprout: c => P('M50 14Q50 2 50-4', 'none', '#3f7d1c', 5) + P('M50-2Q32-4 30-20Q48-20 50-2Q54-18 72-18Q70-2 50-2Z', '#5fae2e'),
    frog: c => [26, 74].map(x => C(x, 10, 16, c) + C(x, 9, 9, '#fff') + C(x, 9, 4.5, INK)).join(''),
    phones: () => P('M10 50V34Q10-8 50-8Q90-8 90 34V50', 'none', INK, 7) + R(1, 38, 17, 28, 8, '#ff5d73') + R(82, 38, 17, 28, 8, '#ff5d73'),
    cloud: () => R(14, 12, 70, 14, 7, '#9db4d3') + C(26, 10, 13, '#eaf3ff') + C(46, 0, 17, '#eaf3ff') + C(68, 6, 15, '#eaf3ff') + R(14, 8, 70, 14, 7, '#eaf3ff'),
    glasses: () => R(16, 32, 30, 30, 10, '#ffffffb8', `stroke="${INK}" stroke-width="5"`) + R(54, 32, 30, 30, 10, '#ffffffb8', `stroke="${INK}" stroke-width="5"`) + P('M46 44H54', 'none', INK, 5),
    wizard: () => P('M20 18L56-22L80 18Z', '#4b2f9e') + R(10, 13, 80, 9, 4.5, '#38207f') + P('M48-1L50 4L55 4L51 8L53 13L48 10L43 13L45 8L41 4L46 4Z', '#ffd43b'),
    bow: () => P('M50 6L24-8V20Z M50 6L76-8V20Z', '#d6246e') + C(50, 6, 8, '#a51453'),
    bear: c => [20, 80].map(x => C(x, 12, 15, mix(c, INK, .35)) + C(x, 12, 7.5, mix(c, '#ffffff', .45))).join(''),
    robot: () => P('M50 14V-8', 'none', '#5a6480', 5) + C(50, -12, 8, '#ff5d73') + R(0, 38, 9, 24, 4, '#5a6480') + R(91, 38, 9, 24, 4, '#5a6480')
  };
  const dot = (x, y, rx = 5, ry = 7) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/>`, line = (d, w = 5) => P(d, 'none', INK, w);
  const moods = {
    happy: () => dot(34, 47) + dot(66, 47) + line('M34 64Q50 78 66 64'),
    laugh: () => line('M26 50Q34 38 42 50') + line('M58 50Q66 38 74 50') + P('M30 60H70Q68 84 50 84Q32 84 30 60Z', INK) + P('M40 77Q50 70 60 77Q56 83 50 83Q44 83 40 77Z', '#ff7f8f'),
    sly: () => line('M25 41H43') + line('M57 41H75') + dot(37, 48, 5, 6) + dot(69, 48, 5, 6) + line('M36 68Q56 74 66 60'),
    wow: () => C(34, 45, 11, '#fff') + C(66, 45, 11, '#fff') + C(34, 45, 5, INK) + C(66, 45, 5, INK) + `<ellipse cx="50" cy="72" rx="8" ry="10" fill="${INK}"/>`,
    sleep: () => line('M26 48Q34 55 42 48') + line('M58 48Q66 55 74 48') + line('M44 68Q50 72 56 68'),
    think: () => dot(37, 42) + dot(69, 42) + line('M38 68H60'),
    wet: () => line('M27 42L41 48L27 54') + line('M73 42L59 48L73 54') + line('M32 70Q38 63 44 70T56 70T68 70'),
    sad: () => dot(34, 49) + dot(66, 49) + line('M36 72Q50 60 64 72')
  };
  const mask = P('M10 40Q30 28 50 42Q70 28 90 40Q88 62 68 60Q56 58 50 50Q44 58 32 60Q12 62 10 40Z', '#39415c') + C(34, 48, 7, '#fff') + C(66, 48, 7, '#fff') + C(35, 48, 4, INK) + C(65, 48, 4, INK) + `<ellipse cx="50" cy="60" rx="6" ry="4.5" fill="${INK}"/>` + line('M38 70Q50 79 62 70', 4);
  // One face, 100 wide. look = 0 to 11, mood = a name from above
  function inner(look, mood = 'happy', bare = false) {
    const [c, , w] = LOOKS[look % 12], glasses = w === 'glasses';
    return R(8, 20, 84, 78, 25, mix(c, INK, .32)) + R(8, 12, 84, 78, 25, c) + (bare || glasses ? '' : wear[w](c)) + (glasses && !bare ? wear.glasses(c) : '') + (mood === 'thief' ? mask : (moods[mood] || moods.happy)());
  }
  const face = (look, mood, bare) => `<svg viewBox="0 -24 100 124" aria-hidden="true" focusable="false">${inner(look, mood, bare)}</svg>`;
  const F = (look, mood, x, y, s, rot = 0) => G(x, y, s, inner(look, mood), rot);
  const phone = (x, y, w, h, inside, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${R(-w / 2, -h / 2 + 4, w, h, 9, '#0b0e1a')}${R(-w / 2, -h / 2, w, h, 9, '#2b3350')}${R(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 5, '#fff')}${inside}</g>`;
  const say = (x, y, w, h, tail, inside) => P(`M${x + w * .3} ${y + h - 2}L${x + tail} ${y + h + 13}L${x + w * .62} ${y + h - 2}Z`, '#fff') + R(x, y, w, h, 12, '#fff') + inside;
  const banana = (x, y, s = 1) => G(x, y, s, P('M-14-8Q-10 12 12 12Q18 10 16 6Q-2 6-8-11Z', '#ffc91f', '#8a6400', 2.5));
  const clock = (x, y, r, text) => C(x, y + 4, r, '#0b0e1a55') + R(x - 5, y - r - 9, 10, 10, 3, '#fff') + C(x, y, r, '#fff') + C(x, y, r - 5, '#ffe08a') + T(x, y + r * .36, r, text);
  const drop = (x, y, s, f = '#4db8ff') => G(x, y, s, P('M0-14Q11 0 11 7A11 11 0 0 1-11 7Q-11 0 0-14Z', f));
  // One picture for every game (240 × 150)
  const pics = {
    odd: ['#6d5bd0', () => [[14, 0], [76, 4], [186, 8]].map(([x, l]) => say(x - 2, 14, 44, 38, 22, banana(x + 19, 32, .85)) + F(l, 'happy', x - 5, 82, .52)).join('') + say(128, 6, 48, 46, 22, T(152, 42, 36, '?', '#d6246e')) + F(1, 'sly', 126, 78, .58)],
    chain: ['#e8597a', () => { const card = (x, r, s) => `<g transform="translate(${x} 58) rotate(${r})">${R(-33, -34, 66, 76, 8, '#0002')}${R(-33, -38, 66, 76, 8, '#fff')}${s}</g>`; return card(42, -5, P('M-16 8V-12L-8-4H8L16-12V8Q14 20 0 20Q-14 20-16 8Z', 'none', '#2b6be0', 4) + C(-7, 4, 2.5, INK) + C(7, 4, 2.5, INK) + P('M-4 11H4', 'none', '#2b6be0', 3)) + card(120, 3, T(0, -7, 13, 'a potato') + T(0, 10, 12, 'with ears?')) + card(198, -3, P('M-20 4Q-20-14 0-14Q22-14 20 6Q18 24-2 22Q-20 20-20 4Z', '#d9a066', '#7a4a1c', 3.5) + P('M-14-10L-18-24L-6-14 M10-13L18-25L18-7', '#d9a066', '#7a4a1c', 3.5) + P('M-8 8H8', 'none', '#7a4a1c', 3)) + [81, 159].map(x => P(`M${x - 5} 50L${x + 4} 58L${x - 5} 66`, 'none', '#fff', 5)).join('') + F(5, 'laugh', 32, 108, .4) + F(9, 'laugh', 100, 104, .4) + F(3, 'laugh', 168, 108, .4); }],
    act: ['#17a673', () => P('M74 92Q46 76 40 52 M146 92Q176 76 182 52', 'none', LOOKS[2][0], 11) + P('M32 60L40 46L50 58 M174 58L182 46L192 60', 'none', LOOKS[2][0], 8) + F(2, 'wow', 72, 50, .78) + P('M104 100L111 109L118 100Z', '#ff8a1f') + say(8, 10, 50, 28, 30, T(33, 31, 19, 'Bird?')) + F(0, 'think', 0, 96, .5) + say(184, 8, 50, 28, 12, T(209, 29, 18, 'Hen!')) + F(7, 'laugh', 192, 96, .5)],
    forehead: ['#f08c1a', () => F(6, 'laugh', 76, 62, .86) + phone(119, 50, 96, 48, T(0, 9, 25, 'CAT')) + say(6, 16, 56, 30, 34, T(34, 37, 18, 'Meow!')) + F(4, 'laugh', 4, 92, .52) + F(8, 'laugh', 186, 92, .52)],
    splash: ['#2f7de1', () => drop(28, 40, 1, '#bfe4ff') + drop(210, 34, 1.2, '#bfe4ff') + drop(196, 104, .8, '#bfe4ff') + drop(48, 112, .7, '#bfe4ff') + F(9, 'wow', 80, 78, .72) + P('M118 6L110-2H126Z', '#e0316e') + `<ellipse cx="118" cy="44" rx="42" ry="39" fill="#e0316e"/><ellipse cx="116" cy="42" rx="40" ry="36" fill="#ff5c93"/>` + P('M92 30Q98 16 112 14', 'none', '#ffd3e2', 7) + line('M104 44Q108 39 112 44 M124 44Q128 39 132 44', 4) + line('M110 56Q118 63 126 56', 4)],
    line: ['#c98a12', () => R(54, 18, 132, 100, 8, '#0002') + R(54, 12, 132, 100, 8, '#fff') + P('M78 62Q100 32 140 50', 'none', LOOKS[0][0], 6) + P('M78 62Q100 92 140 74', 'none', '#2b8fe0', 6) + P('M140 50L164 38V86L140 74', 'none', '#22a35a', 6) + C(96, 58, 4, INK) + P('M112 52Q120 62 112 72', 'none', '#8f5bf0', 6) + F(0, 'happy', 6, 96, .44) + F(7, 'think', 66, 104, .4) + F(4, 'happy', 130, 104, .4) + F(8, 'sly', 188, 96, .44)],
    night: ['#232a55', () => C(200, 34, 22, '#ffe9a8') + C(190, 28, 19, '#232a55') + [[30, 24], [70, 14], [130, 22], [160, 50], [18, 62]].map(([x, y]) => C(x, y, 2.5, '#ffe9a8')).join('') + R(0, 122, 240, 30, 0, '#171c3d') + F(11, 'thief', 66, 50, .8) + R(146, 70, 56, 58, 12, '#e9f3ff', 'opacity=".9"') + R(142, 62, 64, 14, 6, '#e0316e') + [[160, 114], [182, 116], [170, 98], [190, 98]].map(([x, y]) => C(x, y, 10.5, '#d9934a') + C(x - 3, y - 2, 2, '#5a3210') + C(x + 4, y + 3, 2, '#5a3210')).join('')],
    likely: ['#d9477f', () => { const hand = (x, y, r, l) => G(x, y, 1, R(-46, -11, 40, 26, 11, mix(LOOKS[l][0], INK, .3)) + R(-46, -15, 40, 26, 11, LOOKS[l][0]) + R(-14, -13, 36, 12, 6, LOOKS[l][0]), r); return F(5, 'wow', 80, 52, .8) + P('M96 46L92 20L108 32L120 14L132 32L148 20L144 46Z', '#ffd43b', '#b98900', 3) + hand(48, 60, 14, 0) + hand(192, 60, 166, 2) + hand(52, 118, -14, 8) + hand(188, 118, 194, 6); }],
    duel: ['#0f9a8f', () => phone(120, 75, 190, 112, R(-90, -51, 90, 102, 5, LOOKS[1][0]) + R(0, -51, 90, 102, 5, LOOKS[7][0]) + C(0, 0, 26, '#fff') + P('M4-17L-10 3H0L-4 17L10-3H0Z', '#f5a800')) + [[52, 100, 1, 20], [188, 100, 7, -20]].map(([x, y, l, r]) => G(x, y, 1, R(-14, -20, 28, 74, 14, '#f2c29b', 'stroke="#a8693c" stroke-width="3"') + R(-8, -14, 16, 15, 7, '#ffe6d3'), r)).join('')],
    rather: ['#7a4fd6', () => F(3, 'think', 82, 58, .76) + R(8, 24, 68, 84, 14, '#0003') + R(8, 18, 68, 84, 14, '#ffe3ef') + P('M30 58L42 90L54 58Z', '#d99a55') + C(42, 48, 17, '#ff8fb8') + C(36, 42, 4, '#fff') + R(164, 24, 68, 84, 14, '#0003') + R(164, 18, 68, 84, 14, '#fff3c9') + P('M176 40Q198 28 220 40L198 88Z', '#ffc94d', '#c9772b', 5) + C(192, 48, 5, '#e2473b') + C(205, 50, 5, '#e2473b') + C(198, 66, 5, '#e2473b') + T(120, 42, 26, 'or', '#fff')],
    three: ['#e2553d', () => T(62, 112, 116, '3', '#fff') + clock(182, 44, 30, '7') + F(2, 'laugh', 112, 66, .72) + [[196, 92], [196, 112], [196, 132]].map(([x, y], i) => R(x, y - 7, 34, 11, 5, i < 2 ? '#fff' : '#ffffff66')).join('')],
    sync: ['#1f9bcf', () => say(12, 14, 92, 38, 44, T(58, 41, 24, 'Pizza!')) + say(136, 14, 92, 38, 48, T(182, 41, 24, 'Pizza!')) + F(4, 'laugh', 26, 70, .72) + F(4, 'laugh', 142, 70, .72) + R(110, 100, 20, 7, 3.5, '#fff') + R(110, 114, 20, 7, 3.5, '#fff')],
    dare: ['#b8389e', () => F(0, 'wow', 98, 2, .44) + F(2, 'happy', 18, 52, .46) + F(6, 'laugh', 178, 52, .46) + F(8, 'happy', 98, 104, .44) + C(120, 80, 27, '#ffffff33') + G(120, 80, 1, P('M-8 30L-8-10H-17L0-34L17-10H8V30Z', '#ffd43b', '#8a6400', 3), 62)],
    lie: ['#3a7d44', () => [[20, '1', '✓', '#17884a'], [90, '2', '✕', '#d02f3f'], [160, '3', '✓', '#17884a']].map(([x, n, m, c], i) => R(x, 22 + (i % 2) * 6, 60, 58, 10, '#0002') + R(x, 16 + (i % 2) * 6, 60, 58, 10, '#fff') + (m === '✓' ? P(`M${x + 18} 46L${x + 27} 56L${x + 44} 34`, 'none', c, 7) : P(`M${x + 20} 40L${x + 40} 60M${x + 40} 40L${x + 20} 60`, 'none', c, 7))).join('') + F(1, 'sly', 86, 86, .64) + P('M118 122H164', 'none', mix(LOOKS[1][0], INK, .2), 9)],
    hands: ['#ee7b22', () => [[10, 0, 'laugh', 1], [86, 5, 'sleep', 0], [162, 9, 'laugh', 1]].map(([x, l, m, up]) => (up ? P(`M${x + 8} 104Q${x - 2} 70 ${x + 6} 40 M${x + 60} 104Q${x + 72} 70 ${x + 62} 40`, 'none', LOOKS[l][0], 12) + C(x + 6, 36, 10, LOOKS[l][0]) + C(x + 62, 36, 10, LOOKS[l][0]) : '') + F(l, m, x, 66, .68)).join('')],
    facts: ['#2c6e9e', () => P('M40 122Q30 122 32 112L38 80Q40 68 50 72Q58 76 54 88L52 100H168Q178 122 158 122Z', '#e8c07a') + C(112, 78, 38, '#a55c2a') + C(112, 78, 28, '#c97b3d') + C(112, 78, 17, '#a55c2a') + C(112, 78, 7, '#c97b3d') + P('M42 74L34 54M50 74L52 52', 'none', '#e8c07a', 5) + C(34, 52, 5, INK) + C(52, 50, 5, INK) + R(32, 98, 20, 10, 3, '#fff') + P('M39 98V108M45 98V108', 'none', INK, 2) + say(154, 14, 74, 42, 6, T(191, 44, 26, 'Hm?'))],
    who: ['#475069', () => [[52, 48, 2], [120, 100, 5], [188, 50, 9]].map(([x, y, l], i) => C(x, y, 34, LOOKS[l][0] + '55') + C(x, y, 24, LOOKS[l][0]) + (i === 1 ? P(`M${x - 13} ${y + 8}L${x - 17} ${y - 10}L${x - 7} ${y - 3}L${x} ${y - 15}L${x + 7} ${y - 3}L${x + 17} ${y - 10}L${x + 13} ${y + 8}Z`, '#fff') : '')).join('')]
  };
  const pic = id => { const [bg, draw] = pics[id]; return `<svg viewBox="0 0 240 150" aria-hidden="true" focusable="false">${R(0, 0, 240, 150, 0, bg)}${draw()}</svg>`; };
  // Small signs for the finger duel, 100 × 100
  const signs = { star: P('M50 8L62 37L93 39L69 59L77 90L50 73L23 90L31 59L7 39L38 37Z', '#ffd43b'), heart: P('M50 88Q8 58 12 34Q18 10 38 16Q47 19 50 30Q53 19 62 16Q82 10 88 34Q92 58 50 88Z', '#ff5d73'), moon: P('M62 10A42 42 0 1 0 88 68A34 34 0 0 1 62 10Z', '#bd9dff'), drop: P('M50 6Q82 46 82 62A32 32 0 0 1 18 62Q18 46 50 6Z', '#4db8ff'), bolt: P('M60 6L20 56H46L38 94L80 42H54Z', '#ffa24a'), leaf: P('M14 86Q10 20 86 14Q90 84 24 78Q40 50 62 38Q34 48 14 86Z', '#55d37f') };
  const sign = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${signs[id]}</svg>`;
  return { LOOKS, face, pic, sign, mix, INK, bg: id => pics[id][0], ids: Object.keys(pics) };
})();
