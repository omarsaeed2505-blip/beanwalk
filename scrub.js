// The boutique: used grounds become a scrub, worked by thumb, rubbed on the stone and washed away.
import { NODES, T, clamp, mix, smooth, ease, cut, ray } from './shop.js';
import { V, release, make, glow, setId, lathe, tube, ball, shadow, stream, rnd, disc, scene, WALNUT, CERAMIC } from './props.js';
import { me, here, tick, run, wait, lag, frame, go, nodes, touch, hands, hint, calm, ghost, buzz, point, now } from './move.js';
import { S, loop } from './sound.js';
import { mine, K, shade } from './coffee.js';
import { open, close, after, prop, sing, tap, come } from './act.js';
import { cap, front } from './taste.js';
import { label, offer } from './tour.js';
const DARK = [.050, .021, .009], BALM = [.72, .60, .42], AT = V(-.862, 7.795, .880), LEVEL = .030, R = .0600, FLOOR = .7605, SPOT = [-1.267, 7.955], W = .34, line = k => k;
const css = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`, pick = a => a[Math.random() * a.length | 0];
const RAW = [[55, 32, 18], [82, 51, 29], [98, 65, 42]], COARSE = [[74, 45, 28], [112, 73, 47], [146, 101, 67], [172, 126, 86], [222, 201, 168]]; // grounds; grounds with sugar

function sheet(w, h) { // a picture the thumb can push about
  const c = document.createElement('canvas'), t = document.createElement('canvas'), g = c.getContext('2d'), q = t.getContext('2d'); c.width = w; c.height = h; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
  const dots = (x, y, r, n, set, a = 1, s = 1) => { for (let i = 0; i < n; i++) { const d = Math.sqrt(Math.random()) * r, p = Math.random() * 6.283; g.fillStyle = css(...pick(set), a); g.beginPath(); g.arc(x + Math.cos(p) * d, y + Math.sin(p) * d, s * (.7 + Math.random() * 1.3), 0, 7); g.fill(); } };
  const push = (x, y, dx, dy, r, a = .9) => { const n = Math.ceil(Math.hypot(dx, dy) / (r * .22)) || 1; if (t.width!==r*2) t.width=t.height=r*2; for (let i = 0; i < n; i++) { const X = x + dx * i / n, Y = y + dy * i / n, f = q.createRadialGradient(r, r, r * .25, r, r, r); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); q.globalCompositeOperation = 'copy'; q.drawImage(c, X - r, Y - r, r * 2, r * 2, 0, 0, r * 2, r * 2); q.globalCompositeOperation = 'destination-in'; q.fillStyle = f; q.fillRect(0, 0, r * 2, r * 2); g.globalAlpha = a; g.drawImage(t, X - r + dx / n, Y - r + dy / n); g.globalAlpha = 1; } };
  const page={c,g,map,dots,push,w,h,keep:false};
  after(()=>{if(!page.keep)map.dispose();}); return page;
}
const kind = (c, rough = .85, k = 'GRAIN') => make(ball(.0155, 18, 12), k, { c, rough, t: [900, 0, 0, 0] });
function spoon() { // tip at 0, the handle runs to +y and up
  const g = new T.Group(), roll = new T.Group(), b = make(ball(.0165, 24, 16), 'WOOD', { ...WALNUT, c: [.36, .19, .09] }), h = make(tube([[0, .016, .004], [0, .040, .016], [0, .095, .058], [0, .165, .112]], t => mix(.0042, .0056, smooth(.2, 1, t)), 28, 10, .8), 'WOOD', { ...WALNUT, c: [.36, .19, .09] }); b.scale.set(1, 1.35, .42);
  g.heap = kind(DARK); g.heap.position.z = .003; g.heap.scale.setScalar(0); roll.add(b, h, g.heap); g.add(roll); g.roll = roll; g.rotation.z = -2.25; return g;
}
// thumb work: what the thumb covers counts; a press that stays still goes round by itself
const work = (need, plane, path, limit, step) => new Promise(done => { let k = 0, on = false, self = false, still = 9, x = 0, y = 0, t = 0, was = null, v = 0; const p = V(), to = V();
  hands({ down(g) { on = true; x = g.x; y = g.y; still = 0; buzz(8); }, drag(g) { x = g.x; y = g.y; if (Math.hypot(g.dx, g.dy) > .5) still = 0; }, up(g) { on = false; if (g.tap) self = true; } });
  const off = tick(dt => { still += dt; const go_ = on || self; if (go_) { ghost(); if (on && still < .35) { const r = ray(x, y), s = (plane - r.origin.z) / r.direction.z; to.copy(r.origin).addScaledVector(r.direction, s); } else { t += dt; path(to, t, k); } }
    limit(to); if (!was) { if (!go_) return; was = V().copy(to); p.copy(to); } p.lerp(to, 1 - Math.exp(-16 * dt)); const d = Math.min(p.distanceTo(was), .05); v = lag(v, go_ ? d / Math.max(dt, .001) : 0, 10, dt); k = Math.min(1, k + d / need); step(k, p, was, d, v, dt); was.copy(p); if (k >= 1) { off(); hands(null); done(); } }); });

export async function scrub() {
  const J = nodes('BOUTIQUE - Scrub Basin'), by = l => J.find(n => n.lab === l), dark = by('jar4'), pale = by('jar5'), spout = by('jar1');
  if (!await come([-1.0, 7.75], 1.5)) return;
  const own=mine.grounds && K?.tin.parent===mine.tray;
  const view=frame([AT.x-(own?.044:.01),AT.y+.084,AT.z+.05],[-.04,-1,1.19],.355,.414); const there = open(view, 1.5); S.stone(.4);
  // a bowl on the corner of the basin
  const bowl = prop(new T.Group()); bowl.position.copy(AT); bowl.add(make(lathe([[0, .0005, .4], [.034, .0005, .5], [.036, .002, .8], [.036, .006, .9], [.052, .018], [.066, .036], [.0735, .056], [.0745, .0585], [.0730, .0598], [.0712, .0585], [.064, .038], [.050, .020, .95], [.030, .010, .9], [0, .008, .88]], 72), '', { ...CERAMIC, c: [1.25, 1.10, .92] }), shadow(.075, .62));
  const sp = prop(spoon()), rest = V(AT.x + .034, AT.y - .012, AT.z + .046); sp.position.copy(rest); sp.roll.rotation.x = .16;
  const pic = sheet(256, 256); pic.g.fillStyle = css(65, 42, 26); pic.g.fillRect(0, 0, 256, 256); pic.dots(128, 128, 180, 5200, RAW); pic.map.needsUpdate = true;
  const top = make(disc, 'SMEAR', { c: [1.35, 1.3, 1.25], rough: .82, map: pic.map, t: [.9, .55, 0, 0] }); top.scale.setScalar(R); top.visible = false; bowl.add(top);
  const heap = make(lathe([[0, 1], [.25, .90], [.55, .52], [.8, .20], [1, 0]], 40), 'GRAIN', { c: DARK, rough: .9, t: [49, 0, 0, 0] }); heap.visible = false; bowl.add(heap);
  const fall = prop(stream(DARK, .9, .0052, .0036, 'GRAIN', .3)), a = V(), b = V(); await there;

  // A return visit without a drink uses the house jar.
  async function turnOut(){
    const t=K.tin, cake=t.cake, local=t.position.clone(),rot=t.quaternion.clone();
    const seat=V(AT.x-.115,AT.y,AT.z);
    scene.attach(t);setId(t,0);t.rotation.set(0,0,0);
    after(()=>{
      mine.tray.add(t);t.position.copy(local);t.quaternion.copy(rot);
      t.visible=true;cake.visible=mine.grounds;
      if(mine.grounds && t.sample) t.sample.visible=false;
      cake.position.set(0,0,.003); cake.rotation.set(0,0,0);
      shade(t,1);glow(t,0);offer();
    });
    label('Grounds from your cup');
    await run(.53,k=>{t.position.copy(seat);t.position.y-=.24*(1-k);t.position.z+=.08*(1-k);shade(t,smooth(.76,1,k));});
    S.stone(.5);buzz(9);
    const glowTin=v=>glow(t,v);
    hint(glowTin,.36);
    const to=V(AT.x,AT.y,AT.z+.125);
    const midpoint=V(AT.x,AT.y,AT.z+.035);
    ghost(()=>seat,()=>midpoint,2.15,1.1);
    let value=0,target=0,auto=false,held=false;
    await new Promise(done=>{
      hands({down(){held=true;ghost();calm();buzz(8);},
        drag(g){target=clamp((g.x-g.x0-(g.y-g.y0)*.42)/105);},
        up(g){held=false;if(g.tap||value>.45||target>.5)auto=true;else{target=0;hint(glowTin,.3);ghost(()=>seat,()=>midpoint,2.15,.75);}}
      });
      const off=tick(dt=>{
        if(auto)target=Math.min(1,target+dt*1.34);
        value=lag(value,held?Math.max(.18,target):target,12,dt);
        const k=value;
        t.position.lerpVectors(seat,to,smooth(.02,.92,k));
        t.position.z+=Math.sin(k*Math.PI)*.038;
        t.rotation.y=3.14*smooth(.24,1,k);
        shade(t,1-smooth(.01,.12,k));
        if(k>.966){off();done();}
      });
    });
    hands(null); calm();ghost();
    S.scoop(.6);
    await run(.155,(_,k)=>{
      cake.position.z=.003+.095*k*k;
      cake.rotation.x=.17*k;
    },line);
    S.wood(.42);buzz(13);
    cake.visible=false; heap.visible=true;
    heap.u.uC.value.copy(cake.u.uC.value);
    await run(.35,(_,k)=>{
      const f=1-(1-k)**3;
      heap.position.z=.011+.005*f;
      heap.scale.set(.031+.025*f,.031+.025*f,.016+.009*f);
    },line);
    await run(.71,k=>{
      t.position.lerpVectors(to,seat,k); t.position.z+=Math.sin(k*Math.PI)*.056;
      t.rotation.y=Math.PI*(1-k); shade(t,smooth(.89,1,k));
    });
    S.stone(.44);
  }

  const scoop = async (n, c, first) => {
    const w = n.hi[0] - n.lo[0], rim = n.hi[2] - .014, lid = prop(cap(w)), fill = prop(make(lathe([[0, .004], [w * .25, .003], [w * .46, -.002]], 36), first ? 'GRAIN' : '', { c, rough: first ? .9 : .5, t: [700, 0, 0, 0] })); lid.position.set(n.c[0], n.c[1], rim); fill.position.set(n.c[0], n.c[1], rim - .012); lid.visible = fill.visible = false;
    label(first ? 'Used coffee grounds' : 'Sugar and almond oil'); hint([n.id], 1); ghost(() => V(n.c[0], n.c[1], rim)); await tap(); calm(); S.click(.5); buzz(10); after(() => cut(n.id, 0)); cut(n.id, rim); lid.visible = fill.visible = true;
    await run(.65, k => lid.position.set(n.c[0] + .10 * k * k, n.c[1], rim + .42 * k * k)); lid.visible = false; sp.heap.u.uC.value.set(...c, first ? .9 : .45); const l0 = first ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const from = sp.position.clone(), dip = V(n.c[0] + .004, n.c[1] - .006, rim - .010), over = V(AT.x + (i ? -.016 : .014), AT.y + (i ? .012 : -.004), AT.z + .088);
      await run(.51, k => { sp.position.lerpVectors(from, dip, k); sp.position.z += Math.sin(k * Math.PI) * .055; sp.roll.rotation.set(-.35 * smooth(.4, 1, k), 0, 0); }); S.scoop(.8); buzz(14);
      await run(.34, k => { sp.position.set(dip.x, dip.y - .010 * k, dip.z + .004 * Math.sin(k * 3.14)); sp.roll.rotation.x = -.35 + .45 * k; sp.heap.scale.set(k, 1.3 * k, .78 * k); });
      const up = sp.position.clone(); await run(.52, k => { sp.position.lerpVectors(up, over, k); sp.position.z += Math.sin(k * Math.PI) * .045; sp.roll.rotation.x = .1; });
      S.bean(.3); await run(.59, (_, k) => { const f = smooth(.12, .8, k), s = 1 - f; sp.roll.rotation.set(.1, 2.25 * smooth(0, .4, k) * smooth(1.12, .9, k), 0); sp.heap.scale.set(s, 1.3 * s, .78 * s); a.copy(over).z -= .008; b.set(over.x, over.y, AT.z + .016 + .018 * f); if (first) fall.flow(a, b, smooth(.72, .92, k), smooth(.12, .30, k)); else drops[i].position.set(over.x, over.y, mix(over.z - .012, AT.z + LEVEL + .004, smooth(.2, .62, k) ** 2)), drops[i].visible = k > .2, drops[i].scale.set(1.25, 1.35, .62 - .2 * smooth(.6, .8, k)).multiplyScalar(smooth(.18, .4, k));
        if (first) { const l = (i + f) / 2, h = mix(.010, .024, l), r = mix(.016, .056, Math.sqrt(l)); heap.visible = l > .02; heap.scale.set(r, r, h); heap.position.z = mix(.008, .017, l); } }, line); if (!first) S.drip(.5); fall.visible = false;
    }
    const s0 = sp.position.clone(); lid.visible = true; run(.6, k => { const q = 1 - k; lid.position.set(n.c[0] + .10 * q * q, n.c[1], rim + .42 * q * q); }).then(() => { S.click(.4); cut(n.id, 0); lid.visible = fill.visible = false; }); await run(.6, k => { sp.position.lerpVectors(s0, rest, k); sp.roll.rotation.set(mix(.1, .16, k), 0, 0); });
  };
  const drops = [0, 1].map(() => { const o = prop(kind(BALM, .38, '')); o.visible = false; return o; });
  if(own) await turnOut(); else await scoop(dark, DARK, true); await scoop(pale, BALM, false);

  // stir: the thumb drags light through dark until it is one
  const px = p => [128 + (p.x - AT.x) / R * 128, 128 - (p.y - AT.y) / R * 128]; for (const o of drops) { const [x, y] = px(o.position); pic.g.fillStyle = css(228, 211, 180); pic.g.beginPath(); for (let i = 0; i < 26; i++) { const q = i / 26 * 6.283, r = 40 + rnd(i + x) * 9; pic.g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } pic.g.fill(); pic.dots(x, y, 42, 260, [[240, 228, 204], [206, 184, 148]]); } pic.map.needsUpdate = true;
  top.visible = true; top.position.z = LEVEL - .004; go(frame([AT.x, AT.y + .006, AT.z + .03], [0, -.47, 1], .19, .22), 1.1); label('Coffee scrub'); const rub = sing('rub'), mid = V(AT.x, AT.y, AT.z + LEVEL), ring = r => () => { const q = now * 3.2; return V(mid.x + Math.cos(q) * r, mid.y + Math.sin(q) * r, mid.z); }; ghost(ring(.034)); let turn = 0, film = 0;
  await work(.82, mid.z, (to, t) => to.set(mid.x + Math.cos(t * 5.2) * (.020 + .018 * Math.sin(t * .9) ** 2), mid.y + Math.sin(t * 5.2) * (.020 + .018 * Math.sin(t * .9) ** 2), mid.z), p => { p.sub(mid).clampLength(0, .043).add(mid); }, (k, p, was, d, v, dt) => {
    const [x, y] = px(p), [x0, y0] = px(was);
    if (d > .0003) { pic.push(x0,y0,x-x0,y-y0,46,.86);
      // A little oil clings to the spoon and draws out into thinner threads.
      const a=Math.atan2(y-y0,x-x0), width=18+Math.sin(k*30)*6;
      if(k<.79){
        pic.g.strokeStyle=css(247,213,158,.46*(1-k)**2);
        pic.g.lineWidth=2+6*(1-k);
        pic.g.lineCap='round';
        pic.g.beginPath();
        pic.g.moveTo(x0-Math.sin(a)*width,y0+Math.cos(a)*width);
        pic.g.lineTo(x-Math.sin(a)*width,y+Math.cos(a)*width);
        pic.g.stroke();
      }
      pic.dots(x,y,32,Math.ceil(d*3400),COARSE,.75,.89); const u = clamp(k * 1.25 - .25), n = Math.round(d * 5000); film += d * u; if (film > .048) { film = 0; pic.g.fillStyle = css(168, 122, 84, .142); pic.g.fillRect(0, 0, 256, 256); } pic.dots(128, 128, 126, n, COARSE, .30 + .5 * u); pic.map.needsUpdate = true; }
    top.u.uS.value.set(x/256,1-y/256,.8,.16);
    const s = smooth(0, .17, k); heap.scale.z = .024 * (1 - s); heap.visible = s < .98; top.position.z = mix(LEVEL - .008, LEVEL, s); drops.forEach(q => { q.scale.z = .42 * (1 - s); q.visible = s < .98; }); top.u.uC.value.w = mix(.82, .36, k); top.u.uT.value.x = mix(1.5, .8, k);
    sp.position.lerp(V(p.x, p.y, AT.z + LEVEL + .001), 1 - Math.exp(-18 * dt)); sp.rotation.z=lag(sp.rotation.z,-2.25+(p.x-mid.x)*6,10,dt); // Raise the handle at the near rim.
    const reach=(p.x-mid.x)*.77-(p.y-mid.y)*.64;
    sp.roll.rotation.x=.08+.43*smooth(.004,.04,reach); turn += d; if (turn > .11) { turn = 0; S.scoop(.22); buzz(6); } rub.set(clamp(v * 1.8) * .6, k); });
  top.u.uS.value.z=0; rub.set(0); S.wood(.4); buzz(16); await wait(.35);

  // Put some aside before trying the small amount left on the spoon.
  if(own){
    const t=K.tin;
    if(!t.sample){
      t.sample=make(disc,'SMEAR',{c:[1.65,1.47,1.31],rough:.32,map:pic.map,t:[1.05,.64,0,0]});
      t.add(t.sample);
    }
    const saved=t.sample;
    saved.u.uMap.value=pic.map;
    saved.u.uS.value.set(0,0,0,0);
    saved.position.z=.024;
    saved.visible=false;
    const start=sp.position.clone(), over=t.position.clone();
    over.z+=.055;
    go(frame([AT.x-.067,AT.y,AT.z+.031],[0,-.62,1.4],.247,.19),.72);
    sp.heap.u.uC.value.set(.21,.099,.046,.40);
    await run(.83,k=>{
      sp.position.lerpVectors(start,over,k);
      sp.position.z+=Math.sin(k*Math.PI)*.076;
      sp.roll.rotation.set(.12,0,0);
      const f=smooth(0,.31,k);
      sp.heap.scale.set(f*1.5,f*1.54,f);
    });
    S.scoop(.6);
    await run(.62,(_,k)=>{
      const f=smooth(.22,.78,k);
      sp.roll.rotation.y=2.3*smooth(.01,.49,k);
      sp.heap.scale.set(1.5,1.54,1).multiplyScalar(1-smooth(.12,.68,k));
      saved.visible=f>.005;saved.position.z=.007+.017*f;
      saved.scale.setScalar(.03145*Math.sqrt(f));
      top.position.z=LEVEL-.005*f;
    },line);
    S.stone(.47);buzz(9);
    await run(.67,k=>{
      sp.position.lerpVectors(over,start,k);
      sp.position.z+=Math.sin(k*Math.PI)*.054;
      sp.roll.rotation.y=2.3*(1-k);
    });
  }

  // a spoonful on the warm stone, worked in by hand
  const s1 = sp.position.clone(); sp.heap.u.uC.value.set(.25, .125, .058, .45); await run(.55, k => { sp.position.copy(s1); sp.position.z += .10 * k; sp.roll.rotation.x = .1; const s = smooth(0, .3, k); sp.heap.scale.set(s, 1.3 * s, .8 * s); });
  const spot = V(SPOT[0], SPOT[1], FLOOR), s2 = sp.position.clone(), s3 = V(SPOT[0] - .01, SPOT[1] - .01, FLOOR + .06), lump = prop(make(lathe([[0, 1], [.35, .93], [.7, .58], [.92, .18], [1, 0]], 40), 'GRAIN', { c: [.25, .125, .058], rough: .45, t: [30, 0, 0, 0] })); lump.position.copy(spot); lump.visible = false;
  go(frame([SPOT[0], SPOT[1] - .01, FLOOR + .015], [0, -.80, 1.15], .33, .32), 1.5); await run(1.25, k => { sp.position.lerpVectors(s2, s3, k); sp.position.z += Math.sin(k * Math.PI) * .16; });
  await run(.5, (_, k) => { sp.roll.rotation.y = 2.4 * smooth(0, .5, k); const s = 1 - smooth(.35, .7, k); sp.heap.scale.set(s, 1.3 * s, .8 * s); const l = smooth(.45, .9, k); lump.visible = l > 0; lump.scale.set(.030 * l, .030 * l, .017 * l); }, line); S.drip(.6); buzz(12); const s4 = sp.position.clone(); run(.6, k => { sp.position.copy(s4).add(V(.30 * k * k, -.1 * k, .25 * k)); }).then(() => { sp.visible = false; });
  const pad = sheet(340, 340), quad = prop(make(new T.PlaneGeometry(W, W), 'SMEAR', { c: [1.5, 1.42, 1.34], rough: .40, map: pad.map, t: [1.3, .6, 0, 0], order: 3 })); quad.position.set(spot.x, spot.y, FLOOR + .0006); const uv = p => [170 + (p.x - spot.x) / W * 340, 170 - (p.y - spot.y) / W * 340]; pad.dots(170, 170, 26, 900, COARSE, .9); pad.map.needsUpdate = true;
  ghost(() => { const q = now * 2.6; return V(spot.x + Math.cos(q) * .055, spot.y + Math.sin(q) * .045, FLOOR); });
  await work(1.28, FLOOR, (to, t, k) => { const r = .020 + .065 * k; to.set(spot.x + Math.cos(t * 5) * r * 1.15, spot.y + Math.sin(t * 5) * r * .85, FLOOR); }, p => p.set(clamp(p.x, spot.x - .125, spot.x + .125), clamp(p.y, spot.y - .085, spot.y + .085), FLOOR), (k, p, was, d, v) => {
    if(d>.0003){
      const [x,y]=uv(p),[x0,y0]=uv(was),dx=x-x0,dy=y-y0;
      const size=Math.hypot(dx,dy)||1, n=Math.ceil(size/3);
      pad.push(x0,y0,dx,dy,33,.68);
      quad.u.uS.value.set(x/340,1-y/340,clamp(v*4),.073);
      for(let i=0;i<n;i++){
        const u=mix(x0,x,(i+1)/n),w=mix(y0,y,(i+1)/n);
        pad.dots(u,w,24,Math.ceil(11-7*k),COARSE,.44);
        for(const side of [-1,1]){
          const d=side*(20+3*Math.sin(k*49));
          pad.dots(u-d*dy/size,w+d*dx/size,5,5,COARSE,.54,.79);
        }
      }
      pad.map.needsUpdate=true;
    }
    const s = 1 - smooth(0, .45, k); lump.scale.set(.030 + .02 * (1 - s), .030 + .02 * (1 - s), .017 * s); lump.visible = s > .03; turn += d; if (turn > .09) { turn = 0; buzz(5); } rub.set(clamp(v * 1.6), k); });
  quad.u.uS.value.z=0; rub.stop(); await wait(.22);

  // water takes it away and leaves the stone clean
  hint([spout.id], 1); ghost(() => V(-1.267, 8.0, 1.13)); go(frame([SPOT[0], SPOT[1] + .02, FLOOR + .15], [0, -.80, 1.05], .36, .52), 1); await tap(); calm(); S.clunk(.3); buzz(12);
  const wet = damp(spot.x, spot.y), w = sing('water'), pour = prop(water()), tip = V(-1.267, 7.998, 1.121), end = V(-1.267, 7.985, FLOOR);
  await run(2.78, (_, k) => { const f = smooth(0, .06, k) * smooth(1, .95, k); pour.flow(tip, end, smooth(.94, 1, k), smooth(0, .07, k), .2); w.set(f * .8, .5); wet(smooth(.04,.30,k),f*smooth(.02,.11,k)); const [x, y] = uv(end), r = 250 * smooth(.05, .8, k); pad.g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const q = Math.random() * 6.283, e = Math.sqrt(Math.random()) * r; pad.g.fillStyle = css(0, 0, 0, .30); pad.g.beginPath(); pad.g.arc(x + Math.cos(q) * e, y + Math.sin(q) * e, 6 + Math.random() * 20, 0, 7); pad.g.fill(); } pad.g.globalCompositeOperation = 'source-over'; pad.map.needsUpdate = true; quad.u.uT.value.z = smooth(.62, .92, k); }, line);
  w.stop(); quad.visible = pour.visible = false; S.drip(.7); wet(1,0);
  if(own){
    mine.grounds=false; mine.balm=pic; pic.keep=true;
    const p=K.tin.position;
    await go(frame([p.x+.014,p.y,p.z+.023],[.1,-.54,1.03],.14,.16),1.13);
    S.stone(.36);buzz(7);
  }
  await wait(.17); S.chord(.7); label('Coffee scrub'); await wait(.54); await close();
}

// The tin still contains the very surface that was folded in the bowl.
export async function sample(){
  const t=K?.tin, pic=mine.balm;
  if(me.busy || !pic || !t?.sample?.visible)return;
  const local=t.position.clone(),rot=t.quaternion.clone();
  scene.attach(t);const start=t.position.clone(),initial=t.quaternion.clone();
  const back=here(), d=innerWidth>innerHeight?.178:.135;
  const target=front(d*.59,d*.81+.024);
  const face=new T.Quaternion().setFromAxisAngle(V(0,0,1),me.yaw-Math.PI/2);
  const move=k=>{
    t.position.lerpVectors(start,target,k); t.position.z+=.042*Math.sin(k*Math.PI);
    t.quaternion.slerpQuaternions(initial,face,k);
    shade(t,1-smooth(0,.16,k));
  };
  const there=open({...back,pitch:-.94},.87);
  after(()=>{
    t.sample.u.uS.value.z=0;
    mine.tray.add(t); t.position.copy(local); t.quaternion.copy(rot); shade(t,1); offer();
  });
  S.click(.42);label('Coffee scrub');
  await Promise.all([there,run(.87,move)]);
  const h=sing('rub'),at=V();
  ghost(()=>front(d*.59,d*.81,-.022),()=>front(d*.59,d*.81,.022),2.1,1.3);
  const contact=g=>{
    const r=ray(g.x,g.y),z=t.position.z+t.sample.position.z;
    at.copy(r.origin).addScaledVector(r.direction,(z-r.origin.z)/r.direction.z);
    t.worldToLocal(at);
    const x=128+at.x*4069,y=128-at.y*4069;
    if(Math.hypot(x-128,y-128)>115){g.finger=null;h.set(0);return;}
    if(g.finger){
      const [a,b]=g.finger;
      pic.push(a,b,x-a,y-b,31,.84);
      const n=Math.ceil(Math.hypot(x-a,y-b)/5);
      for(let i=1;i<=n;i++){
        const u=mix(a,x,i/n),v=mix(b,y,i/n);
        const groove=pic.g.createRadialGradient(u,v,4,u,v,26);
        groove.addColorStop(0,'rgba(53,30,15,.23)');
        groove.addColorStop(.59,'rgba(72,40,19,.11)');
        groove.addColorStop(.78,'rgba(227,184,120,.19)');
        groove.addColorStop(1,'rgba(182,131,78,0)');
        pic.g.fillStyle=groove;pic.g.fillRect(u-27,v-27,54,54);
        pic.dots(u,v,21,14,COARSE,.71,.8);
      }
      pic.map.needsUpdate=true;
      h.set(Math.min(.56,Math.hypot(x-a,y-b)*.021),.76);
    }
    t.sample.u.uS.value.set(x/256,1-y/256,1,.14);
    g.finger=[x,y];
  };
  await new Promise(done=>hands({
    down(g){ghost();contact(g);buzz(7);},drag:contact,
    up(g){h.set(0);t.sample.u.uS.value.z=0;if(g.tap)done();else ghost(()=>target);}
  }));
  hands(null);ghost();h.stop();
  await Promise.all([go(back,.76),run(.76,k=>move(1-k))]);
  S.stone(.44);await close(back);
}

const water = () => { const s = stream([.86, .93, .95], .02, .0062, .0046, 'GLASS', .8); s.u.uK.value.w = .5; s.renderOrder = 6; return s; };
let dampMap; function damp(x, y) { // a thin film of water on the stone
  if (!dampMap) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 8, 64, 64, 62); f.addColorStop(0, 'rgba(120,96,74,.17)'); f.addColorStop(.7, 'rgba(120,96,74,.13)'); f.addColorStop(1, 'rgba(120,96,74,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); dampMap = new T.CanvasTexture(c); }
  const q = make(new T.PlaneGeometry(.30, .26), 'SMEAR', { c: [1, 1, 1], rough: .05, map: dampMap, t: [0, .10, 1, 0], order: 2 }); q.position.set(x, y, FLOOR + .0003); scene.add(q);
  if(me.busy) after(()=>{scene.remove(q); q.material.dispose();q.geometry.dispose();});
  else wait(14).then(()=>run(6,k=>{q.u.uT.value.z=k;})).then(()=>{scene.remove(q);q.material.dispose();q.geometry.dispose();});
  return (k,v=0)=>{q.u.uT.value.z=1-k;q.u.uS.value.set(.5,.615,-v,0);};
}
// the two taps run when touched
export function basin() {
  const J = nodes('BOUTIQUE - Scrub Basin'), run_ = {}; touch(J.filter(n => !/jar[01]$/.test(n.lab)), { tap: () => scrub() });
  for (const n of J.filter(n => /jar[01]$/.test(n.lab))) touch([n.id], { tap: () => { const x = n.c[0], o = run_[n.id]; S.clunk(.3); buzz(10); if (o) return o(); const s = scene.add(water()).children.at(-1), h = loop('water'), wet = damp(x, SPOT[1]); let k = 0, on = true, t = 0; const a = V(x, 7.998, 1.121), b = V(x, 7.985, FLOOR);
    const off = tick(dt => { t += dt; if (t > 9) on = false; k = lag(k, on ? 1 : 0, 9, dt); s.flow(a, b, on ? 0 : 1 - k, on ? k : 1, .2); h?.set(k * .7 / (1 + Math.hypot(x - me.x, 7.9 - me.y) * .5), .5); wet(Math.min(1,t),k); if (!on && k < .02) { off(); release(s); h?.stop(); delete run_[n.id]; S.drip(.5); } }); run_[n.id] = () => { on = false; }; } });
}
