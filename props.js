// Everything you can hold or pour: cups, jug, handle, beans, crema, steam.
import * as T from 'three';
import { surface, GLSL, scene, phone, clamp, mix } from './shop.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { HEAD, SHADE } = GLSL;

// ---------- one surface for all of them ----------
const VS = HEAD + `uniform mat4 modelMatrix,viewMatrix,projectionMatrix; in vec3 position,normal; in vec2 uv; out vec3 vP,vN,vO; out vec2 vT; out float vS;
#ifdef MANY
in mat4 instanceMatrix;
#endif
uniform vec3 uA,uB; uniform vec4 uS,uW;
void main(){ vO=position; vT=uv; vS=1.; mat4 M=modelMatrix;
#ifdef STREAM
  { float t=mix(uS.x,uS.y,position.z),k=uW.z; vec3 e=uB-uA,p=uA+e*vec3(t,t,mix(t*t,t,k)),d=normalize(e*vec3(1.,1.,mix(2.*t,1.,k))-vec3(0.,0.,1e-5));
  vec3 s=normalize(cross(d,vec3(0.,1.,.001))),u=cross(s,d); float w=uW.w,r=mix(uW.x,uW.y,sqrt(t))*(1.+w*(.12*sin(t*34.-uTime*26.)+.08*sin(t*71.-uTime*41.)));
  p.xy+=w*.0005*t*vec2(sin(uTime*17.+t*9.),cos(uTime*13.+t*7.)); r*=sqrt(max(0.,1.-pow(position.z,14.)));
  vN=s*position.x+u*position.y; vP=p+vN*r; vO=vec3(position.xy,t); gl_Position=projectionMatrix*(viewMatrix*vec4(vP,1.)); return; }
#endif
#ifdef STEAM
  { float h=position.y, j=position.z, w=uS.y, t=uTime*.96-j*1.83;
    float a=sin(6.5*h-t*1.9)+.55*sin(12.*h-2.8*t);
    vec3 c=uA+vec3(w*((j-1.)*.31+a*h*.47),w*(.14*cos(t*2.+j)+.44*h*sin(9.*h-t*2.)),uS.x*h);
    vec3 side=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    vP=c+side*w*position.x*(.38+.64*h); vN=vec3(0.,0.,1.);
    vS=smoothstep(.0,.12,h)*pow(1.-h,1.32);
    gl_Position=projectionMatrix*(viewMatrix*vec4(vP,1.)); return; }
#endif
#ifdef MANY
  vS=fract(float(gl_InstanceID)*.618034); M=M*instanceMatrix;
#endif
  vec4 w=M*vec4(position,1.); vP=w.xyz; mat3 basis=mat3(M);
  vec3 len2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
  vN=basis*(normal/max(len2,vec3(1.e-9))); gl_Position=projectionMatrix*(viewMatrix*w); }`;
