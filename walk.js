import * as T from 'three';
const $ = s => document.querySelector(s), W = (x, y, z) => new T.Vector3(x, z, -y), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
// plan metres: where to stand, what to look at (x, y, height), where the bean floats
const STOPS = [
  { n: 'The arch', at: [-9.4, -7.2], see: [-9.4, -3, 1.75] },
  { n: 'The strip bar', at: [-10.2, -1.9], see: [-5.5, 2.2, 1.5], bean: [-8.2, 0.2, 1.45] },
  { n: 'The pastry case', at: [-5.2, -2.2], see: [-5.0, 0.4, 1.3], bean: [-5.2, -0.5, 1.75] },
  { n: 'The espresso bar', at: [-2.0, -2.3], see: [-2.1, 0.4, 1.5], bean: [-2.2, -0.5, 1.75] },
  { n: 'The harvest table', at: [4.9, -0.3], see: [7.4, 2.4, 1.1], bean: [6.6, 1.5, 1.35] },
  { n: 'The lounge', at: [5.3, 4.8], see: [7.3, 6.9, 1.05], bean: [7.0, 6.5, 1.25] },
  { n: 'The scrub boutique', at: [1.0, 3.2], see: [-0.4, 5.6, 1.2], bean: [0.0, 5.0, 1.35] }];
const STEPS = ['Bean', 'Roast', 'Grind', 'Brew', 'Cup', 'Scrub'];

const gl = new T.WebGLRenderer({ canvas: $('#c'), antialias: devicePixelRatio < 2.5, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .05, 200);
scene.add(cam); let ratio = Math.min(devicePixelRatio, 2);
const hemi = new T.HemisphereLight(0xfff6e8, 0x8a6a4a, 2.2), sun = new T.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-3, 8, 4); scene.add(hemi, sun);
const U = { eve: { value: 0 }, cut: { value: 9 }, fade: { value: 0 }, door: { value: 0 }, eye: { value: new T.Vector3() }, lo: { value: new T.Vector3() }, size: { value: 1 }, art: { value: null } };
function fit() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 56; cam.updateProjectionMatrix(); } addEventListener('resize', fit); fit();

