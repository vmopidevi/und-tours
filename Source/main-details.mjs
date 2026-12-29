// Close-range details for the Main Building: portal, date stone, gable cross, lamps, stair iron.
// Read from the University photographs listed in References/Main Building/SOURCES.md.
// Dimensions are photo-derived estimates, not a survey.
import * as THREE from "three";
import {archLine,band,quadLine,circle,slab,geometryOf,turned,stone} from "./landmark-kit.mjs";

// Low pointed arch with gently bowed sides, right foot -> crown -> left foot.
export function tudor(cx,y0,hw,spring,rise,bow,n=8){
  const L=Math.hypot(hw,rise), half=Array.from({length:n+1},(_,i)=>{
    const t=i/n,b=4*bow*t*(1-t); return [hw*(1-t)+b*rise/L,spring+rise*t+b*hw/L]; });
  return [[cx+hw,y0],...half.map(([u,y])=>[cx+u,y]),
    ...half.slice(0,-1).reverse().map(([u,y])=>[cx-u,y]),[cx-hw,y0]];
}
const GLYPH={
  N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]], M:[[0,0,0,1],[0,1,.5,.35],[.5,.35,1,1],[1,1,1,0]],
  D:[[0,0,0,1],[0,1,.6,1],[.6,1,1,.7],[1,.7,1,.3],[1,.3,.6,0],[.6,0,0,0]],
  S:[[1,.85,.7,1],[.7,1,.25,1],[.25,1,0,.78],[0,.78,.2,.55],[.2,.55,.8,.45],[.8,.45,1,.22],[1,.22,.75,0],[.75,0,.25,0],[.25,0,0,.15]],
  P:[[0,0,0,1],[0,1,.7,1],[.7,1,1,.77],[1,.77,.7,.5],[.7,.5,0,.5]],
  E:[[0,0,0,1],[0,1,1,1],[0,.52,.8,.52],[0,0,1,0]], I:[[.5,0,.5,1]],
  U:[[0,1,0,.25],[0,.25,.3,0],[.3,0,.7,0],[.7,0,1,.25],[1,.25,1,1]],
  C:[[1,.8,.7,1],[.7,1,.3,1],[.3,1,0,.7],[0,.7,0,.3],[0,.3,.3,0],[.3,0,.7,0],[.7,0,1,.2]],
  A:[[0,0,.5,1],[.5,1,1,0],[.2,.35,.8,.35]], J:[[.8,1,.8,.25],[.8,.25,.55,0],[.55,0,.25,0],[.25,0,0,.22]]
};
function lettering(f,m,text,u,y,h,pitch,w,d0,d1){
  [...text].forEach((c,i)=>(GLYPH[c]||[]).forEach(([a,b,e,g])=>{
    const x=u+(i-(text.length-1)/2)*pitch-w/2;
    f.bar(m,x+a*w,y+b*h,x+e*w,y+g*h,h*.13,d0,d1); }));
}

/* ------------------------------------------------------------ main entrance */
// Photo ratio: opening about 4.15 m wide by 4.2 m high, doors about a meter back.
const HW=2.08,FOOT=3.45,SPRING=7.08,RISE=.6,SILL=3.6,BACK=-.98;
const R=(HW*HW+RISE*RISE)/(2*RISE), MID=SPRING+RISE-R;
const crown=u=>MID+Math.sqrt(R*R-u*u);
const portalArch=r=>archLine(0,FOOT,HW-r,SPRING,RISE-r*.4,10);
export const portalHole=portalArch(0);
export const portalVoid=quadLine(-2.2,2.2,3.0,7.9);
// Interrupt a wall moulding at the doorway by notching its plan polygon.
export const doorNotch=([a,b,c,d],x)=>[a,[x-2.3,a[1]],[x-2.3,a[1]-1.3],[x+2.3,a[1]-1.3],[x+2.3,a[1]],b,c,d];