const FS = HEAD + SHADE + `in vec3 vP,vN,vO; in vec2 vT; in float vS; out vec4 o; uniform vec4 uC,uK,uT; uniform float uId; uniform sampler2D uMap; uniform vec4 uS,uL[4];
#ifdef TOP
// The small cells gather at the rim. A lit crescent lies opposite the dark rim.
vec2 bubbles(vec2 p){
  vec2 i=floor(p),q=fract(p)-.5;
  float a=hash(vec3(i,2.)),b=hash(vec3(i,7.));
  q+=(vec2(a,b)-.5)*.36;
  float r=length(q)/(.075+.215*a);
  return vec2(smoothstep(.39,.84,r)*smoothstep(1.26,.87,r),
              smoothstep(.52,.13,length(q+vec2(.065,-.068))*3.3))*smoothstep(.38,.8,b);
}
#endif
vec3 soft(vec3 N){
  vec3 probe=mirror(vP,normalize(vec3(N.xy+.01,N.z*.55+.75)),.95);
  // The large, diffuse lobe also sees light bounced from the counter.
  return (probe*.79+vec3(.21,.163,.119)*uEnvW.x)*mix(.41,1.04,N.z*.5+.5);
}
void main(){
  if(uPick>0){ if(uId<.5) discard; o=uPick==2?far3(vP):vec4(mod(uId,256.),floor(uId/256.),255.,255.)/255.; return; }
#ifdef SHADOW
  float d=length(vO.xy); o=vec4(0.,0.,0.,uC.a*pow(smoothstep(1.,.25,d),1.5)); return;
#endif
#ifdef WASH
  { vec2 q=abs(vO.xy); float a=uT.x>.5?pow(max(0.,1.-length(q)),1.6):smoothstep(1.,.55,q.x)*smoothstep(1.,.1,q.y); o=vec4(film(uC.rgb*uK.y*a)-film(vec3(0.)),0.); return; }
#endif
  vec3 V=normalize(cameraPosition-vP),N=normalize(vN); float side=dot(N,V)<0.?-1.:1.; N*=side; vec3 c=uC.rgb; float rough=uC.a,metal=uK.x,ao=mix(1.,vT.x,uK.z);
#ifdef STEAM
  { float x=vO.x,h=vO.y,z=vO.z,t=uTime*1.45;
    float a=lump(vec3(x*2.,h*6.-t,z+t*.29));
    float y=x+.31*sin(h*10.-t*1.36+z*1.4)+.62*(a-.5);
    float veil=lump(vec3(x*3.,h*11.-1.7*t,z*2.+t*.2));
    float vapor=exp(-y*y*14.)*.42+exp(-y*y*4.8)*.32+exp(-abs(y+.16)*17.)*.42;
    float alpha=uS.z*vS*vapor*(.12+.45*veil)*smoothstep(1.,.68,abs(x));
    o=vec4(vec3(1.,.94,.84)*alpha,alpha*.9); return; }
#endif
#ifdef GLASS
  { float nv=abs(dot(N,V)),f=.04+.96*pow(1.-nv,5.),a=uK.w+(1.-uK.w)*.35*pow(1.-nv,2.5); vec3 r=mirror(vP,reflect(-V,N),rough)*f+c*soft(N)*a+vec3(1.,.66,.32)*uK.y*(.04+.6*pow(1.-nv,1.6)); o=vec4(max(film(r)-film(vec3(0.)),0.),clamp(a+f,0.,1.)); return; }
#endif
#ifdef GRAIN
  { vec3 q=vO*uT.x; float a=lump(q),b=lump(q*2.7+9.);
#ifdef STREAM
  if(lump(vec3(vO.xy*2.5,vO.z*46.-uTime*30.))<.42) discard; q=vP*uT.x; a=lump(q-vec3(0.,0.,-uTime*300.)); b=a;
#endif
  c*=.35+a*.8+b*.7; N=normalize(N+(vec3(a,lump(q+31.),lump(q+67.))-.5)*1.3); }
#endif
#ifdef BEAN
  { float s=vO.y-.0005*sin(vO.x*520.),flatside=smoothstep(.0002,-.0006,vO.z); c*=.72+.56*vS; c*=mix(1.,.28,flatside*smoothstep(.0008,.0003,abs(s))); c+=uC.rgb*vec3(1.5,1.35,1.1)*flatside*smoothstep(.0004,.0001,abs(s))*.6; float l=lump(vO*900.+vS*50.); N=normalize(N+(l-.5)*.25); rough=mix(rough,.6,l*.5); }
#endif
#ifdef WOOD
  { float g=lump(vec3(vO.x*5.+3.,vO.y*80.,vO.z*80.)),h=lump(vec3(vO.x*26.,vO.y*420.,1.)); c*=.55+g*.65+h*.25; rough+=h*.12; }
#endif
#ifdef PIC
  c*=texture(uMap,vT).rgb; ao=1.;
#endif
#ifdef SMEAR
  vec4 m=texture(uMap,vT); { vec2 e=vec2(.005,0.); float a=dot(texture(uMap,vT+e.xy)-texture(uMap,vT-e.xy),vec4(.5,.3,.2,.9)),b=dot(texture(uMap,vT+e.yx)-texture(uMap,vT-e.yx),vec4(.5,.3,.2,.9)),l=lump(vP*1500.); c=m.rgb*(.72+.5*l)*uC.rgb; N=normalize(N-(vec3(a,b,0.)*uT.x+(vec3(l,lump(vP*1500.+31.),.5)-.5)*uT.y)*N.z); ao=1.;
    vec2 delta=vT-uS.xy;
    float d=length(delta);
    if(uS.z>0.){
      // The spoon depresses the centre and piles mixture on the shoulders.
      float r=d/max(.001,uS.w);
      vec2 dir=delta/max(.001,d);
      float rim=exp(-32.*(r-.91)*(r-.91));
      float dip=exp(-3.*r*r);
      c*=1.+uS.z*(.27*rim-.40*dip);
      N=normalize(N+vec3(dir*uS.z*(rim*.34-.42*dip),0.));
    } else if(uS.z<0.){
      float a=d*83.-uTime*16.;
      float ring=sin(a+.6*sin(a*.53))*exp(-5.*d);
      c+=vec3(.52,.47,.36)*max(0.,ring)*(-uS.z);
      N=normalize(N+vec3(delta/max(.001,d)*ring*uS.z*.65,0.));
    }
  }
#endif
#ifdef TOP
  { vec2 q=vO.xy;
    float r=length(q),edge=smoothstep(.79,1.,r);
    float froth=max(uT.x,uT.w),flow=uS.z;
    vec2 slope=vec2(0.),warp=q;
    float impact=0.;
    for(int i=0;i<2;i++){
      if(flow<.001 || (i==1 && uS.w<1.5)) break;
      vec2 delta=q-uS.xy*(i==0?1.:-1.);
      float d=length(delta),wave=sin(26.*d-uTime*20.+float(i)*1.7)*flow*exp(-3.7*d);
      impact+=flow*exp(-42.*d*d);
      slope+=delta/max(.025,d)*(.17*wave+flow*.20*exp(-48.*d*d));
      warp+=delta*wave*.24;
    }
    float angle=uT.z+uL[3].x*(1.-r*r);
    vec2 w=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*warp;
    vec2 b=vec2(lump(vec3(w*2.1,1.)),lump(vec3(w*2.1,9.)))-.5;
    vec2 streak=w*vec2(3.6,6.1)+b*2.3;
    float f=lump(vec3(streak,4.)),g=lump(vec3(streak*3.3+b*4.,3.));
    float dust=lump(vec3(w*112.,5.));
    float m=texture(uMap,clamp(w*.5+.5,0.,1.)).r*uT.w;
    float tea=smoothstep(.18,.83,f*.65+g*.35);
    vec3 crema=mix(vec3(.116,.033,.007),vec3(.52,.24,.072),tea);
    crema=mix(crema,vec3(.43,.195,.069)*(.84+.32*f),uT.y);
    c=mix(c,crema,uT.x);
    c=mix(c,vec3(1.05,.948,.79),m);
    c*=1.+(dust-.5)*froth*mix(.23,.075,m);
    c*=1.-.48*impact;
    c*=1.-edge*(.42-.24*m);
    vec2 cells=bubbles(q*18.)+bubbles(q*39.+7.)*.55;
    cells*=froth*(.14+.86*smoothstep(.68,.94,r))*(1.-m*.65);
    c=c*(1.-cells.x*.59)+cells.y*vec3(.39,.31,.18);
    rough=mix(rough,.118+.11*m,froth);
    vec2 meniscus=q*(.73*smoothstep(.936,1.,r)+.055*edge);
    N=normalize(N+vec3(slope-meniscus+(b*.055+(dust-.5)*.014)*froth+uL[3].yz,0.));
    ao=mix(uK.w,1.,.35+.65*smoothstep(1.02,.7,r));
  }
#endif
#ifdef LAYERS
  { float h=vO.z+(lump(vec3(vO.xy*2.6,vO.z*7.-uTime*uT.x))-.5)*uT.y; c=uL[0].rgb; for(int i=1;i<4;i++) c=mix(c,uL[i].rgb,smoothstep(uL[i].a-uT.z,uL[i].a+uT.z,h)); }
#endif
  vec3 E=soft(N);
#ifdef LAYERS
  E=E*.75+mirror(vP,-V,1.)*.45;
#endif
  vec3 col=c*E*(1.-metal)*ao+gloss(vP,N,V,mix(vec3(.04),c,metal),clamp(rough,.03,.98))*mix(1.,ao,.75)+metal*c*E*.30;
  #ifdef TOP
  // A wet rim catches a narrow reflection of the actual coffer strips.
  float rim=smoothstep(.71,.98,length(vO.xy));
  col+=gloss(vP,N,V,vec3(.042),.061)*(.22+rim*.86);
  vec3 ray=reflect(-V,normalize(N+vec3(.095*vO.xy,0.)));
  if(ray.z>.2){
    vec2 hit=vP.xy+ray.xy*((3.8-vP.z)/ray.z);
    vec2 uv=(hit-vec2(-13.5,-4.))/vec2(25.6,12.8);
    float light=textureLod(uLine,uv,1.05).r;
    col+=uLamp[0]*light*.21*(.62+.38*rim);
  }
#endif
  if(uK.y>0.) col+=vec3(1.,.66,.32)*uK.y*(.08+.7*pow(1.-max(dot(N,V),0.),1.6));
#ifdef SMEAR
  { float a=smoothstep(.02,.45,m.a)*(1.-uT.z); o=vec4(film(col)*a,a); return; }
#endif
  o=vec4(film(col)+grit(),1.); }`;
