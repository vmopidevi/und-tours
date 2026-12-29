import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {meter,readout,wanted} from './perf.mjs';

const source=readFileSync(new URL('./perf.mjs',import.meta.url),'utf8');
assert.doesNotMatch(source,/fetch|XMLHttpRequest|sendBeacon|WebSocket|storage|cookie|Image|indexedDB/i);
for(const query of ['?perf','?perf=1','?x=1&perf','?perf&x=1'])assert.equal(wanted(query),true);
for(const query of ['','?perform','?x=perf','?perf=0','?perf=2','?perf=false','?Perf'])assert.equal(wanted(query),false);

const stats=()=>({quality:'auto',tier:'balanced',fps:9,pixelRatio:1.8,resolution:[707,1251]});
const m=meter({now:()=>1750,stats});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} should equal ${b}`);
function check(frames,fps,low,worst){
  const s=m.read();
  assert.equal(s.frames,frames);
  close(s.fps,fps);close(s.low,low);close(s.worst,worst);
}
m.ready();
assert.deepEqual(m.read(),{load:1.75,fps:null,low:null,worst:null,quality:'auto balanced',
  width:707,height:1251,ratio:1.8,frames:0});
let t=1750;
function run(n,dt,drew=true){for(let i=0;i<n;i++)m.frame(t+=dt,drew)}
m.frame(t,true);run(600,1000/60);
check(600,60,60,1000/60);
m.reset();
assert.equal(m.read().frames,0);
assert.equal(m.read().load,1.75);
run(1,25);run(95,16.7);run(5,50);
check(100,100000/(95*16.7+5*50),20,50);
// A mixed tail distinguishes the mean gap from the mean of individual rates.
run(1,100);
check(101,101000/(95*16.7+350),6000/350,100);
m.pause();run(1,300);run(1,1001);
check(101,101000/(95*16.7+350),6000/350,100);

m.reset();run(1,10);run(1,20,false);run(700,20,false);
check(1,50,50,20);
run(1,20);run(1,1000);
check(3,3000/1040,1,1000);
// The oldest gap ends exactly at the cutoff. Keep sliding past a full ring.
m.reset();run(1,20);run(1,100);run(499,20);
check(500,500000/10080,25000/580,100);
run(1,20);check(500,50,50,20);
run(5000,1000/120);check(1200,120,120,1000/120);

let creates=0,writes=0,reads=0,button;
const events={},attrs={};
const listen=(name,handler)=>{events[name]=handler};
const document={hidden:false,addEventListener:listen,createElement(tag){
  creates++;assert.equal(tag,'button');
  return {style:{},addEventListener:listen,setAttribute(k,v){attrs[k]=v},
    set textContent(value){writes++;this.text=value}};
}};
const options={document,mount:{append(node){button=node}},stats(){reads++;return {...stats(),quality:'high',tier:'high'}}};
assert.equal(readout({...options,search:'?perf=0'}),null);
assert.deepEqual([creates,button,events,reads],[0,undefined,{},0]);
const display=readout({...options,search:'?perf'});
assert.equal(creates,1);assert.equal(button.id,'perf');assert.equal(button.type,'button');
assert.match(button.style.cssText,/min-height:44px/);
display.frame(500,true);display.ready(1000);
assert.match(attrs['aria-label'],/reset/i);
assert.match(button.text,/Load 1.00 s/);
for(let i=1000;i<1500;i+=20)display.frame(i,true);
assert.deepEqual([reads,writes],[1,1]);
display.frame(1500,true);
assert.equal(button.text,'Load 1.00 s  ·  Tap to reset\nAvg 50 fps · Slowest 5% 50\nWorst 20 ms · high\n707 × 1251 at 1.8×');
// Even a short tab switch with no intervening callback must break the pair.
document.hidden=true;events.visibilitychange();
document.hidden=false;events.visibilitychange();
for(let i=1800;i<=2000;i+=20)display.frame(i,true);
assert.deepEqual([reads,writes],[3,2]);
events.click();
display.frame(2200,true);display.frame(2300,true);display.frame(2400,true);display.frame(2500,true);
assert.match(button.text,/Load 1.00 s.*\nAvg 10 fps · Slowest 5% 10\nWorst 100 ms/);
assert.deepEqual([reads,writes],[4,3]);
console.log('perf checks passed');

// The walk tidies its own address as it opens. That must leave ?perf alone, drop
// anything else, and links made with Share must never carry it.
const world=(await import('node:fs')).readFileSync(new URL('./world.mjs',import.meta.url),'utf8');
assert(world.includes("url.search=timed(location.search)?'?perf':''")&&world.includes('readout({document,search:location.search'));
assert(wanted('?perf')&&wanted('?perf=1')&&!wanted('?perf=0')&&!wanted('?tracking=1')&&!wanted(''));
