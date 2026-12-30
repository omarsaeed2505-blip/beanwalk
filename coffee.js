// Making a drink by hand: menu, beans, grinder, machine, milk, cup.
import * as T from 'three';
import { NODES, clamp, mix, ease, smooth, phone, gl, scene, cam, put, cut, ray } from './shop.js';
import { V, release, make, glow, setId, rnd, beans, bed, drop, hide, ROAST, cup, saucer, tray, jug, filter, tamper, lid, stream, steam, whip, ice, shadow, ball, lathe, tube, bend, box, STEEL, COFFEE } from './props.js';
import { now, tick, run, wait, lag, me, go, frame, begin, end, cancel, hands, buzz, hint, calm, ghost, spot, nodes } from './move.js';
import { S, loop } from './sound.js';

const M4 = T.Matrix4, line = t => t, at3 = (x, y, z) => new M4().makeTranslation(x, y, z), wide = () => innerWidth > innerHeight;
const TOP = .897, HEAD = V(-2.158, .139, 1.207), GRID = 1.0695, BIN = V(-1.654, .10, 1.030), HOP = [-1.654, -.092], WAND = V(-1.949, .288, 1.112), PASS = V(-.16, .24, TOP); // PASS = where the drink is finished
const MILK = [.93, .85, .73], JUICE = [.93, .36, .015];

// ---------- the menu, as painted on the hanging board ----------
export const MENU = [
  [{ name: 'Espresso', price: 70, kind: 'espresso', shot: .70 }, { name: 'Single origin espresso', price: 90, kind: 'espresso', shot: .70, light: 1 }, { name: 'Cortado', price: 95, kind: 'cortado', shot: .42, milk: 1, foam: .15, art: 'dot' },
    { name: 'Flat white', price: 110, kind: 'cup', shot: .32, milk: 1, foam: .3, art: 'tulip' }, { name: 'Cappuccino', price: 110, kind: 'cup', shot: .30, milk: 1, foam: 1, art: 'heart' }, { name: 'Latte', price: 120, kind: 'big', shot: .26, milk: 1, foam: .5, art: 'rosetta' }],
  [{ name: 'Iced latte', price: 130, kind: 'tall', cold: 'iced' }, { name: 'Coffee frappe', price: 145, kind: 'tall', cold: 'frappe' }, { name: 'Affogato', price: 140, kind: 'coupe', cold: 'affogato' }, { name: 'Orange juice', price: 95, kind: 'tall', cold: 'juice' }],
  [{ name: 'Butter croissant', price: 90, pastry: 'golden' }, { name: 'Almond croissant', price: 115, pastry: 'almond' }, { name: 'Cinnamon roll', price: 110, pastry: 'cinnamon' }, { name: 'Banana bread', price: 95, pastry: 'bread' }]];
const COL = [[-2.92, -2.17], [-1.90, -1.46], [-1.40, -.92]], ROW = i => 2.476 - i * .0606, BOARD = .187;
export const mine = { drink: null, cup: null, tray: null, hot: 0, syrup: null, sips: 0, grounds: false, balm: null }; // what the visitor carries
let say = () => { }; export const onSay = f => { say = f; };

// ---------- the kit: made once, used for every drink ----------
export let K = null; const N = {}; const one = (f, l = '') => NODES.find(n => n && n.fam === f && (n.lab || '') === l);
export const wash = (c = [1, .74, .42]) => { const g = make(new T.PlaneGeometry(2, 2), 'WASH', { c, order: 8 }); g.rotation.x = Math.PI / 2; g.visible = false; g.set = v => { g.visible = v > .004; g.u.uK.value.y = v; }; return g; };
// the ground coffee that always waits behind the glass of the grinder
export function kit() {
  if (K) return K; const cans = nodes('LR194_Pote_Coffee', '').filter(n => n.lo[0] > -1.05 && n.lo[0] < -.8 && n.lo[1] < .3 && n.lo[2] < .95).sort((a, b) => b.lo[1] - a.lo[1]);
  Object.assign(N, { cans, lids: cans.map(c => nodes('LR194_Pote_Coffee', 'lid').find(l => l.el === c.el)), grinder: one('Coffee-grinder'), bin: one('Coffee-grinder', 'bin'), pf: one('LR2258_MAQUINA_DE_CAFE', 'pfL'), machine: one('LR2258_MAQUINA_DE_CAFE'), blender: one('Commercial-blender'), juicer: one('Juicer'), pumps: [0, 1, 2, 3, 4, 5].map(i => one('BAR - Syrup Station', 'pump' + i)).filter(p => (p.lo[1] + p.hi[1]) / 2 > .19).sort((a, b) => a.lo[0] - b.lo[0]) });
  const hop = new T.Group(); hop.position.set(HOP[0], HOP[1], 1.375); const pile = bed(phone ? 170 : 240, .079, ROAST.house, .012), fall = beans(phone ? 110 : 160); hop.add(pile, fall); for (let i = 0; i < fall.count; i++) hide(fall, i);
  const can = bed(150, .066, ROAST.house); can.matrixAutoUpdate = false;
  K = { hop, pile, fall, can, lid: lid(.086), pf: filter(), tamp: tamper(), a: stream(COFFEE, .08, .0017, .0011), b: stream(COFFEE, .08, .0017, .0011), milk: stream(MILK, .12, .0036, .0024), grain: stream([.066, .026, .011], .85, .011, .008, 'GRAIN'), syrup: stream([.42, .17, .03], .06, .0022, .0014), jug: jug(), row: wash(), key: wash([1, .72, .38]), mist: steam(.13, .030), blow: steam(.10, .034), saucer: saucer(.075), tin: tin() };
  for (const k in K) if (K[k].isObject3D && k !== 'pile' && k !== 'fall') { K[k].visible = false; scene.add(K[k]); }
  K.lid.visible = K.hop.visible = true; K.lid.position.set(HOP[0], HOP[1], 1.4405); cut(N.grinder.id, 1.4405); K.tamp.visible = true; K.tamp.position.set(-1.655, .285, TOP); K.tamp.add(shadow(.045, .5));
  K.key.position.set(HEAD.x, .2245, 1.316); K.key.scale.set(.016, .011, 1); const shot = K.shot = cup('espresso'); shot.g.visible = false; scene.add(shot.g);
  tick(dt => { const c = mine.cup; heat = lag(heat, c && c.g.visible ? mine.hot : 0, 1.6, dt); if (c && heat > .01) { c.g.getWorldPosition(P1); P1.z += c.z() + .004; K.mist.at(P1, heat); } else K.mist.visible = false; });
  return K;
}
let heat = 0, stopTilt; const P1 = V(), P2 = V(), P3 = V();
export function tin() {
  const g=new T.Group();
  g.add(make(lathe([[0,.0001],[.031,0],[.033,.002],[.033,.027],[.034,.028],[.033,.029],[.0315,.028],[.0315,.004],[.030,.003],[0,.003]]),'',STEEL),shadow(.05,.64));
  const cake=g.cake=make(lathe([[0,0],[.027,0],[.029,.002],[.029,.016],[.027,.018],[.019,.0188],[0,.018]]),'GRAIN',{c:[.06,.022,.009],rough:.62,t:[1280,0,0,0]});
  g.add(cake); return g;
}

