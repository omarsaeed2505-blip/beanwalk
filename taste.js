// Things to taste and to hold: the pastry case, the jars and the bags.
import { NODES, T, U, clamp, mix, smooth, ease, put, cut, sway } from './shop.js';
import { V, make, plate, bed, drop, hide, lathe, ball, box, rounded, rnd, ROAST, BRASS } from './props.js';
import { me, tick, run, wait, lag, frame, here, go, stroll, aim, nodes, hands, hint, calm, ghost, buzz } from './move.js';
import { S } from './sound.js';
import { MENU } from './coffee.js';
import { open, close, after, prop, come, tap, bill } from './act.js';
import { label } from './tour.js';
const M = () => new T.Matrix4(), I = M(), wide = () => innerWidth > innerHeight;
// n carried to p, turned by rz, leaning by lean towards the eyes
const carry = (n, p, rz = 0, lean = 0, s = 1) => { const m = M().makeTranslation(p.x, p.y, p.z); if (lean) m.multiply(M().makeRotationAxis(V(Math.sin(me.yaw), -Math.cos(me.yaw), 0), lean)); m.multiply(M().makeRotationZ(rz)).multiply(M().makeScale(s, s, s)).multiply(M().makeTranslation(-n.c[0], -n.c[1], -n.c[2])); put(n.id, m); sway(n.id, 1); };
// a point in front of the eyes: f metres away, d below, r to the right
export const front = (f, d, r = 0) => V(me.x + Math.cos(me.yaw) * f + Math.sin(me.yaw) * r, me.y + Math.sin(me.yaw) * f - Math.cos(me.yaw) * r, me.z - d);

