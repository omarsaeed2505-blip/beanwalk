// The visit: arriving, walking, carrying, sitting down.
import { $, U, H, T, gl, scene, cam, view, fit, get, shop, detail, setTime, time, clamp, mix, ease, smooth } from './shop.js';
import { V, make, setId, glow } from './props.js';
import { me, now, tick, run, wait, lag, turn, aim, go, here, stroll, still, nodes, touch, hands, hint, calm, forward, onFloor, listen, start, point, put, buzz, last, nearest } from './move.js';
import { S, loop } from './sound.js';
import * as C from './coffee.js';
import { things, ripple, swing, knock } from './touch.js';
import { bill } from './act.js';

const wide = () => innerWidth > innerHeight, M4 = T.Matrix4;
export const mode = m => { document.body.dataset.mode = m; };
export function label(t = '', n = '') { $('#label span').textContent = t; $('#label b').textContent = n; $('#label').classList.toggle('none', !t); }
C.onSay((t, n) => label(t, n));

// ---------- seven stops ----------
export const STOPS = [['The arch', [-9.4, -7.2], [-9.4, -3, 1.75]], ['The strip bar', [-10.2, -1.9], [-5.5, 2.2, 1.5]], ['The pastry case', [-5.2, -2.0], [-5.1, .2, 1.15]], ['The espresso bar', [-2.0, -2.45], [-2.0, .3, 1.75]], ['The harvest table', [4.9, -.3], [7.4, 2.4, 1.1]], ['The lounge', [5.3, 4.8], [7.3, 6.9, 1.05]], ['The scrub boutique', [1.0, 3.2], [-.4, 5.6, 1.2]]];
let stop = -1; const show = i => { if (i === stop) return; stop = i; [...$('#dots').children].forEach((b, j) => { b.classList.toggle('on', j === i); j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); };
export async function visit(i) { if (me.busy) return; const [name, at, see] = STOPS[i]; show(i); label(name); await stroll(...at, aim([...at, 1.6], see)); }
STOPS.forEach(([n], i) => { const b = document.createElement('button'); b.setAttribute('aria-label', n); b.onclick = () => { S.wake(); visit(i); }; $('#dots').append(b); });
let since = 0; tick(dt => { if ((since += dt) < .5 || me.busy || document.body.dataset.mode !== 'free') return; since = 0; let b = -1, bd = 2.6; STOPS.forEach(([, a, s], i) => { const d = Math.min(Math.hypot(a[0] - me.x, a[1] - me.y), Math.hypot(s[0] - me.x, s[1] - me.y) + .6); if (d < bd) { bd = d; b = i; } }); if (b !== stop && b >= 0) { show(b); label(STOPS[b][0]); } });

// ---------- the tray in your hands ----------
export const hold = { on: false, k: 0, yaw: 0, from: V(), rot: 0, low: 0, lo: 0 }; // low = lowered out of sight while the hands do something else
const P = V();
export function take() { const t = C.mine.tray; if (!t) return; scene.attach(t); hold.on = true; hold.k = 0; hold.yaw = me.yaw; hold.from.copy(t.position); hold.rot = t.rotation.z; }
tick(dt => { const t = C.mine.tray; if (!t || !hold.on) return; hold.k = Math.min(1, hold.k + dt / 1.2); hold.yaw += turn(me.yaw - hold.yaw) * (1 - Math.exp(-9 * dt)); const e = (wide() ? 27 : 37) * Math.PI / 180 + (wide() ? .03 : .0), d = wide() ? .60 : .64, s = wide() ? .02 : .05, c = Math.cos(hold.yaw), n = Math.sin(hold.yaw), f = Math.cos(e) * d;
  P.set(me.x + c * f + n * s, me.y + n * f - c * s, me.z - Math.sin(e) * d - .035 + Math.sin(me.bob + .7) * .004); hold.lo = clamp(hold.lo + Math.sign(hold.low - hold.lo) * dt / .5); P.z -= ease(hold.lo) * .5; t.visible = hold.lo < .98; const k = ease(hold.k); t.position.lerpVectors(hold.from, P, k); t.position.z += Math.sin(k * Math.PI) * .05; t.rotation.z = hold.rot + turn(hold.yaw + Math.PI / 2 - hold.rot) * k; });

// ---------- a drink, from the board to your hands ----------
export async function coffee(ready) { // ready = a drink chosen by touching its machine
  if (me.busy) return; calm(); if (Math.hypot(me.x + 2, me.y + 1.8) > 4.2) await visit(3); still(); C.kit(); mode('make'); $('#leave').hidden = false; if (me.sit) me.sit = null; const d = ready || await C.menu(); if (!d) { mode('free'); return visit(3); }
  if (d.pastry) { mode('free'); label(d.name, d.price); return things.pastry(d.pastry); }
  hold.on = false; await C.order(d); mode('free'); label(d.name); bill.push(d); await out();
}
async function out() { // along the bar, through the little gates, to the pastry case
  me.busy = true; take(); await go({ x: -1.0, y: 1.22, z: 1.6, yaw: Math.PI, pitch: -.10, zoom: 1 }, 1.7); let open = true; const off = tick(() => { const d = Math.hypot(me.x + 7.14, me.y - .15); swing('gate', smooth(1.7, .75, d)); if (!open && d > 1.7) off(); });
  await stroll(-5.35, -1.80, { yaw: 1.50, pitch: -.20 }, 1.45, [[-5.2, 1.25], [-6.75, 1.12], [-7.12, .45], [-7.12, -.75], [-6.5, -1.65]]); open = false; me.busy = false;
}
$('#leave').onclick = () => { if (C.making()) { C.leave(); mode('free'); visit(3); } else if (!C.closeMenu()) things.leave?.(); };

// ---------- sitting down ----------
export async function sit(s) { // s = { at, z, table: [x, y, z] }
  if (me.busy) return; const [x, y] = s.at, t = s.table, n = nearest(x, y, 2) || [x, y], face = Math.atan2(t[1] - y, t[0] - x), pose = { x: x - Math.cos(face) * .04, y: y - Math.sin(face) * .04, z: s.z, yaw: face, pitch: s.pitch ?? -.30, zoom: 1 }; me.busy = true; if (me.sit?.id) put(me.sit.id, null, 0); label('');
  if (Math.hypot(me.x - x, me.y - y) > .9) await stroll(...n, { yaw: face, pitch: -.1 }, 1.9); await go(pose, 1.25); S.soft(); me.sit = s; me.busy = false;
  const tr = C.mine.tray; if (tr && hold.on) { hold.on = false; const a = tr.position.clone(), r = tr.rotation.z, q = r + turn(face + Math.PI / 2 - r); await run(1.0, k => { tr.position.set(mix(a.x, t[0], k), mix(a.y, t[1], k), mix(a.z, t[2], k) + Math.sin(k * Math.PI) * .07); tr.rotation.z = mix(r, q, k); }); S.cup(.8); buzz(12); offer(); }
}
function rise() { if (!me.sit) return; me.sit = null; calm(); const c = C.mine; if (c.tray && c.sips < 4) take(); }
tick(() => { if (me.sit && Math.hypot(me.x - me.sit.at[0], me.y - me.sit.at[1]) > .25) rise(); });

// ---------- drinking it ----------
const cupGlow = v => { if (C.mine.cup) glow(C.mine.cup.g, v); }; const CUP = 2001;
export function offer() { const c = C.mine.cup; if (!c) return; setId(c.g, CUP); touch(CUP, { tap: sip }); if (me.sit && C.mine.sips < 4) hint(cupGlow, .28); }
let sipping = false; async function sip() {
  const m = C.mine, c = m.cup; if (!c || sipping || m.sips >= 4 || me.busy) return; sipping = true; calm(cupGlow); const g = c.g, home = m.tray; scene.attach(g); const p0 = g.position.clone(), q0 = g.quaternion.clone(), p = V(), q = new T.Quaternion(), ax = V(), l0 = c.level, l1 = [.70, .45, .22, .035][m.sips] * m.full, big = c.glass ? .8 : 1;
  const put_ = k => { const cs = Math.cos(me.yaw), sn = Math.sin(me.yaw); ax.set(sn, -cs, 0); p.set(me.x + cs * .19, me.y + sn * .19, me.z - .055 - c.h); q.setFromAxisAngle(ax, .62 * smooth(.45, 1, k) * big).multiply(q0); g.position.lerpVectors(p0, p, ease(k)); g.quaternion.slerpQuaternions(q0, q, ease(k)); };
  await run(.95, put_, k => k); S.sip(); buzz(10); m.sips++; await run(.8, k => { put_(1); c.fill(mix(l0, l1, k)); c.ice?.children.forEach(i => { i.position.z = Math.min(i.position.z, c.z() * .9 + .01); }); if (c.cream) { const v = 1 - .24 * (m.sips - 1 + k), h = c.glass && m.drink.cold === 'frappe'; c.cream.scale.setScalar(Math.max(.02, v)); if (h) c.cream.position.z = c.z() - .002; } }); await run(.95, k => put_(1 - k), k => k); home.attach(g); S.cup(.7); m.hot *= .7; sipping = false;
  if (me.sit) { evening(m.sips / 4); if (m.sips < 4) offer(); else { label(''); await wait(.5); ripple(me.x, me.y, .8); S.chord(); mode('rest'); const t = last.t; const off = tick(() => { if (last.t > t) { off(); mode('free'); } }); } }
}
let dusk = null; export function evening(k) { const v0 = time.v, d0 = time.dim, job = dusk = {}; return run(3.4, q => { if (dusk !== job) return; time.dim = mix(d0, 1 - .22 * k, q); setTime(mix(v0, Math.max(v0, .75 * k), q)); }); }
export const setSky = v => { dusk = {}; time.dim = Math.min(1, time.dim + .02); setTime(v); $('#sky').dataset.t = v < -.4 ? 'day' : v > .4 ? 'night' : 'dusk'; };
export function sky(v, d = 2.4) { const v0 = time.v, d0 = time.dim, job = dusk = {}; $('#sky').dataset.t = v < -.4 ? 'day' : v > .4 ? 'night' : 'dusk'; return run(d, q => { if (dusk !== job) return; time.dim = mix(d0, 1, q); setTime(mix(v0, v, q)); }); }

// ---------- buttons and floor ----------
const H_ = $('#hold'), press = v => e => { e.preventDefault(); S.wake(); if (v && me.sit) rise(); H_.classList.toggle('on', v); forward(v); }; H_.addEventListener('pointerdown', press(true)); for (const e of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) H_.addEventListener(e, press(false)); H_.addEventListener('contextmenu', e => e.preventDefault()); H_.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); forward(true); } }); H_.addEventListener('keyup', () => forward(false));
$('#sound').onclick = e => { S.wake(); const v = !S.muted; S.mute(v); $('#sound').setAttribute('aria-pressed', v); $('#sound').setAttribute('aria-label', v ? 'Sound on' : 'Mute'); };
$('#sky').onclick = () => { S.wake(); const t = $('#sky').dataset.t; sky({ dusk: 1, night: -1, day: 0 }[t]); };
let ring; onFloor(g => { const p = point(g.x, g.y); if (!p) return; if (p.z > 2.75) return ripple(p.x, p.y, 1); if (p.x > 10.2 && p.y > -1.9 && p.y < 7.1 && p.z > .3 && p.z < 1) { const y = -1 + 1.7 * clamp(Math.round((p.y + 1) / 1.7), 0, 4); return sit({ at: [10.55, y], z: 1.15, table: [9.93, y, .779] }); } if (p.z > .3 && !(me.sit && p.z < .5)) return knock(g, p); S.soft(); ring ??= scene.add(ring = make(new T.PlaneGeometry(2, 2), 'WASH', { c: [1, .78, .50], order: 8 })) && ring; ring.position.set(p.x, p.y, .012); ring.visible = true; run(1.1, k => { ring.scale.setScalar(.10 + .22 * k); ring.u.uK.value.y = .5 * (1 - k); ring.visible = k < 1; }, k => k); stroll(p.x, p.y); });
addEventListener('resize', () => { fit(); });

