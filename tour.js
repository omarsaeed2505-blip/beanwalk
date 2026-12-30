// The visit: arriving, walking, carrying, sitting down.
import { $, U, H, T, gl, scene, cam, view, ray, get, shop, detail, setTime, time, clamp, mix, ease, smooth } from './shop.js';
import { V, make, setId, glow } from './props.js';
import { me, now, tick, run, wait, lag, turn, aim, go, here, stroll, still, nodes, touch, hands, hint, calm, forward, whenRising, onFloor, listen, start, point, put, buzz, last, nearest } from './move.js';
import { S, loop } from './sound.js';
import * as C from './coffee.js';
import { things, ripple, swing, knock } from './touch.js';
import { scrub, sample } from './scrub.js';
import { bill } from './act.js';
import { guide, counterSeat } from './guide.js';

const wide = () => innerWidth > innerHeight, M4 = T.Matrix4;
export const mode = m => { document.body.dataset.mode = m; };
export function label(t = '', n = '') { $('#label span').textContent = t; $('#label b').textContent = n; $('#label').classList.toggle('none', !t); }
C.onSay((t, n) => label(t, n));

// ---------- seven stops ----------
export const STOPS = [['The arch', [-9.4, -7.2], [-9.4, -3, 1.75]], ['The strip bar', [-10.2, -1.9], [-5.5, 2.2, 1.5]], ['The pastry case', [-5.2, -2.0], [-5.1, .2, 1.15]], ['The espresso bar', [-2.0, -2.45], [-2.0, .3, 1.75]], ['The harvest table', [4.9, -.3], [7.4, 2.4, 1.1]], ['The lounge', [5.3, 4.8], [7.3, 6.9, 1.05]], ['The scrub boutique', [1.0, 3.2], [-.4, 5.6, 1.2]]];
let stop = -1; const show = i => { if (i === stop) return; stop = i; [...$('#dots').children].forEach((b, j) => { b.classList.toggle('on', j === i); j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); };
export async function visit(i) { if (me.busy) return; const [name, at, see] = STOPS[i]; show(i); label(name); return stroll(...at, aim([...at, 1.6], see)); }
STOPS.forEach(([n], i) => { const b = document.createElement('button'); b.setAttribute('aria-label', n); b.onclick = () => { S.wake(); visit(i); }; $('#dots').append(b); });
let since = 0; tick(dt => { if ((since += dt) < .5 || me.busy || document.body.dataset.mode !== 'free') return; since = 0; let b = -1, bd = 2.6; STOPS.forEach(([, a, s], i) => { const d = Math.min(Math.hypot(a[0] - me.x, a[1] - me.y), Math.hypot(s[0] - me.x, s[1] - me.y) + .6); if (d < bd) { bd = d; b = i; } }); if (b !== stop && b >= 0) { show(b); label(STOPS[b][0]); } });

// ---------- the tray in your hands ----------
export const hold = { on: false, k: 0, yaw: 0, from: V(), rot: 0, low: 0, lo: 0 }; // low = lowered out of sight while the hands do something else
const P = V();
export function take() { const t = C.mine.tray; if (!t) return; scene.attach(t); hold.on = true; hold.k = 0; hold.yaw = me.yaw; hold.from.copy(t.position); hold.rot = t.rotation.z; }
tick(dt => { const t = C.mine.tray; if (!t || !hold.on) return; hold.k = Math.min(1, hold.k + dt / 1.2); hold.yaw += turn(me.yaw - hold.yaw) * (1 - Math.exp(-9 * dt)); const e = (wide() ? .334 : .436) + clamp(-me.pitch-.04,0,.57)*.52, d = wide() ? .60 : .64, s = wide() ? .02 : .076, c = Math.cos(hold.yaw), n = Math.sin(hold.yaw), f = Math.cos(e) * d;
  P.set(me.x + c * f + n * s, me.y + n * f - c * s, me.z - Math.sin(e) * d - .035 + Math.sin(me.bob + .7) * .004); hold.lo = clamp(hold.lo + Math.sign(hold.low - hold.lo) * dt / .5); P.z -= ease(hold.lo) * .5; t.visible = hold.lo < .98; const k = ease(hold.k); t.position.lerpVectors(hold.from, P, k); t.position.z += Math.sin(k * Math.PI) * .05; t.rotation.z = hold.rot + turn(hold.yaw + Math.PI / 2 - hold.rot) * k; });

// ---------- a drink, from the board to your hands ----------
export async function coffee(ready) { // ready = a drink chosen by touching its machine
  if (me.busy) return; calm(); if (Math.hypot(me.x + 2, me.y + 1.8) > 4.2 && !await visit(3)) return; if (me.busy) return; still(); C.kit(); mode('make'); $('#leave').hidden = false; if (me.sit) me.sit = null; const d = ready || await C.menu(); if (!d) { mode('free'); return visit(3); }
  if (d.pastry) { mode('free'); label(d.name, d.price); return things.pastry(d.pastry); }
  hold.on = false; await C.order(d); mode('free'); label(d.name); bill.push(d); await out(); offer();
}
export async function out(near) { // along the bar, through the little gates, to the pastry case (near: only just outside)
  me.busy = true; take(); await go({ x: -1.0, y: 1.22, z: 1.6, yaw: Math.PI, pitch: -.10, zoom: 1 }, 1.7); let open = true; const off = tick(() => { const d = Math.hypot(me.x + 7.14, me.y - .15); swing('gate', smooth(1.7, .75, d)); if (!open && d > 1.7) off(); });
  const way = [[-5.2, 1.25], [-6.75, 1.12], [-7.12, .45], [-7.12, -.75], [-6.5, -1.65]];
  await (near ? stroll(-7.2, -1.25, {}, 1.9, way.slice(0, 4)) : stroll(-5.35, -1.80, { yaw: 1.50, pitch: -.20 }, 1.65, way)); open = false; me.busy = false;
}
$('#leave').onclick = () => { if (C.making()) { C.leave(); mode('free'); visit(3); } else if (!C.closeMenu()) things.leave?.(); };

// ---------- sitting down ----------
function seated(s, tray) {
  const [x, y] = s.at, t = s.table, yaw = Math.atan2(t[1] - y, t[0] - x);
  // Leave room below the tin for the stops on a sideways phone.
  const reach = Math.hypot(t[0]-x,t[1]-y)+.04;
  const pitch = s.pitch ?? (tray && wide() ? Math.min(-.30,Math.atan2(t[2]-s.z,reach)+.17) : -.30);
  return { x: x - Math.cos(yaw) * .04, y: y - Math.sin(yaw) * .04, z: s.z, yaw, pitch, zoom: 1 };
}
export async function sit(s) {
  if (me.busy) return;
  const [x,y] = s.at, t = s.table, n = nearest(x,y,2) || [x,y], pose = seated(s,hold.on), face = pose.yaw;
  me.busy = true; if (me.sit?.id) put(me.sit.id, null, 0); label('');
  if (Math.hypot(me.x - x, me.y - y) > .9) await stroll(...n, { yaw: face, pitch: -.1 }, 1.9); await go(pose, 1.25); S.soft(); me.sit = s;
  const tr = C.mine.tray; if (tr && hold.on) { hold.on = false; const a = tr.position.clone(), r = tr.rotation.z, q = r + turn(face + Math.PI / 2 - r); await run(1.0, k => { tr.position.set(mix(a.x, t[0], k), mix(a.y, t[1], k), mix(a.z, t[2], k) + Math.sin(k * Math.PI) * .07); tr.rotation.z = mix(r, q, k); }); S.cup(.8); buzz(12); offer(); } me.busy=false;
}
function rise() { if (!me.sit) return; me.sit = null; calm(); const c = C.mine; if (c.tray && c.sips < 4) { take(); offer(); } }
tick(() => { if (me.sit && Math.hypot(me.x - me.sit.at[0], me.y - me.sit.at[1]) > .25) rise(); });

// ---------- drinking it ----------
const cupGlow = v => { if(C.mine.cup) glow(C.mine.cup.g,v); };
const tinGlow = v => { if(C.K?.tin) glow(C.K.tin,C.mine.grounds?v:0); };
let sipping=false;
async function toBasin(){
  if(me.busy || !C.mine.grounds) return;
  calm(); still(); me.busy=true;
  S.click(.5); buzz(10);
  if(me.sit){me.sit=null; take();}
  label(STOPS[6][0]);
  const end=[-1.12,6.89];
  await stroll(...end,aim([...end,1.6],[-1.06,7.88,.98]),2.05);
  me.busy=false;
  if(C.mine.grounds) scrub();
}
export function offer(){
  const m=C.mine;
  if(!m.cup)return;
  if(m.balm){setId(C.K.tin,2002);touch(2002,{tap:sample});}
  else if(m.grounds){
    setId(C.K.tin,2002);
    touch(2002,{tap:toBasin});
    hint(tinGlow,me.sit && m.sips<4?.14:.38);
  }
  if(m.sips>=4) return;
  setId(m.cup.g,2001);
  touch(2001,{
    down(g){
      if(me.busy || sipping || !me.sit || m.sips>=4) return false;
      g.grip={held:true,turn:0,pull:0};
      sip(g.grip);
    },
    drag(g){
      if(!g.grip) return false;
      g.grip.turn=clamp((g.x-g.x0)*.009,-1.2,1.2);
      g.grip.pull=clamp((g.y0-g.y)*.006,-.65,1);
    },
    up(g){if(g.grip) g.grip.held=false;},
    tap(){
      if(!me.sit && !me.busy && hold.on){calm();S.cup(.36);buzz(8);things.table();}
    }
  });
  hint(cupGlow,me.sit?.25:.17);
}

// The rim comes close first. A resting thumb can linger over the cup and
// turn the handle. The coffee follows with a slight delay, then settles.
export async function sip(grip={held:false,turn:0,pull:0}){
  const m=C.mine, c=m.cup;
  if(!c || sipping || m.sips>=4 || me.busy || !me.sit)return;
  sipping=me.busy=true; still(); calm(); buzz(7);
  const g=c.g,home=m.tray, local=g.position.clone(), localQ=g.quaternion.clone();
  scene.attach(g);
  const p0=g.position.clone(),q0=g.quaternion.clone(),pitch=me.pitch;
  const l0=c.level,l1=[.70,.45,.22,.035][m.sips]*m.full;
  const right=V(Math.sin(me.yaw),-Math.cos(me.yaw),0),up=V(0,0,1);
  const fwd=V(Math.cos(me.yaw),Math.sin(me.yaw),0);
  const eye=V(me.x,me.y,me.z+Math.sin(me.bob)*.007),at=V(),a=new T.Quaternion(),b=a.clone();
  const swirl=c.top.u.uL.value[3], angle=c.top.u.uT.value.z;
  let roll=0,pull=0,lagged=0;
  function pose(k,tilt=0){
    const d=(wide()?1.35:1)*Math.max(.137,c.r*4.8)*(1-pull*.12);
    const focus=.79+.08*pull, tip=tilt*(c.glass?.36:.49);
    me.pitch=mix(pitch,-focus+.02,k);
    at.copy(eye).addScaledVector(fwd,d*Math.cos(focus)+tip*.034);
    at.z-=d*Math.sin(focus)+c.h*.86;
    g.position.lerpVectors(p0,at,k);
    g.position.z+=.035*Math.sin(Math.PI*k);
    a.setFromAxisAngle(up,roll*k); b.setFromAxisAngle(right,tip);
    g.quaternion.copy(b).multiply(a).multiply(q0);
    C.shade(g,1-smooth(0,.12,k));
    c.top.u.uT.value.z=angle+(roll-lagged)*.58*k;
    swirl.set((roll-lagged)*.53*k, .043*(roll-lagged)*k, .029*Math.sin(Math.PI*k*2.5)*k,0);
  }
  // Give the first look a beat longer. Holding keeps the rim close indefinitely.
  const glance = m.sips === 0 || grip.held;
  await run(glance ? .94 : .80,k=>pose(k));
  await new Promise(done=>{
    let t=0;
    const off=tick(dt=>{
      t+=dt; roll=lag(roll,grip.turn,9,dt); pull=lag(pull,grip.pull,7,dt);
      lagged=lag(lagged,roll,3.1,dt); pose(1);
      if (document.body.dataset.guide === 'sip' && t > 2.5) grip.held = false;
      if(!grip.held && t>(glance ? .28 : .21)){off();done();}
    });
  });
  await run(.26,k=>pose(1,k)); S.sip(); buzz(9); m.sips++;
  await run(.47,k=>{
    c.fill(mix(l0,l1,k));
    c.ice?.children.forEach(i=>{i.position.z=Math.min(i.position.z,c.z()*.9+.01);});
    if(c.cream){
      c.cream.scale.setScalar(Math.max(.02,1-.24*(m.sips-1+k)));
      if(m.drink.cold==='frappe') c.cream.position.z=c.z()-.002;
    }
  });
  await run(.68,k=>pose(1-k,1-smooth(0,.53,k)));
  home.add(g);g.position.copy(local);g.quaternion.copy(localQ);
  S.cup(.66);m.hot*=.7;
  run(.7,(_,k)=>{const v=.065*Math.sin(19*k)*(1-k)**2; swirl.set(2*v,v,.63*v,0);},k=>k);
  me.busy=sipping=false;
  evening(m.sips/4);offer();
  if(m.sips===4){
    label('');ripple(me.x,me.y,.8); S.chord(); mode('rest');
    // Turn the tray to offer the other half of the order.
    if(m.grounds){
      const z=home.rotation.z;
      run(1.55,(_,k)=>{
        if(!me.sit || hold.on || m.tray!==home || document.body.dataset.mode!=='rest')return;
        home.rotation.z=z+1.33*smooth(.12,1,k);
      },k=>k);
    }
    const t=last.t;
    const off=tick(()=>{if(last.t>t){off();if(document.body.dataset.mode==='rest')mode('free');}});
  }
}
let dusk = null; export function evening(k) { const v0 = time.v, d0 = time.dim, job = dusk = {}; return run(3.4, q => { if (dusk !== job) return; time.dim = mix(d0, 1 - .22 * k, q); setTime(mix(v0, Math.max(v0, .75 * k), q)); }); }
export const setSky = v => { dusk = {}; time.dim = Math.min(1, time.dim + .02); setTime(v); $('#sky').dataset.t = v < -.4 ? 'day' : v > .4 ? 'night' : 'dusk'; };
export function sky(v, d = 2.4) { const v0 = time.v, d0 = time.dim, job = dusk = {}; $('#sky').dataset.t = v < -.4 ? 'day' : v > .4 ? 'night' : 'dusk'; return run(d, q => { if (dusk !== job) return; time.dim = mix(d0, 1, q); setTime(mix(v0, v, q)); }); }

// ---------- buttons and floor ----------
whenRising(rise);
const H_ = $('#hold');
let walker = null;
function releaseWalk(e) {
  if (walker === null || (e?.pointerId != null && e.pointerId !== walker)) return;
  walker = null; H_.classList.remove('on'); forward(false);
}
H_.addEventListener('pointerdown', e => {
  e.preventDefault(); if (walker !== null || me.busy) return;
  S.wake(); walker = e.pointerId; H_.classList.add('on'); forward(true);
});
for (const e of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture', 'blur']) H_.addEventListener(e, releaseWalk);
addEventListener('blur', releaseWalk);
addEventListener('pagehide', releaseWalk);
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseWalk(); });
H_.addEventListener('contextmenu', e => e.preventDefault()); H_.addEventListener('keydown', e => { if (!me.busy && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); forward(true); } }); H_.addEventListener('keyup', () => forward(false));
$('#sound').onclick = e => { S.wake(); const v = !S.muted; S.mute(v); $('#sound').setAttribute('aria-pressed', v); $('#sound').setAttribute('aria-label', v ? 'Sound on' : 'Mute'); };
$('#sky').onclick = () => { S.wake(); const t = $('#sky').dataset.t; sky({ dusk: 1, night: -1, day: 0 }[t]); };
let ring; onFloor(g => { const p = point(g.x, g.y); if (!p) return; if (p.z > 2.75) {
  // A thumb aimed at the suspension above the board belongs to the menu too.
  const line = ray(g.x,g.y), a = line.origin, v = line.direction, t = (.187 - a.y) / v.y;
  const x = a.x + v.x*t, z = a.z + v.z*t;
  if (v.y > 0 && t > 0 && t < Math.min(6,a.distanceTo(p)) && x > -3.2 && x < -.84 && z > 2.61 && z < 3.18) return coffee();
  return ripple(p.x, p.y, 1);
} if (p.x > 10.2 && p.y > -1.9 && p.y < 7.1 && p.z > .3 && p.z < 1) { const y = -1 + 1.7 * clamp(Math.round((p.y + 1) / 1.7), 0, 4); return sit({ at: [10.55, y], z: 1.15, table: [9.93, y, .779] }); } if (p.z > .3 && !(me.sit && p.z < .5)) return knock(g, p); S.soft(); ring ??= scene.add(ring = make(new T.PlaneGeometry(2, 2), 'WASH', { c: [1, .78, .50], order: 8 })) && ring; ring.position.set(p.x, p.y, .012); ring.visible = true; run(1.1, k => { ring.scale.setScalar(.10 + .22 * k); ring.u.uK.value.y = .5 * (1 - k); ring.visible = k < 1; }, k => k); stroll(p.x, p.y); });


