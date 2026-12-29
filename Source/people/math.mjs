// Offline build math. Right-handed, vectors xyz, unit quaternions xyzw.
export const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i])
export const mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
export const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
export const len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1))
export const clamp=t=>Math.max(0,Math.min(1,t)), mix=(a,b,t)=>add(a,mul(sub(b,a),t))
export const mean=ps=>mul(ps.reduce(add),1/ps.length)
export const inverse=([x,y,z,w])=>[-x,-y,-z,w]
export const product=([a,b,c,d],[x,y,z,w])=>[d*x+a*w+b*z-c*y,d*y+b*w+c*x-a*z,d*z+c*w+a*y-b*x,d*w-a*x-b*y-c*z]
export const rotate=(q,v)=>add(v,mul(cross(q,add(cross(q,v),mul(v,q[3]))),2))
export const fromTo=(a,b)=>unit([...cross(unit(a),unit(b)),1+dot(unit(a),unit(b))])
export const axis=(v,r)=>[...mul(unit(v),Math.sin(r/2)),Math.cos(r/2)]
export const nlerp=(a,b,t)=>unit(mix(a,dot(a,b)<0?mul(b,-1):b,t))
export function frame(a,b,c,d) {
  const q=fromTo(a,c), n=unit(c), u=cross(n,rotate(q,b)), v=cross(n,d)
  return product(axis(n,Math.atan2(dot(n,cross(u,v)),dot(u,v))),q)
}
export const forward=([x,y,z])=>[-x,y,-z]
export const I=[0,0,0,1], O=[0,0,0]
export const bounds=points=>points[0].map((_,i)=>{
  const values=points.map(p=>p[i])
  return [Math.min(...values),Math.max(...values)]
})
