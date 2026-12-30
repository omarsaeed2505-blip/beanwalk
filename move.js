// Eyes, feet and thumb: where you stand, how you walk, what you touch.
import * as T from 'three';
import { $, H, NODES, U, cam, view, fit, draw, put, under, point, phone, clamp, mix, ease, smooth } from './shop.js';
import { S } from './sound.js';

// ---------- time ----------
const jobs = new Set(), ticks = new Map(); export let now = 0; let scope = null; // what starts between begin and end can be called off together
export const begin = () => scope = {}, end = () => { scope = null; }, cancel = s => { for (const j of [...jobs]) if (j.scope === s) jobs.delete(j); for (const [f, q] of [...ticks]) if (q === s) ticks.delete(f); scope = null; };
export const tick = f => { ticks.set(f, scope); return () => ticks.delete(f); };
// calls f(0..1) every frame for d seconds
export const run = (d, f, how = ease) => new Promise(done => { const j = { t: 0, d, f, how, done, scope }; jobs.add(j); f(how(0), 0); });
export const wait = d => run(d, () => { });
export const until = f => new Promise(done => { const off = tick(dt => { let ok = true; try { ok = f(dt); } catch (e) { console.error(e); } if (ok) { off(); done(); } }); });
// follows a value softly
export const lag = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// ---------- eyes ----------
export const me = { x: -9.44, y: -9.4, z: 1.6, yaw: Math.PI / 2, pitch: .02, zoom: 1, bob: 0, busy: false, sit: null, rate: 1 }; let lens = 0, camJob = null; const good = { ...me }, pose = ['x', 'y', 'z', 'yaw', 'pitch', 'zoom'];
export const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export const aim = (p, q, zoom = 1) => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2]; return { x: p[0], y: p[1], z: p[2], yaw: Math.atan2(y, x), pitch: Math.atan2(z, Math.hypot(x, y)), zoom }; };
// a view that fits w x h metres around c, seen from the direction d
export function frame(c, d, w, h, zoom = 1) { const up = innerWidth < innerHeight, fov = (up ? 74 : 54) * zoom * Math.PI / 360, a = innerWidth / innerHeight, s = Math.max(h / 2 / Math.tan(fov), w / 2 / (Math.tan(fov) * a)), l = Math.hypot(...d); return aim(c.map((v, i) => v + d[i] / l * s), c, zoom); }
export const here = () => ({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, zoom: me.zoom });
// glide to a pose, over the points in via if given; a new glide takes over from the old one
export function go(to, d = 1.6, via = []) {
  const a = here(), job = camJob = {}, dy = turn(to.yaw - a.yaw), curve = via.length ? new T.CatmullRomCurve3([a, ...via, to].map(p => Array.isArray(p) ? new T.Vector3(...p) : new T.Vector3(p.x, p.y, p.z)), false, 'centripetal') : null, look = to.look, f0 = to.from || 0, v = new T.Vector3();
  return run(d, k => { if (camJob !== job) return; if (curve) { curve.getPointAt(k, v); me.x = v.x; me.y = v.y; me.z = v.z; } else { me.x = mix(a.x, to.x, k); me.y = mix(a.y, to.y, k); me.z = mix(a.z, to.z, k); }
    if (look) { const q = aim([me.x, me.y, me.z], look), i = smooth(f0, f0 + .26, k), o = smooth(.72, 1, k), y1 = a.yaw + turn(q.yaw - a.yaw) * i, p1 = mix(a.pitch, q.pitch, i); me.yaw = y1 + turn(to.yaw - y1) * o; me.pitch = mix(p1, to.pitch, o); } else { me.yaw = a.yaw + dy * k; me.pitch = mix(a.pitch, to.pitch, k); } me.zoom = mix(a.zoom, to.zoom, k); }, to.how).then(() => camJob === job);
}
export const still = () => { camJob = null; walk?.done(false); walk = null; };
function look() { for (const k of pose) Number.isFinite(me[k]) ? good[k] = me[k] : me[k] = good[k]; if (!Number.isFinite(me.bob)) me.bob = 0; if (me.zoom !== lens) { view.zoom = lens = me.zoom; fit(); } const c = Math.cos(me.pitch), z = me.z + Math.sin(me.bob) * .007; cam.position.set(me.x, me.y, z); cam.up.set(0, 0, 1); cam.lookAt(me.x + Math.cos(me.yaw) * c, me.y + Math.sin(me.yaw) * c, z + Math.sin(me.pitch)); cam.updateMatrixWorld(); }