// Unlock, invert, knock once. The compressed puck slides free on impact.
async function recover(c,d){
  const {pf,tin:t}=K, a=pf.position.clone(), b=t.position.clone();
  const target=V(b.x,b.y,b.z+.029), high=target.clone(); high.z+=.092;
  const {cake}=t, angle=Math.PI;
  cake.u.uC.value.set(...(d.light?[.099,.044,.016]:[.050,.018,.007]),.65);
  pf.rotation.order='ZYX';
  go(frame([b.x-.031,b.y+.013,b.z+.043],[.17,1,1.34],.224,.246),1.12);
  S.click(.34);
  await run(1.18,(_,k)=>{
    const p=smooth(.10,1,k),turn=smooth(.46,.98,k);
    pf.position.lerpVectors(a,high,p);
    pf.position.y+=.26*Math.sin(p*Math.PI);
    pf.position.z+=.14*Math.sin(p*Math.PI);
    pf.rotation.set(0,angle*turn,-.78*smooth(0,.18,k)+.21*p);
  },line);
  await run(.26,(_,k)=>pf.position.lerpVectors(high,target,k*k),line);
  S.knock(); buzz([13,45,8]); pf.fill(0); cake.visible=true;
  await run(.44,(_,k)=>{
    const q=clamp(k/.24);
    cake.position.z=mix(.029,.003,q*q)+.0014*Math.sin(Math.PI*smooth(.24,.48,k));
    pf.position.z=target.z+.059*(1-(1-k)**3)+.007*Math.sin(11*k)*(1-k);
    pf.position.y=b.y+.075*k*k;
  },line);
  const from=pf.position.clone();
  const off=V(b.x+.30,b.y+.28,b.z+.18);
  run(.63,k=>{pf.position.lerpVectors(from,off,k);pf.rotation.y=angle*(1-k);}).then(()=>{pf.visible=false;put(N.pf.id,new M4());});
}
// ---------- small helpers ----------
export const shade = (o, v) => o.traverse(x => { if (!x.u || x.material.defines.SHADOW === undefined) return; x.s0 ??= x.u.uC.value.w; x.u.uC.value.w = x.s0 * v; });
// carried by hand to a place in a low arc
export const fly = (o, to, d = .9, lift = .09, rz) => { const a = o.position.clone(), b = V().copy(to), r0 = o.rotation.z; o.visible = true; return run(d, k => { o.position.lerpVectors(a, b, k); const h = Math.sin(k * Math.PI) * lift; o.position.z += h; shade(o, 1 - clamp(h / .03)); if (rz !== undefined) o.rotation.z = mix(r0, rz, k); }); };
export const auto = { on: false }; // the shop makes the cup by itself while the visitor watches
const press = (ids, h = {}) => auto.on ? wait(.2) : new Promise(done => hands({ pick: ids && (i => ids.includes(i)), down(g) { if (ids && !ids.includes(g.hit?.id)) return false; hands(null); ghost(); buzz(10); done(g.hit); }, ...h }));
// keep the thumb down to go on; a short tap lets it finish by itself
const hold = (need, f) => new Promise(done => { let k = 0, on = false, self = auto.on, hum = 0; hands({ down() { on = true; buzz(12); }, up(g) { on = false; if (g.tap) self = true; } });
  const off = tick(dt => { const go = on || self, ready = f(k, go, dt) !== false; if (go && ready) { k = Math.min(1, k + dt / need); hum += dt; if (hum > .16) { hum = 0; buzz(9); } } if (k >= 1) { off(); hands(null); ghost(); f(1, false, dt); done(); } }); });
const upright = c => { c.g.rotation.set(0, 0, c.g.rotation.z); };

// ---------- choosing on the board ----------
const boardView = c => wide() ? frame([-1.92, BOARD, 2.36], [0, -1, -.34], 2.16, .70) : frame([[-2.52, -1.70, -1.18][c], BOARD, 2.335], [0, -1, -.42], .92, .7);
let shut = null; export const closeMenu = () => !!shut && (shut(null), true);
export async function menu() {
  kit(); let col = 0, row = null, wander = 0, moved = 0; me.busy = true; say(''); const s = begin(); go(boardView(0), 1.3); const r = K.row; r.position.y = BOARD - .022;
  const read = g => { const q = ray(g.x, g.y), t = (BOARD - q.origin.y) / q.direction.y, x = q.origin.x + q.direction.x * t, z = q.origin.z + q.direction.z * t; let c = COL.findIndex(([a, b]) => x > a - .11 && x < b + .09); if (c < 0) return null; const i = Math.round((2.476 - z) / .0606); return i >= 0 && i < MENU[c].length && Math.abs(z - ROW(i)) < .034 ? [c, i] : null; };
  const show = (p, v) => { if (!p) return r.set(0); const [a, b] = COL[p[0]]; r.position.x = (a + b) / 2; r.position.z = ROW(p[1]); r.scale.set((b - a) / 2 + .07, .034, 1); r.set(v); };
  const off = tick(dt => { if (row) return show(row, .55); wander += dt; const i = Math.floor(wander / 1.1), list = MENU[col]; show([col, i % list.length], .30 * Math.sin(wander % 1.1 / 1.1 * Math.PI)); });
  let closed = false;
  const pick = await new Promise(done => { shut = () => { closed = true; done(null); }; hands({ down(g) { const n = read(g); if (n) { row = n; S.click(.4); name(n); } }, drag(g) { if (!wide() && Math.abs(g.x - g.x0) > 54 && Math.abs(g.y - g.y0) < 46 && now - moved > .45) { col = clamp(col + (g.x < g.x0 ? 1 : -1), 0, 2); g.x0 = g.x; moved = now; g.slid = true; row = null; say(''); wander = 0; S.whoosh(.6); go(boardView(col), .55); return; } if (g.slid) return; const n = read(g); if (n && (!row || n[0] !== row[0] || n[1] !== row[1])) { row = n; S.click(.4); buzz(6); name(n); } else if (!n && row) { row = null; say(''); } },
    up(g) { if (g.cancelled) { row = null; say(''); return; } if (row && !g.slid) done(row); else if (g.tap && !read(g)) done(null); } }); });
  function name(n) { const d = MENU[n[0]][n[1]]; say(d.name, d.price); }
  hands(null); off(); if (pick) { S.soft(); buzz(18); await run(.42, k => show(pick, .55 * (1 + Math.sin(k * 3.14)) * (1 - k * k))); } r.set(0); shut = null; end(); me.busy = false; if (closed || !pick) { say(''); return null; } return MENU[pick[0]][pick[1]];
}

// ---------- one drink, start to end ----------
let job = null; export const making = () => !!job;
export function leave() { if (!job) return; cancel(job); stopTilt?.(); stopTilt = null; job = null; mine.grounds = false; clear(); hands(null); ghost(); calm(); say(''); me.busy = false; }
export function clear() { // everything back in its place
  for (const k of ['pf', 'jug', 'a', 'b', 'milk', 'grain', 'syrup', 'key', 'blow', 'can', 'saucer', 'tin']) K[k].visible = false; for (const h of hums) h.stop(); hums.clear(); if (!mine.tray) K.shot.g.visible = false; for (const n of [...N.cans, ...N.lids, N.grinder, N.blender, N.juicer, N.bin, N.pf, ...N.pumps]) put(n.id, new M4(), 0);
  K.hop.position.set(HOP[0], HOP[1], 1.375); K.lid.position.set(HOP[0], HOP[1], 1.4405); K.tamp.position.set(-1.655, .285, TOP); for (let i = 0; i < K.fall.count; i++) hide(K.fall, i); for (const o of extra) release(o); extra.clear(); if (!mine.tray && mine.cup) { release(mine.cup.g); mine.cup = null; }
}
const hums = new Set(), extra = new Set(); const sing = k => { const h = loop(k); hums.add(h); return { set: h.set, stop() { h.stop(); hums.delete(h); } }; }; const prop = o => { extra.add(o); scene.add(o); return o; };