// ---------- arriving ----------
const page = $('#c'), first = $('#first'), cup = $('#cup'), P0 = load.place, note = load.note;
const base = () => ({ x: wide() ? -5.7 : -4.9, y: wide() ? -2.6 : -2.75 });
// where the visitor is, kept in case the phone takes the picture away
const spot_ = P0 || { step: 0 };
let gone = false;
function keep(step) {
  if (gone) return;
  if (step !== undefined) spot_.step = step;
  if (document.body.dataset.mode === 'free' && !document.body.dataset.guide && !me.busy) {
    const [x,y] = (me.sit && nearest(me.x, me.y)) || [me.x, me.y];
    Object.assign(spot_, { x, y, yaw: me.yaw, pitch: me.pitch });
  }
  spot_.sky = time.v; spot_.muted = S.muted;
  note('place', JSON.stringify(spot_));
}
addEventListener('pagehide', () => { if (!gone) note('place', null); });
addEventListener('pageshow', e => { if (e.persisted) keep(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && load.shown) keep(); });
function lost() {
  if (gone) return;
  view.off = true; first.hidden = false; cup.style.transform = '';
  document.documentElement.classList.add('lost','ready');
  keep(); gone = true;
  const count = 1 + (+load.read('again') || 0);
  if (!note('again', count) || count > 3) return load.sorry();
  if (!document.hidden) note('low', 1); // a phone also drops the picture of a page it has put away
  let sent = false;
  function back() {
    if (document.hidden || sent) return;
    sent = true; document.removeEventListener('visibilitychange', back);
    location.reload();
  }
  setTimeout(back, 240);
  document.addEventListener('visibilitychange', back);
}
load.recover = lost;
if (load.interrupted) lost();