// ---------- feet ----------
let G = null, walk = null; const cell = (x, y) => [Math.floor((x - G.at[0]) / G.s), Math.floor((y - G.at[1]) / G.s)];
const bit = (i, j) => i >= 0 && j >= 0 && i < G.w && j < G.h && (G.m[(j * G.w + i) >> 3] >> (7 - ((j * G.w + i) & 7)) & 1) === 1;
export const free = (x, y) => bit(...cell(x, y));
const mid = (i, j) => [G.at[0] + (i + .5) * G.s, G.at[1] + (j + .5) * G.s];
export function nearest(x, y, far = 3) { let b = null, bd = far * far; const [a, c] = cell(x, y), n = Math.ceil(far / G.s); for (let j = c - n; j <= c + n; j++) for (let i = a - n; i <= a + n; i++) if (bit(i, j)) { const [u, v] = mid(i, j), d = (u - x) ** 2 + (v - y) ** 2; if (d < bd) { bd = d; b = [u, v]; } } return b; }
const clear = (a, b) => { if (a[0] === b[0] && a[1] === b[1]) return true; const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (G.s * .5)); for (let i = 0; i <= n; i++) if (!free(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n))) return false; return true; };
export function route(a, b) { // shortest way on the floor plan, then pulled straight
  a = free(...a) ? a : nearest(...a); b = free(...b) ? b : nearest(...b); if (!a || !b) return null; if (clear(a, b)) return [a, b];
  const n = G.w * G.h, from = new Int32Array(n).fill(-1), cost = new Float32Array(n).fill(1e9), s = cell(...a), e = cell(...b), si = s[1] * G.w + s[0], ei = e[1] * G.w + e[0], Q = [[]]; cost[si] = 0; Q[0].push(si);
  for (let c = 0; c < Q.length; c++) for (const i of Q[c] || []) { if (cost[i] < c / 2 - .51) continue; if (i === ei) { c = 1e9; break; } const x = i % G.w, y = (i / G.w) | 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if ((u || v) && bit(x + u, y + v) && bit(x + u, y) && bit(x, y + v)) { const k = i + u + v * G.w, w = cost[i] + (u && v ? 1.414 : 1); if (w < cost[k] - 1e-4) { cost[k] = w; from[k] = i; (Q[Math.round(w * 2)] ||= []).push(k); } } }
  if (from[ei] < 0) return null; const way = [b]; for (let i = from[ei]; i !== si && i >= 0; i = from[i]) way.unshift(mid(i % G.w, (i / G.w) | 0)); way.unshift(a);
  const out = [way[0]]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !clear(way[i], way[j])) j--; out.push(way[j]); i = j; } return out;
}
// walks there; end = { yaw, pitch, z } to finish looking at something
// (way = the points to follow, where the floor plan does not know the way)
export function stroll(x, y, end = {}, speed = 1.7, given) {
  still(); const way = given ? [[me.x, me.y], ...given, [x, y]] : route([me.x, me.y], [x, y]); if (!way) return Promise.resolve(false); const L = [0]; for (let i = 1; i < way.length; i++) L.push(L[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])); const len = L.at(-1);
  if (len < .15) return end.yaw === undefined ? Promise.resolve(true) : go({ ...here(), ...end }, .9);
  const at = s => { s = clamp(s, 0, len); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [mix(way[i - 1][0], way[i][0], k), mix(way[i - 1][1], way[i][1], k)]; };
  const soft = s => { const w = Math.min(.45, s, len - s); let u = 0, v = 0; for (let i = -2; i <= 2; i++) { const p = at(s + i * w / 2); u += p[0]; v += p[1]; } return [u / 5, v / 5]; };
  if (len > 9) speed *= 1.35; return new Promise(done => { walk = { s: 0, v: 0, len, speed, soft, end, z0: me.z, zoom0: me.zoom, p0: me.pitch, done, step: 0 }; });
}
let held = false; export const forward = v => { held = v; if (v) { if (me.sit) onRise(); still(); } }; let onRise = () => {}; export const whenRising = f => { onRise = f; }; let vel = 0; export let seen = { t: -9 }; // when the visitor last looked around
function feet(dt) {
  if (walk) { const w = walk, togo = w.len - w.s; w.v = Math.min(lag(w.v, w.speed, 3, dt), Math.max(.12, Math.sqrt(2 * 1.5 * togo))); w.s = Math.min(w.len, w.s + w.v * dt); const [x, y] = w.soft(w.s), a = w.soft(Math.min(w.len, w.s + .9)); me.x = x; me.y = y; const k = w.s / w.len; me.z = lag(me.z, w.end.z ?? 1.6, 3, dt); me.zoom = Math.abs(me.zoom - 1) < .002 ? 1 : lag(me.zoom, 1, 4, dt);
    const near = w.end.yaw !== undefined && togo < 1.5, dir = near ? w.end.yaw : Math.atan2(a[1] - y, a[0] - x), pit = near ? w.end.pitch ?? 0 : -.02; if (now - seen.t > 1.6 && (near || togo > .5)) { me.yaw += turn(dir - me.yaw) * (1 - Math.exp(-(near ? 2.6 : 2.2) * dt)); me.pitch = lag(me.pitch, pit, 1.8, dt); } paces(w.v * dt);
    if (w.s >= w.len - .002) { walk = null; if (w.end.yaw !== undefined && now - seen.t > 1.6) go({ ...here(), ...w.end, x: me.x, y: me.y, zoom: 1 }, .8).then(w.done); else w.done(true); } return; }
  vel = lag(vel, held ? 1.65 : 0, 5, dt); if (vel > .02 && !me.busy) { if (me.sit) onRise(); const p = here(), d = vel * dt, tryTo = a => { const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (!free(x, y)) return false; me.x = x; me.y = y; return true; }; if (!free(p.x, p.y)) { const n = nearest(p.x, p.y); if (n) { me.x = lag(p.x, n[0], 4, dt); me.y = lag(p.y, n[1], 4, dt); } } else for (const o of [0, .5, -.5, 1, -1, 1.4, -1.4]) if (tryTo(p.yaw + o)) break; me.z = lag(me.z, 1.6, 3, dt); if (me.zoom !== 1) me.zoom = lag(me.zoom, 1, 4, dt); paces(d); }
}
let pace = 0; function paces(d) { me.bob += d * 4.6; pace += d; if (pace > .68) { pace = 0; S.step(me.x > 1 ? 1 : 0); } }

