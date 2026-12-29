// Lazy, engine-independent pack reader. All distances are metres. Bind
// axes are world aligned (+Y up, -Z forward). Do not flip the OBJ UVs.
export async function decode(arrayBuffer){
  const stream=new Blob([arrayBuffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
  const size=new DataView(bytes.buffer).getUint32(0,true)
  const data=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)))
  if(data.version!==1)throw Error('Unsupported people pack')
  let cursor=4+size
  function plane(array,start,stride,n,scale){
    let value=0
    for(let i=0;i<n;i++){
      value=(value+bytes[cursor+i]+(bytes[cursor+n+i]<<8))<<16>>16
      array[start+i*stride]=value/scale
    }
    cursor+=2*n
  }
  for(const part of Object.values(data.parts)){
    const {count:n,indices,printed}=part
    for(const key of printed?['position','uv','print']:['position','uv']){
      const width=key==='position'?3:2
      part[key]=new Float32Array(n*width)
      for(let j=0;j<width;j++)plane(part[key],j,width,n,8192)
    }
    part.skinIndex=new Uint16Array(n*4)
    part.skinWeight=new Float32Array(n*4)
    for(let j=0;j<4;j++)for(const key of ['skinIndex','skinWeight']){
      const a=part[key],scale=key==='skinWeight'?255:1
      for(let i=0;i<n;i++)a[i*4+j]=bytes[cursor++]/scale
    }
    part.index=new Uint16Array(indices)
    plane(part.index,0,1,indices,1)
    part.normal=normals(part)
  }
  for(const clip of Object.values(data.clips)){
    const {count:n}=clip,width=data.bones.length*4
    clip.hips=new Float32Array(n*3)
    clip.quaternions=new Float32Array(n*width)
    for(let j=0;j<3;j++)plane(clip.hips,j,3,n,8192)
    for(let j=0;j<width;j++)plane(clip.quaternions,j,width,n,16384)
  }
  if(cursor!==bytes.length)throw Error('Invalid people pack length')
  return data
}

// Weld coincident positions for shading only. In particular the print
// island cuts must not produce seams across the shoulders.
function normals({position:p,index,count}){
  const weld=new Map(),map=new Uint16Array(count),out=new Float32Array(p.length)
  for(let i=0;i<count;i++){
    const key=(p[i*3]*65536+p[i*3+1])*65536+p[i*3+2]
    if(!weld.has(key))weld.set(key,i)
    map[i]=weld.get(key)
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
    const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
    for(let j=i;j<i+3;j++){
      const k=map[index[j]]*3
      out[k]+=y*w-z*v
      out[k+1]+=z*u-x*w
      out[k+2]+=x*v-y*u
    }
  }
  for(let i=0;i<count;i++){
    const j=map[i]*3
    const d=Math.hypot(out[j],out[j+1],out[j+2])||1
    for(let k=0;k<3;k++)out[i*3+k]=out[j+k]/d
  }
  return out
}

// time in seconds. Provide {hips:Float32Array(3), quaternions:
// Float32Array(4*data.bones.length)}. Add hips to the bind position.
// Quaternions are local xyzw in data.bones order. Loop wraps at duration.
export function sampler({duration,speed,count,hips,quaternions:q}){
  const width=q.length/count
  return {duration,speed,sample(time,out){
    const frame=((time%duration+duration)%duration)*count/duration
    const i=Math.floor(frame)%count,j=(i+1)%count,t=frame-Math.floor(frame)
    for(let k=0;k<3;k++)out.hips[k]=hips[i*3+k]*(1-t)+hips[j*3+k]*t
    for(let k=0;k<width;k+=4){
      const a=i*width+k,b=j*width+k
      const dot=q[a]*q[b]+q[a+1]*q[b+1]+q[a+2]*q[b+2]+q[a+3]*q[b+3]
      const u=dot<0?-t:t
      let sum=0
      for(let n=0;n<4;n++){
        const v=q[a+n]*(1-t)+q[b+n]*u
        out.quaternions[k+n]=v
        sum+=v*v
      }
      const scale=1/Math.sqrt(sum)
      for(let n=0;n<4;n++)out.quaternions[k+n]*=scale
    }
    return out
  }}
}

export function assemble(T,data){
  const root=new T.Group(),bones={},parts={},clips={}
  const list=data.bones.map(({name,parent,position})=>{
    const bone=new T.Bone()
    bone.name=name
    bone.position.fromArray(position)
    ;(parent?bones[parent]:root).add(bone)
    bones[name]=bone
    return bone
  })
  root.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(list)
  for(const [name,part] of Object.entries(data.parts)){
    const g=new T.BufferGeometry()
    for(const [key,width] of Object.entries({position:3,normal:3,uv:2,print:2,skinIndex:4,skinWeight:4}))
      if(part[key])g.setAttribute(key,new T.BufferAttribute(part[key],width))
    g.setIndex(new T.BufferAttribute(part.index,1))
    const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide}))
    mesh.name=name
    mesh.visible=!['jersey','knickers','socks',...data.hair.slice(1)].includes(name)
    mesh.frustumCulled=false
    root.add(mesh)
    mesh.bind(skeleton,new T.Matrix4())
    parts[name]=mesh
  }
  for(const [name,clip] of Object.entries(data.clips))clips[name]=sampler(clip)
  return {root,skeleton,bones,parts,clips}
}
