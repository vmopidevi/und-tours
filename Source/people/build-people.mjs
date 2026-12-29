// Run with node Source/people/build-people.mjs. The sibling _assets
// directory supplies MakeHuman hm08 and Quaternius UAL1 Standard (CC0).
import {mkdirSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
// Standalone meshoptimizer WASM distributed with the installed dependency.
import {MeshoptSimplifier as simplify} from '../node_modules/three/examples/jsm/libs/meshopt_simplifier.module.js'
import {human,read} from './model.mjs'
import {tailor,project} from './tailor.mjs'
import {library,motion} from './motion.mjs'

const targets={body:8810,shoes:1790,knickers:1800,socks:860,short02:2450,ponytail01:2550,bob01:3000,braid01:2750}
function geometry(model,name,mesh){
  const {p,w,uv,faces}=mesh,printed=name==='top'||name==='jersey'
  const ids=new Map(),vertices=[],indices=[]
  for(const f of faces){
    const print=printed?project(model,mesh,f):null
    const corners=f.map(([i,j],k)=>{
      const key=[i,...uv[j],...(print?.[k]||[])].join(',')
      if(!ids.has(key)){
        ids.set(key,vertices.length)
        vertices.push({position:p[i],uv:uv[j],print:print?.[k],weights:w[i]})
      }
      return ids.get(key)
    })
    for(let k=2;k<corners.length;k++)indices.push(corners[0],corners[k-1],corners[k])
  }
  let triangles=indices
  const target=targets[name]
  if(target&&target*3<indices.length){
    const position=new Float32Array(vertices.flatMap(v=>v.position))
    const attributes=new Float32Array(vertices.flatMap(v=>{
      const a=Array(32).fill(0)
      for(const [i,w] of v.weights)a[2+i%30]+=w
      return [...v.uv,...a.slice(2)]
    }))
    ;[triangles]=simplify.simplifyWithAttributes(new Uint32Array(indices),position,3,attributes,32,
      [.035,.035,...Array(30).fill(.018)],null,target*3,.035,['RegularizeLight'])
  }
  const used=new Map(),out=[]
  const index=Array.from(triangles,i=>{
    if(!used.has(i)){
      used.set(i,out.length)
      out.push(vertices[i])
    }
    return used.get(i)
  })
  if(out.length>65535)throw Error('16-bit mesh overflow')
  return {vertices:out,index,printed}
}

function pack(model,animations){
  const blocks=[]
  const header={version:1,sex:model.sex,height:model.height,bones:model.bones,hair:model.hair,print:model.print,parts:{},clips:{}}
  // Separate attribute planes and store signed first differences modulo
  // 65536. Gzip can then share long runs of high bytes and joint IDs.
  function plane(values,scale=1){
    const n=values.length,block=Buffer.alloc(2*n)
    let prev=0
    for(let i=0;i<n;i++){
      const v=Math.round(values[i]*scale)
      if(!Number.isFinite(v)||v< -32768||v>65535)throw Error('Attribute overflow '+v)
      const d=v-prev
      prev=v
      block[i]=d
      block[n+i]=d>>8
    }
    blocks.push(block)
  }
  for(const [name,mesh] of Object.entries(model.parts)){
    const {vertices,index,printed}=geometry(model,name,mesh)
    header.parts[name]={count:vertices.length,indices:index.length,printed}
    for(const key of printed?['position','uv','print']:['position','uv']){
      for(let k=0;k<vertices[0][key].length;k++)plane(vertices.map(v=>v[key][k]),8192)
    }
    for(const v of vertices){
      const sum=v.weights.reduce((s,[,w])=>s+w,0)
      let left=255
      if(!sum)throw Error('Unweighted '+name)
      v.skin=v.weights.map(([j,w],i)=>{
        const value=i===v.weights.length-1?left:Math.min(left,Math.round(w*255/sum))
        left-=value
        return [j,value]
      })
    }
    for(let k=0;k<4;k++)for(let j=0;j<2;j++)blocks.push(Buffer.from(vertices.map(v=>v.skin[k]?.[j]||0)))
    plane(index)
  }
  for(const [name,{duration,speed,frames}] of Object.entries(animations)){
    header.clips[name]={duration,speed,count:frames.length}
    for(let j=0;j<3;j++)plane(frames.map(f=>f.hips[j]),8192)
    for(let i=0;i<model.bones.length;i++)for(let j=0;j<4;j++)plane(frames.map(f=>f.local[i][j]),16384)
  }
  const meta=Buffer.from(JSON.stringify(header)),length=Buffer.alloc(4)
  length.writeUInt32LE(meta.length)
  const binary=gzipSync(Buffer.concat([length,meta,...blocks]),{level:9})
  console.log(model.sex,binary.length,'bytes',Object.fromEntries(Object.entries(header.parts).map(([k,v])=>[k,v.indices/3])),
    'walk',animations.walk.speed,'jog',animations.jog.speed)
  return binary
}

await simplify.ready
const lib=library(read('UAL1_Standard.glb'))
const output=new URL('../assets/people/',import.meta.url)
mkdirSync(output,{recursive:true})
for(const sex of ['man','woman']){
  const model=human(sex)
  tailor(model)
  writeFileSync(new URL(sex+'.bin',output),pack(model,motion(model,lib)))
}