const clearTop = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
export const full = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); full.needsUpdate = true;

// kind: '' or GRAIN BEAN WOOD PIC TOP LAYERS GLASS STREAM STEAM SHADOW WASH (more than one with a space)
export function make(geo, kind = '', { c = [.8, .8, .8], rough = .3, metal = 0, ao = 1, k = 0, id = 0, map = blank, many = 0, order, t = [0, 0, 0, 0] } = {}) {
  const def = {}; for (const x of kind.split(' ')) if (x) def[x] = ''; if (many) def.MANY = '';
  const see = /GLASS|STEAM|SHADOW|WASH|SMEAR/.test(kind), u = { uC: { value: new T.Vector4(...c, rough) }, uK: { value: new T.Vector4(metal, 0, ao, k) }, uT: { value: new T.Vector4(...t) }, uId: { value: id }, uMap: { value: map }, uS: { value: new T.Vector4() }, uW: { value: new T.Vector4(.001, .001, 1, 1) }, uA: { value: V() }, uB: { value: V() }, uL: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 2)) } };
  const m = surface(VS, FS, u, { ...(see ? clearTop : {}), ...(/SHADOW/.test(kind) ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}) }, def);
  const o = many ? new T.InstancedMesh(geo, m, many) : new T.Mesh(geo, m); o.u = u; o.renderOrder = order ?? (see ? (/SHADOW/.test(kind) ? 1 : 5) : 0); if (many || /STREAM|STEAM/.test(kind)) o.frustumCulled = false; return o;
}
export const glow = (o, v) => o.traverse(x => { if (x.u) x.u.uK.value.y = v; });
export const setId = (o, id) => o.traverse(x => { if (x.u && !/SHADOW|STEAM/.test(Object.keys(x.material.defines).join())) x.u.uId.value = id; });

