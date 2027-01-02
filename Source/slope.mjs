import * as T from 'three';
import {X,Z,at,cells,grade,normal,corner} from './terrain.mjs';
// Draws the ground of terrain.mjs. Level ground keeps its large flat pieces.
export function lawnGeometry(){
 const p=[],n=[],uv=[],ix=[],w=X.length;
 Z.forEach((z,j)=>X.forEach((x,i)=>{p.push(x,at(i,j),z);n.push(...normal(x,z));uv.push(x/2400+.5,.5-z/2400);
  if(i&&j){const d=j*w+i,a=d-w-1;ix.push(a,d,d-w,a,d-1,d)}}));
 const g=new T.BufferGeometry();for(const [k,a,s] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));
 g.setIndex(ix);return g;
}
// Cut paving along the same triangles as the lawn below it, so it lies on the
// slope at one even height. v holds x,y,z and lane four numbers per corner.
export function drape(v,lane){
 const V=[],L=[],N=[],out=p=>{V.push(p[0],p[1]+grade(p[0],p[2]),p[2]);L.push(p[3],p[4],p[5],p[6]);N.push(...normal(p[0],p[2]))};
 const clip=(p,a,b,c)=>{const o=[];p.forEach((q,i)=>{const r=p[(i+1)%p.length],s=a*q[0]+b*q[2]-c,t=a*r[0]+b*r[2]-c;if(s>=0)o.push(q);if(s*t<0){const k=s/(s-t);o.push(q.map((m,e)=>m+(r[e]-m)*k))}});return o};
 for(let i=0;i<v.length/3;i+=3){
  const x0=Math.min(v[3*i],v[3*i+3],v[3*i+6]);
  if(x0>=-80){for(let k=0;k<9;k++){V.push(v[3*i+k]);N.push(k%3===1?1:0)}for(let k=0;k<12;k++)L.push(lane[4*i+k]);continue}
  const t=[0,1,2].map(k=>[...v.slice(3*(i+k),3*(i+k)+3),...lane.slice(4*(i+k),4*(i+k)+4)]),x=t.map(p=>p[0]),z=t.map(p=>p[2]);
  const c=cells(Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z));if(!c){t.forEach(out);continue}
  for(let j=c[2];j<=c[3];j++){const row=clip(clip(t,0,1,Z[j]),0,-1,-Z[j+1]);if(row.length<3)continue;
   for(let k=c[0];k<=c[1];k++){const box=clip(clip(row,1,0,X[k]),-1,0,-X[k+1]);if(box.length<3)continue;
    const a=1/(X[k+1]-X[k]),b=1/(Z[j+1]-Z[j]),d=a*X[k]-b*Z[j];
    for(const s of [1,-1]){const q=clip(box,a*s,-b*s,d*s);for(let m=2;m<q.length;m++)for(const e of [q[0],q[m-1],q[m]])out(e)}}}
 }
 return [V,L,N];
}
// Close blades and leaves find the same ground on the graphics chip.
let map;export const slopeUniform=()=>{
 if(!map){const {x,z,step,w,h}=corner,d=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)d[j*w+i]=grade(x+i*step,z+j*step);
  map=new T.DataTexture(d,w,h,T.RedFormat,T.FloatType);map.needsUpdate=true}
 return {value:map};
};
export const slopeGLSL=`uniform highp sampler2D slopeMap;
float slopeAt(vec2 p){vec2 q=(p-vec2(${corner.x}.,${corner.z}.))/${corner.step};ivec2 i=ivec2(floor(q));if(i.x<0||i.y<0||i.x>${corner.w-2}||i.y>${corner.h-2})return 0.;
 vec2 f=fract(q);float a=texelFetch(slopeMap,i,0).r,d=texelFetch(slopeMap,i+1,0).r,b=texelFetch(slopeMap,i+(f.x>f.y?ivec2(1,0):ivec2(0,1)),0).r;
 return f.x>f.y?a+(b-a)*f.x+(d-b)*f.y:a+(b-a)*f.y+(d-b)*f.x;}
`;
// Lower instances to the ground under each of them.
export function sink(mesh){const m=mesh.instanceMatrix.array;for(let i=0;i<m.length;i+=16)m[i+13]+=grade(m[i+12],m[i+14]);return mesh}