// ---------- the shop ----------
const VS = `attribute vec4 nor; attribute vec2 lit; uniform vec3 lo; uniform float size; varying vec3 P, N; varying vec2 L;
void main(){ P = lo + position.xyz * size; N = nor.xyz; L = lit * lit; gl_Position = projectionMatrix * viewMatrix * vec4(P.x, P.z, -P.y, 1.); }`;
const FS = `precision highp float; varying vec3 P, N; varying vec2 L; uniform vec3 col, eye; uniform vec4 box; uniform vec2 pic; uniform float eve, cut, fade, door; uniform sampler2D art;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return n2(p)*.5 + n2(p*2.1+3.)*.3 + n2(p*4.3+7.)*.2; }
float line(float x, float s, float w){ float d = abs(fract(x/s+.5)-.5)*s, e = fwidth(x); return (1.-smoothstep(w, w+e*1.3, d)) * clamp(1.2-e/s*3., 0., 1.); }
void main(){
  if (P.z > cut) discard; vec3 n = normalize(N), a = abs(n), v = normalize(eye - P); if (dot(n, v) < 0.) n = -n;
#if KIND==0 || KIND==7 || KIND==9
  if (abs(P.y + 3.25) < .4 && P.z > .04 && P.z < 2.35 && abs(P.x + 9.4) < door) discard;
#endif
  vec2 q = a.z > .6 ? P.xy : a.x > a.y ? P.yz : P.xz; vec3 c = col; float gloss = .0; float far = length(eye - P), near = clamp(1.3 - far/11., 0., 1.);
#if KIND==1
  vec2 g = a.z > .6 ? P.yx : q; float w = fb(vec2(g.x*26., g.y*1.3)); c *= .8 + .42*w; c *= 1. - .16*near*n2(vec2(g.x*170., g.y*5.)); gloss = .12;
#elif KIND==2
  vec2 b = vec2(1.2, .6); float r = floor(P.y/b.y); vec2 t = vec2(P.x + mod(r,2.)*.6, P.y); float id = h(floor(t/b)+9.); c *= .9 + .1*id + .14*(fb(vec2(P.x*1.1+id*9., P.y*7.))-.5); c *= 1. - .2*near*smoothstep(.62,.8,n2(vec2(P.x*14.+id*7., P.y*60.))); c *= 1. - .3*max(line(t.x, b.x, .0015), line(t.y, b.y, .0015)); gloss = .2;
#elif KIND==3
  float r = floor(P.y/.18); vec2 t = vec2(P.x + h(vec2(r,3.))*2., P.y); float id = h(vec2(floor(t.x/1.9), r)); c *= .74 + .36*id; c *= .84 + .34*fb(vec2(P.x*1.6+id*20., P.y*34.)); c *= 1. - .5*max(line(t.y, .18, .0012), line(t.x, 1.9, .0012)); gloss = .13;
#elif KIND==4
  float f1 = n2(q*42.), f2 = n2(q*31.+50.); c = mix(c, vec3(.45,.26,.14), smoothstep(.76,.8,f1)*.75*near); c = mix(c, vec3(.2,.24,.15), smoothstep(.79,.83,f2)*.6*near); gloss = .22;
#elif KIND==5
  float m = fb(q*2.2 + fb(q*3.)*1.6), k = 1.-smoothstep(0.,.05,abs(m-.5)); c = c*(.75+.5*m) + vec3(.32,.28,.2)*k*.4; gloss = .3;
#elif KIND==6
  c *= .65 + .8*n2(P.xy*9. + P.z*7.);
#elif KIND==10
  c *= .93 + .14*fb(q*1.7) + .03*near*n2(q*90.);
#elif KIND==11
  c *= .9 + .14*h(floor(q/.3)); c *= 1. - .3*max(line(q.x,.3,.002), line(q.y,.3,.002));
#elif KIND==12
  c *= .86 + .22*n2(q*90.)*near + .08*n2(q*14.);
#elif KIND==13
  float wide = a.y > a.x ? P.x : P.y; float fl = a.y > a.x ? -N.y : N.x; vec2 uv = vec2((wide - box.x)/box.y, (P.z - box.z)/box.w); if (fl < 0.) uv.x = 1. - uv.x; c = pow(texture2D(art, (pic + clamp(uv, .004, .996)) * vec2(.25, .5)).rgb, vec3(2.2));
#endif
  vec3 sky = mix(vec3(1.0,.965,.91), vec3(.10,.125,.2), eve), lamp = mix(vec3(1.0,.80,.56)*.95, vec3(1.0,.74,.46)*1.9, eve);
  float dayl = 1.5*L.x/(.45 + L.x); vec3 light = dayl*sky + L.y*lamp + mix(.05,.02,eve);
#if KIND==6
  light += .06*sky;
#endif
  vec3 o = c * light; vec3 rf = reflect(-v, n); float fr = pow(1. - max(dot(n, v), 0.), 4.);
  vec3 env = light * mix(vec3(.4,.3,.22), vec3(1.05,.98,.88), smoothstep(-.3,.7,rf.z)) ;
#if KIND==7
  float s = smoothstep(.55,.95,n2(rf.xy*3.+rf.z*2.)); o = c * (light*.35 + env*(.55 + 1.3*s)) + fr*env*.3;
#elif KIND==8
  o = col * mix(1.7, 2.3, eve);
#elif KIND==13
  o = c * (light + .08);
#else
  o += env * gloss * (.18 + 1.6*fr);
#endif
  float al = 1.;
#if KIND==9
  o = col*.25*light + env*(.15 + fr); al = .1 + .55*fr;
#endif
  float fog = smoothstep(16., 60., length(P.xy)); vec3 bg = mix(vec3(.93,.87,.77), vec3(.05,.055,.08), eve);
  o = 1. - exp(-o*1.75); o = mix(o, o*o*(3.-2.*o), .35); o = pow(o, vec3(1./2.2)); o = mix(o, bg, fog);
  gl_FragColor = vec4(mix(vec3(.957,.925,.87), o, fade), mix(0., al, fade) + (1.-fade)*step(.99, al)); }`;