export async function order(d) {
  kit(); drop_(); job = begin(); me.busy = true; mine.drink = d; mine.syrup = null; mine.sips = 0; mine.hot = 0; mine.grounds = false; clear(); const c = mine.cup = cup(d.kind); c.g.rotation.z = .55; scene.add(c.g); say(d.name, d.price); c.fill(0); c.g.visible = false;
  // the pass: a tray with the saucer waits where the drink will be finished
  mine.tray = null; const t = K.tray2 = prop(tray()); t.position.copy(PASS); shade(t, 1);
  if(d.cold!=='juice'){
    K.tin.position.set(PASS.x+.100,PASS.y-.066,TOP+t.top);
    K.tin.rotation.set(0,0,0); K.tin.visible=true;
    K.tin.cake.visible=false; K.tin.cake.position.set(0,0,.003);
    shade(K.tin,1); glow(K.tin,0); setId(K.tin,0);
  } if (!c.glass) { K.saucer.visible = true; K.saucer.position.set(PASS.x, PASS.y, PASS.z + t.top); }
  if (d.cold === 'juice') await juice(c); else {
    if (d.milk) { c.g.visible = true; c.g.position.set(-.44, .30, TOP); }
    await round(d); await grind(await fill(d)); const b = d.cold ? K.shot : c; await lock(b, d); await brew(b, d); if (d.milk) { await froth(d); await art(c, d); } else if (d.cold === 'iced') await iced(c); else if (d.cold === 'frappe') await frappe(c); else if (d.cold === 'affogato') await affogato(c); else await place(c, d);
  }
  if(mine.grounds) await recover(c, d);
  await finish(c, d); end(); job = null; return true;
}
// Rebuild a served espresso directly on the counter before the room is shown.
export function served(table, yaw) {
  kit();
  const d = MENU[0][0], c = cup(d.kind), t = tray();
  Object.assign(mine, { drink:d, cup:c, tray:t, hot:.9, full:d.shot, grounds:true, sips:0 });
  c.fill(d.shot); crema(c,1); c.top.u.uT.value.z = 1.45;
  c.g.rotation.z = .55; c.g.position.z = t.top + K.saucer.top;
  K.saucer.visible = K.tin.visible = K.tin.cake.visible = true;
  K.saucer.position.set(0,0,t.top); K.tin.position.set(.1,-.066,t.top);
  K.tin.cake.position.set(0,0,.003);
  t.add(K.saucer, K.tin, c.g); t.position.set(...table);
  t.rotation.z = yaw + Math.PI/2; scene.add(t);
}
// puts the last drink away before a new one is made
export function drop_() {
  if(mine.balm){mine.balm.map.dispose();mine.balm=null;}
  if(K.tin.sample) K.tin.sample.visible=false;
  scene.add(K.saucer, K.tin); K.saucer.visible = K.tin.visible = false;
  release(mine.cup?.g); release(mine.tray);
  mine.cup = mine.tray = K.tray2 = null;
}

// round the end of the bar to the barista's side
const beansView = () => wide() ? frame([-1.05, .10, 1.04], [.05, 1, .95], .8, .46) : frame([-.98, .11, 1.02], [.05, 1, 1.05], .50, .5), pourView = () => frame([HOP[0] + .085, HOP[1] + .02, 1.455], [.10, 1, .68], .40, .40), syrupView = () => frame([-.80, .16, 1.03], [.04, 1, 1.0], .50, .46);
async function round(d) { const to = auto.on ? grindView() : d.milk ? syrupView() : beansView(); to.look = [-1.2, .1, 1.15]; await go(to, 3.3, [[-2.0, -1.9, 1.62], [-.35, -1.5, 1.72], [.55, .1, 1.80], [.1, .95, 1.72]]); }

// ---------- syrup, if you like, then beans into the hopper ----------
export const SYRUP = [['Hazelnut', [.30, .10, .015]], ['Caramel', [.42, .17, .025]], ['Vanilla', [.58, .33, .09]]];
async function fill(d) {
  if (auto.on) { paint(ROAST.house); K.hop.position.z = 1.410; return ROAST.house; }
  const i = d.light ? 1 : 0, n = N.cans[i], l = N.lids[i], cans = N.cans.flatMap((c, j) => [c.id, N.lids[j].id]), c0 = [(n.lo[0] + n.hi[0]) / 2, (n.lo[1] + n.hi[1]) / 2, n.lo[2]], roast = d.light ? ROAST.light : ROAST.house; paint(roast);
  const mouth = V(c0[0], c0[1], 1.06); hint([n, l], .55);
  if (d.milk) { const all = [0, 1, 2, 3, 4, 5].map(i => one('BAR - Syrup Station', 'pump' + i)), pump = all.map(p => p.id), like = id => { const x = all[pump.indexOf(id)].lo[0]; return N.pumps.reduce((a, p, i) => Math.abs(p.lo[0] - x) < Math.abs(N.pumps[a].lo[0] - x) ? i : a, 0); }; hint(N.pumps, .32); ghost(() => mouth); const h = await press([...cans, ...pump]); if (pump.includes(h.id)) { calm(N.pumps); await dose(like(h.id)); ghost(() => mouth, null, 2.7, 1.2); await press(cans); } }
  else { ghost(() => mouth); await press(); } calm(); go(pourView(), 1.25);
  const { can, hop, fall, pile } = K, cnt = fall.count, slot = [], from = V(), to = V(), born = []; for (let j = 0; j < cnt; j++) { const a = j * 2.39996, r = .070 * Math.sqrt(rnd(j + 40)); slot.push([Math.cos(a) * r, Math.sin(a) * r, .0034 + .012 * (1 - (r / .079) ** 2)]); born.push(1.32 + j / cnt * 1.05 + rnd(j) * .05); }
  can.visible = true; S.wood(.5); const pv = [-.075, 0, .18], a = [c0[0] + pv[0], c0[1], c0[2] + pv[2]], b = [HOP[0] + .045, HOP[1] + .01, 1.505], m = new M4(), up = [(a[0] + b[0]) / 2 + .1, .17, 1.66]; let heard = 0;
  fly(K.lid, V(HOP[0], -.36, .902), .8, .12);
  await run(3.35, (_, k) => { const t = k * 3.35, o = ease(clamp(t / .42)) * (1 - ease(clamp((t - 2.95) / .38))); put(l.id, at3(0, .19 * o, -.182 * o + Math.sin(o * Math.PI) * .05)); const g = ease(clamp((t - .30) / .85)) * (1 - ease(clamp((t - 2.42) / .75))), th = -2.02 * smooth(.92, 1.42, t) * smooth(2.62, 2.32, t), q = (1 - g) ** 2, w = 2 * g * (1 - g), e = g * g;
    m.makeTranslation(a[0] * q + up[0] * w + b[0] * e, a[1] * q + up[1] * w + b[1] * e, a[2] * q + up[2] * w + b[2] * e).multiply(new M4().makeRotationY(th + Math.sin(t * 31) * .02 * (th < -1.4 ? 1 : 0))).multiply(at3(-a[0], -a[1], -a[2])); put(n.id, m); can.matrix.copy(m).multiply(at3(c0[0], c0[1], 1.068 - .10 * smooth(1.3, 2.3, t)));
    const full = smooth(1.45, 2.5, t); hop.position.z = mix(1.375, 1.410, full); from.set(b[0] - HOP[0], b[1] - HOP[1], b[2] - hop.position.z); for (let j = 0; j < cnt; j++) { const u = t - born[j]; if (u < 0 || u > .75) continue; to.set(...slot[j]); P1.copy(from); P1.y += (rnd(j + 3) - .5) * .07; P1.x += (rnd(j + 6) - .5) * .014; drop(fall, j, P1, to, u, .19, .009); if (u > .19 && now - heard > .035) { heard = now; S.bean(rnd(j) * .8 + .3); } } }, line);
  put(n.id, new M4()); put(l.id, new M4()); can.visible = false; S.wood(.4); buzz(14); return roast;
}
function paint(c) { for (const b of [K.pile.beans, K.fall, K.can.beans]) b.u.uC.value.set(...c, .34); const g = c.map((x, i) => x * [1.15, 1.08, 1][i]); for (const o of [K.pf.dose, K.grain]) o.u.uC.value.set(...g, .85); }
async function dose(i) { const p = N.pumps[i], c = mine.cup, x = (p.lo[0] + p.hi[0]) / 2, y = p.hi[1]; mine.syrup = SYRUP[i][0]; say(mine.syrup); K.syrup.u.uC.value.set(...SYRUP[i][1], .06); await fly(c.g, V(x, y + .012, TOP + .19), .7, .05); const from = V(x, y + .004, p.hi[2] - .035), to = V(x, y + .012, TOP + .197);
  await run(1.15, (_, k) => { const s = Math.sin(clamp(k / .62) * Math.PI); put(p.id, at3(0, 0, -.022 * s)); K.syrup.flow(from, to, smooth(.55, .8, k), smooth(.10, .28, k)); if (c.body) return; c.fill(.05 * smooth(.2, .8, k)); c.top.u.uC.value.set(...SYRUP[i][1], .06); }, line); K.syrup.visible = false; S.drip(); buzz(10); put(p.id, new M4()); await fly(c.g, V(-.44, .30, TOP), .6, .02); say(mine.drink.name, mine.drink.price); }