// ---------- thumb ----------
export const Things = new Map(); let only = null; // while something is in your hands the whole screen is its handle
export const nodes = (fam, lab) => NODES.filter(n => n && (typeof fam === 'string' ? n.fam === fam : fam.test(n.fam)) && (lab === undefined || (lab instanceof RegExp ? lab.test(n.lab) : n.lab === lab)));
export const touch = (ids, h) => { for (const i of [].concat(ids)) Things.set(typeof i === 'object' ? i.id : i, h); };
export const untouch = ids => { for (const i of [].concat(ids)) Things.delete(typeof i === 'object' ? i.id : i); };
export const hands = h => { only = h; }; export const handler = () => only;
export const buzz = v => { try { navigator.vibrate?.(v); } catch { } };
let g = null; export const last = { t: 0, first: false };
export let floorTap = () => { }; export const onFloor = f => { floorTap = f; };
export function listen(c) {
  const down = e => { if (g) { if (!e.isPrimary) return; release(); } last.t = now; S.wake(); try { c.setPointerCapture?.(e.pointerId); } catch { /* the finger is already off the glass */ } g = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, t: now, far: 0, vx: 0 }; if (me.busy && !only) { g.dead = true; return; }
    if (only) { g.modal=true; g.h = only; const hit = only.pick ? under(g.x, g.y, only.pick) : null; g.hit = hit; } else { g.hit = under(g.x, g.y, id => Things.has(id)); g.h = Things.get(g.hit.id); } if (g.h?.down) g.held = g.h.down(g) !== false; };
  const moveIt = e => { if (!g || g.id !== e.pointerId) { if (e.pointerType === 'mouse') hover(e); return; } last.t = now; g.dx = e.clientX - g.x; g.dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY; g.far = Math.max(g.far, Math.hypot(g.x - g.x0, g.y - g.y0)); if (g.dead || (g.modal && g.h !== only)) return;
    if (g.h?.drag && (g.held || only) && g.h.drag(g) !== false) return; if (only && !only.look) return; if (g.far > 7) { const f = cam.fov * Math.PI / 180 / innerHeight * 1.25; me.yaw += g.dx * f; me.pitch = clamp(me.pitch + g.dy * f, -1.25, 1.25); g.spin = g.dx * f; seen.t = now; if (camJob && !only) camJob = null; } };
  const up = e => { if (!g || g.id !== e.pointerId) return; const q = g; g = null; last.t = now;
    if (q.dead || (q.modal && q.h !== only)) return;
    q.cancelled = e.type !== 'pointerup';
    if (q.cancelled) q.far = Infinity;
    q.tap = !q.cancelled && q.far < 10 && now - q.t < .6; if (q.held || (only && q.h === only)) q.h.up?.(q);
    if (q.cancelled) return;
    if (q.tap) { if (!q.modal) last.id = q.hit?.id; if (q.h?.tap) q.h.tap(q.hit, q); else if (!only && !q.modal && !me.busy) floorTap(q); } else if (!q.held && q.spin && !only) spin = clamp(q.spin * 60, -2.2, 2.2); };
  function release() {
    if (g) up({ pointerId: g.id, type: 'pointercancel' });
    spin = vel = 0; forward(false);
  }
  addEventListener('blur', release);
  addEventListener('pagehide', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); prev = 0; });
  c.addEventListener('lostpointercapture', up);
  c.addEventListener('pointerdown', down); addEventListener('pointermove', moveIt); addEventListener('pointerup', up); addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { const k = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (k && !me.busy) { spin = k * 1.1; seen.t = now; } if (e.key === 'ArrowUp' && !me.busy && !e.repeat) forward(true); }); addEventListener('keyup', e => { if (e.key === 'ArrowUp') forward(false); });
  let hv = 0, was = 0; function hover(e) { if (now - hv < .11 || phone) return; hv = now; if (me.busy && !only) { c.style.cursor = ''; return; } const q = only ? { id: only.pick ? under(e.clientX, e.clientY, only.pick).id : 1 } : under(e.clientX, e.clientY, id => Things.has(id)), ok = only ? !!q.id : Things.has(q.id); c.style.cursor = ok ? 'pointer' : ''; const id = ok && !only && NODES[q.id] ? q.id : 0; if (id !== was) { if (was && !Glow.has(was)) put(was, null, 0); if (id && !Glow.has(id)) put(id, null, .22); was = id; } }
}
let spin = 0;