// ---------- shapes ----------
const SEG = phone ? 40 : 56;
// turned about z from [r, z, occlusion]; a point written twice makes a crisp edge
export function lathe(pts, seg = SEG) {
  const P = [], N = [], A = [], I = [], n = pts.length, seen = [];
  const dir = (a, b) => { const x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z); return l < 1e-7 ? null : [x / l, z / l]; };
  for (let i = 0; i < n; i++) { const a = i ? dir(pts[i - 1], pts[i]) : null, b = i < n - 1 ? dir(pts[i], pts[i + 1]) : null, s = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b || [0, 1], l = Math.hypot(...s) || 1; seen.push([s[0] / l, s[1] / l]); }
  for (let j = 0; j <= seg; j++) { const w = j / seg * Math.PI * 2, x = Math.cos(w), y = Math.sin(w); for (let i = 0; i < n; i++) { const p = pts[i], q = seen[i]; P.push(p[0] * x, p[0] * y, p[1]); N.push(q[0] * x, q[0] * y, q[1]); A.push(p[2] ?? 1, i / (n - 1)); if (j < seg && i < n - 1) { const e = j * n + i; I.push(e, e + n, e + 1, e + n, e + n + 1, e + 1); } } }
  return geo(P, N, A, I);
}
function geo(P, N, A, I) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(A, 2)); g.setIndex(I); return g; }
export const bend = (pts, n = 14) => new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2] ?? 1)), false, 'centripetal').getPoints(n).map(p => p.toArray());
export function tube(pts, r, len = 28, round = 10, wide = 1) { const c = new T.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), g = new T.TubeGeometry(c, len, 1, round), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, R = typeof r === 'function' ? r : () => r; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / (round + 1)) / len, q = c.getPointAt(t), a = R(t); p.setXYZ(i, q.x + n.getX(i) * a, q.y + n.getY(i) * a * wide, q.z + n.getZ(i) * a); u.setXY(i, 1, t); } return g; }
export function join(...gs) { const P = [], N = [], A = [], I = []; for (const g of gs) { const o = P.length / 3, a = g.attributes; for (const v of a.position.array) P.push(v); for (const v of a.normal.array) N.push(v); for (const v of a.uv.array) A.push(v); for (const v of g.index.array) I.push(v + o); } return geo(P, N, A, I); }
const plain = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1); return g; };
export const ball = (r, a = 20, b = 14) => plain(new T.SphereGeometry(r, a, b)), box = (x, y, z) => plain(new T.BoxGeometry(x, y, z)), disc = new T.CircleGeometry(1, SEG), pipe = (() => { const g = plain(new T.CylinderGeometry(1, 1, 1, 12, 26, true)); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); return g; })();
export function rounded(x, y, z, r) { const g = new T.BoxGeometry(x, y, z, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, h = V(x / 2 - r, y / 2 - r, z / 2 - r), a = V(), b = V(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); a.set(Math.sign(a.x) * Math.abs(a.x / x * 2) ** .5 * x / 2, Math.sign(a.y) * Math.abs(a.y / y * 2) ** .5 * y / 2, Math.sign(a.z) * Math.abs(a.z / z * 2) ** .5 * z / 2); b.copy(a).clamp(h.clone().negate(), h); a.sub(b).normalize(); n.setXYZ(i, a.x, a.y, a.z); a.multiplyScalar(r).add(b); p.setXYZ(i, a.x, a.y, a.z); } return plain(g); }
export const shadow = (r, a = .5) => { const s = make(disc, 'SHADOW', { rough: a }); s.scale.set(r, r, 1); s.position.z = .0009; return s; };