let map, gw, gh, ox, oy;
const shop = new T.Group(); shop.visible = false; scene.add(shop);
async function load(bar) {
  const [meta, res, art] = await Promise.all([fetch('walk.json').then(r => r.json()), fetch('walk.bin.gz'), new T.TextureLoader().loadAsync('paintings.jpg')]); U.art.value = art;
  const all = +res.headers.get('content-length') || 9e6; let got = 0; const count = new TransformStream({ transform(ch, c) { got += ch.length; bar(Math.min(.97, got / all)); c.enqueue(ch); } });
  const buf = await new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  U.lo.value.set(...meta.lo); U.size.value = meta.size; [gw, gh] = meta.grid; ox = meta.lo[0]; oy = meta.lo[1]; map = new Uint8Array(buf, meta.g, gw * gh).slice();
  for (const p of meta.parts) {
    const s16 = new Uint16Array(buf, p.v, p.n * 6), s8 = new Int8Array(buf, p.v, p.n * 12), u8 = new Uint8Array(buf, p.v, p.n * 12), pos = new Uint16Array(p.n * 4), nor = new Int8Array(p.n * 4), lit = new Uint8Array(p.n * 2 + 2);
    const lt = new Uint8Array(p.n * 4); for (let i = 0; i < p.n; i++) { pos[i * 4] = s16[i * 6]; pos[i * 4 + 1] = s16[i * 6 + 1]; pos[i * 4 + 2] = s16[i * 6 + 2]; nor[i * 4] = s8[i * 12 + 6]; nor[i * 4 + 1] = s8[i * 12 + 7]; nor[i * 4 + 2] = s8[i * 12 + 8]; lt[i * 4] = u8[i * 12 + 9]; lt[i * 4 + 1] = u8[i * 12 + 10]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 4, true)); g.setAttribute('nor', new T.BufferAttribute(nor, 4, true)); g.setAttribute('lit', new T.BufferAttribute(lt, 4, true)); g.setIndex(new T.BufferAttribute(p.n > 65535 ? new Uint32Array(buf, p.i, p.k) : new Uint16Array(buf, p.i, p.k), 1));
    const b = p.b, flat = b[4] - b[1] < b[3] - b[0], c = p.t === 13 ? [255, 255, 255] : p.c;
    const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: T.DoubleSide, defines: { KIND: p.t }, transparent: p.t === 9, depthWrite: p.t !== 9, uniforms: { ...U, col: { value: new T.Vector3(...c.map(x => Math.pow(x / 255, 2.2))) }, box: { value: new T.Vector4(flat ? b[0] : b[1], flat ? b[3] - b[0] : b[4] - b[1], b[2], b[5] - b[2]) }, pic: { value: new T.Vector2(p.c[0] % 4, p.t === 13 ? 1 - Math.floor(p.c[0] / 4) : 0) } } });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = p.t === 9 ? 5 : p.t === 1 || p.t === 6 ? 2 : 1; shop.add(o); }
  // feet stay inside the glass, the door is the only way through the front
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const X = ox + (x + .5) * .1, Y = oy + (y + .5) * .1; if (Y > -4 && Y < -2.7 && Math.abs(X + 9.4) < .55) map[y * gw + x] = 1; else if (Y > -3.75 && Y < -2.95) map[y * gw + x] = 0; else if (Y >= -2.95 && (X < -12.7 || X > 10.7)) map[y * gw + x] = 0; }
}

// ---------- the ground outside and the sky ----------
const ground = new T.Mesh(new T.CircleGeometry(90, 48), new T.MeshBasicMaterial({ color: 0xd9ccb6 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.36; ground.visible = false; scene.add(ground);
const DAY = new T.Color(0xeddec4).convertLinearToSRGB().convertSRGBToLinear(), NIGHT = new T.Color(0x0d0e14), CREAM = new T.Color(0xf4ecde); scene.background = CREAM.clone(); scene.fog = new T.Fog(0xeddec4, 16, 62);

// ---------- one coffee bean ----------
const beanGeo = new T.SphereGeometry(1, 26, 18); { const p = beanGeo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const mid = .13 * Math.sin(x * 3.1), d = Math.abs(y - mid), g = z > 0 ? Math.exp(-d * d * 60) : 0; p.setXYZ(i, x * .5, y * .36, (z > 0 ? z * .2 : z * .16) - g * .11); const k = 1 - g * .72; c.set([k, k, k], i * 3); } beanGeo.setAttribute('color', new T.BufferAttribute(c, 3)); beanGeo.computeVertexNormals(); }
const beanMat = () => new T.MeshStandardMaterial({ color: 0x6b3f22, vertexColors: true, roughness: .5, fog: false });

// the code made of beans, above the shop
const QR = 'fe98ff3fc12dc4d06eac922bb7598a65dba2561aec1491e507faaaaafe0162d90057971c76926e42786ab45736ae94bbad92ef30ce44ab9ef76f2a4ea5bd98aaae4af66f17292ebb26eaadc21018f00871aa0423165d186289671fcbe64a42d0a24f39b39c85f900698bc67fbe20abd05f00d13ba74d6fddd4ed296ae86a243305afff00fe24dfad0', M = 33, H0 = 19, codeSize = 9; const cells = []; for (let i = 0; i < M * M; i++) if (parseInt(QR[i >> 2], 16) >> (3 - (i & 3)) & 1) cells.push([i % M, Math.floor(i / M)]);
const code = new T.InstancedMesh(beanGeo, beanMat(), cells.length); code.frustumCulled = false; scene.add(code); const cs = codeSize / M, C0 = [-1, .3];
const flock = cells.map(([x, y], i) => { const r = (k => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return v - Math.floor(v); }); return { x: (x + .5 - M / 2) * cs, y: -(y + .5 - M / 2) * cs, a: r(1) > .5 ? .7 : -.7, r: r(2), d: r(3), tx: -12 + 22 * r(4), ty: -3 + 10 * r(5), s: r(6) }; });
const O = new T.Object3D(); const tint = new T.Color(); flock.forEach((f, i) => code.setColorAt(i, tint.setScalar(.75 + .5 * f.s)));
function drawCode(t, now) { // t 0..1 : code -> swirl -> falls into the shop
  flock.forEach((f, i) => { const k = clamp((t - f.d * .25) / .75, 0, 1), up = Math.sin(Math.min(k * 2, 1) * Math.PI) * 1.2, e = ease(k), ang = e * (5 + 3 * f.r), rad = 1 + Math.sin(k * Math.PI) * .5, x = f.x * Math.cos(ang) - f.y * Math.sin(ang), y = f.x * Math.sin(ang) + f.y * Math.cos(ang), g = ease(clamp(k * 1.5 - .5, 0, 1));
    O.position.copy(W(mix(C0[0] + x * rad, f.tx, g), mix(C0[1] + y * rad, f.ty, g), mix(H0 + up, .1, g * g))); O.rotation.set(-Math.PI / 2 + k * 9 * f.r, k * 7 * f.s, f.a + (t ? 0 : Math.sin(now * .001 + i) * .04)); O.scale.setScalar(cs * 1.16 * (k >= 1 ? 0 : 1 - .45 * g)); O.updateMatrix(); code.setMatrixAt(i, O.matrix); }); code.instanceMatrix.needsUpdate = true; }

// ---------- dots on the floor and a bean at every stop ----------
const rings = [], beans = []; const ringGeo = new T.RingGeometry(.1, .15, 40), discGeo = new T.CircleGeometry(.07, 24), marks = new T.Group(); marks.visible = false; scene.add(marks);
STOPS.forEach((s, i) => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, fog: false }); g.add(new T.Mesh(ringGeo, m), new T.Mesh(discGeo, m)); g.rotation.x = -Math.PI / 2; marks.add(g); rings.push(g); if (s.bean) { const b = new T.Mesh(beanGeo, beanMat()); b.material.color.set(0x8a5128); b.position.copy(W(...s.bean)); b.scale.setScalar(.2); marks.add(b); beans.push({ m: b, i, done: 0 }); } });

