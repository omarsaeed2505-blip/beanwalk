// Bean to Cup: the shop. Everything is in plan metres: x east, y north, z up.
import * as T from 'three';
export const $ = s => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const phone = matchMedia('(pointer:coarse)').matches;

// Uploaded buffers are released on the CPU. Only a fresh scene can restore
// them. Own the loss before the renderer attempts to reuse the old objects.
const screenCanvas = $('#c');
screenCanvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  e.stopImmediatePropagation();
  window.load.interrupted = true;
  window.load.recover?.();
}, true);
screenCanvas.addEventListener('webglcontextrestored', e => {
  if (window.load.interrupted) e.stopImmediatePropagation();
}, true);
export const gl = new T.WebGLRenderer({ canvas: $('#c'), antialias: !window.load.low, powerPreference: window.load.low ? 'default' : 'high-performance' });
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .05, 160); cam.up.set(0, 0, 1);
gl.outputColorSpace = T.LinearSRGBColorSpace; gl.autoClear = false; gl.info.autoReset = false; scene.matrixWorldAutoUpdate = true;
export const view = { ratio: Math.min(devicePixelRatio, window.load.low ? 1.5 : 2), zoom: 1 };
let width = 0, height = 0, ratio = 0;
export function fit() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  const scale = Math.min(view.ratio, Math.sqrt((window.load.low ? 650000 : 2100000) / (w * h)));
  if (width !== w || height !== h || ratio !== scale) {
    gl.setDrawingBufferSize(w, h, scale);
    width = w; height = h; ratio = scale;
  }
  cam.aspect = w / h; cam.fov = clamp((w < h ? 74 : 54) * view.zoom, 8, 100); cam.updateProjectionMatrix(); }
addEventListener('resize', fit); fit();