// ---------- beans ----------
const beanGeo = (() => { const g = new T.SphereGeometry(1, 12, 9), p = g.attributes.position; g.rotateX(Math.PI / 2); for (let i = 0; i < p.count; i++) { let x = p.getX(i) * .0050, y = p.getY(i) * .0036, z = p.getZ(i) * .0030; if (z < 0) z = z * .42 + .0009 * Math.exp(-((y / .0007) ** 2)); p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return plain(g); })();
export const ROAST = { house: [.058, .024, .011], light: [.150, .068, .028] };
// A disposable prop owns its materials and meshes. The stock shapes and
// texture maps belong to the shop or to the activity that made them.
export function release(root) {
  if (!root) return;
  root.removeFromParent();
  const shapes = new Set();
  root.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && o.geometry !== disc && o.geometry !== pipe && o.geometry !== beanGeo) shapes.add(o.geometry);
    o.material?.dispose();
  });
  shapes.forEach(g => g.dispose());
}
export const beans = (n, c = ROAST.house, id = 0) => make(beanGeo, 'BEAN', { many: n, c, rough: .34, id });
const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; export { rnd };
const m4 = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), ONE = V(1, 1, 1), pv = V(), ax = V();
export function lie(i, q = new T.Quaternion()) { return q.setFromEuler(new T.Euler((rnd(i) < .4 ? Math.PI : 0) + (rnd(i + 3) - .5) * 1.1, (rnd(i + 5) - .5) * .9, rnd(i + 7) * 6.283, 'ZXY')); }
// a round bed of beans, one deep, bulging in the middle
export function bed(n, r, c, bulge = .006, id = 0) { const g = new T.Group(), b = beans(n, c, id), under = make(lathe([[0, bulge - .004], [r * .6, bulge * .6 - .004], [r, -.004]], 28), 'GRAIN', { c: c.map(x => x * .5), rough: .8, t: [300, 0, 0, 0] }); for (let i = 0; i < n; i++) { const a = i * 2.39996 + rnd(i) * .5, d = (r - .004) * Math.sqrt((i + .5) / n); b.setMatrixAt(i, m4.compose(pv.set(Math.cos(a) * d, Math.sin(a) * d, bulge * (1 - (d / r) ** 2) + (rnd(i + 9) - .5) * .003), lie(i, qa), ONE)); } g.add(under, b); g.beans = b; g.r = r; return g; }
// one bean: falls from a to b in s seconds, hops twice, rolls and lies still
export function drop(b, i, from, to, t, s, hop = .012) { const end = lie(i, qb), k = clamp(t / s), roll = clamp((t - s) / .34), a = rnd(i + 21) * 6.283, off = .016 * (1 - roll) ** 2 * (1 - .0) * (hop / .012); pv.set(mix(from.x, to.x + Math.cos(a) * off, k), mix(from.y, to.y + Math.sin(a) * off, k), mix(from.z, to.z, k * k)); if (t > s) { const h = t - s; pv.z = to.z + (h < .14 ? hop * (1 - ((h - .07) / .07) ** 2) : h < .23 ? hop * .28 * (1 - ((h - .185) / .045) ** 2) : 0) * (.5 + rnd(i + 2)); } ax.set(rnd(i + 1) - .5, rnd(i + 4) - .5, rnd(i + 6) - .5).normalize(); qa.setFromAxisAngle(ax, (1 - clamp(t / (s + .3))) ** 1.5 * 16).multiply(end); b.setMatrixAt(i, m4.compose(pv, qa, ONE)); b.instanceMatrix.needsUpdate = true; }
export const hide = (b, i) => { b.setMatrixAt(i, m4.makeScale(0, 0, 0)); b.instanceMatrix.needsUpdate = true; };

