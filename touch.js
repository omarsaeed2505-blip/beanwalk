// Everything else in the shop that answers a hand.
import { $, U, NODES, T, clamp, mix, smooth, put, sway, time, setTime, under, paint, tex } from './shop.js';
import { V, release, make, scene, rnd } from './props.js';
import { me, now, tick, run, wait, nodes, touch, last, spot, buzz, point, Things } from './move.js';
import { S } from './sound.js';
import * as C from './coffee.js';
import { sit, coffee, setSky, sky } from './tour.js';
import { bill, close, close_up } from './act.js';
import { pastry, jar, front } from './taste.js';
import { basin, scrub } from './scrub.js';

const M = () => new T.Matrix4(), id = n => n.id ?? n, first = (f, l) => nodes(f, l)[0], decay = (d, f) => run(d, f, q => q);
// turn a piece of the shop about an upright line through (x, y)
export const hinge = (n, x, y, a, g = 0, z = 0) => put(id(n), M().makeTranslation(x, y, z).multiply(M().makeRotationZ(a)).multiply(M().makeTranslation(-x, -y, 0)), g);
// lean a piece about a point
const lean = (n, p, ax, ay, g) => put(id(n), M().makeTranslation(...p).multiply(M().makeRotationX(ax)).multiply(M().makeRotationY(ay)).multiply(M().makeTranslation(-p[0], -p[1], -p[2])), g);
const slide = (n, x, y, z, g) => put(id(n), M().makeTranslation(x, y, z), g);

// ---------- the ceiling ----------
let next = 0; const rip = U.uRip.value; rip.forEach(r => r.set(0, 0, 99, 0));
export function ripple(x, y, a = 1) { rip[next].set(x, y, 0, a); next = (next + 1) % rip.length; }
tick(dt => rip.forEach(r => { r.z = Math.min(99, r.z + dt); }));

// ---------- doors and gates ----------
const ARCH = 'DOOR - Arch Entrance Sliding 3000', GATE = 'BAR - Staff Gate';
const leaf = { door: [[ARCH, /^L$/, -10.857, -3.41, 1.68], [ARCH, /^R$/, -8.017, -3.41, -1.68]], gate: [[GATE, /^L$/, -7.73, .15, -1.45], [GATE, /^R$/, -6.55, .15, 1.45]] };
export function swing(k, v) { for (const [f, l, x, y, a] of leaf[k]) { const n = first(f, l); if (n) hinge(n, x, y, a * v); } }

// ---------- a warm touch of light and the right sound for anything else ----------
const lights = []; let li = 0;
const KNOCK = [[/marble|mocha|trav|terrazzo|stone/, 'stone', .5], [/mahog|walnut|teak|oak/, 'wood', .55], [/glass|mirror/, 'glass', .45], [/brass/, 'bell', .22], [/steel|chrome/, 'clunk', .3], [/leaf|pot/, 'leaf', .5], [/kraft/, 'paper', .5]];
function bloom(p, r = .22, v = .5) { const w = lights[li] ??= scene.add(lights[li] = C.wash()) && lights[li]; li = (li + 1) % 4; w.u.uT.value.x = 1; const e = w.position.set(me.x, me.y, me.z), d = e.distanceTo(p); e.lerpVectors(e.clone(), p, 1 - Math.min(r * .6, d * .3) / d); w.lookAt(me.x, me.y, me.z); return decay(.95, q => { w.scale.setScalar(mix(r * .45, r, 1 - (1 - q) ** 3)); w.set(v * smooth(0, .12, q) * (1 - q) ** 1.6); }); }
export function knock(g, p) { if (me.busy) return; if (p.y > 7.6 && p.x > -2.35 && p.x < -.7 && p.z < .95) return scrub(); const f = g.hit?.fin || under(g.x, g.y).fin || '', k = KNOCK.find(k => k[0].test(f)); S[k ? k[1] : 'soft'](k ? k[2] : .7); buzz(8); bloom(p, clamp(Math.hypot(p.x - me.x, p.y - me.y) * .10, .10, .5)); }

