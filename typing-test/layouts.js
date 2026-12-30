// ⌨ Keyboards: which letter sits on which key, which finger presses it, and which keyboard you have
(function (root) {
  'use strict';
  const CODES = ['Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal', 'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash', 'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote', 'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash'].map(r => r.split(' '));
  // Each keyboard: the four rows without Shift, then with Shift. alt: with the AltGr key. iso: the kind with a tall Enter and a key next to the left Shift
  const LAYOUTS = {
    qwerty: { name: 'QWERTY', rows: ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'], shift: ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?'] },
    qwertz: { name: 'QWERTZ', iso: '<>', rows: ['^1234567890ß´', 'qwertzuiopü+#', 'asdfghjklöä', 'yxcvbnm,.-'], shift: ['°!"§$%&/()=?`', "QWERTZUIOPÜ*'", 'ASDFGHJKLÖÄ', 'YXCVBNM;:_'], alt: { Digit7: '{', Digit8: '[', Digit9: ']', Digit0: '}', Minus: '\\', KeyQ: '@', KeyE: '€', BracketRight: '~', IntlBackslash: '|' } },
    azerty: { name: 'AZERTY', iso: '<>', rows: ['²&é"\'(-è_çà)=', 'azertyuiop^$*', 'qsdfghjklmù', 'wxcvbn,;:!'], shift: ['³1234567890°+', 'AZERTYUIOP¨£µ', 'QSDFGHJKLM%', 'WXCVBN?./§'], alt: { Digit2: '~', Digit3: '#', Digit4: '{', Digit5: '[', Digit6: '|', Digit7: '`', Digit8: '\\', Digit0: '@', Minus: ']', Equal: '}', KeyE: '€' } },
    dvorak: { name: 'Dvorak', rows: ['`1234567890[]', "',.pyfgcrl/=\\", 'aoeuidhtns-', ';qjkxbmwvz'], shift: ['~!@#$%^&*(){}', '"<>PYFGCRL?+|', 'AOEUIDHTNS_', ':QJKXBMWVZ'] },
    colemak: { name: 'Colemak', rows: ['`1234567890-=', 'qwfpgjluy;[]\\', "arstdhneio'", 'zxcvbkm,./'], shift: ['~!@#$%^&*()_+', 'QWFPGJLUY:{}|', 'ARSTDHNEIO"', 'ZXCVBKM<>?'] },
  };
  // Fingers: 0 left little finger … 3 left pointer, 4 right pointer … 7 right little finger, 8 thumb
  const FINGERS = ['left little finger', 'left ring finger', 'left middle finger', 'left pointer finger', 'right pointer finger', 'right middle finger', 'right ring finger', 'right little finger', 'thumb'];
  const BY = [[0, 0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7], [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7, 7], [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7], [0, 1, 2, 3, 3, 4, 4, 5, 6, 7]];
  const HOME = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
  const FINGER = { IntlBackslash: 0, Space: 8 }; CODES.forEach((r, y) => r.forEach((c, x) => FINGER[c] = BY[y][x]));

  // Where the keys are (in key widths): { code, x, y, w, h, label }
  function shape(iso) {
    const out = [], put = (code, x, y, w = 1, label = '', h = 1) => out.push({ code, x, y, w, h, label });
    CODES[0].forEach((c, i) => put(c, i, 0)); put('Backspace', 13, 0, 2, '←');
    put('Tab', 0, 1, 1.5, 'Tab'); CODES[1].forEach((c, i) => { if (c !== 'Backslash') put(c, 1.5 + i, 1); }); if (!iso) put('Backslash', 13.5, 1, 1.5);
    put('CapsLock', 0, 2, 1.75, 'Caps'); CODES[2].forEach((c, i) => put(c, 1.75 + i, 2)); if (iso) { put('Backslash', 12.75, 2); put('Enter', 13.75, 1, 1.25, 'Enter', 2); } else put('Enter', 12.75, 2, 2.25, 'Enter');
    if (iso) { put('ShiftLeft', 0, 3, 1.25, 'Shift'); put('IntlBackslash', 1.25, 3); } else put('ShiftLeft', 0, 3, 2.25, 'Shift');
    CODES[3].forEach((c, i) => put(c, 2.25 + i, 3)); put('ShiftRight', 12.25, 3, 2.75, 'Shift');
    put('Space', 3.75, 4, 6.25, ''); if (iso) put('AltRight', 10, 4, 1.5, 'AltGr');
    return out;
  }

  // One keyboard, ready to use. mine: what your own keyboard said { code: [without Shift, with Shift] } (Spanish ñ, Italian ò … find their place this way)
  function board(id, mine = {}) {
    const L = LAYOUTS[id] || LAYOUTS.qwerty, keys = {}, where = {};
    CODES.forEach((r, y) => r.forEach((c, x) => keys[c] = [[...L.rows[y]][x] || '', [...L.shift[y]][x] || '']));
    if (L.iso) keys.IntlBackslash = [...L.iso];
    for (const c in mine) if (keys[c] && Array.isArray(mine[c])) keys[c] = [mine[c][0] || keys[c][0], mine[c][1] || (mine[c][0] ? '' : keys[c][1])];
    for (const c in L.alt || {}) where[L.alt[c]] = { code: c, alt: true, finger: FINGER[c] };
    for (const c in keys) if (keys[c][1]) where[keys[c][1]] = { code: c, shift: FINGER[c] < 4 ? 'ShiftRight' : 'ShiftLeft', finger: FINGER[c] };
    for (const c in keys) if (keys[c][0]) where[keys[c][0]] = { code: c, finger: FINGER[c] };
    where[' '] = { code: 'Space', finger: 8 }; where['\n'] = { code: 'Enter', finger: 7 };
    return { id: LAYOUTS[id] ? id : 'qwerty', name: L.name, keys, where, shape: shape(!!L.iso), char: code => (keys[code] || [''])[0] };
  }

  // Which keyboard is it? seen: { code: letter } from what was typed. Only letters decide; one that doesn't fit weighs more than one that does
  function detect(seen, now = 'qwerty') {
    let best = now, top = -1e9;
    for (const id of [now, ...Object.keys(LAYOUTS).filter(x => x !== now)]) {
      const b = board(id).keys; let s = 0;
      for (const c in seen) { if (!b[c] || !/^(Key|Semi|Quote|Comma|Period|Slash)/.test(c)) continue; if (b[c][0] === seen[c]) s++; else if (/[a-z]/.test(seen[c]) || /[a-z]/.test(b[c][0])) s -= 3; }
      if (s > top) { top = s; best = id; }
    }
    return best;
  }
  const API = { CODES, LAYOUTS, FINGERS, FINGER, HOME, board, detect, shape };
  if (typeof module !== 'undefined') module.exports = API; else root.TypeLayouts = API;
})(typeof self !== 'undefined' ? self : this);
