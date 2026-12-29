import {add,sub,dot,mul,mix,mean,clamp,len,unit,cross} from './math.mjs'

export const print={
  metresPerUnit:1.2,
  // [minU,minV,maxU,maxV], origin bottom left, +V up.
  islands:{front:[0,0,.5,.59],back:[.5,0,1,.59],left:[0,.59,.5,1],right:[.5,.59,1,1]}
}
function neighbours({p,faces}){
  const graph=p.map(()=>new Set())
  for(const f of faces)f.forEach(([i],k)=>{
    const j=f[(k+1)%f.length][0]
    graph[i].add(j)
    graph[j].add(i)
  })
  return graph
}

function arm(model,p){
  const side=p[0]<0?'.l':'.r',start=model.bind['upperarm'+side]
  const axis=sub(model.bind['forearm'+side],start),along=unit(axis)
  const delta=sub(p,start),t=dot(delta,along)
  return {side,start,t,along,length:len(axis),radial:sub(delta,mul(along,t))}
}
// Count edge loops from each turned-back cuff, across the armpit to the
// armhole. Stretch by ring, preserving both sides of the folded edge.
function sleeveRings(top,graph){
  const edges=new Map()
  for(const f of top.faces)f.forEach(([a],i)=>{
    const b=f[(i+1)%f.length][0]
    if(!edges.delete(b+','+a))edges.set(a+','+b,a)
  })
  const distance=new Map()
  const queue=[...edges.values()].filter(i=>Math.abs(top.p[i][0])>.2)
  for(const i of queue)distance.set(i,0)
  for(const i of queue)for(const j of graph[i])if(!distance.has(j)){
    distance.set(j,distance.get(i)+1)
    queue.push(j)
  }
  return distance
}
function tee(model,loose){
  const {male,parts:{top},bind,bones}=model
  const graph=neighbours(top),rings=sleeveRings(top,graph)
  const p=top.p.map((point,i)=>{
    const [x,y,z]=point
    const {t,radial}=arm(model,point)
    const upper=top.w[i].find(([j])=>bones[j].name.startsWith('upperarm'))?.[1]||0
    const shoulder=clamp((upper-.3)*2.2)*clamp((t+.05)/.08)
    const torso=clamp((bind.neck[1]-y-.04)/.11)
    const hem=clamp(1-(y-bind.hips[1])/.23)
    const outward=unit([x,0,z+(male?.015:0)])
    const amount=(loose?.016:.004)+.007*hem
    const offset=mul(outward,amount*torso)
    offset[1]=-hem*(loose?.042:.024)
    if(loose)offset[0]+=Math.sign(x)*clamp((.18-Math.abs(x))/.05)*clamp(Math.abs(x)/.135)**3*hem*.018
    const width=(male?.005:.009)+(loose?.016:0)
    return add(point,mix(offset,mul(unit(radial),width),shoulder))
  })
  // Relax transitions where torso and sleeve offsets meet.
  const smooth=p.map((v,i)=>{
    if(!graph[i].size||arm(model,top.p[i]).t<-.04)return v
    const around=mean([...graph[i]].map(j=>sub(p[j],top.p[j])))
    return add(top.p[i],mix(sub(v,top.p[i]),around,.32))
  })
  if(loose)for(const [i,ring] of rings){
    const depth=male?3:6
    if(ring>=depth)continue
    const {along,start,radial,length}=arm(model,top.p[i])
    const f=(Math.max(1,ring)-1)/(depth-1)
    const t=length-.039-(length-.154)*f-(ring===0?.003:0)
    const radius=(male?.077:.069)+(ring===0?-.005:0)
    const v=add(add(start,mul(along,t)),mul(unit(radial),radius))
    smooth[i]=mix(v,smooth[i],f*.16)
  }
  if(loose&&!male){
    const before=smooth.slice()
    for(const [i,ring] of rings)if(ring===6){
      smooth[i]=mix(before[i],mean([...graph[i]].map(j=>before[j])),.62)
    }
  }
  // Leave some drape between chest and waist.
  if(!male)for(let pass=0;pass<(loose?6:3);pass++){
    const prev=smooth.slice()
    for(const [i,ring] of rings){
      const [x,y,z]=prev[i]
      if(ring<7||z>-.02||y>1.36||y<1.01)continue
      const avg=mean([...graph[i]].map(j=>prev[j]))
      smooth[i]=mix(prev[i],avg,.46)
    }
  }
  return {...top,p:smooth}
}