// ---------- everything with its own answer ----------
export const seat = [];
export function things() {
  seats(); pictures(); sun(); green(); lamps(); tills(); glassjars(); bar();
  touch(nodes(/^SIGN - Hanging Menu$|^LR2258_MAQUINA_DE_CAFE$|^Coffee-grinder$/), { tap: () => coffee() });
  touch(nodes(/^DISPLAY - Pastries$|^BAR - Pastry Display Case/), { tap: h => pastry(null, NODES[h.id]?.lab[0] === 'c' ? NODES[h.id] : null) });
  let open = 1; touch(nodes(ARCH), { tap: () => { const a = open, b = open = open > .5 ? 0 : 1; S.door(.6); buzz(10); run(1.7, k => swing('door', mix(a, b, k))); } });
  let gate = false; touch(nodes(GATE), { tap: () => { if (gate) return; gate = true; S.wood(.5); decay(3.2, q => swing('gate', Math.exp(-2.1 * q) * Math.sin(q * 13) * .55 * (1 - q))).then(() => { swing('gate', 0); gate = false; }); } });
  for (const n of nodes(/^DOOR - (Fluted|Arched)/)) touch([n.id], { tap: () => { S.wood(.7); buzz(16); decay(.5, q => slide(n, 0, Math.sin(q * 40) * .0035 * (1 - q), 0)); } });
  things.pastry = pastry; things.leave = () => { if (close_up()) close(); }; idle(); marks();
}

// seats, and the tables that lead to them
function seats() {
  const T_ = [...nodes(/Bistro Table|Round Table/).map(n => ({ x: n.c[0], y: n.c[1], z: .779, r: .13 })), ...nodes('SEAT - Drum Table').map(n => ({ x: n.c[0], y: n.c[1], z: .399, r: .10 }))];
  const add = (n, z, more) => { const [x, y] = n.c, t = T_.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a), d = Math.hypot(t.x - x, t.y - y) || 1, s = { id: id(n), at: [x, y], z, table: [t.x + (x - t.x) / d * t.r, t.y + (y - t.y) / d * t.r, t.z], ...more?.(x, y) }; seat.push(s); touch([id(n)], { tap: () => sit(s) }); };
  for (const n of nodes('SEAT - Crescent Chair')) add(n, 1.17, (x, y) => x > 5.9 && x < 8 && y > 0 ? { table: [x < 7 ? 6.72 : 7.21, y, .78] } : null);
  for (const n of nodes('SEAT - Lounge Armchair')) add(n, 1.08);
  for (const n of nodes('SEAT - Bar Stool', 'seat')) { // a stool turns under the thumb and runs on
    const [x, y] = n.c, s = { id: id(n), at: [x, y], z: 1.36, table: [x < -11 ? -12.74 : -8.24, y, 1.091] }; let a = 0, v = 0, off = null, held = false, click = 0; seat.push(s);
    const turn = d => { a += d; click += Math.abs(d); if (click > .7) { click = 0; S.click(.12); } hinge(n, x, y, a); }, coast = () => { off ??= tick(dt => { if (held) return; v *= Math.exp(-1.15 * dt); turn(v * dt); if (Math.abs(v) < .04) { off(); off = null; } }); };
    touch([id(n)], { down: () => { held = true; v = 0; }, drag: g => { if (me.sit?.id === id(n)) return false; turn(g.dx * .014); v = clamp(g.dx * .014 * 50, -14, 14); }, up: g => { held = false; if (g.tap) { if (me.busy || me.sit?.id === id(n)) return; S.wood(); v = 7; sit(s); } coast(); } });
  }
  const harvest=seat.find(s=>Math.hypot(s.at[0]-6.2,s.at[1]-2.69)<.12);
  things.table=()=>harvest ? sit(harvest) : undefined;
  const near = g => { const p = point(g.x, g.y); if (!p) return; const s = seat.reduce((a, b) => Math.hypot(b.at[0] - p.x, b.at[1] - p.y) < Math.hypot(a.at[0] - p.x, a.at[1] - p.y) ? b : a); if (me.sit && Math.hypot(s.at[0] - me.x, s.at[1] - me.y) < 1.6) knock(g, p); else sit(s); };
  touch(nodes(/^SEAT - (Bistro Table|Round Table|Harvest|Drum|Window Counter)|^BAR - Strip Bar$/), { tap: (_, g) => near(g) });
}

