import {courts} from './courts.mjs';
import {forecourt} from './grotto-walk.mjs';
import {grottoGround} from './grotto.mjs';
import {lawnGeometry,drape} from './slope.mjs';
import {shadeGround} from './contact.mjs';
import {lawnUniforms,turf,surfaces,meadow,KIND} from './lawn.mjs';
import {paverTexture,northWalk,northHalf,RING} from './sacred-heart-plaza.mjs';
import * as T from 'three';import {toWorld} from './campus.mjs';
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const xy=p=>{let [x,,z]=toWorld(p);return [x,z]};
export function inside(x,z,r){let b=false;for(let i=0,j=r.length-1;i<r.length;j=i++){let [u,v]=r[i],[s,t]=r[j];if((v>z)!=(t>z)&&x<(s-u)*(z-v)/(t-v)+u)b=!b}return b}
export function mapTexture(size,paint){let c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return m}

// ---- One surface -----------------------------------------------------------
// Walks, courts, roads and beds are pieces of a single flat sheet. Each new
// piece is cut back to what is not paved yet, so no two surfaces ever share a
// place: nothing can flicker, and the whole sheet is one mesh and one draw.
const signed=p=>p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0)/2;
const facing=p=>signed(p)<0?p.slice().reverse():p;
// Take a convex cutter out of a convex polygon. Returns the convex remainders.
function carve(poly,cutter){
 const out=[];let rest=poly;
 for(let i=0;i<cutter.length&&rest.length>2;i++){
  const [x,z]=cutter[i],[u,v]=cutter[(i+1)%cutter.length],l=Math.hypot(u-x,v-z)||1,f=([p,q])=>((u-x)*(q-z)-(v-z)*(p-x))/l,keep=[],cut=[];
  rest.forEach((a,j)=>{const b=rest[(j+1)%rest.length];let s=f(a),t=f(b);if(Math.abs(s)<1e-6)s=0;if(Math.abs(t)<1e-6)t=0;if(s>=0)keep.push(a);if(s<=0)cut.push(a);
   if(s*t<0){const k=s/(s-t),m=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];keep.push(m);cut.push(m)}});
  if(cut.length>2&&Math.abs(signed(cut))>2e-5)out.push(cut);rest=keep;
 }
 return rest.length>2&&Math.abs(signed(rest))>2e-5?out:[poly];
}
const bounds=p=>{const x=p.map(v=>v[0]),z=p.map(v=>v[1]);return {x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)}};
// Bucket boxes by 8 m squares, each grown by a margin, so a point only meets
// its neighbours. The list may grow. Results match a full scan.
export function gridded(list,box,margin){
 const cells=new Map(),S=8,none=[];let n=0;
 return (x,z)=>{
  if(list.length<n){cells.clear();n=0}
  for(;n<list.length;n++){const o=list[n],[x0,x1,z0,z1]=box(o);for(let i=Math.floor((x0-margin)/S);i<=Math.floor((x1+margin)/S);i++)for(let j=Math.floor((z0-margin)/S);j<=Math.floor((z1+margin)/S);j++){const k=i*4096+j,c=cells.get(k);if(c)c.push(o);else cells.set(k,[o])}}
  return cells.get(Math.floor(x/S)*4096+Math.floor(z/S))||none;
 };
}
function sheet(){
 const v=[],lane=[],laid=[],walks=[],beside=gridded(walks,w=>[w.x0,w.x1,w.z0,w.z1],4.5);
 // Cutters by 12 m square; a piece meets only those around it, oldest first.
 const cells=new Map(),span=b=>[b.x0,b.x1,b.z0,b.z1].map(v=>Math.floor(v/12)),each=(b,f)=>{const [i0,i1,j0,j1]=span(b);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)f(i*4096+j)};
 const around=b=>{const found=new Set();each(b,k=>{for(const n of cells.get(k)||[])found.add(n)});return [...found].sort((a,c)=>a-c).map(n=>laid[n])};
 const emit=(kind,p,y,q)=>{v.push(p[0],y,p[1]);lane.push(...q,kind)};
 const api={
  // pieces: convex polygons with a lane value at each of their first three
  // corners. cutters: convex polygons that later pieces must stay clear of.
  lay(kind,pieces,cutters=pieces.map(p=>p.poly),y=.03){
   for(const {poly,at} of pieces){
    const b=bounds(poly);let parts=[facing(poly)];
    // Past the walkable ground the cuts are too far away to see.
    if(b.x1>-300&&b.x0<300&&b.z1>-240&&b.z0<400)for(const o of around(b))if(o.x0<b.x1&&o.x1>b.x0&&o.z0<b.z1&&o.z1>b.z0){parts=parts.flatMap(p=>carve(p,o.poly));if(!parts.length)break}
    // The lane is affine over a piece, so cutting never bends a joint.
    let lanes=()=>[0,0,-1];
    if(at){const [a,b2,c]=poly,d=(b2[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b2[1]-a[1])||1;lanes=(X,Z)=>{const s=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Z-a[1]))/d,t=((b2[0]-a[0])*(Z-a[1])-(X-a[0])*(b2[1]-a[1]))/d;return [0,1,2].map(k=>at[0][k]+(at[1][k]-at[0][k])*s+(at[2][k]-at[0][k])*t)}}
    if(kind!==5&&kind!==4)for(const p of parts)walks.push({p,...bounds(p)});
    for(const p of parts)for(let i=2;i<p.length;i++)for(const q of [p[0],p[i],p[i-1]])emit(kind,q,y,at?lanes(q[0],q[1]):[q[0],q[1],-1]);
   }
   api.keep(...cutters);
  },
  // Distance from a point to the nearest paved edge, 0 on the paving itself.
  // Every plant is tested against it, so nothing can grow out over a walk.
  clear(x,z,far=4){let best=far;for(const {p,x0,x1,z0,z1} of far>4.5?walks:beside(x,z)){if(x<x0-best||x>x1+best||z<z0-best||z>z1+best)continue;if(inside(x,z,p))return 0;
   for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],dx=p[i][0]-a,dz=p[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-a-t*dx,z-b-t*dz))}}return best},
  walks,
  keep(...polys){for(const p of polys){const o={poly:facing(p),...bounds(p)};laid.push(o);each(o,k=>{const c=cells.get(k);if(c)c.push(laid.length-1);else cells.set(k,[laid.length-1])})}},
  // Shaped beds and underlays, already clear of everything else.
  raw(kind,pts){for(const [x,y,z] of pts)emit(kind,[x,z],y,[x,z,-1])},
  polygon(kind,pts,y){const p=pts.map(([x,z])=>new T.Vector2(x,z));api.lay(kind,T.ShapeUtils.triangulateShape(p,[]).map(t=>({poly:t.map(i=>pts[i])})),undefined,y)},
  finish(scene,material){
   const g=new T.BufferGeometry(),[V,A,N]=drape(v,lane);g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('lane',new T.Float32BufferAttribute(A,4));
   const mesh=new T.Mesh(g,material);mesh.name='Ground · walks, courts, beds';mesh.receiveShadow=true;mesh.renderOrder=400;scene.add(mesh);v.length=lane.length=laid.length=0;cells.clear();if(!scene.userData.land?.planted)walks.length=0;return mesh;
  }
 };
 return api;
}
export const circle=(x,z,r,n=40)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i/n*2*Math.PI),z+r*Math.sin(i/n*2*Math.PI)]);

