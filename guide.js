// the first minute: look, walk, touch a light, watch a coffee being made, drink it - then the shop is yours
import { $, T, cam, point } from './shop.js';
import { me, now, run, until, wait, turn, aim, go, here, still, nodes, hands, hint, calm, ghost, forward, buzz, last, Things } from './move.js';
import { ripple, seat } from './touch.js';
import { S } from './sound.js';
import { bill } from './act.js';
import * as C from './coffee.js';
import { sit, out, sip, hold, mode } from './tour.js';

const at = (x, y) => () => new T.Vector3(x, y, .5).unproject(cam), centre = n => new T.Vector3(...n.c);
let skipped = false;

export const counterSeat = () => [...seat].sort((a, b) => Math.hypot(a.at[0] + 8.56, a.at[1] + .35) - Math.hypot(b.at[0] + 8.56, b.at[1] + .35))[0];
let speech;
function say(text, i) {
  clearTimeout(speech); const g = $('#guide'); g.classList.add('off'); if (!text) return;
  speech = setTimeout(() => { g.querySelector('span').textContent = text; [...g.querySelectorAll('i')].forEach((d, j) => d.className = j < i ? 'done' : j === i ? 'on' : ''); g.classList.remove('off'); }, 220);
}
// one thing to do. Left alone for a while it does itself, so nobody can get stuck here
function act(done, play, idle = 6, most = 16) {
  const from = now; let self = false;
  return until(dt => { if (skipped || done(dt)) return true; if (!self && (now - Math.max(from, last.t) > idle || now - from > most)) { self = true; ghost(); play(); } return now - from > most + 9; });
}
const tapped = () => { let q = null; const key = e => { if (e.key === 'Enter' || e.key === ' ') q = { x: innerWidth / 2, y: innerHeight / 2 }; }; addEventListener('keydown', key); hands({ look: true, up(g) { if (g.far < 24) q = g; } }); return { get: () => q, end() { removeEventListener('keydown', key); hands(null); } }; };

export async function guide(first, base, keep) {
  const body = document.body.dataset, skip = $('#skip'); body.guide = 'look'; mode('free'); me.busy = true; let seen; try { seen = localStorage.getItem('seen'); } catch { } skip.hidden = !seen; skip.onclick = () => { skipped = true; skip.hidden = true; };
  const face = aim([base.x, base.y, 1.6], [-2.15, .2, 1.75]);
  try {
    // 1 look
    if (first < 1) { say('Drag to look around', 0); let was = me.yaw, sum = 0; hands({ look: true }); ghost(at(.34, -.12), at(-.34, -.12), 2.4, .5);
      await act(() => { sum += Math.abs(turn(me.yaw - was)); was = me.yaw; return sum > .3; }, () => { const y = me.yaw; go({ ...here(), yaw: y - .4 }, 1.2).then(ok => ok && go({ ...here(), yaw: y }, 1.2)); });
      hands(null); ghost(); buzz(8); if (!skipped) await wait(.35); keep(1); }
    // 2 walk
    if (first < 2 && !skipped) { still(); body.guide = 'walk'; say('Hold the button to walk', 1); await go({ ...here(), yaw: face.yaw, pitch: face.pitch, zoom: 1 }, .7); let x = me.x, y = me.y, way = 0, held = 0; me.busy = false; hands({ look: true }); const btn = $('#hold'); btn.classList.add('call');
      await act(dt => { way += Math.hypot(me.x - x, me.y - y); x = me.x; y = me.y; if (btn.classList.contains('on')) { held += dt; last.t = now; } return way > 1.15 || held > 1.6; }, () => { btn.classList.add('on'); forward(true); });
      btn.classList.remove('call', 'on'); forward(false); me.busy = true; hands(null); buzz(8); keep(2); }
    // 3 a light
    const menu = nodes('SIGN - Hanging Menu')[0], up = () => { const p = [me.x, me.y, 1.6], c = [-2.35, -.05, 2.62]; return aim(p, c); };
    if (first < 3 && !skipped) { still(); body.guide = 'light'; const lamps = nodes(/Halo/); say('Touch a light', 2); await go(up(), .9); hint(lamps, .5); const spot = new T.Vector3(-2.9, -.37, 3.2), t = tapped(); ghost(() => spot, null, 2, .2);
      let own = null; await act(() => own || t.get(), () => { own = { p: spot }; }); const q = t.get(), p = (q && q.x !== undefined && point(q.x, q.y)) || spot; t.end(); ghost(); calm();
      if (!skipped) { ripple(p.x, p.y, 1); S.chord(); buzz(12); await wait(1.1); } keep(3); }
    // 4 the menu, and the shop makes the coffee
    if (!skipped && first < 3.5) { still(); body.guide = 'menu'; say('Touch the menu', 3); hint(menu, .55); go(up(), .5); const t = tapped(); ghost(() => new T.Vector3(menu.c[0], menu.c[1], 2.35), null, 2, .2); let own = false; await act(() => own || t.get(), () => { own = true; }); t.end(); ghost(); calm(); }
    if (!skipped && first < 4) { keep(3.5); skip.hidden = true; still(); S.click(.6); buzz(12); body.guide = 'watch'; say('Your espresso is being made', 3); C.kit(); mode('make'); hold.on = false; C.auto.on = true; me.rate = 2; wait(6).then(() => say('')); const d = C.MENU[0][0]; await C.order(d); C.auto.on = false; bill.push(d); keep(4); mode('free'); await out(true); me.rate = 1.7;
      await sit(counterSeat()); me.rate = 1;
    }
    if (!skipped) {
      skip.hidden = true; me.busy = false;
      // 5 drink
      body.guide = 'sip'; say('Hold the cup to sip', 4); const cup = C.mine.cup, h = () => Things.get(2001); hands({ down: g => h()?.down(g), drag: g => h()?.drag(g), up: g => h()?.up(g) }); ghost(() => cup.g.getWorldPosition(new T.Vector3()), null, 2.4, .6);
      await act(() => C.mine.sips > 0 && !me.busy, () => sip()); }
  } catch (e) { console.error(e); if (C.making()) C.leave(); hold.on = false; calm(); }
  still(); forward(false); hands(null); ghost(); C.auto.on = false; me.rate = 1; me.busy = false; keep(9); skip.hidden = true; try { localStorage.setItem('seen', 1); } catch { }
  mode('free'); say('Now touch what glows', 5); const t0 = now; until(() => now - t0 > 4.5).then(() => { $('#guide').classList.add('off'); setTimeout(() => $('#guide').remove(), 600); }); delete body.guide;
}
