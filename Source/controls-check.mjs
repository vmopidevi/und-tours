// The mode bar, the keys and both maps. Imported by check.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {modes,modeFor,modeOf,pick,seesSelf,readEyes,viewKey} from './modes.mjs';
import {atCarving,readView} from './sharing.mjs';
import {bearing,facing,inside,onDial,reach,MAP} from './map.mjs';
import {pose,places,pins,advance,mapPoint} from './navigation.mjs';
const page=fs.readFileSync('template.html','utf8'),world=fs.readFileSync('world.mjs','utf8');
{ // The bar shows every working mode, in order, with the right key, and nothing else.
  const bar=page.match(/<div id="modes"[\s\S]*?<\/div>/)[0];
  const shown=[...bar.matchAll(/data-mode="(\w+)"[^>]*title="[^"]*\((\w)\)"[\s\S]*?<span>([^<]+)<\/span><kbd[^>]*>(\w)</g)].map(m=>m.slice(1));
  assert.deepEqual(shown,modes.map(m=>[m.id,m.key.at(-1),m.label,m.key.at(-1)]));
  assert.equal([...bar.matchAll(/<button/g)].length,modes.length);
  // No mode key may shadow a movement or tool key.
  const taken=[...world.matchAll(/k==='(Key\w)'/g)].map(m=>m[1]).concat([...'WASDEQIJKL'].map(k=>'Key'+k));
  assert.equal(new Set(taken.concat(modes.map(m=>m.key))).size,new Set(taken).size+modes.length,'a mode key is already in use');
  for(const m of modes){assert.equal(modeFor(m.key),m);assert(m.touch&&m.keys.length)}
  assert.equal(modeFor('KeyW'),null);
  // Choosing: the aerial key toggles, walking never toggles itself off.
  assert.equal(pick('aerial','walk'),'aerial');assert.equal(pick('aerial','aerial'),'walk');
  assert.equal(pick('walk','walk'),'walk');assert.equal(pick('walk','aerial'),'walk');
  assert.equal(modeOf(pose(0)),'walk');assert.equal(modeOf(pose(3)),'aerial');
}
{ // Every control the walk relies on is in the page once, and the credit is a real link.
  for(const id of ['dial','pace','home','hide','share','clock','light','quality','places','shut','plan','dest','stick','lift','doorView','homeToo','hint','place','overline','you','self','speed','closet'])
    assert.equal(page.split(`id="${id}"`).length,2,id);
  assert(/Made by <a href="https:\/\/mopi\.build"[^>]*>mopi\.build<\/a>/.test(page));
  // The corner holds one link. The unofficial and map notes are on the loading
  // screen, in words, and at the top of the page the link opens.
  const visible=page.slice(page.indexOf('<body>')),build=fs.readFileSync('bundle.mjs','utf8');
  assert.match(visible,/<div id="credit"><a href="__INFO__"[^>]*>More information on the project<\/a><\/div>/);
  const load=visible.slice(visible.indexOf('<div id="load">'),visible.indexOf('<canvas id="view"'));
  assert(load.includes('<p class="note">Unofficial project. Map data © OpenStreetMap contributors.</p>'));
  // Phones hide both, so there the map panel must link to the same page.
  assert(visible.slice(visible.indexOf('<aside id="places"'),visible.indexOf('<aside id="closet"')).includes('<a id="about" href="__INFO__"'));
  assert(page.includes('#load .note,#credit{display:none}#about{display:flex}'));
  assert.equal(build.split(".replaceAll('__INFO__',").length,3);
  assert.match(build,/const info='More information on the project';/);
  const about=build.match(/const credits=`([\s\S]*?)`;/)[1],top=about.slice(about.indexOf('<h1>'),about.indexOf('<h2>'));
  assert(about.includes('<title>${info}</title>')&&top.startsWith('<h1>${info}</h1>'));
  assert(/made by <a href="https:\/\/mopi\.build">/.test(top)&&top.includes('unofficial project')&&top.includes('not affiliated with the University of Notre Dame'));
  assert(top.includes('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>')&&top.includes('https://opendatacommons.org/licenses/odbl/1-0/'));
  // Every source and licence stays below.
  const rest=about.slice(about.indexOf('<h2>'));
  for(const source of ['sites.nd.edu/ndarchives','a-century-later-mysteries','beautification-projects','sorin-s-monument','mcgrathblog.nd.edu','tour.nd.edu','openstreetmap.org/copyright','odbl/1-0','./core.geojson','polyhaven.com/license','./three-license.txt','makehumancommunity.org','quaternius.com'])assert(rest.includes(source),source);
}
{ // Map heading: the arrow points the way a step forward really goes, on both maps.
  const open={move(p,dx,dz){p.x+=dx;p.z+=dz}};
  for(let i=-30;i<30;i++){
    const yaw=i*.47,p={x:3,z:90,y:1.68,yaw,pitch:0},a={...p};advance(p,open,{forward:1},.5);
    const arrow=[Math.sin(bearing(yaw)*Math.PI/180),-Math.cos(bearing(yaw)*Math.PI/180)];
    const q=onDial(a,[p.x,p.z],62),d=Math.hypot(q.u,q.v);
    assert(Math.hypot(q.u/d-arrow[0],q.v/d-arrow[1])<1e-9,'round map heading at '+yaw);
    const [u,v]=mapPoint(a.x,a.z),[s,t]=mapPoint(p.x,p.z),l=Math.hypot(s-u,t-v);
    assert(Math.hypot((s-u)/l-arrow[0],(t-v)/l-arrow[1])<1e-9,'full map heading at '+yaw);
    assert(bearing(yaw)>=0&&bearing(yaw)<360);
  }
  assert.deepEqual([0,.8,Math.PI/2,Math.PI,-Math.PI/2,-.1,7*Math.PI].map(facing),['north','northeast','east','south','west','north','south']);
}
{ // A tap on a building is a tap on that building, holes excepted.
  const box=[[0,0],[10,0],[10,10],[0,10]],hole=[[4,4],[6,4],[6,6],[4,6]];
  assert(inside(1,1,[box,hole])&&!inside(5,5,[box,hole])&&!inside(11,5,[box,hole]));
}
{ // Places in reach sit at their true spot. The rest wait on the ring, same bearing.
  for(const i of places.keys())for(const range of [reach(false),reach(true)])for(const at of pins){
    const p=pose(i),q=onDial(p,at,range,.8),far=Math.hypot(at[0]-p.x,at[1]-p.z);
    assert(Math.hypot(q.u,q.v)<=1+1e-9);assert.equal(q.inside,far<=range*.8);
    if(far>.01)assert(Math.abs(Math.atan2(q.u,-q.v)-Math.atan2(at[0]-p.x,p.z-at[1]))<1e-9);
  }
  // A campus ten times the size would still work.
  assert(!onDial(pose(0),[2400,-1800],62).inside);
  assert(pins.every(([x,z])=>{const [u,v]=mapPoint(x,z);return u>0&&u<MAP[0]&&v>0&&v<MAP[1]}));
}
{ // The visitor sees their own character on foot unless they chose first person,
  // and never at the carving, whether it was reached by its button or its link.
  const on=x=>seesSelf({flying:false,ride:'',eyes:false,close:false,...x});
  assert(on({})&&!on({eyes:true})&&!on({close:true})&&!on({flying:true})&&!on({ride:'cart'}));
  assert(!readEyes(()=>null)&&!readEyes(()=>'self')&&!readEyes(()=>'nonsense')&&readEyes(k=>k===viewKey?'first':null)&&!readEyes(()=>{throw Error('blocked')}));
  assert(atCarving(readView('#inscription').camera)&&!atCarving(readView('#memorial').camera));
  const c=readView('#inscription').camera;assert(atCarving({...c,x:c.x+1.2},1.3)&&!atCarving({...c,x:c.x+1.5},1.3));
  places.forEach((_,i)=>assert(!atCarving(pose(i))));
}
{ // The real launch code from world.mjs, with a character that is on time, late,
  // missing, or arriving after the visitor has chosen something else.
  const take=name=>{
    const at=world.search(new RegExp('^(async )?function '+name+'\\(','m'));assert(at>=0,name);
    return world.slice(at,world.indexOf('\n}',at)+2);
  };
  const names=['expectVisitor','meetVisitor','presence','faceButton','fetchExtras','updateLens','seeSelf'];
  const launch=(file,{saved=null,start={}}={})=>{
    const store=new Map(saved?[[viewKey,saved]]:[]),log=[],button={title:'',setAttribute(k,v){this[k]=v}},said=[];
    const p={x:5,z:112,pitch:.1,yaw:0,flying:false,ride:'',...start},cam={aspect:1.6,fov:0,near:0,updateProjectionMatrix(){}};
    const kit={visible:false,lens:{out:1,lookUp:()=>0},light(){},warm(){},walk(on,_,ease){this.visible=on;log.push([on,!!ease])}};
    const run=new Function('extrasFile','kit','p','cam','store','button','said','seesSelf','readEyes','viewKey','clamp',`
      let extras=null,fetching=null,arriving=null,cleared=Infinity,failed=false,dirty=false,mode=0,lensKick=0,narrow=0,close=false;
      const shared={},scene={},renderer={},nav={},floor=0,calm={},land={sheet:{clear:()=>0}},window={},WEB_EDITION=true;
      const localStorage={setItem:(k,v)=>store.set(k,v)},$=()=>button,console={info(){},error:m=>said.push(m)},say=m=>said.push(m),openCloset=()=>{},closetOpen=()=>false;
      const withExtras=(b,m,act)=>fetchExtras().then(act,()=>said.push(m));
      let eyes=readEyes(k=>store.get(k)??null);
      ${names.map(take).join('\n')}
      return {expectVisitor,meetVisitor,updateLens,seeSelf,start(ago=1000){cleared=performance.now()-ago},get eyes(){return eyes}}`)(file,kit,p,cam,store,button,said,seesSelf,readEyes,viewKey,(v,a,b)=>Math.min(b,Math.max(a,v)));
    return {run,p,cam,log,said,store,button,kit};
  };
  const settle=()=>new Promise(r=>setTimeout(r,5)),good=async()=>({arrive:async()=>({}),open:async o=>{await o.arriving;return launch.kit}});
  const go=async(file,o,mid)=>{const g=launch(file,o);launch.kit=g.kit;g.run.expectVisitor();g.run.updateLens();assert(g.cam.fov>0,'the first view never waits for the character');g.run.meetVisitor();await mid?.(g);await settle();g.run.updateLens();return g};
  const ready=await go(good);assert.deepEqual(ready.log,[[true,false]],'ready behind the launch screen: shown at once');assert.equal(ready.button['aria-pressed'],'true');
  const late=async()=>{await new Promise(r=>setTimeout(r,2));return good()};
  assert.deepEqual((await go(late,{},g=>g.run.start())).log,[[true,true]],'late: the camera eases back');
  assert.deepEqual((await go(good,{},g=>g.run.start(0))).log,[[true,false]],'as the launch screen starts to fade: simply there');
  for(const pick of [{ride:'scooter'},{ride:'cart'},{flying:true}])assert.equal((await go(late,{},g=>{g.run.start();Object.assign(g.p,pick)})).kit.visible,false,'late: never interrupts '+JSON.stringify(pick));
  let asked=0;const first=await go(async()=>{asked++;return good()},{saved:'first'});assert(!asked&&first.run.eyes&&!first.log.length,'first person is remembered, and downloads nothing');
  for(const bad of [async()=>{throw Error('offline')},async()=>({arrive:async()=>{throw Error('no body')},open:async o=>{await o.arriving}})]){
    const g=await go(bad,{},g=>g.run.start());assert(!g.log.length&&!g.said.length&&g.cam.fov>0,'a failed load stays in first person and says nothing');
  }
  ready.run.seeSelf();await settle();assert(ready.store.get(viewKey)==='first'&&ready.kit.visible===false);
  ready.run.seeSelf();await settle();assert(ready.store.get(viewKey)==='self'&&ready.kit.visible===true);
}
console.log(`Controls passed: ${modes.length} modes, keys, map heading, ${pins.length} places on both maps.`);