// the coffee plant grows from seedling to cherries, the hills roll, the two half beans meet
function pictures() {
  const W = [0, 331, 298, 298, 331, 231], P = [0, 1.0, .9, .9, 1.0, .7], busy = {}, fit = (k, n) => Math.min(1.15, (P[k] / 1.94) / (W[n] / 640));
  nodes(/^WALL - Painted Arch/).sort((a, b) => a.c[0] - b.c[0]).forEach((n, i) => touch([n.id], { tap: async () => {
    const k = i + 1, u = paint['plant' + k]; if (busy[k] || !u || ![1,2,3,4,5].every(j => tex['plant' + j])) return; busy[k] = true; buzz(10);
    const to = async (m, d) => { u.uMapB.value = tex['plant' + m]; u.uAsp.value.y = fit(k, m); S.leaf(.5); await run(d, q => { u.uGrow.value.x = q; }, q => q); u.uMap.value = u.uMapB.value; u.uAsp.value.x = u.uAsp.value.y; u.uGrow.value.x = 0; };
    run(1, q => { u.uGrow.value.y = q; }); if (k !== 1) await to(1, .9); for (let m = 2; m < 6; m++) { await wait(.15); await to(m, 1.35); } S.chord(.4); await wait(3.5); if (k !== 5) await to(k, 1.6); await run(1.2, q => { u.uGrow.value.y = 1 - q; }); busy[k] = false;
  } }));
  let hills = 0; tick(dt => { const u = paint.terraces; if (!u) return; hills = Math.max(0, hills - dt / 7); u.uGrow.value.z = smooth(0, .5, hills); }); touch(nodes('ART - Coffee Terraces'), { tap: () => { hills = 1; S.whoosh(.35); } });
  const a = first('ART - Half a Bean Diptych', 'a'), b = first('ART - Half a Bean Diptych', 'b'); let w, on = false; if (!a || !b) return;
  touch(nodes('ART - Half a Bean Diptych'), { tap: async () => {
    if (on) return; on = true; w ??= scene.add(w = C.wash()) && w; w.position.set(-9.435, 3.085, 1.75); const at = d => { slide(a, -d, 0, 0); slide(b, d, 0, 0); }; S.wood(.35); await run(.8, q => at(-.0445 * q)); S.click(.6); buzz(16); await wait(.35);
    S.chord(.6); await run(1.6, q => { at(mix(-.0445, .15, q)); w.scale.set(mix(.05, .42, q), .62, 1); w.set(.62 * q); }); await wait(3.2); await run(1.4, q => { at(.15 * (1 - q)); w.set(.62 * (1 - q)); }); S.wood(.3); on = false;
  } });
}

// pull the light down over a window and evening falls
function sun() { let v0 = 0, way = 0; touch(nodes(/^K-LINE/), { down: () => { v0 = time.v; way = 0; }, drag: g => { if (!way) { if (g.far < 8) return; way = Math.abs(g.y - g.y0) > Math.abs(g.x - g.x0) * 1.2 ? 1 : 2; } if (way === 2) return false; setSky(clamp(v0 + (g.y - g.y0) / innerHeight * 3.2, -1, 1)); }, up: g => { if (g.tap) { S.glass(.4); buzz(8); const p = point(g.x, g.y); if (p) bloom(p, .3, .3); sky(time.v < -.4 ? 0 : time.v < .4 ? 1 : -1); } } }); }

// leaves move when touched or passed
function green() {
  const P = nodes(/^PLant$|^PLANTA|^se$/).map(n => ({ n, a: 0, v: 0, was: 0 })); touch(P.map(p => p.n), { tap: h => { const p = P.find(p => p.n.id === h.id); p.v = 1; S.leaf(.8); buzz(8); } });
  tick(dt => { for (const p of P) { const d = Math.hypot(p.n.c[0] - me.x, p.n.c[1] - me.y); if (d < 1.1 && p.was >= 1.1 && p.n.lo[2] < 1.7) { p.v = .6; S.leaf(.35); } p.was = d; if (p.v > 0 || p.a > .001) { p.a = mix(p.a, p.v, 1 - Math.exp(-6 * dt)); p.v = Math.max(0, p.v - dt / 2.2); sway(p.n.id, .010 + .05 * p.a, p.n.lo[2]); } } });
}

