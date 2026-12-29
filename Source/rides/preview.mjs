// Offline review only. From Source, run node models-check.mjs --preview
import {deflateSync,crc32} from 'node:zlib'
import {mkdirSync,writeFileSync} from 'node:fs'
import {cart} from './cart.mjs'
import {scooter} from './scooter.mjs'

function png(path,w,h,linear) {
  const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  function chunk(id,data) {
    const b=Buffer.concat([Buffer.from(id),data])
    return Buffer.concat([u32(data.length),b,u32(crc32(b))])
  }
  const bytes=Buffer.alloc(h*(3*w+1))
  let k=0
  for(let y=0;y<h;y++) {
    k++
    for(let x=0;x<w;x++) for(let c=0;c<3;c++) {
      const i=(y*w*4+x*2)*3+c, j=i+w*6
      const v=(linear[i]+linear[i+3]+linear[j]+linear[j+3])*.25
      bytes[k++]=Math.min(255,Math.round(255*Math.pow(v,1/2.2)))
    }
  }
  writeFileSync(path,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]))
}

// CPU triangle raster with perspective correction and an orthographic sun map.
function raster(T,meshes,camera,w,h,depth,shade) {
  camera.updateMatrixWorld()
  const transform=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  for(const m of meshes) {
    const {position,normal,color}=m.geometry.attributes, index=m.geometry.index.array
    const screen=Array.from({length:position.count},(_,i)=>{
      const p=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld)
      const n=new T.Vector3().fromBufferAttribute(normal,i).transformDirection(m.matrixWorld)
      const q=new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(transform)
      return {x:(q.x/q.w+1)*w/2,y:(1-q.y/q.w)*h/2,z:q.z/q.w,r:1/q.w,p,n,i}
    })
    for(let j=0;j<index.length;j+=3) {
      const a=screen[index[j]],b=screen[index[j+1]],c=screen[index[j+2]]
      const u=b.x-a.x,v=b.y-a.y,s=c.x-a.x,t=c.y-a.y,det=u*t-v*s
      if(Math.abs(det)<1e-8 || (shade && det>0 && m.material.side!==T.DoubleSide) || Math.min(a.r,b.r,c.r)<=0) continue
      const xmin=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)))
      const xmax=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x)))
      const ymin=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y)))
      const ymax=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)))
      const rgb=color.array.subarray(3*a.i,3*a.i+3)
      for(let y=ymin;y<=ymax;y++) for(let x=xmin;x<=xmax;x++) {
        const dx=x+.5-a.x,dy=y+.5-a.y
        const B=(dx*t-dy*s)/det,C=(dy*u-dx*v)/det,A=1-B-C
        if(Math.min(A,B,C)<0) continue
        const z=a.z*A+b.z*B+c.z*C, k=y*w+x
        if(z>=depth[k]) continue
        depth[k]=z
        if(!shade) continue
        const d=1/(A*a.r+B*b.r+C*c.r),l=A*a.r*d,o=B*b.r*d,f=C*c.r*d
        const interpolate=key=>a[key].clone().multiplyScalar(l).addScaledVector(b[key],o).addScaledVector(c[key],f)
        shade(k,interpolate('p'),interpolate('n').normalize().multiplyScalar(det>0?-1:1),rgb,m.material)
      }
    }
  }
  return transform
}