// ---------- grinder ----------
const grindView = () => frame([-1.654, .02, 1.225], [.12, 1, .98], .34, wide() ? .50 : .62);
async function grind(roast) {
  const { pf, grain, hop } = K;  pf.visible = true; pf.rotation.set(0, 0, 0); pf.position.copy(BIN); pf.fill(0); if (!auto.on) await go(grindView(), 1.15);
  hint(N.grinder, .4); ghost(() => P2.set(BIN.x, .1, 1.18)); const hum = sing('grind'); let s = 0, off = 0; const a = V(BIN.x, BIN.y, 1.066), b = V();
  await hold(2.35, (k, on, dt) => { if (on) calm(N.grinder); s = lag(s, on ? 1 : 0, 10, dt); off += dt; const j = s * .0011, jx = Math.sin(off * 197) * j, jy = Math.cos(off * 163) * j; put(N.grinder.id, at3(jx, jy, 0)); pf.position.set(BIN.x + jx, BIN.y + jy, BIN.z); hop.position.set(HOP[0] + jx, HOP[1] + jy, mix(1.410, 1.372, k)); hop.rotation.z += dt * s * .5; pf.fill(k); b.set(BIN.x + jx, BIN.y, BIN.z - .02 + .028 * k); grain.flow(a, b, 0, s, 1); hum.set(s * .75, k); });
  hum.stop(); grain.visible = false; put(N.grinder.id, new M4(), 0); S.click();
  // out, onto the counter, and one firm press
  const rest = V(-1.79, .285, TOP + .057), t = K.tamp; go(frame([-1.755, .25, 1.0], [.08, 1, .95], .34, .32), .8); await fly(pf, rest, .65, .03); S.stone(.6); await fly(t, V(rest.x, rest.y, rest.z + .05), .5, .07);
  await run(.75, (_, k) => { const p = smooth(0, .4, k), u = smooth(.62, 1, k), z = mix(.012, -.0065, p); t.position.z = rest.z + z + .05 * (1 - p) + .05 * u; pf.fill(1, smooth(.18, .42, k)); if (p > .98 && !t.hit) { t.hit = true; S.clunk(); buzz(25); } }, line); t.hit = false; fly(t, V(-1.655, .285, TOP), .5, .03);
}

// ---------- handle into the machine ----------
async function lock(c, d) {
  const { pf } = K, home = pf.position.clone(), cup0 = V(-2.10, .297, TOP); put(N.pf.id, new M4().makeScale(0, 0, 0)); if (!c.g.visible) { c.g.position.copy(cup0); c.fill(0); c.g.visible = true; shade(c.g, 1); } else fly(c.g, cup0, 1.1, .05); c.g.rotation.z = .55;
  await go(frame([-1.935, .19, 1.10], [.10, 1, .92], .48, .42), 1.0); let p = home.clone(), want = home.clone(), on = false, self = auto.on ? .001 : 0, in_ = false, ang = -.95, q = 0, x0 = 0;
  const plane = (x, z) => { const e = Math.hypot(x - HEAD.x, z - HEAD.z); return HEAD.y + (home.y - HEAD.y) * smooth(0, .20, e) + .085 * Math.exp(-(((x - WAND.x) / .075) ** 2)) * smooth(TOP + .06, 1.10, z) * smooth(.03, .15, e); }; const scale = () => { const s = spot(V(-1.9, .2, 1.1))[0], e = spot(V(-2.0, .2, 1.1))[0]; return .1 / (e - s); };
  ghost(() => home, () => HEAD); glow(pf, .10); K.key.position.set(HEAD.x, HEAD.y + .035, HEAD.z - .012); K.key.scale.set(.045, .045, 1);
  let gx = 0;
  await new Promise(ok => { hands({ down(g) { on = true; x0 = gx = g.x; }, drag(g) { gx = g.x; if (in_) { q = clamp((g.x - x0) / 95); return; } const s = scale(); want.x = clamp(want.x - g.dx * s, -2.45, -1.45); want.z = clamp(want.z - g.dy * s, TOP + .057, HEAD.z + .02); }, up(g) { on = false; if (g.tap) self = self || .001; else if (!in_) want.copy(home); } });
    const off = tick(dt => { if (self) { self += dt; if (!in_) { const k = ease(clamp(self / 1.0)), w = 2 * k * (1 - k); want.set((1 - k) ** 2 * home.x + w * -1.96 + k * k * HEAD.x, 0, (1 - k) ** 2 * home.z + w * 1.16 + k * k * HEAD.z); } else q = Math.min(1, q + dt / .55); }
      if (!in_) { K.key.set(.16 + .10 * Math.sin(now * 3)); p.x = lag(p.x, want.x, self ? 40 : 20, dt); p.z = lag(p.z, want.z, self ? 40 : 20, dt); p.y = plane(p.x, p.z); const e = Math.hypot(p.x - HEAD.x, p.z - HEAD.z); pf.position.copy(p); pf.rotation.z = -.95 * smooth(.34, .08, e); if (e < .058) { in_ = true; K.key.set(0); q = 0; x0 = gx; S.click(); buzz(15); ghost(() => P2.set(HEAD.x + .14, .26, 1.19), () => P3.set(HEAD.x - .02, .32, 1.19), 2.2, .9); } return; }
      pf.position.lerp(HEAD, 1 - Math.exp(-22 * dt)); ang = lag(ang, mix(-.95, 0, q), 24, dt); pf.rotation.z = ang; if (q >= 1 && ang > -.03) { off(); ok(); } }); });
  hands(null); ghost(); pf.position.copy(HEAD); pf.rotation.z = 0; glow(pf, 0); S.clunk(); buzz([20, 40, 30]);
}

