// Offline test-only build. No changes to either source directory.
import {build} from 'esbuild';import fs from 'node:fs';
const test=`
window.panTest=(index=0)=>{
 jump(index);updateLens();P.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,-p.yaw,0,'YXZ');lighting.follow(P,0);
 const gl=renderer.getContext(), W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
 const frame=shift=>{cam.setViewOffset(W,H,shift,0,W,H);resolve.begin();renderer.render(scene,cam);resolve.end();
 const pixels=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 let x=new Uint8Array(W*H);for(let i=0;i<x.length;i++)x[i]=(pixels[i*4]*54+pixels[i*4+1]*183+pixels[i*4+2]*19)>>>8;return x};
 let a=frame(0),b=frame(1),m=frame(.5),c=frame(2),f=frame(1.5);cam.clearViewOffset();let totals={};
 for(let [name,x0,x1,y0,y1] of [['all',.01,.99,.01,.99],['ground',.1,.9,.04,.32],['left',.01,.31,.38,.9],['center',.33,.67,.38,.9],['right',.69,.99,.38,.9]]){
 let n=0,err=0,big=0,peak=0,flux=0,above=0,avg=0;
 for(let y=Math.floor(H*y0);y<H*y1;y++)for(let x=Math.floor(W*x0);x<W*x1;x++){
 const i=y*W+x;let d=Math.abs(a[i+1]-b[i]);let excess=Math.max(0,Math.min(a[i],a[i+1])-m[i],m[i]-Math.max(a[i],a[i+1]));let excess2=Math.max(0,Math.min(m[i],f[i])-b[i],b[i]-Math.max(m[i],f[i]));
 err+=d+Math.abs(b[i+1]-c[i])+Math.abs(m[i+1]-f[i]);if(d>10)big++;flux+=excess+excess2;if(excess>15)peak++;if(excess2>15)above++;avg+=a[i];n++}
 totals[name]=[err/n/3,100*big/n,flux/n/2,100*(peak+above)/n/2,avg/n].map(v=>+v.toFixed(3));}
 dirty=true;return [W,H,totals]};`;
const js=await build({entryPoints:['start.mjs'],bundle:true,write:false,minify:true,loader:{'.jpg':'dataurl','.webp':'dataurl','.bin':'dataurl','.geojson':'json'},define:{WEB_EDITION:'false',EXTRAS_URL:'""'},format:'iife',plugins:[{name:'test',setup(ctx){
 ctx.onResolve({filter:/^#three$/},()=>({path:'three',namespace:'all'}));ctx.onLoad({filter:/.*/,namespace:'all'},()=>({contents:"export * from 'three';",resolveDir:process.cwd()}));
 ctx.onLoad({filter:/world\.mjs$/},a=>({contents:fs.readFileSync(a.path,'utf8').replace('const wind=autumn(scene,trees);','const wind=()=>false;')+test,loader:'js'}))}}]});
fs.writeFileSync('motion-test.html',fs.readFileSync('template.html','utf8').replace('__POSTER__','data:image/jpeg;base64,'+fs.readFileSync('assets/cover.jpg').toString('base64')).replaceAll('__INFO__','#').replace('<!--web-head-->','').replace('/*bundle*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')));
