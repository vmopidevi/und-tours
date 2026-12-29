import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {decode,assemble} from './people/person-data.mjs'

const vec=(p,i=0)=>new T.Vector3().fromArray(p,i*3)
const vertices=(mesh)=>Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>mesh.getVertexPosition(i,new T.Vector3()))
function apply(rig,data,key,t,out){
  rig.clips[key].sample(t,out)
  rig.bones.hips.position.fromArray(data.bones[0].position).add(vec(out.hips))
  data.bones.forEach(({name},i)=>rig.bones[name].quaternion.fromArray(out.quaternions,i*4))
  rig.root.updateMatrixWorld(true)
}

// Classify coverage in bind space. The only remaining skin under garments
// is the overlap around the neckline and above each sleeve opening.
function overlap(data,rig,key){
  const {position,count}=data.parts.body
  const bind=name=>rig.bones[name].getWorldPosition(new T.Vector3())
  const neck=bind('neck'),ids=[]
  for(let i=0;i<count;i++){
    const p=vec(position,i)
    if(Math.abs(p.x)<.145){
      if(p.y<neck.y-.016+.34*(p.z-neck.z))ids.push(i)
    }else{
      const side=p.x<0?'.l':'.r',a=bind('upperarm'+side),b=bind('forearm'+side)
      const t=p.clone().sub(a).dot(b.sub(a).normalize())
      const edge=key==='jersey'?(data.sex==='man'?.205:.19):(data.sex==='man'?.078:.124)
      if(t<edge)ids.push(i)
    }
  }
  assert(ids.length>40)
  return ids
}
function openings(part){
  // Weld by position across UV splits and close each open ring with a fan.
  const weld=new Map(),edges=new Map()
  const ids=Array.from({length:part.count},(_,i)=>{
    const key=part.position.subarray(3*i,3*i+3).join(',')
    if(!weld.has(key))weld.set(key,i)
    return weld.get(key)
  })
  for(let i=0;i<part.index.length;i+=3)for(let j=0;j<3;j++){
    const a=ids[part.index[i+j]],b=ids[part.index[i+(j+1)%3]]
    if(!edges.delete(b+','+a))edges.set(a+','+b,[a,b])
  }
  const next=new Map(edges.values()),loops=[]
  while(next.size){
    const ids=[]
    let i=next.keys().next().value
    while(next.has(i)){
      ids.push(i)
      const j=next.get(i)
      next.delete(i)
      i=j
    }
    assert.equal(i,ids[0])
    loops.push(ids)
  }
  assert.equal(loops.length,part.print?4:3)
  return loops
}
function shell(part,vertices,loops=[]){
  const surface=[]
  for(let i=0;i<part.index.length;i+=3){
    const [a,b,c]=part.index.subarray(i,i+3)
    const tri=new T.Triangle(vertices[a],vertices[b],vertices[c])
    if(tri.getArea()<1e-10)continue
    surface.push({tri,box:new T.Box3().setFromPoints([tri.a,tri.b,tri.c])})
  }
  for(const ids of loops){
    const center=ids.reduce((v,i)=>v.add(vertices[i]),new T.Vector3()).divideScalar(ids.length)
    for(let j=0;j<ids.length;j++){
      const a=vertices[ids[(j+1)%ids.length]],b=vertices[ids[j]],tri=new T.Triangle(a,b,center)
      surface.push({tri,box:new T.Box3().setFromPoints([a,b,center])})
    }
  }
  return surface
}
function inside(p,surface){
  const ray=new T.Ray(p,new T.Vector3(.2841,.1487,.9471).normalize())
  const q=new T.Vector3()
  let winding=0
  for(const {tri,box} of surface){
    if(ray.intersectsBox(box)&&ray.intersectTriangle(tri.a,tri.b,tri.c,false,q))
      winding+=Math.sign(tri.getNormal(q).dot(ray.direction))
  }
  return winding>0
}
function distance(p,surface){
  let min=Infinity
  const q=new T.Vector3()
  for(const {tri,box} of surface){
    if(box.distanceToPoint(p)>=min)continue
    tri.closestPointToPoint(p,q)
    const d=q.distanceTo(p)
    min=Math.min(min,d)
  }
  return min
}

