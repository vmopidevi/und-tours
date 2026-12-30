import {grade,flights,half,along} from './terrain.mjs';
// The open ground at the foot of the walk down to the Grotto. The two paths,
// where they meet, and the levels are measured. The outline of the paving,
// beds, benches, lamps and railings are estimates from public photographs.
const court=[[-135.3,-14.4],[-125.3,-25],[-121.6,-26.2],[-118.7,-24.6],[-117.3,-20.5],[-117.2,-9],[-118.6,-5.4],[-121,-3.6],[-123.6,-3.6]];
const beds=[[-130.2,-25.8,-.70,.72],[-131.9,-5.9,-.75,-.66]],L=5.4,W=1.7;
const rim=([x,z,u,v],grow=0,n=28)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI,p=Math.cos(a)*(L+grow),q=Math.sin(a)*(W+grow);return [x+u*p-v*q,z+v*p+u*q]});
export function forecourt({S,KIND,cover}){
 const lay=(kind,pts,y)=>{S.polygon(kind,pts,y);cover.hard(pts)};
 lay(KIND.flag,court);for(const b of beds)lay(KIND.mulch,rim(b),.045);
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
 // Fieldstones hold the edge of each bed.
 for(const b of beds)for(const [x,z] of rim(b,.12,30)){const s=.27+R()*.17;solids.push([x,z,s]);on(x,z,()=>put('rock',[0x8d8a83,0x9b9285,0x7f7f7e,0xa49b8f][R()*4|0],x,s*.42,z,s*1.1,s*(.75+R()*.3),s,R()*6.3))}
 // Seats face the rock. Their backs are to the lake.
 for(const [x,z,a] of [[-125.6,-20.9,.45],[-128,-18,.2],[-128,-10.6,-.2],[-125.6,-7.7,-.45]])on(x,z,()=>bench(x,z,Math.PI-a));
 for(const [x,z] of [[-119.2,-3.9],[-116.4,-30.6],[-137.6,-17.4]])on(x,z,()=>light(x,z));
}
