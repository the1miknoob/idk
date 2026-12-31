// Works out shots away from the page, so the page never stutters. Messages in: { id, job } a shot, { id, calc, o } a chart or map, { id, stop: 1 }
'use strict';
importScripts('engine.js', 'ballistics.js', 'vehicles.js', 'run.js');
const jobs = new Map(); let busy = false;
const pipe = new MessageChannel(); pipe.port1.onmessage = turn;   // (lets a "stop" in between two slices, without the delay timers have)
onmessage = e => {
  const m = e.data;
  if (m.stop) { jobs.delete(m.id); return; }
  try {
    if (m.calc) jobs.set(m.id, { g: self.ArmorRun.calc[m.calc](m.o) });
    else { const r = new self.ArmorRun.Run(m.job); jobs.set(m.id, { r }); postMessage({ id: m.id, first: r.first }); }
  } catch (err) { postMessage({ id: m.id, error: String(err) }); return; }
  if (!busy) { busy = true; pipe.port2.postMessage(0); }
};
function turn() {
  for (const [id, j] of jobs) {
    try {
      if (j.g) { const t0 = performance.now(); let s; do s = j.g.next(); while (!s.done && performance.now() - t0 < 30); if (s.done) { jobs.delete(id); postMessage({ id, value: s.value }); } continue; }
      const over = j.r.work(24), frames = j.r.frames.splice(0), move = [];
      for (const f of frames) move.push(f.ids.buffer, f.xy.buffer, f.z.buffer);
      if (over) jobs.delete(id);
      if (frames.length || over) postMessage({ id, frames, done: over ? { ...j.r.result, ms: j.r.ms, n: j.r.sim.n } : null }, move);
    } catch (err) { jobs.delete(id); postMessage({ id, error: String(err) }); }
  }
  if (jobs.size) pipe.port2.postMessage(0); else busy = false;
}