function verifyPrint(data,part,rig){
  const {islands,metresPerUnit:s,hemY,sleeveV}=data.print
  const panels=Object.values(islands),seen=new Set()
  const bone=name=>rig.bones[name].getWorldPosition(new T.Vector3())
  const near=(a,b)=>Math.abs(a-b)<.00025
  const island=[]
  for(let i=0;i<part.count;i++){
    const u=part.print[2*i],v=part.print[2*i+1],p=vec(part.position,i)
    const k=panels.findIndex(([x,y,r,t])=>u>=x&&u<=r&&v>=y&&v<=t)
    assert(k>=0,'print outside atlas')
    island.push(k)
    seen.add(k)
    const cx=k%2?.75:.25
    if(k<2){
      assert(near((u-cx)*s,p.x*(k?1:-1))&&near(v*s,p.y-hemY),'panel orientation')
    }else{
      const sign=k===2?-1:1,side=k===2?'.l':'.r'
      assert(p.x*sign>0)
      const shoulder=bone('upperarm'+side),up=shoulder.clone().sub(bone('forearm'+side)).normalize()
      const outside=new T.Vector3(sign*up.y,-sign*up.x,0).normalize()
      const right=new T.Vector3().crossVectors(up,outside),d=p.sub(shoulder)
      assert(near((v-sleeveV)*s,d.dot(up)),'sleeve height')
      const du=d.dot(right)
      assert(near((u-cx)*s,du)||near((u-cx+.145)*s,-du),'sleeve orientation')
    }
  }
  assert.equal(seen.size,4)
  for(let i=0;i<part.index.length;i+=3){
    const [a,b,c]=part.index.subarray(i,i+3)
    assert(island[a]===island[b]&&island[b]===island[c],'triangle crosses print seam')
  }
}
function verifyGeometry(data,rig){
  assert.equal(data.bones.length,32)
  for(const bone of data.bones)assert(bone.position.every(Number.isFinite))
  for(const [name,part] of Object.entries(data.parts)){
    assert(part.index instanceof Uint16Array&&part.index.length%3===0)
    assert(part.index.every(i=>i<part.count),name+' index')
    for(const a of Object.values(part))if(ArrayBuffer.isView(a))assert(a.every(Number.isFinite),name+' nonfinite')
    assert(part.skinIndex.every(i=>i<data.bones.length))
    assert.equal(part.skinWeight.length,part.count*4)
    for(let i=0;i<part.count;i++){
      const weights=part.skinWeight.subarray(4*i,4*i+4)
      assert(weights.every(w=>w>=0))
      assert(Math.abs(weights.reduce((a,b)=>a+b)-1)<1e-6,name+' weights')
    }
    if(name==='top'||name==='jersey')verifyPrint(data,part,rig)
  }
  const crown=Math.max(...vertices(rig.parts.body).map(p=>p.y))
  const ground=Math.min(...vertices(rig.parts.shoes).map(p=>p.y))
  assert(Math.abs(ground)<.001&&Math.abs(crown-(data.sex==='man'?1.8:1.67))<.001)
  for(const hair of data.hair)for(const outfit of [['top','jeans'],['jersey','socks','knickers']]){
    const worn=['body','shoes','eyes','eyebrows','lashes',hair,...outfit]
    const triangles=worn.reduce((n,k)=>n+data.parts[k].index.length/3,0)
    assert(triangles>=14000&&triangles<=20000,String(triangles))
  }
}
function checkContact(data,rig,key,phase){
  const feet=[Infinity,Infinity],p=new T.Vector3()
  const {count,position}=data.parts.shoes
  for(let i=0;i<count;i++){
    const k=Number(position[i*3]>0)
    feet[k]=Math.min(feet[k],rig.parts.shoes.getVertexPosition(i,p).y)
  }
  for(let k=0;k<2;k++){
    const t=(phase+.5*k)%1
    const stance=key==='jog'?t<=.245:key==='walk'?t<=.5:true
    assert(feet[k]>=-.01&&(!stance||feet[k]<=.03),data.sex+' '+key+' stance '+t+' '+feet[k])
  }
}
function verifyLoop(data,rig,key,out){
  const clip=rig.clips[key],raw=data.clips[key]
  assert(raw.hips.every(Number.isFinite)&&raw.quaternions.every(Number.isFinite))
  assert(clip.duration>0&&Number.isFinite(clip.speed))
  if(['walk','jog'].includes(key))assert(clip.speed>0)
  clip.sample(0,out)
  const start=[...out.hips,...out.quaternions]
  for(const t of [clip.duration,-clip.duration,clip.duration-.000001]){
    assert.equal(clip.sample(t,out),out)
    const end=[...out.hips,...out.quaternions]
    for(let i=0;i<3;i++)assert(Math.abs(start[i]-end[i])<.0001)
    for(let i=3;i<start.length;i+=4){
      const q=new T.Quaternion().fromArray(start,i),r=new T.Quaternion().fromArray(end,i)
      assert(q.dot(r)>.99999)
    }
  }
  for(let j=0;j<raw.count;j++)for(let k=0;k<data.bones.length;k++){
    const at=f=>new T.Quaternion().fromArray(raw.quaternions,4*(f*data.bones.length+k))
    assert(at(j).dot(at((j+1)%raw.count))>.92,'abrupt rotation in '+key)
  }
  for(let j=0;j<raw.count*4;j++){
    const t=j/(raw.count*4)
    apply(rig,data,key,t*clip.duration,out)
    checkContact(data,rig,key,t)
  }
}