// pendants swing and dim
function lamps() { const off = new Set(); for (const n of nodes('BAR - Crema Halo Bar')) { let on = false; touch([n.id], { tap: () => { if (on) return; on = true; S.click(.7); buzz(12); const was = off.has(n.id), sx = (n.c[1] - me.y) || .1, sy = (n.c[0] - me.x) || .1, d = Math.hypot(sx, sy), p0 = time.pend; was ? off.delete(n.id) : off.add(n.id); const p1 = 1 - .10 * off.size, ax = -sx / d * .035, ay = sy / d * .035; decay(4.5, q => { const g = was ? -.9 * (1 - smooth(0, .12, q)) : -.9 * smooth(0, .12, q), e = Math.exp(-3.2 * q) * Math.sin(q * 26) * (1 - q); lean(n, [n.c[0], n.c[1], 4.2], ax * e, ay * e, g); if (q < .2) { time.pend = mix(p0, p1, smooth(0, .15, q)); setTime(); } if (q > .3) on = false; }); } }); } }

// the till rings and prints what was really had
function tills() {
  const slip = () => { const c = document.createElement('canvas'), x = c.getContext('2d'), n = bill.length; c.width = 384; c.height = 330 + Math.max(1, n) * 46; x.fillStyle = '#f6f1e6'; x.fillRect(0, 0, 384, c.height); x.fillStyle = '#3a2a1c'; x.textAlign = 'center'; x.font = '600 46px Georgia, serif'; x.fillText('Bean to Cup', 192, 84); x.fillRect(48, 112, 288, 2); x.font = '27px Georgia, serif'; let y = 164; if (!n) x.fillText('Nothing yet', 192, y); for (const d of bill) { x.textAlign = 'left'; x.fillText(d.name, 42, y, 240); x.textAlign = 'right'; x.fillText(d.price, 342, y); y += 46; } if (!n) y += 46; x.fillRect(48, y - 18, 288, 2); x.font = '600 32px Georgia, serif'; x.textAlign = 'left'; x.fillText('Total', 42, y + 30); x.textAlign = 'right'; x.fillText(bill.reduce((s, d) => s + d.price, 0) + ' EGP', 342, y + 30); for (let i = 0; i < 24; i++) { x.fillStyle = i % 2 ? '#f6f1e6' : 'rgba(58,42,28,.14)'; x.fillRect(i * 16, c.height - 5, 16, 5); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return [t, c.height / 384]; };
  let on = false;
  for (const n of nodes('Furniture-Retail-Point_of_Sale')) touch([n.id], { tap: async () => {
    if (on || me.busy) return; on = true; S.bell(.8); S.coins(.6); buzz(18); const [map, r] = slip(), w = .062, h = w * r, o = make(new T.PlaneGeometry(w, h), 'PIC', { map, c: [.92, .92, .92], rough: .8 }), long = n.hi[0] - n.lo[0] > n.hi[1] - n.lo[1], at = long ? V(n.hi[0] - .071, -.06, 1.034) : V(n.c[0], n.hi[1] - .071, 1.24), face = Math.atan2(me.y - at.y, me.x - at.x) + Math.PI / 2; o.material.side = T.DoubleSide; scene.add(o); o.rotation.set(Math.PI / 2, 0, 0); o.rotation.order = 'ZXY'; o.rotation.z = face;
    S.paper(.5); await decay(1.0, q => { o.position.set(at.x, at.y, at.z + h * (q - .5)); o.scale.set(1, 1, 1); }); const a = o.position.clone(), r0 = o.quaternion.clone(), eye = new T.Object3D(); eye.rotation.order = 'ZXY';
    const hand = (k, drop = 0) => { const p = front(.27, .035 + drop); eye.rotation.set(Math.PI / 2 + me.pitch - .18 - drop * 2, 0, me.yaw - Math.PI / 2); o.quaternion.slerpQuaternions(r0, eye.quaternion, k); o.position.lerpVectors(a, p, k); o.position.z += Math.sin(k * Math.PI) * .10; };
    await run(1.1, q => hand(q)); const t = last.t, t0 = now; await new Promise(ok => { const off = tick(() => { hand(1); if (last.t > t || now - t0 > 6) { off(); ok(); } }); }); S.paper(.3); await decay(.55, q => hand(1, q * q * .5)); release(o); map.dispose(); on = false;
  } });
}

// jars, bags, canisters
function glassjars() { basin();
  const num = n => +n.lab.slice(3), bags = [0, 2, 4, 10, 12, 14, 20, 21, 22], add = (f, what) => { for (const n of nodes(f, /^jar/)) touch([n.id], { tap: () => jar(n, what(num(n))) }); };
  add('BOUTIQUE - Arch Display Wall', i => i % 5 === 1 || i % 5 === 3 ? 'scrub' : 'beans'); add('BOUTIQUE - Ritual Plinth', i => i % 2 ? 'beans' : 'scrub'); add('BAR - Merch Island', i => bags.includes(i) ? 'bag' : 'beans');
  const all = nodes('LR194_Pote_Coffee'), lid = new Map(all.filter(n => n.lab === 'lid').map(n => [n.el, n])), on = new Set();
  for (const n of all) if (n.c[1] < .4) touch([n.id], { tap: () => coffee() }); else touch([n.id], { tap: () => { const l = lid.get(n.el), i = rnd(n.el % 97) * 6; if (!l || on.has(l.id)) return; on.add(l.id); S.glass(.4); buzz(10); for (let j = 0; j < 5; j++) wait(.25 + j * .11).then(() => S.bean(.4)); decay(1.5, q => { const u = Math.sin(smooth(0, .85, q) * Math.PI), e = q > .85 ? Math.sin((q - .85) * 90) * .0015 * (1 - q) / .15 : 0; put(l.id, M().makeTranslation(l.c[0], l.c[1], l.c[2] + u * .055 + Math.abs(e)).multiply(M().makeRotationX(.42 * u)).multiply(M().makeRotationZ(i * u * .2)).multiply(M().makeTranslation(-l.c[0], -l.c[1], -l.c[2]))); }).then(() => { put(l.id, M()); S.click(.5); on.delete(l.id); }); } });
}

// the small things on the bar
function bar() {
  const on = new Set(), once = (n, d, f) => { if (on.has(n.id)) return; on.add(n.id); decay(d, f).then(() => { put(n.id, M(), 0); on.delete(n.id); }); }, kind = k => C.MENU[1].find(d => d.cold === k) || C.MENU[1][0];
  for (const n of nodes('BAR - Syrup Station', /^pump/)) touch([n.id], { tap: () => { S.clunk(.35); buzz(12); wait(.2).then(() => S.drip(.6)); once(n, .7, q => slide(n, 0, 0, -.017 * Math.sin(Math.PI * smooth(0, 1, q)))); } });
  touch(nodes(/^BAR - To-Go Cup Stacks/), { tap: h => { const n = NODES[h.id]; S.paper(.7); buzz(8); once(n, 1.6, q => lean(n, [n.c[0], n.c[1], n.lo[2]], .03 * Math.sin(q * 24) * (1 - q) ** 2, .022 * Math.sin(q * 24 + 1) * (1 - q) ** 2)); } });
  for (const [f, k] of [['Juicer', 'juice'], ['Commercial-blender', 'frappe'], ['Small-ice-cream-machine', 'affogato'], ['Cold-beverage-dispenser', 'iced']]) touch(nodes(f), { tap: () => { if (!me.busy) { S.clunk(.4); coffee(kind(k)); } } });
  touch(nodes('SIGN - Bean to Cup'), { tap: h => { const n = NODES[h.id]; S.chord(.8); if (!on.has(n.id)) { on.add(n.id); decay(3, q => put(n.id, null, 1.3 * Math.sin(Math.PI * Math.sqrt(q)))).then(() => { put(n.id, null, 0); on.delete(n.id); }); } } });
  touch(nodes(/^LR1133|^Sage-coffee/), { tap: h => { const n = NODES[h.id]; S.click(.6); once(n, .8, q => slide(n, Math.sin(q * 70) * .0010 * (1 - q), 0, 0, .15 * (1 - q))); wait(.25).then(() => S.drip(.5)); } });
}

// when nothing happens, one thing in view breathes softly
// small quiet marks on the nearest things that answer a touch, one for each kind; a kind you have touched keeps none
function marks() {
  const f = new T.Vector3(), known = new Set(), seen = new Map(), dot = Array.from({ length: 6 }, () => ({ e: $('#marks').appendChild(document.createElement('i')), n: null, v: 0 })); let t = 0;
  const far = n => Math.hypot(n.c[0] - me.x, n.c[1] - me.y), kind = n => n.lab && !/^(c|jar|pump)/.test(n.lab) ? n.fam + n.lab : n.fam;
  const place = n => { if (far(n) > 7.5 || (n.c[0] - me.x) * Math.cos(me.yaw) + (n.c[1] - me.y) * Math.sin(me.yaw) < .4) return null; const [x, y] = spot(f.set(...n.c)), low = innerHeight < 520 ? 76 : 130; return x > 28 && x < innerWidth - 28 && y > 76 && y < innerHeight - low && !(x > innerWidth - 84 && y < 134) ? [x, y] : null; };
  const fresh = n => { const s = seen.get(n); return s && Math.hypot(s.x - me.x, s.y - me.y) < .35 ? s : null; }; // what hides a thing changes only when you walk
  tick(dt => {
    const on = !me.busy && document.body.dataset.mode === 'free' && !document.body.dataset.guide; if (last.id) { const n = NODES[last.id]; if (n) known.add(kind(n)); last.id = 0; }
    for (const d of dot) { if (!d.n) continue; const p = place(d.n), s = seen.get(d.n); d.v = clamp(d.v + (on && p && s?.ok && !known.has(kind(d.n)) ? dt : -dt) * 2.5); if (p) { d.x = p[0]; d.y = p[1]; d.e.style.transform = `translate(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px)`; } else d.v = 0; d.e.style.opacity = d.v; if (!d.v) d.n = null; }
    if (!on || (t += dt) < .14) return; t = 0;
    const list = []; for (const i of Things.keys()) { const n = NODES[i]; if (n && !/^DOOR/.test(n.fam) && !known.has(kind(n)) && place(n)) list.push(n); } list.sort((a, b) => far(a) - far(b));
    const done = new Set(dot.filter(d => d.n).map(d => kind(d.n))), stale = dot.find(d => d.n && !fresh(d.n)); let look = stale?.n;
    for (const n of list) { if (done.has(kind(n))) continue; const s = fresh(n); if (!s) { look ||= n; continue; } if (!s.ok) continue; done.add(kind(n)); const d = dot.find(d => !d.n), p = place(n); if (d && !dot.some(d => d.n && Math.hypot(d.x - p[0], d.y - p[1]) < 74)) { d.n = n; d.v = 0; [d.x, d.y] = p; } }
    if (look && (stale || dot.some(d => !d.n))) { const [x, y] = place(look) || []; seen.set(look, { x: me.x, y: me.y, ok: x !== undefined && under(x, y, i => i === look.id).id === look.id }); } // one look at a time, it costs a small drawing
  });
}
function idle() { let t = 0, k = 0; const f = new T.Vector3(), like = nodes(/Pastry Display|Pastries|LR2258|Painted Arch|Half a Bean|Terraces|Point_of_Sale|Merch Island|Ritual|Scrub Basin|Display Wall|Bar Stool|Halo|Hanging Menu|Bean to Cup$/).filter(n => n.lab || !/Wall$|Plinth|Island/.test(n.fam));
  tick(dt => { t += dt; if (t < 2.4 || me.busy || document.body.dataset.mode !== 'free' || document.body.dataset.guide || now - last.t < 2) return; t = 0; const c = like.filter(n => { const d = Math.hypot(n.c[0] - me.x, n.c[1] - me.y); if (d > 5.5) return false; f.set(...n.c); if ((n.c[0] - me.x) * Math.cos(me.yaw) + (n.c[1] - me.y) * Math.sin(me.yaw) < .3) return false; const [x, y] = spot(f); return x > 24 && x < innerWidth - 24 && y > 70 && y < innerHeight - 120; }); if (!c.length) return; const n = c[(k += 7) % c.length], [x, y] = spot(f.set(...n.c)); if (under(x, y, i => i === n.id).id !== n.id) return; decay(1.7, q => { if (!me.busy) put(n.id, null, .34 * Math.sin(Math.PI * q) ** 2); else put(n.id, null, 0); }); }); }
