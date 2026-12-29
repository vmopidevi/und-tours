import * as T from 'three';
import sky from './assets/sky.jpg';import bark from './assets/bark.jpg';import barkN from './assets/barkN.jpg';import grass from './assets/grass.jpg';import grassN from './assets/grassN.jpg';import litter from './assets/litter.jpg';
const images={},textures=new Map(),sources={sky,bark,barkN,grass,grassN,litter};
async function decode(src){const img=new Image();img.decoding='async';img.src=src;await img.decode();return img}
export async function preload(report=()=>{}){
 const files=Object.entries(sources);let done=0;
 await Promise.all(files.map(async ([name,src])=>{images[name]=await decode(src);report(++done,files.length)}));
}
export function image(name){return images[name]}
export function tex(name,u=1,v=u){
 // Independently adjustable UV transforms, one GPU image per sampler configuration.
 const original=textures.get(name)?.[0];
 const t=original?original.clone():new T.Texture(image(name));if(!name.endsWith('N'))t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);t.anisotropy=name==='sky'?1:6;t.needsUpdate=true;
 if(!textures.has(name))textures.set(name,[]);textures.get(name).push(t);return t
}
// On large, unmetered displays only, swap in full-resolution local textures
// after first paint. The compact originals stay usable if a download fails.
export function upgradeTextures(){
 const conn=navigator.connection;
 if(matchMedia('(any-pointer:coarse)').matches||conn?.saveData||/2g|3g/.test(conn?.effectiveType)||navigator.deviceMemory<4)return;
 const idle=()=>new Promise(done=>window.requestIdleCallback?requestIdleCallback(()=>done(),{timeout:2300}):setTimeout(done,200));
 setTimeout(async()=>{
  for(const name of ['grass','bark','litter','grassN','barkN']){
   if(document.hidden||document.querySelector('#quality')?.value==='light')return;
   await idle();try{const next=await decode('./detail/'+name+'.jpg');images[name]=next;
    const group=textures.get(name);if(group){
     // GPU storage is fixed at the first image's size. Release it, or the
     // larger picture is refused and the compact one stays on screen.
     for(const t of group)t.dispose();group[0].image=next;for(const t of group)t.needsUpdate=true}
   }catch{/* Optional detail only */}
  }
 },1800);
}
