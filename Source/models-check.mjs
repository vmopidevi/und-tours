import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {cart} from './rides/cart.mjs'
import {scooter} from './rides/scooter.mjs'

function near(v,target,tol,label) {
  assert(Math.abs(v-target)<=tol,label+' = '+v+' expected '+target+' ± '+tol)
}

// Weld coincident seam vertices for topology checks only. Face/normal agreement
// alone misses an entire shell whose winding and normals are both reversed.
function checkMesh(T,mesh) {
  const g=mesh.geometry, {position,normal,color}=g.attributes, idx=g.index.array
  const V=T.Vector3
  const points=[], normals=[], ids=[], weld=new Map()
  for(const attr of [position,normal,color]) {
    assert.equal(attr.count,position.count)
    assert(attr.array.every(Number.isFinite))
  }
  for(let i=0;i<position.count;i++) {
    const p=new V().fromBufferAttribute(position,i)
    const key=p.toArray().join()
    if(!weld.has(key)) weld.set(key,i)
    ids.push(weld.get(key))
    points.push(p)
    normals.push(new V().fromBufferAttribute(normal,i))
    near(normals[i].length(),1,1e-5,mesh.name+' normal')
  }
  const components=points.map((_,i)=>i)
  function find(i) {
    while(i!==components[i])i=components[i]=components[components[i]]
    return i
  }
  const edges=new Map(), volumes=[]
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i], b=idx[i+1], c=idx[i+2]
    const face=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]))
    assert(face.lengthSq()>1e-22,mesh.name+' collapsed triangle '+i/3)
    assert(face.dot(normals[a].clone().add(normals[b]).add(normals[c]))>0,mesh.name+' reversed normal '+i/3)
    volumes.push([ids[a],points[a].dot(face)])
    for(const [x,y] of [[ids[a],ids[b]],[ids[b],ids[c]],[ids[c],ids[a]]]) {
      components[find(x)]=find(y)
      const key=Math.min(x,y)*position.count+Math.max(x,y)
      const edge=edges.get(key) || {vertex:x,net:0,count:0}
      edge.net+=x<y?1:-1
      edge.count++
      edges.set(key,edge)
    }
  }
  const open=new Set(), sum=new Map()
  for(const {vertex,net,count} of edges.values()) {
    if(count===1)open.add(find(vertex))
    else assert.equal(net,0,mesh.name+' winding near '+points[vertex].toArray())
  }
  for(const [vertex,value] of volumes) {
    const id=find(vertex)
    sum.set(id,(sum.get(id)||0)+value)
  }
  for(const [id,volume] of sum) {
    if(!open.has(id))assert(volume>0,mesh.name+' inside out at '+points[id].toArray())
  }
  assert.equal(g.groups.length,0)
  assert(mesh.material.isMeshStandardMaterial)
  if(mesh.material.transparent) assert(mesh.material.forceSinglePass && mesh.material.opacity<.3 && !mesh.material.depthWrite)
  return idx.length/3
}

const cartPoints={
  seat:[-.276,.835,.268],back:[-.276,.994,.395],wheelL:[-.423,1.103,-.319],
  wheelR:[-.129,1.103,-.319],pedal:[-.192,.365,-.372],floor:[-.375,.293,-.255],exit:[-.989,0,-.085]
}
const scooterPoints={
  gripL:[-.191,1.12,-.205],gripR:[.191,1.12,-.205],footFront:[-.024,.148,-.105],footRear:[.024,.148,.127]
}