// ---------- the cup in front of you ----------
const cupG = new T.Group(); cam.add(cupG); cupG.visible = false; const lathe = (pts, mat) => new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 56), mat);
const enamel = new T.MeshStandardMaterial({ color: 0xf2e8d6, roughness: .32, side: T.DoubleSide, fog: false }), gold = new T.MeshStandardMaterial({ color: 0xc79a55, roughness: .35, metalness: .3, fog: false });
const plate = enamel.clone(); plate.color.multiplyScalar(.6); cupG.add(lathe([[0, 0], [.03, 0], [.034, .004], [.036, .012], [.05, .03], [.06, .055], [.064, .082], [.0655, .083], [.062, .08], [.058, .055], [.047, .03], [.02, .012], [0, .011]], enamel), lathe([[0, -.012], [.05, -.011], [.1, .002], [.101, .004], [.05, -.004], [0, -.003]], plate), lathe([[.0635, .0815], [.0655, .0845], [.0665, .0815]], gold)); { const h = new T.Mesh(new T.TorusGeometry(.021, .0045, 12, 30, Math.PI * 1.25), enamel); h.position.set(.066, .05, 0); h.rotation.z = -Math.PI * .62; cupG.add(h); }
const face = document.createElement('canvas'); face.width = face.height = 256; const fx = face.getContext('2d'); const faceT = new T.CanvasTexture(face); faceT.colorSpace = T.SRGBColorSpace;
const liquid = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshStandardMaterial({ map: faceT, roughness: .35, fog: false })); liquid.rotation.x = -Math.PI / 2; const stream = new T.Mesh(new T.CylinderGeometry(.0028, .002, 1, 10), new T.MeshStandardMaterial({ color: 0x3a1d0e, roughness: .25, fog: false })); cupG.add(liquid, stream);
const small = new T.InstancedMesh(beanGeo, beanMat(), 46); small.material.color.set(0xffffff); small.frustumCulled = false; cupG.add(small); const drops = [...Array(46)].map((_, i) => { const a = i * 2.4, r = .046 * Math.sqrt(((i % 23) + .5) / 23); return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: i < 23 ? .046 : .056, d: i / 46 * .55, a, b: (i * 1.7) % 3 }; });
const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const steam = [...Array(9)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0, fog: false })); cupG.add(s); return s; });
function paint(kind) { const c = fx; c.fillStyle = kind === 'ground' ? '#3b2214' : '#4a2611'; c.fillRect(0, 0, 256, 256); if (kind === 'ground') for (let i = 0; i < 5200; i++) { const v = Math.random(); c.fillStyle = `rgba(${60 + v * 70},${34 + v * 40},${18 + v * 24},.75)`; c.fillRect(Math.random() * 256, Math.random() * 256, 2.6, 2.6); } else { const g = c.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, 'rgba(120,66,28,.2)'); g.addColorStop(1, 'rgba(190,122,62,.95)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  if (kind === 'art') { c.fillStyle = '#f0dfc2'; c.save(); c.translate(128, 132); c.rotate(-.5); c.beginPath(); c.ellipse(0, 0, 84, 58, 0, 0, 7); c.fill(); c.strokeStyle = '#7a4620'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-78, 6); c.bezierCurveTo(-30, -34, 26, 36, 78, -6); c.stroke(); c.restore(); } faceT.needsUpdate = true; }
let act = null, cupN = 0; const green = new T.Color(0x8f9a5c), roast = new T.Color(0x5a3018), one = new T.Color();
function drink(now) { // six moments: beans fall, roast, grind, brew, a drawn bean on top, the grounds for the scrub
  if (!act) return; const t = (now - act.t0) / 1000, k = act.k, L = k === 5 ? 5.4 : 4.4, in_ = ease(clamp(t / .8, 0, 1)) * (1 - ease(clamp((t - L + .8) / .8, 0, 1))); if (t > L) { act = null; cupG.visible = false; return; } cupG.visible = true;
  const port = cam.aspect < 1; cupG.position.set(0, mix(-.42, port ? -.115 : -.1, in_), port ? -.42 : -.36); cupG.rotation.set(.52, -.35 + t * .12, 0); const p = clamp((t - .7) / 2.3, 0, 1);
  small.visible = k < 3 || k === 5; if (small.visible) { drops.forEach((d, i) => { let y = d.y, s = .026, x = d.x, z = d.z; if (k === 0) { const f = clamp((p - d.d) / .4, 0, 1); y = mix(.36, d.y, f * f); s *= f > 0 ? 1 : 0; } if (k === 2) { s *= 1 - ease(clamp(p * 1.5 - d.d, 0, 1)); y -= .01 * p; const a = p * 9; x = d.x * Math.cos(a) - d.z * Math.sin(a); z = d.x * Math.sin(a) + d.z * Math.cos(a); } if (k === 5) { const a = d.a + t * 1.5, r = .09 + .05 * Math.sin(d.b * 2 + t); x = Math.cos(a) * r; z = Math.sin(a) * r; y = .04 + ((i / 46 + t * .16) % 1) * .2; s *= Math.sin(clamp(p * 1.1, 0, 1) * Math.PI) * .8; }
      O.position.set(x, y, z); O.rotation.set(-1.35 + d.b * .3 + (k === 5 ? t : 0), d.b * .4, d.a); O.scale.setScalar(s); O.updateMatrix(); small.setMatrixAt(i, O.matrix); small.setColorAt(i, one.copy(green).lerp(roast, k === 0 ? 0 : k === 1 ? ease(clamp(p * 1.4 - d.d * .5, 0, 1)) : 1)); }); small.instanceMatrix.needsUpdate = true; small.instanceColor.needsUpdate = true; }
  const lvl = k === 2 ? mix(.02, .05, clamp(p * 1.4 - .3, 0, 1)) : k === 3 ? mix(.022, .066, p) : k === 4 ? .067 : k === 5 ? .058 : 0; liquid.visible = lvl > 0; liquid.position.y = lvl; liquid.scale.setScalar(.0345 + (lvl - .02) * .54); liquid.rotation.z = k === 4 ? -.6 + p * .6 : 0;
  stream.visible = k === 3 && p > 0 && p < 1; if (stream.visible) { stream.scale.y = .4 - lvl; stream.position.set(0, lvl + (.4 - lvl) / 2, 0); }
  steam.forEach((s, i) => { const u = (t * .35 + i / 9) % 1; s.position.set(Math.sin(i * 2 + u * 4) * .018, .09 + u * .13, Math.cos(i * 3) * .012); s.scale.setScalar(.03 + u * .05); s.material.opacity = (k === 1 || k === 3 || k === 4 ? .34 : 0) * Math.sin(u * Math.PI) * clamp(p * 2, 0, 1); }); }
function take(b) { if (b.done || act) return; b.done = performance.now(); const k = cupN++; paint(k === 4 ? 'art' : k === 2 || k === 5 ? 'ground' : 'coffee'); act = { k, t0: performance.now() + 450 }; $('#fill').setAttribute('y', 35 - 30 * cupN / 6); $('#fill').style.y = 35 - 30 * cupN / 6 + 'px'; const s = $('#step'); s.textContent = STEPS[k]; setTimeout(() => s.style.opacity = 1, 600); setTimeout(() => s.style.opacity = 0, 3900); if (k === 5) setTimeout(rain, 5200); }
let shower = 0; function rain() { shower = performance.now(); } // the last bean: beans pour through the whole shop once

// ---------- walking ----------
const free = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && map[y * gw + x], cell = (x, y) => [Math.floor((x - ox) / .1), Math.floor((y - oy) / .1)], at = (i, j) => [ox + (i + .5) * .1, oy + (j + .5) * .1];
function snap(x, y) { const [a, b] = cell(x, y); for (let r = 0; r < 30; r++) { let best, bd = 1e9; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && free(a + i, b + j) && i * i + j * j < bd) { bd = i * i + j * j; best = [a + i, b + j]; } if (best) return best; } return [a, b]; }
function route(from, to) {
  const A = snap(...from), B = snap(...to), s = A[1] * gw + A[0], e = B[1] * gw + B[0], D = new Float64Array(gw * gh).fill(1e9), prev = new Int32Array(gw * gh).fill(-1), heap = [[0, s]]; D[s] = 0;
  const push = v => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  while (heap.length) { const [d, u] = pop(); if (d > D[u]) continue; if (u === e) break; const x = u % gw, y = (u / gw) | 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if ((i || j) && free(x + i, y + j)) { let tight = 0; for (let k = 0; k < 8; k++) if (!free(x + i + [3, -3, 0, 0, 2, 2, -2, -2][k], y + j + [0, 0, 3, -3, 2, -2, 2, -2][k])) tight++; const v = (y + j) * gw + x + i, nd = d + Math.hypot(i, j) * (1 + tight * .5); if (nd < D[v]) { D[v] = nd; prev[v] = u; push([nd, v]); } } }
  if (prev[e] < 0 && e !== s) return null; const p = []; for (let u = e; u >= 0; u = prev[u]) p.push(at(u % gw, (u / gw) | 0)); p.reverse(); p[0] = from.slice();
  for (let k = 0; k < 14; k++) for (let i = 1; i < p.length - 1; i++) p[i] = [(p[i - 1][0] + p[i][0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + p[i][1] * 2 + p[i + 1][1]) / 4]; return p; }
const me = { x: 0, y: 0, yaw: 0, pit: 0 }; let path = null, pi = 0, goal = -1, now_ = 0, held = false, dragging = false, mode = 'start', upK = 0, speed = 0, freeLook = 0;
const aim = (x, y, s) => ({ yaw: Math.atan2(s[1] - y, s[0] - x), pit: Math.atan2(s[2] - 1.62, Math.hypot(s[0] - x, s[1] - y)) }), turn = (a, b, k) => a + ((((b - a) % 6.28319) + 9.42478) % 6.28319 - 3.14159) * k;
function label(i) { now_ = i; $('#label b').textContent = '0' + (i + 1); $('#label span').textContent = STOPS[i].n; [...$('#dots').children].forEach((d, k) => d.classList.toggle('on', k === i)); }
function walkTo(i) { path = route([me.x, me.y], STOPS[i].at); pi = 0; goal = i; freeLook = 0; if (!path) { const c = at(...snap(...STOPS[i].at)), n = Math.ceil(Math.hypot(c[0] - me.x, c[1] - me.y) / .1); path = [...Array(n + 1)].map((_, k) => [mix(me.x, c[0], k / n), mix(me.y, c[1], k / n)]); } }
STOPS.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', s.n); b.onclick = () => { if (mode === 'top') top_(false, i); else if (mode === 'walk') walkTo(i); }; $('#dots').append(b); });

// ---------- views from above ----------
let fly = null; const overhead = () => { const f = Math.tan(cam.fov * Math.PI / 360), hh = Math.max(9.4 / f, 13.2 / (f * cam.aspect)); return cam.aspect < 1 ? { p: W(-1, .1, Math.max(9.4 / (f * cam.aspect), 13.2 / f) + 1), q: new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, -Math.PI / 2, 'YXZ')) } : { p: W(-1, .1, hh + 1), q: new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)) }; };
const eyeQ = () => new T.Quaternion().setFromEuler(new T.Euler(me.pit, me.yaw - Math.PI / 2, 0, 'YXZ'));
function top_(on, i) { if (fly) return; $('#top').setAttribute('aria-pressed', on); if (on) { mode = 'top'; fly = { t0: performance.now(), a: { p: cam.position.clone(), q: cam.quaternion.clone() }, b: overhead(), cut: [9, 2.35], ms: 1900 }; path = null; } else { if (i != null) { const s = STOPS[i], c = at(...snap(...s.at)); me.x = c[0]; me.y = c[1]; Object.assign(me, aim(...c, s.see)); label(i); } fly = { t0: performance.now(), a: { p: cam.position.clone(), q: cam.quaternion.clone() }, b: { p: W(me.x, me.y, 1.62), q: eyeQ() }, cut: [2.35, 9], ms: 1900, then: () => mode = 'walk' }; } }
$('#top').onclick = () => top_(mode === 'walk'); let eveT = 0; $('#eve').onclick = () => { eveT = 1 - eveT; $('#eve').setAttribute('aria-pressed', !!eveT); };

