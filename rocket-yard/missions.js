'use strict';
// The missions. Each one is a list of small steps; the first step that isn't done yet is shown at the top.
var RY = globalThis.RY || (globalThis.RY = {});
(() => {
  const W = RY.worlds, KM = 1000, low = o => o.rp, orb = w => RY.orbit(W[w.ship.body].mu, w.ship);
  const inOrbit = (w, id, a = 0, z = Infinity) => { const s = w.ship, b = W[id]; if (s.body !== id || s.landed) return false; const o = orb(w); return !!o.T && o.rp > b.R + Math.max(b.top, a * KM) && o.ra < Math.min(b.soi, b.R + z * KM); };
  // step makers: [text, done?, how far along 0..1]
  const up = km => ({ t: `Fly ${km} km high`, ok: w => w.top.h >= km * KM, far: w => w.top.h / km / KM });
  const fast = v => ({ t: `Fly faster than ${v} m/s`, ok: w => w.top.v >= v, far: w => w.top.v / v });
  const land = (id, t, test) => ({ t: t || `Land on ${W[id].name}`, down: id, ok: (w, st) => !!st.land && st.land.body === id && (!test || test(w, st)) });
  const orbit = (id, a, z, t) => ({ t: t || `Fly around ${W[id].name}`, ring: id, a, ok: w => inOrbit(w, id, a, z) });
  const visit = (id, km) => ({ t: km ? `Fly past ${W[id].name}, closer than ${km} km` : `Reach ${W[id].name}`, to: id, ok: w => w.ship.body === id && (!km || w.ship.height() < km * KM) });
  const sat = (id, n = 1, a = 0) => ({ t: n > 1 ? `Let ${n} satellites go in orbit` : `Let the satellite go in orbit${a ? ' above ' + a + ' km' : ''}`, ring: id, a, ok: (w, st) => st.sats.filter(q => q.body === id && q.low > a * KM).length >= n });
  const near = (id, d) => ({ t: 'Get close to it and fly at the same speed', meet: id, ok: w => { const o = w.stuff.find(q => q.id === id); return !!o && o.body === w.ship.body && Math.hypot(o.now.x - w.ship.x, o.now.y - w.ship.y) < d && Math.hypot(o.now.vx - w.ship.vx, o.now.vy - w.ship.vy) < 4; } });
  const hook = id => ({ t: 'Hook up with the docking ring', meet: id, ok: w => w.docked === id });
  const home = t => land('marble', t || 'Come home and land softly');
  const drive = m => ({ t: `Drive ${m} m with the rover`, ok: w => (w.drove || 0) >= m, far: w => (w.drove || 0) / m });

  const list = RY.missions = [], M = (id, ch, name, rocket, teach, steps, o = {}) => list.push({ id, ch, name, rocket, teach, steps, nr: list.length + 1, opens: [], ...o });
  RY.chapters = ['Up', 'Around', 'The moon', 'Far away'];
  // ✏️ EDIT: names, texts, heights. auto = what the autopilot does in the test to prove that it can be done
  M('hop', 0, 'First hop', 'hopper', 'Push Launch and hold on. The rest happens by itself.', [up(1)], { auto: ['up'], opens: ['pod', 't1', 't2', 'thump', 'fin', 'chute', 'nose'] });
  M('soft', 0, 'Soft landing', 'hopper', 'What goes up comes down. Tap Chute any time: it opens when it is safe.', [up(3), home('Land softly with the parachute')], { auto: ['up', 'down'], opens: ['t4', 'beam', 'beam2'] });
  M('boom', 0, 'Faster than sound', 'arrow', 'Sound needs a second for 340 m. A long burn makes you faster than that.', [fast(400)], { auto: ['up'], opens: ['leg', 'tip'] });
  M('lean', 0, 'Lean a little', 'arrow', 'Hold the right key to lean. Land at least 5 km away from the pad.', [{ t: 'Land more than 5 km away', down: 'marble', ok: (w, st) => !!st.land && st.land.body === 'marble' && Math.abs(st.land.s) > 5000 }], { auto: ['side:12', 'down'], opens: ['cracker', 'clip', 'sep'] });
  M('twin', 0, 'Two helpers', 'twins', 'Boosters push at the start. When they are empty they drop, because empty things are only heavy.', [up(20), home()], { auto: ['up', 'down'], opens: ['ts', 'pack'] });
  M('space', 0, 'Touch space', 'twins', 'Space begins where the air ends: 35 km up. Switch the engine off and you float.', [up(36), home()], { auto: ['up', 'down'], opens: ['spark', 'shield'] });
  M('far', 0, 'Why sideways?', 'skylark', 'Fly up AND sideways. The faster you go sideways, the further away you fall down. Follow the gold arrow.', [{ t: 'Reach 900 m/s sideways', ok: w => { const s = w.ship, r = Math.hypot(s.x, s.y); return Math.abs(s.vx * s.y - s.vy * s.x) / r > 900; }, far: w => { const s = w.ship; return Math.abs(s.vx * s.y - s.vy * s.x) / Math.hypot(s.x, s.y) / 900; }, lean: true }], { auto: ['launch'], opens: ['probe'] });

  M('orbit', 1, 'Falling around', 'skylark', 'Go sideways so fast that you fall past the world, again and again. That is an orbit!', [orbit('marble', 36)], { auto: ['launch'], opens: ['cabin', 'log'], skill: 'launch' });
  M('home', 1, 'Back from orbit', 'skylark', 'To come home, burn backwards for a moment. The air does the rest. Heat shield first!', [orbit('marble', 36), home()], { auto: ['launch', 'home'], opens: ['sat', 'lab'], skill: 'home' });
  M('sat1', 1, 'First satellite', 'courier', 'Bring it to orbit, then tap "Let go". It stays up there by itself.', [orbit('marble', 36), sat('marble')], { auto: ['launch', 'drop'], opens: ['bell'] });
  M('high', 1, 'Higher and slower', 'skylark', 'Burn forward and the other side of your orbit goes up. Strange but true: up there you fly slower.', [orbit('marble', 36), { t: 'Bring the top of your orbit above 200 km', ring: 'marble', a: 200, top: 200, ok: w => inOrbit(w, 'marble', 36) && orb(w).ra > (200 + 200) * KM }], { auto: ['launch', 'height:205000'], opens: ['tip', 'adapt'], skill: 'height' });
  M('round', 1, 'A perfect circle', 'skylark', 'Burn at the highest point until the lowest point is just as high.', [orbit('marble', 36), { t: 'Fly a circle at 100 km (5 km more or less is fine)', ring: 'marble', a: 95, ok: w => inOrbit(w, 'marble', 95, 105) }], { auto: ['launch', 'height:100000'], opens: ['puff', 'dock'] });
  M('sats', 1, 'Two at once', 'postman', 'One rocket, two satellites. Let them go one after the other.', [sat('marble', 2)], { auto: ['launch', 'drop', 'drop'], opens: ['f2', 'whale', 'sep4', 'wing'] });
  M('meet', 1, 'Old Beeper', 'skylark', 'An old satellite is still beeping. To catch up, fly lower: lower orbits are faster.', [orbit('marble', 36), near('beeper', 300)], { stuff: [{ id: 'beeper', kind: 'sat', name: 'Old Beeper', body: 'marble', h: 90e3, a: 2.2 }], auto: ['launch', 'meet:beeper'], opens: ['pod3', 'shield4', 'f4', 'dome'], skill: 'meet' });
  M('dock', 1, 'Hook up', 'hook', 'Fly to the Treehouse station. Line up the two green rings and slide in slowly.', [orbit('marble', 36), near('treehouse', 400), hook('treehouse')], { stuff: [{ id: 'treehouse', kind: 'station', name: 'Treehouse', body: 'marble', h: 80e3, a: 2.4 }], auto: ['launch', 'dock:treehouse'], opens: [], skill: 'dock' });
  M('trio', 1, 'Three friends', 'bus', 'A big rocket for three people. Bring all of them back.', [orbit('marble', 36), land('marble', 'Bring all three home', w => w.ship.crew >= 3)], { auto: ['launch', 'home'] });

  M('flyby', 2, 'Hello, Pebble', 'moonbird', 'In orbit, open the map. Burn forward when the moon will be there as you arrive.', [orbit('marble', 36), visit('pebble')], { auto: ['launch', 'moon:pebble:0'], skill: 'moon' });
  M('loop', 2, 'Around and home', 'moonbird', 'Fly close past the moon, then come back to Marble and land.', [visit('pebble', 250), home()], { auto: ['launch', 'moon:pebble', 'back', 'home'], skill: 'back' });
  M('lunar', 2, 'Moon orbit', 'moonbird', 'Burn backwards at the lowest point, or the moon will let you go again.', [orbit('pebble', 3)], { auto: ['launch', 'moon:pebble'] });
  M('moonsat', 2, 'Radio for the moon', 'stork', 'A satellite around Pebble lets everybody call home.', [sat('pebble')], { auto: ['launch', 'moon:pebble', 'drop'] });
  M('robot', 2, 'Four soft feet', 'spider', 'No air means no parachute. Slow down with the engine, and take it slow at the end.', [land('pebble')], { auto: ['launch', 'moon:pebble', 'land'], opens: ['rover'], skill: 'land' });
  M('rover', 2, 'First drive', 'mole', 'Land, let the rover out and go for a drive.', [land('pebble'), drive(300)], { auto: ['launch', 'moon:pebble', 'land', 'rover'] });
  M('spot', 2, 'Right there', 'spider', 'Land close to the flag: less than 3 km away. Come in low, then aim.', [land('pebble', 'Land less than 3 km from the flag', (w, st) => Math.abs(st.land.s - 60e3) < 3000)], { target: { body: 'pebble', s: 60e3 }, auto: ['launch', 'moon:pebble', 'land:60000'] });
  M('steps', 2, 'First footsteps', 'bigstep', 'This time with a pilot. Pick a flat place.', [land('pebble', 'Land a pilot on Pebble', w => w.ship.crew > 0)], { auto: ['launch', 'moon:pebble', 'land'] });
  M('return', 2, 'There and back', 'bigstep', 'The big one: land on the moon, take off again, come home.', [land('pebble', 'Land a pilot on Pebble', w => w.ship.crew > 0), land('marble', 'Bring the pilot home', w => w.ship.crew > 0)], { auto: ['launch', 'moon:pebble', 'land', 'launch', 'back', 'home'], opens: ['atom'] });

  M('crumb', 3, 'Tiny Crumb', 'spider', 'The small moon is far, but landing is easy: it hardly pulls.', [land('crumb')], { auto: ['launch', 'moon:crumb', 'land'] });
  M('free', 3, 'Leave home', 'comet', 'Burn long enough and Marble lets you go. Now you fly around the star, like a planet.', [visit('lantern')], { auto: ['launch', 'leave'], skill: 'planet' });
  M('red', 3, 'The red dot', 'comet', 'The trip takes 11 days, but time can fly. We start on a good day.', [visit('rust')], { good: 'rust', auto: ['launch', 'planet:rust:0'] });
  M('redring', 3, 'Around Rust', 'comet', 'Burn backwards as you pass, close to the planet. That is where it helps most.', [orbit('rust', 30)], { good: 'rust', auto: ['launch', 'planet:rust'] });
  M('redland', 3, 'Red dust', 'redfox', 'The air is thin: parachutes help a little, the engine does the end.', [land('rust')], { good: 'rust', auto: ['launch', 'planet:rust', 'land'] });
  M('flake', 3, 'Rock in the dark', 'comet', 'Flake is so small that you nearly float. Touch down very gently.', [land('flake')], { good: 'rust', auto: ['launch', 'planet:rust', 'moon:flake', 'land'], opens: ['ion', 'panel'] });
  M('hot', 3, 'Past the oven', 'comet', 'Flying inward means burning backwards: you have to lose speed.', [visit('cinder')], { good: 'cinder', auto: ['launch', 'planet:cinder:0'] });
  M('oven', 3, 'Into the oven', 'ember', 'Aim into the thick air, heat shield first, then just hang on the parachute.', [land('cinder')], { good: 'cinder', auto: ['launch', 'planet:cinder:0:air', 'fallin'] });
  M('stripes', 3, 'The striped giant', 'comet', 'Humbug pulls so hard that it throws you further for free.', [visit('humbug')], { good: 'humbug', auto: ['launch', 'planet:humbug:0'] });
  M('ice', 3, 'Light under the ice', 'marathon', 'The longest trip: past the giant, down to Glint. What glows down there?', [visit('humbug'), land('glint')], { good: 'humbug', auto: ['launch', 'planet:humbug:0', 'catch:glint', 'moon:glint', 'land'] });

  // a new mission every day: the same for everybody
  RY.daily = day => {
    const r = RY.dice(day * 7919), n = (a, z, s = 5) => Math.round((a + r() * (z - a)) / s) * s, k = r() * 6 | 0, h = n(60, 260), far = n(15, 90), p = [
      ['High jump', 'twins', 'Go straight up and come back in one piece.', [up(n(45, 110)), home()]], ['Ring of the day', 'skylark', 'Burn at the top and at the bottom until the circle fits.', [{ t: `Fly a circle at ${h} km (10 km more or less is fine)`, ring: 'marble', a: h - 10, ok: w => inOrbit(w, 'marble', h - 10, h + 10) }]],
      ['Post is here', 'arrow', 'Lean early to fly far. The parachute brakes the end.', [{ t: `Land ${far} km from the pad (5 km more or less is fine)`, down: 'marble', ok: (w, st) => !!st.land && st.land.body === 'marble' && Math.abs(Math.abs(st.land.s) - far * KM) < 5000 }]], ['High radio', 'courier', 'A satellite sees more from higher up.', [sat('marble', 1, n(80, 300))]],
      ['Moon taxi', 'spider', 'Any place is fine, as long as it is soft.', [land('pebble')]], ['Quick bird', 'skylark', 'Speed is all that counts today.', [fast(n(1300, 1700)), home()]]][k]; return { id: 'daily', ch: -1, nr: 0, name: p[0], rocket: p[1], teach: p[2], steps: p[3], opens: [], daily: day };
  };
  // put a planet where the trip is good about half an hour after the start
  RY.goodDay = id => { RY.phases(); if (!id) return; const q = RY.window('marble', id, 1800); W[id].a1 += -(q.at - 1800) * (W.marble.w - W[id].w); W[id].a1 = RY.wrap(W[id].a1); };
  // follow one flight: what is done, and what happened on the way
  RY.follow = (m, w) => {
    const st = { i: 0, land: null, sats: [], done: false, hand: true }; const old = w.hear;
    w.hear = d => { if (old) old(d); if (d.type === 'landed' && d.ship === w.ship && (w.top.h > 200 || w.ship.body !== 'marble')) st.land = { body: w.ship.body, s: RY.arc(W[w.ship.body], Math.atan2(w.ship.y, w.ship.x)) }; if (d.type === 'cargo' && d.what.p.some(q => q.d.id === 'sat')) { const j = d.what, o = RY.orbit(W[j.body].mu, j); if (o.T && o.rp > W[j.body].R + W[j.body].top && o.ra < W[j.body].soi) { st.sats.push({ body: j.body, low: o.rp - W[j.body].R }); j.kept = w.add({ id: 'sat' + st.sats.length, kind: 'mysat', name: 'Your satellite', body: j.body, h: 0, s: { x: j.x, y: j.y, vx: j.vx, vy: j.vy }, ship: j }); w.junk = w.junk.filter(q => q !== j); } } };
    st.look = () => { let news = false; while (m && st.i < m.steps.length && m.steps[st.i].ok(w, st)) { st.i++; news = true; const n = m.steps[st.i]; if (n && n.down) st.land = st.land && st.land.body === n.down && w.ship.landed ? st.land : null; } if (m && st.i >= m.steps.length) st.done = true; return news; }; return st;
  };
  if (typeof module !== 'undefined') module.exports = RY;
})();
