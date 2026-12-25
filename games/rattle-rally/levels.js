'use strict';
// Rattle Rally, part 6: the tracks of the world map, in short form (see track.js for the letters).
// ✏️ EDIT: change a track, add one, or give it another name. car: you drive this one here, win: the car you get for finishing.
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
  ];
  // What the hints say: [with fingers, with a keyboard]
  R.HINTS = [['Hold the big pedal to drive', 'Hold → to drive'], ['Take the jump!', 'Take the jump!'], ['In the air: turn the car with the left thumb', 'In the air: ↑ nose up, ↓ nose down'], ['Flips fill your rocket. Turn all the way round!', 'Flips fill your rocket. Hold ↑ in the air!'], ['The rocket button makes you fly', 'Space fires the rocket'], ['Loop ahead: full speed!', 'Loop ahead: full speed!']];
})(globalThis.RR);