// ---------- arriving ----------
const bar = v => { $('#bar i').style.transform = `scaleX(${v})`; };
async function arrive() {
  const got = [0, 0], size = [4.4e6, .7e6], on = i => (k, n) => { got[i] = k; if (n) size[i] = n; bar(.92 * clamp((got[0] + got[1]) / (size[0] + size[1]))); }; const big = [get('a.bin', on(0)), get('b.bin', on(1))]; const [a, b] = await Promise.all(big); gl.debug.checkShaderErrors = false; await shop(a, b); bar(1); setTime(0);
  U.uWake.value = 1.6; Object.assign(me, { x: -9.44, y: -9.3, z: 1.6, yaw: Math.PI / 2, pitch: .035, busy: true }); listen($('#c')); start(); things(); const fine = get('c.bin').then(detail).catch(() => { }); await wait(.25); $('#c').classList.add('on'); $('#bar').style.opacity = 0; setTimeout(() => $('#first').remove(), 1300);
  let gone = false; const slow = tick(dt => { if (!gone) me.y = lag(me.y, -8.1, .16, dt); }), doors = nodes('DOOR - Arch Entrance Sliding 3000', /L|R/); hint(doors, .5); await new Promise(ok => { hands({ down() { buzz(12); }, up(g) { if (g.far < 40) ok(); }, look: true }); $('#open').onclick = ok; addEventListener('keydown', e => { if (e.key === 'Enter' && !gone) ok(); }); });
  gone = true; slow(); S.wake(); hands(null); calm(); $('#open').remove(); $('#start').classList.add('gone'); setTimeout(() => $('#start').remove(), 1000); S.door(); loop('room').set(1); run(2.6, k => swing('door', k)); run(7.5, k => { U.uWake.value = 1.6 + 34 * k * k; }, k => k).then(() => { U.uWake.value = 99; }); await wait(.55); S.chord();
  const at = wide() ? [-5.7, -2.6, 1.6] : [-4.9, -2.75, 1.6]; await go({ ...aim(at, wide() ? [-2.7, .2, 1.95] : [-2.15, .2, 1.95]), look: [-3.2, .3, 1.9], from: .36, how: k => .5 - .5 * Math.cos(Math.PI * k) }, 8.2, [[-9.42, -6.2, 1.6], [-9.34, -3.3, 1.6], [-8.3, -2.45, 1.6]]); me.busy = false; mode('free'); hint(nodes('SIGN - Hanging Menu'), .35); await fine;
}
arrive().catch(e => { console.error(e); $('#start').classList.remove('gone'); $('#bar').remove(); const n = document.createElement('p'); n.id = 'note'; n.textContent = 'The shop could not load. '; const b = document.createElement('button'); b.textContent = 'Try again'; b.style.textDecoration = 'underline'; b.onclick = () => location.reload(); n.append(b); document.body.append(n); });
if (location.hostname === '127.0.0.1') window.tour = { me, C, sit, coffee, visit, hold, sip, sky, things, U, time };