export async function run(only=['man','woman']){
  for(const sex of only){
    const file=readFileSync(new URL('./assets/people/'+sex+'.bin',import.meta.url))
    assert(file.length<330000)
    const data=await decode(file),rig=assemble(T,data)
    const out={hips:new Float32Array(3),quaternions:new Float32Array(data.bones.length*4)}
    verifyGeometry(data,rig)
    const cover=Object.fromEntries(['top','jersey'].map(key=>[key,overlap(data,rig,key)]))
    const items=['top','jersey','jeans','knickers']
    const caps=Object.fromEntries(items.map(key=>[key,openings(data.parts[key])]))
    const hands=Array.from({length:data.parts.body.count},(_,i)=>i).filter(i=>{
      const k=data.parts.body.skinIndex[4*i]
      return /hand|fingers|thumb/.test(data.bones[k].name)
    })
    for(const key of ['idle','walk','drive','sit','jog']){
      const clip=rig.clips[key]
      verifyLoop(data,rig,key,out)
      const worst={top:0,jersey:0,knickers:0,jeans:0}
      const samples=data.clips[key].count*2
      for(let j=0;j<samples;j++){
        apply(rig,data,key,j*clip.duration/samples,out)
        const skin=vertices(rig.parts.body)
        for(const item of items){
          const tris=shell(data.parts[item],vertices(rig.parts[item]),caps[item])
          const covered=cover[item]
          const box=new T.Box3().setFromPoints(tris.flatMap(t=>[t.tri.a,t.tri.b,t.tri.c]))
          for(const i of covered||hands){
            if(!covered&&!box.containsPoint(skin[i]))continue
            if(inside(skin[i],tris)!==!!covered){
              worst[item]=Math.max(worst[item],distance(skin[i],tris))
            }
          }
        }
      }
      for(const [item,d] of Object.entries(worst))
        assert(d<=.002,sex+' '+key+' '+item+' penetration '+d)
      console.log(sex,key,samples,'poses, maximum penetration', (Math.max(...Object.values(worst))*1000).toFixed(2),'mm')
    }
  }
}
if(import.meta.main)await run(process.argv[2]?[process.argv[2]]:undefined)