// ---------- cups and glasses ----------
const CERAMIC = { c: [.80, .775, .735], rough: .13 }, STEEL = { c: [.70, .685, .66], rough: .20, metal: 1 }, CHROME = { c: [.76, .74, .71], rough: .09, metal: 1 };
export const BRASS = { c: [.62, .39, .15], rough: .24, metal: 1 }, WALNUT = { c: [.080, .037, .019], rough: .42 };
const COFFEE = [.036, .0105, .0042];
export const SIZE = { espresso: { r: .031, h: .052 }, cup: { r: .046, h: .058 }, big: { r: .053, h: .066 }, cortado: { r: .036, h: .072, glass: 1, base: .030 }, tall: { r: .040, h: .138, glass: 1, base: .031 }, coupe: { r: .046, h: .092, glass: 1, stem: .034 } };
function inside(p, z) { for (let i = 1; i < p.length; i++) if (z <= p[i][1]) { const a = p[i - 1], b = p[i], k = (z - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * k; } return p.at(-1)[0]; }
export function cup(kind, id = 0) {
  const S = SIZE[kind], { r, h } = S, g = new T.Group(), out = { g, kind, h, r, glass: !!S.glass, level: 0 }; let inn, shell;
  if (S.stem) { const z = S.stem; inn = bend([[.002, z + .004, .7], [r * .62, z + .010, .75], [r * .93, z + .028, .9], [r - .0014, h, 1]], 12); shell = lathe([[0, .0026], [.030, .0018], [.033, .0020], [.033, .0020], [.032, .0034], [.012, .0052], [.0045, .012], [.0038, z * .6], [.006, z - .003], ...bend([[.012, z], [r * .66, z + .007], [r * .97, z + .026], [r, h]], 12), [r - .0006, h + .0006], ...[...inn].reverse(), [0, z + .0035]]); }
  else if (S.glass) { const b = S.base; inn = [[0, .0062], [b - .004, .0064], [b - .0016, .010], [(r + b) / 2 - .0014, h / 2], [r - .0013, h]]; shell = lathe([[0, .0012], [b - .003, 0], [b - .0006, .0008], [b, .003], [(r + b) / 2, h / 2], [r, h - .001], [r - .0006, h], [r - .0013, h - .0006], [(r + b) / 2 - .0014, h / 2], [b - .0016, .010], [b - .004, .0064], [0, .0062]]); }
  else { inn = bend([[.0005, .0062, .42], [r * .46, .0070, .46], [r * .72, h * .27, .58], [r * .90, h * .58, .82], [r - .0022, h, 1]], 16);
    const body = lathe([[0, .0022, .3], [r * .47, .0022, .3], [r * .49, .0002, .5], [r * .49, .0002, .5], [r * .55, .0002, .6], [r * .565, .0016, .7], [r * .565, .0040, .8], ...bend([[r * .60, .0052, .85], [r * .80, h * .26, 1], [r * .945, h * .58, 1], [r, h - .0012, 1]], 14), [r - .0004, h - .0002], [r - .0012, h], [r - .0019, h - .0003], ...[...inn].reverse(), [0, .0062, .42]]);
    const e = r * .92; shell = join(body, tube([[e + .0016, 0, h * .80], [e + r * .22, 0, h * .84], [e + r * .50, 0, h * .70], [e + r * .50, 0, h * .46], [e + r * .22, 0, h * .30], [r * .845, 0, h * .275]], t => .0028 + r * .022 * Math.abs(t * 2 - 1), 30, 10, 1.45)); }
  out.floor = inn[0][1]; out.brim = S.stem ? h - .012 : h * (S.glass ? .90 : .86); out.at = z => inside(inn, z);
  out.shell = make(shell, S.glass ? 'GLASS' : '', S.glass ? { c: [.75, .8, .78], rough: .04, k: .015 } : CERAMIC); g.add(out.shell);
  out.top = make(disc, 'TOP', { c: COFFEE, rough: .06, k: .55 }); out.top.visible = false; g.add(out.top); out.shadow = shadow(S.glass ? r * 1.6 : r * 1.5, .62); g.add(out.shadow);
  if (S.glass) { const b = [...inn].map(p => p); out.body = null; const top = out.brim, R = []; for (let i = 0; i <= 14; i++) { const z = i / 14, w = out.floor + (top - out.floor) * z; R.push([Math.max(.0005, out.at(w) - .0007), z]); } out.body = make(lathe([[0, 0], ...R]), 'LAYERS', { rough: .12, ao: 0, t: [0, .06, .06, 0] }); out.body.visible = false; out.body.position.z = out.floor + .0002; g.add(out.body); }
  // how full, 0 to 1
  out.fill = v => { out.level = v; const z = out.floor + .0004 + (out.brim - out.floor) * v, q = out.at(z) - .0002; out.top.visible = v > .004; out.top.position.z = z; out.top.scale.set(q, q, 1); out.top.u.uK.value.w = mix(.5, .95, v); if (out.body) { out.body.visible = v > .004; out.body.scale.z = Math.max(.0001, (out.brim - out.floor) * v); } };
  out.tint = (...l) => l.forEach((x, i) => out.body.u.uL.value[i].set(...x)); out.z = () => out.top.position.z; setId(g, id); return out;
}
export const saucer = (r = .075) => { const g = new T.Group(); g.add(make(lathe([[0, .0030, .5], [r * .42, .0030, .5], [r * .44, 0, .5], [r * .52, 0, .6], [r * .55, .0030, .7], ...bend([[r * .60, .0038, .8], [r * .84, .0092, 1], [r, .0158, 1]], 8), [r - .0006, .0170], [r - .0016, .0172], ...bend([[r - .003, .0162, 1], [r * .82, .0108, 1], [r * .50, .0062, .95], [r * .40, .0056, .9]], 9), [r * .38, .0050, .8], [0, .0050, .75]]), '', CERAMIC), shadow(r * 1.25, .5)); g.top = .0052; return g; };
export const plate = (r = .10) => { const g = new T.Group(); g.add(make(lathe([[0, .003, .5], [r * .6, .003, .5], [r * .62, 0, .5], [r * .68, 0, .6], ...bend([[r * .72, .004, .8], [r * .9, .010, 1], [r, .0165, 1]], 8), [r - .0008, .0178], [r - .002, .0176], ...bend([[r * .93, .0140, 1], [r * .8, .0088, 1], [r * .68, .0066, .95]], 8), [r * .64, .006, .9], [0, .006, .9]]), '', CERAMIC), shadow(r * 1.2, .5)); g.top = .0062; return g; };
export function tray(id = 0) { const g = new T.Group(), r = .165; g.add(make(lathe([[0, .003], [r * .9, .003], [r * .92, 0], [r, .002], [r, .002], [r + .003, .010], [r + .004, .020]]), 'WOOD', WALNUT), make(lathe([[r - .002, .0125], [r - .004, .0100], [r - .010, .0088], [0, .0088]]), 'WOOD', { ...WALNUT, c: [.098, .046, .024], id }), make(lathe([[r + .004, .0195], [r + .0045, .0215], [r + .003, .0230], [r + .0008, .0225], [r, .0200], [r - .002, .0125]]), '', BRASS)); g.top = .0088; g.r = r; return g; }

// ---------- milk pitcher and filter ----------
export function jug(id = 0) { // steel milk pitcher, spout towards +x
  const r = .043, h = .098, g = new T.Group(), prof = [[0, .0012, .6], [r * .96, 0, .6], [r * 1.02, .002, .8], ...bend([[r * 1.04, .006], [r * 1.06, h * .30], [r * .86, h * .70], [r * .84, h]], 14)], inn = bend([[r * .84 - .0010, h, 1], [r * .85, h * .70, .8], [r * 1.04, h * .30, .55], [r * 1.0, .006, .42], [r * .9, .003, .4]], 14), b = lathe([...prof, [r * .84 - .0005, h + .0005], ...inn, [0, .0025, .4]]);
  const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), k = clamp((z / h - .62) / .38) ** 1.7 * Math.exp(-((a / .30) ** 2)); if (k > .001) { p.setXYZ(i, x + k * .017, y * (1 - k * .25), z + k * .003); } } b.computeVertexNormals();
  const body = make(b, '', STEEL), hand = make(tube([[-r * .84, 0, h * .90], [-r * 1.35, 0, h * .95], [-r * 1.92, 0, h * .78], [-r * 1.88, 0, h * .42], [-r * 1.5, 0, h * .16], [-r * 1.02, 0, h * .20]], .0036, 34, 10, 2.0), '', STEEL); const milk = make(disc, 'TOP', { c: [.93, .85, .73], rough: .10, map: full, t: [0, 0, 0, 1], k: .6 }); g.add(body, hand, milk);
  g.lip = V(r * .84 + .017, 0, h + .003); g.h = h; g.milk = milk; g.fill = v => { milk.visible = v > .01; milk.position.z = .004 + v * h * .82; const z = milk.position.z / h, q = z < .3 ? r * 1.03 : r * mix(1.03, .85, clamp((z - .3) / .4)); milk.scale.set(q - .0012, q - .0012, 1); }; g.fill(.45); g.sh = shadow(r * 1.6, .6); g.add(g.sh); setId(g, id); return g; }