// Raised-and-fielded panel: a moulding that rises and falls on real slopes, then
// a sloping field. The relief makes the shadow lines, so nothing is drawn on.
export function raised(k,f,m,p,d){
  const mid=[0,1].map(i=>(Math.min(...p.map(q=>q[i]))+Math.max(...p.map(q=>q[i])))/2),
    half=[0,1].map(i=>(Math.max(...p.map(q=>q[i]))-Math.min(...p.map(q=>q[i])))/2);
  const ring=([x,h])=>p.map(q=>f.P(...q.map((v,i)=>mid[i]+(v-mid[i])*(1-x/half[i])),d+h));
  const rings=[[0,.002],[.016,.034],[.05,.006],[.066,.006],[.12,.03]].map(ring), n=p.length;
  for(let j=1;j<rings.length;j++) for(let i=0;i<n;i++){ const o=(i+1)%n;
    k.quad(m,rings[j-1][i],rings[j-1][o],rings[j][o],rings[j][i]); }
  const top=rings.at(-1); for(let i=1;i<n-1;i++) k.tri(m,top[0],top[i],top[i+1]);
}
// Two square-headed lights under one broad pointed hood, with a pale head panel
// and a blind arch on corbels (main-front.jpg right edge, main-wide.jpg left).
export function broadHood(k,f){
  const outer=tudor(0,15.95,1.98,16.95,1.42,.2),inner=tudor(0,15.95,1.60,16.9,1.0,.16);
  f.add("hood",slab(band(outer,inner),0,.2));
  f.add("hood",slab(band(tudor(0,16.05,2.06,16.97,1.5,.2),tudor(0,16.05,1.84,16.93,1.26,.18)),.18,.34));
  f.add("date",slab(tudor(0,17.02,1.58,17.03,.84,.12),0,.035));
  f.box("hood",-1.62,1.62,16.70,17.04,0,.09); f.box("hood",-.27,.27,16.2,16.72,0,.09);
  for(const s of [-1,1]) f.box("hood",s*1.79-.29,s*1.79+.29,15.84,16.02,0,.31);
  f.box("cap",-2.55,2.55,13.78,13.98,0,.17);
  f.add("brickHigh",slab(band(tudor(0,17.5,2.98,17.62,1.62,.24),tudor(0,17.5,2.82,17.58,1.5,.23)),0,.1));
  for(const s of [-1,1]){ f.box("cap",s*2.92-.24,s*2.92+.24,17.3,17.52,0,.16); f.box("cap",s*2.92-.15,s*2.92+.15,17.1,17.32,0,.11); }
}
export function portal(k,g,pane){
  const D=BACK;
  g.add("recess",slab(portalArch(0),D-.02,D-.02));
  g.add("oak",slab(band(portalArch(0),portalArch(.09)),D,-.03));
  g.box("stone",-HW,HW,FOOT,SILL,D,.0); g.box("stone",-HW-.2,HW+.2,FOOT,SILL,0,.07);
  // three header rings in the brick relieving arch
  const a=Math.asin(HW/R), arc=r=>Array.from({length:21},(_,i)=>{
    const t=a*(1-i/10); return [r*Math.sin(t),MID+r*Math.cos(t)]; });
  g.add("brickHigh",slab(band(arc(R+.54),arc(R+.002)),0,.012));
  for(let j=0;j<3;j++){ const r=R+.095+j*.176,n=Math.round(2*a*r/.112);
    for(let i=0;i<n;i++){ const t=a*(1-2*(i+.5)/n),v=.88+.2*((i*7+j*5)%11)/11;
      g.put("box","header",r*Math.sin(t),MID+r*Math.cos(t),.016,2*a*r/n-.014,.16,.022,-t,[v,v*.98,v*.95]); } }
  const panel=(f,p,d,m="leaf")=>raised(k,f,m,p,d);
  // panelled reveals and coffered soffit
  for(const s of [-1,1]){
    const f=g.at(s*(HW-.09),-.5), [x,,z]=f.P(0,0,0), side=k.frame(x,z,-s,0);
    for(const t of [-.21,.21]){ panel(side,quadLine(t-.17,t+.17,3.72,4.24),0);
      panel(side,quadLine(t-.17,t+.17,4.76,6.88),0); }
    panel(side,quadLine(-.38,.38,4.34,4.66),0);
  }
  for(const [p,q] of [[-.12,-.03],[-.53,-.45],[-.95,-.87]])
    g.add("oak",slab(band(portalArch(.09),portalArch(.17)),p,q));
  for(const u of [-1.32,-.66,0,.66,1.32]) g.box("oak",u-.035,u+.035,crown(u)-.15,crown(u)-.09,D,-.12);

  // paired doors with pointed upper panels, brass pulls
  for(const s of [-1,1]){
    g.box("leaf",Math.min(s*.008,s*1.2),Math.max(s*.008,s*1.2),SILL,6.7,D,D+.06);
    const c=s*.6;
    for(const t of [-.27,.27]){
      panel(g,[[c+t-.19,4.82],[c+t+.19,4.82],[c+t+.19,6.24],[c+t,6.55],[c+t-.19,6.24]],D+.06);
      panel(g,quadLine(c+t-.2,c+t+.2,3.88,4.29),D+.06);
    }
    panel(g,quadLine(c-.47,c+.47,4.41,4.68),D+.06);
    g.box("iron",s*.065-.026,s*.065+.026,4.58,4.92,D+.06,D+.075); g.box("gilt",s*.065-.012,s*.065+.012,4.63,4.87,D+.09,D+.115);
    for(const y of [4.64,4.86]) g.box("gilt",s*.065-.012,s*.065+.012,y-.01,y+.01,D+.07,D+.1);
    g.box("oak",s*1.3-.1,s*1.3+.1,SILL,crown(1.3)-.12,D,D+.13);
    for(const y of [4.52,6.7]) g.box("oak",s*1.3-.12,s*1.3+.12,y,y+.1,D,D+.17);
    // etched sidelight over a panelled base
    g.box("oak",s*1.7-.3,s*1.7+.3,SILL,4.6,D,D+.05); panel(g,quadLine(s*1.68-.2,s*1.68+.2,3.86,4.34),D+.05);
    g.box("oak",s*1.7-.3,s*1.7+.3,4.56,4.66,D,D+.1); g.box("oak",s*1.95-.05,s*1.95+.05,SILL,7.1,D,D+.1);
    pane(g,k.geo("sidelight",()=>geometryOf(slab(quadLine(-.23,.23,0,2.04),0,0))),s*1.66,4.66,D+.035,[.3,0,1]);
    g.add("etch",slab(quadLine(s*1.66-.22,s*1.66+.22,4.68,6.66),D+.04,D+.04,[quadLine(s*1.66-.19,s*1.66+.19,4.72,6.6)]));
    for(const [r,h] of [[0,1.5],[-.09,1.05],[.09,1.2]]){
      g.bar("etch",s*1.66,4.76,s*1.66+r,4.76+h,.008,D+.038,D+.043);
      for(let i=2;i<9;i++) for(const t of [-1,1])
        g.put("ball","etch",s*1.66+r*i/9+t*.035,4.78+h*i/9,D+.041,.034,.011,.003,t*.75); }
  }
  g.box("recess",-.008,.008,SILL,6.7,D,D+.062);
  g.box("oak",-HW+.09,HW-.09,6.7,6.86,D,D+.13); g.box("oak",-HW+.09,HW-.09,6.84,6.92,D,D+.18);
  // etched transom: two seals either side of the Holy Cross motto
  const us=Array.from({length:17},(_,i)=>1.93-i*.24125);
  pane(g,k.geo("transom",()=>geometryOf(slab([...us.map(u=>[u,crown(u)-7.02]),[-1.93,-.12],[1.93,-.12]],0,0))),0,6.92,D+.03,[.3,0,1]);
  for(const u of [-.4,.4]) g.box("oak",u-.018,u+.018,6.9,crown(u)-.1,D,D+.06);
  const leafs=(u,y,r,h=.021,i0=0)=>{ for(const t of [-1,1]) for(let i=i0;i<8;i++){ const q=-1.15+i*.3;
    g.put("ball","etch",u+t*r*Math.cos(q),y+r*Math.sin(q),D+.037,h,h*.42,.003,t>0?q+2.2:Math.PI-q-2.2); } };
  for(const u of [-.79,.79]){
    g.add("etch",slab(circle(u,7.2,.142,28),D+.033,D+.037,[circle(u,7.2,.122,28)]));
    g.add("etch",slab([[u,7.1],[u+.055,7.16],[u+.055,7.27],[u-.055,7.27],[u-.055,7.16]],D+.033,D+.037));
    leafs(u,7.2,.205);
  }
  lettering(g,"etch","SPES UNICA",0,7.185,.062,.062,.04,D+.034,D+.039);
  lettering(g,"etch","JMJ",0,7.075,.062,.075,.045,D+.034,D+.039);
  leafs(0,7.2,.27,.018,4);
}

