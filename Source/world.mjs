import {architecturePass} from './landmark-kit.mjs';
let prepareArchitecture;
import {stableShadows,softenFoliage,resolveFrame,staticPass,rehearse} from './stability.mjs';
import {autumn} from './autumn.mjs';
import * as T from 'three';
import geo from './data/core.geojson';
import {setup,toMap} from './campus.mjs';
import {addBasilica} from './basilica.mjs';
import {addMain} from './main.mjs';
import {addWarMemorial} from './war-memorial.mjs';
import {addHalls} from './halls.mjs';
import {ground} from './ground.mjs';
import {grove} from './grove.mjs';
import {light} from './light.mjs';
import {water} from './water.mjs';
import {details} from './detail.mjs';
import {field} from './field.mjs';
import {navigation,pose,standAt,advance,glide,places,placeLabel,landAt,outside,openHeading,pins,rise,mapPoint,worldPoint,flyMin,clamp,floor,pull} from './navigation.mjs';

import {BASILICA,memorialApproach} from './landmark-plan.mjs';
import {stairAt} from './terrain.mjs';
import {adaptive} from './adaptive.mjs';
import {readout,wanted as timed} from './perf.mjs';
import {modes,modeFor,modeOf,pick,driving,mph,seesSelf,readEyes,viewKey} from './modes.mjs';
import * as shared from '#three';
import {drawPlan,dial,inside,MAP} from './map.mjs';
import {viewHash,readView,shareURL,setupSharing,inscription,atCarving} from './sharing.mjs';

