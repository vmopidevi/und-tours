// All dimensions in metres. Rings run counterclockwise when viewed from
// the positive end of the sweep. Split rings at hard edges, share the rest.
export const tau = Math.PI * 2
export const X = [1,0,0], Y = [0,1,0], Z = [0,0,1]
export const add = (p,d,s=1) => p.map((x,i)=>x+s*d[i])
export const sub = (a,b) => add(a,b,-1)
export const unit = a => { const length=Math.hypot(...a); return a.map(x=>x/length) }
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a]
export const ring = (count,f) => Array.from({length:count},(_,i)=>f(tau*i/count,i))

export function frame(origin,axis,u) {
  const w = unit(axis)
  const v = unit(cross(w,u || (Math.abs(w[0])>.9 ? Y : X)))
  const h = cross(v,w)
  return (x,y,z) => add(add(add(origin,h,x),v,y),w,z)
}

// Rectangular profile with circular corners, centered in the xy plane.
export function rounded(width,height,r,n=4) {
  const a=width/2-r, b=height/2-r, points=[]
  for(let k=0;k<4;k++) for(let j=0;j<=n;j++) {
    const t=(k+j/n)*tau/4
    points.push([(k===0||k===3?a:-a)+r*Math.cos(t),(k<2?b:-b)+r*Math.sin(t)])
  }
  return points
}