// ---------- touch ----------
const cv = $('#c'); let d0 = null; const V = new T.Vector3(); const px = p => { V.copy(p).project(cam); return V.z < 1 ? [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight] : [-999, -999]; };
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); d0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }; };
cv.onpointermove = e => { if (!d0 || mode !== 'walk') return; if (Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 7) dragging = true; if (dragging) { const k = cam.fov / innerHeight * Math.PI / 180 * 1.25; me.yaw += (e.clientX - d0.lx) * k; me.pit = clamp(me.pit + (e.clientY - d0.ly) * k, -1.1, 1.1); freeLook = performance.now(); } d0.lx = e.clientX; d0.ly = e.clientY; };
cv.onpointerup = cv.onpointercancel = e => { const tap = d0 && !dragging && performance.now() - d0.t < 500 && e.type === 'pointerup'; d0 = null; dragging = false; if (!tap || fly || (mode !== 'walk' && mode !== 'top')) return; const X = e.clientX, Y = e.clientY;
  if (mode === 'walk') { let hit, hd = 46; for (const b of beans) if (!b.done && b.m.visible) { const p = px(b.m.position), d = Math.hypot(p[0] - X, p[1] - Y); if (d < hd) { hd = d; hit = b; } } if (hit) return take(hit); }
  let s = -1, sd = 40; rings.forEach((r, i) => { if (!r.visible) return; const p = px(r.position), d = Math.hypot(p[0] - X, p[1] - Y); if (d < sd) { sd = d; s = i; } }); if (s >= 0) return mode === 'top' ? top_(false, s) : walkTo(s);
  V.set(X / innerWidth * 2 - 1, 1 - Y / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); if (V.y > -.03) return; const k = cam.position.y / -V.y, gx = cam.position.x + V.x * k, gy = -(cam.position.z + V.z * k);
  if (mode === 'top') { const c = at(...snap(gx, gy)); if (Math.hypot(c[0] - gx, c[1] - gy) > 1.2) return; me.x = c[0]; me.y = c[1]; return top_(false); } if (k > 11 || !free(...cell(gx, gy))) return; const r = route([me.x, me.y], [gx, gy]); if (r && r.length * .11 < k * 1.8 + 1.5) { path = r; pi = 0; goal = -1; freeLook = 0; } };
