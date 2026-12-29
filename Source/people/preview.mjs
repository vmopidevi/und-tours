// CPU proof sheets for the actual compressed assets. No canvas or GPU.
import {inflateSync,deflateSync,crc32} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {decode,sampler} from './person-data.mjs'
import {read} from './model.mjs'
import {sub,add,unit,rotate,product,mul,dot,clamp,mean,I,O} from './math.mjs'

function png(w,h,pixels,path){
  const chunk=(type,b)=>{
    const c=Buffer.alloc(12+b.length)
    c.writeUInt32BE(b.length)
    c.write(type,4)
    b.copy(c,8)
    c.writeUInt32BE(crc32(c.subarray(4,-4)),c.length-4)
    return c
  }
  const hdr=Buffer.alloc(13)
  hdr.writeUInt32BE(w)
  hdr.writeUInt32BE(h,4)
  hdr[8]=8
  hdr[9]=2
  const data=Buffer.alloc(h*(1+3*w))
  for(let y=0;y<h;y++)data.set(pixels.subarray(3*y*w,3*(y+1)*w),y*(1+3*w)+1)
  writeFileSync(path,Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]))
}

// Read the CC0 RGBA8 hair cards, brows and eyes for alpha-tested proofs.
const textures=new Map()
function texture(name){
  if(textures.has(name))return textures.get(name)
  const path=({eyebrows:'eyebrows/eyebrow001/eyebrow001',lashes:'eyelashes/eyelashes01/eyelashes01',eyes:'eyes/materials/brown_eye'})[name]||
    'hair/'+name+'/'+(name==='afro01'?'afro':name)+'_diffuse'
  const b=read('mh/'+path+'.png'),w=b.readUInt32BE(16),h=b.readUInt32BE(20),chunks=[]
  for(let i=8;i<b.length;i+=12+b.readUInt32BE(i))
    if(b.toString('ascii',i+4,i+8)==='IDAT')chunks.push(b.subarray(i+8,i+8+b.readUInt32BE(i)))
  const raw=inflateSync(Buffer.concat(chunks)),pixels=Buffer.alloc(w*h*4)
  let j=0
  for(const [x,y,dx,dy] of b[28]?[[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]]:[[0,0,1,1]]){
    for(let r=y;r<h;r+=dy){
      const filter=raw[j++]
      for(let c=x;c<w;c+=dx)for(let k=0;k<4;k++){
        const i=(r*w+c)*4+k,a=c===x?0:pixels[i-4*dx],u=r===y?0:pixels[i-w*4*dy],v=r===y||c===x?0:pixels[i-4*(w*dy+dx)]
        const pa=Math.abs(u-v),pb=Math.abs(a-v),pc=Math.abs(a+u-2*v)
        pixels[i]=raw[j++]+(filter===0?0:filter===1?a:filter===2?u:filter===3?(a+u)>>1:pa<=pb&&pa<=pc?a:pb<=pc?u:v)
      }
    }
  }
  const sample=(u,v)=>pixels.subarray((Math.floor(clamp(1-v)*(h-1))*w+Math.floor(clamp(u)*(w-1)))*4).subarray(0,4)
  textures.set(name,sample)
  return sample
}

function pose(data,key,time){
  const clip=sampler(data.clips[key]),out={hips:[],quaternions:[]}
  clip.sample(time*clip.duration,out)
  const byName={}
  return data.bones.map(({name,parent,position},i)=>{
    const prev=byName[parent]||{q:I,p:out.hips,bind:O}
    const q=product(prev.q,out.quaternions.slice(i*4,i*4+4))
    const p=add(prev.p,rotate(prev.q,position)),bind=add(prev.bind,position)
    return byName[name]={q,p,bind,offset:sub(p,rotate(q,bind))}
  })
}
function skin(mesh,bones){
  const {position,normal,skinWeight,skinIndex}=mesh
  return Array.from({length:mesh.count},(_,i)=>{
    const v=position.subarray(3*i,3*i+3),d=normal.subarray(3*i,3*i+3)
    let p=O,n=O
    for(let k=i*4;k<i*4+4;k++)if(skinWeight[k]){
      const {q,offset}=bones[skinIndex[k]]
      p=add(p,mul(add(rotate(q,v),offset),skinWeight[k]))
      n=add(n,mul(rotate(q,d),skinWeight[k]))
    }
    return {p,n:unit(n)}
  })
}

