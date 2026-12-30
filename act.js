// Close-ups: walk up to a thing, use it by hand, step back.
import { $ } from './shop.js';
import { scene, release } from './props.js';
import { me, go, here, stroll, nearest, aim, begin, cancel, hands, ghost, calm, still } from './move.js';
import { loop } from './sound.js';
import { mode, label, hold } from './tour.js';

export const bill = []; // what the visitor had, for the receipt
let job = null; export const close_up = () => !!job;

// near enough to touch p; false when there is no way or something else began
export async function come(p, reach = 1.7) {
  if (me.busy) return false; const d = Math.hypot(p[0] - me.x, p[1] - me.y); if (d <= reach && !me.sit) return true;
  const k = .9 / (d || 1), q = nearest(p[0] + (me.x - p[0]) * k, p[1] + (me.y - p[1]) * k, 1.1), n = q && Math.hypot(q[0] - p[0], q[1] - p[1]) < reach ? q : nearest(p[0], p[1], 3); if (!n) return false;
  return await stroll(...n, aim([...n, 1.6], p), 1.9) && !me.busy && Math.hypot(n[0] - me.x, n[1] - me.y) < .5;
}
export function open(view, d = 1.2) {
  still(); calm(); const n = me.sit ? nearest(me.x, me.y, 2) : null, back = { ...here(), z: 1.6, zoom: 1, ...(n && { x: n[0], y: n[1] }) };
  job = { s: begin(), back, tidy: [] }; me.busy = true; mode('make'); $('#leave').hidden = false; hold.low = 1; return go(view, d);
}
export const after = f => { job.tidy.push(f); }; // put back when it ends, however it ends
export const prop = o => { scene.add(o); after(() => release(o)); return o; };
export const sing = k => { let h = loop(k); const stop = () => { h?.stop(); h = null; }; after(stop); return { set: (v, x) => h?.set(v, x), stop }; };
export async function close(back) {
  const j = job; if (!j) return; job = null; cancel(j.s); j.tidy.reverse().forEach(f => f()); hands(null); ghost(); calm(); label(''); hold.low = 0; mode('free'); await go({ ...j.back, ...back }, 1.1); me.busy = false;
}
// one tap anywhere (or on the ids given)
export const tap = ids => new Promise(done => hands({ pick: ids && (i => ids.includes(i)), down(g) { return !ids || ids.includes(g.hit?.id); }, up(g) { if (g.far < 30) { hands(null); ghost(); done(g); } } }));
