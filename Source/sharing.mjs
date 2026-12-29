import {bounds,clamp,eye,floor,flyMin,pose,standAt} from './navigation.mjs';

// Preserve the V2 seven-number fragment. Only the camera and lighting belong
// in a link, never the incoming query string, userinfo or arbitrary fragment.
function fragment(p,light){
  return '#'+[p.x,p.y,p.z,p.yaw%(2*Math.PI),p.pitch,light,+p.flying]
    .map(v=>Number(v.toFixed(4))).join(',');
}
const home=fragment(pose(0),0),homeUpright=fragment(standAt(0,true),0);
export const inscription=()=>({...pose(6),x:-40.15,y:eye+floor(-40.15,pose(6).z),pitch:.33});
// The carving stays a first-person view until the visitor steps away from it.
export const atCarving=(p,reach=.35)=>{const c=inscription();return !p.flying&&!p.ride&&Math.hypot(p.x-c.x,p.z-c.z)<reach};
const memorialHash=fragment(standAt(6),1),inscriptionHash=fragment(inscription(),1);
export function viewHash(p,light){
  const hash=fragment(p,light);return hash===home||hash===homeUpright?'':hash===memorialHash?'#memorial':hash===inscriptionHash?'#inscription':hash;
}
export function readView(hash){
  if(hash==='#memorial'||hash==='#inscription')return {light:1,camera:hash==='#memorial'?standAt(6):inscription()};
  if(!hash||hash.length>128||hash[0]!=='#')return null;
  const fields=hash.slice(1).split(',');
  if(fields.length!==7||!fields.every(v=>/^-?\d{1,10}(?:\.\d{1,8})?$/.test(v)))return null;
  const [x,y,z,yaw,pitch,light,air]=fields.map(Number);
  if(x<bounds.west||x>bounds.east||z<bounds.north||z>bounds.south||
    ![0,1].includes(air)||![0,1,2].includes(light))return null;
  return {light,camera:{x,z,y:air?clamp(y,flyMin(x,z),180):eye+floor(x,z),yaw:yaw%(2*Math.PI),
    pitch:clamp(pitch,-1.49,1.49),flying:!!air}};
}
export function shareURL(location,p,light){
  if(!['https:','http:'].includes(location.protocol))return null;
  return location.origin+location.pathname+viewHash(p,light);
}

async function copy(url){
  try{await navigator.clipboard.writeText(url);return true}catch{}
  // Local HTTP previews and older browsers may not have the Clipboard API.
  const field=document.createElement('textarea'),focused=document.activeElement;
  field.readOnly=true;field.value=url;field.style.cssText='position:fixed;left:-9999px;top:0;font-size:16px';
  document.body.append(field);
  try{field.select();field.setSelectionRange(0,url.length);return !!document.execCommand('copy')}
  catch{return false}
  finally{field.remove();focused?.focus({preventScroll:true})}
}
export function setupSharing(button,notice,tap,getURL){
  if(!button)return;
  button.hidden=!getURL();
  if(button.hidden)return;
  let timer;
  function say(text){
    if(!notice)return;
    clearTimeout(timer);notice.hidden=false;notice.textContent=text;
    timer=setTimeout(()=>{notice.hidden=true;notice.textContent=''},4000);
  }
  tap(button,async()=>{
    const url=getURL();
    if(!url)return;
    const data={title:'God Quad at Notre Dame',url};
    try{
      if(navigator.share&&(!navigator.canShare||navigator.canShare(data))){
        await navigator.share(data);return;
      }
    }catch(err){if(err?.name==='AbortError')return}
    if(await copy(url))say('Link to this view copied.');
    else if(location.href===url)say('Copy this view’s link from the address bar.');
    else say('Unable to copy the link. Check clipboard access.');
  });
}