/* ------------------------------------------------------- 1879 and gable cross */
export function dateStone(k,g){
  const twin=u=>archLine(u,16.05,.66,16.75,.6,7);
  g.add("hood",slab(tudor(0,16.05,1.92,17.6,.95,.15),0,.18,[twin(-.86),twin(.86)]));
  g.add("hood",slab(band(tudor(0,16.12,1.98,17.62,1,.15),tudor(0,16.12,1.78,17.55,.8,.13)),.16,.33));
  g.box("hood",-.06,.06,16.1,17.72,.15,.27);
  for(const u of [-1.6,0,1.6]) g.box("hood",u-.32,u+.32,15.92,16.1,0,.3);
  g.add("date",slab([[0,17.62],[.8,18.14],[.36,18.36],[0,18.46],[-.36,18.36],[-.8,18.14]],.17,.2));
  for(const s of [-1,1]){
    g.add("hood",slab(band(tudor(s*.9,17.65,.9,17.66,.56,.06),tudor(s*.9,17.59,.79,17.6,.46,.05)),.16,.28));
    // slatted triangular vents above each window
    const c=s*.9; g.add("recess",slab([[c+.56,17.38],[c,17.86],[c-.56,17.38],[c-.28,17.51],[c,17.55],[c+.28,17.51]],.183,.183));
    for(let i=0;i<9;i++){ const y=17.4+i*.05,o=.56*(17.86-y)/.48,n=y<17.55?.5*Math.sqrt((17.55-y)/.17):0;
      if(n) for(const t of [-1,1]) g.box("hood",c+Math.min(t*n,t*o),c+Math.max(t*n,t*o),y-.012,y+.012,.18,.205);
      else g.box("hood",c-o,c+o,y-.012,y+.012,.18,.205); }
  }
  // raised, slightly fanned numerals
  const stroke=(a,b,e,h,w)=>{ const l=Math.hypot(e-a,h-b),x=-(h-b)/l*w,y=(e-a)/l*w; return [[a-x,b-y],[e-x,h-y],[e+x,h+y],[a+x,b+y]]; };
  const ring=(u,y,r)=>[circle(u,y,r,18),[circle(u,y,r-.029,14)]];
  const forms={1:[[stroke(0,0,0,.2,.019)],[stroke(-.036,.012,.036,.012,.012)],[stroke(-.036,.155,0,.19,.012)]],
    8:[ring(0,.058,.058),ring(0,.149,.051)], 7:[[stroke(-.056,.184,.056,.184,.018)],[stroke(.042,.18,-.022,0,.019)]],
    9:[ring(0,.142,.058),[stroke(.043,.13,.012,.03,.016)],[stroke(.018,.03,-.045,.012,.014)]]};
  [..."1879"].forEach((c,i)=>{ const u=(i-1.5)*.165,y=17.995-Math.abs(i-1.5)*.018,q=-(i-1.5)*.07,C=Math.cos(q),S=Math.sin(q);
    for(const [o,h] of forms[c]) g.add("hood",slab(o,.2,.25,h).map(([a,b,d])=>[u+a*C-b*S,y+a*S+b*C,d])); });
  // shallow blind arch: one ring of angled headers, bent to a point
  const outer=tudor(0,17.2,3.05,17.35,2.12,.32,12),inner=tudor(0,17.2,2.86,17.3,1.98,.31,12);
  g.add("brickHigh",slab(band(outer,inner),0,.1));
  for(let i=1;i<outer.length-2;i++){ const [a,b]=[outer[i],outer[i+1]],[c,d]=[inner[i],inner[i+1]];
    const p=[(a[0]+c[0])/2,(a[1]+c[1])/2],q=[(b[0]+d[0])/2,(b[1]+d[1])/2],l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(l/.115));
    for(let j=0;j<n;j++){ const t=(j+.5)/n,v=.9+.18*((i*5+j*3)%7)/7;
      g.put("box","header",p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.106,l/n-.014,.15,.024,Math.atan2(p[1]-q[1],p[0]-q[0]),[v,v*.98,v*.94]); } }
}
// Stone pedestal lettered N.D. with a pointed cross, on the front gable.
export function gableCross(g,y){
  const half=[[.42,-.4],[.54,-.2],[.5,.12],[.36,.26],[.28,.42],[.26,.52],[.26,.76]];
  g.add("trim",slab([...half,...half.slice().reverse().map(([u,v])=>[-u,v])].map(([u,v])=>[u,y+v]),-.22,.3,[],true));
  g.box("hood",-.32,.32,y+.76,y+.83,-.28,.36); g.box("hood",-.22,.22,y+.83,y+.88,-.18,.26);
  for(const [c,u] of [["N",-.115],["D",.105]]) lettering(g,"hood",c,u,y+.53,.165,.1,.115,.3,.33);
  for(const u of [-.02,.2]) g.box("hood",u-.012,u+.012,y+.53,y+.555,.3,.33);
  const b=y+.86,c=b+.6,w=.045,arm=(r,L,p)=>g.add("lead",slab([[w,-r],[w,L-.17],[.1,L-.12],[0,L],[-.1,L-.12],[-w,L-.17],[-w,-r]]
    .map(p),-.02,.1,[],true));
  arm(.6,.42,([u,v])=>[u,c+v]); arm(0,.42,([u,v])=>[v,c-u]); arm(0,.42,([u,v])=>[-v,c+u]);
}

