import assert from 'node:assert/strict';
import {adaptive} from './adaptive.mjs';

let seed=52;
function noise(ms){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return (seed/2**31-1)*ms;
}
const tick=1000/60;
function walk(mode='auto'){
  const b=adaptive(true),changes=[];
  b.select(mode,0);
  const tier=()=>b.stats().tier;
  let now=0,stamp=0,debt=0;
  function frame(dt,jitter=0,moving=true){
    now+=dt;stamp=now+noise(jitter);
    const before=tier(),changed=b.sample(stamp,moving);
    assert.equal(changed,before!==tier());
    if(changed)changes.push([tier(),Math.round(now)]);
  }
  function run(ms,gap,jitter=0){
    const end=now+ms;
    let n=0;
    while(now<end)frame(gap(++n),jitter);
    return 1000*n/(ms+now-end);
  }
  // Carry unfinished work across refreshes. A 25 ms pipeline presents
  // alternately one and two ticks apart, even though each frame costs 25 ms.
  function work(ms,cost,cpu=8){
    const start=now;
    return run(ms,()=>{
      const pixels=390*844*b.ratio(390,844,3,4096)**2;
      debt+=Math.max(tick,cpu+(cost(now-start)-cpu)*pixels/980000+noise(.25));
      const dt=Math.floor(debt/tick)*tick;
      debt-=dt;return dt;
    },1);
  }
  return {b,changes,tier,frame,run,work,reset:()=>b.reset(stamp),select:()=>b.select('auto',stamp)};
}
const levels=w=>w.changes.map(([tier])=>tier);
const full=()=>tick,slow=()=>1.5*tick;
function capped(i){
  return tick*(i%23===0?4:i%29===0?1:2);
}

for(let cost=18;cost<=31;cost++){
  const w=walk();
  w.work(6000,()=>cost);
  const fps=w.work(4000,()=>cost);
  const want=cost<=23?['balanced']:['balanced','light'];
  assert.deepEqual(levels(w),want,`${cost} ms at standard`);
  w.changes.forEach(([,t],i)=>assert(t-(w.changes[i-1]?.[1]??0)<=3100));
  assert(fps>=57,`${cost} ms settled at ${fps} fps`);
}
// Vsync-locked and evenly paced compositors, including both ends of the band.
for(let fps=32;fps<=55;fps++){
  const w=walk();
  w.run(3100,i=>tick*(Math.floor(i*60/fps)-Math.floor((i-1)*60/fps)),2);
  assert.equal(w.tier(),'balanced',`${fps} fps`);
}
// Just above a 30 fps cap: evenly spaced, or mostly two ticks with a few single
// ones. Never a reason to raise quality, and slow enough to lower it.
for(const gap of [()=>31.25,()=>1000/33,()=>1000/34,i=>i%16<2?tick:2*tick])for(const jitter of [0,1]){
  const w=walk();w.run(13000,gap,jitter);
  assert.equal(w.changes[0]?.[0],'balanced',`${gap} ${jitter}`);assert(w.changes[0][1]<=12500&&!levels(w).includes('high'));
}
for(const fps of [57,58,59]){
  const w=walk();
  w.run(60000,i=>tick*(Math.floor(i*60/fps)-Math.floor((i-1)*60/fps)),2);
  assert.deepEqual(levels(w),[]);
}
for(const dt of [1000/55,22,25,28]){
  const w=walk();w.run(3100,()=>dt,1);
  assert.equal(w.tier(),'balanced',`even ${dt} ms`);
}
for(const hz of [30,60,90,120]){
  const w=walk();
  w.run(5000,()=>1000/hz,2);
  assert.deepEqual(levels(w),['high']);
  w.run(180000,capped,2);
  w.run(5000,()=>1000/hz,2);
  assert.deepEqual(levels(w),['high']);
}
// Early callbacks can cluster, even when only one in twenty is early.
for(let i=0;i<32;i++){
  const w=walk();
  w.run(4500+i*20,full);
  w.run(300000,()=>tick*(noise(1)<-.9?1:noise(1)<-.94?4:2),2);
  assert.deepEqual(levels(w),['high']);
}
{
  const w=walk();
  w.run(180000,capped,2);
  assert(levels(w).every(t=>t==='high'));
  w.run(4000,full);w.run(30000,()=>33);assert.equal(w.tier(),'high');
  w.work(3100,()=>20);assert.equal(w.tier(),'standard');
}
for(const mode of ['light','high']){
  const w=walk(mode);w.run(15000,slow);w.run(15000,full);
  assert.equal(w.tier(),mode);assert.equal(w.changes.length,0);
}
for(const offset of [0,150,300,450,600,750,900]){
  const w=walk();w.run(5000+offset,full);
  w.run(1000,slow);w.run(3000,full);w.frame(240);w.run(3000,full);
  w.run(1000,()=>62.5);w.run(3000,full);
  w.run(1600,slow);w.frame(5000);w.run(1600,slow);
  w.frame(tick,0,false);w.run(1600,slow);w.reset();w.run(1600,slow);
  w.run(15000,capped,2);w.run(4000,full);
  assert.deepEqual(levels(w),['high']);
}
// The same unsuccessful step twice closes it for this visit, even on resize.
{
  const w=walk();
  for(let i=0;i<90;i++){w.work(10000,()=>20);w.reset()}
  assert.deepEqual(levels(w),['balanced','standard','balanced','standard','balanced']);
  const times=w.changes.map(c=>c[1]);
  assert(times[1]-times[0]>=15000);
  assert(times[3]-times[2]>=2*(times[1]-times[0]));
  w.select();w.work(90000,()=>20);
  assert.deepEqual(levels(w).slice(5,7),['balanced','standard']);
}
{
  const w=walk();
  w.work(300000,t=>13+18*t/300000);
  assert.equal(w.tier(),'light');assert(w.b.stats().fps>=57);
  assert(w.changes.length<=9);
}
{
  const w=walk();
  w.run(300000,()=>noise(1)<-.88?2*tick:tick,2);
  assert(w.changes.length<=2);
}
console.log('Automatic quality passed · 30/60/90/120 Hz, load, heat, stalls and retries');