// ---------- pastry ----------
const KIND = n => { const i = +n.lab.slice(1); return i < 21 ? 'cinnamon' : i < 28 ? 'almond' : i < 42 ? 'golden' : 'doughnut'; }, eaten = new Set();
const noBite = () => { U.uBiteId.value = -1; U.uBite.value.forEach(b => b.set(0, 0, 0, -1)); };
export async function pastry(kind, hit) { // kind = chosen on the menu, hit = touched in the case
  if (me.busy) return; const at = [-5.28, -1.75], see = [-5.28, -.1, 1.1];
  if (Math.hypot(me.x - at[0], me.y - at[1]) > .9) { if (!await stroll(...at, aim([...at, 1.6], see), 1.9) || me.busy || Math.hypot(me.x - at[0], me.y - at[1]) > .5) return; }
  const all = nodes('DISPLAY - Pastries', /^c/), pane = nodes('BAR - Pastry Display Case 1200', 'front')[0], w = wide() ? 1.35 : .74, view = frame([-5.28, -.1, 1.115], [0, -1, .26], w, .46);
  const lift = k => put(pane.id, M().makeTranslation(0, -.28, 1.337).multiply(M().makeRotationX(-2.62 * k)).multiply(M().makeTranslation(0, .28, -1.337)));
  for (const id of eaten) put(id, I); eaten.clear(); const there = open(view, 1.2); after(() => { put(pane.id, I); noBite(); }); S.glass(.4); await Promise.all([there, run(1, lift)]);
  let n = hit && all.includes(hit) ? hit : kind && kind !== 'bread' ? all.filter(p => KIND(p) === kind).sort((a, b) => Math.abs(a.c[0] + 5.28) - Math.abs(b.c[0] + 5.28))[0] : null;
  if (!n && kind !== 'bread') {
    hint(all, .20); const lead = all.filter(p => Math.abs(p.c[0] + 5.28) < .2 && p.c[2] < 1.1)[0]; ghost(() => V(...lead.c), null, 2.7, 1.2);
    n = await new Promise(done => hands({ pick: i => all.some(p => p.id === i), down(g) { const p = NODES[g.hit?.id]; if (all.includes(p)) { const d = info(KIND(p)); label(d.name, d.price); S.soft(.4); } }, drag(g) { ghost(); me.x = clamp(me.x - g.dx * w / innerWidth, -5.74, -4.82); }, up(g) { if (g.tap && all.includes(NODES[g.hit?.id])) done(NODES[g.hit.id]); } }));
  }
  hands(null); ghost(); calm(); const k = n ? KIND(n) : 'bread', d = info(k); label(d.name, d.price); buzz(14); S.paper(.5);
  // onto a plate on the ledge
  const x = clamp(n ? n.c[0] : -5.2, -5.7, -4.86), Y = -.395, dish = prop(plate(.085)); dish.position.set(x + .5, Y, .897); const slide = run(.9, q => { dish.position.x = x + .5 * (1 - q); }).then(() => S.cup(.4)); go(frame([x, Y, .93], [0, -1, 1], .31, .31), 1.7);
  let put_, long, end, half, turn_ = 0; const rest = V(x, Y, .9032);
  if (n) {
    after(() => { if (!eaten.has(n.id)) put(n.id, I); }); const s = n.hi.map((v, i) => v - n.lo[i]); long = s[0] >= s[1] ? 0 : 1; end = n.hi[long]; half = s; turn_ = long ? Math.PI : -Math.PI / 2; rest.z += s[2] / 2; const c = V(...n.c), out = V(x, -.44, n.c[2] + .03);
    put_ = (p, r = turn_, lean = 0, z = 1) => carry(n, p, r, lean, z); await run(1.7, q => { const a = smooth(0, .5, q), b = smooth(.42, 1, q), p = c.clone().lerp(out, a).lerp(rest, b); put_(p, turn_ * b); }, q => q);
  } else { put_ = await loaf(rest, x); }
  S.soft(.5); buzz(10); await slide; run(.9, q => lift(1 - q)).then(() => S.glass(.25));
  // four bites
  const crumbs = prop(make(ball(.0017, 6, 5), 'GRAIN', { many: 40, c: k === 'cinnamon' || k === 'bread' ? [.34, .16, .055] : [.62, .34, .12], rough: .9, t: [700, 0, 0, 0] })); for (let i = 0; i < 40; i++) hide(crumbs, i); if (n) { noBite(); U.uBiteId.value = n.id; }
  for (let i = 0; i < 4; i++) {
    if (n) hint(n.id, .22); ghost(() => rest, null, 2.7, i ? 1.6 : .7); await tap(); calm(); const from = n ? rest.clone() : put_.home(i), lip = front(.20, .115);
    const at_ = q => { const p = from.clone().lerp(lip, q); n ? put_(p, turn_, .55 * q) : put_(i, p, q); }; await run(.5, at_); S.crunch(k === 'golden' || k === 'almond' ? .9 : .4); buzz(18);
    if (n && i < 3) { const L = half[long], r = Math.max(half[1 - long] * .62, L * .30), b = [...n.c]; b[long] = end - (i + 1) * L / 4 + r; U.uBite.value[i].set(...b, r); } else if (n) { put_(lip, turn_, .55, 0); eaten.add(n.id); } else put_.hide(i);
    const a = V(), b = V(), t0 = i * 10; run(1.1, q => { for (let j = 0; j < 10; j++) { const u = rnd(j + t0) * 6.283, r = .02 + .05 * rnd(j + t0 + 50); a.set(lip.x + (rnd(j + t0 + 9) - .5) * .03, lip.y + .03, lip.z - .01); b.set(x + Math.cos(u) * r, Y + Math.sin(u) * r, .9045); drop(crumbs, j + t0, a, b, Math.max(0, q * 1.1 - rnd(j + t0 + 3) * .25), .32, .003); } }, q => q);
    if (i < 3) { await wait(.2); await run(.55, q => at_(1 - q)); if (n) S.soft(.3); }
  }
  bill.push(d); await wait(1); S.cup(.3); hide(crumbs, 0); await run(.8, q => { dish.position.x = x + .6 * q; crumbs.position.x = .6 * q; }, q => q * q); await close({ x: at[0], y: at[1] });
}
const info = k => MENU[2].find(d => d.pastry === k) || { name: 'Doughnut', price: 80 };
async function loaf(rest, x) { // a slice of banana bread, handed over the side and cut in four
  const g = [0, 1, 2, 3].map(i => { const q = new T.Group(), sx = i % 2 ? 1 : -1, sy = i < 2 ? 1 : -1; q.add(make(rounded(.0475, .0405, .021, .003), 'GRAIN', { c: [.80, .52, .22], rough: .9, t: [420, 0, 0, 0] })); const side = make(rounded(.005, .0445, .0225, .002), 'GRAIN', { c: [.23, .095, .030], rough: .7, t: [600, 0, 0, 0] }), rim = make(rounded(.0515, .005, .0225, .002), 'GRAIN', { c: sy > 0 ? [.17, .065, .020] : [.26, .11, .035], rough: .7, t: [600, 0, 0, 0] }); side.position.x = sx * .0245; rim.position.y = sy * .021; q.add(side, rim); for (let j = 0; j < 3; j++) { const nut = make(ball(.0035 - j * .0006, 8, 6), 'GRAIN', { c: [.12, .05, .02], rough: .8, t: [500, 0, 0, 0] }); nut.position.set((rnd(i * 5 + j) - .5) * .034, (rnd(i * 5 + j + 40) - .5) * .028, .0095); q.add(nut); } q.sx = sx * .0250; q.sy = sy * .0215; return prop(q); });
  rest.z += .0112; const home = i => V(rest.x + g[i].sx, rest.y + g[i].sy, rest.z), f = (i, p, q = 0) => { g[i].position.copy(p); g[i].rotation.z = .5 * q; }; f.home = home; f.hide = i => { g[i].visible = false; };
  await run(1.5, k => { const a = smooth(0, .8, k), dx = .55 * (1 - a), z = .10 * (1 - smooth(.55, 1, k)); g.forEach((_, i) => { const h = home(i); h.x += dx; h.z += z; f(i, h); }); }, k => k); S.click(.3); await run(.35, k => g.forEach((_, i) => { const h = home(i); h.x += Math.sign(g[i].sx) * .0012 * k; h.y += Math.sign(g[i].sy) * .0012 * k; f(i, h); g[i].sx *= 1; })); return f;
}

