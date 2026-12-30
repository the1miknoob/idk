/* Golfloat: all courses. ✏️ EDIT: draw a hole with two signs per square: what it is and how high it is (one step is a quarter of a square).
   . island around  , open sky  g ground  T tee  H hole  s sand  i ice  r tall grass  w water  y trampoline  m honey  # block  U R D L boost  8 6 2 4 belt (up right down left)
   ^ > v < slope that goes up that way  N E S W the same on ice  q e z c ground with a cut corner
   o: things with place x z and numbers, see phys.js: b bumper, p post, box, spin, mill, mov, gate, door + key, crate, fan, mag, jump, can(non), port(al), deck (bridge), loop, tube, hill
   n name, p par (found by the computer player, see bot.js), t a tip */
'use strict';
(function (root) {
const H = [
{ id: 'meadow', name: 'Green Hills', holes: [
  { n: 'The big bowl', p: 2, t: 'Pull back anywhere, then let go!', m: '..q0g0g0e0.. q0g0g0g0g0e0 g0g0g0g0g0g0 g0g0g0H0g0g0 g0g0g0g0g0g0 z0g0g0g0g0c0 ..z0T0g0c0..', o: 'hill 3.5 3.5 4.1 -1.1;cup 3.5 3.5;tee 3 6' },
  { n: 'Up the hill', p: 2, t: 'Uphill needs a longer pull.', m: 'g4H4g4 g4g4g4 ^2^2^2 ^0^0^0 g0g0g0 g0g0g0 g0T0g0' },
  { n: 'Sandy shortcut', p: 2, t: 'Sand is slow. Go through it, or around?', m: 'q0g0g0g0e0 g0g0H0g0g0 g0s0s0s0g0 g0s0s0s0g0 g0s0s0s0g0 g0g0g0g0g0 z0g0T0g0c0' },
  { n: 'Boing', p: 2, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'b 1.4 3.6;b 3.6 3.6;b 2.5 2.7' },
  { n: 'Round the corner', p: 3, t: 'Bounce off the walls to get around.', m: 'q0g0g0g0e0 g0g0g0g0g0 g0g0..g0g0 g0g0..g0H0 g0g0....... g0g0...... g0T0......' },
  { n: 'The little pond', p: 2, m: 'q0g0H0g0e0 g0g0g0g0g0 w0w0g0w0w0 w0w0g0w0w0 g0g0g0g0g0 z0g0T0g0c0' },
  { n: 'The old mill', p: 3, t: 'Wait until the door is free.', m: 'q0g0g0e0 g0H0g0g0 z0g0g0c0 ..g0g0.. ..g0g0.. ..g0g0.. ..g0g0.. ..g0T0..', o: 'mill 2 4.4 0 8' },
  { n: 'Loop the loop', p: 2, t: 'Full power! A loop needs speed.', m: 'q0g0e0 g0H0g0 g0g0g0 z0g0.. g0g0.. g0g0.. g0.... g0.... T0....', o: 'loop .5 5 0 1.05 1' },
  { n: 'Mind the gap', p: 3, t: 'Jump over the sky!', m: 'q0g0e0 g0H0g0 g0g0g0 g0g0g0 ,,,,,, ,,,,,, ^0^0^0 g0g0g0 g0g0g0 g0T0g0' }] },
{ id: 'beach', name: 'Sunny Shore', holes: [
  { n: 'Island hop', p: 2, m: 'w0g0g0g0w0 g0g0H0g0g0 g0g0g0g0g0 w0w0g0w0w0 w0w0g0w0w0 w0g0g0g0w0 w0g0T0g0w0' },
  { n: 'Crab crossing', p: 2, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'mov 2.5 2.6 .8 .5 3 0 4;mov 2.5 4.5 .8 .5 3 0 3 .5' },
  { n: 'Beach cannon', p: 2, t: 'Roll into the cannon.', m: 'q0g0g0g0e0 g0g0g0g0g0 g0g0H0g0g0 g0g0g0g0g0 w0w0w0w0w0 w0w0w0w0w0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'can 2.5 6.6 0 6.8 52' },
  { n: 'The waves', p: 3, m: 'q0g0e0 g0H0g0 g0g0g0 g0g0g0 g0g0g0 g0g0g0 g0g0g0 g0g0g0 g0T0g0', o: 'hill 1.5 6.2 1.5 .5;hill 1.5 3.6 1.5 .62' },
  { n: 'Moving sidewalk', p: 2, t: 'The belts carry your ball along.', m: 'q0g0H0g0e0 g0g0g0g0g0 60606060w0 g0g0g0g0w0 w040404040 w0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0' },
  { n: 'Over and under', p: 4, t: 'Over the bridge, then back under it.', m: 'q0g0g0g0g0e0 g0g0g0g0g0g0 ..v0v0..g0g0 ..v2v2..g0g0 g0g0g0g0g0g0 H0g0g0g0g0c0 ..^2^2...... ..^0^0...... ..g0T0......', o: 'deck 2 5 2 2 4;cup .6 5' },
  { n: 'Paddle wheel', p: 3, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 w0g0g0g0w0 w0g0g0g0w0 g0g0g0g0g0 z0g0T0g0c0', o: 'spin 2.5 3.8 1.25 4' },
  { n: 'Water slide', p: 2, m: 'q0g0e0w0w0 g0H0g0w0w0 g0g0g0w0w0 w0w0w0w0w0 w0w0g4g4g4 w0w0g4g4g4 w0w0g4T4g4', o: 'tube 3.5 4.3 0 2.7 1.5 270 .06' },
  { n: 'Speed boat', p: 3, t: 'Orange arrows make you fast.', m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 w0w0w0w0w0 w0w0w0w0w0 w0w0^0w0w0 g0g0U0g0g0 g0g0U0g0g0 z0g0T0g0c0' }] },
{ id: 'toy', name: 'Toy Works', holes: [
  { n: 'Pinball', p: 4, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'b 1.2 2.4;b 3.8 2.4;b 2.5 3.4;b 1.2 4.6;b 3.8 4.6;b 2.5 5.6 .26' },
  { n: 'Knock knock', p: 2, t: 'Hit the boxes hard and they break.', m: 'q0g0g0e0 g0H0g0g0 g0g0g0g0 g0g0g0g0 g0g0g0g0 g0g0g0g0 z0T0g0c0', o: 'crate .4 3.3;crate 1.1 3.3;crate 1.8 3.3;crate 2.5 3.3;crate 3.2 3.3;crate .75 3.95;crate 1.45 3.95;crate 2.15 3.95;crate 2.85 3.95;crate 3.6 3.95' },
  { n: 'Belt maze', p: 3, m: 'q0g0g0g0H0 80..20..80 80..20..80 80..20..80 80..20..80 g0g0z0g0c0 T0c0......' },
  { n: 'Key to the door', p: 5, t: 'Roll over the button. It opens the door.', m: 'q0g0H0g0e0 g0g0g0g0g0 ....g0.... g0g0g0g0.. g0g0g0g0e0 ..g0g0g0g0 ....T0..g0', o: 'door 2.5 2.5 1 .3 0;key 4.5 6.4 0' },
  { n: 'Merry go round', p: 2, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'spin 1.4 2.7 1 3;spin 3.6 4 1 -3;spin 1.4 5.3 1 4' },
  { n: 'Race track', p: 2, m: 'q0R0R0e0 U0g0g0D0 U0c0z0D0 U0....D0 g0....g0 T0....H0 ......g0' },
  { n: 'Spring board', p: 2, t: 'The spring throws you up.', m: 'q5g5g5e5 g5H5g5g5 g5g5g5g5 g0g0g0g0 g0g0g0g0 g0g0g0g0 z0T0g0c0', o: 'jump .5 4.2 7;jump 1.5 4.2 7;jump 2.5 4.2 7;jump 3.5 4.2 7' },
  { n: 'Pick a pipe', p: 2, t: 'Three pipes. Which one is best?', m: 'q0g0g0g0g0e0 g0H0g0g0g0g0 g0g0g0g0g0g0 ............ ............ g0g0g0g0g0g0 z0g0T0g0g0c0', o: 'tube 1 5.2 0 5 2.7 0 .05;tube 3 5.2 0 1.5 2.7 0 .1;tube 5 5.2 0 .6 .6 90 .05' },
  { n: 'Marble run', p: 4, m: '....q0g0e0 ....g0H0g0 ....z0g0g0 ......U0.. q4g4..g0.. g4g4g0g0.. T4g4v0.... z4g4v2....', o: 'loop 3.5 4.4 0 .95 -1;box 2.5 4.1 1 .2 .4' }] },
{ id: 'frost', name: 'Snow Top', holes: [
  { n: 'First ice', p: 2, t: 'Ice hardly slows you down. Go easy!', m: 'q0g0g0e0 g0H0g0g0 g0g0g0g0 i0i0i0i0 i0i0i0i0 i0i0i0i0 g0g0g0g0 z0T0g0c0' },
  { n: 'Penguin slide', p: 2, m: 'q0g0g0e0 g0H0g0g0 g0g0g0g0 S0S0S0S0 S2S2S2S2 S4S4S4S4 g6g6g6g6 z6T6g6c6', o: 'p 1 2.6;p 3 2.2' },
  { n: 'Slippery bend', p: 2, m: 'q0i0i0i0e0 i0i0i0i0i0 i0i0c0z0i0 i0i0....i0 i0i0....g0 g0g0....H0 g0T0....g0' },
  { n: 'Snow drift', p: 2, t: 'Deep snow is slow.', m: 'q0r0H0r0e0 r0r0g0r0r0 r0i0i0r0r0 r0i0r0r0r0 r0i0i0i0r0 r0r0r0i0r0 r0g0g0i0r0 z0g0T0g0c0' },
  { n: 'Ski jump', p: 4, m: 'q0g0g0e0 g0H0g0g0 g0g0g0g0 g0g0g0g0 ,,,,,,,, ,,,,,,,, ,,N0N0,, ,,i0i0,, ,,S0S0,, ,,S2S2,, g4g4g4g4 z4T4g4c4' },
  { n: 'Frozen lake', p: 3, m: 'q0g0g0g0e0 g0g0H0g0g0 i0i0i0i0i0 i0w0i0i0i0 i0i0i0w0i0 i0i0i0i0i0 g0g0g0g0g0 z0g0T0g0c0', o: 'mov 2.5 2.6 .7 .5 2.6 0 4;mov 2.5 5.5 .7 .5 2.6 0 4 .5' },
  { n: 'Half pipe', p: 2, m: '<0g0>0 <0H0>0 <0g0>0 <0i0>0 <0i0>0 <0i0>0 <0i0>0 <0g0>0 <0T0>0', o: 'p 1.5 3 .2;b 1.5 4.7 .22' },
  { n: 'Steep and icy', p: 2, m: 'q4g4g4e4 g4H4g4g4 g4g4g4g4 N2N2N2N2 N0N0N0N0 U0g0g0U0 g0g0g0g0 z0T0g0c0', o: 'box 2 3 1 .2 .4' },
  { n: 'To the summit', p: 5, m: 'q6g6g6g6e6 g6g6H6g6g6 g6g6g6g6c6 ^4........ g4g4<2g2e2 ........g2 ........^0 T0g0g0g0c0' }] },
{ id: 'ember', name: 'Ember Rock', holes: [
  { n: 'Hot feet', p: 4, m: 'q0g0H0g0e0 g0g0g0g0g0 g0g0w0w0w0 g0g0g0g0g0 w0w0w0g0g0 g0g0g0g0g0 z0g0T0g0c0' },
  { n: 'Side wind', p: 2, t: 'The fan blows you sideways. Aim against it.', m: 'q0g0H0g0e0 g0g0g0g0g0 w0g0g0g0w0 w0g0g0g0w0 w0g0g0g0w0 g0g0g0g0g0 z0g0T0g0c0', o: 'fan 1.1 3.5 1 3 6 3' },
  { n: 'Fire gates', p: 3, t: 'Gates go up and down. Pick your moment.', m: 'q0g0e0 g0H0g0 g0g0g0 g0g0g0 g0g0g0 g0g0g0 g0g0g0 g0g0g0 z0T0c0', o: 'gate 1.5 3 3 .3 4 .5;gate 1.5 5.2 3 .3 4 .5 .5' },
  { n: 'Two cannons', p: 2, m: 'q0g0g0g0e0 g0g0H0g0g0 z0g0g0g0c0 w0w0w0w0w0 w0w0w0w0w0 w0g0g0g0w0 w0g0g0g0w0 w0w0w0w0w0 w0w0w0w0w0 g0g0g0g0g0 z0g0T0g0c0', o: 'can 2.5 9.4 0 6.8 50;can 2.5 6 0 8.1 50;b 1.3 5.4 .25;b 3.7 5.4 .25' },
  { n: 'Magnet pass', p: 3, t: 'Red magnets pull your ball in.', m: 'q0g0H0g0e0 g0g0g0g0g0 w0g0g0g0g0 w0g0g0g0g0 g0g0g0g0w0 g0g0g0g0w0 g0g0g0g0g0 z0g0T0g0c0', o: 'mag .5 3 2.2 7;mag 4.5 5 2.2 7' },
  { n: 'Broken bridge', p: 4, m: 'q0g0e0 g0H0g0 g0g0g0 w0g0w0 w0w0w0 w0g0w0 w0^0w0 w0g0w0 g0g0g0 z0T0c0' },
  { n: 'Hop, hop, hop', p: 3, m: 'q0g0g0e0 g0H0g0g0 z0g0g0c0 w0w0w0w0 w0g0g0w0 w0g0g0w0 w0w0w0w0 w0g0g0w0 g0g0g0g0 z0T0g0c0', o: 'jump 1.5 7.4 5.4;jump 2.5 7.4 5.4;jump 1.5 4.6 5.4;jump 2.5 4.6 5.4' },
  { n: 'The forge', p: 3, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 #0g0g0g0#0 w0g0g0g0w0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'spin 2.5 2.8 1.1 3;crate 1.35 4.5;crate 2.15 4.5;crate 2.95 4.5;crate 3.65 4.5;gate 2.5 5.4 5 .3 3 .6' },
  { n: 'The volcano', p: 3, t: 'Shoot up into the crater.', m: '..q0g0g0g0g0e0.. q0g0g0g0g0g0g0e0 g0g0g0g0g0g0g0g0 g0g0g0H0g0g0g0g0 g0g0g0g0g0g0g0g0 g0g0g0g0g0g0g0g0 z0g0g0g0g0g0g0c0 ..z0g0T0g0g0c0.. ....z0g0g0c0....', o: 'cup 4 4;tee 4 8;hill 4 4 3 2.1;hill 4 4 1.25 -1.1' }] },
{ id: 'space', name: 'Star Dock', holes: [
  { n: 'Small step', g: .5, p: 3, t: 'Things are light here. You jump much farther.', m: 'q0g0g0e0 g0H0g0g0 g0g0g0g0 g0g0g0g0 ,,,,,,,, ,,,,,,,, ,,,,,,,, ^0^0^0^0 g0g0g0g0 z0T0g0c0' },
  { n: 'Blue in, orange out', g: .5, p: 3, t: 'Roll into a ring and come out of the other one.', m: 'q0g0e0,,,, g0H0g0,,,, z0g0g0,,,, ,,,,,,,,,, ,,,,,,,,,, ,,,,q0g0e0 ,,,,g0g0g0 ,,,,z0T0c0', o: 'port 3.5 5.5 0 2.4 2.4 330' },
  { n: 'Ring puzzle', g: .5, p: 4, m: 'q0H0e0,,q0g0e0 g0g0g0,,g0g0g0 z0g0c0,,z0g0c0 ,,,,,,,,,,,,,, q0g0e0,,q0g0e0 g0g0g0,,g0g0g0 z0T0c0,,z0g0c0', o: 'port .5 4.6 0 5.5 5.4 0;port 2.5 4.6 0 5.5 1.5 180;port 4.6 4.6 0 1.5 2.4 0;port 6.4 .8 0 .6 1.5 90' },
  { n: 'Planet pull', g: .6, p: 3, m: 'q0g0g0g0e0 g0g0g0g0H0 g0g0g0g0g0 g0g0g0,,,, g0g0g0,,,, g0g0g0g0,, z0T0g0g0,,', o: 'mag 3 3 2.6 10' },
  { n: 'Push away', g: .6, p: 3, t: 'Blue magnets push.', m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'mag 2.5 2.7 1.5 -10;mag 1 4.2 1.4 -9;mag 4 4.2 1.4 -9' },
  { n: 'Airlock', g: .6, p: 5, m: 'q0g0H0g0e0 z0g0g0g0c0 ....g0.... q0g0g0g0e0 g0g0g0g0g0 z0c0g0z0c0 ....T0....', o: 'door 2.5 2.4 1 .3 0;door 2.5 2.8 1 .3 1;key .5 4.5 0;key 4.5 4.5 1' },
  { n: 'Double loop', g: .6, p: 3, m: 'q0g0e0 g0H0g0 z0g0g0 ....g0 ..g0g0 ..g0g0 g0g0.. g0g0.. g0.... g0.... T0....', o: 'loop .5 7.4 0 1.1 1;loop 1.5 5.2 0 1.1 1' },
  { n: 'Asteroid belt', g: .5, p: 4, m: 'q0g0g0g0e0 g0g0H0g0g0 g0g0g0g0g0 ,,g0g0g0,, ,,g0g0g0,, g0g0g0g0g0 g0g0g0g0g0 z0g0T0g0c0', o: 'mov 2.5 2.4 .7 .7 2.8 0 3;mov 2.5 5.6 .7 .7 2.8 0 4 .3;spin 2.5 4 1.1 3' },
  { n: 'Grand finale', g: .7, p: 3, m: 'q2g2g2g2e2 g2g2H2g2g2 z2g2g2g2c2 .......... ..g0g0g0.. ..g0g0g0.. .......... ..g0g0.... ..g0g0.... ..g0...... ..g0...... ..T0......', o: 'loop 1.5 8.6 0 1.1 1;port 2.5 7.4 0 1.6 5.4 60;can 2.7 4.6 0 6.2 58;b 3.6 5.6 .24' }] }];
root.GFH = H; if (typeof module !== 'undefined') module.exports = H;
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