/* ----------------------------------------------------- porch lamps, stair iron */
export function pendant(k,f,u,ceiling,y,d){
  f.col("iron",u,y+.55,ceiling,d,.016); f.col("iron",u,ceiling-.05,ceiling,d,.07);
  f.put(k.geo("lampGlass",()=>turned([[0,0],[.085,.0],[.125,.12],[.155,.3],[.158,.4],[0,.4]],18)),"glass",u,y,d,1,1,1,0,[.5,1,1]);
  f.put(k.geo("lampCap",()=>turned([[0,0],[.17,0],[.165,.045],[.10,.09],[.055,.13],[.05,.2],[0,.22]],18)),"iron",u,y+.39,d);
  f.put(k.geo("lampFoot",()=>turned([[0,-.12],[.025,-.1],[.05,-.055],[.09,-.03],[.09,.01],[0,.01]],14)),"iron",u,y,d);
}
// S-scroll with coiled ends, used between the square rail posts.
function scroll(flip){
  const coil=Array.from({length:19},(_,i)=>{ const t=i/18,r=.15*(1-.76*t),a=-Math.PI/2+t*3.3*Math.PI;
    return [flip*r*Math.cos(a),.15+r*Math.sin(a)]; });
  const path=[...coil.slice().reverse(),...coil.slice(1).map(([a,b])=>[-a,-b])].map(([a,b])=>new THREE.Vector3(a,b,0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),44,.0095,4);
}
// c: side-on frame. at(a,h): world point a meters down the stair, h above the
// coping. a0 and a1 are masonry faces: rails run into both, posts stand just
// clear of them. Returns the post positions so brackets land on a post.
export function stairRail(k,c,at,line,slope,a0,a1){
  for(const [h,r] of [[.92,.032],[.8,.016],[.14,.02]]) k.rod("iron",at(a0-.05,h),at(a1+.05,h),r);
  const b0=a0+.035,b1=a1-.035,n=Math.max(1,Math.round((b1-b0)/.95)),step=(b1-b0)/n,posts=[];
  for(let i=0;i<=n;i++){ const a=b0+i*step; posts.push(a); k.rod("iron",at(a,-.04),at(a,.97),.021); }
  for(let i=0;i<n;i++){ const m=Math.max(2,Math.round(step/.24));
    for(let j=0;j<m;j++){ const a=b0+(i+(j+.5)/m)*step,flip=j%2?-1:1;
      c.put(k.geo("scroll"+flip,()=>scroll(flip)),"iron",-a,line(a)+.47,0,.88,1,1,slope); } }
  return posts;
}