// ---------- a jar or a bag in the hands ----------
const SCRUB = [.155, .070, .030];
// the brass lid of a jar w wide
export const cap = w => make(lathe([[0, 0], [w * .43, 0], [w * .43, 0], [w * .43, .0115], [w * .42, .0140], [w * .42, .0140], [0, .0140]], 48), '', BRASS);
export async function jar(n, what) { // what = beans, scrub or bag
  if (!await come(n.c, 1.5)) return; const yaw = Math.atan2(n.c[1] - me.y, n.c[0] - me.x), c = V(...n.c), [w, dy, h] = n.hi.map((v, i) => v - n.lo[i]), bag = what === 'bag', lidH = bag ? .034 : .014, rim = h / 2 - lidH;
  const there = open({ ...here(), z: 1.6, yaw, pitch: -.50, zoom: 1 }, 1); after(() => { put(n.id, I); cut(n.id, 0); }); S[bag ? 'paper' : 'glass'](.4); buzz(10);
  const st = { p: c.clone(), rz: 0, v: 0, lean: 0, to: 0, open: 0 }, r = (Math.min(w, dy) / 2 - .003), top = prop(new T.Group()), fill = prop(what === 'scrub' ? make(lathe([[0, .010], [r * .35, .0085], [r * .75, .003], [r, -.003]], 40), 'GRAIN', { c: SCRUB, rough: .75, t: [620, 0, 0, 0] }) : bed(bag ? 90 : Math.round(26 + r * r * 26000), r, n.id % 2 ? ROAST.house : ROAST.light, .006));
  top.add(bag ? make(rounded(w, .017, lidH, .003), '', { c: [.40, .25, .125], rough: .9 }) : cap(w)); top.visible = fill.visible = false; if (bag) { fill.scale.set(w / dy, 1, 1); top.children[0].position.z = lidH / 2; }
  const place = () => { carry(n, st.p, st.rz, st.lean); if (st.open > 0) { cut(n.id, st.p.z + rim); const o = ease(st.open), a = Math.sin(o * Math.PI) * .02, u = front(0, 0, .115 * smooth(.25, 1, o)); top.position.set(st.p.x + u.x - me.x, st.p.y + u.y - me.y, st.p.z + rim + .07 * smooth(0, .5, o) - .075 * smooth(.55, 1, o) + a); top.rotation.set(0, .35 * smooth(.3, .8, o), st.rz); fill.position.set(st.p.x, st.p.y, st.p.z + rim - (bag ? .012 : .007)); fill.rotation.z = st.rz; } else cut(n.id, 0); top.visible = fill.visible = st.open > 0; };
  await there; const hand = front(.335, .225 - (h > .13 ? .02 : 0)); await run(1.1, k => { const a = smooth(0, .45, k), out = c.clone().lerp(hand, .25 * a); st.p.copy(out).lerp(hand, smooth(.25, 1, k)); place(); }, k => k); label(what === 'scrub' ? 'Coffee scrub' : what === 'bag' ? 'Coffee beans, 250 g' : 'Whole beans');
  let roll = 0, done; const ended = new Promise(ok => { done = ok; }); let moving = false;
  tick(dt => { if (!g_) { st.v *= Math.exp(-2.2 * dt); st.rz += st.v * dt; roll += Math.abs(st.v * dt); } st.lean = lag(st.lean, st.open > 0 ? 0 : st.to, 8, dt); if (roll > .5) { roll = 0; S.bean(.25); } if (!moving) place(); }); let g_ = false;
  ghost(() => V(st.p.x, st.p.y, st.p.z + h / 2), null, 2.7, .8);
  hands({ down() { g_ = true; st.v = 0; }, drag(g) { ghost(); st.rz += g.dx * .011; st.v = g.dx * .011 * 45; roll += Math.abs(g.dx) * .011; st.to = clamp(st.to + g.dy * .006, -.7, .7); }, up: async g => {
    g_ = false; st.to = 0; if (!g.tap || moving) return; ghost(); buzz(12);
    if (st.open === 0) { moving = true; st.lean = 0; S.click(.5); await run(.9, k => { st.open = Math.max(.001, k); place(); }, k => k); st.open = 1; moving = false; S[bag ? 'paper' : 'scoop'](.4); }
    else done();
  } }); await ended;
  hands(null); moving = true; await run(.7, k => { st.open = Math.max(0, 1 - k); place(); }, k => k); S.click(.5); const h1 = st.p.clone(), rz = Math.atan2(Math.sin(st.rz), Math.cos(st.rz)); await run(.95, k => { st.p.copy(h1).lerp(c, k); st.rz = rz * (1 - k); st.lean = 0; place(); }); S[bag ? 'paper' : 'glass'](.35); await close();
}
