import {grade,flights,half,along} from './terrain.mjs';
// The open ground at the foot of the walk down to the Grotto. The two paths,
// where they meet, and the levels are measured. The outline of the paving,
// beds, benches, lamps and railings are estimates from public photographs.
const court=[[-135.3,-14.4],[-125.3,-25],[-121.6,-26.2],[-118.7,-24.6],[-117.3,-20.5],[-117.2,-9],[-118.6,-5.4],[-121,-3.6],[-123.6,-3.6]];
const beds=[[-129.67,-23.24,-.686,.7275],[-131.05,-7.85,-.735,-.678]],L=4.5,W=1.7;
const rim=([x,z,u,v],grow=0,n=28)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI,p=Math.cos(a)*(L+grow),q=Math.sin(a)*(W+grow);return [x+u*p-v*q,z+v*p+u*q]});
export function forecourt({S,KIND,cover}){
 const lay=(kind,pts,y)=>{S.polygon(kind,pts,y);cover.hard(pts)};
 lay(KIND.flag,court);for(const b of beds)lay(KIND.mulch,rim(b),.045);
}
// Fieldstones hold the edge of each bed, and one great pinkish one lies in it.
export function edging(random){
 const R=random(8112),out=beds.flatMap(b=>rim(b,.1,36).map(([x,z])=>[x+(R()-.5)*.1,z+(R()-.5)*.1,.22+R()*.15,R()]));
 out.push([beds[0][0]+.9,beds[0][1]+1,.72,1.5]);return out;
}
export function walkProps(put,solids,{light,bench},random){
 const stone=0xa79f92,iron=0x26231f,R=random(8111),on=(x,z,f)=>{put.base=grade(x,z);f();put.base=0};
 for(const f of flights){
  const n=f.count,rise=(f.yb-f.ya)/n,dx=(f.b[0]-f.a[0])/f.run,dz=(f.b[1]-f.a[1])/f.run,yaw=Math.atan2(-dz,dx),tilt=Math.atan2(f.yb-f.ya,f.run);
  const spot=(d,s)=>[f.a[0]+dx*d-dz*s,f.a[1]+dz*d+dx*s];
  for(let i=0;i<n;i++){const [x,z]=spot((i+.5)*f.run/n,0);put.base=f.ya+i*rise;put('box',i%2?stone:0xada597,x,rise+.022-.3,z,f.run/n+.035,.6,2*half,yaw);}
  put.base=0;
  for(const s of [-half,half]){
   const long=Math.hypot(f.run,f.yb-f.ya),[x,z]=spot(f.run/2,s),y=(f.ya+f.yb)/2;put.base=y;
   for(const [h,t] of [[.93,.048],[.5,.026]])put('box',iron,x,h,z,long+.3,t,t,yaw,tilt);
   for(let i=0;i<=5;i++){const [u,v]=spot(f.run*i/5,s);put.base=f.ya+(f.yb-f.ya)*i/5;put('box',iron,u,.42,v,.045,1.04,.045,yaw)}
   put.base=0;
  }
 }
 for(const [x,z,s] of edging(random))solids.push([x,z,s*.95]);
 // Seats face the rock. Their backs are to the lake.
 for(const [x,z,a] of [[-126.6,-21.4,.45],[-129,-18,.2],[-129,-10.8,-.2],[-126.8,-7.4,-.45]])on(x,z,()=>bench(x,z,Math.PI-a));
 for(const [x,z] of [[-117,-3.1],[-116.4,-30.6],[-137.6,-17.4]])on(x,z,()=>light(x,z));
}
// Pink bedding in the two beds, as in one October photograph, and the thicket
// that hides the bank beside the platform and the steps. Places and sizes are
// estimates, and the kinds of plant are not known.
export function grottoPlants(plants,solids,random){
 const R=random(6607),pink=[0xd4568c,0xc23f7c,0xe27aa6,0xb8356a];
 for(const [x,z,u,v] of beds){
  const at=(a,k)=>{const p=Math.cos(a)*(L-.1)*k,q=Math.sin(a)*(W-.1)*k;return [x+u*p-v*q,z+v*p+u*q]};
  for(let i=0;i<530;i++){
   const a=i*2.399963,k=Math.sqrt(.30+.66*((i*.7548777)%1)),[X,Z]=at(a,k),n=.5+.3*Math.sin(X*2.3+Z)+.2*Math.sin(Z*3.7-X),y=.13+.20*n+R()*.07;
   plants.low(X,y,Z,.30+.1*R(),'mumleaf',R()<.2?0x6f5a38:0x5d7a38,.8,.7+.4*n);
   if(R()<.55+.4*n)for(const d of [0,.09])plants.bloom(X+(R()-.5)*.2,y+.10+d*R(),Z+(R()-.5)*.2,.16+R()*.12,'umbel',pink[(n*3+R())|0],null,.8,.8+.4*n);
  }
  for(let i=0;i<70;i++){const [X,Z]=at(i*2.4,Math.sqrt(R())*.5);plants.low(X,.16,Z,.42,'feather',0x7f9a45,.9,.9)}
 }
 for(const [x,z,r,h,hue=0x617c38] of [[-114.5,-2.5,1.1,1.7],[-113.1,-1,1.3,2.1,0x718a3e],[-112.5,-3.9,1.2,1.9],[-111.2,-2.5,1.4,2.4,0x56703a],[-114.2,-6.2,.9,1.2,0x7b8f40],[-111.8,-7.4,1,1.5],[-119.3,5.4,1.1,1.7],[-107.2,9.7,1.2,2],[-112.2,.9,1.2,2,0x56703a],[-115.2,-21.9,.9,1.1,0x718a3e],[-114.9,-27.2,1.1,1.6],[-112.7,-20.3,1,1.7,0x6c8a3c],[-110.6,-20.2,1.2,2.3,0x56703a]])
  if(plants.shrub(x,z,r,h,{hue,size:.46}))solids.push([x,z,r*.9]);
}