// ---------- what every surface needs to know ----------
const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new T.Vector4(x, y, z, w) });
export const U = {
  uTime: { value: 0 }, uLamp: { value: [0, 1, 2, 3].map(() => new T.Vector3()) }, uEnvW: { value: new T.Vector2(1, .2) }, uWake: { value: 99 }, uRip: { value: [new T.Vector4(0, 0, 99, 0), new T.Vector4(0, 0, 99, 0)] },
  uExp: { value: 1 }, uPick: { value: 0 }, uLight: { value: null }, uKro: { value: null }, uEnv: { value: null }, uDay: { value: null }, uLine: { value: null }, uSkyMap: { value: null }, uTree: { value: null }, uMir: { value: null }, uMirS: { value: new T.Vector2() }, uNode: { value: null },
  uLo: { value: new T.Vector3() }, uSz: { value: new T.Vector3() }, uDec: { value: new T.Vector2() }, uSky: { value: new T.Vector3(0, 1, 0) }, uMat: { value: [] }, uWarm: { value: 1 }, uBiteId: { value: -1 }, uBite: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 0)) }
};
const HEAD = `precision highp float; precision highp int; precision highp sampler2D;
uniform vec3 cameraPosition; uniform float uTime,uWake,uExp,uWarm; uniform vec3 uLamp[4],uSky; uniform vec2 uEnvW,uDec; uniform vec4 uRip[2]; uniform int uPick;
uniform sampler2D uLight,uKro,uEnv,uDay,uLine,uSkyMap,uTree,uNode;
vec4 far3(vec3 p){ float d=distance(p,cameraPosition)*4.; return vec4(floor(d)/255.,fract(d),fract(d*255.),1.); }
`;
// light, reflections and film curve shared by the building and by the things you hold
const SHADE = `
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float lump(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float wake(vec2 p){ return mix(.36,1.,smoothstep(uWake,uWake-3.,distance(p,vec2(-9.44,-3.4)))); }
float ripple(vec2 p){ float s=1.; for(int i=0;i<2;i++){ vec4 r=uRip[i]; float d=distance(p,r.xy),f=r.z*5.5-d; s+=r.w*exp(-f*f*.55)*exp(-r.z*.45); } return s; }
vec3 unlog(vec3 c){ return (exp2(c*uDec.x)-1.)/uDec.y; }
vec4 unlog(vec4 c){ return (exp2(c*uDec.x)-1.)/uDec.y; }
vec2 pano(vec3 d){ return vec2(atan(d.y,d.x)*.15915494+.5, acos(clamp(d.z,-1.,1.))*.31830989); }
// four round pictures side by side, four softer copies below each other
vec3 envAt(sampler2D m,vec2 u,float z,float l){ float s=exp2(-l),y=512.-512.*s; vec2 a=vec2(z*512.+.5+u.x*(512.*s-1.), y+.5+u.y*(256.*s-1.)); return texture(m,a/vec2(2048.,480.)).rgb; }
vec3 envZ(vec3 P,vec3 R,float z,float l){
  vec3 c=z<.5?vec3(-3.,-1.8,1.5):z<1.5?vec3(-9.,-1.,1.6):z<2.5?vec3(6.,2.,1.5):vec3(0.,6.,1.5);
  vec3 lo=z<.5?vec3(-13.,-3.3,0.):z<1.5?vec3(-13.,-3.3,0.):z<2.5?vec3(1.,-3.3,0.):vec3(-2.3,2.,0.), hi=z<.5?vec3(10.8,2.9,4.1):z<1.5?vec3(-2.,3.,4.1):z<2.5?vec3(10.8,8.2,4.1):vec3(5.,8.2,4.1);
  vec3 q=clamp(P,lo+.02,hi-.02),t3=max((lo-q)/R,(hi-q)/R); float t=min(t3.x,min(t3.y,t3.z)); vec2 u=pano(normalize(q+R*t-c));
  float a=floor(l),b=min(a+1.,3.),f=l-a; vec3 e=mix(envAt(uEnv,u,z,a),envAt(uEnv,u,z,b),f); vec3 r=unlog(e)*uEnvW.x*uWarm;
  if(uEnvW.y>.001) r+=unlog(envAt(uDay,u,z,max(1.,b)))*uLamp[3]*uEnvW.y; return r; }
vec3 mirror(vec3 P,vec3 R,float rough){
  float l=clamp(rough*4.6,0.,3.),e=smoothstep(-5.6,-7.4,P.x),s=smoothstep(1.,2.6,P.x); vec3 c;
  if(P.y>3.3&&P.x<2.1) c=envZ(P,R,3.,l); else if(e>.01) c=mix(envZ(P,R,0.,l),envZ(P,R,1.,l),e); else if(s>.01) c=mix(envZ(P,R,0.,l),envZ(P,R,2.,l),s); else c=envZ(P,R,0.,l);
  if(R.z>.04&&P.z<3.7){ float t=(3.8-P.z)/R.z; vec2 q=P.xy+R.xy*t; vec2 k=(q-vec2(-13.5,-4.))/vec2(25.6,12.8); if(all(lessThan(abs(k-.5),vec2(.5)))) c+=textureLod(uLine,k,log2(1.+t*rough*rough*70.+min(16.,distance(P,cameraPosition)*rough*3.))).r*uLamp[0]*7.*ripple(q)*smoothstep(.04,.24,R.z); }
  return c*wake(P.xy); }
vec3 gloss(vec3 P,vec3 N,vec3 V,vec3 f0,float rough){ float nv=max(dot(N,V),.001); vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a+r.zw; return mirror(P,reflect(-V,N),rough)*(f0*ab.x+ab.y); }
vec3 sky(vec3 d){
  // Project the trees on a distant belt. Through the long room the far hedge
  // subtends a much smaller angle than it does beside the glass.
  float lon=atan(d.y,d.x)*.15915494+.5;
  vec2 ray=d.xy/max(.001,length(d.xy));
  vec2 eye=cameraPosition.xy;
  float b=dot(eye,ray),t=sqrt(max(.01,19.*19.-dot(eye,eye)+b*b))-b;
  vec2 edge=eye+ray*t;
  float y=atan(edge.y,edge.x)*.31830989;
  float ht=cameraPosition.z+t*d.z/max(.001,length(d.xy));
  float trees=clamp((ht-1.19)*4.25,-.96,43.98);
  float tr=texture(uTree,vec2(y+.047,(44.-trees)/45.)).r,sh=max(0.,(tr-.24)/.76);
  float el=degrees(asin(clamp(d.z,-1.,1.)));
  float alt=max(0.,degrees(atan(ht-1.34,9.)));
  vec3 m=texture(uSkyMap,vec2(lon,(80.-clamp(alt,-10.,79.))/90.)).rgb;
  m.g=smoothstep(.04,.20,tr);
  float h=clamp(alt/53.,0.,1.),glow=exp(-alt*.48);
  vec3 dusk=mix(vec3(.037,.119,.322),vec3(.004,.015,.074),pow(h,.55));
  dusk+=vec3(.235,.115,.054)*glow;
  vec3 p=vec3(edge*.58,alt*.56);
  float bank=lump(p)*.52+lump(p*2.41+7.)*.30+lump(p*5.1+9.)*.18;
  float cloud=smoothstep(.42,.65,bank+.19*m.r)*smoothstep(.1,2.,alt)*smoothstep(21.,6.,alt);
  dusk=mix(dusk,vec3(.009,.021,.067)+vec3(.064,.028,.018)*exp(-alt*.25),cloud*.84);
  dusk*=1.-.45*m.r;
  vec3 day=mix(vec3(.78,.90,1.05),vec3(.16,.36,.80),pow(h,.55))*1.25; day=mix(day,vec3(1.5,1.46,1.40),m.r*.8);
  vec3 night=mix(vec3(.012,.016,.034),vec3(.0025,.004,.013),h)+m.b*m.b*vec3(.5,.55,.7); night=mix(night,vec3(.010,.012,.022),m.r*.7);
  vec3 c=dusk*uSky.y+day*uSky.x+night*uSky.z; vec3 tree=(vec3(.002,.005,.012)+vec3(.022,.021,.007)*sh*sh*exp(-max(el,0.)*.05))*uSky.y+mix(vec3(.030,.050,.018),vec3(.30,.42,.14),sh*sh)*uSky.x+(vec3(.0012,.0016,.0022)+vec3(.008,.008,.003)*sh*sh)*uSky.z; vec3 ground=vec3(.006,.012,.026)*uSky.y+vec3(.34,.31,.26)*uSky.x+vec3(.006,.006,.007)*uSky.z;
  c=mix(c,tree,m.g); return mix(c,ground,smoothstep(1.2,.92,ht)); }
vec3 film(vec3 x){ x=(x+vec3(.012,.0075,.0042)*uEnvW.x)*uExp/.6; x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);
  x=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); return mix(x*12.92,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x)); }
float grit(){ return (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; }
`;
const VS = HEAD + `uniform mat4 viewMatrix,projectionMatrix; uniform vec3 uLo,uSz;
in vec4 pos; in vec2 nor,kro,uv; in vec4 lit; in vec2 uv2; out vec3 vP,vN; out vec2 vUV,vK; out vec4 vL; out float vG,vH; flat out int vId; flat out float vC; out vec3 vO;
void main(){ vC=0.; vec3 p=uLo+pos.xyz*uSz,n=vec3(nor,1.-abs(nor.x)-abs(nor.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); vId=int(pos.w*65535.+.5); vG=0.; vO=p; vH=0.;
  if(vId>0){ ivec2 q=ivec2((vId&127)*4,vId>>7); vec4 a=texelFetch(uNode,q,0),b=texelFetch(uNode,q+ivec2(1,0),0),c=texelFetch(uNode,q+ivec2(2,0),0),d=texelFetch(uNode,q+ivec2(3,0),0); vec4 h=vec4(p,1.); p=vec3(dot(a,h),dot(b,h),dot(c,h)); n=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n)); vG=d.x; vC=d.w;
#ifdef LEAF
    float k=max(0.,h.z-d.z)*d.y; p.x+=k*sin(uTime*2.3+h.x*3.+h.z*2.); p.y+=k*cos(uTime*1.9+h.y*3.);
#else
    vH=d.y*smoothstep(.03,.28,distance(p,vO));
#endif
  }
#ifdef LEAF
  p.xy+=vec2(sin(uTime*.7+p.x*1.7+p.z*2.),cos(uTime*.6+p.y*1.9+p.z))*.006*smoothstep(.2,1.6,p.z);
#endif
  vP=p; vN=n; vUV=vec2(uv.x,-uv.y);
#ifdef MAPPED
  vL=vec4(uv2,0.,0.); vK=vec2(0.);
#else
  vL=lit; vK=kro;
#endif
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.)); }`;
const PK = `if(uPick>0){ o=uPick==2?far3(vP):vec4(float(vId&255),float(vId>>8),uF.z,255.)/255.; return; }`;
const FS = HEAD + SHADE + `uniform sampler2D uMap,uRel; uniform vec4 uMat[80]; uniform vec4 uTint; uniform vec3 uF; 
in vec3 vP,vN; in vec2 vUV,vK; in vec4 vL; in float vG,vH; flat in int vId; flat in float vC; in vec3 vO; out vec4 o;
#ifdef BAKED
uniform int uBiteId; uniform vec4 uBite[4];
#endif
#ifdef GROW
uniform sampler2D uMapB; uniform vec4 uGrow; uniform vec2 uAsp;
#endif
void main(){
  if(vC>0.&&vP.z>vC) discard;
#ifdef BAKED
  if(vId==uBiteId) for(int i=0;i<4;i++) if(distance(vO,uBite[i].xyz)+.0050*(lump(vO*230.)-.5)+.0022*(lump(vO*700.)-.5)<uBite[i].w) discard;
#endif
  ${PK}
  vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N;
#ifdef PLAIN
  vec4 m=uMat[int(vUV.x+.5)]; vec3 c=m.rgb; float metal=floor(m.w),rough=m.w-metal;
#ifdef BAKED
  { vec3 q=vP*vec3(1.,1.,1.4); float a=lump(q*34.),b=lump(q*110.),d=lump(q*420.); float k=clamp(a*.75+b*.35-.12+N.z*.28,0.,1.); c=mix(c*vec3(1.35,1.42,1.5),c*vec3(.62,.40,.24),k*k)*(.82+.36*d); N=normalize(N+(vec3(lump(q*90.+3.),lump(q*90.+7.),lump(q*90.+11.))-.5)*.55); rough=.34+.25*b; if(vId==uBiteId&&!gl_FrontFacing){ // the bite is a solid cut: follow the look back to where it leaves the bitten ball
      ivec2 u=ivec2((vId&127)*4,vId>>7); vec3 a0=texelFetch(uNode,u,0).xyz,b0=texelFetch(uNode,u+ivec2(1,0),0).xyz,c0=texelFetch(uNode,u+ivec2(2,0),0).xyz,D=normalize(vP-cameraPosition),dh=normalize(a0*D.x+b0*D.y+c0*D.z); float t=9.; vec3 n0=vec3(0.);
      for(int i=0;i<4;i++){ vec3 m0=vO-uBite[i].xyz; float bb=dot(m0,dh),cc=dot(m0,m0)-uBite[i].w*uBite[i].w,h0=bb*bb-cc; if(h0>0.&&bb>0.&&cc>0.){ float t1=bb-sqrt(h0); if(t1<t){ t=t1; n0=-(m0-t1*dh)/uBite[i].w; } } }
      vec3 p0=t<9.?vO-t*dh:vO; float g0=lump(p0*vec3(260.,260.,420.)),g1=lump(p0*700.+5.); float hole=smoothstep(.36,.72,g0*.7+g1*.3); c=mix(vec3(.66,.40,.16),vec3(.88,.66,.34),hole); rough=.95; if(t<9.) N=normalize(vec3(dot(a0,n0),dot(b0,n0),dot(c0,n0))/length(a0)+(vec3(lump(p0*330.+3.),lump(p0*330.+7.),lump(p0*330.+11.))-.5)*.45); } }
#else
  if(int(vUV.x+.5)==48){ vec3 q=vP*vec3(1.,1.,1.7); float a=lump(q*1.3),b=lump(q*4.6+a*2.),d=lump(q*vec3(17.,17.,11.)+b*3.); c*=.80+.16*a+.15*b+.09*d; } // hand-trowelled render outside
#endif
#elif defined(GROW)
  vec2 g=vUV; float h=-g.y; g.x+=uGrow.y*.030*h*h*sin(uTime*2.4+h*5.); g+=uGrow.z*vec2(.012*sin(uTime*1.1+g.y*9.),.050*sin(g.x*8.-uTime*1.5)*smoothstep(0.,.25,h)*smoothstep(1.,.75,h));
  float e=uGrow.x*1.3-h-lump(vec3(vUV*9.,2.))*.16; vec3 c=mix(texture(uMap,vec2((g.x-.5)*uAsp.x+.5,g.y)).rgb,texture(uMapB,vec2((g.x-.5)*uAsp.y+.5,g.y)).rgb,smoothstep(0.,.10,e))*uTint.rgb; c*=1.+.45*smoothstep(-.03,.05,e)*smoothstep(.17,.05,e); float rough=uTint.w,metal=0.;
#else
  vec3 c=texture(uMap,vUV).rgb*uTint.rgb; float rough=uTint.w,metal=0.;
#ifdef SLAT
  if(vP.x>1.5) c*=mix(.50,1.05,smoothstep(.45,.85,abs(N.x)));
#endif
#endif
#ifdef RELIEF
  { vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(vUV),uy=dFdy(vUV); vec3 a=cross(dy,N),b=cross(N,dx),t=a*ux.x+b*uy.x,s=a*ux.y+b*uy.y; float k=inversesqrt(max(max(dot(t,t),dot(s,s)),1e-20)); vec3 r=texture(uRel,vUV).xyz*2.-1.; r.xy*=uF.z==11.?.68:uF.z==13.?.84:1.5; vec3 M=normalize(t*k*r.x+s*k*r.y+N*r.z);
    c*=clamp(1.+dot(M-N,vec3(.25,-.2,.9))*1.1,.35,1.6); N=M; }
#endif
#ifdef MAPPED
  vec4 L=unlog(texture(uLight,vL.xy)); vec3 k=texture(uKro,vL.xy).rgb*2.2;
#else
  vec4 L=unlog(vL); vec3 k=vec3(vK.x,0.,vK.y)*5.3125; k.y=max(0.,(1.-.2126*k.x-.0722*k.z)/.7152); 
#endif
  float w=wake(vP.xy); vec3 E=(uLamp[0]*L.x*ripple(vP.xy)+uLamp[1]*L.y+uLamp[2]*L.z)*w+uLamp[3]*L.w; E*=k;
  if(vH>0.) E=mix(E,mirror(vP,normalize(vec3(N.xy+.01,N.z*.55+.75)),.95)*mix(.34,1.02,N.z*.5+.5),vH); // in the hand it takes the light of the room, not of its shelf
  #ifdef PLAIN
  // Overlapping paint and backing on the curved front share the enamel finish.
  if(vId==74 && vO.z>1.125 && vO.y>-.11){
    float facing=smoothstep(.1,.78,N.y);
    metal=0.; c=vec3(.46,.44,.41);
    E=max(E,vec3(.85,.68,.53)*(.65+.35*facing)*uEnvW.x);
    rough=.26;
  }
#ifdef BAKED
  if(vH>.01){
    float cutFace=gl_FrontFacing?0.:1.;
    float stria=lump(vO*vec3(65.,61.,900.));
    float flake=lump(vO*vec3(320.,310.,570.));
    c*=mix(vec3(.79,.63,.47),vec3(1.18,1.09,.97),.42*stria+.58*flake);
    if(cutFace>.5) c=mix(vec3(.34,.15,.048),vec3(.98,.70,.36),smoothstep(.25,.62,flake*.6+stria*.4));
    E=max(E,vec3(.50,.39,.28)*uEnvW.x);
  }
#endif
#endif
  float lum=dot(E,vec3(.3,.6,.1)); vec3 f0=mix(vec3(.04),c,metal);
#ifdef MATTE
  vec3 col=c*E; float nv=max(dot(N,V),0.); col+=c*E*pow(1.-nv,3.)*.5;
  if(uF.z==11.||uF.z==12.){
    float edge=pow(1.-nv,2.);
    float nap=lump(vP*vec3(28.,28.,51.));
    col+=E*mix(c,vec3(.7,.61,.46),.27)*(.08+.55*edge)*(.72+.48*nap);
    if(uF.z==12.) col*=.9+.16*nap+.14*abs(V.z);
  }
#else
  float occ=clamp(.25+lum*2.2,0.,1.); if(uF.z==5.) rough=max(rough,.163);
  if(uF.z==13.) rough=.52;
  vec3 col=c*E*(1.-metal)*.97+gloss(vP,N,V,f0,rough)*occ;
  if(uF.z==13.) col+=c*E*pow(1.-max(dot(N,V),0.),2.)*.50;
#endif
  if(vG>0.){ float f=pow(1.-max(dot(N,V),0.),1.6); col+=vec3(1.,.66,.32)*vG*(.10+.75*f); }
  o=vec4(film(col)+grit(),1.); }`;