export function ground(scene,geo){const blocks=[],paths=[],trees=[],S=sheet();
 // The inner quad's crossing walks are the 2019 pavers in the overhead photo;
 // the loop drive and every outer walk there are pale broom-finished concrete.
 const hubs=[[2.3,39.1],[-30.4,78.8],[40.3,75.4],[4,76.8],[12,115.6],[-.3,115.9],[5.8,113.6]],hub=([x,z])=>hubs.some(([u,v])=>Math.hypot(x-u,z-v)<.4)||Math.hypot(x-6.1,z-123.2)<11.2;
 const lines=[];
 for(let o of geo.features){let {layer:k,highway,osm,name}=o.properties,{coordinates:c,type}=o.geometry;if(k==='building'){for(let poly of type==='Polygon'?[c]:c){let rings=poly.map(r=>r.map(xy));blocks.push({rings,...bounds(rings[0]),name})}}
  if(k==='tree')trees.push(xy(c));if(k!=='path'&&k!=='road')continue;
  const pts=c.map(xy),road=k==='road';if(osm==='way/152168341')pts[5]=[-35.25,29.55]; // meet the ramp's north edge, not its underside
  lines.push({pts,road,steps:highway==='steps',w:road?(highway==='service'?4:7):highway==='cycleway'?3.7:2.84});
 }
 // The survey draws some walks only as far as the kerb. Where one stops just
 // short of another walk or road, carry it on to meet it.
 const near=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return [a[0]+t*dx,a[1]+t*dz]};
 const solid=(x,z)=>blocks.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&inside(x,z,b.rings[0]));
 const joins=[];
 for(const l of lines){if(l.steps)continue;for(const tail of [false,true]){
  const p=tail?l.pts.at(-1):l.pts[0],q=tail?l.pts.at(-2):l.pts[1];if(Math.abs(p[0])>400||p[1]<-260||p[1]>480)continue;
  let best=null,gap=1e9,kerb=0;for(const o of lines)if(o!==l)for(let i=1;i<o.pts.length;i++){const e=o.pts[i-1],f=o.pts[i];if(p[0]<Math.min(e[0],f[0])-12||p[0]>Math.max(e[0],f[0])+12||p[1]<Math.min(e[1],f[1])-12||p[1]>Math.max(e[1],f[1])+12)continue;const a=near(p,o.pts[i-1],o.pts[i]),d=Math.hypot(a[0]-p[0],a[1]-p[1])-o.w/2;if(d<gap){gap=d;best=a;kerb=o.road?o.w/2-.05:0}}
  if(gap<=-1.2||gap>4.2)continue;
  const L=Math.hypot(best[0]-p[0],best[1]-p[1]),M=Math.hypot(p[0]-q[0],p[1]-q[1])||1,ahead=((best[0]-p[0])*(p[0]-q[0])+(best[1]-p[1])*(p[1]-q[1]))/(L*M||1);
  // Turning aside to a walk alongside is only right where no door is near.
  const door=[[1.1,0],[-1.1,0],[0,1.1],[0,-1.1]].some(([u,v])=>solid(p[0]+u,p[1]+v));
  if(L<.05||ahead<(gap<3.6&&!door?-.3:.2)||[.25,.5,.75].some(t=>solid(p[0]+(best[0]-p[0])*t,p[1]+(best[1]-p[1])*t)))continue;
  const k=Math.max(0,1-kerb/L);joins.push([l,tail,[p[0]+(best[0]-p[0])*k,p[1]+(best[1]-p[1])*k]]);
 }}
 for(const [l,tail,p] of joins)tail?l.pts.push(p):l.pts.unshift(p);
 const queue=[];
 for(const {pts,road,w:width} of lines){let run=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(Math.abs(a[0])>620||Math.abs(a[1])>780)continue;
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;
  const central=!road&&Math.abs(a[0]-3)<8&&Math.abs(b[0]-3)<8&&a[1]>21&&a[1]<270&&Math.abs(a[1]-b[1])>Math.abs(a[0]-b[0])*1.7,w=central?4.45:width;paths.push([a,b,w]);
  if(central&&a[1]>37&&a[1]<78&&b[1]>70&&b[1]<116){
   const cuts=a[1]<50?[[39,42.12],[75.3,77]]:[[76.8,78.4],[111.8,113.7]],point=z=>[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]),z];
   for(const [start,end] of cuts)queue.push({kind:KIND.paver,a:point(start),b:point(end),w,run:start,rank:0});continue}
  const tan=!road&&hub(a)&&hub(b);queue.push({kind:road?KIND.asphalt:tan?KIND.paver:KIND.concrete,a,b,w,run,rank:road?3:tan?1:2,next:pts[i+1]});run+=L;
 }}
 // Wing stairs land on their own slab, joined to the nearest mapped walk.
 const extra=[[[2,29.94],[2.28,39.12],5.85],[[-61.7,69.4],[-61.7,80],7.5],[[-66.1,72.8],[-56.6,72.8],3.7],[[2,27.4],[-7.7,27.4],3.07],[[2,27.4],[11.7,27.4],3.07],[[2,29.9],[2,33.6],7.4],
  [[26.5,.7],[26.5,8.3],3.7],[[-22.5,.7],[-22.5,8.3],3.7],[[-22.5,8.2],[-22.5,15.7],2.84]];
 for(const [a,b,w] of extra)paths.push([a,b,w]);
 const cover=shadeGround(blocks,paths);lawnUniforms(cover);
 const plane=new T.Mesh(lawnGeometry(),turf());plane.name='Lawn';plane.renderOrder=500;plane.receiveShadow=true;scene.add(plane);
 const hard=pts=>{S.keep(pts);cover.hard(pts)};
 // A straight length: corners, then lane values along, across and half width.
 const strip=(a,b,w,run=0,over=.02)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,r=w/2,at=(f,k)=>[a[0]+dx*f-dz*k*r,a[1]+dz*f+dx*k*r];
  return {poly:[at(-over,-1),at(L+over,-1),at(L+over,1),at(-over,1)],at:[[run-over,-r,r],[run+L+over,-r,r],[run+L+over,r,r]]}};
 // Round paver landings where the walks meet, with a dark band around each.
 const landing=(x,z,r)=>{const n=48,rim=circle(x,z,r,n),arc=2*Math.PI*r/n;S.lay(KIND.paver,rim.map((p,i)=>({poly:[[x,z],p,rim[(i+1)%n]],at:[[(i+.5)*arc,0,r],[i*arc,r,r],[(i+1)*arc,r,r]]})),[rim]);cover.hard(rim)};
 // Ring walk around the Sacred Heart, then the flared north walk.
 {const {x,z,wall,outer}=RING,n=80,mid=(wall+outer)/2,h=(outer-wall)/2,inner=circle(x,z,wall-.06,n),rim=circle(x,z,outer,n),pieces=[];
  for(let i=0;i<n;i++){const j=(i+1)%n,s=i/n*2*Math.PI*mid,t=(i+1)/n*2*Math.PI*mid;pieces.push({poly:[inner[i],rim[i],rim[j]],at:[[s,-h,h],[s,h,h],[t,h,h]]},{poly:[inner[i],rim[j],inner[j]],at:[[s,-h,h],[t,h,h],[t,-h,h]]})}
  S.lay(KIND.paver,pieces,[rim]);cover.hard(rim)}
 for(const [a,b] of [[42.1,75.33],[78.38,111.82]]){const n=24,at=(i,s)=>{const q=Math.min(b-1e-4,Math.max(a+1e-4,a+(b-a)*i/n)),w=northHalf(q);return [[northWalk(q)+s*w,q],[q,s*w,w]]},pieces=[];
  for(let i=0;i<n;i++){const [p,q,r,s]=[at(i,-1),at(i,1),at(i+1,-1),at(i+1,1)];for(const t of [[p,q,s],[p,s,r]])pieces.push({poly:t.map(v=>v[0]),at:t.map(v=>v[1])})}
  S.lay(KIND.paver,pieces);cover.hard([...Array(n+1)].map((_,i)=>at(i,-1)[0]).concat([...Array(n+1)].map((_,i)=>at(n-i,1)[0])))}
 courts({S,KIND,strip,circle,cover,paths,hard});forecourt({S,KIND,cover});grottoGround({S,KIND,cover,land:{blocks}});
 landing(40.3,75.4,3.6);landing(4,76.8,2.95);landing(2.3,38.9,3.5);
 for(const [a,b,w] of extra){const s=strip(a,b,w);S.lay(KIND.concrete,[{poly:s.poly}]);cover.hard(s.poly)}
 queue.sort((p,q)=>p.rank-q.rank);
 for(const q of queue){
  const {kind,a,b,w,run,next}=q;S.lay(kind,[strip(a,b,w,run)]);
  // Close the notch a ribbon leaves on the outside of each bend.
  if(next){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),M=Math.hypot(next[0]-b[0],next[1]-b[1]);if(M<.05)continue;
   const d=[(b[0]-a[0])/L,(b[1]-a[1])/L],e=[(next[0]-b[0])/M,(next[1]-b[1])/M],turn=d[0]*e[1]-d[1]*e[0],k=turn>0?-1:1,r=w/2;
   if(Math.abs(turn)>.02){const p=[b[0]-d[1]*k*r,b[1]+d[0]*k*r],n=[b[0]-e[1]*k*r,b[1]+e[0]*k*r],mx=p[0]+n[0]-2*b[0],mz=p[1]+n[1]-2*b[1],l=Math.hypot(mx,mz)||1,c=[b[0]+mx/l*r,b[1]+mz/l*r];
    for(const [u,v] of [[p,c],[c,n]])S.lay(kind,[{poly:[b,u,v],at:[[run+L,0,r],[run+L,k*r,r],[run+L+.02,k*r,r]]}])}}
 }
 // Where two surveyed lengths meet at an angle, a round joint closes the notch.
 for(const l of lines)if(!l.steps)for(const p of [l.pts[0],l.pts.at(-1)]){if(Math.abs(p[0])>300||p[1]<-200||p[1]>420)continue;
  if(lines.some(o=>o!==l&&[o.pts[0],o.pts.at(-1)].some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.4))){const c=circle(p[0],p[1],l.w/2,14);S.lay(l.road?KIND.asphalt:KIND.concrete,[{poly:c}]);if(!l.road)cover.hard(c)}}
 // Slivers of lawn too small to mow: west stair apron, and beside the hub.
 for(const p of [[[-26.8,6.3],[-24.3,5.4],[-24.3,8.3],[-23.9,11.5],[-26.8,9.3]],[[4,33.5],[7.2,33.5],[7.2,36.4],[4,36.4]]]){S.polygon(KIND.concrete,p);cover.hard(p)}
 // The narrow spade cut beside each walk, one step below the paving.
 for(const [a,b,w] of paths)if(Math.abs(a[0])<200&&a[1]>-90&&a[1]<330){const s=strip(a,b,w+.07).poly;for(const i of [0,2,1,0,3,2])S.raw(KIND.verge,[[s[i][0],.011,s[i][1]]])}
 meadow(scene);
 function blocked(x,z){return blocks.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&inside(x,z,b.rings[0])&&!b.rings.slice(1).some(r=>inside(x,z,r)))}
 let local=paths.filter(([[x,z]])=>Math.abs(x)<380&&Math.abs(z)<460);const passing=gridded(local,([a,b])=>[Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])],7);function onPath(x,z,margin=1){for(let [[u,v],[s,t],w] of passing(x,z)){let dx=s-u,dz=t-v;if(x<Math.min(u,s)-7||x>Math.max(u,s)+7||z<Math.min(v,t)-7||z>Math.max(v,t)+7)continue;let a=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));if((x-u-a*dx)**2+(z-v-a*dz)**2<(w/2+margin)**2)return true}return false}
 return scene.userData.land={blocks,paths,trees,blocked,onPath,solids:[],cover,sheet:S,pave:()=>S.finish(scene,surfaces(paverTexture()))}}
