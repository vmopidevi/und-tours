import {mulch as ringMulch} from './lawn.mjs';
import {treeline} from './treeline.mjs';
import * as T from 'three';
import {mapTexture,random,gridded} from './ground.mjs';
import {tex} from './materials.mjs';
import {grade} from './terrain.mjs';
import {RING} from './sacred-heart-plaza.mjs';
import {sprays,canopyMaterial,lod,lodGLSL,spread} from './foliage.mjs';
const tau=2*Math.PI,golden=2.399963;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
// Inner shade, body and sunlit tips for each planting colour. Sugar maples
// turn from the outside in, so one crown holds green, gold and orange.
const ramps=[
 [0x83913b,0x4a6322,0x87962f,0xc0a934],[0x9d932f,0x61731f,0xa79a2b,0xd6a72e],[0xb69c30,0x7d8527,0xc7a32c,0xe8b636],
 [0xc78820,0x8c8023,0xd69a26,0xea9a28],[0xd47322,0x98771f,0xdc8324,0xe86a20],[0xb0411b,0x9a6c20,0xce6420,0xcf4a1f],
 [0x6d822e,0x3d5b20,0x6b852b,0xa9a032],[0x506e30,0x2f5120,0x507329,0x7c8c2f],[0x778335,0x476221,0x7b8b2f,0xbd9a30]];
const palette=new Map(ramps.map(([k,...v])=>[k,v.map(c=>new T.Color(c))]));
const CELL=72,STAND=190,taper=.76; // taper matches the limb geometry, so a chain reads as one limb
// How a tree has grown. h, w: height and width against the planting record.
// fork: first fork in metres. peak: where the crown is widest (low .7, high
// 1.3). full: how square the shoulders are. from: how far up the trunk limbs
// keep leaving it, so a low value gives steep limbs from one fork. lean in
// metres at the tip. dens: leaves still hanging. gap: share of limbs that have
// dropped theirs. Proportions are estimates for late October, not a survey.
const habits={
 round:{h:1,w:1,fork:[3.3,4.7],peak:.76,full:.60,from:.55,N:10,lean:.5,dens:1.08,gap:.06,bole:1},
 broad:{h:.86,w:1.24,fork:[2.8,3.5],peak:.88,full:.46,from:.70,N:9,lean:.9,dens:1.12,gap:.10,bole:1.2},
 upright:{h:1.07,w:.66,fork:[2.9,4.2],peak:.66,full:.74,from:.60,N:11,lean:.35,dens:1,gap:.05,bole:.86},
 vase:{h:1.04,w:1.06,fork:[2.9,3.6],peak:1.22,full:.60,from:.17,N:8,lean:.7,dens:.92,gap:.12,bole:1.06},
 tall:{h:1.16,w:.86,fork:[5.2,6.8],peak:.92,full:.62,from:.52,N:10,lean:1.2,dens:.95,gap:.16,bole:1},
 open:{h:.95,w:1.02,fork:[3.6,5.2],peak:.84,full:.60,from:.60,N:9,lean:1.1,dens:.56,gap:.26,bole:.95},
 bare:{h:1.02,w:.95,fork:[3.4,4.8],peak:.86,full:.58,from:.52,N:10,lean:.8,dens:.15,gap:.34,bole:.95}};
const mixOf=['round','broad','upright','round','vase','tall','open','broad','round','upright','tall','vase','open','round','broad','upright','bare'];
// The lawn between the Main Building, the west diagonal and the crosswalk.
// map: an OpenStreetMap tree node, position used as mapped. photo: read from
// References/Furniture/quad-overhead.jpg through the walk junctions, about 2 m
// either way. Crown radius is from that photo. Heights are from main-wide.jpg
// (the first two) or from shadow length against a 4 m lamp. Colours, and the
// size of the third, which stands in the spire's shadow, are estimates.
const westLawn=[
 [-9.5,42.3,10,4.4,0x506e30,'round',{fork:2.2,dens:1}],       // map
 [-22.3,44,9.6,2.5,0x83913b,'upright',{fork:2.1,dens:.55}],   // map
 [-25.2,61,5.4,1.9,0x9d932f,'round',{fork:1.7,dens:.8}],      // map
 [-6.7,62.1,6.2,2.3,0xb69c30,'vase',{fork:1.7,dens:.7}],      // map
 [-42.5,17.6,7.2,3,0x778335,'round',{fork:1.9,dens:.95}],     // photo
 [-47.7,1.9,9,5,0xb0411b,'broad',{fork:2,dens:.9}]];          // photo, a dark red plum