const FE = HEAD + SHADE + `uniform vec4 uMat[80]; uniform vec3 uF; in vec3 vP,vN; in vec2 vUV; in float vG; flat in int vId; out vec4 o;
void main(){ ${PK} float w=wake(vP.xy)*uWarm; vec3 c=uF.x>.5?uLamp[0]*4.2*ripple(vP.xy):uLamp[2]*(uF.y); c*=clamp(1.+vG,.03,1.); o=vec4(film(c*w+vec3(.02,.016,.012)+max(vG,0.)*vec3(.5,.3,.12))+grit(),1.); }`;
const FG = HEAD + SHADE + `uniform sampler2D uMir; uniform vec2 uMirS; uniform vec4 uMat[80]; uniform vec3 uF; in vec3 vP,vN; in vec2 vUV,vK; in vec4 vL; in float vG; flat in int vId; out vec4 o;
void main(){ if(uPick>0&&(uF.x<.5||vId==0)) discard; ${PK} vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.),f=min(.04+.96*pow(1.-nv,5.),uF.x<.5?.32:.22); vec4 m=uMat[int(vUV.x+.5)];
  if(m.w>1.&&m.w<1.03){ o=vec4((uMirS.x>1.&&vP.y>8.?texture(uMir,gl_FragCoord.xy/uMirS).rgb:film(mirror(vP,reflect(-V,N),.02)))*vec3(.90,.92,.91),1.); return; }
  vec4 L=unlog(vL); vec3 E=(uLamp[0]*L.x+uLamp[1]*L.y+uLamp[2]*L.z)*wake(vP.xy)+uLamp[3]*L.w; vec3 r=mirror(vP,reflect(-V,N),.03)*f*(uF.x<.5?.6:1.); float a=uF.y; 
  r+=m.rgb*E*a+vec3(1.,.7,.35)*vG*(.004+.5*pow(1.-nv,2.)); a=clamp(a+f,0.,1.); o=vec4(max(film(r)-film(vec3(0.)),0.),a); }`;
