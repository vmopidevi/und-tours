import * as T from 'three';
import {G,outline,mouth as edge,niche,slot,fence,saint,table,world,rock,banks,platform} from './grotto-plan.mjs';
import {V,TAU,kit,curve} from './sacred-heart-kit.mjs';
import {grade} from './terrain.mjs';
import {edging} from './grotto-walk.mjs';
// The Grotto of Our Lady of Lourdes, 1896. All of it is made here from numbers:
// no pictures, no scans. Plaques are blank until their wording is confirmed.
const {PI,sin,cos,hypot,abs,min,max}=Math;
export function grottoGround({S,KIND,cover,land}){
 const floor=[[-7.2,-5.6],[6.8,-5.6],[6.7,-.4],[4.4,.1],[4.4,5.6],[-4.4,5.6],[-4.4,.1],[-7.2,-.6]].map(p=>world(...p));
 S.polygon(KIND.mulch,[[-12.4,-.2],[-6.9,-.2],[-5.6,8],[-12.4,8]].map(p=>world(...p)));S.polygon(KIND.mulch,[[6.4,.2],[10.8,1],[10.6,7],[5,7]].map(p=>world(...p)));S.polygon(KIND.flag,floor);for(const p of [floor,rock,platform])cover.hard(p);
 for(const ring of [rock,platform,...banks]){const x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);land.blocks.push({name:'Grotto',rings:[ring],x0:min(...x),x1:max(...x),z0:min(...z),z1:max(...z)})}
}
const at=(u,y,d)=>V(G.x+d,G.y+y,G.z+u);
// Points at even steps along a line, each with the direction to its left.
function walk(line,step){
 const out=[];let need=step/2;
 for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,e]=line[i],l=hypot(c-a,e-b);let t=need;for(;t<l;t+=step)out.push([a+(c-a)*t/l,b+(e-b)*t/l,(b-e)/l,(c-a)/l]);need=t-l}
 return out;
}
const lip=new T.CatmullRomCurve3(edge.map(p=>V(...p,0)),false,'centripetal'),arch=(t,k=1)=>{const p=lip.getPointAt(t);return [p.x*k,p.y*k]},mouth=Array.from({length:65},(_,i)=>arch(i/64));
const frame=({u0,u1,y0,y1})=>[[u0,y0],[u0,y1],[u1,y1],[u1,y0],[u0,y0]];
const face=(u,y)=>at(u,y,.12*y+.004*u*u+.03*sin(u*1.3+y));
export function grotto(scene,{put,bench},solids,heads,random){
 const R=random(1896),pos=[],nor=[],col=[],lit=[],index=[],C=new T.Color();
 // One stone: a cut outline with blunted corners, rising to two or three flat
 // breaks. The mortar bed fills its whole plot, so no joint is ever open.
 function lay(poly,map,{swell=.2,gap=.02,tone=()=>1,glow=()=>0,flip=1,bed=.045,bare=false,block=poly,lean=0,joint=.95,flat=false}={}){
  let u=0,v=0;for(const p of block){u+=p[0]/block.length;v+=p[1]/block.length}
  const e=.02,dull=tone(u,v),tri=(f,p,q,r)=>flip>0?index.push(f+p,f+q,f+r):index.push(f+p,f+r,f+q);
  const put=(x,y,z,c,shade)=>{const p=map(x,y),px=map(x+e,y).sub(p),py=map(x,y+e).sub(p),N=px.cross(py).normalize().multiplyScalar(flip);p.addScaledVector(N,z);pos.push(p.x,p.y,p.z);const s=shade*dull;col.push(c[0]*s,c[1]*s,c[2]*s);lit.push(glow(x,y)*shade)};
  if(bed!==null){const f=pos.length/3,c=[.27,.235,.18],n=poly.length;for(const p of poly)put(p[0],p[1],bed,c,joint);put(u,v,bed,c,joint);for(let k=0;k<n;k++)tri(f,k,(k+1)%n,n)}
  if(bare)return;
  const ring=[];block.forEach((p,i)=>{const q=block[(i+1)%block.length],l=hypot(q[0]-p[0],q[1]-p[1]);if(l<.05)return;for(const t of flat?[.08]:l>.3?[.13+.08*R(),.5,.79+.08*R()]:[.3,.7]){const x=p[0]+(q[0]-p[0])*t-u,y=p[1]+(q[1]-p[1])*t-v,d=hypot(x,y)||1,w=max(.02,d-gap*(.7+R())-(t===.5?d*.03*R():0));ring.push([x/d*w,y/d*w])}});
  const n=ring.length;if(n<5)return;
  const size=ring.reduce((s,p)=>s+hypot(...p),0)/n;if(size<.06)return;
  const h=min(swell,size*.7)*(.6+.75*R()),first=pos.length/3,k=R(),c=k<.40?[.43,.42,.38]:k<.62?[.53,.51,.455]:k<.80?[.335,.34,.325]:k<.90?[.41,.295,.235]:k<.96?[.46,.40,.32]:[.215,.215,.21],bright=.82+.58*R();
  const cuts=[0,1,2].map(i=>{const a=R()*TAU,g=(i?.55+.6*R():.12)*h/size;return [cos(a)*g,sin(a)*g,h*(i?1.06+.3*R():.98)]}),rise=(x,y)=>min(...cuts.map(q=>q[2]+x*q[0]+y*q[1]))+y*lean;
  for(const [f,k,shade] of flat?[[1,0,.4],[.99,.8,1],[.84,1,.95]]:[[1,0,.55],[.95,.66,.86],[.66,1,1]])for(const p of ring){const x=p[0]*f,y=p[1]*f;put(u+x,v+y,k?(bed||0)+max(.02,rise(x,y)*k-(bed||0)*.5):-.10,c,shade*bright)}
  put(u,v,bed*.5+rise(0,0),c,bright);
  for(let k=0;k<n;k++){const m=(k+1)%n;for(const o of [0,n]){tri(first,o+k,o+m,o+n+m);tri(first,o+k,o+n+m,o+n+k)}tri(first,2*n+k,2*n+m,3*n)}
 }
 // Every seed [u, v, kind, radius, stretch, angle] owns the ground nearest to it.
 // Kind: 0 only holds an edge, 1 is a stone, 2 is mortar for something laid over it.
 // Stones are ovals; reach() is how far one extends in a direction.
 const reach=([,,,r=0,k=1,a=0],x,y)=>{const l=hypot(x,y)||1,p=(x*cos(a)+y*sin(a))/l,q=(y*cos(a)-x*sin(a))/l;return r*hypot(p*k,q/k)};
 const trim=(poly,x,y,m)=>{const next=[];poly.forEach((p,k)=>{const q=poly[(k+1)%poly.length],s=m-p[0]*x-p[1]*y,t=m-q[0]*x-q[1]*y;if(s>=0)next.push(p);if(s*t<0)next.push([p[0]+(q[0]-p[0])*s/(s-t),p[1]+(q[1]-p[1])*s/(s-t)])});return next};
 function masonry(seeds,map,o={}){
  for(const seed of seeds){
   const [a,b,kind,r=0]=seed;
   if(!kind)continue;let poly=[[-2,-2],[2,-2],[2,2],[-2,2]],block=poly;const own=r&&kind===1;
   for(const s of seeds){const x=s[0]-a,y=s[1]-b,l=x*x+y*y,w=s[3]||0;if(!l||l>9)continue;
    poly=trim(poly,x,y,(l+r*r-w*w)/2);if(own)block=trim(block,x,y,(l+reach(seed,x,y)**2-reach(s,x,y)**2)/2)}
   // Some are split to a wedge, most are rough blocks, a few are rounded by ice.
   if(own){const q=R(),n=q<.24?3:q<.72?4:7,near=n===3?.80:n===4?.92:1.05,turn=R()*TAU;for(const [c,s] of [[1,0],[0,1],[-1,0],[0,-1]])block=trim(block,c,s,1.5*reach(seed,c,s));for(let i=0;i<n;i++){const a=turn+(i+(R()-.5)*(n===3?.3:.6))*TAU/n,c=cos(a),s=sin(a);block=trim(block,c,s,reach(seed,c,s)*(near+.32*R()))}}
   else block=poly;
   if(poly.length>2&&block.length>2)lay(poly.map(q=>[a+q[0],b+q[1]]),map,{...o,bare:kind===2,block:block.map(q=>[a+q[0],b+q[1]])});
  }
 }
 // Big stones go in first, wherever they fit; smaller ones chink the gaps.
 function pack(seeds,[u0,u1,v0,v1],sizes,ok=()=>true,wide=0){
  for(const [r,tries] of sizes)for(let i=0;i<tries;i++){const a=u0+(u1-u0)*R(),b=v0+(v1-v0)*R(),q=r*(.88+.24*R()),t=[a,b,1,q,1+abs(wide)+.5*R()*R()+.12*R(),(R()-.5)*(wide||R()<.7?.7:2.8)+(wide<0?PI/2:0)];if(ok(a,b,q)&&seeds.every(s=>{const x=s[0]-a,y=s[1]-b;return hypot(x,y)>(reach(t,x,y)+reach(s,x,y))*(s[2]?.83:.9)}))seeds.push(t)}
  return seeds;
 }
 // Uneven courses that keep clear of seeds already laid.
 function fill(seeds,u0,u1,v0,v1,size,ok=()=>true,long=1){
  const big=typeof size==='function'?size:()=>size;
  for(let v=v0;v<v1;){size=big(u0,v);const h=size*(.5+.75*R());for(let u=u0-R()*size;u<u1;){size=big(u,v);const w=size*long*(.55+1.05*R()),a=u+w/2,b=v+h/2+(R()-.5)*h*.55;u+=w;if(a>u0&&a<u1&&ok(a,b)&&!seeds.some(s=>hypot((s[0]-a)/long,s[1]-b)<size*.52))seeds.push([a,b,true])}v+=h}
  return seeds;
 }
 const inside=(p,poly)=>poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return (a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]?!s:s},false);
 const surface=(nu,nv,fn,shade,glow=0,flip=1)=>{const f=pos.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=fn(i/nu,j/nv);pos.push(p.x,p.y,p.z);col.push(...shade);lit.push(glow);if(i&&j){const d=f+j*(nu+1)+i,a=d-nu-2;index.push(...(flip>0?[a,a+1,d,a,d,d-1]:[a,d,a+1,a,d-1,d]))}}};
 // ---- The face: long slabs stand round the arch, fieldstone fills the rest.
 const seeds=[],holes=[frame(niche),frame(slot)],edges=[...walk(outline,.12),...holes.flatMap(h=>walk(h,.12))],ring=walk(mouth,.12);
 for(const [u,y,a,b] of walk(outline,.3))seeds.push([u+a*.3,y+b*.3,0,.3]);
 for(const hole of holes)for(const [u,y,a,b] of walk(hole,.2))seeds.push([u-a*.16,y-b*.16,0,.16]);
 for(const [u,y,a,b] of walk(mouth,.3))seeds.push([u-a*.2,y-b*.2,0,.2],[u+a*.3,y+b*.3,2,.3]);
 // Mortar only, behind the slabs and the upright laid round the niche.
 for(let u=3;u<5.7;u+=.26)seeds.push([u,5.84,2,.2]);for(let u=3;u<4.5;u+=.26)seeds.push([u,3.6,2,.18]);for(let u=4.9;u<5.7;u+=.26)seeds.push([u,4.44,2,.18]);for(let y=3.95;y<5.7;y+=.24)seeds.push([4.65,y,2,.24]);
 pack(seeds,[-7,6.5,-.2,7],[[.84,160],[.66,260],[.54,600],[.44,1200],[.35,2200],[.27,3200],[.20,3600],[.14,3600]],(u,y,r)=>r<(u<0?.95:.56)-(y>4.6?.22:0)&&inside([u,y],outline)&&!inside([u,y],mouth)&&!holes.some(h=>inside([u,y],h))&&edges.every(p=>hypot(p[0]-u,p[1]-y)>r*.9)&&ring.every(p=>hypot(p[0]-u,p[1]-y)>r*.9+.5));
 const bounce=(u,y)=>.16*max(0,1-hypot(u/1.25,y-1)/3.9);
 masonry(seeds,face,{swell:.3,glow:bounce});
 {const N=mouth.length-1,span=lip.getLength(),spot=(t,o)=>{const q=max(0,min(1,t)),p=lip.getPointAt(q),d=lip.getTangentAt(q);return [p.x-d.y*o,p.y+d.x*o]};
  for(let s=0;s<span-.1;){const [x,y]=arch(min(1,s/span)),high=min(1,max(0,(y-1.2)/1.4)),w=min(span-s,(.52-.27*high)+R()*.19),l=(.52+.12*R()+high*(.24+.46*R()))*(x>1.7&&y>2?.62:1),tuck=.02+R()*.10,skew=(R()-.5)*.05;
   const at=(f,o)=>spot((s+w*f)/span+skew*(o>0?o/span:0),o);lay([at(0,-tuck),at(0,l*(.88+.2*R())),at(.5,l),at(1,l*(.88+.2*R())),at(1,-tuck),at(.5,-tuck-.03)],face,{swell:.36,gap:.016,glow:bounce,bed:null});s+=w}}
 // ---- Over the top, and the earth it runs back into.
 const len=[0];outline.forEach((p,i)=>i&&len.push(len[i-1]+hypot(p[0]-outline[i-1][0],p[1]-outline[i-1][1])));const long=len.at(-1);
 const top=(s,d)=>{s=min(long-1e-4,max(0,s));let i=1;while(len[i]<s)i++;const t=(s-len[i-1])/(len[i]-len[i-1]),a=outline[i-1],b=outline[i],u=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,k=max(0,d-2.6)/6.4,q=1-k*k*.96;return at(u*(1-k*.45),y*q,d+.12*y+.004*u*u)};
 const crest=[];for(let s=.15;s<long;s+=.3)crest.push([s,-.3,0,.3]);
 pack(crest,[.2,long,.1,3.7],[[.5,400],[.38,900],[.28,1600],[.2,1200]],(s,d,r)=>d>r*.85);masonry(crest,top,{swell:.3,tone:(s,d)=>1-.08*d});
 // Stones that turn the corner from the face to the top.
 {const soft=x=>(x+Math.sqrt(x*x+.05))/2,turn=(s,w)=>{const p=top(s,soft(w)),q=max(.05,min(long-.05,s)),a=top(q-.04,0),b=top(q+.04,0),y=b.y-a.y,z=b.z-a.z,l=hypot(y,z)||1,i=soft(-w);p.y-=z/l*i;p.z+=y/l*i;return p};
  for(let s=.1;s<long-.2;){const w=.34+.62*R()*R()+.12*R(),a=-.16-.26*R(),b=.3+.34*R(),j=()=>(R()-.5)*.14;lay([[s,a+j()],[s+w*.5,a-.05],[s+w,a+j()],[s+w+j()*.4,b+j()],[s+w*.5,b+.06],[s+j()*.4,b+j()]],turn,{swell:.27,gap:.02,bed:null});s+=w}}
 surface(40,16,(a,b)=>top(a*long,b*9).add(V(.02,-.06,0)),[.105,.10,.06]);
 // ---- The cave: rough stones jutting like shelves, blackened by smoke. The
 // walls and roof run in from the arch; the back is laid in level courses.
 const span=lip.getLength(),hollow=t=>(1-t**3.6)**.42,cave=(p,q)=>{const t=min(.995,max(0,q/5.6)),[u,y]=arch(min(1,max(0,p/span)),hollow(t));return at(u,y,G.deep*t+.12*y*(1-t)+.02)};
 const near=(u,y)=>{for(let i=1;i<mouth.length;i++){const [a,b]=mouth[i-1],[c,e]=mouth[i],D=u*(e-b)-y*(c-a);if(!D)continue;const k=(a*(e-b)-b*(c-a))/D,s=(a*y-b*u)/D;if(k>0&&s>=0&&s<=1)return 1/k}return 1};
 const back=(u,y)=>{const t=(1-min(.97,near(u,max(.02,y)))**(1/.42))**(1/3.6);return at(u,y,G.deep*t+.12*y*(1-t)+.02)};
 // Flat slabs in uneven courses. Each sticks out over the one below, so its
 // lower edge catches the candles and hides the joint: [a, b] is along the
 // course and across it, and b grows away from the light.
 const soot=p=>max(.08,.42-.085*(p.y-G.y)),fire=p=>{const u=p.z-G.z,y=p.y-G.y,d=p.x-G.x;return 1.25*Math.exp(-((hypot(max(0,abs(u+.1)-1.7),max(0,y-1),.55*max(0,2.6-d))/1.35)**1.35))+.035};
 const courses=(map,a0,a1,b0,b1,size,flip,ok=()=>true,thick=1,rough=1)=>{
  for(let b=b0,row=0;b<b1;row++){
   const h=size*(.65+.75*R()),wave=a=>.3*size*sin(a*1.6+row*.7);
   for(let a=a0-R()*size*2;a<a1;){
    const w=h*(1.2+2.4*R()*rough),x=a;a+=w*.95;if(!ok(x+w/2,b+h/2))continue;
    const H=h*(R()<.16?1.75:1.12),j=k=>(R()-.5)*k*h*rough,low=b+wave(x+w/2)-.2*h,out=(.13+.17*R())*thick,own=.7+.6*R();
    lay([[x+j(.3),low+j(.3)],[x+w*.4,low+j(.22)],[x+w*.75,low+j(.22)],[x+w+j(.3),low+j(.35)],[x+w+j(.4),low+H*.6],[x+w*.85,low+H+j(.4)],[x+w*.4,low+H+j(.4)],[x+j(.4),low+H*.75]],map,
     {swell:out,gap:.004,bed:null,flat:true,lean:-.8*rough*out/H,flip,tone:(u,v)=>soot(map(u,v)),glow:(u,v)=>fire(map(u,v))*own*max(.12,1.1-1.15*(v-low)/H)});
   }b+=h;
  }};
 // Both walls climb in level courses until they meet at the top, so no slab
 // ever crosses another. They stop at the back wall.
 const wall=(q,p)=>q<(p<span*.24?3.65:3.1);
 courses((q,p)=>cave(p,q),.1,3.8,.2,span*.5,.42,1,wall,1.4,.55);courses((q,p)=>cave(span-p,q),.1,3.8,.2,span*.5,.42,-1,wall,1.4,.55);
 courses(back,-3.1,3.1,-.04,3.8,.32,1,(u,y)=>near(u,y)<.93);
 surface(30,16,(a,b)=>cave(a*span,b*5.58).add(V(.1,.05,0)),[.03,.026,.022],.10,-1);
 // ---- Mary's niche and the dark hollow to its right: rough stone inside, one
 // tall stone between them, flat slabs across the top and a ledge below.
 for(const h of [niche,slot]){
  const hers=h===niche,c=(h.u0+h.u1)/2,r=(h.u1-h.u0)/2+.04,deep=hers?1.05:.9,shape=a=>Math.sign(cos(a))*abs(cos(a))**.6,in_=(w,y,k=1)=>{const a=min(PI,max(0,w));return at(c-shape(a)*r*k,y,.12*y+.02+sin(a)**.6*deep*k)},shade=hers?.8:.2;
  masonry(pack([],[.32,PI-.32,h.y0+.1,h.y1-.06],[[.3,200],[.22,500],[.15,900],[.1,900]]),in_,{swell:.13,gap:.012,bed:null,tone:()=>shade,glow:(w,y)=>hers?-.54+.15*(y-h.y0):0});
  surface(12,4,(a,b)=>in_(a*PI,h.y0-.15+b*(h.y1-h.y0+.3)).add(V(.05,0,0)),hers?[.2,.19,.16]:[.05,.048,.04],hers?-.45:0,1);
  for(const y of [h.y0,h.y1])surface(10,3,(a,b)=>in_(a*PI,y,1.05-b),hers?[.24,.23,.2]:[.06,.057,.05],hers?(y===h.y0?-.6:-.3):0,1);
 }
 {const slab=(u0,u1,y0,y1,swell,n=3)=>{const j=()=>(R()-.5)*.07,low=[],high=[];for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;low.push([u,y0+j()]);high.unshift([u,y1+j()])}lay([...low,...high],face,{swell,gap:.012,bed:null})};
  slab(3,4.72,5.68,5.98,.62);slab(4.66,5.8,5.62,5.9,.55);slab(2.95,4.5,3.46,3.76,.42);slab(4.8,5.8,4.3,4.63,.4);
  slab(4.42,4.9,3.98,5.7,.34,1)}
 // ---- Boulders set in the bank, thinning out away from the rock.
 for(const [u0,u1,d0,d1,near] of [[-11,-6.3,-.5,4.6,-6.6],[6,10.6,.4,5.4,6.2]]){
  const piled=pack([],[u0,u1,d0,d1],u0<0?[[.5,60],[.38,200],[.27,500],[.18,700],[.12,500]]:[[.6,34],[.44,90],[.32,200],[.22,280],[.14,220]],(u,d)=>R()>(u<0?max(0,d-1.1-.5*sin(u*2.1))*.7:abs(u-near)/6.5+max(0,d-1.2)*.05)&&d>(abs(u)-6.6)*(u<0?.28:.42)-.4,.38);
  masonry(piled,(u,d)=>at(u,grade(G.x+d,G.z+u)-G.y-.12,d),{swell:.4,gap:.02,bed:null,tone:()=>.42+.42*R()});
 }
 const shape=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('lit',new T.Float32BufferAttribute(lit,1));g.setIndex(index);g.computeVertexNormals();return g};const g=shape();
 const glow={value:0},stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide,envMapIntensity:.6});stone.customProgramCacheKey=()=>'fieldstone';
 stone.onBeforeCompile=s=>{s.uniforms.glow=glow;s.vertexShader='attribute float lit;varying float vLit;varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLit=lit;vAt=position;');
  s.fragmentShader=`uniform float glow;varying float vLit;varying vec3 vAt;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 q=vAt-vec3(${G.x}.,${G.y},${G.z}.);float px=length(fwidth(q)),near=1.-smoothstep(.01,.05,px);
 float broad=n3(q*2.3+7.),vein=n3(q*vec3(3.,13.,4.)+4.*broad),grit=mix(.5,n3(q*46.),near),pale=smoothstep(.60,.78,n3(q*5.1+31.));
 float quartz=(1.-smoothstep(.0,.022+px,abs(n3(q*vec3(1.1,2.3,1.5)+12.)-.5)))*smoothstep(.52,.66,n3(q*.9+3.))*.55;
 vec3 own=diffuseColor.rgb;diffuseColor.rgb*=(.45+.45*broad+.62*vein)*(.62+.76*grit);diffuseColor.rgb=mix(diffuseColor.rgb,(own*1.35+.03)*(.7+.6*grit),pale*.55);diffuseColor.rgb=mix(diffuseColor.rgb,own*1.2+.13*step(.12,own.g),quartz);`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 n_=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(n_,normal)<0.)n_=-n_;normal=normalize(mix(normal,n_,.8));}
 {float b=n3(q*vec3(3.,13.,4.)+4.*n3(q*2.3+7.))*.06+(n3(q*17.)*.03+n3(q*46.)*.008)*near;vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),r1=cross(Y,normal),r2=cross(normal,X);float D=dot(X,r1);vec3 G=sign(D)*(dFdx(b)*r1+dFdy(b)*r2);normal=normalize(abs(D)*normal-G);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{vec3 up=normalize(cross(dFdx(vAt),dFdy(vAt)))*(gl_FrontFacing?1.:-1.);float under=.30+.70*smoothstep(.75,-.6,up.y);\n float t=.55+.45*n3((vAt-vec3(${G.x}.,${G.y},${G.z}.))*vec3(3.,13.,4.));totalEmissiveRadiance+=vLit<0.?diffuseColor.rgb*vec3(1.5,1.02,.25)*glow*-vLit:mix(vec3(.42,.045,.004),vec3(1.0,.23,.014),clamp(vLit*1.3-.12,0.,1.))*glow*vLit*under*t;}`)};
 const rocks=new T.Mesh(g,stone);rocks.name='Grotto · rock';rocks.castShadow=rocks.receiveShadow=true;rocks.matrixAutoUpdate=false;scene.add(rocks);
 // Where the plaques and the loudspeaker meet the finished stones.
 const meet=(u0,u1,y0,y1,d1,axis)=>{let best=axis?-1e9:1e9;for(let i=0;i<pos.length;i+=3){const u=pos[i+2]-G.z,y=pos[i+1]-G.y,d=pos[i]-G.x;if(u>u0&&u<u1&&y>y0&&y<y1&&d<d1)best=axis?max(best,y):min(best,d)}return best};
 const fix={plate:meet(5.02,5.5,3.16,3.56,3),diamond:meet(4.7,5.2,1.1,1.75,3),top:meet(-.1,.7,6,9,2,1)};
 for(const list of [pos,nor,col,lit,index])list.length=0;
 // The loose stones round the flower beds are cut from the same rock.
 for(const [x,z,s,k] of edging(random)){
  const y=grade(x,z)+s*.25,a=k*40,c=cos(a),e=sin(a),tone=k>1?[.44,.33,.28]:k<.5?[.34,.33,.30]:k<.8?[.42,.39,.33]:[.27,.275,.27];
  surface(12,7,(i,j)=>{const t=i*TAU,f=j*PI,p=sin(f)*cos(t),q=cos(f),r=sin(f)*sin(t),w=s*(1+.10*sin(3*p+a)+.09*sin(4*r+2*a)+.07*sin(5*q+a))/(p**4+q**4+r**4)**.17,X=p*w*1.25,Z=r*w*.85;return V(x+c*X+e*Z,y+q*w*.68,z-e*X+c*Z)},tone,0,-1);
 }
 {const m=new T.Mesh(shape(),stone);m.name='Grotto · bed stones';m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)}
 put.base=0;
 return furnish(scene,{put},solids,heads,R,glow,fix);
}
function furnish(scene,{put},solids,heads,R,glow,fix){
 // ---- Iron: railing, candle stands. Wood and stone: kneeler, table, lectern.
 const k=kit(),iron=0x191817,pier=0x6b4a3b,red=0x741a2c,slate=0x89847a,rod=(a,b,r=.012,n=4)=>k.rod(at(...a),at(...b),r,r,iron,n,false);
 // A picket: a thin bar with a leaf-shaped point.
 const picket=(u,d,foot=0,top=1.02,r=.009)=>{rod([u,foot,d],[u,top,d],r);k.rod(at(u,top-.01,d),at(u,top+.035,d),r*.8,.024,iron,4,false);k.rod(at(u,top+.035,d),at(u,top+.13,d),.024,.001,iron,4,false)};
 const post=(u,d,top=1.1)=>{rod([u,0,d],[u,top,d],.024);k.ball(at(u,.05,d).toArray(),[.036,.04,.036],iron,null,8,5);picket(u,d,top-.05,top+.03,.018)};
 // The front is made in panels: a flat rail to lean on, a ringed cross under a
 // bent arch, and scrolls at the foot. The ends are plain pickets.
 const wire=(f,n,r,m=4)=>k.tube(Array.from({length:n+1},(_,i)=>at(...f(i/n))),r,iron,n*2,m);
 fence.forEach((run,r)=>run.slice(1).forEach((b,i)=>{
  const a=run[i],l=hypot(b[0]-a[0],b[1]-a[1]),q=(s,y,o=0)=>[a[0]+(b[0]-a[0])*s/l-(b[1]-a[1])*o/l,y,a[1]+(b[1]-a[1])*s/l+(b[0]-a[0])*o/l],front=!r&&i===1,n=front?6:max(1,Math.round(l/1.5)),w=l/n;
  for(const y of front?[.16]:[.16,.92])rod(q(0,y),q(l,y),.014);
  if(front){const c=at(...q(l/2,.94)),g=new T.BoxGeometry(.085,.022,l);g.rotateY(Math.atan2(b[1]-a[1],b[0]-a[0])).translate(c.x,c.y,c.z);k.add(g,iron)}
  for(let j=0;j<n;j++){
   const s0=j*w,m=s0+w/2,bars=Math.round(w/.128);post(...[0,2].map(e=>q(s0,0)[e]));
   for(let h=1;h<bars;h++){const s=s0+h*w/bars,p=q(s,0);if(front&&abs(s-m)<.05)continue;picket(p[0],p[2],.16)}
   if(!front)continue;
   const c=.60;rod(q(m,.16,.014),q(m,.93,.014),.015);rod(q(m-.34,c,.016),q(m+.34,c,.016),.016);
   for(const e of [-1,1]){const t=q(m+e*.34,c,.016),z=q(m+e*.27,c,.016);k.rod(at(...z),at(...t),.014,.03,iron,4);
    // Scrolls: one each side of the cross's foot, one beside each post.
    for(const [o,y,k0,f] of [[.012,.25,.085,1],[w/2-.11,.25,.075,-1]])wire(t=>{const v=-PI/2+f*t*8,g=k0*(1-.72*t);return q(m+e*(o+.07+f*0+g*cos(v)*-f),y+g*sin(v),.014)},12,.0065,3);
    wire(t=>q(m+e*(w/2-.03)*cos(t*PI/2),.30+.60*sin(t*PI/2),.014),8,.009)}
   wire(t=>q(m+.125*cos(t*TAU),c+.125*sin(t*TAU),.018),14,.013);
  }
  post(...[0,2].map(e=>q(l,0)[e]));
 }));
 // The kneeler is one long cushion, seamed, on a scrolled iron frame.
 {const a=[-3.72,-5.86],b=[5.6,-5.66],l=hypot(b[0]-a[0],b[1]-a[1]),q=(s,y,o)=>[a[0]+(b[0]-a[0])*s/l-(b[1]-a[1])*o/l,y,a[1]+(b[1]-a[1])*s/l+(b[0]-a[0])*o/l],N=5,w=l/N;
  for(let i=0;i<N;i++)k.grid(16,6,(s,t)=>{const e=[0,.0,.012,.5,.988,1,1][Math.round(t*6)],n=t===0||t===1?0:e<.01||e>.99?.86:1,v=s*TAU,f=x=>Math.sign(x)*abs(x)**.45,p=at(...q((i+e*.997)*w,.262+.045*n*f(sin(v)),.145*n*f(cos(v))));return [p.x,p.y,p.z,.93+.07*sin(e*9+i)]},red);
  for(const o of [-.12,.12]){rod(q(0,.205,o),q(l,.205,o),.013);rod(q(.05,.105,o),q(l-.05,.105,o),.007)}
  for(let i=0;i<=8;i++){const s=.06+(l-.12)*i/8;rod(q(s,.2,-.12),q(s,.2,.12),.012);for(const o of [-.12,.12]){rod(q(s,0,o),q(s,.21,o),.014);if(i<8)rod(q(s+.1,.2,o),q(s+.55,.105,o),.007);for(const e of [-1,1])if(s+e*.1>0&&s+e*.1<l)wire(t=>{const v=t*7,g=.045*(1-.7*t);return q(s+e*(.055+g*cos(v)),.05+g*sin(v),o)},8,.006,3)}}}
 const flames=[],light=(u,y,d)=>flames.push([u,y+.012,d]);
 // A round stand of rings in the middle, long stepped racks on the walls.
 for(let i=0;i<9;i++){const r=.24+i*.125,y=1.42-i*.125,n=Math.round(TAU*r/.118);k.add(new T.TorusGeometry(r,.010,3,36).rotateX(PI/2).translate(...at(-.5,y,.9)),iron);for(let j=0;j<n;j++)light(-.5+r*cos(j/n*TAU),y,.9+r*sin(j/n*TAU))}
 for(let i=0;i<8;i++){const c=cos(i*TAU/8),s=sin(i*TAU/8);rod([-.5+.2*c,1.45,.9+.2*s],[-.5+1.26*c,.38,.9+1.26*s],.013);if(i%2)rod([-.5+1.24*c,.4,.9+1.24*s],[-.5+1.24*c,0,.9+1.24*s],.016)}
 solids.push([...world(-.5,.9),1.2]);
 const rack=(u,d,yaw,length,rows,rise=.12,run=.125)=>{const c=cos(yaw),s=sin(yaw),q=(a,y,b)=>[u+a*c-b*s,y,d+a*s+b*c],n=Math.round(length/.118);
  for(let i=0;i<rows;i++){const y=.42+i*rise,b=i*run;for(const o of [-.03,.03])rod(q(-length/2,y,b+o),q(length/2,y,b+o),.008);for(let j=0;j<n;j++)light(...q((j+.5)*length/n-length/2,y,b))}
  for(const a of [-length/2,0,length/2]){rod(q(a,.36,-.04),q(a,.36+rows*rise,rows*run-.04),.014);rod(q(a,.4,0),q(a,0,0),.014);rod(q(a,.36+rows*rise,rows*run-.04),q(a,0,rows*run-.04),.014)}
  for(let a=-length/2+.3;a<length/2;a+=.55){const p=q(a,0,rows*.06);solids.push([...world(p[0],p[2]),.36])}};
 rack(-.1,2.7,0,4.4,10,.105,.09);rack(-4.85,-1.5,-.12,2.2,7);rack(4.5,-1.35,.42,1.7,7);
 // Black boxes for the tapers and offerings: a plinth, a body and a lid that
 // overhangs and tips toward the visitor.
 const chest=(u,d,w,h,deep=.46,yaw=0)=>{const p=at(u,0,d),put3=(x,y,z,cy,c,tip=0)=>k.add(new T.BoxGeometry(x,y,z).rotateZ(tip).rotateY(yaw).translate(p.x,p.y+cy,p.z),c);
  put3(deep-.06,.06,w-.06,.03,0x0d0d0d);put3(deep,h-.12,w,.06+(h-.12)/2,0x201f1e);put3(deep+.05,.045,w+.05,h-.02,0x2b2a29,.07);put3(.012,(h-.12)*.72,w*.8,.06+(h-.12)/2,0x171615);};
 chest(1.55,1.25,.56,.58);chest(2.14,1.3,.52,.72);chest(2.62,1.2,.34,.46);chest(-2.55,1.2,.62,.74,.5,-.25);
 // A framed board leans back beside Bernadette. Its words are not legible.
 {const p=at(3.3,0,-1.35);for(const e of [-.3,.3])rod([3.3+e,0,-1.35],[3.3+e,.62,-1.35],.016);const g=(x,y,z,c,o)=>k.add(new T.BoxGeometry(x,y,z).translate(0,o,0).rotateZ(.5).translate(p.x,p.y+.66,p.z),c);g(.52,.04,.84,0x1d1c1b,0);g(.42,.01,.72,0xa9aaa5,.024);solids.push([p.x,p.z,.3])}
 // Two blank plaques stand just proud of the stones: a pale plate below the
 // niche and a grey diamond lower down. Their wording is not confirmed.
 for(const [u,y,d,w,h,turn,edge,face] of [[5.26,3.36,fix.plate,.50,.40,0,0xb5b2a8,0xf0ede4],[4.95,1.42,fix.diamond,.50,.50,PI/4,0xb9bcb9,0x8b9294]]){
  const a=at(u,y,d);for(const [x,s,c] of [[.16,1,edge],[.176,.88,face]])k.add(new T.BoxGeometry(x,h*s,w*s).rotateX(turn).translate(a.x+.045,a.y,a.z),c);
  for(const i of [-1,1])for(const j of [-1,1]){const P=i*w*.46,Q=j*h*.46,c=cos(turn),e=sin(turn);k.ball([a.x-.036,a.y+Q*c-P*e,a.z+P*c+Q*e],[.01,.012,.012],0x4b4a47,null,6,4)}}
 // The loudspeaker on the crest, on two feet, tipped toward the paving.
 {const p=at(.3,fix.top,1.35);for(const e of [-.24,.24])k.rod(V(p.x,p.y-.25,p.z+e),V(p.x,p.y+.14,p.z+e),.018,.018,iron,5);for(const [x,y,z,o,c] of [[.34,.46,.80,0,0x1b1b1c],[.02,.40,.74,-.175,0x303234]])k.add(new T.BoxGeometry(x,y,z).translate(o,0,0).rotateZ(.16).translate(p.x,p.y+.34,p.z),c)}
 // Rough-dressed stone: a block whose faces are broken into low facets.
 const hewn=(w,h,deep,c,x,y,z,rough=.02)=>{let g=new T.BoxGeometry(w,h,deep,max(2,Math.round(w/.16)),max(1,Math.round(h/.16)),max(2,Math.round(deep/.16)));const a=g.attributes.position,f=(v,i)=>{const n=sin(v.x*127.1+v.y*311.7+v.z*74.7+i*19.3+x*7)*43758.5;return (n-Math.floor(n)-.5)*2*rough},v=V(0,0,0);
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);a.setXYZ(i,v.x+f(v,1),v.y+f(v,2)*.6,v.z+f(v,3))}g=g.toNonIndexed();g.computeVertexNormals();const t=[];for(let i=0;i<g.attributes.position.count;i+=3){const n=.94+.12*abs(f(V(i,y,z),4))/rough;t.push(n,n,n)}k.add(g.translate(x,y,z),c,t)};
 // The platform beside the rock: three low rounded steps with jointed treads,
 // a stone table, and a stone reading desk of the same rough blocks.
 {const [u,d]=table,[x,z]=world(u,d),low=grade(x-2.1,z-.4),rings=[[2.25,.15],[1.9,.30],[1.55,.45]];
  rings.forEach(([r,h],i)=>{const c=[0x8b857a,0x938c80,0x999184][i];k.lathe([[r-.03,low-.6],[r-.03,low+h-.05]],0x6f6a61,x,z,44);k.lathe([[r-.03,low+h-.05],[r,low+h-.045],[r,low+h-.012],[r-.015,low+h],[0,low+h]],c,x,z,44);
   const n=11-i;for(let j=0;j<n;j++){const a=(j+i*.45)*TAU/n,C=cos(a),S=sin(a),y=low+h-.001;k.rod(V(x+(r-.5)*C,y,z+(r-.5)*S),V(x+r*C,y,z+r*S),.006,.006,0x4a463f,4,false);k.rod(V(x+(r-.028)*C,low+h-.15,z+(r-.028)*S),V(x+(r-.028)*C,low+h-.05,z+(r-.028)*S),.006,.006,0x4a463f,4,false)}});
  const top=low+.45;hewn(.56,.40,1.0,0x77604f,x,top+.2,z,.007);hewn(.52,.40,.94,0x6e5a4c,x,top+.6,z,.007);hewn(.84,.13,1.46,0x8d7f70,x,top+.86,z,.005);
  for(const i of [0,1,2])hewn(.38-.03*i,.34,.42-.03*i,[pier,0x735041,0x624437][i],x+.25,top+.17+i*.34,z-1.02,.006);{const g=new T.BoxGeometry(.56,.07,.66).rotateZ(.14).translate(x+.23,top+1.08,z-1.02);k.add(g,0x7a675a)}}
 // A blank slanted sign on a post beside the benches.
 {const x=-127.5,z=-19.75,y=grade(x,z);k.box(.05,1.0,.13,0x3a302a,x,y+.5,z);for(const [a,b,c,o,t] of [[.34,.03,.56,0,0x3a302a],[.28,.006,.49,.018,0x77756d]])k.add(new T.BoxGeometry(a,b,c).translate(0,o,0).rotateZ(.55).translate(x-.02,y+1.04,z),t);solids.push([x,z,.22])}
 const base=[...world(...saint),1.02];solids.push(base);
 k.lathe([[1.05,G.y-.05],[1.03,G.y+.14],[.86,G.y+.25],[0,G.y+.31]],0x77726a,base[0],base[1],22);
 put.base=G.y;for(let i=0;i<34;i++){const a=i*2.4,r=.93*Math.sqrt((i+.5)/34),s=.12+R()*.07;put('rock',[0x77736d,0x64494a,0x8e8a80,0x4d5256,0x6d5a52][R()*5|0],base[0]+cos(a)*r,.30-.075*r*r,base[1]+sin(a)*r,s,.075,s*(.8+R()*.4),R()*6)}put.base=0;
 const plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});scene.add(k.mesh(plain,'Grotto · railing and stands'));
 const marble=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,emissive:0xffedc4,emissiveIntensity:0,side:T.DoubleSide}),carved=marble.clone();for(const m of [marble,carved]){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vColor.rgb*(.25+.75*max(0.,dot(normal,normalize(vec3(-.55,.5,.6)))));')};m.customProgramCacheKey=()=>'lit cloth'}
 // The lamp lights the cloth in its own colors, so the sash stays blue.
 const mary=lady(marble);mary.position.copy(at(3.75,niche.y0+.08,.12*niche.y0+.42));mary.rotation.y=-PI/2+.16;mary.scale.setScalar(.80);
 const girl=kneeling(carved);girl.position.set(base[0],G.y+.27,base[1]);girl.rotation.y=1.31;scene.add(mary,girl);
 // ---- Candles in amber glass: a cup, the melted wax inside it and a flame.
 // A few burn low, and no two are equally bright.
 const p=[],c=[],ix=[],ring=(r,y,k)=>{const f=p.length/3;for(let i=0;i<7;i++){const a=i*TAU/7;p.push(cos(a)*r,y,sin(a)*r);c.push(...k)}return f},band=(a,b)=>{for(let i=0;i<7;i++){const m=(i+1)%7;ix.push(a+i,b+i,a+m,a+m,b+i,b+m)}};
 const foot=ring(.028,0,[.34,.10,.015]),belly=ring(.035,.045,[1,.40,.05]),brim=ring(.036,.085,[.62,.24,.035]),pool=ring(.033,.066,[1,.52,.12]),tip=ring(.001,.066,[1,.8,.4]),low=ring(.006,.068,[1.5,.9,.3]),mid=ring(.0085,.083,[2,1.55,.8]),top=ring(.001,.112,[1.7,1,.35]);
 band(foot,belly);band(belly,brim);band(brim,pool);band(pool,tip);band(low,mid);band(mid,top);
 const cup=new T.BufferGeometry();cup.setAttribute('position',new T.Float32BufferAttribute(p,3));cup.setAttribute('color',new T.Float32BufferAttribute(c,3));cup.setIndex(ix);
 const wax=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),lights=new T.InstancedMesh(cup,wax,flames.length),M=new T.Matrix4(),tint=new T.Color();flames.forEach((f,i)=>{lights.setMatrixAt(i,M.setPosition(at(...f)));const b=R()<.04?.2:.62+.5*R();lights.setColorAt(i,tint.setRGB(b,b*(.9+.16*R()),b))});lights.name='Grotto · candles';lights.computeBoundingSphere();scene.add(lights);
 {const p=at(-.5,0,-.9);heads.push([p.x,null,p.z])}
 return i=>{glow.value=[.07,.03,1.0][i];wax.color.setScalar([.95,.95,1.1][i]);marble.emissiveIntensity=[0,0,.7][i];carved.emissiveIntensity=[0,0,.07][i]};
}
// Both figures are turned and folded cloth over simple forms, not portraits.
const white=0xe9e5da,blue=0x5d9fd0;
function cloth(k,wide,deep,ahead,h,{from=0,to=TAU,folds=11,fold=.05,color=white,n=64,rows=30,low=0}={}){
 return k.grid(n,rows,(s,t)=>{const a=from+(to-from)*s,y=low+(h-low)*t,f=fold*(1-t*.6)*(sin(a*folds+sin(y*5)*.8)+.5*sin(a*folds*1.7+2)),r=1+f;return [sin(a)*wide(y)*r,y,cos(a)*deep(y)*r+ahead(y),.86+f*2.2]},color);
}
function praying(k,y,z,w){
 for(const s of [-1,1]){k.rod(V(s*w,y-.15,.03),V(s*.022,y+.02,z),.066,.036,white,10);k.ball([s*.016,y+.075,z+.015],[.017,.085,.036],white,[.25,0,s*.07],8,8)}
}
function head(k,y,z,tip=0){
 k.ball([0,y,z],[.078,.108,.092],white,[tip,0,0],18,14);k.ball([0,y-.012,z+.09],[.013,.03,.018],white,[tip,0,0],8,6);k.ball([0,y-.07,z+.05],[.034,.03,.03],white,null,8,6);
}
function lady(material){
 const k=kit(),none=()=>0;
 cloth(k,curve([[0,.25],[.12,.215],[.7,.172],[1,.15],[1.28,.19],[1.4,.15],[1.47,.055]]),curve([[0,.21],[.12,.18],[1,.125],[1.28,.125],[1.4,.09],[1.47,.05]]),none,1.47);
 head(k,1.555,.02);praying(k,1.2,.2,.18);
 // The veil falls from the crown to below the knee, open at the front.
 cloth(k,curve([[.3,.275],[.9,.235],[1.3,.235],[1.45,.135],[1.6,.112],[1.67,.075],[1.7,.01]]),curve([[.3,.22],[.9,.18],[1.3,.165],[1.45,.135],[1.6,.125],[1.67,.08],[1.7,.01]]),()=>-.012,1.7,{low:.3,from:.72,to:TAU-.72,folds:9,fold:.045});
 // Blue sash.
 k.add(new T.TorusGeometry(1,.16,6,28).scale(.158,.134,.11).rotateX(PI/2).translate(0,1.0,0),blue);
 for(const s of [-1,1])k.grid(3,12,(a,t)=>{const y=.34+t*.66;return [s*(.028+.028*(1-t))+(a-.5)*(.092-.03*t),y,.142+.055*(1-t)+.008*sin(a*9+y*7),.95]},blue);
 k.lathe([[.29,-.08],[.29,0],[0,.02]],0x9a958a,0,0,14);
 const m=k.mesh(material,'Grotto · Our Lady of Lourdes');return m;
}
function kneeling(material){
 const k=kit();
 // The skirt spreads back over the heels; the body rises from the knees.
 cloth(k,curve([[0,.31],[.1,.27],[.34,.2],[.56,.15],[.78,.175],[.88,.14],[.95,.05]]),curve([[0,.46],[.1,.42],[.3,.27],[.5,.15],[.78,.125],[.95,.05]]),curve([[0,-.22],[.12,-.2],[.34,-.09],[.55,0],[.95,.02]]),.95,{folds:8,fold:.07});
 head(k,1.045,.045,-.3);praying(k,.74,.21,.165);
 cloth(k,curve([[.16,.3],[.5,.225],[.8,.225],[.95,.135],[1.08,.105],[1.15,.07],[1.18,.01]]),curve([[.16,.33],[.5,.2],[.8,.165],[.95,.13],[1.08,.115],[1.15,.075],[1.18,.01]]),curve([[.16,-.24],[.5,-.06],[.8,-.01],[1.18,.01]]),1.18,{low:.16,from:.85,to:TAU-.85,folds:7,fold:.06});
 return k.mesh(material,'Grotto · Bernadette');
}