// ---------- two streams ----------
async function brew(c, d) {
  const { a, b, key } = K, under = V(HEAD.x, HEAD.y, GRID); go(frame([HEAD.x, HEAD.y, 1.175], [-.60, 1, .78], .21, .30), .95); await fly(c.g, under, .8, .06); S.stone(.7);
  key.position.set(HEAD.x, .2245, 1.316); key.scale.set(.020, .014, 1); const pulse = tick(() => key.set(.26 + .14 * Math.sin(now * 3.4))); ghost(() => key.position); await press(); pulse(); S.click(); key.set(.45);
  const pump = sing('pump'), fall = sing('pour'), tips = [V(HEAD.x - .014, HEAD.y, HEAD.z - .058), V(HEAD.x + .014, HEAD.y, HEAD.z - .058)], shot = d.cold ? .72 : d.shot, base = c.level, T0 = 5.2;
  const drops=[a,b].map(()=>prop(make(ball(.002,16,12),'',{c:[.24,.075,.012],rough:.09})));
  const u=c.top.u, local=c.g.rotation.z;
  u.uL.value[3].set(0,0,0,0); u.uT.value.z=0;
  const serve=frame([HEAD.x,HEAD.y,GRID+c.h*.84],[-.55,1,.87],c.glass?.158:.144,.174);
  go(serve,1.7);
  crema(c, 0); mine.hot = 0; const warm = c === mine.cup;
  await run(T0, (_, k) => { const t = k * T0, on = smooth(.0, .3, t) * smooth(5.0, 4.6, t), l = base + (shot - base) * smooth(.9, 4.9, t) ** .9; c.fill(l); crema(c, smooth(.94, 3.44, t));
    const press=smooth(.75,1.24,t)*smooth(4.98,4.32,t);
    const edge=Math.min(.014,c.top.scale.x*.62), ratio=edge/Math.max(c.top.scale.x,.001);
    u.uS.value.set(ratio*Math.cos(local),-ratio*Math.sin(local),press,2);
    u.uT.value.z=1.45*smooth(.91,5.15,t);
    u.uL.value[3].x=.42*Math.sin(t*2)*press;
     for (const [i, s] of [a, b].entries()) { P1.set(HEAD.x + (i ? 1 : -1) * edge, HEAD.y, GRID + c.z());
      const drop=drops[i], end=t>2, phase=t-(end?4.69:.41)-.11*i;
      const fallTime=clamp((phase-.22)/.133);
      drop.position.lerpVectors(tips[i],P1,fallTime*fallTime);
      drop.scale.set(1,1,1+.5*Math.sin(fallTime*Math.PI)).multiplyScalar(smooth(0,.21,phase)*smooth(.37,.342,phase));
      drop.visible=phase>0&&phase<.37;
      if(end && phase>.355 && !drop.hit){drop.hit=true; S.drip(.65); }
      if(end && phase>.33) u.uS.value.z+=.45*Math.exp(-15*(phase-.33));
      s.u.uW.value.x=.0016*(.82+.18*press+.07*Math.sin(t*17+i));
       s.flow(tips[i], P1, smooth(4.55, 4.95, t + i * .07), smooth(.7, 1.0, t - i * .06), .8); s.u.uC.value.set(...COFFEE.map((x, j) => mix(x * 1.1, [.30, .125, .036][j], smooth(1.4, 3.6, t))), .08); }
    pump.set(on * .8,k); fall.set(.35 * smooth(.9, 1.4, t) * smooth(4.9, 4.4, t), l); if (warm) mine.hot = .75 * smooth(1.6, 4, t); key.set(.45 * smooth(5, 4.5, t)); }, line); pump.stop(); fall.stop(); a.visible = b.visible = false; key.set(0); u.uS.value.z=0; mine.grounds = true; await wait(.26);
}
function crema(c, v) { c.top.u.uC.value.set(...COFFEE, .06); c.top.u.uT.value.set(v, 0, c.top.u.uT.value.z, 0); if (c.body) c.tint([.045, .013, .005, 0], [.05, .015, .006, .62], [.30, .135, .045, .90 - .1 * v], [.40, .19, .065, .99]); }

// ---------- steam wand ----------
let foam = null; function froth_() { if (foam) return foam; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const r = 8 + rnd(i) * 118, a = rnd(i + 200) * 6.28, l = .5 + rnd(i + 90) * 1.3, v = 151 + rnd(i + 7) * 86 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + rnd(i + 11) * 5; g.beginPath(); for (let t = 0; t <= 1; t += .1) g.lineTo(128 + Math.cos(a + t * l) * (r - t * r * .22), 128 + Math.sin(a + t * l) * (r - t * r * .22)); g.stroke(); } foam = new T.CanvasTexture(c); return foam; }
async function froth(d) {
  const { jug: j, blow } = K, low = V(WAND.x + .004, WAND.y + .012, TOP), high = V(WAND.x + .004, WAND.y + .012, WAND.z - .050); j.visible = true; j.position.set(-1.62, .30, TOP); j.rotation.set(0, 0, .45); j.fill(.40); j.milk.rotation.set(0, 0, 0); j.milk.u.uMap.value = froth_(); j.milk.u.uT.value.set(0, 0, 0, 1); shade(j, 1);
  go(frame([WAND.x - .003, WAND.y, 1.055], [.08, .72, 1.12], .225, .32), 1.0); await fly(j, low, .9, .05); glow(j, .12); ghost(() => P2.copy(j.position).add(V(0, 0, .06))); const hum = sing('steam'); let h = 0, v = 0, spin = 0;
  await hold(2.8, (k, on, dt) => { if (on) glow(j, 0); h = lag(h, on ? 1 : 0, 7, dt); const s = smooth(.8, .97, h); v = lag(v, s, 6, dt); j.position.lerpVectors(low, high, h); j.position.x += Math.sin(now * 90) * .0004 * s; shade(j, 1 - clamp(h * 4)); spin -= dt * v * (2.4 + 3.2 * k); j.milk.u.uS.value.set(.10,.035,v,1); j.milk.rotation.z = spin; j.fill(.40 + .30 * k); P1.copy(j.position); P1.z += .092; blow.at(P1, v * .9); hum.set(v * .8, k); return s > .5; });
  hum.stop(); j.milk.u.uS.value.z=0; await run(.55, k => { j.position.lerpVectors(high, low, k); shade(j, k); blow.at(P1, .9 * (1 - k)); }); blow.visible = false; S.stone(.8); buzz(20); S.stone(.5);
}

// ---------- the drawing on the milk: every drop pushes the ones before it outwards ----------
const AN = phone ? 384 : 512, OPS = 64; let A = null;
function canvas() { if (A) return A; const rt = new T.WebGLRenderTarget(AN, AN, { depthBuffer: false }), u = { uOp: { value: Array.from({ length: OPS }, () => new T.Vector4()) }, uN: { value: 0 }, uLeaf: { value: new T.Vector3() }, uPull: { value: new T.Vector4() } };
  const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, uniforms: u, vertexShader: 'in vec3 position; out vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform vec4 uOp[${OPS}], uPull; uniform int uN; uniform vec3 uLeaf;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ vec2 p = v, d = uPull.xy; if (uPull.z > 0.) { vec2 s = vec2(-d.y, d.x); float x = dot(p, s), y = dot(p, d), r = dot(p, p); p -= d * uPull.z * exp(-abs(x) / .13) * max(0., 1. - r); p -= s * x * -.10 * uPull.z * smoothstep(-.2, .8, y); }
      p += (vec2(n(p * 5.), n(p * 5. + 9.)) - .5) * .035; float c = 0., a = 1.; for (int i = uLeaf.z>.20 ? -1 : uN - 1; i >= 0; i--) { vec2 q = p - uOp[i].xy; float l = dot(q, q), r = uOp[i].z, e = .012, w = 1. - smoothstep(r - e, r + e, sqrt(l)); c += a * w * uOp[i].w; a *= 1. - w; if (a < .01) break; p = uOp[i].xy + q * sqrt(max(0., 1. - r * r / max(l, 1e-6))); }
      float m = smoothstep(.60, .92, n(p * vec2(4., 9.) + n(p * 6.) * 2.)) * .30; c += a * m;
      // On the guided pour, each swing lays down one tapering fold. A thin
      // stream through the middle draws the paired folds into a rosetta.
      if(uLeaf.z>0.){
        vec2 D=uLeaf.xy;
        float finish=uPull.z/.62;
        vec2 q=v+vec2(n(v*8.),n(v*10.+3.))*.027-.0135;
        float x=dot(q,vec2(-D.y,D.x)),y=dot(q,D);
        float w=abs(x),leaf=0.,shade=0.;
        for(int j=0;j<7;j++){
          float i=float(j), cy=.55-i*.123;
          float len=.54-.026*i+.058*sin(i*.87);
          float t=w/len, spread=sqrt(max(0.,1.-t*t));
          float arch=(.25+.05*sin(i))*(1.-spread)+.067*t;
          float mid=cy-arch-.048*(1.-finish)*exp(-w*9.);
          float thick=(.042+.011*sin(t*5.))*spread;
          float stage=(uLeaf.z*8.-i)-(x>0.?.5:0.);
          float along=t;
          float ink=smoothstep(along*.39,along*.39+.16,stage)*smoothstep(1.,.97,t);
          leaf=max(leaf,ink*smoothstep(thick+.011,thick-.011,abs(y-mid)));
          shade=max(shade,ink*smoothstep(thick+.052,thick,abs(y-mid)));
        }
        float y0=y+.43;
        float bud=length(vec2(x*1.12,y0-.052+sqrt(w)*.26));
        leaf=max(leaf,smoothstep(.19,.167,bud)*smoothstep(.86,.995,uLeaf.z));
        float vein=smoothstep(.027,.005,w)*smoothstep(-.5,-.38,y)*smoothstep(.72,.60,y)*smoothstep(y,y+.18,finish*1.53-.6);
        float layer=mix(.64*min(c,.33),.055,shade);
        c=mix(c,mix(layer,.97,max(leaf,vein)),smoothstep(.01,.19,uLeaf.z));
      }
      o = vec4(c, c, c, 1.); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; A = { rt, u, ops: [], q, cam: new T.Camera(), draw() { const n = Math.min(OPS, this.ops.length), o = this.ops.slice(-OPS); for (let i = 0; i < n; i++) u.uOp.value[i].set(...o[i]); u.uN.value = n; gl.setRenderTarget(rt); gl.render(q, this.cam); gl.setRenderTarget(null); }, wipe() { this.ops.length = 0; u.uLeaf.value.set(0,0,0); u.uPull.value.set(0, 1, 0, 0); this.draw(); } }; return A; }
