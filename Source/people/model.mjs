// MakeHuman hm08, default rig, proxies and targets (CC0).
import {readFileSync} from 'node:fs'
import {add,sub,mul,dot,unit,mean,forward,bounds} from './math.mjs'

// Raw inputs stay out of the site: see References/CC0 people.md.
const folder=process.env.PEOPLE_SOURCES??'../../References/CC0 people/'
export const read=name=>readFileSync(new URL(folder+name,import.meta.url))
const lines=name=>read(name).toString().split(/\r?\n/).map(s=>s.trim().split(/\s+/))
function obj(name,body=false){
  const p=[],uv=[],faces=[]
  let use=!body
  for(const [type,...data] of lines(name)){
    if(type==='g'&&body)use=data[0]==='body'
    if(type==='v')p.push(data.map(Number))
    if(type==='vt')uv.push(data.slice(0,2).map(Number))
    if(type==='f'&&use)faces.push(data.map(s=>s.split('/').slice(0,2).map(i=>Number(i)-1)))
  }
  return {p,uv,faces}
}
function combine(weights){
  const w={}
  for(const [row,scale] of weights)for(const [name,v] of Object.entries(row))
    w[name]=(w[name]||0)+scale*v
  return w
}
function proxy(base,folder,name) {
  const path='mh/'+folder+'/'+name+'/'+name
  const mesh=obj(path+'.obj'),scale=[1,1,1],maps=[]
  let start=false
  for(const [type,...data] of lines(path+'.mhclo')){
    if(type==='delete_verts')break
    if(type==='verts')start=true
    if(/^[xyz]_scale$/.test(type)){
      const k='xyz'.indexOf(type[0])
      scale[k]=Math.abs(base.p[data[0]][k]-base.p[data[1]][k])/Number(data[2])
    }
    if(start&&/^\d+$/.test(type))maps.push([type,...data].map(Number))
  }
  if(mesh.p.length!==maps.length)throw Error('Proxy vertex count '+name)
  mesh.weights=[]
  mesh.p=maps.map(a=>{
    const map=a.length===1?[[a[0],1]]:a.slice(0,3).map((i,k)=>[i,a[k+3]])
    mesh.weights.push(combine(map.map(([i,w])=>[base.weights[i],w])))
    const offset=scale.map((s,k)=>s*(a[6+k]||0))
    return map.reduce((p,[i,w])=>add(p,mul(base.p[i],w)),offset)
  })
  return mesh
}
function reducedName(name){
  const [bone,side]=name.toLowerCase().split('.')
  const label=({upperarm01:'upperarm',upperarm02:'upperarm',lowerarm01:'forearm',lowerarm02:'twist',
    wrist:'hand',shoulder01:'clavicle',clavicle:'clavicle',upperleg01:'thigh',upperleg02:'thigh',
    lowerleg01:'calf',lowerleg02:'calf',foot:'foot'})[bone]
  if(label)return label+'.'+side
  if(bone.startsWith('toe'))return 'toe.'+side
  if(bone.startsWith('metacarpal'))return 'hand.'+side
  if(bone.startsWith('finger'))return (bone[6]==='1'?'thumb':'fingers')+(bone.endsWith('1')?'A.':'B.')+side
  if(bone==='root'||bone==='pelvis')return 'hips'
  if(bone.startsWith('neck'))return 'neck'
  if(bone.startsWith('spine'))return 'spine'+(bone<'spine02'?3:bone==='spine02'?2:1)
  return bone==='breast'?'spine3':'head'
}
export function human(sex){
  const male=sex==='man', gender=male?'male':'female',height=male?1.8:1.67
  const body=obj('base.obj',true),skel=JSON.parse(read('default.mhskel'))
  const macro=(name,f)=>{
    for(const [i,x,y,z] of lines('targets/macrodetails/'+name+'.target'))
      if(/^\d+$/.test(i))body.p[i]=add(body.p[i],mul([x,y,z],f))
  }
  for(const race of ['african','asian','caucasian'])macro(race+'-'+gender+'-young',1/3)
  const fit=male?.36:.24
  macro('universal-'+gender+'-young-averagemuscle-averageweight',1-fit)
  macro('universal-'+gender+'-young-maxmuscle-averageweight',fit)
  body.weights=body.p.map(()=>({}))
  for(const [name,pairs] of Object.entries(JSON.parse(read('default_weights.mhw')).weights))
    for(const [i,v] of pairs)body.weights[i][name]=v
  const suit=proxy(body,'clothes',male?'male_casualsuit04':'female_casualsuit01')
  const shoes=proxy(body,'clothes','shoes05')
  // The last two connected components of shoes05 are mid-calf socks.
  shoes.faces=shoes.faces.filter(f=>f[0][0]<1306)
  const hair=male?['short02','short04','afro01']:['ponytail01','bob01','braid01','afro01']
  const parts={body,suit,shoes,eyes:proxy(body,'eyes','low-poly'),eyebrows:proxy(body,'eyebrows','eyebrow001'),
    lashes:proxy(body,'eyelashes','eyelashes01')}
  for(const name of hair)parts[name]=proxy(body,'hair',name)
  const ground=bounds(shoes.p)[1][0], crown=Math.max(...body.faces.flat().map(([i])=>body.p[i][1]))
  const scale=height/(crown-ground)
  const center=mean(skel.joints['spine05____head'].map(i=>body.p[i]))
  for(const mesh of Object.values(parts))
    mesh.p=mesh.p.map(p=>mul(forward(sub(p,[center[0],ground,center[2]])),scale))
  const joint=(id,end='head')=>mean(skel.joints[id+'____'+end].map(i=>body.p[i]))
  const bones=[],bind={}
  function bone(name,parent,p){
    bind[name]=p
    bones.push({name,parent,position:parent?sub(p,bind[parent]):p})
  }
  bone('hips',null,joint('spine05'))
  bone('spine1','hips',joint('spine04'))
  bone('spine2','spine1',joint('spine02'))
  bone('spine3','spine2',joint('spine01'))
  bone('neck','spine3',joint('neck01'))
  bone('head','neck',joint('head'))
  for(const side of ['.l','.r']){
    const j=name=>joint(name+side.toUpperCase())
    const row=(name,parent,p)=>bone(name+side,parent==='hips'||parent==='spine3'?parent:parent+side,p)
    row('clavicle','spine3',j('clavicle'))
    row('upperarm','clavicle',j('upperarm01'))
    row('forearm','upperarm',j('lowerarm01'))
    row('twist','forearm',j('lowerarm02'))
    row('hand','twist',j('wrist'))
    for(const [group,digits] of [['fingers',[2,3,4,5]],['thumb',[1]]]){
      const knuckle=i=>mean(digits.map(d=>j('finger'+d+'-'+i)))
      row(group+'A','hand',knuckle(1))
      row(group+'B',group+'A',knuckle(2))
    }
    row('thigh','hips',j('upperleg01'))
    row('calf','thigh',j('lowerleg01'))
    row('foot','calf',j('foot'))
    row('toe','foot',mean([1,2,3,4,5].map(d=>j('toe'+d+'-1'))))
    bind['palm'+side]=sub(j('finger2-1'),j('finger5-1'))
  }
  // hm08 spreads its fingers in bind. Since the reduced rig shares
  // knuckles, relax the spread once here, before merging digit weights.
  for(const side of ['.L','.R']){
    const across=unit(bind['palm'+side.toLowerCase()])
    const shifts=new Map()
    for(const d of [2,3,4,5]){
      const base=joint('finger'+d+'-1'+side)
      const tip=joint('finger'+d+'-3'+side,'tail')
      const v=sub(tip,base),axis=unit(v)
      const amount=dot(v,across)-.065*Math.hypot(...v)
      const shift=mul(across,-.67*amount/Math.hypot(...v))
      for(let i=1;i<=3;i++)shifts.set('finger'+d+'-'+i+side,{axis,shift,base})
    }
    for(let i=0;i<body.p.length;i++){
      const p=body.p[i]
      for(const [bone,weight] of Object.entries(body.weights[i])){
        if(!shifts.has(bone))continue
        const {axis,shift,base}=shifts.get(bone)
        body.p[i]=add(body.p[i],mul(shift,weight*Math.max(0,dot(sub(p,base),axis))))
      }
    }
  }
  for(const [name,mesh] of Object.entries(parts)){
    mesh.w=mesh.weights.map((row,i)=>{
      const reduced={}
      for(const [bone,v] of Object.entries(row)){
        const key=reducedName(bone)
        reduced[key]=(reduced[key]||0)+v
      }
      const pairs=Object.entries(reduced).filter(([,v])=>v>.001).sort((a,b)=>b[1]-a[1]).slice(0,4)
      if(!pairs.length && name!=='body')throw Error('Missing '+name+' weights at '+i)
      const sum=pairs.reduce((s,[,v])=>s+v,0)
      return pairs.map(([key,v])=>[bones.findIndex(b=>b.name===key),v/sum])
    })
    delete mesh.weights
  }
  const topCount=male?810:1311
  parts.top={...suit,faces:suit.faces.filter(f=>f[0][0]<topCount)}
  parts.jeans={...suit,faces:suit.faces.filter(f=>f[0][0]>=topCount)}
  delete parts.suit
  return {sex,height,male,bones,bind,parts,hair}
}