const hb = $('#hold'); hb.onpointerdown = e => { e.preventDefault(); if (fly) return; if (mode === 'top') return top_(false); held = true; hb.classList.add('on'); try { hb.setPointerCapture(e.pointerId); } catch { } if (!path) walkTo((now_ + 1) % STOPS.length); else freeLook = 0; }; hb.onpointerup = hb.onpointercancel = hb.onlostpointercapture = () => { if (held) { held = false; hb.classList.remove('on'); path = null; } }; hb.oncontextmenu = cv.oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => { if (e.code === 'ArrowUp' && !held && mode === 'walk') { held = true; if (!path) walkTo((now_ + 1) % STOPS.length); } }); addEventListener('keyup', e => { if (e.code === 'ArrowUp') { held = false; path = null; } });

// ---------- every frame ----------
let last = 0, enter = 0, slow = 0, frames = 0;
function step(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); if (enter && mode === 'walk' && !fly && last) { frames++; slow += now - last; if (frames === 40) { if (slow / 40 > 30 && ratio > 1) { ratio = Math.max(1, ratio * .78); fit(); } frames = 0; slow = 0; } } last = now;
  U.eve.value += (eveT - U.eve.value) * Math.min(1, dt * 2.6); const ev = U.eve.value;
  if (mode === 'start') { const f = Math.tan(cam.fov * Math.PI / 360), D = codeSize * .5 / (Math.min(cam.aspect * .8, .56) * f); cam.position.copy(W(C0[0], C0[1], H0 + D)); cam.quaternion.setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)); drawCode(0, now); }
  if (enter) { const t = (now - enter) / 1000; if (t < 3.6) drawCode(clamp(t / 3.4, 0, 1), now); else if (!shower) code.visible = false; U.fade.value = clamp((t - .5) / 1.5, 0, 1); scene.background.copy(CREAM).lerp(one.copy(DAY).lerp(NIGHT, ev), U.fade.value); scene.fog.color.copy(scene.background); ground.material.color.set(0xd9ccb6).lerp(NIGHT, ev * .8).lerp(scene.background, 1 - U.fade.value); }
  if (shower) { const t = (now - shower) / 1000; code.visible = t < 4; flock.forEach((f, i) => { O.position.copy(W(f.tx, f.ty, 4.2 - 5.5 * Math.max(0, t - f.d * 2.2) ** 1.6 * .8)); O.rotation.set(t * 3 * f.r, t * 2, f.a * 3); O.scale.setScalar(O.position.y > .05 && t > f.d * 2.2 ? .15 : 0); O.updateMatrix(); code.setMatrixAt(i, O.matrix); }); code.instanceMatrix.needsUpdate = true; if (t > 4) shower = 0; }
  if (fly) { const k = clamp((now - fly.t0) / fly.ms, 0, 1), e = ease(k); if (k > 0) { cam.position.lerpVectors(fly.a.p, fly.b.p, e); if (fly.via) { const q = 1 - e; cam.position.copy(fly.a.p).multiplyScalar(q * q).addScaledVector(fly.via, 2 * q * e).addScaledVector(fly.b.p, e * e); } cam.quaternion.slerpQuaternions(fly.a.q, fly.b.q, e); U.cut.value = mix(fly.cut[0], fly.cut[1], fly.cut[1] > 5 ? ease(clamp(k * 2 - 1, 0, 1)) : clamp(k * 1.6, 0, 1)); } if (k >= 1) { const f = fly.then; fly = null; f && f(); } }
  else if (mode === 'walk') {
    if (path) { speed = Math.min(held ? 1.7 : 2.4, speed + dt * 3); let go = speed * dt; while (path && go > 0) { const n = path[pi + 1]; if (!n) { path = null; break; } const d = Math.hypot(n[0] - me.x, n[1] - me.y); if (d <= go) { me.x = n[0]; me.y = n[1]; pi++; go -= d; } else { me.x += (n[0] - me.x) / d * go; me.y += (n[1] - me.y) / d * go; go = 0; } }
      if (path && now - freeLook > 900 && !dragging) { const q = path[Math.min(pi + 11, path.length - 1)], left = (path.length - pi) * .1, S = goal >= 0 ? STOPS[goal] : null; let a = Math.atan2(q[1] - me.y, q[0] - me.x), pit = -.04; if (S && left < 2) { const w = aim(me.x, me.y, S.see); a = w.yaw; pit = w.pit; } if (Math.hypot(q[0] - me.x, q[1] - me.y) > .15 || (S && left < 2)) { me.yaw = turn(me.yaw, a, Math.min(1, dt * 2.4)); me.pit = mix(me.pit, pit, Math.min(1, dt * 2)); } }
      if (!path) { if (goal >= 0) { label(goal); me.settle = goal; goal = -1; if (held) { held = false; hb.classList.remove('on'); } } speed = 0; } else if (goal >= 0 && (path.length - pi) * .1 < 1.5) label(goal); } else speed = 0;
    if (me.settle != null) { if (dragging || path) me.settle = null; else { const w = aim(me.x, me.y, STOPS[me.settle].see); me.yaw = turn(me.yaw, w.yaw, Math.min(1, dt * 2.6)); me.pit = mix(me.pit, w.pit, Math.min(1, dt * 2.6)); if (Math.abs(turn(0, w.yaw - me.yaw, 1)) < .004) me.settle = null; } }
    cam.position.copy(W(me.x, me.y, 1.62 + Math.sin(now * .009) * .008 * Math.min(1, speed))); cam.quaternion.copy(eyeQ()); }
  const nd = Math.hypot(me.x + 9.4, me.y + 3.3); U.door.value += ((mode === 'walk' && nd < 2.6 ? .92 : 0) - U.door.value) * Math.min(1, dt * 3);
  rings.forEach((r, i) => { if (!map) return; const p = at(...(r.c ||= snap(...STOPS[i].at))); r.position.copy(W(p[0], p[1], mode === 'top' ? 2.5 : .035)); const d = Math.hypot(p[0] - me.x, p[1] - me.y); r.visible = mode === 'top' || (d > .7 && d < 15); r.scale.setScalar((mode === 'top' ? 3 : 1.15) * (1 + .07 * Math.sin(now * .003 + i))); });
  for (const b of beans) { const s = STOPS[b.i].bean; b.m.rotation.set(-1.1, 0, now * .0011 + b.i); if (b.done) { const k = clamp((now - b.done) / 500, 0, 1); b.m.scale.setScalar(.2 * (1 - k)); b.m.visible = k < 1; } else { b.m.position.y = s[2] + Math.sin(now * .0018 + b.i) * .035; const d = Math.hypot(s[0] - me.x, s[1] - me.y); b.m.visible = mode === 'walk' && d < 6; b.m.scale.setScalar(.2 + .012 * Math.sin(now * .004)); } }
  drink(now); hemi.intensity = mix(2.4, 1.3, ev); sun.intensity = mix(2.2, 1.6, ev); U.eye.value.set(cam.position.x, -cam.position.z, cam.position.y); gl.render(scene, cam); }