/* --------------------------------------------------- Main Building surfaces */
// World position, normal and UV, shared by the three hand-written finishes.
const PASS="varying vec3 mP;varying vec3 mN;varying vec2 mU;\n";
const NOISE=PASS+`float mH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y);}
float mZ(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mH(i),mH(i+vec2(1,0)),f.x),mix(mH(i+vec2(0,1)),mH(i+1.),f.x),f.y);}
`;
const WALL=`vec3 n0=normalize(mN);float flat0=length(n0.xz);
 vec2 along=flat0>.16?normalize(vec2(n0.z,-n0.x)):vec2(1.,0.);
 vec2 Q=vec2(dot(mP.xz,along),flat0>.16?mP.y:dot(mP.xz,vec2(0.,1.))),W=fwidth(Q);
 float tiltA=0.,tiltB=0.,dull=0.;`;
function finish(options,{map,env="",glow="",instanced=false}){
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...options});
  m.customProgramCacheKey=()=>"main"+map+env+glow;
  m.onBeforeCompile=s=>{
    s.vertexShader=PASS+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 vec4 m4=vec4(position,1.);vec3 m3=normal;
 #ifdef USE_INSTANCING
  m4=instanceMatrix*m4;m3=mat3(instanceMatrix)*m3;
 #endif
 mP=(modelMatrix*m4).xyz;mN=mat3(modelMatrix)*m3;mU=uv;`);
    let f=NOISE+s.fragmentShader.replace("#include <map_fragment>",WALL+map)
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+dull,.05,1.);")
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
 normal=normalize(normal+(viewMatrix*vec4(along.x,0.,along.y,0.)).xyz*tiltA+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*tiltB);`)
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\n"+
        (env?"vec3 seen=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);\n"+env:""));
    if(glow) f=f.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+glow);
    if(instanced) f=f.replace("#include <color_fragment>","");
    s.fragmentShader=f;
  };
  return m;
}
// Leaf over lapped lozenge shingles. The sun lobe is broad because every
// shingle sits at its own slight angle; low reflections pick up roof and trees.
export function goldLeaf({cell=0,rough=.45,base=0}={}){
  return finish({color:0xffcb68,roughness:rough,metalness:1},{map:cell?`
  vec2 q=vec2(mU.x+mU.y,mU.x-mU.y)/${cell.toFixed(3)},w=fwidth(q),f=fract(q),id=floor(q);
  float aa=max(w.x,w.y),n=1.-smoothstep(.16,.58,aa),r=mH(id),r2=mH(id+17.3);
  // seams keep their ink as they shrink: wider when far, and fainter to match
  vec2 e=min(f,1.-f);float wide=.035+aa*.75,seam=(1.-smoothstep(wide*.35,wide,min(e.x,e.y)))*.055/(.02+wide)*n;
  float lap=seam,lip=1.-smoothstep(.02,.06+aa,min(1.-f.x,f.y));
  float worn=mZ(mU*vec2(.45,.6)),mott=mZ(mU*2.3+9.);
  diffuseColor.rgb*=mix(1.,.98+.04*r,n)*(1.-min(.7,.72*seam))*(.91+.12*worn+.05*mott);
  diffuseColor.b*=.94+.10*mix(.5,r2,n);
  tiltA=((r-.5)*.045+(f.x+f.y-1.)*.05)*n+(worn-.5)*.08;tiltB=((r2-.5)*.04+(f.x-f.y)*.05+.05*lip)*n+(mott-.5)*.03;
  dull=(r2-.5)*.12*n;`:`
  float worn=mZ(mP.xy*3.1+mP.z*2.),fold=mU.y>5.?clamp(mU.y-10.,0.,1.):1.;
  diffuseColor.rgb*=(.90+.14*worn)*mix(vec3(.34,.25,.15),vec3(1.),smoothstep(0.,.75,fold));tiltA=(worn-.5)*.10;`,
  env:`{float up=seen.y,l=dot(radiance,vec3(.3,.55,.15));
  reflectedLight.directSpecular*=${cell?"2.5":"1.7"};
  radiance=mix(vec3(l),radiance,.35)*vec3(1.22,1.08,.90)*${cell?".74":".92"};
  radiance*=mix(vec3(.50,.37,.24),vec3(1.),smoothstep(-.35,.30,up));
  ${cell?`{vec3 sun=directionalLights[0].direction,sw=inverseTransformDirection(sun,viewMatrix);
   float face=dot(normalize(mN.xz+1e-4),normalize(sw.xz+1e-4)),hot=max(0.,dot(reflect(-normalize(vViewPosition),normal),sun));
   radiance*=mix(.54,1.20,smoothstep(-.05,1.,face));
   radiance+=directionalLights[0].color*(.13*pow(hot,4.)+.75*pow(hot,16.));}`:""}
  ${base?`radiance*=mix(.52,1.,smoothstep(0.,1.5,mP.y-${base.toFixed(2)}));`:""}}`,
  // twilight floodlights on the roof: strongest low on the vault
  glow:`totalEmissiveRadiance*=vec3(1.08,.98,1.5)*${base?`(1.3+3.1*exp(-max(0.,mP.y-${base.toFixed(2)})*.26))*mix(1.,.90+.2*r-.40*lap,n)`:"3.4"}*(.80+.4*worn);`});
}
// Old sash glass. Each light reflects a slightly different piece of sky or
// tree line. Tint: r room id, g blind drop; g=1 is a lamp globe.
export function sashGlass(){
  return finish({color:0xffffff,roughness:.10,metalness:0},{instanced:true,map:`
  float id=vColor.r,drop=vColor.g,lamp=step(.98,drop),hall=step(abs(id-.3),.0005);
  vec2 light=floor(mU*vec2(2.,4.));float a=mH(light+floor(id*911.)),b=mH(light.yx*3.+floor(id*577.)),room=mH(vec2(floor(id*331.),4.));
  float deepRoom=mH(vec2(floor(id*997.),3.)),turnA=mH(vec2(floor(id*419.),8.))-.5;
  float shade=step(1.-drop,mU.y)*step(.01,drop),far=smoothstep(.02,.10,max(W.x,W.y));
  float side=abs(mU.x-.5),drape=(1.-step(.30,room))*(1.-hall)*smoothstep(.30,.34,side);
  vec3 inside=mix(vec3(.010,.011,.012),vec3(.052,.046,.038)*(.4+2.6*deepRoom*deepRoom),room*smoothstep(.1,.95,mU.y));
  inside=mix(inside,vec3(.30,.27,.22)*(.75+.35*sin(mU.x*70.)*(1.-far)),drape*.8);
  float slat=mix(.90+.13*sin(mP.y*150.),.93,smoothstep(.003,.012,W.y));
  inside=mix(inside,vec3(.46,.43,.36)*(.72+.35*mH(vec2(floor(id*733.),2.)))*slat,shade);
  inside*=mix(.45,1.,smoothstep(0.,.10,1.-mU.y))*mix(.6,1.,smoothstep(0.,.10,min(mU.x,1.-mU.x)));
  diffuseColor.rgb=mix(inside,vec3(.62,.60,.54),lamp);
  tiltA=turnA*.13+(a-.5)*.085+(mZ(Q*2.6+id*40.)-.5)*.05;tiltB=(b-.5)*.075+(mZ(Q*2.1+id*90.)-.5)*.045;`,
  env:`{float turn=atan(seen.x,seen.z),crown=.13+.17*mZ(vec2(turn*5.,3.))+.05*mZ(vec2(turn*31.,7.));
  float trees=1.-smoothstep(crown-.03,crown+.05,seen.y);
  vec2 drift=seen.xz/(max(.05,seen.y)+.35);float cloud=smoothstep(.42,.80,.65*mZ(drift*1.7+4.)+.35*mZ(drift*4.3));
  float l=dot(radiance,vec3(.3,.55,.15));
  radiance=mix(radiance,vec3(l)*1.05,.35)*(.62+1.55*cloud);
  radiance=mix(radiance,l*vec3(.13,.145,.085)*(.6+.9*mZ(vec2(turn*23.,seen.y*19.))),trees);
  float grazing=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
  radiance*=mix(4.3,1.3,grazing)*(1.-.75*lamp)*mix(.34,1.12,smoothstep(.05,.8,deepRoom));}`,
  // offices light up in runs of rooms, not window by window
  glow:`{float run=mH(vec2(floor((Q.x+400.)/3.7),floor(mP.y/4.75)*7.+floor(dot(n0.xz,vec2(3.1,5.3))*4.)));
  float on=step(.66,run)*step(mH(vec2(floor(id*211.),9.)),.86),dome=step(24.3,mP.y);
  float warm=.55+.75*mH(vec2(floor(id*97.),1.));
  float inner=mix(.34,1.15,smoothstep(.05,1.,mU.y))*(1.-.6*step(mU.y,.16+.12*a)*step(.5,room));
  float level=mix(on*warm*mix(inner,.62,shade)+(1.-on)*.012,.30+.22*mU.y,dome);
  level=mix(mix(level,.75,hall),2.1,lamp);
  totalEmissiveRadiance*=level*mix(vec3(1.08,1.42,4.6),vec3(1.05,1.8,9.),step(.72,mH(vec2(floor(id*61.),5.))));}`});
}
// Varnished timber: long grain, a few darker boards and a soft sheen.
export function varnished(){
  return finish({color:0xffffff,roughness:.38},{map:`
  float mid=1.-smoothstep(.004,.02,W.x),wave=mZ(vec2(Q.x*3.,Q.y*.7))*.10;
  float grain=mZ(vec2((Q.x+wave)*34.,Q.y*1.7)),fine=mZ(vec2((Q.x+wave)*150.,Q.y*5.)),board=mZ(vec2(Q.x*4.3,Q.y*.35)+5.);
  float g=mix(.5,grain*.62+fine*.38,mid);
  diffuseColor.rgb*=mix(vec3(.66,.60,.55),vec3(1.18,1.16,1.10),smoothstep(.15,.85,g))*(.80+.32*board);
  dull=(g-.5)*.22;tiltA=(fine-.5)*.05*mid;`});
}
// Faint runs of soot below each sill.
export function sootRun(){
  const m=finish({color:0x2c241b,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},{map:`
  float rain=mZ(vec2(Q.x*9.,Q.y*.5)),edge=smoothstep(0.,.22,min(mU.x,1.-mU.x)*(1.3-.4*mZ(vec2(Q.x*3.,2.))));
  diffuseColor.a=.30*mU.y*mU.y*edge*(.25+.95*rain);`});
  m.userData.noShadow=true; return m;
}