// how the hand moves when the visitor lets it pour by itself; q runs 0..1 over the drawing part
const HAND = { heart: q => [0, .02 - .16 * q], dot: () => [0, -.05], tulip: q => [0, [.34, .06, -.24][Math.min(2, q * 3 | 0)] - .02], rosetta: q => [Math.sin(q * 49) * .50 * (1-q**3),.54-.99*q] };
async function art(c, d) {
  const { jug: j, milk } = K, R = c.r, An = canvas(); An.wipe(); const u = c.top.u, tz = K.tray2.top + K.saucer.top, seat = V(PASS.x, PASS.y, TOP + (c.glass ? K.tray2.top : tz)), stand = V(PASS.x - .245, PASS.y + .04, TOP); u.uMap.value = An.rt.texture; u.uT.value.z=0; go(frame([PASS.x - .013, PASS.y, TOP + .059], [.02, .56, 1.0], c.glass?.166:.192, .22), 1.35); fly(j, stand, 1.25, .10, 0); await fly(c.g, seat, 1.2, .10, .55); S.cup(.7);
  let on = false, self = false, up = 0, tilt = 0, k = 0, px = 0, py = 0, qx = 0, qy = 0, since = 0, idle = 9, roll = 0; const lift = V(), base = c.level, fullAt = c.glass ? .93 : .96, hum = sing('pour'), rot = c.g.rotation.z, lip = V(), cs = Math.cos(rot), sn = Math.sin(rot), loc = (x, y) => [x * cs + y * sn, -x * sn + y * cs];
  const lean = stopTilt = tiltPhone(v => { roll = v; }); ghost(() => P2.set(PASS.x + .02, PASS.y + .05, seat.z + .05), () => P3.set(PASS.x - .02, PASS.y - .03, seat.z + .05)); glow(j, .12);
  hands({ down() { on = true; buzz(10); }, drag(g) { const s = 1 / (spot(P2.set(PASS.x - R, PASS.y, seat.z + c.h))[0] - spot(P3.set(PASS.x, PASS.y, seat.z + c.h))[0]); px = clamp(px - g.dx * s, -.62, .62); py = clamp(py + g.dy * s * 1.25, -.62, .62); }, up(g) { on = false; if (g.tap) self = true; } });
  await new Promise(done => { const off = tick(dt => { const pour = self ? 1 : on ? 1 : roll; idle = pour > .05 ? 0 : idle + dt; if (pour) glow(j, 0); up = lag(up, idle < .8 ? 1 : 0, 6, dt); tilt = lag(tilt, idle < .1 ? Math.max(.55, pour) : 0, 5, dt); const flow = smooth(.62, .95, tilt) * smooth(.75, .97, up); k = Math.min(1, k + dt * flow / 5.2); const first = .40, q = clamp((k - first) / (1 - first));
      if (self) { if(d.art==="rosetta") An.u.uLeaf.value.set(...loc(0,1),q); const t = k < first ? [Math.cos(k * 40) * .30, Math.sin(k * 40) * .30] : HAND[d.art](q); px = lag(px, t[0], d.art === 'rosetta' ? 30 : 7, dt); py = lag(py, t[1], 9, dt); } qx = lag(qx, px, 14, dt); qy = lag(qy, py, 14, dt);
      const l = base + (fullAt - base) * k; c.fill(l); const z = seat.z + c.z(), rr = c.top.scale.x, hgt = mix(.075, .024, smooth(first - .06, first + .06, k)); const th = tilt * (1.02 + .35 * k); lip.set(seat.x + qx * rr - .004, seat.y + qy * rr, z + hgt); lift.copy(j.lip).applyAxisAngle(Y, th); lift.set(lip.x - lift.x, lip.y - lift.y, lip.z - lift.z); j.position.lerpVectors(stand, lift, ease(up)); j.position.z += Math.sin(clamp(up) * Math.PI) * .05; j.rotation.set(0, th, 0); shade(j, 1 - clamp(up * 5)); j.fill(mix(.70, .16, k)); j.milk.rotation.set(0, -th * .9, 0); j.milk.scale.x /= Math.max(Math.cos(th * .9), Math.sin(th * .9)); j.milk.position.z = Math.max(j.milk.position.z, .046 * Math.sin(th * .9));
      P1.set(seat.x + qx * rr, seat.y + qy * rr, z); milk.flow(lip, P1, 0, flow, .55);
      const center=loc(qx,qy);
      u.uS.value.set(...center,flow*(.84-.4*k),1); milk.u.uW.value.x = .0016 + .0026 * flow; hum.set(flow * .55, l); u.uT.value.x = 1 - .55 * k; u.uT.value.y = .52 * smooth(0, first + .15, k); u.uT.value.w = Math.max(smooth(.04, .3, k) * .5, smooth(first - .02, first + .06, k)); mine.hot = .8; if (c.body) coat(c, k);
      since += dt; if (flow > .3 && since > .05) { const elapsed=Math.min(.12,since); since = 0; const [lx, ly] = center, last = An.ops.at(-1), white = k > first ? 1 : .20, g = k > first ? (d.art === 'dot' ? .0026 : d.art === 'rosetta' ? .0030 : .0044) : .0016; if (last && last[3] === white && Math.hypot(last[0] - lx, last[1] - ly) < last[2] * .42) last[2] = Math.sqrt(last[2] ** 2 + g * flow * elapsed / .063); else An.ops.push([lx, ly, (k > first ? .075 : .05)*Math.sqrt(elapsed/.063), white]); An.draw(); }
      if (k >= 1) { off(); done(); } }); });
  hands(null); ghost(); lean(); stopTilt = null; hum.stop(); u.uS.value.z=0; milk.visible = false; const p0 = j.position.clone(), t0 = j.rotation.y, dir = loc(0, 1), P = An.u.uPull.value; // one stroke through the middle, towards you
  if(An.u.uLeaf.value.z>0) An.u.uLeaf.value.z=1;
  await run(.85, k => { P.set(dir[0], dir[1], (d.art==="dot"?.18:.62) * smooth(.05, .8, k), 0); An.draw(); j.rotation.y = mix(t0, 0, k); j.milk.rotation.y = -mix(t0, 0, k); j.position.lerpVectors(p0, stand, smooth(.35, 1, k)); j.position.z += Math.sin(smooth(.35, 1, k) * Math.PI) * .03; j.fill(.16); shade(j, smooth(.9, 1, k)); }, line); S.stone(.5);
}
const Y = V(0, 1, 0); const coat = (c, k) => { const e = [.05, .015, .006], m = [.36, .175, .075], f = [.78, .62, .45], b = e.map((x, i) => mix(x, [.30, .115, .040][i], k)); c.tint([...b, 0], [...e.map((x, i) => mix(x, m[i], smooth(0, .7, k))), .55], [...f.map((x, i) => mix([.30, .135, .045][i], x, smooth(.2, .9, k))), .95 - .04 * k]); };
// where the phone allows it without asking, leaning it pours too
function tiltPhone(f) { const D = window.DeviceOrientationEvent; if (!phone || !D || D.requestPermission) return () => { }; let z = null; const h = e => { const v = wide() ? e.beta : e.gamma; if (v === null) return; z ??= v; f(smooth(13, 34, Math.abs(v - z))); }; addEventListener('deviceorientation', h); return () => removeEventListener('deviceorientation', h); }