const VF = `in vec3 position; void main(){ gl_Position=vec4(position.xy,1.,1.); }`;

const shared = U, white = one([1, 1, 1]);
function one(c) { const t = new T.DataTexture(new Uint8Array([...c.map(x => clamp(x) * 255), 255]), 1, 1); t.needsUpdate = true; return t; }
export function surface(vs, fs, uni = {}, o = {}, def = {}) { return new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...shared, ...uni }, defines: def, side: T.DoubleSide, ...o }); }
export const GLSL = { HEAD, SHADE };

// ---------- reading the files ----------
const files = window.load, low = files.low; // small phones, or a phone that ran out of memory before
export async function get(url, priority = 'auto', tries = 3) {
  for (let i = 1; ; i++) {
    const request = new AbortController(), timer = setTimeout(() => request.abort(), 60000);
    try {
      const r = await fetch(url, { signal: request.signal, priority });
      if (!r.ok) throw Error(url + ' ' + r.status);
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      if (i >= tries || view.off) throw e;
      await new Promise(r => setTimeout(r, Math.min(4000, 700 * i)));
    } finally { clearTimeout(timer); }
  }
}
const picture = (b, [, off, len], size) => createImageBitmap(new Blob([b.subarray(off, off + len)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' } : {}) });
// goes straight to the graphics card and leaves no second copy in memory
function texture(im, { srgb = false, repeat = false, mip = true, aniso = 1, grey = false } = {}) { const t = new T.Texture(im); t.flipY = false; if (srgb) t.colorSpace = T.SRGBColorSpace; if (grey) t.format = T.RedFormat; t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; gl.initTexture(t); im.close(); return t; }
export const rest = () => new Promise(r => setTimeout(r));
async function parts() { // the geometry from the worker, or laid out here if the worker could not
  while (!files.done && !files.bad) await files.next(); if (!files.bad) return files.q;
  files.q.length = 0; files.bad = null; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'build.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); await window.build(files.take); return files.q;
}

export let H, NODES = [], move; // the index, every thing that can move, and their places
export function put(id, m, glow) { const a = move.image.data, o = (id >> 7) * 2048 + (id & 127) * 16; if (m) { const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) a[o + r * 4 + c] = e[c * 4 + r]; } if (glow !== undefined) a[o + 12] = glow; move.needsUpdate = true; }
export function cut(id, z) { move.image.data[(id >> 7) * 2048 + (id & 127) * 16 + 15] = z; move.needsUpdate = true; }
export function sway(id, amount, base) { const a = move.image.data, o = (id >> 7) * 2048 + (id & 127) * 16; a[o + 13] = amount; if (base !== undefined) a[o + 14] = base; move.needsUpdate = true; }

export const tex = {}, paint = {}; // the pictures by name, and the painted panels that can change
const later = [], SLAT = 'mahoganyl', MAT = ['boucle', 'velvet', 'linen', 'sage', 'olive', 'kraft'];
// the mean colour of each picture, worn until the picture itself is here
const FLAT = { mahogany: [.107, .040, .020], walnutc: [.104, .058, .036], walnut: [.065, .020, .006], teak: [.169, .075, .026], mocha: [.095, .066, .051], marble: [.009, .047, .029], travfloor: [.715, .599, .449], oak: [.299, .154, .075], travertine: [.601, .477, .312], sage: [.401, .433, .321], olive: [.076, .090, .042], boucle: [.740, .680, .548], velvet: [.118, .132, .058], leather: [.234, .080, .027], linen: [.555, .489, .375], beans: [.044, .018, .009], kraft: [.481, .292, .144], terrazzo: [.648, .584, .493], plant1: [.647, .627, .411], plant2: [.609, .592, .380], plant3: [.558, .529, .317], plant4: [.540, .523, .312], plant5: [.557, .533, .317], terraces: [.446, .352, .176], beanbrown: [.426, .324, .188], beangreen: [.395, .335, .181] };
const FIRST = ['travfloor', 'marble', 'mahogany', 'walnutc', 'mocha', 'sage', 'boucle', 'leather', 'walnut'];

const glass = u => surface(VS, FG, u, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
const tri = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const dome = new T.Mesh(tri, surface(`in vec3 position; uniform mat4 projectionMatrix,viewMatrix; out vec3 vD; void main(){ gl_Position=vec4(position.xy,1.,1.); vec3 e=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.); vD=transpose(mat3(viewMatrix))*e; }`, HEAD + SHADE + `in vec3 vD; out vec4 o; void main(){ if(uPick>0){ o=vec4(0.); return; } o=vec4(film(sky(normalize(vD)))+grit(),1.); }`, {}, { depthFunc: T.LessEqualDepth, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 2;
const lay = new T.Mesh(tri, surface(VF, `precision highp float; uniform sampler2D uMap; uniform vec4 uTint; out vec4 o; void main(){ o=texelFetch(uMap,ivec2(gl_FragCoord.xy),0).r*uTint; }`, { uMap: { value: white }, uTint: v4() }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, depthTest: false, depthWrite: false })); lay.frustumCulled = false;
// Every shader the shop needs, compiled side by side while the files are still coming. A finish missing here only compiles later.
gl.debug.checkShaderErrors = false;
const kit = new T.Scene(), warm = (async () => {
  for (const d of ['PLAIN', '', 'PLAIN LEAF', 'RELIEF', 'RELIEF MATTE', 'MATTE', 'SLAT', 'PLAIN BAKED', 'MAPPED', 'MAPPED MATTE', 'MAPPED RELIEF MATTE', 'MAPPED PLAIN', 'MAPPED SLAT', 'MAPPED GROW']) kit.add(new T.Mesh(tri, surface(VS, FS, {}, {}, Object.fromEntries(d.split(' ').filter(Boolean).map(k => [k, ''])))));
  kit.add(new T.Mesh(tri, glass({})), new T.Mesh(tri, surface(VS, FE)), dome.clone(), lay.clone()); await gl.compileAsync(kit, cam);
})();

function gone() { this.array = null; }
export async function shop(rest_) { // rest_ is the promise of b.bin
  // Observe a failed light download even if the geometry header is still in transit.
  rest_.catch(() => {});
  while (!files.H && !files.bad) await files.next(); if (!files.H) await parts(); H = files.H;
  U.uDec.value.set(Math.log2(1 + H.lmax * H.k), H.k); U.uLo.value.set(...H.box[0]); U.uSz.value.set(...H.box[1]);
  H.mat.forEach(m => U.uMat.value.push(new T.Vector4(m[0], m[1], m[2], Math.min(m[3], .98) + (m[4] > .5 ? 1 : 0)))); while (U.uMat.value.length < 80) U.uMat.value.push(new T.Vector4());
  NODES = [, ...H.n.map(([el, fam, lab, lo, hi], i) => ({ id: i + 1, el, fam, lab, lo, hi, c: lo.map((v, j) => (v + hi[j]) / 2) }))];
  const rows = Math.ceil((NODES.length + 1) / 128), nd = new Float32Array(512 * rows * 4); for (let i = 0; i < rows * 128; i++) { const o = (i >> 7) * 2048 + (i & 127) * 16; nd[o] = nd[o + 5] = nd[o + 10] = 1; } move = new T.DataTexture(nd, 512, rows, T.RGBAFormat, T.FloatType); move.needsUpdate = true; U.uNode.value = move;
  // light maps: four grey pictures become the four channels of one
  const [b] = await Promise.all([rest_, warm]), X = Object.fromEntries(H.b.map(x => [x[0], x])), big = low ? Math.min(1024, H.b[0][3]) : H.b[0][3], rt = new T.WebGLRenderTarget(big, big, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 2 }), s2 = new T.Scene(); s2.add(lay);
  gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); for (let i = 0; i < 4; i++) { const t = texture(await picture(b, X['l' + 'ABCD'[i]], low ? big : 0), { mip: false, grey: true }); lay.material.uniforms.uMap.value = t; lay.material.uniforms.uTint.value.set(...[0, 1, 2, 3].map(j => +(i === j))); rt.texture.generateMipmaps = i === 3; gl.setRenderTarget(rt); gl.render(s2, cam); t.dispose(); } gl.setRenderTarget(null); lay.material.uniforms.uMap.value = white; U.uLight.value = rt.texture;
  for (const [n, u, o] of [['lk', 'uKro', {}], ['env', 'uEnv', { mip: false }], ['day', 'uDay', { mip: false }], ['line', 'uLine', {}], ['sky', 'uSkyMap', { mip: false }]]) U[u].value = texture(await picture(b, X[n]), o);
  scene.add(dome);
  // each piece is sent to the graphics card once, unseen, so nothing stutters when it first comes into view
  const tiny = new T.WebGLRenderTarget(4, 4); let t = performance.now(); const chunks = await parts();
  for (let i = 0; i < chunks.length; i++) {
    if (view.off) return;
    const m = bucket(chunks[i]); chunks[i] = null; m.frustumCulled = false; gl.setRenderTarget(tiny); gl.render(m, cam); gl.setRenderTarget(null); m.frustumCulled = true; scene.add(m); if (performance.now() - t > 10) { await rest(); t = performance.now(); } } files.q = []; tiny.dispose();
}
function bucket(q) {
  const g = new T.BufferGeometry(), A = (a, s, z = true) => { const x = new T.BufferAttribute(a, s, z); x.onUpload(gone); return x; }; g.setIndex(A(q.ai, 1, false)); g.setAttribute('pos', A(q.ap, 4)); g.setAttribute('nor', A(q.an, 2)); g.setAttribute('uv', A(q.au, 2, false)); if (q.kind === 1) g.setAttribute('uv2', A(q.al, 2)); else { g.setAttribute('lit', A(q.al, 4)); g.setAttribute('kro', A(q.ak, 2)); }
  const { mn, mx } = q, c = new T.Vector3((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2); g.setDrawRange(0, q.ai.length); g.boundingSphere = new T.Sphere(c, c.distanceTo(new T.Vector3(...mx)) + .7);
  const name = H.fin[q.fin], use = H.use[name], m = H.mat[q.fin], u = { uF: { value: new T.Vector3(name === 'ledwave' ? 1 : 0, name === 'led2' ? 6 : 4, q.fin) }, uTint: { value: new T.Vector4(m[0], m[1], m[2], m[3]) }, uMap: { value: white }, uRel: { value: white } }, def = {}; let mat;
  if (q.kind === 3) mat = surface(VS, FE, u); else if (q.kind === 2) { u.uF.value.set(name === 'winglass' ? 0 : 1, { glass: .035, winglass: .02, smoke: .93 }[name] ?? .86, q.fin); mat = glass(u); }
  else { if (q.kind === 1) def.MAPPED = ''; if (q.plain) def.PLAIN = ''; if (q.leaf) def.LEAF = ''; if (q.baked) def.BAKED = ''; if (use) { if (use[1]) def.RELIEF = ''; if (name === SLAT) def.SLAT = ''; if (MAT.includes(name)) def.MATTE = ''; if (/^(plant\d|terraces)$/.test(name)) { def.GROW = ''; Object.assign(u, { uMapB: { value: white }, uGrow: { value: new T.Vector4() }, uAsp: { value: new T.Vector2(1, 1) } }); paint[name] = u; } u.uMap.value = one(FLAT[use[0]] || [.2, .12, .08]); later.push([use, u]); } mat = surface(VS, FS, u, {}, def); }
  const me = new T.Mesh(g, mat); me.matrixAutoUpdate = false; me.name = [q.kind, q.zone, q.plain ? 'plain' : name].join(' '); me.renderOrder = q.kind === 2 ? 3 : q.zone === 5 ? 1 : 0; return me;
}
export async function detail(c) { // real surfaces, one picture at a time so the page stays smooth, the ones seen first before the others
  const X = Object.fromEntries(H.c.map(x => [x[0], x])), an = Math.min(8, gl.capabilities.getMaxAnisotropy()), at = n => { const i = FIRST.indexOf(n); return i < 0 ? 99 : i; };
  const trees = get('trees.webp', 'low').catch(() => null);
  for (const n of [...new Set(later.flatMap(([u]) => u))].filter(Boolean).sort((a, b) => at(a) - at(b))) {
    if (!c || view.off) break;
    const w = X[n][3], old = new Set();
    let bitmap;
    try { bitmap = await picture(c, X[n], low && w >= 1024 ? w / 2 : 0); }
    catch { continue; }
    tex[n] = texture(bitmap, { srgb: !n.endsWith('_n'), repeat: true, aniso: phone ? 4 : an }); for (const [use, u] of later) { if (use[0] === n) { old.add(u.uMap.value); u.uMap.value = tex[n]; } if (use[1] === n) u.uRel.value = tex[n]; } old.forEach(t => t !== white && t.dispose()); await rest(); }
  const b = await trees; if (!b || view.off) return; U.uTree.value = texture(await picture(b, [, 0, b.length]), { repeat: true, aniso: 2, grey: true });
}

// ---------- time of day ----------
export const time = { v: 0, dim: 1, exp: 1, pend: 1 }; // -1 day, 0 dusk, 1 night
export function setTime(v = time.v) {
  time.v = v; const d = clamp(-v), n = clamp(v), k = 1 - d - n, L = H.lamp, lamps = (k + n * .8 + d * .32) * time.dim; U.uSky.value.set(d, k, n);
  for (let i = 0; i < 3; i++) U.uLamp.value[i].set(...L[i]).multiplyScalar(lamps * [1, 1, time.pend][i]);
  U.uLamp.value[3].set(k * 1 + d * 9.5 + n * .12, k * 1 + d * 9.9 + n * .14, k * 1 + d * 10 + n * .22); U.uEnvW.value.set(lamps, 1); U.uWarm.value = 1; time.exp = k * 1 + d * .82 + n * 1.05;
}

// ---------- which thing is under the finger ----------
const prt = new T.WebGLRenderTarget(17, 17), one1 = new T.WebGLRenderTarget(1, 1), pb = new Uint8Array(17 * 17 * 4);
export function under(x, y, ok = () => true) { // looks at a thumb-wide patch and takes the nearest thing that answers
  const w = innerWidth, h = innerHeight, s = phone ? 44 : 26; cam.setViewOffset(w, h, x - s / 2, y - s / 2, s, s); cam.updateMatrixWorld(); U.uPick.value = 1; gl.setRenderTarget(prt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(prt, 0, 0, 17, 17, pb); gl.setRenderTarget(null); U.uPick.value = 0; cam.clearViewOffset();
  let best = null, bd = 1e9; const at = i => ({ id: pb[i] + pb[i + 1] * 256, fin: H.fin[pb[i + 2]], hit: pb[i + 3] > 0 }); for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) { const o = (j * 17 + i) * 4, d = (i - 8) ** 2 + (j - 8) ** 2; if (d < bd) { const q = at(o); if (q.id && ok(q.id)) { best = q; bd = d; } } } if (best) return best;
  let far; const r = ray(x, y), b = new T.Box3(), q = new T.Vector3(); // panes let the picture through, so a window is found by its size
  for (const n of NODES) if (n && n.fam.startsWith('K-LINE') && ok(n.id) && r.intersectBox(b.set(new T.Vector3(...n.lo), new T.Vector3(...n.hi)), q) && q.distanceTo(r.origin) < (far ??= point(x, y)?.distanceTo(r.origin) ?? 1e9) + .05) return { id: n.id, fin: 'glass', hit: true };
  return at(576);
}
// the exact point in the shop behind a pixel, or null for the sky
export function point(x, y) {
  cam.setViewOffset(innerWidth, innerHeight, x, y, 1, 1); cam.updateMatrixWorld(); U.uPick.value = 2; gl.setRenderTarget(one1); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(one1, 0, 0, 1, 1, pb); gl.setRenderTarget(null); U.uPick.value = 0; cam.clearViewOffset();
  if (!pb[3]) return null; const r = ray(x + .5, y + .5); return r.origin.clone().addScaledVector(r.direction, (pb[0] + (pb[1] + pb[2] / 255) / 255) / 4);
}
export function ray(x, y) { const r = new T.Raycaster(); cam.updateMatrixWorld(); r.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); return r.ray; }
// the glass over the scrub basin: the same room drawn once more from behind the wall, only while you can see it
const mcam = new T.PerspectiveCamera(), WALL = 8.226, flip = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * WALL, 0, 0, 1, 0, 0, 0, 0, 1), glassBox = new T.Box3(new T.Vector3(-1.94, 8.2, 1.26), new T.Vector3(-1.11, 8.24, 2.42)), fr = new T.Frustum(), pv = new T.Matrix4(); let mrt;
function reflect() {
  const p = cam.position; cam.updateMatrixWorld(); if (p.y < 2.2 || p.y > WALL || p.x < -2.4 || p.x > 3.2 || !fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(glassBox)) return;
  const s = gl.getDrawingBufferSize(new T.Vector2()), k = Math.min(1, (low ? 480 : 900) / Math.max(s.x, s.y)), w = Math.round(s.x * k), h = Math.round(s.y * k); mrt ||= new T.WebGLRenderTarget(w, h, { samples: low ? 0 : 2 }); if (mrt.width !== w || mrt.height !== h) mrt.setSize(w, h);
  mcam.matrixAutoUpdate = mcam.matrixWorldAutoUpdate = false; mcam.matrixWorld.multiplyMatrices(flip, cam.matrixWorld); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert(); mcam.projectionMatrix.copy(cam.projectionMatrix);
  // nothing behind the wall may stand in the way, so the near plane is laid onto the glass
  const n = new T.Vector3(0, -1, 0).transformDirection(mcam.matrixWorldInverse), o = new T.Vector3(0, WALL - .01, 0).applyMatrix4(mcam.matrixWorldInverse), P = mcam.projectionMatrix.elements, c = new T.Vector4(n.x, n.y, n.z, -o.dot(n)), q = new T.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
  U.uMirS.value.set(0, 0); U.uMir.value = null; gl.setRenderTarget(mrt); gl.setClearColor(0x0b0a0d, 1); gl.clear(); gl.render(scene, mcam); gl.setRenderTarget(null); U.uMir.value = mrt.texture; U.uMirS.value.copy(s);
}
export function draw() { const p = cam.position; U.uExp.value = time.exp * (1 + .36 * smooth(1.6, 2.6, p.y) * smooth(-2.6, -2, p.x) * smooth(2.4, 1.6, p.x)); gl.info.reset(); U.uMirS.value.set(0, 0); if (H) reflect(); gl.setClearColor(0x0b0a0d, 1); gl.clear(); gl.render(scene, cam); }
export { T };