// ---------- a soft glow on what wants to be touched ----------
const Glow = new Map(); // node id or function(v) -> strength
export const hint = (what, v = .5) => { for (const w of [].concat(what)) Glow.set(typeof w === 'object' ? w.id : w, v); };
export const calm = what => { for (const w0 of what === undefined ? [...Glow.keys()] : [].concat(what)) { const w = typeof w0 === 'object' ? w0.id : w0; if (!Glow.has(w)) continue; Glow.delete(w); typeof w === 'function' ? w(0) : put(w, null, 0); } };

// ---------- a quiet thumb that shows the movement when nobody has touched for a while ----------
let gh = null, gv = new T.Vector3(); export const ghost = (a, b, d = 2.7, wait = 2.6) => { gh = a ? { a, b, d, wait, t: now } : null; };
export const spot = p => { gv.copy(p).project(cam); return [(gv.x * .5 + .5) * innerWidth, (.5 - gv.y * .5) * innerHeight]; };
function thumb() { const e = $('#ghost'); if (!e) return; const t = gh ? now - Math.max(last.t, gh.t) - gh.wait : -1; if (t < 0) { if (e.style.opacity !== '0') e.style.opacity = '0'; return; }
  const k = t % gh.d / gh.d, a = spot(gh.a()), b = gh.b ? spot(gh.b()) : a, m = ease(clamp((k - .28) / .47)), p = smooth(.12, .24, k) * smooth(.94, .82, k); e.style.opacity = (smooth(0, .12, k) * smooth(1, .86, k)).toFixed(3); e.style.transform = `translate(${mix(a[0], b[0], m).toFixed(1)}px,${mix(a[1], b[1], m).toFixed(1)}px) scale(${(1.18 - .3 * p).toFixed(3)})`; e.style.setProperty('--k', gh.b ? 0 : m.toFixed(3)); }

// ---------- every frame ----------
let slow = 0, frames = 0, prev = 0; export const stats = { ms: 0 };
export function start() { const w = H.walk; G = { ...w, m: Uint8Array.from(atob(w.b), c => c.charCodeAt(0)) }; const loop = t => { requestAnimationFrame(loop); if (document.hidden || view.off) { prev = 0; return; } const raw = prev ? (t - prev) / 1000 : .016; prev = t;
    if (raw < .2) { slow += raw; if (++frames === 45) { stats.ms = slow / 45 * 1000; if (stats.ms > 25 && view.ratio > 1.05) { view.ratio = Math.max(1, view.ratio * .84); fit(); } slow = frames = 0; } } // before drawing: a new size empties the picture
    for (let left = Math.min(raw, .05) * me.rate; left > 1e-4; left -= .05) pass(Math.min(left, .05)); draw(); }; requestAnimationFrame(loop); }
// one broken movement is dropped, the shop goes on
export function pass(dt) { now += dt; U.uTime.value = now % 3600; for (const j of [...jobs]) { j.t += dt; let k = clamp(j.t / j.d); try { j.f(j.how(k), k); } catch (e) { console.error(e); k = 1; } if (k >= 1) { jobs.delete(j); j.done(); } } for (const f of [...ticks.keys()]) try { f(dt); } catch (e) { console.error(e); ticks.delete(f); }
  if (Math.abs(spin) > .01) { me.yaw += spin * dt; spin *= Math.exp(-dt * 4.5); } feet(dt); for (const [k, v] of Glow) { const q = v * (.55 + .45 * Math.sin(now * 2.6)); typeof k === 'function' ? k(q) : put(k, null, q); } look(); thumb(); }
export { $, point, NODES, put };