// ---------- the rest of the card ----------
async function place(c, d) { const seat = V(PASS.x, PASS.y, TOP + K.tray2.top + K.saucer.top); go(frame([PASS.x, PASS.y, TOP + .04], [.05, .9, .85], .25, .26), 1.35); await fly(c.g, seat, 1.25, .10, .55); S.cup(.8); }
const spillInto = async (from, seat, c, f, sec = 2.4) => { // the small cup tips its espresso over what is in the glass
  const g = from.g, stand = V(PASS.x - .235, PASS.y + .05, TOP); fly(g, stand, 1.2, .09, Math.PI); await wait(1.25); g.rotation.order = 'ZYX'; glow(g, .10); ghost(() => P2.copy(stand).add(V(0, 0, .05)), () => P3.set(seat.x, seat.y, seat.z + c.h)); let up = 0, th = 0; const lip = V(), l0 = from.level, s = K.a, hum = sing('pour'), a = V(), b = V();
  await hold(sec, (k, on, dt) => { if (on) glow(g, 0); up = lag(up, on ? 1 : 0, 6, dt); th = lag(th, on && up > .7 ? mix(.95, 1.75, k) : 0, 6, dt); const flow = smooth(.75, .95, th), L = V(from.r, 0, from.h).applyAxisAngle(Y, th); lip.set(seat.x - .012, seat.y, seat.z + c.h + .022); P1.set(lip.x - L.x, lip.y, lip.z - L.z); g.position.lerpVectors(stand, P1, up); g.position.z += Math.sin(up * Math.PI) * .03; g.rotation.set(0, th, 0); g.scale.set(1, 1, 1); shade(g, 1 - clamp(up * 5)); from.fill(l0 * (1 - k * .97)); from.top.rotation.y = -th * .8; f(k * (flow > .1 ? 1 : 1), flow); a.copy(lip); b.set(seat.x + .004, seat.y, seat.z + (c.pour ?? c.z())); s.u.uC.value.set(.10, .036, .012, .08); s.flow(a, b, 0, flow, .7); hum.set(flow * .4, k); return flow > .4; });
  s.visible = false; hum.stop(); const p0 = g.position.clone(), t0 = th; await run(.6, k => { g.rotation.y = mix(t0, 0, k); g.position.lerpVectors(p0, stand, k); shade(g, smooth(.9, 1, k)); }); from.top.rotation.y = 0; S.cup(.5); };
async function iced(c) { const seat = V(PASS.x, PASS.y, TOP + K.tray2.top); c.g.visible = true; c.g.position.copy(seat); c.g.rotation.z = 0; shade(c.g, 1); const cubes = ice(5); c.g.add(cubes); const lay = [.030, .052, .074, .096, .112]; cubes.children.forEach((m, i) => { m.at = lay[i]; m.position.set((rnd(i + 2) - .5) * .022, (rnd(i + 5) - .5) * .022, .30); m.visible = false; }); milky(c, 0); c.fill(0); const { jug: j, milk } = K, stand = V(PASS.x + .24, PASS.y + .02, TOP);
  go(frame([PASS.x - .02, PASS.y, TOP + .10], [.05, 1, .40], .36, .34), 1.4); await wait(1.2); cubes.children.forEach((m, i) => { wait(.13 * i).then(() => { m.visible = true; run(.26, k => { m.position.z = mix(.24, m.at * .82, k * k); }, line).then(() => { S.glass(.7); buzz(6); }); }); }); await wait(.95);
  j.visible = true; j.rotation.set(0, 0, 0); j.position.copy(stand); j.rotation.z = Math.PI; j.rotation.order = 'ZYX'; shade(j, 1); j.fill(.6); j.milk.u.uMap.value = froth_(); const hum = sing('pour'), lip = V(PASS.x + .010, PASS.y, seat.z + c.h + .03), a = stand.clone(), L = V();
  await run(2.5, (_, k) => { const up = smooth(0, .2, k) * smooth(1, .84, k), th = 1.25 * smooth(.10, .28, k) * smooth(.86, .74, k), flow = smooth(.85, 1.1, th); L.copy(j.lip).applyAxisAngle(Y, th); L.x *= -1; P1.set(lip.x - L.x, lip.y, lip.z - L.z); j.position.lerpVectors(a, P1, up); j.rotation.set(0, th, Math.PI); shade(j, 1 - clamp(up * 5)); c.fill(.70 * smooth(.24, .78, k)); cubes.children.forEach(m => { m.position.z = mix(m.at * .82, m.at, smooth(.24, .78, k)); }); P2.set(seat.x - .002, seat.y, seat.z + c.z()); milk.flow(lip, P2, smooth(.76, .84, k), smooth(.22, .30, k), .6); hum.set(flow * .5, k); }, line); milk.visible = false; hum.stop(); j.rotation.order = 'XYZ'; j.visible = true;
  await spillInto(K.shot, seat, c, k => { c.fill(mix(.70, .94, k)); milky(c, k); cubes.children.forEach((m, i) => { m.position.z = m.at + .010 * k + Math.sin(now * 3 + i) * .0012; }); }); c.ice = cubes; }
const milky = (c, k) => { const w = [.86, .77, .63], dark = [.105, .034, .012], mid = [.44, .225, .10]; c.tint([...w, 0], [...w.map((x, i) => mix(x, mix(x, mid[i], .55), smooth(.1, .8, k))), .42], [...w.map((x, i) => mix(x, mid[i], smooth(0, .6, k))), .60], [...w.map((x, i) => mix(x, dark[i], smooth(0, .4, k))), .82]); c.body.u.uT.value.set(.05 + .4 * k * (1 - k), .10, .10, 0); c.top.u.uC.value.set(...w.map((x, i) => mix(x, dark[i], smooth(0, .35, k))), .08); c.top.u.uT.value.set(.25 * k, 0, now * .1, 0); };