export function filter(id = 0) { // the handle that locks into the machine: mouth at 0, handle towards +y
  const g = new T.Group(), R = .0365; const head = lathe([[0, -.034], [.012, -.0335], [.024, -.030], [.0325, -.024], [R, -.018], [R, -.018], [R, -.0025], [R - .001, 0], [R - .001, 0], [.0305, 0], [.0300, -.001], [.0300, -.001], [.0288, -.020, .4], [.0270, -.0225, .35], [0, -.0225, .35]]);
  const ear = s => { const b = rounded(.012, .020, .006, .0015); b.translate(s * (R + .003), 0, -.006); return b; }; const pip = s => tube([[0, 0, -.031], [s * .004, 0, -.040], [s * .0125, 0, -.044], [s * .0140, 0, -.057]], t => .0072 - .0022 * t, 14, 12);
  const stem = lathe([[.0068, 0], [.0066, .022], [.0078, .024], [.0078, .024], [.0082, .026]], 20); stem.rotateX(-Math.PI / 2 + .14); stem.translate(0, R - .003, -.011); const grip = lathe([[0, 0], [.0098, 0], [.0098, 0], [.0108, .004], ...bend([[.0112, .008], [.0128, .045], [.0145, .088], [.0132, .112]], 12), [.0085, .1195], [0, .1205]], 24); grip.rotateX(-Math.PI / 2 + .14); grip.translate(0, R + .0215, -.0076 - .0070);
  g.add(make(join(head, ear(1), ear(-1), pip(1), pip(-1), stem), '', CHROME), make(grip, '', { c: [.022, .020, .019], rough: .32 }));
  const heap = lathe(bend([[0, 1], [.35, .86], [.7, .42], [1, 0]], 12), 32); g.dose = make(heap, 'GRAIN', { c: [.066, .026, .011], rough: .85, t: [1500, 0, 0, 0] }); g.dose.visible = false; g.add(g.dose);
  g.fill = (v, flat = 0) => { g.dose.visible = v > .01; const z = -.0222 + .0195 * v * (1 - flat * .42), q = mix(.0275, .0298, v); g.dose.position.z = z; g.dose.scale.set(q, q, Math.max(.0002, .014 * v * (1 - flat))); }; setId(g, id); return g; }
