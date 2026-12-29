// Safari's engine at phone sizes: the loading picture, titles, the character
// panel, the jersey number, two thumbs, the notch and the speed readout.
//   cd Source && npm run check:phone [-- http://127.0.0.1:4267/ [folder for screenshots]]
// Needs playwright-core and its WebKit. It is not a dependency of this project:
// install it in Source with `npm install --no-save playwright-core`, or point
// PLAYWRIGHT at a package.json that has it. If it is missing this FAILS
// rather than passing quietly.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const need=createRequire(process.env.PLAYWRIGHT??new URL('../Source/package.json',import.meta.url)),{webkit}=need('playwright-core');
const url=process.argv[2]??'http://127.0.0.1:4267/',folder=process.argv[3],executablePath=process.env.WEBKIT;
if(folder)fs.mkdirSync(folder,{recursive:true});
const browser=await webkit.launch(executablePath?{executablePath}:{});
const late=setTimeout(()=>{console.error('Timed out');process.exit(1)},110000);
// roomy: the whole panel must fit. tiny only has to say that it scrolls.
const sizes=[{name:'375x553',w:375,h:553,roomy:1},{name:'375x667',w:375,h:667,roomy:1},{name:'393x695',w:393,h:695,roomy:1,notch:[0,0,34,0]},{name:'430x932',w:430,h:932,roomy:1,notch:[59,0,34,0]},{name:'320x460',w:320,h:460},{name:'734x343',w:734,h:343,roomy:1,notch:[0,59,21,59]}];
async function phone({name,w,h,roomy,notch=[0,0,0,0]}){
  const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // A desktop build of WebKit has no notch, so put its size where env() stands.
  const entry=new URL(url).pathname;
  await p.route(u=>u.pathname===entry,async r=>{const got=await r.fetch();let body=await got.text();['top','right','bottom','left'].forEach((side,i)=>{body=body.replaceAll(`env(safe-area-inset-${side})`,notch[i]+'px')});await r.fulfill({response:got,body})});
  const snap=k=>folder&&p.screenshot({path:`${folder}/${name}-${k}.jpg`,type:'jpeg',quality:75,scale:'css'});
  const ready=async()=>{await p.waitForFunction(()=>document.querySelector('#load').classList.contains('off'),null,{timeout:60000});await p.waitForTimeout(1500)};
  await p.goto(url,{waitUntil:'commit'});await p.waitForFunction(()=>document.querySelector('#poster')?.complete);await snap('load');await ready();
  assert(await p.evaluate(()=>!document.querySelector('#perf')?.offsetWidth),'readout shown without ?perf');
  // Every title is on screen and clear of every button, at every stop.
  for(let i=0;i<7;i++){
    await p.evaluate(i=>document.querySelectorAll('#dest button')[i].click(),i);await p.waitForTimeout(250);
    const bad=await p.evaluate(([t,r,b,l])=>{
      const box=e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()},out=[];
      const buttons=[...document.querySelectorAll('#ui button,#dial,#stick')].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.id||e.textContent.trim(),e.getBoundingClientRect()]);
      for(const s of ['#place','#overline','.by']){const e=document.querySelector(s),a=box(e);if(!e.offsetWidth)continue;if(a.left<l||e.getBoundingClientRect().top<t-1||a.right>innerWidth-r)out.push(s+' off the edge');for(const [n,c] of buttons)if(a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top)out.push(s+' under '+n)}
      for(const [n,c] of buttons)if(c.left<l-1||c.right>innerWidth-r+1||c.top<t-1||c.bottom>innerHeight-b+1)out.push(n+' in the notch or home bar');
      const k=document.querySelector('#stick').getBoundingClientRect(),m=document.querySelector('#modes').getBoundingClientRect();if(k.right>m.left&&k.bottom>m.top&&k.top<m.bottom)out.push('stick over the mode bar');
      return out},notch);
    assert.deepEqual(bad,[],`${name}, stop ${i+1}`);
  }
  await snap('stop7');await p.evaluate(()=>document.querySelectorAll('#dest button')[0].click());
  // Two thumbs: one on the stick, one looking around. Both must work at once.
  const two=await p.evaluate(async()=>{
    const view=document.querySelector('#view'),stick=document.querySelector('#stick'),b=stick.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,lx=innerWidth*.62,ly=innerHeight*.4;
    const send=(el,type,id,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===11,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:type==='pointerup'?0:1})),rest=ms=>new Promise(r=>setTimeout(r,ms));
    for(const e of [view,stick]){e.setPointerCapture=()=>{};e.releasePointerCapture=()=>{};e.hasPointerCapture=()=>true}
    const state=()=>({at:[...campusDebug.stats().position],dir:campusDebug.three.cam.rotation.y});
    const a=state();send(stick,'pointerdown',11,x,y);send(stick,'pointermove',11,x,y-b.height*.45);await rest(300);send(view,'pointerdown',12,lx,ly);
    for(let i=1;i<=8;i++){send(view,'pointermove',12,lx+i*9,ly);await rest(40)}
    send(view,'pointerup',12,lx+72,ly);const c=state();await rest(500);const d=state();send(stick,'pointerup',11,x,y);await rest(500);const e=state();await rest(300);const f=state();
    const far=(a,b)=>Math.hypot(a.at[0]-b.at[0],a.at[2]-b.at[2]);return {walked:far(a,c),turned:Math.abs(a.dir-c.dir),went_on:far(c,d),after:far(e,f)}});
  assert(two.walked>.3&&two.turned>.05&&two.went_on>.3&&two.after<.02,name+' two thumbs '+JSON.stringify(two));
  // The panel, with each outfit.
  await p.evaluate(()=>document.querySelectorAll('#dest button')[0].click());await p.tap('#you');await p.waitForTimeout(1400);
  for(const [i,outfit] of [[0,'walk-on'],[2,'tee'],[1,'green']]){
    await p.locator('#closet .outfits button').nth(i).tap();await p.waitForTimeout(600);await snap('panel-'+outfit);
    const fit=await p.evaluate(()=>{const c=document.querySelector('#closet'),b=c.querySelector('.body'),d=c.querySelector('.done').getBoundingClientRect(),low=Math.min(d.top,b.getBoundingClientRect().bottom),seen=[...b.querySelectorAll('button,input')].filter(e=>e.offsetWidth);return {over:b.scrollHeight-b.clientHeight,cue:c.classList.contains('scrolls')&&!!c.querySelector('.more').offsetWidth,skins:c.querySelectorAll('.for-skin button').length,covered:seen.filter(e=>e.getBoundingClientRect().bottom>low+1).length,small:seen.filter(e=>Math.min(e.offsetWidth,e.offsetHeight)<30).length,done:d.bottom<=innerHeight}});
    assert(fit.done&&fit.skins===6&&!fit.small,name+' '+JSON.stringify(fit));
    if(roomy)assert(fit.over<=1&&!fit.covered&&!fit.cue,`${name}: ${outfit} does not fit ${JSON.stringify(fit)}`);
    else if(fit.over>6)assert(fit.cue,name+' scrolls without saying so');
  }
  for(const typed of ['81','77','5','817']){
    const field=p.locator('#jerseyNumber');await field.scrollIntoViewIfNeeded();await field.tap();
    await p.evaluate(()=>document.querySelector('#jerseyNumber').setSelectionRange(0,0));await p.keyboard.type(typed);
    if(typed==='81'){await p.waitForTimeout(300);await snap('typing')}
    const got=await p.inputValue('#jerseyNumber');await p.evaluate(()=>document.activeElement.blur());assert.equal(got,typed.slice(0,2),name);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.visitor).number),typed.slice(0,2));
  }
  assert(await p.evaluate(()=>scrollX===0&&scrollY===0&&document.documentElement.scrollWidth<=innerWidth),name+' page scrolled');
  if(name==='393x695'){
    const calls=[];p.on('request',r=>{if(new URL(r.url()).origin!==new URL(url).origin)calls.push(r.url())});
    await p.goto('about:blank');await p.goto(url+'?perf');await ready();await p.waitForTimeout(2500);await snap('perf');
    const text=await p.evaluate(()=>{const e=document.querySelector('#perf');return e?.offsetWidth?e.innerText:''});assert(/fps/i.test(text)&&/\d+\s*[x×]\s*\d+/.test(text),'readout: '+text);assert.deepEqual(calls,[]);console.log('Readout: '+text.replace(/\s+/g,' '));
  }
  assert.deepEqual(errors,[]);await context.close();return name;
}
const done=await Promise.allSettled(sizes.map(phone));clearTimeout(late);await browser.close();
for(const [i,r] of done.entries())console.log(`${sizes[i].name} ${r.status==='fulfilled'?'passed':'FAILED '+r.reason.message}`);
process.exit(done.some(r=>r.status==='rejected')?1:0);