export function grove(scene,land){
 let randomTree=random(1583),trees=[],forest=[];const R=randomTree;
 const pal=[0x83913b,0x9d932f,0xb69c30,0xc78820,0xd47322,0xb0411b,0x6d822e,0x506e30,0x778335];
 function plant(x,z,h,r,color,type='maple',important=false){
  if((x>-46&&x<-27&&z>27&&z<37)||Math.hypot(x+88.12,z-80.31)<11.6||Math.hypot(x-10.92,z-232.1)<4.25)return;
  if(land.wet(x,z)||land.blocked(x,z)||land.onPath(x,z,.37)||trees.some(([a,b])=>Math.hypot(a-x,b-z)<(important?4.5:7.7)))return;
  if(z>13&&z<174&&Math.abs(x-2)<10.6||z>17&&z<51&&Math.abs(x-2)<20||z>58&&z<97&&x>-76&&x<-50)return;
  if(x>-61&&x<-30&&z>69&&z<121&&Math.abs(x+61.7-(z-69)*.554)<9)return;
  if([[40,134],[-38,112],[-14,52],[15,248],[2,19],[5.6,112]].some(([u,v])=>Math.hypot(x-u,z-v)<4))return;
  trees.push([x,z,h,r]);forest.push({x,z,h,r,color,type})
 }
 for(let s of [-1,1]){for(let k=0;k<17;k++){let z=60+10.6*k+(s===1?2.2:0)+R()*2.1;
 let col=s<0?[1,2,0,3,2,6,3,2,1,6,0,1,7,3,2,1,7]:[4,5,3,4,5,1,0,3,4,0,1,4,5,5,1,6,0];
 plant(2+s*(14.2+R()*1.25+(k===0?3:0)+(s>0&&k>=1&&k<=3?2.65:0)),z,17.5+R()*4.5,5.2+R()*1.56,pal[col[k]],'maple',true);
 plant(2+s*(23.2+R()*1.6),z-4.2,17+R()*6,6+R()*2.5,pal[[6,1,0,3,5,7,4,6][k%8]],'maple',true)
 }}
 for(let [x,z,h,r,i] of [[-21,46,15,5.3,3],[26.5,43,18,6,1],[-28,55,21,8,4],[23,25,14,4.8,0],[-23,21,15,5.4,7],[43,52,21,8.4,0],[-34,24,17,5,1],[-36,69,18,6,3],[-18,117,16,5.6,4],[53,65,17,6,5],[-79,92,20,7,2],[-78,76,18,5.8,7]])plant(x,z,h,r,pal[i],'maple',true);
 for(let [x,z] of land.trees)if(Math.abs(x)<210&&z<330&&z>-95&&Math.abs(x-2)>26)plant(x,z,13+R()*8,5+R()*3,pal[Math.floor(R()*pal.length)]);
 for(let i=0;i<2400&&forest.length<438;i++){let x=R()*492-246,z=R()*504-183;if((Math.abs(x-2)<41&&z>5&&z<241)||(x>-82&&x<-18&&z>27&&z<134)||(x>17&&x<47&&z>85&&z<139))continue;plant(x,z,11+R()*12,4.6+R()*5,pal[Math.floor(R()*pal.length)])}
 // Whole trees carry on past the edge of the walk, south and north, so the
 // painted horizon woods are never close. Estimated planting, not surveyed.
 const E=random(5521);
 for(let i=0,n=0;i<700&&n<74;i++){const was=forest.length;plant(-236+E()*454,264+E()*80,13+E()*8,5+E()*3,pal[Math.floor(E()*pal.length)]);n+=forest.length-was}
 for(let i=0,n=0;i<700&&n<58;i++){const was=forest.length;plant(-236+E()*454,-134+E()*76,13+E()*8,5+E()*3,pal[Math.floor(E()*pal.length)]);n+=forest.length-was}
 // Every estimated tree on the west lawn gives way to what the photo and the
 // map show there: open grass, one medium tree and a few small ones.
 const drop=(x,z)=>x>-56&&x<0&&z>-4&&z<78;
 for(let i=forest.length;i--;)if(drop(forest[i].x,forest[i].z)){const t=forest[i];forest.splice(i,1);trees.splice(trees.findIndex(a=>a[0]===t.x&&a[1]===t.z),1)}
 for(const [x,z,h,r,color,habit,own] of westLawn){trees.push([x,z,h,r]);forest.push({x,z,h,r,color,habit,own})}
 // Neighbours never share a habit, and no two trees share all their numbers.
 const inWalk=(x,z)=>x>-125&&x<116&&z>-61&&z<292,G=random(40961);
 forest.forEach((t,i)=>{
  if(t.habit)return;const wide=!inWalk(t.x,t.z),kin=forest.filter((u,j)=>j<i&&u.habit&&Math.hypot(u.x-t.x,u.z-t.z)<17).map(u=>u.habit);
  let k=Math.floor(G()*mixOf.length);for(let n=0;n<mixOf.length&&kin.includes(mixOf[k]);n++)k=(k+5)%mixOf.length;
  t.habit=wide&&G()<.13?'conifer':mixOf[k];const row=trees.find(a=>a[0]===t.x&&a[1]===t.z),b=habits[t.habit]||{h:1.12,w:1},age=wide?.72+.62*G()*G()+.1*G():.84+G()*.27;
  row[2]=t.h=t.h*b.h*age;row[3]=t.r=t.habit==='conifer'?t.h*(.15+.07*G()):Math.min(9.4,t.r*b.w*(.84+G()*.3)*(.5+.5*age));
 });
 // Metres from a trunk to the nearest paving, so roots can stop short of it.
 const discs=[[RING.x,RING.z,RING.outer],[40.3,75.4,3.6],[4,76.8,2.95],[2.3,38.9,3.5],[-88.12,80.31,11.25]];
 const alongside=gridded(land.paths,([a,b])=>[Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])],9);
 function clearance(x,z){let d=9;for(const [a,b,r] of discs)d=Math.min(d,Math.hypot(x-a,z-b)-r);
  for(const [[u,v],[s,t],w] of alongside(x,z)){if(x<Math.min(u,s)-9||x>Math.max(u,s)+9||z<Math.min(v,t)-9||z>Math.max(v,t)+9)continue;const dx=s-u,dz=t-v,a=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1));d=Math.min(d,Math.hypot(x-u-a*dx,z-v-a*dz)-w/2)}return d}
 // A trunk that overlaps a mapped walk or court steps back onto the grass, by
 // the shortest move that leaves room for its root flare.
 const moved=[];
 forest.forEach((t,i)=>{const R=t.h*.0205;if(t.x<-125||t.x>116||t.z<-61||t.z>292||clearance(t.x,t.z)>R+.12)return;
  for(let d=.2;d<4;d+=.2)for(let k=0;k<24;k++){const x=t.x+Math.cos(k*tau/24)*d,z=t.z+Math.sin(k*tau/24)*d;if(clearance(x,z)<R*2.1+.08)continue;
   moved.push([t.x,t.z,x,z]);const T=trees.find(a=>a[0]===t.x&&a[1]===t.z);T[0]=t.x=x;T[1]=t.z=z;return}
 });
 scene.userData.movedTrees=moved;
 // The corner that falls to the Grotto is planted again by itself, at the end,
 // so no tree on the quad changes. Trees stay where they were, except on the
 // paving, the steps and the bank, where photographs show tall evergreens, a
 // great sycamore on the left, and open ground. Sizes and places are estimates.
 const slope=t=>t.x>-172&&t.x<(t.z<13?-93:-108)&&t.z>-61&&t.z<42,again=[];
 forest.forEach(t=>{if(!slope(t))return;t.gone=true;const {x,z}=t,i=trees.findIndex(a=>a[0]===x&&a[1]===z);
  if(x>-139&&x<-96&&z>-37&&z<4||clearance(x,z)<t.h*.0205+.5){trees.splice(i,1);t.off=true}else again.push({...t,gone:false,habit:t.habit==='conifer'?'round':t.habit})});
 again.push({x:-119,z:-28.6,h:25,r:7.6,color:0xb69c30,habit:'tall',own:{fork:8,dens:.7,tilt:[.6,5.5],pale:[3.3,3.7,4]}});
 const firs=[[-103.2,-31.8,17,4],[-106.4,-27.4,13,3.4],[-102,-24.6,18,4.2],[-105.6,-19.6,11,2.9],[-98.2,-18.2,15,3.6],[-104.4,-12.6,9.5,2.6],[-100.8,-8.6,12.5,3.1],[-97.4,-30,17,4],[-95.6,-12.4,14,3.4],[-98.6,-36,12,3.2],[-109.8,-22,12,3.8],[-112.4,-25.8,9,3.1],[-112.6,-22.9,6,2.5],[-113.5,-21.9,3,1.7],[-113.4,-24.2,3.6,2.1],[-113.1,-26.6,3.2,2],[-109.8,1,13,3.4],[-105.2,2.4,15,3.7],[-104.6,9.4,16,3.8]];
 again.push(...firs.map(([x,z,h,r])=>({x,z,h,r,habit:'conifer'})));
 again.push({x:-99,z:-1.4,h:13,r:4.2,color:0x778335,habit:'open'},{x:-108.6,z:-31.4,h:13,r:4.4,color:0x506e30,habit:'round'},
  // A tall light tree and turning saplings by the right shoulder of the rock.
  {x:-107.2,z:-4.4,h:15,r:4.2,color:0x83913b,habit:'open',own:{fork:4.6,dens:.85}},...[[-110.2,-6.9,5.6,2,0xc78820],[-109.8,-2.4,4.8,1.9,0xb69c30],[-106.8,-9.8,6.2,2.2,0xd47322]].map(([x,z,h,r,color])=>({x,z,h,r,color,habit:'round',own:{fork:.9,dens:1.5}})),{x:-96.4,z:-22.6,h:17,r:5,color:0x9d932f,habit:'tall'},{x:-99.6,z:-12.9,h:12,r:4,color:0x6d822e,habit:'round'},{x:-101.8,z:-18.4,h:10.5,r:3.4,color:0x506e30,habit:'open',own:{fork:2.6,dens:.9}});
 trees.push(...again.slice(again.findIndex(t=>t.own?.fork===8)).map(({x,z,h,r})=>[x,z,h,r]));
 // Geometry draws from its own sequence. Planting positions above never move.
 let Q=random(77123),ghost=false,pale=[1,1,1];const cells=new Map(),stands=new Map();
 function cell(x,z){if(ghost)return {leaf:[],wood:[]};const key=Math.floor(x/CELL)+','+Math.floor((z-18)/CELL);let c=cells.get(key);if(!c)cells.set(key,c={leaf:[],wood:[]});return c}
 // Card frame straight from a facing direction and a roll, or a given axis.
 function card(list,x,y,z,nx,ny,nz,roll,w,h,rank,cx,cy,cz,r,g,b,pick,ax,ay,az){
  let l=1/Math.hypot(nx,ny,nz);nx*=l;ny*=l;nz*=l;
  if(ax===undefined){
   ax=ny*.31-nz*.83;ay=nz*.42-nx*.31;az=nx*.83-ny*.42;l=1/Math.hypot(ax,ay,az);ax*=l;ay*=l;az*=l;
   const c=Math.cos(roll),s=Math.sin(roll),bx=ny*az-nz*ay,by=nz*ax-nx*az,bz=nx*ay-ny*ax;ax=ax*c+bx*s;ay=ay*c+by*s;az=az*c+bz*s;
  }else{l=1/Math.hypot(ax,ay,az);ax*=l;ay*=l;az*=l;const d=nx*ax+ny*ay+nz*az;nx-=ax*d;ny-=ay*d;nz-=az*d;l=1/Math.hypot(nx,ny,nz);nx*=l;ny*=l;nz*=l}
  const tx=ay*nz-az*ny,ty=az*nx-ax*nz,tz=ax*ny-ay*nx;
  list.push([rank,tx*w,ty*w,tz*w,0,ax*h,ay*h,az*h,0,nx*w,ny*w,nz*w,0,x,y,z,1,r,g,b,cx,cy,cz,pick]);
 }
 // One piece from root flare to leader. The flare stops short of any paving.
 function trunk(x,z,R,H,lx,lz,phase,flare=1){ // lx, lz: metres the tip leans
  if(ghost)return;
  const key=Math.floor(x/STAND)+','+Math.floor(z/STAND);if(!stands.has(key))stands.set(key,[]);
  const k=Math.min(flare,clamp((clearance(x,z)-R-.03)/(1.25*R))),c=Math.cos(phase)*R,s=Math.sin(phase)*R;
  stands.get(key).push([0,c,0,-s,0,lx,H,lz,0,s,0,c,0,x,-.04,z,1,...pale,k,phase,R]);
 }
 const o=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3();
 function limb(list,a,b,r,rank,cx,cy,cz){
  dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const L=dir.length();o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
  o.quaternion.setFromUnitVectors(up,dir.multiplyScalar(1/L));o.scale.set(r,L+r*.5,r);o.updateMatrix();
  list.push([rank,...o.matrix.elements,...pale,cx,cy,cz]);
 }
 // A crooked shoot in two or three pieces that thins to a twig at the tip.
 function shoot(list,a,b,r,rank,cx,cy,cz,n){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);let p=a;
  for(let i=1;i<=n;i++){const f=i/n,k=i<n?L*.16:0,q=[mix(a[0],b[0],f)+(Q()-.5)*k,mix(a[1],b[1],f)-Math.sin(f*Math.PI)*L*.09+(Q()-.5)*k*.6,mix(a[2],b[2],f)+(Q()-.5)*k];limb(list,p,q,r*Math.pow(taper,i-1),Math.min(.84,rank+.1*(i-1)),cx,cy,cz);if(i===n)list.at(-1)[23]=1;p=q}
 }
 const casts=[],mulch=[],flat=(list,x,y,z,w,h,roll=0)=>{const g=grade(x,z);if(ghost||g&&w>3)return; // a wide disc cannot follow a slope
  o.position.set(x,y+g,z);o.rotation.set(-Math.PI/2,0,roll,'YXZ');if(g){const e=.4,a=(grade(x+e,z)-grade(x-e,z))/2/e,b=(grade(x,z+e)-grade(x,z-e))/2/e;o.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(up,new T.Vector3(-a,1,-b).normalize()))}o.scale.set(w,h,1);o.updateMatrix();list.push(o.matrix.clone())};
 function base(x,z,r){flat(casts,x,.008,z,4.6*r,4.6*r);flat(casts,x,.013,z,2.9,2.9);flat(mulch,x,.023,z,1.12+Q()*.5,1.14+Q()*.44,Q()*tau)}
 const tint=new T.Color();
 function grow(tree){
  const {x,z,h,r,color,habit,own}=tree;if(habit==='conifer')return;ghost=!!tree.gone;
  const form={...habits[habit],...own};pale=form.pale||[1,1,1];const near=tree.near||inWalk(x,z),batch=cell(x,z),ramp=palette.get(color),W=batch.wood,F=batch.leaf,young=clamp((h-4)/9);
  const clear=own?own.fork:Math.min(h*.36,near?mix(form.fork[0],form.fork[1],Q()):h*.2),tall=h-clear,phase=Q()*tau,cy=clear+tall*.44;
  // Trees lean out of a stronger neighbour's shade and grow into open light.
  // Only the stronger of two reaches over, so crowns overlap unevenly.
  const beside=[];let leanX=(Q()-.5)*2*form.lean*young,leanZ=(Q()-.5)*2*form.lean*young;
  for(const o of forest){const d=Math.hypot(o.x-x,o.z-z);if(!d||!tree.gone&&o.off||d>(r+o.r)*1.05)continue;const c=1-d/((r+o.r)*1.05),weak=o.h+o.r*1.3>h+r*1.3;beside.push([Math.atan2(o.z-z,o.x-x),weak?-1.05*c:.22*c]);if(weak){leanX-=(o.x-x)/d*c*1.5;leanZ-=(o.z-z)/d*c*1.5}}
  if(form.tilt)[leanX,leanZ]=form.tilt;
  const lop=.07+.13*Q(),around=a=>{let k=1+lop*Math.sin(2*a+phase*3)+.09*Math.sin(3*a+phase*5);for(const [b,w] of beside)k+=w*Math.pow(Math.max(0,Math.cos(a-b)),1.6);return clamp(k,.42,1.3)};
  const wide=t=>r*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(clamp(t,.012,.995),form.peak))),form.full);
  const spine=y=>{const t=y/h,b=.11*Math.min(1,y/3);return [x+leanX*t+Math.sin(y*.55+phase)*b,y,z+leanZ*t+Math.cos(y*.47+phase)*b]};
  const reachUp=habit==='vase'?.56:.86;
  base(x,z,r);trunk(x,z,h*.0205*form.bole,h*reachUp,leanX*reachUp,leanZ*reachUp,phase);
  // Main limbs leave the trunk one by one, or together at one fork, bow out
  // and end in shoots. Leaves hang only where there is wood to carry them.
  const lobes=[],N=Math.max(5,Math.round((near?form.N:6)*(.6+.4*young)));
  for(let i=0;i<N;i++){
   const f=(i+Q()*.7)/N,a=phase+golden*i+(Q()-.5)*.8,from=clear+tall*form.from*f,A=spine(from),lost=Q()<form.gap;
   const ty=clear+tall*(.15+.74*Math.pow(f,.92))+(Q()-.5)*tall*.14,reach=wide((ty-clear)/tall)*around(a)*(.68+Q()*.24),ca=Math.cos(a),sa=Math.sin(a),S=spine(ty),drift=habit==='vase'?.8:.5;
   const at=(k,y)=>[mix(A[0],S[0],drift*k)+ca*reach*k,y,mix(A[2],S[2],drift*k)+sa*reach*k],bow=habit==='broad'?.74:habit==='vase'?.5:.58;
   const B=at(.42,mix(from,ty,bow)+.2),C=at(.76,mix(from,ty,bow*.5+.62)+.12),D=at(1,ty),lr=h*.0066*(1.15-f*.55)*(habit==='vase'&&i<4?1.55:1)*(habit==='broad'?1.15:1);
   limb(W,A,B,lr,.10+.1*f,x,cy,z);limb(W,B,C,lr*taper,.16+.12*f,x,cy,z);if(near)shoot(W,C,D,lr*.56,.34,x,cy,z,2);
   const hold=(p,s,q)=>lobes.push([p[0],p[1],p[2],s*(lost?.55:1),lost?Q()*.3:1,q]);
   hold(D,1,a);
   for(const s of near?[-1,1]:[-1+2*(i%2)]){
    const b=a+s*(.55+Q()*.7),l=reach*(.34+Q()*.28),E=[B[0]+Math.cos(b)*l,B[1]+l*(.25+Q()*.7),B[2]+Math.sin(b)*l];
    shoot(W,B,E,h*.0066*(1.15-f*.55)*.42,.30+.2*Q(),x,cy,z,near?3:1);hold(E,.92,b);
    if(near){const g=a+s*(.6+Q()*.7),k=reach*(.22+Q()*.2),G=[C[0]+Math.cos(g)*k,C[1]+k*(.1+Q()*.8),C[2]+Math.sin(g)*k];shoot(W,C,G,h*.0066*(1.15-f*.55)*.30,.55+.25*Q(),x,cy,z,2);if(i%3)hold(G,.8,g)}
   }
  }
  for(let i=0;i<(near?5:3);i++){const a=phase+i*golden,y=clear+tall*(.74+.05*i),q=wide((y-clear)/tall)*.42,S=spine(y);if(near)shoot(W,spine(Math.min(y-tall*.1,h*reachUp*.97)),[S[0]+Math.cos(a)*q,y,S[2]+Math.sin(a)*q],h*.0021,.5+.06*i,x,cy,z,1);lobes.push([S[0]+Math.cos(a)*q,y,S[2]+Math.sin(a)*q,.86,Q()<form.gap?.2:1,a])}
  // Twigs fan out from each shoot, mostly outward, the lower ones drooping.
  // Every spray grows from a point on one of them, so none floats free.
  const TW=near?5:3,twigs=lobes.map(([lx,ly,lz,ls,hold,q])=>Array.from({length:TW},(_,k)=>{const a=q+(k-(TW-1)/2)*(4.4/TW)+(Q()-.5)*.8,e=(Q()-.42)*1.5,c=Math.cos(e);return [Math.cos(a)*c,Math.sin(e),Math.sin(a)*c,r*.31*ls*(.45+.55*Q())*(.35+.65*hold)]}));
  // Far crowns only store the thinner share they are ever seen at.
  const held=lobes.reduce((s,l)=>s+l[4],0)/lobes.length,count=Math.round((near?810:305)*(.86+Q()*.2)*clamp(Math.pow(r/6.2,1.1),.34,1.12)*form.dens*(.35+.65*held)),top=near?1:.5,seed=Q(),side=Q()*tau,drift=lobes.map(()=>Q()*Q()*1.25-.34);
  const order=[];lobes.forEach((l,i)=>order.push([i,l[4]]));let pool=order.reduce((s,o)=>s+o[1],0),run=order.map(()=>Q());
  for(let j=0,k=0,made=0;made<count&&j<count*9;j++){
   k=j%lobes.length;run[k]+=lobes[k][4];if(run[k]<1)continue;run[k]-=1;made++;
   const [lx,ly,lz,ls]=lobes[k],[ux,uy,uz,len]=twigs[k][(j/lobes.length|0)%TW];
   const size=(near?1.74:2.15)*(.6+.4*r/6)*(.72+Q()*.5),u=Math.pow(Q(),.8)*len,yaw=(Q()-.5)*1.9,c=Math.cos(yaw),s=Math.sin(yaw);
   // Side shoots leave their twig at up to 55 degrees and sag a little.
   let ax=ux*c-uz*s+(Q()-.5)*.3,ay=uy*.8-.16+(Q()-.5)*.55,az=ux*s+uz*c+(Q()-.5)*.3;const al=1/Math.hypot(ax,ay,az);ax*=al;ay*=al;az*=al;
   const X=lx+ux*u+ax*size*.42,Z=lz+uz*u+az*size*.42;let Y=ly+uy*u+ay*size*.42;const floor=Math.max(own?1.5:2.5,clear*.84);if(Y-size*.45<floor)Y=floor+size*.45+Q()*.5;
   const ox=X-x-leanX*.6,oy=Y-cy,oz=Z-z-leanZ*.6,rel=Math.hypot(ox/r,oy/(tall*.52),oz/r),height=clamp((Y-clear)/tall),dy=clamp((Y-ly)/(r*.33),-1,1);
   // Shade from depth inside the crown and from the underside of each bough.
   const shade=mix(.44,1,step(.25,.92,rel))*mix(.78,1,step(-.8,.55,dy))*mix(.84,1.06,height)*(.86+Q()*.24);
   const sun=clamp(.12+.42*rel+.32*height+drift[k]+.17*Math.cos(Math.atan2(oz,ox)-side)+(Q()-.5)*.26);
   if(sun<.5)tint.copy(ramp[0]).lerp(ramp[1],sun*2);else tint.copy(ramp[1]).lerp(ramp[2],sun*2-1);
   card(F,X,Y,Z,ox/r*.6+(Q()-.5)*.9,.55+(Q()-.5)*.8,oz/r*.6+(Q()-.5)*.9,0,size,size,((made*.6180339887+seed)%1)*top,x,cy,z,tint.r*shade,tint.g*shade,tint.b*shade,(made*5+(made>>3))%3,ax,ay,az);
  }
 }
 for(const tree of forest)grow(tree);ghost=false;
 // Spruces. Boughs leave the stem in whorls, sag, then lift at the tip, and the
 // lowest rest on the grass. Every bough carries shoots along its whole length.
 function spruce(x,z,h,r,lit,dim,fine){
  const F=cell(x,z).leaf,cx=h*.38,rows=fine?Math.round(12+h*1.35):Math.round(6+h*.42),big=fine?1:2.5;let n=0;
  base(x,z,r);trunk(x,z,h*.0165,h*.95,0,0,1.3,.5);
  const put=(X,Y,Z,ax,ay,az,w,l,k,g)=>{tint.copy(dim).lerp(lit,clamp(k)).multiplyScalar(g);card(F,X,Math.max(.16,Y),Z,(Q()-.5)*.5,1,(Q()-.5)*.5,0,w,l,(n++*.618034)%1*(fine?1:.5),x,cx,z,tint.r,tint.g,tint.b,3+n%2,ax,ay,az)};
  for(let j=0;j<rows;j++){const f=j/rows,y=.42+f*(h-1),L=r*Math.pow(1-f,.86)+.22,arms=Math.max(4,Math.round((fine?13:8)-(fine?7:4)*f));
   for(let k=0;k<arms;k++){const a=k*tau/arms+j*2.1+(Q()-.5)*.35,l=L*(.78+Q()*.36),ca=Math.cos(a),sa=Math.sin(a),sag=mix(.34,-.45,f)+(Q()-.5)*.12,steps=fine?Math.max(3,Math.round(l/.3)):Math.max(1,Math.round(l/1.3));
    for(let i=0;i<steps;i++){const u=.2+.8*(i+.6)/steps,Y=y-l*sag*u+l*.17*u*u,slope=-sag+.34*u,side=(i%2?1:-1)*(i===steps-1?.12:.62+Q()*.3),cb=Math.cos(a+side),sb=Math.sin(a+side),len=(.5+.2*(1-f))*(.75+Q()*.5)*big;
     put(x+ca*l*u+cb*len*.2,Y,z+sa*l*u+sb*len*.2,cb,slope+.06,sb,len*.86,len,-.05+.95*u*u+(Q()-.5)*.35,mix(.42,1.05,u)*(.8+Q()*.3))}
   }}
  for(let j=0,m=fine?Math.round(h*r*8.5):26;j<m;j++){const f=Math.pow(Q(),1.35),y=.35+f*(h-2),q=r*Math.pow(1-f,.9)*.6*Math.sqrt(Q()),a=Q()*tau;put(x+Math.cos(a)*q,y,z+Math.sin(a)*q,Math.cos(a),-.2,Math.sin(a),fine?1.15:2.1,fine?1.35:2.4,0,.34)}
  put(x,h-.25,z,0,1,0,.5*Math.sqrt(big),.95*Math.sqrt(big),.9,1);
 }
 // Hemlock and its like: bare stem below, then single drooping boughs with
 // flat sprays and sky between them. low: height of the first bough.
 function hemlock(x,z,h,r,low,lit,dim){
  const c=cell(x,z),F=c.leaf,W=c.wood,cy=h*.5,lx=(Q()-.5)*.05*h,lz=(Q()-.5)*.05*h,N=Math.round((h-low)*6.4+10),open=Q()*tau,turn=Q()*tau;let n=0;pale=[.8,.8,.78];
  base(x,z,r);trunk(x,z,h*.0125,h*.97,lx,lz,turn,.5);
  const put=(X,Y,Z,ax,ay,az,w,l,k,g)=>{tint.copy(dim).lerp(lit,clamp(k)).multiplyScalar(g);card(F,X,Math.max(.16,Y),Z,(Q()-.5)*.7,1,(Q()-.5)*.7,0,w,l,(n++*.618034)%1,x,cy,z,tint.r,tint.g,tint.b,3+n%2,ax,ay,az)};
  for(let j=0;j<N;j++){
   const f=(j+Q()*.8)/N,y=low+(h-low-.3)*f,a=turn+j*golden+(Q()-.5)*.6,ca=Math.cos(a),sa=Math.sin(a),l=(r*Math.pow(1-f,.66)*Math.min(1,.6+2.4*f)+.2)*(.34+.86*Q())*(1+.24*Math.cos(a-open)+.22*Math.sin(y*1.15+turn*3)),rise=mix(.10,.55,f*f),sag=.30+.16*Q(),X=x+lx*y/h,Z=z+lz*y/h,light=Q()*.3;
   const arc=u=>y+l*(rise*u-sag*u*u);if(l>.7)limb(W,[X,y,Z],[X+ca*l*.75,arc(.75),Z+sa*l*.75],.010+.007*l,.2+.5*f,x,cy,z);
   for(let i=0,steps=Math.max(3,Math.round(l/.24));i<steps;i++){
    const u=.24+.76*(i+.5)/steps,side=(i%2?1:-1)*(i===steps-1?.1:.55+Q()*.45),cb=Math.cos(a+side),sb=Math.sin(a+side),len=(.58+.16*l*(1-u))*(.75+Q()*.5);
    put(X+ca*l*u+cb*len*.34,arc(u)-.05*Q(),Z+sa*l*u+sb*len*.34,cb,rise-2*sag*u-.1,sb,len*.95,len*1.15,.12+.6*u*u+light,mix(.62,1.05,u)*(.8+Q()*.3))}
  }
  put(x+lx,h-.2,z+lz,0,1,0,.5,.95,.9,1);
 }
 // The blue spruce beside the camera in References/Photos/main-wide.jpg. Its
 // bearing there and the dark crown in quad-overhead.jpg agree on the south
 // corner of the west lawn. Height and width are estimates. Its foliage is
 // solid to a visitor, as are the evergreens below.
 {const x=-29.4,z=68.6,h=8.6,r=2.15;land.solids?.push([x,z,r*.9]);trees.push([x,z,h,r]);spruce(x,z,h,r,new T.Color(0x9fbcc0),new T.Color(0x3c5c5c),true)}
 // Dark conifers among the estimated trees beyond the walk (quad-aerial.jpg).
 for(const {x,z,h,r,habit,gone} of forest)if(habit==='conifer'){const k=Q();ghost=!!gone;spruce(x,z,h,r,new T.Color(k<.3?0x7f9c98:0x5f7a48),new T.Color(k<.3?0x35504e:0x24382a),false)}
 // Narrow dark evergreens in the corners beside the Basilica tower, foliage to
 // the ground as in basilica-angle.jpg. The species (arborvitae) and heights
 // are estimates. A fourth stood in the middle of the west side walk.
 for(const [x,z,h,r] of [[-55.5,65.8,3.9,.72],[-70.35,66.3,3.4,.66],[-53.8,66,3.1,.62]]){
  const F=cell(x,z).leaf,lit=new T.Color(0x5d7a40),dim=new T.Color(0x22341d);land.solids?.push([x,z,r]);base(x,z,r);trees.push([x,z,h,r]);trunk(x,z,.07,h*.8,0,0,x,.3);
  for(let j=0;j<900;j++){
   const inner=j%6===0,f=(j+.5)/900,y=.12+f*(h-.3),a=j*golden+Q()*.5,q=r*Math.min(1,.72+f*1.6)*Math.pow(1-Math.pow(f,2.4),.75)*(inner?.45:.86+Q()*.16),ca=Math.cos(a),sa=Math.sin(a),k=inner?0:.2+Q()*.7,g=inner?.55:mix(.68,1.05,f)*(.8+Q()*.35),len=(inner?.5:.29)*(.75+Q()*.5);
   tint.copy(dim).lerp(lit,k).multiplyScalar(g);
   card(F,x+ca*q,y,z+sa*q,ca,.35,sa,0,len*.86,len,(j*.618034)%1,x,h*.42,z,tint.r,tint.g,tint.b,5+j%2,ca*.42+(Q()-.5)*.3,1,sa*.42+(Q()-.5)*.3);
  }
 }
 ghost=false;Q=random(4471);
 for(const t of again){t.near=t.x>-160;if(t.habit==='conifer'){const k=Q();hemlock(t.x,t.z,t.h,t.r,t.h<7?.25:t.h*(.12+.12*k),new T.Color(0x8aa04c).lerp(new T.Color(0x6f9060),k),new T.Color(0x3c5630))}else grow(t)}
 // One bent card, four triangles, so a spray is never a flat sheet.
 const quad=new T.BufferGeometry(),ups=n=>new T.Float32BufferAttribute(Array(n).fill([0,0,1]).flat(),3);
 quad.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,-.07,.5,-.5,.05,.5,.5,-.07,-.5,.5,.05,0,0,.12],3));quad.setAttribute('normal',ups(5));
 quad.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,.5,.5],2));quad.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);
 const pole=new T.CylinderGeometry(.76,1,1,5,1,true);
 // Trunk profile by height. The shader adds the root flare in metres.
 const bole=new T.CylinderGeometry(1,1,1,10,6,true),rows=[0,.012,.032,.075,.26,.6,1],girth=[1.12,1.08,1.05,1.01,.87,.54,.16];
 for(let i=0,p=bole.attributes.position;i<p.count;i++){const row=6-Math.floor(i/11);p.setXYZ(i,p.getX(i)*girth[row],rows[row],p.getZ(i)*girth[row])}
 const wind=scene.userData.canopyWind={value:0},leaves=canopyMaterial(sprays(),wind),limbReach={value:95};
 const bark=new T.MeshStandardMaterial({map:tex('bark',1,2.4),normalMap:tex('barkN',1,2.4),normalScale:new T.Vector2(.79,.79),color:0xa89888,roughness:.95});
 const stem=bark.clone();
 // Bark runs in world metres, so a limb made of pieces shows no joints.
 const grain=span=>`#include <uv_vertex>
   vec2 grain=vec2(uv.x*${span}.,(instanceMatrix[3].y+(${span>1?'position.y':'uv.y-.5'})*length(instanceMatrix[1].xyz))*.3);vMapUv=grain;vNormalMapUv=grain;`;
 bark.customProgramCacheKey=()=>'limbs';
 bark.onBeforeCompile=s=>{Object.assign(s.uniforms,{reach:lod.reach,share:lod.share,limbReach});s.vertexShader='attribute vec4 crown;attribute float pick;uniform float limbReach;\n'+lodGLSL+s.vertexShader
  .replace('#include <uv_vertex>',grain(1))
  // Limbs thin away with distance, inside crowns that already hide them.
  .replace('#include <begin_vertex>','float keep=min(1.,keepAt(crown.xyz)*1.5);vec3 transformed=position;transformed.xz*=(1.-.94*pick*clamp(position.y+.5,0.,1.))*growAt(keep,crown.w)*(1.-smoothstep(.62,1.,distance(cameraPosition,crown.xyz)/limbReach));')};
 stem.customProgramCacheKey=()=>'boles';
 const flare=`float y=position.y*instanceMatrix[1].y,turn=atan(position.z,position.x);
   float toe=crown.x*exp(-y*3.4)*(.62+.38*cos(5.*turn)+.22*sin(2.*turn+crown.y));`;
 const shape=s=>{s.vertexShader='attribute vec4 crown;\n'+s.vertexShader.replace('#include <uv_vertex>',grain(2)).replace('#include <beginnormal_vertex>',flare+'vec3 objectNormal=normalize(normal+vec3(0.,3.4*toe*crown.z,0.));').replace('#include <begin_vertex>',`vec3 transformed=position;transformed.xz*=1.+toe;`)
  .replace('#include <project_vertex>',`vec4 grown=instanceMatrix*vec4(transformed,1.);grown.xz+=.11*min(1.,y/3.)*vec2(sin(y*.55+crown.y),cos(y*.47+crown.y));
   vec4 mvPosition=viewMatrix*grown;gl_Position=projectionMatrix*mvPosition;`)
  .replace('#include <worldpos_vertex>','vec4 worldPosition=grown;')};
 stem.onBeforeCompile=shape;
 const batches=[];let woods;
 function build(geometry,material,list,name,boost,limit=null){
  if(!list.length)return;list.sort((a,b)=>a[0]-b[0]);
  const n=list.length,g=new T.BufferGeometry();for(const k of ['position','normal','uv'])g.setAttribute(k,geometry.attributes[k]);g.setIndex(geometry.index);
  const crown=new Float32Array(n*4),color=new Float32Array(n*3),ranks=new Float32Array(n),mesh=new T.InstancedMesh(g,material,n),M=mesh.instanceMatrix.array,box=new T.Box3(),v=new T.Vector3();
  for(let i=0;i<n;i++){const a=list[i],g=material===stem?grade(a[13],a[15]):grade(a[20],a[22]);a[14]+=g;if(material!==stem)a[21]+=g;for(let j=0;j<16;j++)M[i*16+j]=a[j+1];for(let j=0;j<3;j++){color[i*3+j]=a[17+j];crown[i*4+j]=a[20+j]}crown[i*4+3]=ranks[i]=a[0];box.expandByPoint(v.set(a[20],a[21],a[22]))}
  g.setAttribute('crown',new T.InstancedBufferAttribute(crown,4));if(material===leaves||list.some(a=>a[17]!==1))mesh.instanceColor=new T.InstancedBufferAttribute(color,3);if(material!==stem)g.setAttribute('pick',new T.InstancedBufferAttribute(new Float32Array(list.map(a=>a[23]||0)),1));
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true;mesh.computeBoundingSphere();mesh.boundingSphere.radius+=1;
  // Shadows are baked once per light. They always see the whole tree,
  // whatever share of it the camera happens to be drawing.
  let seen=n;mesh.onBeforeShadow=()=>{seen=mesh.count;mesh.count=n};mesh.onAfterShadow=()=>{mesh.count=seen};
  scene.add(mesh);batches.push({mesh,ranks,box,boost,limit,n});list.length=0;
 }
 for(const [key,c] of cells){
  build(quad,leaves,c.leaf,'Trees · canopy '+key,1);build(pole,bark,c.wood,'Trees · limbs '+key,1.5,limbReach);
 }
 for(const [key,list] of stands){build(bole,stem,list,'Trees · trunks '+key,1);batches.pop()}
 // trees.update keeps this scope alive. Let the source lists go: they were most
 // of the memory a phone had to hold and later sweep in mid-walk.
 cells.clear();stands.clear();
 // Call once per rendered frame, before renderer.render. quality is 1 on a
 // desktop and about .6 on a phone, where leaves give up a further 18%. Only draw counts change here. The matching
 // size change is continuous in the shader.
 trees.update=(eye,quality=1)=>{
  if(quality<1)quality*=.82;lod.share.value=quality;woods(eye);limbReach.value=quality<1?46:95;
  for(const b of batches){
   const d=b.box.distanceToPoint(eye);if(b.limit&&d>b.limit.value){b.mesh.count=0;b.mesh.visible=false;continue}b.mesh.visible=true;
   const keep=Math.min(1,quality*Math.min(1,lod.reach.value/Math.max(1,d))*b.boost)*spread;
   let lo=0,hi=b.n;while(lo<hi){const m=(lo+hi)>>1;if(b.ranks[m]<keep)lo=m+1;else hi=m}
   b.mesh.count=lo;
  }
 };
 // A bake needs every limb, including those too far away to draw.
 scene.onBeforeRender=renderer=>{if(renderer.shadowMap.needsUpdate)for(const b of batches)b.mesh.visible=true};
 function decals(name,geometry,material,items,receive){const m=new T.InstancedMesh(geometry,material,items.length);items.forEach((mx,i)=>m.setMatrixAt(i,mx));m.name=name;m.receiveShadow=receive;m.computeBoundingSphere();scene.add(m)}
 let sm=mapTexture(128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#120b05a8');g.addColorStop(.15,'#1e160847');g.addColorStop(.49,'#1615031a');g.addColorStop(1,'#22140500');c.fillStyle=g;c.fillRect(0,0,128,128)});
 for(let [x,z,w,h] of [[2,17.28,46,9],[-61,64,26,10],[-52,45,6,39],[-71,45,6,39],[2,24,19,9]])flat(casts,x,.027,z,w,h);
 decals('Trees · contact',new T.PlaneGeometry(),new T.MeshBasicMaterial({map:sm,transparent:true,depthWrite:false}),casts,false);
 decals('Trees · mulch',new T.CircleGeometry(1,12),ringMulch(),mulch,true);
 woods=treeline(scene,land);return trees;
}