gl.setAnimationLoop(step);

const go = $('#go'); label(0);
load(f => go.firstChild.style.width = f * 100 + '%').then(() => { go.firstChild.style.width = 0; go.lastChild.textContent = 'Enter'; go.disabled = false; shop.visible = true; gl.compile(scene, cam); }).catch(e => { console.error(e); go.lastChild.textContent = 'Please reload'; go.disabled = false; go.onclick = () => location.reload(); });
go.onclick = () => { $('#start').style.opacity = 0; go.style.pointerEvents = 'none'; const s = STOPS[0], c = at(...snap(...s.at)); me.x = c[0]; me.y = c[1]; Object.assign(me, aim(...c, s.see)); mode = 'fly'; enter = performance.now(); marks.visible = true; ground.visible = true; U.cut.value = 2.35;
  fly = { t0: enter + 2300, a: { p: cam.position.clone(), q: cam.quaternion.clone() }, b: { p: W(me.x, me.y, 1.62), q: eyeQ() }, via: W(-9.4, -17, 15), cut: [2.35, 9], ms: 4200, then: () => { mode = 'walk'; $('#ui').classList.add('on'); } }; };
window.shopWalk = { me, U, STOPS, route, snap, at, map: () => [map, gw, gh, ox, oy], info: () => ({ mode, ratio, calls: gl.info.render.calls, tris: gl.info.render.triangles, path: path && path.length }) };