export function workshop(T) {
  const root = new T.Group(), anchors={}, wheels=[]
  const group = (parent,p=[0,0,0],axis=Y,name='')=>{
    const node=new T.Group()
    node.name=name
    node.position.fromArray(p)
    node.quaternion.setFromUnitVectors(new T.Vector3(...Y),new T.Vector3(...unit(axis)))
    parent.add(node)
    return node
  }
  const body=group(root,undefined,Y,'body')
  const anchor=(name,parent,p,axis)=>anchors[name]=group(parent,p,axis,name)
  const batches=[], geometries=[], materials=new Map()
  function batch(parent,name,roughness=.65,metalness=.04,options={}) {
    if(!materials.has(name)) {
      materials.set(name,new T.MeshStandardMaterial({name,roughness,metalness,vertexColors:true,...options}))
    }
    const mesh=new T.Mesh(new T.BufferGeometry(),materials.get(name))
    geometries.push(mesh.geometry)
    mesh.name=name
    mesh.receiveShadow=!options.transparent
    parent.add(mesh)
    const p=[],n=[],c=[],index=[],tint=new T.Color()
    function vertex(pos,normal) {
      p.push(...pos)
      n.push(...normal)
      c.push(tint.r,tint.g,tint.b)
    }
    function cap(row,reverse) {
      const start=p.length/3
      const e=unit(sub(row[1],row[0]))
      // Signed area works even if the first vertex is concave.
      const normal=unit(row.reduce((sum,a,i)=>add(sum,cross(a,row[(i+1)%row.length])),[0,0,0]))
      const v=cross(normal,e)
      const uAxis=new T.Vector3(...e), vAxis=new T.Vector3(...v)
      const points=row.map(point=>{
        vertex(point,reverse?normal.map(x=>-x):normal)
        const d=new T.Vector3(...sub(point,row[0]))
        return new T.Vector2(d.dot(uAxis),d.dot(vAxis))
      })
      for(const [a,b,d] of T.ShapeUtils.triangulateShape(points,[]))
        index.push(start+a,start+(reverse?d:b),start+(reverse?b:d))
    }
    function skin(color,rows,caps=false,creases=[],loop=false) {
      tint.set(color)
      const m=rows[0].length
      let last
      for(let k=0;k<rows.length+(loop?1:0);k++) {
        const j=k%rows.length, row=rows[j]
        const before=rows[j-1] || (loop?rows.at(-1):null)
        const after=rows[j+1] || (loop?rows[0]:null)
        function section(prev,next) {
          const base=p.length/3
          for(let i=0;i<m;i++) {
            const point=row[i]
            const tangent=add(unit(sub(row[(i+1)%m],point)),unit(sub(point,row[(i+m-1)%m])))
            const along=add(prev?unit(sub(point,prev[i])):[0,0,0],next?unit(sub(next[i],point)):[0,0,0])
            vertex(point,unit(cross(tangent,along)))
          }
          return base
        }
        const hard=creases.includes(j)
        const base=section(before,hard&&k?null:after)
        if(k) for(let i=0;i<m;i++) {
          const f=(i+1)%m
          index.push(last+i,last+f,base+i,last+f,base+f,base+i)
        }
        last=hard&&k&&after?section(null,after):base
      }
      if(caps) {cap(rows[0],true);cap(rows.at(-1),false)}
    }
    function pane(color,row) {
      tint.set(color)
      cap(row,false)
    }
    function turn(color,center,axis,profile,count=16,caps=true,loop=false) {
      const place=frame(center,axis)
      const rows=profile.map(([s,r])=>ring(count,t=>place(r*Math.cos(t),r*Math.sin(t),s)))
      skin(color,rows,caps,profile.flatMap((p,i)=>p[2]?[i]:[]),loop)
    }
    function rod(color,a,b,r,count=10,endRadius=r) {
      const d=sub(b,a)
      turn(color,a,d,[[0,r],[Math.hypot(...d),endRadius]],count)
    }
    function tube(color,points,r,steps=12,count=7,closed=false) {
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
      const {normals,binormals}=path.computeFrenetFrames(steps,closed)
      const rows=path.getSpacedPoints(steps).map((p,i)=>ring(count,t=>
        p.clone().addScaledVector(normals[i],r*Math.cos(t)).addScaledVector(binormals[i],r*Math.sin(t)).toArray()))
      if(closed) rows.pop()
      skin(color,rows,!closed,[],closed)
    }
    function pad(color,center,size,r,b=0,axis=Z,n=3,u) {
      const [w,h,d]=size, place=frame(center,axis,u)
      const layers=b? [[-d/2,b],[-d/2+.3*b,.3*b],[-d/2+b,0],[d/2-b,0],[d/2-.3*b,.3*b],[d/2,b]] :
        [[-d/2,0],[d/2,0]]
      skin(color,layers.map(([z,s])=>rounded(w-2*s,h-2*s,r-s,n).map(([x,y])=>place(x,y,z))),true)
    }
    batches.push(()=>{
      for(const [key,array] of [['position',p],['normal',n],['color',c]])
        mesh.geometry.setAttribute(key,new T.Float32BufferAttribute(array,3))
      mesh.geometry.setIndex(index)
    })
    return {skin,turn,rod,tube,pad,pane,mesh}
  }
  // The fork/handwheel turns about steer.axis under body, by road angle ×
  // ratio. Root-level wheels steer independently (cart +Y, scooter rake),
  // then roll about local X. Only the body takes suspension pitch and roll.
  function finish(node,axis,ratio) {
    batches.forEach(end=>end())
    batches.length=0
    function lights(on) {
      for(const mesh of [...lights.head,...lights.tail]) mesh.material.emissiveIntensity=on?1:0
    }
    for(const key of ['head','tail']) lights[key]=[]
    root.traverse(m=>{if(m.isMesh && (m.name==='head'||m.name==='tail')) lights[m.name].push(m)})
    lights(false)
    function dispose() {
      root.removeFromParent()
      geometries.forEach(g=>g.dispose())
      materials.forEach(m=>m.dispose())
    }
    return {root,wheels,body,steer:{node,axis:new T.Vector3(...unit(axis)),ratio},anchors,lights,dispose}
  }
  return {root,body,anchor,wheels,batch,group,finish}
}

// Revolved sidewall and two staggered rows of swept tread blocks.
// The tyre's central land fixes the rolling radius, even between blocks.
export function tyre(m,r,w,bead,n,blocks) {
  const half=w/2
  const side=[[.22,r-.0018],[.64,r-.005],[.9,r-.017],[1,(r+bead)*.5],[.92,bead]]
  const profile=[...side.slice().reverse().map(([x,y])=>[-half*x,y]),[0,r],...side.map(([x,y])=>[half*x,y])]
  m.turn(0x292a2c,[0,0,0],X,profile,n,false)
  for(const sign of [-1,1]) for(let i=0;i<blocks;i++) {
    const start=tau*(i+(sign+1)*.17)/blocks
    const rows=[[.09,r],[.58,r-.002],[.9,r-.012]].map(([f,h])=>
      [[-.3,-.009],[.3,-.009],[.27,0],[-.27,0]].map(([a,d])=>{
        const t=start+(a+.45*f)*tau/blocks
        return [sign*f*half,(h+d)*Math.cos(t),(h+d)*Math.sin(t)]
      }))
    if(sign>0) rows.reverse()
    m.skin(0x353537,rows,true)
  }
}