function checkContacts(T,model,big) {
  const {anchors,steer}=model
  assert.equal(steer.node.parent,model.body)
  near(steer.axis.length(),1,1e-6,'steering axis')
  assert(steer.ratio>0)
  const axis=new T.Vector3(0,1,0)
  const positions={}
  for(const [key,target] of Object.entries(big?cartPoints:scooterPoints)) {
    const node=anchors[key]
    assert(node?.isObject3D,key)
    const p=node.getWorldPosition(new T.Vector3())
    positions[key]=p
    near(p.distanceTo(new T.Vector3(...target)),0,.006,key)
    const dir=axis.clone().applyQuaternion(node.getWorldQuaternion(new T.Quaternion()))
    if(/grip|wheel/.test(key)) {
      assert.equal(node.parent,steer.node)
      if(big) {
        near(node.position.length(),.17,.0001,key+' radius')
        near(dir.dot(node.position),0,.0001,key+' tangent')
        near(steer.axis.dot(node.position),0,.0001,key+' plane')
      } else assert(Math.abs(dir.x)>.98)
    } else {
      assert.equal(node.parent,model.body)
      if(key.startsWith('foot')) assert(node.quaternion.angleTo(new T.Quaternion())<1e-6)
    }
  }
  if(big) {
    // Estimated proportions for a seated driver. Two-link sagittal leg model
    // with ankle behind forefoot and knees laterally separated from the column.
    const {seat,floor,pedal,wheelL,wheelR}=positions
    for(const h of [1.67,1.8]) {
      near(seat.y+h*.385,1.5,.07,'eye')
      for(const [side,rim,foot] of [[-1,wheelL,floor],[1,wheelR,pedal]]) {
        const shoulder=seat.clone().add(new T.Vector3(side*.107*h,.29*h,-.019))
        const reach=shoulder.distanceTo(rim)/h
        assert(reach>.27 && reach<.4,'elbow range')
        const ankle=foot.clone().add(side>0?new T.Vector3(0,.051,.095):new T.Vector3(0,.076,.043))
        const dy=seat.y-ankle.y,dz=seat.z-ankle.z,d=Math.hypot(dy,dz)
        const rise=Math.sqrt((h*.245)**2-d*d/4)
        const knee=new T.Vector3(foot.x,(seat.y+ankle.y)/2+rise*dz/d,(seat.z+ankle.z)/2-rise*dy/d)
        assert(knee.y<.86 && knee.z>-.34,'leg fit')
        const delta=steer.node.position.clone().sub(knee)
        const axial=delta.dot(steer.axis)
        const radial=delta.addScaledVector(steer.axis,-axial).length()
        assert(Math.hypot(radial-.17,axial)>.081,'knee/rim clearance')
      }
    }
  }
}

export function run(T) {
  for(const make of [cart,scooter]) {
    const big=make===cart, model=make(T)
    const {root,body,wheels,lights,steer}=model
    const box=new T.Box3().setFromObject(root,true)
    const size=box.getSize(new T.Vector3())
    near(size.x,big?1.22:.5,.01,'width')
    near(size.y,big?1.82:1.15,.01,'height')
    near(size.z,big?2.45:1.12,.01,'length')
    near(box.min.y,0,1e-6,'ground')
    assert.equal(body.parent,root)
    assert.equal(wheels.length,big?4:2)
    const wheelPoints=new Set()
    for(const {node,radius,steers} of wheels) {
      const pos=node.getWorldPosition(new T.Vector3())
      near(pos.y,radius,1e-6,'wheel axle')
      near(radius,big?.228:.127,1e-6,'wheel radius')
      near(Math.abs(pos.z),big?.835:.433,1e-6,'wheelbase')
      near(Math.abs(pos.x),big?.5:0,1e-6,'track')
      assert.equal(steers,pos.z<0)
      assert.equal(node.parent,root)
      wheelPoints.add([pos.x,pos.z].join())
      near(new T.Box3().setFromObject(node,true).min.y,0,1e-6,'contact')
      const geom=node.children[0].geometry
      const {position,normal}=geom.attributes
      for(let i=0;i<position.count;i++) {
        const y=position.getY(i),z=position.getZ(i),r=Math.hypot(y,z)
        assert(r<=radius+.000001)
        if(r>=radius-.00001 && Math.abs(position.getX(i))<1e-6)
          assert(y*normal.getY(i)+z*normal.getZ(i)>.98*radius,'tyre exterior')
      }
    }
    assert.equal(wheelPoints.size,wheels.length)
    checkContacts(T,model,big)
    body.rotation.set(.01,0,-.01)
    steer.node.quaternion.setFromAxisAngle(steer.axis,.49*steer.ratio)
    root.updateMatrixWorld(true)
    for(const {node} of wheels)
      near(new T.Box3().setFromObject(node,true).min.y,0,1e-6,'sprung mass isolation')
    body.rotation.set(0,0,0)
    steer.node.quaternion.identity()
    const resources=new Set(),disposed=[]
    let tris=0,draws=0
    root.traverse(o=>{
      assert(!o.isLight)
      if(!o.isMesh)return
      tris+=checkMesh(T,o)
      draws++
      resources.add(o.geometry)
      resources.add(o.material)
    })
    assert(tris>=(big?18000:9000) && tris<=(big?28000:14000))
    assert(draws<=(big?14:9))
    assert(lights.head.length && lights.tail.length)
    for(const on of [false,true,false]) {
      lights(on)
      for(const m of [...lights.head,...lights.tail]) {
        assert(m.isMesh && m.material.emissive.getHex()!==0)
        assert.equal(m.material.emissiveIntensity>0,on)
      }
    }
    const parent=new T.Group()
    parent.add(root)
    for(const obj of resources)obj.addEventListener('dispose',()=>disposed.push(obj))
    model.dispose()
    assert.equal(root.parent,null)
    assert.equal(disposed.length,resources.size)
    assert.deepEqual(new Set(disposed),resources)
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const T=await import('three')
  run(T)
  console.log('Ride models passed')
  if(process.argv[2]==='--preview') (await import('./rides/preview.mjs')).preview(T,process.argv[3],Number(process.argv[4])||undefined)
}
