// Quaternius Universal Animation Library 1 Standard (CC0). Sample the
// original glTF nodes in world space before reducing or changing bind pose.
import {add,sub,mul,unit,dot,mix,rotate,product,inverse,axis,nlerp,frame,fromTo,forward,clamp,I,O} from './math.mjs'

const sources={idle:'Idle_Loop',walk:'Walk_Loop',jog:'Jog_Fwd_Loop',drive:'Driving_Loop',sit:'Sitting_Idle_Loop'}
export function library(file){
  const size=file.readUInt32LE(12)
  const {nodes,accessors,bufferViews,animations}=JSON.parse(file.toString('utf8',20,20+size))
  function accessor(index){
    const a=accessors[index],v=bufferViews[a.bufferView]
    if(a.componentType!==5126||v.byteStride) throw Error('Expected packed glTF float vectors')
    return new Float32Array(file.buffer,file.byteOffset+28+size+(v.byteOffset||0)+(a.byteOffset||0),
      a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
  }
  function pose(channels=[],time=0){
    const locals=nodes.map(n=>({...n}))
    for(const {target:{node,path},times,values} of channels){
      if(path==='scale') continue
      let i=0
      while(i<times.length-2 && times[i+1]<time)i++
      const n=values.length/times.length
      const a=Array.from(values.subarray(n*i,n*(i+1)))
      if(times.length===1) locals[node][path]=a
      else locals[node][path]=(n===4?nlerp:mix)(a,Array.from(values.subarray(n*(i+1),n*(i+2))),clamp((time-times[i])/(times[i+1]-times[i])))
    }
    const world={}
    function visit(i,p,q){
      const {name,translation=O,rotation=I,children=[]}=locals[i]
      const origin=add(p,rotate(q,translation)), orientation=unit(product(q,rotation))
      world[name]={p:forward(origin),q:[...forward(orientation),orientation[3]]}
      for(const j of children)visit(j,origin,orientation)
    }
    visit(nodes.findIndex(n=>n.name==='Armature'),O,I)
    return world
  }
  const clips={}
  for(const [key,name] of Object.entries(sources)){
    const {channels,samplers}=animations.find(a=>a.name===name)
    const tracks=channels.map(({target,sampler})=>{
      const {input,output,interpolation}=samplers[sampler]
      if(interpolation && interpolation!=='LINEAR')throw Error(interpolation)
      return {target,times:accessor(input),values:accessor(output)}
    })
    clips[key]={duration:Math.max(...tracks.map(t=>t.times.at(-1))),pose:t=>pose(tracks,t)}
  }
  return {rest:pose(),clips}
}

// Each reduced joint is identity at bind. Use the source world delta times
// an alignment of the two rest frames. Use the palm plane for roll at the
// wrist and distribute pronation along the two forearm segments.
function retarget(model,rest,pose,name){
  const {bones,bind}=model, world={}, origin={},local=[]
  const delta=k=>{
    const q=product(pose[k].q,inverse(rest[k].q))
    if(name!=='jog')return q
    // UAL's forward jog has a sprinter's stride. Retain the period, reduce
    // leg excursion and torso lean for a recreational pace.
    const t=/^(thigh|calf|foot|ball)/.test(k)?.77:/^(pelvis|spine|neck|Head)/.test(k)?.65:1
    return nlerp(I,q,t)
  }
  const direction=(a,b)=>sub(rest[b].p,rest[a].p)
  const seated=name==='drive'||name==='sit'
  const root=sub(pose.pelvis.p,rest.pelvis.p)
  const hips=mul([root[0],0,seated?0:root[2]],bind.hips[1]/rest.pelvis.p[1])
  const set=(k,q)=>world[k]=unit(q)
  for(const [i,key] of ['pelvis','spine_01','spine_02','spine_03','neck_01','Head'].entries())
    set(bones[i].name,delta(key))
  const pitch=axis([1,0,0],name==='drive'?-.155:name==='sit'?.045:.18)
  set('head',product(pitch,world.head))
  set('neck',product(nlerp(I,pitch,.48),world.neck))
  for(const side of ['l','r']){
    const sign=side==='l'?-1:1
    const b=k=>k+'.'+side, s=k=>k+'_'+side
    const dst=(a,c)=>sub(bind[b(c)],bind[b(a)])
    const src=(a,c)=>direction(s(a),s(c))
    const align=(a,c,A,C)=>product(delta(s(A)),fromTo(dst(a,c),src(A,C)))
    set(b('thigh'),align('thigh','calf','thigh','calf'))
    set(b('calf'),align('calf','foot','calf','foot'))
    set(b('foot'),delta(s('foot')))
    set(b('toe'),delta(s('ball')))
    set(b('clavicle'),nlerp(world.spine3,delta(s('clavicle')),.55))
    if(name==='idle'){
      for(const part of ['calf','thigh'])
        set(b(part),product(axis([0,0,1],-.065*sign),world[b(part)]))
    }
    const forward=[0,0,-1]
    let upper=product(delta(s('upperarm')),frame(dst('upperarm','forearm'),forward,src('upperarm','lowerarm'),forward))
    const arm=src('lowerarm','hand'),lower=dst('forearm','hand')
    const palm=src('pinky_01','index_01'),fingers=src('hand','middle_01')
    let base=product(delta(s('lowerarm')),frame(lower,bind[b('palm')],arm,palm))
    let hand=product(delta(s('hand')),frame(dst('hand','fingersA'),bind[b('palm')],fingers,palm))
    // Keep the palms just above the lap on the shorter MH torso.
    if(name==='sit'){
      base=product(axis([1,0,0],model.male?.415:.202),base)
      hand=product(axis([1,0,0],model.male?.14:.055),hand)
    }
    if(name==='idle'){
      upper=product(axis([0,0,1],(model.male?-.052:-.003)*sign),upper)
      base=product(axis([0,0,1],(model.male?-.03:.035)*sign),base)
      hand=product(axis([1,0,0],-.28),hand)
    }
    if(name==='jog'){
      // Reduce lateral flare at the trailing elbow and wrist.
      const u=rotate(upper,dst('upperarm','forearm')),l=rotate(base,lower)
      const du=fromTo(u,[u[0]*.65,u[1]-.045,u[2]*.84])
      const dl=fromTo(l,[l[0]*.56,l[1]*.72,l[2]-.05])
      upper=product(du,upper)
      base=product(dl,base)
      hand=product(dl,hand)
    }
    const end=product(fromTo(rotate(hand,lower),rotate(base,lower)),hand)
    set(b('upperarm'),upper)
    set(b('forearm'),nlerp(base,end,.18))
    set(b('twist'),nlerp(base,end,.74))
    set(b('hand'),hand)
    for(const [part,source] of [['fingers','middle'],['thumb','thumb']]){
      let parent='hand',q=hand
      for(const [segment,num] of [['A','01'],['B','02']]){
        const key=source+'_'+num
        const curl=product(delta(s(key)),inverse(delta(s(parent))))
        q=product(nlerp(I,curl,part==='thumb'?.45:name==='drive'?.9:name==='jog'?.72:name==='sit'?.21:.24),q)
        set(b(part+segment),q)
        parent=key
      }
    }
  }
  for(const {name:k,parent,position} of bones){
    origin[k]=parent?add(origin[parent],rotate(world[parent],position)):add(position,hips)
    local.push(parent?product(inverse(world[parent]),world[k]):world[k])
  }
  return {hips,local,world,origin}
}

function feet(model,frame){
  const {bind,bones,parts:{shoes}}=model
  const {origin,world}=frame
  const soles=[[],[]]
  for(let i=0;i<1306;i++){
    const p=shoes.p[i],w=shoes.w[i]
    const d=w.map(([j,v])=>{
      const {name}=bones[j]
      return mul(add(origin[name],rotate(world[name],sub(p,bind[name]))),v)
    }).reduce(add)
    soles[Number(p[0]>0)].push(d)
  }
  return soles
}
export function motion(model,library){
  const result={}
  for(const [name,clip] of Object.entries(library.clips)){
    const {duration}=clip
    const count=Math.round(duration*({idle:12,walk:24,jog:30,drive:12,sit:12}[name]))
    const frames=[],soles=[]
    for(let i=0;i<count;i++){
      // Lengthen ground contact and shorten flight on the very fast
      // UAL stride without changing its period or introducing a seam.
      const phase=i/count
      const time=name==='jog'?phase-.37*Math.sin(4*Math.PI*phase-1.35)/(4*Math.PI):phase
      const source=clip.pose(time*duration)
      const frame=retarget(model,library.rest,source,name)
      const shoe=feet(model,frame)
      const min=Math.min(...shoe.flat().map(p=>p[1]))
      const clearance=Math.min(...['l','r'].flatMap(k=>['ball_leaf_','ball_'].map(prefix=>source[prefix+k].p[1])))
      frame.hips[1]=.002-min+(name==='jog'?Math.max(0,clearance-.02)*.32:0)
      // Keep xyzw signs continuous, including across source key flips.
      const reference=frames.at(-1)||result.idle?.frames[0]
      if(reference)frame.local=frame.local.map((q,j)=>dot(reference.local[j],q)<0?mul(q,-1):q)
      frames.push(frame)
      soles.push(shoe)
    }
    let speed=0
    if(name==='walk'||name==='jog'){
      const velocities=[]
      for(let i=0;i<count;i++)for(let side=0;side<2;side++){
        const shoe=soles[i][side],next=soles[(i+1)%count][side]
        const contacts=shoe.flatMap((p,j)=>p[1]+frames[i].hips[1]<.014&&next[j][1]+frames[(i+1)%count].hips[1]<.014?
          [(next[j][2]-p[2])*count/duration]:[])
        if(contacts.length)velocities.push(contacts.reduce((a,b)=>a+b)/contacts.length)
      }
      speed=velocities.sort((a,b)=>a-b)[Math.floor(velocities.length/2)]
    }
    result[name]={duration,speed,frames}
  }
  return result
}
