import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {setup,toWorld,toMap} from './campus.mjs';
import {stableShadows} from './stability.mjs';
import {ShaderChunk} from 'three';
stableShadows();
assert(ShaderChunk.shadowmap_pars_fragment.includes('vec2 border = min(shadowCoord.xy'),'Recheck directional PCF for this version of Three.js');
const geo=JSON.parse(fs.readFileSync(new URL('./data/core.geojson',import.meta.url)));
const counts={};
for(const f of geo.features){
  const {type,coordinates:c}=f.geometry,layer=f.properties.layer;
  counts[layer]=(counts[layer]||0)+1;assert(c.flat(Infinity).every(Number.isFinite));
  if(type.endsWith('Polygon'))for(const p of type==='Polygon'?[c]:c)for(const r of p){
    assert(r.length>=4);assert.deepEqual(r[0],r.at(-1));
  }
}
const {landmarks,route,length,sample,spawn}=setup(geo);
assert(length>130&&length<140);assert(route[0][2]>route.at(-1)[2]);
assert.equal(landmarks.main.properties.name,'Main Building');assert(landmarks.stadium.geometry.coordinates.length>1);
for(let i=0;i<=Math.ceil(length);i++){
  const p=sample(i);assert(p.every(Number.isFinite));
  assert(Math.hypot(...toWorld(toMap(p),p[1]).map((v,j)=>v-p[j]))<1e-6);
}
if(!process.argv[2])console.log(counts,'Northbound path (m)',length.toFixed(1),'spawn [lon,lat]',toMap(spawn));
// In-memory Node test only; use the same model factories, no WebGL, DOM or baked HTML.
const result=await build({entryPoints:[fileURLToPath(new URL('./navigation-check.mjs',import.meta.url))],bundle:true,write:false,platform:'node',format:'esm',minify:false,plugins:[{
  name:'headless-textures',setup(ctx){
    ctx.onResolve({filter:/\.(jpe?g|png|webp)$/i},({path})=>({path,namespace:'test-texture'}));
    ctx.onLoad({filter:/.*/,namespace:'test-texture'},()=>({contents:'export default "";'}));
  }
}]});
try{
  const suite=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
  suite.run(geo,process.argv[2],process.argv[3]);if(process.argv[2])process.exit(0);
}catch(error){error.stack=error.stack?.replace(/data:text\/javascript;base64,[\w+/=]+/g,'navigation-check');throw error}

// Round-trip public links to actual camera poses, without preserving user queries.
import {readView,viewHash,shareURL} from './sharing.mjs';
import {places,pose,standAt,floor,eye} from './navigation.mjs';
for(const hash of ['#memorial','#inscription']){const {camera:p,light}=readView(hash);p.y=eye+floor(p.x,p.z);assert.equal(viewHash(p,light),hash)}
for(let i=0;i<places.length;i++)for(const light of [0,1,2]){
 const p=standAt(i),url=new URL(shareURL(new URL('https://example.org/?tracking=123'),p,light));assert(!url.search);
 const saved=readView(url.hash)??{camera:pose(0),light:0};assert.equal(saved.light,light);assert.equal(saved.camera.flying,p.flying);for(const k of ['x','z','pitch','yaw'])assert(Math.abs(saved.camera[k]-p[k])<.0001);
}
// The camera is straight behind the visitor, so the memorial stop stands a step
// aside. The middle of the door has to show past them, from either camera.
{const {camera:p}=readView('#memorial'),turn=Math.cos(p.yaw+Math.PI/2);assert(turn>.9999,'faces the door wall squarely');
 for(const back of [6,7.4]){const away=p.x+43.15+back,figure=Math.atan(.42/back),middle=Math.atan((32-p.z)/away),edge=Math.atan((32.6-p.z)/away);assert(middle>figure&&edge>figure+.03,'the visitor hides the memorial door')}}
assert(!readView('#999,100,56,0,0,1,1'));console.log('All camera, light and memorial links passed.');

// Launch screen: errors from scripts the browser adds must not cover a healthy
// load, real failures must, and a wrong guess must clear itself.
import vm from 'node:vm';import fsLaunch from 'node:fs';
{
 const code=fsLaunch.readFileSync('template.html','utf8').match(/<script>\n(\/\/ Launch screen\.[\s\S]*?)<\/script>/)[1];
 const file='https://example.org/walk-ABC.js',page='https://example.org/';
 const launch=(web=true,gl=true)=>{
  const els={},on={},timers=[];const node=()=>{const names=new Set();return {hidden:true,textContent:'',style:{},classList:{add:(...n)=>n.forEach(x=>names.add(x)),remove:(...n)=>n.forEach(x=>names.delete(x)),contains:n=>names.has(n)},setAttribute(){},addEventListener(){},focus(){},click(){}}};
  const window={addEventListener:(t,f)=>on[t]=f,WebGL2RenderingContext:gl?function(){}:undefined};
  vm.runInNewContext(code,{window,location:{href:page+'#memorial',reload(){}},document:{getElementById:id=>els[id]??=node(),querySelector:()=>web?{href:file}:null},setTimeout:(f,ms)=>timers.push([f,ms]),clearTimeout(){timers.length=0}});
  const load=els.load;return {window,on,timers,load,els,bad:()=>load.classList.contains('failed')&&!load.classList.contains('off')};
 };
 let s=launch();s.window.walkProgress(.2);
 for(const filename of ['',undefined,page,'user-script:3','https://cdn.example.net/x.js','safari-web-extension://a/b.js'])s.on.error({message:'Script error.',filename});
 s.on.unhandledrejection({reason:new TypeError('Load failed')});s.on.unhandledrejection({reason:undefined});
 assert(!s.bad(),'a browser script error covered the walk');
 s.window.walkProgress(1,'Ready');assert(!s.bad());
 s=launch();s.on.error({message:'Unexpected token',filename:file});assert(s.bad(),'our own error was hidden');
 s.window.walkProgress(.5);assert(!s.bad(),'the error stayed up although loading continued');assert(s.els.fail.hidden);
 s=launch();s.window.walkError('The graphics connection was lost.');s.window.walkProgress(.9);assert(s.bad(),'a reported failure must stay up');
 s=launch();s.on.error({message:'slip',filename:file});s.window.walkError('The download was interrupted.');s.window.walkProgress(.9);assert(s.bad());assert(/interrupted/.test(s.els.detail.textContent));
 s=launch(true,false);assert(s.bad(),'no WebGL 2 must be reported');
 s=launch(false);s.on.error({message:'Unexpected token',filename:page});assert(s.bad(),'the single file must report its own error');
 // A foreign error followed by a real standstill is reported in the end.
 s=launch();s.window.walkProgress(.3);s.on.error({message:'Script error.',filename:''});let t=s.timers.at(-1);assert.equal(t[1],15000);t[0]();assert(!s.bad());t=s.timers.at(-1);assert.equal(t[1],45000);t[0]();assert(s.bad());s.window.walkProgress(.4);assert(!s.bad());
 console.log('Launch screen passed: foreign errors, own errors, recovery, standstill.');
}
await import('./controls-check.mjs');