/* --------------------------------------------------- one material per family */
// Low sun in the shared light rig means twilight, so no per-frame update is
// needed: the finish reads the sun direction the renderer already uploads.
const DUSK="(1.-smoothstep(.22,.42,dot(directionalLights[0].direction,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)))";
// Painted stone, white base. Above the roof deck it also carries the roof
// floodlights: warm white, strongest near the lamps and on faces turned down.
export function paintedStone(tinted,[x,y,z]){
  const m=stone(0xffffff,{noise:.14,rough:.8}), old=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.vertexColors=tinted; m.customProgramCacheKey=()=>key+"flood";
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 {vec2 off=aP.xz-vec2(${x.toFixed(1)},${z.toFixed(1)});float h=aP.y-${y.toFixed(2)};
  float lit=step(0.,h)*step(dot(off,off),121.)*${DUSK};
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.90,.70)*lit*(.34+.75*exp(-h*.13))*(1.-.45*gN.y)*(.86+.28*aNz(gQ*vec2(.35,.22)));}`); };
  return m;
}
// Fuse colour-only variants. Small pieces are baked into one coloured mesh;
// large repeats stay instanced and carry the colour per instance.
export function fuse(k,scene,families,limit=2400){
  const colour={}, late=[], V=new THREE.Vector3(), N3=new THREE.Matrix3();
  for(const [name,set,make] of families){
    for(const m in set) colour[m]=new THREE.Color(set[m]);
    const p=[],n=[],u=[],c=[]; 
    for(const m in set){ const s=k.soup.get(m), q=colour[m]; if(!s) continue; k.soup.delete(m);
      for(let i=0;i<s.p.length;i+=9){ const a=s.p,e=[a[i+3]-a[i],a[i+4]-a[i+1],a[i+5]-a[i+2]],f=[a[i+6]-a[i],a[i+7]-a[i+1],a[i+8]-a[i+2]];
        V.set(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]).normalize();
        for(let j=0;j<3;j++){ p.push(a[i+3*j],a[i+3*j+1],a[i+3*j+2]); n.push(V.x,V.y,V.z); c.push(q.r,q.g,q.b); } }
      for(const v of s.uv) u.push(v); }
    const groups=new Map();                              // the same shape in several colours is one batch
    for(const [key,e] of [...k.inst]) if(e.m in set){ k.inst.delete(key); const q=colour[e.m];
      if(!groups.has(e.g.uuid)) groups.set(e.g.uuid,{g:e.g,list:[]});
      for(const [x,t] of e.list) groups.get(e.g.uuid).list.push([x,t?[q.r*t[0],q.g*t[1],q.b*t[2]]:[q.r,q.g,q.b]]); }
    const inst=name+" repeats"; k.mats[inst]=make(false);
    for(const {g,list} of groups.values()){
      const ix=g.index?.array, P=g.attributes.position, Q=g.attributes.normal, U=g.attributes.uv, L=ix?ix.length:P.count;
      if(L/3*list.length>limit){ k.inst.set(g.uuid+inst,{g,m:inst,list}); continue; }
      for(const [x,t] of list){ N3.getNormalMatrix(x); const flip=x.determinant()<0;
        for(let i=0;i<L;i++){ const o=flip?i-i%3+[0,2,1][i%3]:i,v=ix?ix[o]:o;
          V.fromBufferAttribute(P,v).applyMatrix4(x); p.push(V.x,V.y,V.z); V.fromBufferAttribute(Q,v).applyMatrix3(N3).normalize(); n.push(V.x,V.y,V.z);
          u.push(U?U.getX(v):0,U?U.getY(v):0); c.push(...t); } } }
    const geo=new THREE.BufferGeometry();
    for(const [k2,a,w] of [["position",p,3],["normal",n,3],["uv",u,2],["color",c,3]]) geo.setAttribute(k2,new THREE.Float32BufferAttribute(a,w));
    p.length=n.length=u.length=c.length=0; groups.clear();  // typed copies exist now
    geo.computeBoundingSphere(); const m=make(true); m.vertexColors=true;
    const mesh=new THREE.Mesh(geo,m); mesh.name=k.name+" / "+name; mesh.castShadow=mesh.receiveShadow=true; mesh.matrixAutoUpdate=false; late.push(mesh);
  }
  const group=k.build(scene); group.add(...late); return group;
}