// Cut the actual surface at a horizontal plane. Interpolate skinning on
// boundary edges so the cuff stays attached to the leg when it flexes.
function cut(mesh,level,sign){
  const {p,uv,w}=mesh,faces=[],cache=new Map()
  for(const f of mesh.faces){
    const out=[]
    f.forEach(([a,u],i)=>{
      const [b,v]=f[(i+1)%f.length],da=sign*(p[a][1]-level),db=sign*(p[b][1]-level)
      if(da>=0)out.push([a,u])
      if(da*db>=0)return
      const key=Math.min(a,b)+':'+Math.max(a,b),t=da/(da-db)
      if(!cache.has(key)){
        const weights=new Map()
        for(const [j,s] of [[a,1-t],[b,t]])for(const [k,f] of w[j])weights.set(k,(weights.get(k)||0)+s*f)
        w.push([...weights].sort((a,b)=>b[1]-a[1]).slice(0,4))
        cache.set(key,p.push(mix(p[a],p[b],t))-1)
      }
      out.push([cache.get(key),uv.push(mix(uv[u],uv[v],t))-1])
    })
    if(out.length>=3)faces.push(out)
  }
  mesh.faces=faces
}
function legwear(model,pants){
  const {parts:{body},bind}=model
  const knee=bind['calf.r'][1],waist=bind.hips[1]+.085
  const lo=pants?knee-.072:.066,hi=pants?waist:knee-.042
  const mesh={p:body.p.slice(),uv:body.uv.slice(),w:body.w.slice(),
    faces:body.faces.filter(f=>f.every(([i])=>Math.abs(body.p[i][0])<.34&&body.p[i][1]<waist+.12))}
  cut(mesh,lo,1)
  cut(mesh,hi,-1)
  const graph=neighbours(mesh)
  let p=mesh.p.slice()
  const ids=[...new Set(mesh.faces.flat().map(([i])=>i))]
  const normals=p.map(()=>[0,0,0])
  for(const f of mesh.faces){
    const [a,b,c]=f.map(([i])=>p[i])
    const n=cross(sub(b,a),sub(c,a))
    for(const [i] of f)normals[i]=add(normals[i],n)
  }
  for(const i of ids){
    if(!pants){
      const [x,y,z]=p[i]
      const center=bind[x<0?'foot.l':'foot.r']
      const tuck=clamp((.14-y)/.065)
      p[i]=[x+(center[0]-x)*.23*tuck,y,z+(center[2]-.008-z)*.29*tuck]
    }
    // A fitted knee band and sock must follow the same shin. Mapped
    // weights transition at different rates around the two cut loops.
    if(p[i][1]<knee && p[i][1]>knee-.14){
      const calf=model.bones.findIndex(b=>b.name==='calf.'+(p[i][0]>0?'r':'l'))
      const t=clamp((knee-p[i][1]-.013)/.053)
      const share=mesh.w[i].find(([j])=>j===calf)?.[1]||0
      const w=share+(1-share)*t
      mesh.w[i]=[[calf,w],[calf-1,1-w]]
    }
    if(!pants&&p[i][1]>hi-.022){
      // The ribbed top of the sock sits under the trouser cuff.
      const axis=bind[p[i][0]<0?'calf.l':'calf.r']
      const [x,y,z]=p[i]
      p[i]=mix(p[i],[axis[0],y,axis[2]+.022],.13*clamp((y-hi+.022)/.022))
    }
    const waistband=pants&&p[i][1]>hi-.03
    p[i]=add(p[i],mul(unit(normals[i]),pants?(waistband?.012:.01):.0037))
  }
  if(pants){
    // Low-pass surface relief at the seat, crotch and waistband. Preserve
    // the knee silhouette and the exact two open cut lines.
    for(let step=0;step<9;step++){
      const next=p.slice()
      for(const i of ids){
        const y=mesh.p[i][1],t=clamp((y-knee-.09)/.18)
        const q=mix(p[i],mean([...graph[i]].map(j=>p[j])),step<2?.38:.47*t)
        q[1]=y
        next[i]=q
      }
      p=next
    }
  }
  mesh.p=p
  return mesh
}
export function tailor(model){
  const {parts,bind,bones,male}=model
  // Mapped helper weights include shin influence on the sole. Transfer it
  // to the shoe's rigid heel, keeping toe flex across the ball.
  const shoes=parts.shoes
  shoes.w=shoes.w.map((weights,i)=>{
    const side=shoes.p[i][0]<0?'.l':'.r'
    const toe=bones.findIndex(b=>b.name==='toe'+side),foot=toe-1
    const influence=weights.find(([k])=>k===toe)?.[1]||0
    const factor=clamp((influence-.63)/.3)
    return [[foot,1-factor],[toe,factor]]
  })
  // Give the denim enough break over the shoe collar at toe-off.
  parts.jeans.p=parts.jeans.p.map(([x,y,z])=>[x,y-clamp((.21-y)/.1)*(male?.012:.026),z])
  parts.knickers=legwear(model,true)
  parts.socks=legwear(model,false)
  parts.jersey=tee(model,true)
  parts.top=tee(model,false)
  const {body}=parts
  body.faces=body.faces.filter(f=>f.some(([i])=>{
    const p=body.p[i],{t,radial}=arm(model,p)
    if(p[1]>bind.neck[1]-.084&&Math.abs(p[0])<.118)return true
    return Math.abs(p[0])>.19 && t>(male?.052:.094) && (len(radial)<.08||Math.abs(p[0])>.32)
  }))
  for(const i of new Set(body.faces.flat().map(([i])=>i))){
    const p=body.p[i]
    if(p[1]>bind.neck[1]-.13&&Math.abs(p[0])<.14){
      const inset=clamp((bind.neck[1]-.005-p[1])/.055)*.22
      body.p[i]=mix(p,[0,p[1],bind.neck[2]],inset)
    }else{
      const {start,along,t,radial}=arm(model,p)
      const medial=clamp(-Math.sign(p[0])*radial[0]/.02)
      const inset=clamp(((male?.154:.189)-t)/.078)*.15+
        (male?0:.12)*medial*clamp((.166-t)/.055)
      body.p[i]=add(add(start,mul(along,t)),mul(radial,1-inset))
    }
  }
  model.print={...print,hemY:bind.hips[1]-.08,sleeveV:.87}
}

// Project complete triangles, duplicating vertices where islands meet.
export function project(model,mesh,f){
  const center=mean(f.map(([i])=>mesh.p[i]))
  const {start,along,radial,t}=arm(model,center)
  const sleeve=Math.abs(center[0])>Math.abs(start[0])-.025&&t>-.04&&len(radial)<.104
  const front=center[2]<start[2],sign=center[0]<0?-1:1
  const {metresPerUnit:s,hemY,sleeveV}=model.print
  const up=mul(along,-1),outward=unit([up[1]*sign,-up[0]*sign,0])
  const right=cross(up,outward)
  // Park the underside at the outer margin of its sleeve island so a
  // decal never repeats through the armpit.
  const inner=dot(radial,outward)<0
  return f.map(([i])=>{
    const [x,y,z]=mesh.p[i]
    if(sleeve){
      const d=sub(mesh.p[i],start),u=dot(d,right)/s
      return [(sign<0?0:.5)+(inner?.105-u:.25+u),sleeveV+dot(d,up)/s]
    }
    return [front?.25-x/s:.75+x/s,(y-hemY)/s]
  })

}