export function tamper() { const g = new T.Group(); g.add(make(lathe([[0, 0], [.0285, 0], [.0290, .001], [.0290, .011], [.0275, .013], [.012, .017], [.0085, .024], [.0085, .032]]), '', CHROME), make(lathe([[.0095, .031], [.0100, .034], ...bend([[.0105, .038], [.0150, .056], [.0185, .076], [.0130, .090], [0, .094]], 14)]), 'WOOD', { ...WALNUT, rough: .28 })); return g; }
export const lid = (r = .086) => make(lathe([[0, -.004], [r - .006, -.004], [r - .005, 0], [r, .001], [r, .001], [r, .012], [r - .003, .016], [r * .4, .019], [.018, .020], [.016, .030], [.013, .033], [0, .034]]), '', { c: [.030, .029, .029], rough: .20 });
export function stream(c, rough = .08, r0 = .0016, r1 = .0011, kind = '', wob = 1) { const s = make(pipe, ('STREAM ' + kind).trim(), { c, rough, t: [900, 0, 0, 0], k: .2 }); s.u.uW.value.set(r0, r1, 1, wob); s.visible = false; s.flow = (a, b, from = 0, to = 1, straight = 1) => { s.visible = to > from + .01; s.u.uA.value.copy(a); s.u.uB.value.copy(b); s.u.uS.value.set(from, to, 0, 0); s.u.uW.value.z = straight; }; return s; }
// Three thin, continuously rising veils, each with a different draft.
function veils(){
  const p=[],n=[],a=[],ix=[];
  for(let j=0;j<3;j++) for(let i=0;i<=28;i++){
    const k=p.length/3;
    for(const x of [-1,1]) { p.push(x,i/28,j); n.push(0,0,1); a.push(1,0); }
    if(i<28) ix.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  return geo(p,n,a,ix);
}
export function steam(h=.12,w=.03){
  const s=make(veils(),'STEAM',{order:7});
  s.material.forceSinglePass=true;
  s.u.uS.value.set(h,w,0,0); s.visible=false;
  s.at=(p,v)=>{s.visible=v>.01;s.u.uA.value.copy(p);s.u.uS.value.z=v;};
  return s;
}
export function whip(r = .036, h = .046, c = [.90, .83, .72]) { const p = []; for (let i = 0; i <= 46; i++) { const t = i / 46, a = t * 6.283 * 3.1, q = r * .62 * (1 - t) ** .8; p.push([Math.cos(a) * q, Math.sin(a) * q, t * h]); } return make(join(tube(p, t => r * .46 * (1 - t * .86), 90, 12), ball(r * .55, 18, 10)), '', { c, rough: .42 }); }
export const ice = (n = 4, id = 0) => { const g = new T.Group(), q = rounded(.024, .024, .023, .004); for (let i = 0; i < n; i++) { const m = make(q, 'GLASS', { c: [.82, .88, .90], rough: .1, k: .20, id }); m.rotation.set(rnd(i) * 2, rnd(i + 4) * 2, rnd(i + 8) * 3); g.add(m); } return g; };
export { CERAMIC, STEEL, CHROME, COFFEE, scene };