// the shop opens inside the cup: the coffee clears, then the cup comes past you
function rim(s) { const c = cup.offsetWidth, h = .211 * c * s; page.style.clipPath = `inset(${page.clientHeight / 2 - h}px ${page.clientWidth / 2 - h}px round ${.081 * c * s}px)`; cup.style.transform = `scale(${s})`; }
async function arrive() {
  const shopReady = shop(get('b.bin'));
  const finishes = get('c.bin', 'low', 99).catch(() => null);
  await shopReady; if (gone) return;
  if (P0?.muted) { S.mute(true); $('#sound').setAttribute('aria-pressed','true'); $('#sound').setAttribute('aria-label','Sound on'); }
  document.documentElement.style.setProperty('--p', 1); setSky(P0?.sky ?? 0); U.uWake.value = 99; const b = base(), back = P0?.x !== undefined, end = back ? { x: P0.x, y: P0.y, z: 1.6, yaw: P0.yaw, pitch: P0.pitch, zoom: 1 } : aim([b.x, b.y, 1.6], [-2.15, .2, 1.95]);
  const flyIn = !load.reduced && !P0;
  Object.assign(me, !flyIn ? end : { x: -3.9, y: -2.2, z: 2.85, yaw: end.yaw + .55, pitch: -1.02 }, { busy: true }); listen(page); things(); swing('door', 1); addEventListener('pointerup', () => { S.wake(); loop('room').set(1); }, { once: true });
  await load.open; if (gone) return;
  load.shown = true; clearTimeout(load.limit); $('#note')?.remove();
  if (flyIn) rim(1);
  if (spot_.step === 4) {
    const s = counterSeat();
    Object.assign(me, seated(s,true), {sit:s});
    C.served(s.table, me.yaw); offer(); bill.push(C.mine.drink);
  }
  start();
  if (back && !me.sit) {
    const safe = nearest(me.x, me.y) || [b.x,b.y];
    if (Math.hypot(safe[0]-me.x, safe[1]-me.y) > .08) [me.x,me.y] = safe;
  }
  await wait(.12); page.classList.add('on'); await wait(.5); ripple(-3, -.4, 1); if (flyIn) go({ ...end, how: k => 1 - (1 - k) ** 3 }, 2.6);
  if (flyIn) { const c = cup.offsetWidth, far = Math.log(1.02 * Math.max(page.clientWidth, page.clientHeight) / (2 * .187 * c)); await run(1.25, k => rim(Math.exp(far * k)), k => k * k * (3 - 2 * k)); } page.style.clipPath = ''; first.hidden = true; $('meta[name=theme-color]').content = '#1c1210'; finishes.then(detail).catch(() => { });
  keep(); setInterval(keep, 3000); setTimeout(() => { if (!gone) note('again', null); }, 60000); if (flyIn) await wait(1.0);
  if (new URLSearchParams(location.search).has('free') || spot_.step > 4) { me.busy = false; mode('free'); } else await guide(spot_.step, b, keep);
}
arrive().catch(() => { if (gone) return; view.off = true; document.documentElement.classList.add('lost', 'ready'); first.hidden = false; cup.style.transform = ''; load.sorry(); });
if (location.hostname === '127.0.0.1') window.tour = { me, C, sit, coffee, visit, hold, sip, sky, things, U, time };
