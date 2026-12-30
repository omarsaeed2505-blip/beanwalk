// Every sound is made here from tones and noise; nothing is downloaded.
let C = null, out, dry, room, noise, quiet = false; const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
function build() {
  C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = quiet ? 0 : .8; const c = C.createDynamicsCompressor(); out.connect(c); c.connect(C.destination); dry = C.createGain(); dry.connect(out);
  noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const ir = C.createBuffer(2, C.sampleRate * 1.1, C.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; y += (Math.random() * 2 - 1 - y) * (.5 - .4 * t); d[i] = y * (1 - t) ** 3.2; } } room = C.createConvolver(); room.buffer = ir; const w = C.createGain(); w.gain.value = .32; dry.connect(room); room.connect(w); w.connect(out);
}
const live = () => C && C.state === 'running' && !quiet;
const gain = (v, to = dry) => { const g = C.createGain(); g.gain.value = v; g.connect(to); return g; };
function ring(fs, decay, vol, at = 0) { if (!live()) return; const t = C.currentTime + at; fs.forEach(([f, a = 1, d = 1], i) => { const o = C.createOscillator(), g = gain(0); o.frequency.value = f * rnd(.996, 1.004); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .0015); g.gain.exponentialRampToValueAtTime(1e-5, t + decay * d); o.connect(g); o.start(t); o.stop(t + decay * d + .02); }); }
function puff(f, q, decay, vol, at = 0, type = 'bandpass', f2) { if (!live()) return; const t = C.currentTime + at, s = C.createBufferSource(), b = C.createBiquadFilter(), g = gain(0); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + decay); b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.01, decay * .2)); g.gain.exponentialRampToValueAtTime(1e-5, t + decay); s.connect(b); b.connect(g); s.start(t, rnd(0, 1.5)); s.stop(t + decay + .03); }
export const S = {
  wake() { if (!C) try { build(); } catch { return; } if (C.state !== 'running') C.resume?.(); },
  mute(v) { quiet = v; if (C) out.gain.setTargetAtTime(v ? 0 : .8, C.currentTime, .05); }, get muted() { return quiet; },
  cup(v = 1) { ring([[2150, .5], [3480, .32, .7], [5320, .18, .45], [1240, .16, .5]], .22, .10 * v); puff(3800, 1, .02, .10 * v); },
  glass(v = 1) { ring([[1870, .5, 1.2], [3920, .35], [6240, .2, .6]], .55, .07 * v); },
  wood(v = 1) { ring([[210, .8], [430, .4, .6], [690, .15, .4]], .10, .22 * v); puff(700, 1.2, .035, .16 * v); },
  stone(v = 1) { ring([[320, .5], [880, .2, .5]], .06, .16 * v); puff(1700, 1, .03, .12 * v); },
  clunk() { ring([[128, 1], [262, .6, .8], [618, .3, .5], [1430, .12, .4]], .20, .30); puff(900, .8, .06, .3); puff(2600, 2, .03, .2, .05); },
  click(v = 1) { puff(2400, 3, .014, .35 * v); ring([[1150, .3]], .03, .09 * v); },
  bean(v = 1) { ring([[rnd(1500, 2900), .5]], .022, .06 * v); puff(rnd(2200, 4800), 3, .016, .13 * v); },
  bell() { ring([[1318, .5], [2637, .32, .8], [3951, .16, .6], [5274, .1, .4]], 1.5, .10); ring([[1760, .45], [3520, .28, .8], [5280, .12, .5]], 1.7, .09, .13); },
  coins() { for (let i = 0; i < 4; i++) ring([[rnd(3000, 5200), .3], [rnd(5600, 8200), .2]], .12, .05, .30 + i * .055); },
  step(oak) { oak ? (ring([[118, .8], [205, .4]], .07, .10), puff(420, .9, .05, .055)) : (puff(1500, .8, .035, .035), ring([[170, .5]], .045, .055)); },
  sip() { puff(1500, 2.2, .42, .055, 0, 'bandpass', 3000); ring([[185, .5]], .07, .05, .46); },
  crunch() { for (let i = 0; i < 9; i++) puff(rnd(1700, 5200), 1.4, rnd(.012, .035), rnd(.05, .17), i * rnd(.016, .03)); },
  leaf() { for (let i = 0; i < 7; i++) puff(rnd(3200, 7200), .9, rnd(.05, .14), .028, i * .05); },
  whoosh(v = 1) { puff(260, .7, .7, .06 * v, 0, 'bandpass', 900); },
  door() { puff(120, 1.2, .9, .16, 0, 'bandpass', 220); ring([[86, .6], [131, .3]], .35, .09, .02); },
  soft() { ring([[523, .4], [1046, .16, .7]], .7, .045); }, chord() { [[392, 0], [493.9, .09], [587.3, .18], [784, .30]].forEach(([f, t]) => ring([[f, .5], [f * 2, .14, .6]], 1.6, .045, t)); },
  drip() { ring([[rnd(900, 1500), .5]], .05, .05); }, paper() { puff(4200, .7, .16, .06); puff(5200, .8, .1, .05, .09); }, scoop() { puff(1900, .9, .28, .09, 0, 'bandpass', 3100); },
};
// a sound that goes on until you stop it: set(volume, 0..1 how far)
const KIND = { grind: [[['noise', 'bandpass', 850, .9, .5], ['noise', 'bandpass', 3100, 1.2, .16], ['sawtooth', 'lowpass', 96, 1, .16]], (n, k, t) => { n[0].f.frequency.setTargetAtTime(700 + k * 700, t, .1); n[2].o.frequency.setTargetAtTime(92 + k * 34, t, .15); }],
  steam: [[['noise', 'highpass', 3200, .7, .15], ['noise', 'bandpass', 900, 1.6, .28]], (n, k, t) => { n[1].f.frequency.setTargetAtTime(520 + k * 1500, t, .1); n[0].f.frequency.setTargetAtTime(4200 - k * 1200, t, .1); }],
  pour: [[['noise', 'bandpass', 1300, 1.3, .15], ['noise', 'bandpass', 3600, 2, .04]], (n, k, t) => n[0].f.frequency.setTargetAtTime(700 + k * 1300, t, .1)],
  pump: [[['triangle', 'lowpass', 56, 1, .22], ['sine', 'lowpass', 112, 1, .07], ['noise', 'bandpass', 420, 2, .05]], () => { }],
  water: [[['noise', 'bandpass', 1900, .7, .16], ['noise', 'lowpass', 500, .7, .1]], () => { }],
  rub: [[['noise', 'bandpass', 2600, .8, .22]], (n, k, t) => n[0].f.frequency.setTargetAtTime(1800 + k * 2200, t, .05)],
  room: [[['noise', 'lowpass', 260, .5, .028], ['noise', 'bandpass', 620, .8, .006]], () => { }] };
export function loop(kind) { let nodes = null, g, dead = false; const [parts, tune] = KIND[kind];
  return { set(v, k = 0) { if (dead || !live()) return; if (!nodes) { if (v < .005) return; g = gain(0); nodes = parts.map(([w, type, f, q, a]) => { const o = w === 'noise' ? C.createBufferSource() : C.createOscillator(), b = C.createBiquadFilter(), h = gain(a, g); if (w === 'noise') { o.buffer = noise; o.loop = true; b.frequency.value = f; } else { o.type = w; o.frequency.value = f; b.frequency.value = 900; } b.type = type; b.Q.value = q; o.connect(b); b.connect(h); o.start(); return { o, f: b }; }); } g.gain.setTargetAtTime(v, C.currentTime, .06); tune(nodes, k, C.currentTime); },
    stop() { dead = true; if (nodes) { const t = C.currentTime; g.gain.setTargetAtTime(0, t, .08); nodes.forEach(n => n.o.stop(t + .6)); } } }; }