const $=s=>document.querySelector(s),view=$('#view'),ui=$('#ui'),menu=$('#places'),plan=$('#plan');
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.24,1550),P=cam.position;
const quality=$('#quality'),coarse=matchMedia('(any-pointer:coarse)').matches,budget=adaptive(coarse);
const p=pose(0),keys=new Set(),stick=$('#stick'),knob=$('#stick i');
const {length,sample}=setup(geo);
let renderer,lighting,land,trees,lamps,nav,resolve,counts={};
let dirty=true,last=0,mode=0,drag=null,thumb=null,lifter=null,joy=[0,0],lift=0,prior=null;
let pace=1;const motion={},calm=matchMedia('(prefers-reduced-motion: reduce)');
let lent=false,sizeDue=0,looking=false,failed=false,round=null;
// The second file, once someone has asked for a ride or the character.
let extras=null,fetching=null,arriving=null,wanted='',speedShown=-1;
// Their own choice of first person, and whether they are at the carving.
let eyes=readEyes(k=>localStorage.getItem(k)),close=false;
const closetOpen=()=>!!extras?.wardrobe.isOpen;
function fail(message){
  if(failed)return;
  failed=true;stop();$('#load').classList.remove('off');
  if(window.walkError)window.walkError(message);
  else ($('#load p')||$('#load')).textContent=message;
}
function stage(fraction,text){
  window.walkProgress?.(fraction,text);
  // Let the loading screen paint before the next synchronous construction pass.
  return globalThis.scheduler?.yield?.() ?? new Promise(done=>setTimeout(done,0));
}
async function initialize(){
  await stage(.76,'Preparing the light');
  stableShadows();
  // The antialiased picture is resolveFrame's own; the canvas only shows it.
  const context=view.getContext('webgl2',{alpha:true,antialias:false,depth:true,powerPreference:'high-performance'});
  if(!context)return fail('WebGL 2 is unavailable. Enable hardware acceleration or try another browser.');
  view.addEventListener('webglcontextlost',event=>{
    event.preventDefault();if(restored)save();fail('The graphics connection was lost. Reload the walk to return to this view.');
  });
  renderer=new T.WebGLRenderer({canvas:view,context,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  view.style.width=view.style.height='100%';
  budget.select(quality?.value||'auto',performance.now());resize();
  expectVisitor();
  lighting=light(renderer,scene);
  await stage(.81,'Planting God Quad');if(failed)return;
  land=ground(scene,geo);land.wet=water(scene,geo);
  await stage(.84,'Planting the trees');if(failed)return;
  trees=grove(scene,land);
  await stage(.87,'Building the Dome and Basilica');if(failed)return;
  const startModels=scene.children.length;
  addMain(scene);
  await stage(.88,'Building the Basilica');if(failed)return;
  addBasilica(scene,{memorial:false});
  await stage(.89,'Carving the memorial door');if(failed)return;
  addWarMemorial(scene);
  await stage(.90,'Building the halls');if(failed)return;
  addHalls(scene,geo);
  const architecture=scene.children.slice(startModels);
  // Localized falloff on the recessed porch and the east portal at twilight.
  const porchLight=new T.PointLight(0xffc58a,0,6.4);porchLight.position.set(2,6.07,20.01);
  const eastLight=new T.PointLight(0xffd3a0,0,7.3);eastLight.position.set(-40.56,4.14,32);
  porchLight.name=eastLight.name='Entrance pool';scene.add(porchLight,eastLight);
  await stage(.92,'Finishing the quad');if(failed)return;
  lamps=details(scene,land,trees);field(scene);
  await stage(.93,'Tracing the paths');if(failed)return;
  nav=navigation(land,trees,architecture);prepareArchitecture=architecturePass(architecture);softenFoliage(scene);resolve=resolveFrame(renderer);
  const wind=autumn(scene,trees);
  const sortOpaque=staticPass(scene,renderer);
  // While the graphics chip prepares the campus, the visitor gets ready too.
  meetVisitor();
  if(renderer.extensions.has('KHR_parallel_shader_compile')){
    await stage(.96,'Preparing the materials');if(failed)return;
    await renderer.compileAsync(scene,cam);if(failed)return;sortOpaque();
  }
  await rehearse(renderer,scene,cam,resolve,done=>stage(.96+.01*Math.min(1,done)));if(failed)return;
  await stage(.97,'Drawing your view');if(failed)return;
  restore();restored=true;bindControls();debugTools();
  let hasPainted=false;
  const frame=t=>{
    if(failed)return;
    try{
      const drew=tick(t,wind);meter?.frame(t,drew);
      if(!hasPainted&&context.isContextLost())return fail('The graphics connection was lost. Reload the walk to try again.');
      hasPainted=true;requestAnimationFrame(frame);
    }catch(error){console.error(error);fail('Unable to draw the scene. Reload the walk or try another browser.')}
  };
  meter=readout({document,search:location.search,stats:renderStats,mount:ui});
  frame(performance.now());if(failed)return;
  window.walkProgress?.(1,'Ready');$('#load').classList.add('off');cleared=performance.now();meter?.ready(cleared);hint(10000);
  return true;
}
let lensKick=0,meter=null,restored=false; // Until then the address still holds the view asked for.
function updateLens(){
  const narrow=clamp((1.1-cam.aspect)/.52,0,1);
  // A slightly wider lens on the west walk keeps the cross and the threshold
  // together. Blend by world position, including restored URLs, not jump ID.
  const west=clamp((-p.x-18)/16,0,1)*clamp((p.z-36)/28,0,1);
  const own=50+narrow*16+7*west*(1-narrow),out=extras?.visible?extras.lens.out:0;
  const fov=p.flying?43+narrow*22:own+((p.ride?54+narrow*13:55+narrow*10+(extras?.lens.lookUp(p.pitch)??0)*9)-own)*out*out*(3-2*out);
  const near=p.flying?1.2:.24;
  const kick=p.flying?0:lensKick;
  if(cam.fov!==fov+kick||cam.near!==near){cam.near=near;cam.fov=fov+kick;cam.updateProjectionMatrix()}
}
function resize(){
  // The picture's own size: on iOS the keyboard shrinks innerHeight, not the view.
  const w=Math.max(1,view.clientWidth||innerWidth),h=Math.max(1,view.clientHeight||innerHeight);
  const ratio=budget.ratio(w,h,devicePixelRatio||1,renderer.capabilities.maxTextureSize);
  // Never clear a visible canvas from the resize event. Commit once, just
  // before rendering, and keep the previous frame stretched while resizing.
  const width=Math.max(1,Math.floor(w*ratio)),height=Math.max(1,Math.floor(h*ratio));
  if(view.width!==width||view.height!==height){
    if(w*ratio<1||h*ratio<1)renderer.setDrawingBufferSize(width,height,1);
    else renderer.setDrawingBufferSize(w,h,ratio);
  }
  round?.measure();cam.aspect=w/h;updateLens();cam.updateProjectionMatrix();sizeDue=Infinity;dirty=true;
}
let sayTimer;
function say(text,ms=2600){
  const n=$('#notice');clearTimeout(sayTimer);n.hidden=false;n.textContent=text;
  sayTimer=setTimeout(()=>{n.hidden=true;n.textContent=''},ms);
}
// One line on how to use the current mode. Moving puts it away, but never
// before there was time to read it.
let hintTimer,hintSince=0;
function hint(ms=6000){
  const m=modes.find(m=>m.id===modeOf(p)),n=$('#hint'),keys=n.querySelector('.keys');
  keys.textContent='';for(const [key,text] of m.keys){const s=document.createElement('span');if(key){const k=document.createElement('kbd');k.textContent=key;s.append(k,' ')}s.append(text);keys.append(s)}
  n.querySelector('.touch').textContent=m.touch;
  n.classList.remove('gone');hintSince=performance.now();clearTimeout(hintTimer);hintTimer=setTimeout(hideHint,ms,true);
}
function hideHint(now){
  const n=$('#hint');if(n.classList.contains('gone'))return;
  const left=2200-(performance.now()-hintSince);
  if(now===true||left<=0){clearTimeout(hintTimer);n.classList.add('gone')}
  else{clearTimeout(hintTimer);hintTimer=setTimeout(hideHint,left,true)}
}
function stop(){
  keys.clear();drag=thumb=lifter=null;joy=[0,0];lift=0;looking=false;for(const k in motion)motion[k]=0;knob.style.transform='';last=0;
  budget.reset(performance.now());
}
function setPace(next=pace===1?2:1){
  pace=next;ui.classList.toggle('brisk',pace===2);
  for(const b of $('#pace').children)b.setAttribute('aria-pressed',String(Number(b.dataset.pace)===pace));
  try{sessionStorage.setItem('pace',pace)}catch{/* Private or offline viewers may refuse storage. */}
}
function toggleMenu(on=menu.hidden){
  const inMenu=menu.contains(document.activeElement),was=!menu.hidden&&document.activeElement!==view&&document.activeElement!==$('#dial');
  menu.hidden=!on;ui.classList.toggle('open',on);$('#dial').setAttribute('aria-expanded',String(on));
  if(on){ui.classList.remove('off');stop();hideHint(true);drawMap();menu.scrollTop=0}
  else if(inMenu||was)view.focus({preventScroll:true});
}
// --- Rides and the character ---------------------------------------------
const extrasFile=()=>WEB_EDITION?import(EXTRAS_URL):import('./extras/entry.mjs');
// The visitor's own body downloads behind the launch screen, once everything
// the first view needs is already here. Nothing waits for it.
function expectVisitor(){
  if(eyes)return;
  arriving=extrasFile().then(m=>m.arrive(shared,renderer));arriving.catch(()=>{});
}
// If it is late, the camera eases back to it. If it never comes, the walk
// simply stays in first person.
function meetVisitor(){
  if(eyes)return;
  fetchExtras().then(()=>{if(!failed)presence(performance.now()-cleared>150)}).catch(error=>console.info('Staying in first person:',error?.message));
}
// When the launch screen began to fade. It still covers the view for a moment.
let cleared=Infinity;
// Show or hide the character to match where the visitor is and what they chose.
function presence(ease=false){
  if(!extras)return;
  const on=seesSelf({flying:p.flying,ride:p.ride,eyes,close});
  extras.walk(on,p,ease);dirty=true;faceButton();
}
function faceButton(){
  const on=!!extras&&seesSelf({flying:p.flying,ride:p.ride,eyes,close}),b=$('#self');
  b.setAttribute('aria-pressed',String(on));b.title=(on?'First person':'See yourself')+' (V)';
}
function fetchExtras(){
  fetching??=(async()=>{
    const {open}=await extrasFile(),body=arriving;arriving=null;
    const onPath=(x,z)=>land.sheet.clear(x,z,.3)<.05;
    const kit=await open({T:shared,scene,cam,renderer,arriving:body,nav,floor,onPath,calm,
      panel:$('#closet'),changed(){dirty=true},closed:()=>openCloset(false)});
    kit.light(mode);await kit.warm();kit.light(mode); // It may have changed meanwhile.
    extras=kit;if(window.campusDebug)window.campusDebug.extras=extras;return extras;
  })().catch(error=>{fetching=null;throw error});
  return fetching;
}
// Ask for the second file, say so if it takes a moment, and give up politely.
async function withExtras(button,what,then){
  const mine=wanted=what+Math.random();button?.setAttribute('aria-busy','true');
  const slow=setTimeout(()=>say(what,20000),250);
  try{await fetchExtras();if(wanted===mine&&!failed)then()}
  catch(error){console.error(error);if(wanted===mine)say('That did not load. Check the connection and try again.',4200)}
  finally{clearTimeout(slow);button?.removeAttribute('aria-busy');if($('#notice').textContent===what)say('',1)}
}
function getOff(){if(p.ride){extras.leave(p);p.ride='';lensKick=0}}
function getOn(id){
  // Straight from the air, a ride waits where the visitor took off.
  if(p.flying){if(prior&&Math.hypot(prior.x-p.x,prior.z-p.z)<.01)Object.assign(p,prior.from);else landAt(p,nav,p.x,p.z);p.pitch=.06;prior=null}
  if(p.ride)getOff();
  const held=[thumb,joy];
  if(!extras.enter(id,p)){presence();sync();return say('There is no room for that here. Try from a walk or the lawn.',3600)}
  p.ride=id;sync();[thumb,joy]=held;hint();
}
// V and the person button: the visitor's own eyes, or back behind them.
function seeSelf(on=!(extras&&seesSelf({eyes,close}))){
  if(p.flying||p.ride||closetOpen())return;
  eyes=!on;if(on)close=false;
  try{localStorage.setItem(viewKey,eyes?'first':'self')}catch{/* Private viewers may refuse storage. */}
  if(on)withExtras($('#self'),'Getting you dressed',()=>presence(true));else presence(true);
}
function openCloset(on){
  if(on){if(p.flying)travel('walk');toggleMenu(false);withExtras($('#you'),'Opening the closet',()=>{extras.wardrobe.show(true);ui.classList.add('dressing');extras.closet(true,p);stop();hideHint(true);dirty=true})}
  else if(closetOpen()){extras.wardrobe.show(false);ui.classList.remove('dressing');extras.closet(false,p);dirty=true}
}
// A phone has no room beside its buttons for the door's full inscription.
const narrow=matchMedia('(max-width:539px)');
function subtitle(label){
  const text=p.flying?'Aerial view':label!=='War Memorial'?'Notre Dame, IN':narrow.matches?'Basilica east door':'God Country Notre Dame';
  if($('#overline').textContent!==text)$('#overline').textContent=text;
}
function sync(){
  stop();toggleMenu(false);openCloset(false);ui.classList.toggle('flying',p.flying);ui.classList.toggle('riding',!!p.ride);speedShown=-1;
  const now=modeOf(p);for(const b of $('#modes').children)b.setAttribute('aria-pressed',String(b.dataset.mode===now));
  subtitle(placeLabel(p));
  // Riding has an easy and a fast setting; only walking truly doubles.
  const words=p.ride?['Easy','Fast']:['1×','2×'],says=p.ride?['Easy speed','Fast']:['Normal speed, 1×','Double speed, 2×'];
  [...$('#pace').children].forEach((b,i)=>{b.textContent=words[i];b.setAttribute('aria-label',says[i])});
  updateLens();dirty=true;
}
// Say why the way ahead is closed when nothing in the picture shows it.
let halted=0,toldAt=-1e9;
function explain(t,dt,push,yaw,speed){
  if(!push||speed>.35){halted=0;return}
  halted+=dt;if(halted<.35||t-toldAt<7000)return;
  const ux=Math.sin(yaw)*push,uz=-Math.cos(yaw)*push,x=p.x+ux*2.6,z=p.z+uz*2.6;
  if(outside(x,z)){toldAt=t;say('This is as far as the walk goes for now.',3200)}
  else if(p.ride&&[1.2,2,2.8,3.6].some(d=>floor(p.x+ux*d,p.z+uz*d)>.01||stairAt(p.x+ux*d,p.z+uz*d))&&floor(p.x,p.z)<.01){toldAt=t;say(p.ride==='cart'?'The cart can’t take this. Get off and walk.':'Steps ahead. Get off and walk.',3600)}
}
function jump(i){
  if(!Number.isInteger(i)||!places[i])return;
  const ride=p.ride;if(ride)getOff();
  Object.assign(p,standAt(i,innerWidth<innerHeight*.8));prior=null;close=false;
  if(!p.flying)landAt(p,nav,p.x,p.z);
  // A ride comes along to the next stop.
  if(ride&&!p.flying)getOn(ride);else{presence();sync()}
}
function flight(on=!p.flying){
  if(on===p.flying)return;
  getOff();close=false;
  if(on){
    const up=rise(p);prior={from:{...p},x:up.x,z:up.z};Object.assign(p,up);
  }else if(prior&&Math.hypot(prior.x-p.x,prior.z-p.z)<.01){Object.assign(p,prior.from);prior=null}
  else{
    landAt(p,nav,p.x,p.z);p.pitch=.115;prior=null;
    if(p.z<31&&Math.abs(p.x-2)<6)p.pitch=.03;
    if(memorialApproach(p.x,p.z))faceMemorial();
  }
  // A thumb already on the stick keeps steering through the change.
  const held=[thumb,joy];presence();sync();[thumb,joy]=held;hint();
}
// Keys toggle. Buttons on screen choose, so a lit one stays lit.
function travel(id,toggle=true){
  const now=modeOf(p),next=toggle?pick(id,now):id;wanted='';
  if(next===now){toggleMenu(false);openCloset(false);return}
  if(next==='aerial')return flight(true);
  if(next==='walk'){if(p.flying)return flight(false);const held=[thumb,joy];getOff();presence();sync();[thumb,joy]=held;hint();return}
  withExtras($(`[data-mode=${next}]`),next==='cart'?'Bringing the cart around':'Unfolding the scooter',()=>getOn(next));
}
function faceMemorial(){
  const m=BASILICA.memorial;
  p.yaw=Math.atan2(m.doorX-p.x,p.z-m.axisZ);p.pitch=.235;
}
function lightMode(i){
  mode=i;lent=false;lamps(i);extras?.light(i);
  scene.traverse(m=>{
    if(m.name==='Entrance pool'){m.intensity=i===2?8.5:0;return}
    if(!['Main Building / glass','Basilica / glass','Main Building / gold','Main Building / gilt'].includes(m.name)||!m.material?.emissive)return;
    m.material.emissive.set(0xffad37);m.material.emissiveIntensity=i===2?(m.name.endsWith('glass')?.8:.10):0;
  });
  ui.dataset.light=i;$('#light').value=i;const label=lighting.change(i);$('#clock span').textContent=label;
  $('#clock').setAttribute('aria-label',label+'. Change light');dirty=true;
}
function save(){
  if(!['http:','https:','file:'].includes(location.protocol))return;
  const hash=viewHash(p,mode);
  const url=new URL(location.href);url.hash=hash;url.username=url.password='';url.search=timed(location.search)?'?perf':''; // Kept, so that a reload can be timed too.
  if(url.href===location.href)return;
  try{history.replaceState(history.state,'',url.href)}catch{/* Some offline viewers disallow history writes. */}
}
function restore(){
  const state=readView(location.hash);
  if(!state){if(mode!==0)lightMode(0);jump(0)}
  else{
    getOff();prior=null;Object.assign(p,state.camera);
    if(!p.flying)landAt(p,nav,p.x,p.z);
    close=atCarving(p);presence();
    if(mode!==state.light)lightMode(state.light);sync();
  }
  save();
}
function drawMap(){drawPlan(plan.getContext('2d'),land,trees,p,plan.clientWidth>250)}
function bindControls(){
  addEventListener('resize',()=>{sizeDue=performance.now()+120;budget.reset(sizeDue)});
  sizeDue=0; // The viewport may have changed while the landmarks were built.
  addEventListener('hashchange',restore);setInterval(save,1000);
  quality?.addEventListener('focus',stop);
  quality?.addEventListener('change',()=>{
    budget.select(quality.value,performance.now());sizeDue=0;
  });
  setupSharing($('#share'),$('#notice'),tap,()=>{save();return shareURL(location,p,mode)});
  tap($('#you'),()=>openCloset(!closetOpen()));tap($('#self'),()=>seeSelf());
  // The memorial faces away from the low sun, so that stop opens at midday. It
  // is only a loan: golden hour comes back unless the visitor chose otherwise.
  function visit(i){
    if(i===6&&mode===0){lightMode(1);lent=true}else if(i!==6&&lent){lightMode(0)}
    jump(i);save();
  }
  for(const [i,d] of places.entries()){
    const btn=document.createElement('button');btn.innerHTML=`<b>${i+1}</b>${d[0]}`;if(i===6){btn.title='War Memorial: God Country Notre Dame';btn.innerHTML='<b>7</b><span>War Memorial<small>God Country Notre Dame</small></span>'}btn.onclick=()=>visit(i);$('#dest').append(btn);
  }
  $('#doorView').onclick=()=>{
    if(p.x < -38)return visit(6);
    getOff();Object.assign(p,inscription());prior=null;landAt(p,nav,p.x,p.z);close=true;presence();hideHint();sync();save();
  };
  plan.onclick=e=>{
    const b=plan.getBoundingClientRect(),[x,z]=worldPoint((e.clientX-b.left)*MAP[0]/b.width,(e.clientY-b.top)*MAP[1]/b.height);
    const i=pins.findIndex(d=>Math.hypot(x-d[0],z-d[1])<11.7);if(i>=0)return visit(i);
    // On a landmark itself, go to its viewpoint, not a spot against its wall.
    const on=land.blocks.find(b=>inside(x,z,b.rings))?.name;
    if(on==='Main Building')return visit(1);if(on==='Basilica of the Sacred Heart')return visit(2);
    const ride=p.ride;getOff();landAt(p,nav,x,z);prior=null;close=false;
    const basil=p.x< -30&&p.z>40&&p.z<150,tx=basil?-61.7:2,tz=basil?65:-12;
    p.yaw=openHeading(nav,p.x,p.z,Math.atan2(tx-p.x,p.z-tz));p.pitch=.155;if(memorialApproach(p.x,p.z))faceMemorial();
    if(ride)getOn(ride);else{presence();sync()}
  };
  tap($('#dial'),e=>{toggleMenu();if(e.type==='click'&&!e.detail&&!menu.hidden)$('#shut').focus()});
  $('#shut').onclick=e=>{toggleMenu(false);if(e.detail===0)$('#dial').focus()};
  $('#home').onclick=$('#homeToo').onclick=()=>visit(0);
  // Browsers send no click for a second finger while the first one holds the
  // stick, so those act when the finger lifts. Everything else is a click.
  function tap(button,act){
    let at=-1e4;
    button.addEventListener('pointerup',e=>{if(e.isPrimary||document.elementFromPoint(e.clientX,e.clientY)?.closest('button')!==button)return;at=e.timeStamp;act(e)});
    button.addEventListener('click',e=>{if(e.timeStamp-at>700){act(e);if(e.detail)view.focus({preventScroll:true})}});
  }
  for(const b of $('#modes').children)tap(b,()=>travel(b.dataset.mode,false));
  round=dial($('#dial'),land,trees);
  const nextLight=()=>{lightMode((mode+1)%3);if(!$('#clock span').offsetWidth)say($('#clock span').textContent,1600)};
  tap($('#clock'),nextLight);
  for(const b of $('#pace').children)tap(b,()=>setPace(Number(b.dataset.pace)));
  try{if(sessionStorage.getItem('pace')==='2')setPace(2)}catch{/* Start at 1x. */}
  $('#light').onchange=e=>{lightMode(Number(e.target.value));save()};
  function showUI(){ui.classList.remove('off');say('',1)}
  function hideUI(){toggleMenu(false);ui.classList.toggle('off');view.focus({preventScroll:true});stop();if(!ui.classList.contains('off'))say('',1);else say(coarse?'Tap the view to bring the controls back':'Click the view or press H to bring the controls back',3200)}
  tap($('#hide'),hideUI);

  addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey){keys.clear();return}
    if(failed||e.defaultPrevented||e.isComposing||e.target.isContentEditable||(e.code!=='Escape'&&e.target.closest?.('select,input,textarea')))return;
    const k=e.code;
    if(k.startsWith('Arrow')||(k==='Space'&&(p.flying||p.ride)&&!e.target.closest?.('button,a')))e.preventDefault();
    if(e.repeat)return;
    if(k==='Escape'){ui.classList.remove('off');toggleMenu(false);openCloset(false);return}
    if(modeFor(k))return travel(modeFor(k).id);
    if(k==='KeyM'){toggleMenu();if(!menu.hidden)$('#shut').focus();return}
    if(k==='KeyT')return nextLight();
    if(k==='Home'||k==='Backspace')return visit(0);
    if(k==='KeyV')return seeSelf();
    if(k==='KeyX')return setPace();
    if(k==='KeyH')return hideUI();
    if(/^Digit[1-7]$/.test(k))return visit(Number(k.at(-1))-1);
    if(menu.hidden&&(/^(Key[WASDEQIJKL]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(k)||(k==='Space'&&!e.target.closest?.('button,a'))))keys.add(k);
  });
  // Only someone moving by Tab needs to see that the view has focus.
  let tabbed=false;addEventListener('keydown',e=>{
    tabbed=e.code==='Tab';
    if(!tabbed||menu.hidden)return;
    const stops=[...menu.querySelectorAll('button,select')].filter(n=>n.offsetWidth),first=stops[0],last=stops.at(-1),now=document.activeElement;
    if(!menu.contains(now)||now===(e.shiftKey?first:last)){e.preventDefault();(e.shiftKey?last:first).focus()}
  },true);
  view.addEventListener('focus',()=>view.classList.toggle('ring',tabbed));view.addEventListener('pointerdown',()=>view.classList.remove('ring'));
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',stop);
  addEventListener('pagehide',()=>{stop();save()});
  document.addEventListener('visibilitychange',()=>{stop();if(document.hidden)save();else dirty=true});
  function capture(target,e){
    // Independent pointer IDs permit simultaneous steering, looking and lift.
    if(e.button!==0||failed)return false;
    try{target.setPointerCapture(e.pointerId);return true}catch{return false}
  }
  view.oncontextmenu=e=>e.preventDefault();
  view.onpointerdown=e=>{
    if(!menu.hidden){toggleMenu(false);return}
    if(drag||!capture(view,e))return;
    view.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
  };
  view.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);
    const touch=e.pointerType==='touch',mult=(touch?1.98:1.6)/clamp(innerHeight,420,960);
    // A portrait phone is narrow: turning around should not take four swipes.
    const across=dx*mult*(touch&&innerHeight>innerWidth?1.4:1);
    pull(p,p.ride||closetOpen()?extras.lens:null,across,dy*mult);
    looking=dirty=true;if(drag.d>3)hideHint();
  };
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.d<5&&e.type==='pointerup'&&ui.classList.contains('off'))showUI();drag=null;
  };
  function steer(e){
    const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2;
    const r=Math.hypot(x,z),range=b.width*.32,gain=clamp((r-4)/(range-4),0,1)/(r||1);
    joy=[x*gain,-z*gain];knob.style.transform=`translate(${joy[0]*range}px,${-joy[1]*range}px)`;
  }
  stick.onpointerdown=e=>{if(thumb!==null||!capture(stick,e))return;thumb=e.pointerId;steer(e)};
  stick.onpointermove=e=>{if(thumb===e.pointerId)steer(e)};
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(thumb===e.pointerId){thumb=null;joy=[0,0];knob.style.transform=''}
  };
  document.querySelectorAll('#lift button').forEach((button,i)=>{
    button.onpointerdown=e=>{if(lifter!==null||!capture(button,e))return;lifter=e.pointerId;lift=i===0?1:-1};
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===lifter){lifter=null;lift=0}};
  });
}
const down=(a,b)=>Number(keys.has(a)||keys.has(b));
function tick(t,wind){
  let moving=looking;looking=false;
  const dt=last?clamp((t-last)/1000,0,.18):0;last=t;
  const driver=!!p.ride&&menu.hidden&&!closetOpen();
  if(!p.ride&&menu.hidden&&!closetOpen()&&(keys.size||joy[0]||joy[1]||lift||Object.values(motion).some(Boolean))){
    const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joy[1];
    const side=down('KeyD')-down('KeyA')+joy[0];
    const turn=down('ArrowRight','KeyL')-down('ArrowLeft','KeyJ');
    const up=down('KeyE','Space')-down('KeyQ')+lift,look=down('KeyI')-down('KeyK');
    const eased=glide(motion,{forward,side,turn,look,lift:p.flying?up:0},dt,!calm.matches);
    if(Object.values(eased).some(Boolean)){
      const input={...eased,fast:down('ShiftLeft','ShiftRight'),pace};
      const n=Math.max(1,Math.ceil(dt*90));
      const x0=p.x,z0=p.z;for(let j=0;j<n;j++)advance(p,nav,input,dt/n);
      if(!p.flying)explain(t,dt,Math.sign(Math.round(forward)),p.yaw,dt?Math.hypot(p.x-x0,p.z-z0)/dt:9);
      moving=dirty=true;hideHint();
    }
  }
  // Walking away from the carving brings the character back.
  if(close&&!atCarving(p,1.3)){close=false;presence(true)}
  if(extras?.visible&&!p.flying){
    // Drive in small steps so a slow phone and a fast laptop take the same line.
    const input=driver?driving({forward:down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joy[1],side:down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),thumb:joy[0],
      brake:keys.has('Space'),fast:down('ShiftLeft','ShiftRight'),pace}):{throttle:0,steer:0,brake:p.ride?1:0,boost:0};
    if(driver){const lx=down('KeyL')-down('KeyJ'),ly=down('KeyI')-down('KeyK');if(lx||ly)extras.lens.turn(lx*1.9*dt,ly*1.2*dt)}
    if(extras.step(p,input,dt)){dirty=true;if(p.ride){moving=true;if(input.throttle)hideHint()}}
    if(p.ride)explain(t,dt,Math.sign(input.throttle),p.yaw,extras.speed);
    if(dirty)extras.update(p,dt);
  }
  const adapt=budget.sample(t,moving&&menu.hidden&&!document.hidden&&sizeDue===Infinity);
  if(adapt||t>=sizeDue)resize();
  if(menu.hidden&&wind(t,dirty,p))dirty=true;
  const drew=dirty;
  if(dirty){
    if(extras?.visible&&!p.flying)lensKick=extras.camera(cam,p,dt);
    else{lensKick=0;P.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,-p.yaw,0,'YXZ')}
    updateLens();lighting.follow(P,t);
    prepareArchitecture(cam,renderer.shadowMap.needsUpdate);
    trees.update(P,budget.stats().mobile?.6:1);
    resolve.begin();renderer.render(scene,cam);counts={...renderer.info.render};resolve.end();
    round?.update(p);
    if(p.ride){const n=mph(extras.speed);if(n!==speedShown){speedShown=n;$('#speed b').textContent=n}}
    const label=placeLabel(p),door=$('#doorView');
    const show=!p.flying&&!p.ride&&!closetOpen()&&label==='War Memorial'&&Math.abs(p.z-BASILICA.memorial.axisZ)<4.1;
    if(door.hidden===show)door.hidden=!show;
    if(show){const action=p.x<-38?'View full doorway':'See inscription';if(door.textContent!==action)door.textContent=action}
    if($('#place').textContent!==label)$('#place').textContent=label;
    subtitle(label);
    if(!menu.hidden)drawMap();dirty=!!closetOpen()||!!(extras?.visible&&!p.flying&&extras.lens.busy);
  }
  return drew;
}
function renderStats(){
  return {...budget.stats(),pixelRatio:renderer.getPixelRatio(),resolution:[view.width,view.height]};
}
function debugTools(){
  window.campusDebug={
    extras,view:()=>({eyes,close,self:!!extras?.visible,out:extras?.lens.out}),
    quality:renderStats,pace:setPace,
    stats:()=>({...counts,...renderStats(),position:[p.x,p.y,p.z],lonlat:toMap([p.x,p.y,p.z]),yaw:p.yaw,pitch:p.pitch,fov:cam.fov,trees:trees.length,mode,pace,flying:p.flying,blocked:nav.blocked(p.x,p.z),floor:floor(p.x,p.z)}),
    testPath:()=>Array.from({length:Math.ceil(length)+1},(_,i)=>sample(i)).filter(([x,,z])=>nav.blocked(x,z)).length,
    starts:()=>places.map(([name,x,z,,,,alt])=>[name,alt?`flight at ${alt}m`:nav.blocked(x,z)]),
    three:{scene,cam,renderer,resolve:()=>resolve.end(),begin:()=>resolve.begin(),trees,prepare:()=>prepareArchitecture(cam,false)},
    jump,flight,travel,seeSelf,openCloset,load:fetchExtras,ride:()=>extras?.state&&{...extras.state},modes:modes.map(m=>m.id),blocked:nav.blocked,safe:nav.safe,floor,light:lightMode,
    move(dx,dz){if(!p.flying&&Number.isFinite(dx+dz)&&Math.hypot(dx,dz)<1000){nav.move(p,dx,dz);dirty=true}return [p.x,p.y,p.z]},
    land(x,z){landAt(p,nav,x,z);prior=null;sync();return [p.x,p.y,p.z]}
  };
}
export const ready=initialize().catch(error=>{
  console.error(error);
  fail('Unable to start 3D graphics. Enable WebGL 2 and reload the walk.');
});