const skies={
  noon:[[.68,1,-.48],[1.18,1.12,1.03],[.46,.52,.62]],
  gold:[[-1,.51,-.39],[1.67,1.13,.66],[.41,.46,.57]],
  dusk:[[-.86,.28,.63],[.31,.19,.14],[.18,.23,.36]]
}
function scene(T,model,sky) {
  const [dir,sun,ambient]=skies[sky], light=new T.Vector3(...dir).normalize()
  model.lights(sky==='dusk')
  const meshes=[]
  model.root.traverse(o=>{if(o.isMesh) meshes.push(o)})
  meshes.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent))
  const ground=new T.MeshStandardMaterial({roughness:1})
  model.root.updateMatrixWorld()
  const N=1536,map=new Float32Array(N*N).fill(Infinity)
  const shadow=new T.OrthographicCamera(-2,2,2,-2,.1,10)
  shadow.position.copy(light).multiplyScalar(5).y+=.8
  shadow.lookAt(0,.8,0)
  const proj=raster(T,meshes.filter(o=>!o.material.transparent),shadow,N,N,map)
  return (path,eye,target,fov,size)=>{
    const w=size*2,h=Math.round(size*.75)*2
    const camera=new T.PerspectiveCamera(fov,w/h,.02,50)
    camera.position.set(...eye)
    const aim=new T.Vector3(...target)
    if(camera.position.distanceTo(aim)<2) camera.position.sub(aim).setLength(1.2).add(aim)
    camera.lookAt(aim)
    const linear=new Float32Array(w*h*3).fill(.43)
    const shade=(k,p,n,rgb,m)=>{
      const q=p.clone().addScaledVector(n,.003).applyMatrix4(proj)
      const x=Math.floor((1+q.x)*N/2),y=Math.floor((1-q.y)*N/2)
      let visibility=1
      if(x>1&&x<N-2&&y>1&&y<N-2)
        for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++)
          if(map[(y+i)*N+x+j]<q.z-.00065)visibility-=.11
      const diffuse=Math.max(0,n.dot(light))*visibility
      const view=camera.position.clone().sub(p).normalize()
      const half=view.clone().add(light).normalize()
      const gloss=(1-m.roughness)**2
      const spec=visibility*Math.pow(Math.max(0,n.dot(half)),8+160*gloss)*(gloss+.04)
      const fresnel=Math.pow(1-Math.abs(n.dot(view)),4)
      const horizon=2*n.y*n.dot(view)-view.y
      const reflection=(.09+.22*Math.max(0,horizon)+.37*Math.exp(-30*(horizon-.19)**2))*(.14+gloss)
      const emission=m.emissive.toArray()
      for(let c=0;c<3;c++) {
        const skyLight=ambient[c]*(.71+.29*n.y)
        const v=rgb[c]*(skyLight+sun[c]*diffuse)+sun[c]*spec+
          ambient[c]*reflection*(.17+fresnel)+emission[c]*m.emissiveIntensity
        const i=k*3+c
        linear[i]=linear[i]*(1-m.opacity)+m.opacity*v
      }
    }
    // Ground plane clipped analytically, including contact shading under each tyre.
    camera.updateMatrixWorld()
    const ray=new T.Vector3(),p=new T.Vector3(),up=new T.Vector3(0,1,0)
    const tires=model.wheels.map(w=>w.node.getWorldPosition(new T.Vector3()))
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
      ray.set((x+.5)/w*2-1,1-(y+.5)/h*2,.5).unproject(camera).sub(camera.position)
      if(ray.y>=0)continue
      p.copy(camera.position).addScaledVector(ray,-camera.position.y/ray.y)
      const k=y*w+x
      shade(k,p,up,[.31,.307,.292],ground)
      let ao=1
      for(const t of tires) ao*=1-.8*Math.exp(-((p.x-t.x)**2+(p.z-t.z)**2)*4/(t.y*t.y))
      for(let i=0;i<3;i++)linear[3*k+i]*=ao
    }
    raster(T,meshes,camera,w,h,new Float32Array(w*h).fill(Infinity),shade)
    png(path,w/2,h/2,linear)
  }
}

export function preview(T,filter='',size=840) {
  const dir=new URL('../../Testing/V5/rides/',import.meta.url)
  mkdirSync(dir,{recursive:true})
  for(const make of [cart,scooter]) {
    const model=make(T), big=make===cart
    const h=big ? .88 : .54, fov=big?40:21
    const views=[
      ['rear',[-2.4,2.2,3.2],[0,h,0],fov],
      ['front',[-2.65,1.47,-3],[0,h,0],fov],
      ['side',[-4,h+.12,0],[0,h,0],fov],
      ['controls',big?[.43,1.409,.48]:[-.82,1.492,.59],big?[-.211,.95,-.31]:[0,.919,-.218],big?43:30],
      ['nose',big?[1.28,.61,-1.804]:[-1,.513,-.974],big?[.39,.473,-.998]:[0,.245,-.354],big?49:33],
      ['detail',big?[-1.317,1.496,1.423]:[-.971,.483,.946],big?[-.391,1,.842]:[0,.156,.327],big?51:30]
    ]
    for(const sky of Object.keys(skies)) {
      model.steer.node.quaternion.identity()
      for(const w of model.wheels) w.node.rotation.set(0,0,0)
      let render
      for(const [name,...view] of views) {
        const id=make.name+'-'+name+'-'+sky
        if(!new RegExp(filter).test(id))continue
        render ||= scene(T,model,sky)
        render(new URL(id+'.png',dir),...view,size)
      }
      const id=make.name+'-turn-'+sky
      if(new RegExp(filter).test(id)) {
        model.steer.node.quaternion.setFromAxisAngle(model.steer.axis,.49*model.steer.ratio)
        for(const w of model.wheels) {
          if(w.steers)w.node.quaternion.setFromAxisAngle(big?new T.Vector3(0,1,0):model.steer.axis,.49)
          w.node.rotateX(-1)
        }
        scene(T,model,sky)(new URL(id+'.png',dir),big?[-1.44,.35,-1.696]:[-.895,.472,-1.153],
          big?[-.43,.432,-.878]:[0,.25,-.375],big?52:35,size)
      }
    }
    model.dispose()
  }
}
