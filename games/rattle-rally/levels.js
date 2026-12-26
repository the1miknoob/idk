'use strict';
// Rattle Rally, part 6: the tracks of the world map, in short form (see track.js for the letters).
// ✏️ EDIT: change a track, add one, or give it another name. car: you drive this one here, win: the car you get for finishing.
// (After a change, the gold time and the robot's ghost in gold.js don't fit any more: delete its line there, then a guess is used.)
(R => {
  const L = (id, n, t, o = {}) => ({ id, n, w: 'abcdef'.indexOf(id[0]), t, ...o });
  R.LEVELS = [
    L('a1', 'First drive', 'f12 ?0 f4 h14,1 *4 f7 h16,1.8 f5 w24,.5,3 *5 f8 u12,3 f8 *4 d14,3 f8 h14,1.4 f6 |'),
    L('a2', 'Little hops', 'f16 h12,1.4 f4 ?1 k7,1.3 *4,1.2 f14 w18,.6,2 k7,1.6 *5,1.4 f16 u12,3 k6,1.2 d14,3.4 f10 h14,2 f8 |'),
    L('a3', 'Nose up, nose down', 'f16 ?2 k8,1.8 *5,1.6 f8 d16,4 f8 u14,3 k6,1.4 *4,1.5 d18,4 f8 k8,2 g6 *4,1.5 f16 h12,1.8 f8 |'),
    L('a4', 'Wobbly bridge', 'f14 h12,1.4 f4 b12 *5 f8 u10,2.5 f4 b16,-1 *6 f8 ! k7,1.6 g5 f12 b10,1.5 f6 h14,2 f8 |'),
    L('a5', 'Bike school', 'f16 ?3 w20,.8,3 k6,1.4 f10 h10,2 k6,1.6 *5,2 g6 f10 ! u10,3 f3 d10,3 w16,1,2 k7,2 g8 *5,2 f14 |', { car: 'zip', win: 'zip' }),
    L('a6', 'Rocket lane', 'f14 ?4 + f16 h14,2 f4 + k8,2 g12 *6,2 f14 + f6 u16,7 *5 f8 ! + d18,6 k8,2.2 g14 *6,2 f16 |'),
    L('a7', 'Around you go', 'f26 ?5 L4 f12 h14,1.6 f18 L4.5 *4 f12 ! k7,1.6 f14 w16,.7,2 f20 L4 f10 |'),
    L('a8', 'Hilltop rally', 'f14 h14,2.4 f4 b12,1 f5 x2,3 f8 k8,2 g7 *5,1.6 f12 ! u16,5 w18,.8,2 f4 d18,5 f14 L4.5 f10 ! b14 *6 f4 k8,2.2 g8 f14 h16,3 f10 |', { win: 'bounce' }),

    L('b1', 'Dusty dips', 'f14 v16,2.4 *5 f4 w24,.9,3 f6 k7,1.6 g7 *4,1.6 f12 v14,3 f6 ! u12,4 f4 d14,5 k7,1.8 g8 *5,1.6 f14 w18,.8,3 v12,2 f8 |'),
    L('b2', 'Do not stop', 'f16 ?6 c10 *5 f10 h12,2 f4 c8,1 f6 c12 *6 f8 ! k7,1.6 g6 f10 c14 f4 u8,2 c10,-1 *5 f6 c8,2 f3 c8,2 f12 |'),
    L('b3', 'Crate crash', 'f18 ?7 x2,3 f10 x3,3 f8 h14,2 f6 x2,5 *4 f10 k7,1.8 g6 f12 x3,4 f6 ! d12,4 f4 x4,4 *5 f10 k8,2 f6 x2,2 f8 x1,5 f3 x2,4 f12 |'),
    L('b4', 'Tank day', 'f16 x4,3 f6 h16,3 *4 f8 X f6 x3,4 f2 l8,3 f8 l8,-3 f6 c10 f6 x4,5 f4 ! u14,5 f6 x2,3 f4 d14,5 v14,2 *5 f6 X f3 x3,3 f10 x4,4 f12 |', { car: 'tank', win: 'tank' }),
    L('b5', 'Boom boxes', 'f16 ?8 X f14 h12,1.8 f8 X f3 x2,3 f12 k7,1.6 g7 *4,2 f10 X f14 w16,.8,2 f6 ! X f1 X f18 s3 f8 d12,3 k8,2 g8 *5,2 f12 X f6 X f14 |'),
    L('b6', 'Mind the gap', 'f18 u14,4 f4 k8,2.4 g12,-1 *6,2.4 f14 d12,4 f6 + k8,2.2 g10,-2 *5,2 f16 ! + u16,6 f8 + k9,2.6 g16,-1 *7,3 f18 d16,5 f4 k7,1.6 g9 f12 |'),
    L('b7', 'Bigfoot stairs', 'f16 s.5 f3 s.5 f3 s.5 f3 s.5 *4 f8 P3,.7 f9 d12,3 f8 P2,.7 f5 P2,.7 f8 k7,1.8 g7 *4,1.8 f12 ! s.6 f3 s.6 f3 s.6 f3 s.6 f3 s.6 f6 c8 f4 s-.8 f3 s-.8 f3 s-.8 *5 f8 x3,4 f6 P3,1 f12 |', { car: 'bounce' }),
    L('b8', 'Canyon rally', 'f14 v16,3 f4 k7,1.8 g8 *5,1.8 f10 c12 *6 f6 x3,4 f8 ! u16,6 f3 X f12 k8,2.2 g12,-3 *6,2.4 f16 L4.5 f10 ! w20,1.1,3 c10,1 f4 c10,1 f6 d14,5 k8,2.2 g10 *5,2 f14 x2,5 f12 |', { win: 'cart' }),

    L('c1', 'First snow', 'f14 ?9 [i f16 ] h14,1.6 f4 d16,4 *5 f6 [i w20,.7,2 ] f8 u16,4 f4 k7,1.6 g6 *5,1.5 f14 [i h16,2 ] f8 d10,2 f10 |'),
    L('c2', 'Slip and slide', 'f12 u10,2 [i d26,9 ] *6 f6 k6,1.4 *5,1.6 f8 [i d20,6 f4 ] k7,1.8 g8 *5,1.8 f10 ! [i d24,8 u12,3 ] f3 k7,1.6 [i d26,8 ] *5 f14 u12,3 f10 |'),
    L('c3', 'Swing time', 'f18 ?10 B3.4 f16 h12,1.6 f8 B3 f14 *5 f4 k7,1.6 g7 f12 ! B3 f10 B3.6 f12 u12,3 f8 B2.8 f10 d12,3 f12 |'),
    L('c4', 'Sofa ride', 'f14 [i d20,6 ] *5 k6,1.4 f10 h12,2 f4 [i d24,8 ] k7,1.6 g7 *5,1.6 f10 ! w20,1,3 [i d18,5 ] f6 x3,3 f8 k8,2 g8 *5,2 f12 h14,2.4 f10 |', { car: 'sofa', win: 'sofa' }),
    L('c5', 'Ice jumps', 'f16 k7,1.6 g6 *4,1.6 [i f14 ] k7,1.8 g8 *5,1.8 f6 [i f10 ] h12,2 ! f6 k8,2 g9 *5,2 [i d14,3 f6 ] f6 k8,2.2 [i d16,4 ] *5,2 f8 b14 *6 f4 [i h14,2 ] f10 |'),
    L('c6', 'Snowball alley', 'f16 d14,3 B3 f12 [i f14 ] f6 B2.6 f12 c10 *5 f8 B3.2 f3 k7,1.8 g7 f12 ! B2.8 f7 B2.8 f12 [i d18,5 ] f8 B2.6 f10 k7,1.6 g7 *4,1.6 f12 |'),
    L('c7', 'Up the mountain', 'f16 u14,5 f6 u12,5 *5 f6 k6,1.4 g5,1 f8 l8,4 f8 ! + u14,6 f5 b12,2 f5 l9,5 *5 f8 + c8,1.5 f6 l8,4.5 f10 ! [i d30,12 ] *6 f4 k8,2.2 g12,-4 [i d26,8 ] f14 |', { win: 'both' }),
    L('c8', 'Frosty rally', 'f14 [i w22,1,3 ] f5 k7,1.8 g8 *5,1.8 f10 B3 f12 L4.5 f10 ! u14,5 b14,1 *6 f6 c10 f5 [i d26,9 ] k8,2 g12 *6,2 f14 ! B2.8 f12 x3,4 f8 [i h16,3 ] f4 + k8,2.2 g12 *5,2 f16 L5 f12 |'),

    L('d1', 'Rolling road', 'f14 ?11 [e f16 ] k7,1.6 g7 *4,1.6 f8 [q f14 ] f8 h12,1.8 [e u14,4 ] *5 f6 [q d14,4 ] f8 ! k7,1.6 [e f12 ] k8,2 g10 *5,2 f10 [q w18,.8,3 ] f12 |'),
    L('d2', 'Seesaws', 'f16 S8 f12 *5 S9 f10 h12,1.8 f6 S8 f6 S8 f10 ! k7,1.6 g7 *4,1.6 f10 S12 f12 u10,3 f4 S9 f8 d10,3 f10 |'),
    L('d3', 'Catch the lift', 'f16 ?12 m12,6.4,4.8,0,4.5 *3 f12 m14,6.4,6.8,0,5 f10 h12,1.6 f6 ! m8,6.4,0,4,5,3.4 f12 m8,6.4,0,-4,5,-3.4 *3 f12 k7,1.6 g7 f12 m15,6.4,7.8,0,5.5 *4 f14 |'),
    L('d4', 'Rocket cart', 'f16 + k7,1.6 g10 *5,1.8 f12 + u16,7 f6 d14,5 + f6 k8,2 g14 *6,2.4 f14 ! + f10 L4.5 f8 + k8,2.2 g16 *6,2.6 f16 x3,5 f12 |', { car: 'cart' }),
    L('d5', 'Spin cycle', 'f18 R5,6,3.2 f14 h12,1.6 f6 R5,5,3 f12 *5 k7,1.6 g7 f12 ! R6,-6,3.4 f14 R5,5,3 f8 [e f12 ] R5,-5,3 f12 c10 f8 R6,5,3.4 f14 |'),
    L('d6', 'Bounce house', 'f16 ?13 [t f3 ] s3 f12 *5 d10,3 f8 [t f3 ] s3.5 f10 [t f3 ] s3 f12 ! d14,6.5 f8 [t f3 ] g8 *4,3 f14 [t f3 ] s3 f8 [t f3 ] g9,2 *5,3 f14 d12,5 f12 |'),
    L('d7', 'Booster loops', 'f14 ?14 [z f6 ] f6 L5 *4 f12 [z f5 ] k8,2.2 g16 *7,2.6 f16 ! [z f5 ] f8 L6 f14 [z f6 ] f5 L5 f8 L5 f12 [z f5 ] u14,7 *5 f8 d14,7 f12 |', { win: 'plane' }),
    L('d8', 'Factory rally', 'f14 [e f12 ] k7,1.8 g9 *5,1.8 f10 S9 f12 R5,5,3 f12 m12,6.4,4.8,0,4.5 f10 ! [t f3 ] s3 f8 x3,4 f6 d12,3 [z f5 ] f8 L5.5 f12 ! [q f12 ] f6 B3 f12 m8,6.4,0,4,5,3.4 f10 c10 f6 [e d14,3 ] k8,2.2 g12 *6,2 f16 |'),

    L('e1', 'Puddle splash', 'f16 W12,1.2 f10 h12,1.6 f6 W16,1.4 *6 f10 k7,1.6 W10,3 *5,1.6 f12 ! b12 f6 W14,1.5 f4 u12,3 f4 k7,1.6 d14,3 *5 f8 W12,1.2 f10 |'),
    L('e2', 'Bathtub cruise', 'f14 ?15 W40,5 *8,0,-.2 f10 h12,1.6 f6 W30,4 f8 k6,1.4 W34,5 *5,1.2 f10 ! u10,2.5 f4 d10,2.5 W44,6 *8,0,-.2 f14 |', { car: 'tub', win: 'tub' }),
    L('e3', 'Pier jumps', 'f14 b12 *6 k6,1.6 W12,4 *5,1.6 f8 b14 f3 k7,1.8 W12,4 f8 ! b16,1 *7 f4 k7,1.8 W14,4 *5,2 f12 b10 f3 b10 f6 k8,2.2 W16,5 *5,2 f14 |'),
    L('e4', 'Big fans', 'f16 ?16 V6,34,9 g6 *4,2 f12 h12,1.6 f8 V9,34,11 g9 *5,2.4 f12 ! V6,40,12 s4 f12 k7,1.6 V12,32,12 g12,-1 *6,3 f12 d14,3 f6 V10,36,12 g10,2 *5,3 f14 |'),
    L('e5', 'Stepping stones', 'f16 k7,1.6 W26,4 O-19,1,5,3 O-10,.2,5,3 *4 f14 k7,1.6 W34,4 O-27,1.4,5,3 O-18,.7,5,3 O-9.5,0,5,3 *5 f14 ! h12,1.6 f8 k7,1.8 W34,5 O-27,1.8,6,3 O-17,1,4,3 O-9.5,.2,4,3 *5 f14 u12,3 f6 k7,1.6 W20,4 O-13,1,8,3 f14 |'),
    L('e6', 'Up in the air', 'f40 *6 u10,3 k8,2.4 g26,-6 *9,3 f30 V10,30,16 f12 h14,3 f30 ! k9,3 g34,-3 *10,4 f40 |', { car: 'plane' }),
    L('e7', 'Harbor hops', 'f16 W14,1.5 f6 m12,6.4,4.8,0,5 *3 f10 [t f3 ] g9,2 *4,3 f12 b12,-2 f5 k7,1.8 W12,4 f10 ! V8,36,12 g8,2 *4,3 f12 S10 f10 W18,3 O-13,.4,6,2.6 f12 m14,6.4,6.8,0,5 f10 d10,2 f10 |'),
    L('e8', 'Bay rally', 'f14 W14,1.5 f6 k7,1.8 W14,4 *5,2 f10 b16 *7 f6 x3,4 f8 ! [t f3 ] s3 f10 V9,36,12 g9,1 *5,3 f14 d14,4 f10 L5 f10 ! W20,1.8 f6 c12 f6 m12,6.4,4.8,0,5 f12 k8,2.4 W18,5 *6,2.4 f16 h14,2.4 f12 |'),

    L('f1', 'Small step', 'f14 ?17 k6,1.2 *5,2 f14 h16,3 f6 k7,1.6 g14 *6,2.6 f16 v18,4 f6 ! k7,1.6 g18,-1 *7,3 f18 w24,1.4,2 f12 |'),
    L('f2', 'Moonbug', 'f14 w28,1.8,3 *6 k7,1.8 g8 *5,2.6 f16 v20,5 [z f5 ] f5 k7,1.8 g14 *6,3 f16 ! h18,4 f6 v14,4 v14,4 *6 [z f5 ] f5 k8,2 g15,-1 *6,3 f22 |', { car: 'rover', win: 'rover' }),
    L('f3', 'Crater hops', 'f14 v14,4 f2 v16,5 f2 v18,6 *6 f4 k7,1.8 v20,6 *7,3 f8 ! v16,5 k7,1.8 g18 *6,3 f14 v24,8 f4 v16,5 f12 |'),
    L('f4', 'Loop station', 'f22 L6 *5 f12 k7,1.6 g14 f18 L7 f14 ! [z f5 ] f8 L8 *5 f14 L6 f6 L6 f12 k8,2 g20 *7,3 f18 |'),
    L('f5', 'No upside down', 'f14 k7,2 *6,3 f16 w24,1.6,3 [z f5 ] f4 k8,2.2 g13 *6,3.4 f18 ! [t f3 ] f16 [z f6 ] f5 L5 f10 [z f5 ] f4 k8,2.4 g15,-2 *7,3.6 f20 h16,4 f12 |', { car: 'both' }),
    L('f6', 'The long jump', 'f20 + d20,6 k9,3 g34 *11,5 f24 ! + f10 d24,8 + k9,3.2 g44,-3 *14,7 f28 + d16,4 [z f5 ] k9,3 g40 *12,6 f26 |'),
    L('f7', 'Space lifts', 'f16 m14,6.4,6.8,0,5 *4 f14 m9,6.6,0,6,6,5.4 f12 k7,1.6 g16 f14 ! m17,6.4,9.8,0,6 f12 R6,5,3.4 f14 m9,6.6,0,-6,6,-5.4 *4 f14 B4 f14 [t f3 ] s6 f12 d14,6 f12 |'),
    L('f8', 'Moon rally', 'f16 v18,5 k7,1.8 g20 *7,3 f16 L6.5 f12 c14 *6 f6 ! [t f3 ] g18,4 *6,5 f18 S10 f12 d14,4 k8,2.4 v26,8 *8,4 f14 ! m15,6.4,7.8,0,5 f12 [z f5 ] f8 L8 f14 x4,5 f8 + k9,3 g34 *11,5 f26 |'),
  ];
  // What the hints say: [with fingers, with a keyboard]
  R.HINTS = [['Hold the big pedal to drive', 'Hold → to drive'], ['Take the jump!', 'Take the jump!'], ['In the air: turn the car with the left thumb', 'In the air: ↑ nose up, ↓ nose down'], ['Flips fill your rocket. Turn all the way round!', 'Flips fill your rocket. Hold ↑ in the air!'], ['The rocket button makes you fly', 'Space fires the rocket'], ['Loop ahead: full speed!', 'Loop ahead: full speed!'],
    ['These blocks fall. Keep going!'], ['Just drive through!'], ['Boom boxes throw you up'], ['Ice! Go easy on the gas'], ['Wait, then go past the ball'], ['The belt pulls you along'], ['Wait for the lift'], ['Bounce up!'], ['Boosters make you fast'], ['This one swims. Keep the gas on!'], ['The fan lifts you up'], ['Less gravity: jumps are huge here']].map(h => [h[0], h[1] || h[0]]);
})(globalThis.RR);