async function affogato(c) { // soft ice cream first, then the espresso over it
  const under = V(-1.077, 2.395, 1.078), nozzle = V(-1.077, 2.40, 1.292), cream = c.cream = whip(.030, .044), s = stream([.90, .83, .72], .42, .0085, .0078, '', .4); prop(s); c.g.visible = true; c.g.position.copy(under); shade(c.g, 1); c.fill(0); c.g.add(cream); cream.position.z = .040; cream.scale.setScalar(.001); fly(K.shot.g, V(PASS.x - .235, PASS.y + .05, TOP), 1.4, .1);
  await go(frame([-1.077, 2.40, 1.19], [0, -1, .30], .30, .36), 1.8, [[-1.9, 1.35, 1.5]]); ghost(() => P2.set(-1.077, 2.36, 1.34)); const hum = sing('pump'), b = V(); let f = 0; await hold(2.3, (k, on, dt) => { f = lag(f, on ? 1 : 0, 9, dt); const z = under.z + .040 + .044 * k; b.set(under.x + Math.cos(now * 9) * .010 * (1 - k), under.y + Math.sin(now * 9) * .010 * (1 - k), z); cream.scale.set(.35 + .65 * Math.sqrt(k), .35 + .65 * Math.sqrt(k), Math.max(.01, k)); s.flow(nozzle, b, 0, f, .9); hum.set(f * .5); });
  await run(.3, k => s.flow(nozzle, b, k, 1, .9)); s.visible = false; hum.stop(); const seat = V(PASS.x, PASS.y, TOP + K.tray2.top); go(frame([PASS.x - .03, PASS.y, TOP + .075], [.03, 1, .55], .30, .30), 1.9, [[-1.0, 1.35, 1.45]]); await fly(c.g, seat, 1.8, .12); S.glass(.7); c.pour = .066; c.tint([.05, .015, .006, 0]);
  await spillInto(K.shot, seat, c, k => { c.fill(.34 * k); crema(c, .75 * k); c.tint([.05, .015, .006, 0]); cream.scale.set(1 + .05 * k, 1 + .05 * k, 1 - .16 * k); cream.position.z = .040 - .004 * k; }); mine.hot = .35; }

async function frappe(c) { // hold the blender, then it is poured and gets its cream
  const n = N.blender, seat = V(-1.865, 2.40, TOP), cx = [(n.lo[0] + n.hi[0]) / 2, (n.lo[1] + n.hi[1]) / 2]; c.g.visible = true; c.g.position.copy(seat); shade(c.g, 1); c.fill(0); shake(c, 0); go(frame([-1.865, 2.5, 1.12], [.05, -1, .34], .42, .52), 1.8, [[-1.9, 1.3, 1.5]]); await fly(K.shot.g, V(cx[0], cx[1] - .05, 1.42), 1.7, .10); await run(.5, k => { K.shot.g.rotation.x = 1.9 * k; K.shot.fill(.72 * (1 - k)); }); S.drip(); K.shot.g.visible = false; K.shot.g.rotation.x = 0;
  hint(n, .4); ghost(() => P2.set(cx[0], 2.52, 1.2)); const hum = sing('grind'); let s = 0; await hold(2.4, (k, on, dt) => { if (on) calm(n); s = lag(s, on ? 1 : 0, 9, dt); put(n.id, at3(Math.sin(now * 211) * .0012 * s, Math.cos(now * 173) * .0012 * s, 0)); hum.set(s * .6, .5 + k * .5); }); hum.stop(); put(n.id, new M4(), 0);
  const w = sing('pour'), pot = n.hi[2] - n.lo[2], pivot = [cx[0], n.lo[1] + .01, n.lo[2] + pot * .52]; const st = prop(stream([.40, .22, .11], .3, .008, .006, '', .5)); await run(2.0, (_, k) => { const f = smooth(.05, .2, k) * smooth(.95, .82, k); st.flow(P2.set(cx[0], seat.y + .055, 1.15), P3.set(seat.x, seat.y, seat.z + c.z()), smooth(.82, .95, k), smooth(.02, .16, k), .3); c.fill(.86 * smooth(.12, .9, k)); shake(c, k); w.set(f * .6, k); }, line); w.stop(); st.visible = false;
  const cream = c.cream = whip(.031, .046); c.g.add(cream); cream.position.z = c.z() - .002; await run(.8, k => cream.scale.set(.4 + .6 * k, .4 + .6 * k, Math.max(.01, k))); S.soft(); await back(c); }
const shake = c => { c.tint([.34, .185, .09, 0], [.42, .24, .125, .6]); c.top.u.uC.value.set(.46, .27, .15, .3); c.top.u.uT.value.set(0, 0, 0, 0); };
async function back(c) { const seat = V(PASS.x, PASS.y, TOP + K.tray2.top); go(frame([PASS.x, PASS.y, TOP + .09], [.03, 1, .45], .30, .32), 1.9, [[-1.1, 1.35, 1.45]]); await fly(c.g, seat, 1.8, .12); S.glass(.7); }

async function juice(c) { // feed it an orange, hold, and the glass fills
  const n = N.juicer, seat = V(-1.545, 2.455, TOP), hole = V(-1.545, 2.655, 1.30), o = [0, 1, 2].map(i => { const b = prop(make(ball(.034, 26, 18), 'PEEL', { c: [.86, .27, .012], rough: .36 })); b.position.set(-1.456 + i * .072 - .036 * (i > 1), 2.35 + (i > 1 ? .062 : 0), TOP + .034); const s = prop(shadow(.044, .6)); s.position.set(b.position.x, b.position.y, TOP + .001); b.sh = s; return b; });
  c.g.visible = true; c.g.position.copy(seat); shade(c.g, 1); c.fill(0); c.tint([...JUICE, 0], [.96, .47, .04, .7]); c.top.u.uC.value.set(.95, .46, .05, .12); c.top.u.uT.value.set(0, 0, 0, 0); const to = frame([-1.49, 2.5, 1.09], [0, -1, .46], .40, .50); to.look = [-1.5, 2.5, 1.1]; await go(to, 3.6, [[-2.0, -1.9, 1.62], [-.35, -1.5, 1.72], [.55, .1, 1.85], [-.2, 1.2, 1.7]]);
  const s = prop(stream(JUICE, .10, .0040, .0030)), out = V(-1.545, 2.535, 1.085), hum = sing('grind'), w = sing('pour'); ghost(() => P2.copy(o[0].position)); let v = 0, eaten = -1; const g0 = o.map(b => b.position.clone());
  await hold(3.6, (k, on, dt) => { v = lag(v, on ? 1 : 0, 8, dt); const t = k * 3; o.forEach((b, i) => { const q = clamp((t - i) / .55); if (q <= 0) return; const e = ease(clamp(q / .7)), f = clamp((q - .7) / .3); b.position.lerpVectors(g0[i], hole, e); b.position.z += Math.sin(e * Math.PI) * .10 + .05 * e - f * f * .13; b.rotation.x = e * 4; b.sh.visible = q < .1; if (q >= 1) b.visible = false; if (f > .3 && eaten < i) { eaten = i; S.wood(.6); buzz(14); } }); put(n.id, at3(Math.sin(now * 190) * .0009 * v, Math.cos(now * 160) * .0009 * v, 0)); const f = v * smooth(.45, .7, t); P3.set(seat.x, seat.y, seat.z + c.z()); s.flow(out, P3, 0, f, .35); c.fill(.90 * smooth(.16, 1, k)); hum.set(v * .30, .7); w.set(f * .5, k); });
  await run(.3, k => s.flow(out, P3, k, 1, .35)); s.visible = false; hum.stop(); w.stop(); put(n.id, new M4(), 0); await back(c); }

// ---------- the finished cup, then into your hands ----------
async function finish(c, d) {
  const t = K.tray2; say(d.name, d.price); mine.full = c.level; S.chord(); buzz([15, 60, 25]); mine.hot = d.cold ? (d.cold === 'affogato' ? .3 : 0) : .9; c.g.rotation.order = 'XYZ'; upright(c);

  await go(frame([PASS.x+.026, PASS.y, TOP + c.h * .64], [.18, .85, c.glass ? .74 : 1.31], c.glass ? .27 : .236, .235), 1.05); await wait(1.05);
  extra.delete(t); for (const [o, on] of [[K.saucer, !c.glass], [K.tin, mine.grounds], [c.g, true]]) if (on) { const p = o.position.clone().sub(t.position); t.add(o); o.position.copy(p); } mine.tray = t; for (const k of ['pf', 'jug']) K[k].visible = false; if (d.cold) K.shot.g.visible = false; put(N.pf.id, new M4()); put(N.bin.id, new M4()); fly(K.lid, V(HOP[0], HOP[1], 1.4405), .6, .1); K.hop.position.z = 1.375; for (let i = 0; i < K.fall.count; i++) hide(K.fall, i); for (const o of extra) release(o); extra.clear(); me.busy = false;
}