const colors={body:[218,155,116],jersey:[31,56,99],knickers:[226,178,75],socks:[243,240,235],shoes:[110,117,128],jeans:[57,95,136],top:[28,119,78]}
function sheet(data,views,width,height,path){
  const w=width*views.length,h=height
  const image=new Uint8ClampedArray(w*h*3).fill(217),depth=new Float32Array(w*h).fill(-Infinity)
  views.forEach(([clip,time,angle,football,hair,zoom=1],column)=>{
    const theta=angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta)
    const bones=pose(data,clip,time),camera=[s,0,-c],right=[-c,0,-s]
    const focus=zoom===1?[0,.935,clip==='drive'||clip==='sit'?-.21:0]:
      zoom===4?mean([bones[23].p,bones[24].p]):add(bones[5].p,[0,.027,0])
    const scale=height/1.94*zoom
    for(const name of ['body','eyes','eyebrows','lashes',data.hair[hair],'shoes',...(football?['knickers','socks','jersey']:['top','jeans'])]){
      const mesh=data.parts[name],{uv,index}=mesh
      const tex=colors[name]?null:texture(name)
      const vertices=skin(mesh,bones).map(({p,n},i)=>{
        const delta=sub(p,focus)
        const light=.49+.42*Math.max(0,dot(n,unit(add(add(camera,mul(right,-.65)),[0,1.3,0]))))+.12*n[1]
        return [(column+.5)*width+dot(delta,right)*scale,height*.5-delta[1]*scale,dot(delta,camera),light,uv[2*i],uv[2*i+1],mesh.print?.[2*i],mesh.print?.[2*i+1]]
      })
      for(let i=0;i<index.length;i+=3){
        const a=vertices[index[i]],b=vertices[index[i+1]],d=vertices[index[i+2]]
        const x1=b[0]-a[0],x2=d[0]-a[0],y1=b[1]-a[1],y2=d[1]-a[1],area=x1*y2-y1*x2
        if(!area)continue
        const left=Math.max(column*width,Math.ceil(Math.min(a[0],b[0],d[0]))),end=Math.min((column+1)*width-1,Math.max(a[0],b[0],d[0]))
        const top=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1]))),bottom=Math.min(h-1,Math.max(a[1],b[1],d[1]))
        for(let y=top;y<=bottom;y++)for(let x=left;x<=end;x++){
          const r=((x-a[0])*y2-(y-a[1])*x2)/area,t=((y-a[1])*x1-(x-a[0])*y1)/area
          if(r<0||t<0||r+t>1)continue
          const sample=k=>a[k]*(1-r-t)+b[k]*r+d[k]*t,z=sample(2),pixel=y*w+x
          if(z<=depth[pixel])continue
          let color=tex?tex(sample(4),sample(5)):colors[name]
          if(tex&&color[3]<83)continue
          if(name==='jersey'){
            const u=sample(6)%.5-.25,v=sample(7),sleeve=v>.59
            const x=u*1.2/(sleeve?.1016:.259),y=(v-(sleeve?.798:.315))*1.2/(sleeve?.1016:.259)
            if(Math.abs(y)<.5&&Math.abs(x)<.36&&(x<-.21&&y>0||x>-.17&&x<-.05||x<-.05&&y>-.09&&y<.045||
             x>.04&&(y>.37||Math.abs(y)<.066||y<-.37||y>0&&x<.18||y<0&&x>.22)))color=[255,255,255]
          }
          depth[pixel]=z
          for(let j=0;j<3;j++)image[3*pixel+j]=color[j]*sample(3)
        }
      }
    }
  })
  png(w,h,image,path)
}
const folder='/tmp/people-'+(process.argv[2]||'final')+'-'
for(const sex of ['man','woman']){
  const data=await decode(readFileSync(new URL('../assets/people/'+sex+'.bin',import.meta.url)))
  for(const sport of [false,true]){
    const views=[['idle',0,0],['idle',0,180],['idle',0,90],['idle',0,-40],['walk',.045,135],['drive',.1,80],['jog',.1,55],['sit',.1,-35]]
    sheet(data,views.map((v,i)=>[...v,sport,i%data.hair.length]),378,530,folder+sex+(sport?'-kit':'-tee')+'.png')
  }
  sheet(data,['idle','walk','drive','sit','jog'].map((clip,i)=>[clip,.05,[30,78,100,45,63][i],false,0,4]),330,430,folder+sex+'-hands.png')
  for(const clip of ['walk','jog'])sheet(data,Array.from({length:8},(_,i)=>[clip,i/8,83,true,0]),386,450,folder+sex+'-'+clip+'.png')
  sheet(data,data.hair.flatMap((_,i)=>[['idle',0,180,true,i,1],['drive',0,137,false,i,1]]),340,620,folder+sex+'-rear.png')
  sheet(data,data.hair.map((_,i)=>['idle',0,[0,35,160,-40][i],true,i,5]),380,480,folder+sex+'-head.png')
}
