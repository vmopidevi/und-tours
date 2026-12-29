import {robotsMeta,robotsRules,robotsTxt} from './search.mjs';
import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const template=fs.readFileSync('template.html','utf8');
// Rides and the visitor's character are a second file, fetched when someone
// first picks one. It borrows the Three.js already on the page: only the names
// it really uses are handed over, so nothing is downloaded twice.
const extraFiles=['extras','rides','people'].flatMap(d=>fs.existsSync(d)?fs.readdirSync(d).filter(f=>f.endsWith('.mjs')&&!/^(preview|build-)/.test(f)).map(f=>`${d}/${f}`):[]);
const names=[...new Set(extraFiles.flatMap(f=>[...fs.readFileSync(f,'utf8').matchAll(/\bT\.([A-Z]\w+)/g)].map(m=>m[1])))].sort();
const shared={name:'shared-three',setup(b){
 b.onResolve({filter:/^#three$/},()=>({path:'three-shared',namespace:'shared'}));
 b.onLoad({filter:/.*/,namespace:'shared'},()=>({contents:`export {${names.join(',')}} from 'three';`,resolveDir:process.cwd()}));
 b.onResolve({filter:/^three/},a=>{if(extraFiles.some(f=>a.importer===path.resolve(f)))throw Error('Take T as an argument in '+a.importer)});
}};
const options={entryPoints:['start.mjs'],bundle:true,write:false,minify:true,loader:{'.jpg':'dataurl','.webp':'dataurl','.bin':'dataurl','.geojson':'json'},plugins:[shared],format:'iife',legalComments:'inline',target:'es2020'};
const dataURL=p=>'data:image/jpeg;base64,'+fs.readFileSync(p).toString('base64');
const dist='web-dist';
const site=new URL(process.env.SITE_URL||'https://und.tours/');
assert(site.protocol==='https:'&&site.href===site.origin+'/');
const cover='god-quad.jpg',title='God Quad | Notre Dame in 3D';
const summary='Walk to the Golden Dome, see the God Country Notre Dame doors and fly above the Basilica. An unofficial, interactive campus study.';
// Our own mark, a leaf whose veins are the walks. Drawn once in icon.svg.
const icon=fs.readFileSync('assets/icon/icon.svg','utf8').trim();
const head=`<meta name="description" content="${summary}">
${robotsMeta(site)}<link rel="canonical" href="${site.href}">
<meta property="og:type" content="website"><meta property="og:site_name" content="God Quad in 3D"><meta property="og:title" content="${title}">
<meta property="og:description" content="${summary}"><meta property="og:url" content="${site.href}">
<meta property="og:image" content="${site.href}${cover}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Golden Dome and Basilica of the Sacred Heart from the 3D model"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(icon)}"><link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png"><link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
<link rel="preload" as="image" href="./${cover}">`;
for(const token of ['<!--web-head-->','__INFO__','__POSTER__','/*bundle*/'])assert.equal(template.split(token).length-1,token==='__INFO__'?2:1,token); // The corner link and the phone's About link.
const offline=await build({...options,define:{WEB_EDITION:'false',EXTRAS_URL:'""'}});
function trim(page){return page.replace('<!--web-head-->','')}
// The single file has no page beside it, so its link goes to the public one.
const single=trim(template).replaceAll('__INFO__',site.href+'credits.html').replace('__POSTER__',()=>dataURL('assets/cover.jpg')).replace('/*bundle*/',()=>offline.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
assert(!single.includes('file:///Users/'));fs.writeFileSync('index.html',single);
const extra=await build({...options,entryPoints:['extras/entry.mjs'],format:'esm',outdir:dist,entryNames:'extras-[hash]',assetNames:'extras/[name]-[hash]',loader:{...options.loader,'.jpg':'file','.webp':'file','.bin':'file'}});
const extraJs=path.basename(extra.outputFiles.find(o=>o.path.endsWith('.js')).path);
assert(!extra.outputFiles.find(o=>o.path.endsWith('.js')).text.includes('WebGLRenderer'),'the extras file must not carry its own Three.js');
const web=await build({...options,define:{WEB_EDITION:'true',EXTRAS_URL:JSON.stringify('./'+extraJs)},outdir:dist,entryNames:'walk-[hash]',assetNames:'img/[name]-[hash]',loader:{...options.loader,'.jpg':'file'},external:['./'+extraJs],plugins:[shared,{name:'mobile-first',setup(b){b.onResolve({filter:/\.jpg$/},args=>({path:path.resolve('assets/compact',path.basename(args.path))}));}}]});
const script=web.outputFiles.find(o=>o.path.endsWith('.js'));const js=path.basename(script.path);
const preload=web.outputFiles.filter(o=>o.path.endsWith('.jpg')).map(o=>`<link rel="preload" as="image" href="./${path.relative(dist,o.path)}">`).join('');
const html=template.replace('<!--web-head-->',()=>head+preload+`<link rel="preload" as="script" href="./${js}">`).replaceAll('__INFO__','./credits.html').replace('__POSTER__','./'+cover).replace('<script>/*bundle*/</script>',`<script defer src="./${js}" onerror="window.walkError('The download was interrupted.')"></script>`);
assert(html.includes('<script defer src=')&&!html.includes('/*bundle*/'));
const info='More information on the project';
const credits=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${info}</title><style>body{margin:0 auto;padding:clamp(22px,6vw,72px);max-width:680px;background:#102a25;color:#f2f0e6;font:17px/1.6 system-ui}h1,h2{font:normal 2.7em/1.1 Georgia}h2{font-size:1.6em;margin:1.6em 0 .5em}a{color:#efd08a;text-underline-offset:.2em}small{color:#b6c9bd}</style><body><a href="./">Back to the walk</a><h1>${info}</h1><p>God Quad in 3D was made by <a href="https://mopi.build">mopi.build</a>. It is an unofficial project and is not affiliated with the University of Notre Dame. It uses map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, available under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>.</p><p>This is an independent study, not an official campus map, survey or accessible route guide. The buildings, sculptures, inscriptions, landscaping, fixtures and distances are interpreted from maps, public records and photography.</p><p><a href="./#memorial">Visit the east portal</a> · <a href="./#inscription">Look at the carved ribbon</a></p><h2>Campus history</h2><p><a href="https://sites.nd.edu/ndarchives/world-war-i-memorial-door/">University Archives: World War I Memorial Door</a><br><a href="https://magazine.nd.edu/stories/a-century-later-mysteries-remain-about-wwi-memorial-door/">Notre Dame Magazine: the memorial and its bronze tablets</a><br><a href="https://news.nd.edu/news/beautification-projects-to-take-place-at-grotto-and-outside-the-basilica/">Basilica plaza and walkways</a><br><a href="https://magazine.nd.edu/stories/sorin-s-monument-in-english/">Notre Dame Magazine: Sorin’s monument</a><br><a href="https://mcgrathblog.nd.edu/sacred-sites-of-notre-dame-sacred-heart-of-jesus-statue">McGrath Institute: Sacred Heart of Jesus</a><br><a href="https://tour.nd.edu/locations/main-building/">Campus tour: Main Building</a></p><h2>Map data</h2><p>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, modified campus extract under <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>. Selected outlines and tags, joined rings, WGS84. <a href="./core.geojson" download>Download the derivative database</a>.</p><h2>Materials and rendering</h2><p>Textures and sky: <a href="https://polyhaven.com/license">Poly Haven, CC0</a>. Charlotte Baglioni (grass, leafy grass), Rob Tuytel (bark), Greg Zaal and Jarod Guest (Kloofendal sky). <a href="./three-license.txt">Three.js MIT license</a>.</p><h2>Character</h2><p>Body, hair and base clothing: <a href="https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html">MakeHuman, CC0</a>. Walking and sitting motion: <a href="https://quaternius.com/packs/universalanimationlibrary.html">Quaternius, CC0</a>. The outfits, numerals, scooter and golf cart were made for this walk. The 1975 and 1977 outfits follow period photographs in color and number only and carry no school marks. Sock stripes and shoes are estimates.</p><small>Reference photographs are not included in this site.</small></body></html>`;
const entries=new Map([['index.html',html],['credits.html',credits],[cover,fs.readFileSync('assets/cover.jpg')],['apple-touch-icon.png',fs.readFileSync('assets/icon/180.png')],['icon-192.png',fs.readFileSync('assets/icon/192.png')],['core.geojson',fs.readFileSync('data/core.geojson')],['three-license.txt',fs.readFileSync('THREE-LICENSE.txt')],['robots.txt',robotsTxt],['_headers',`/*
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'
/img/*
  Cache-Control: public, max-age=31536000, immutable
/extras/*
  Cache-Control: public, max-age=31536000, immutable
/${js}
  Cache-Control: public, max-age=31536000, immutable
/${extraJs}
  Cache-Control: public, max-age=31536000, immutable
${robotsRules(site)}`]]);
for(const file of web.outputFiles){const key=path.relative(dist,file.path);assert(/^(?:walk-[\w-]+\.js|img\/[\w-]+\.jpg)$/.test(key));entries.set(key,file.contents)}
for(const file of extra.outputFiles){const key=path.relative(dist,file.path);assert(/^(?:extras-[\w-]+\.js|extras\/[\w-]+\.(?:bin|jpg|webp))$/.test(key));entries.set(key,file.contents)}
for(const n of ['grass','bark','litter','grassN','barkN'])entries.set(`detail/${n}.jpg`,fs.readFileSync(`assets/${n}.jpg`));
// Never upload a source folder: construct the entire publishable set here.
if(fs.existsSync(dist)){
 if(!fs.existsSync(dist+'/credits.html')||!fs.existsSync(dist+'/_headers'))throw Error('Unexpected directory at '+dist);
 fs.rmSync(dist,{recursive:true});
}
let bytes=0,later=0;for(const [key,value] of entries){assert(!Buffer.from(value).includes('/Users/'));const f=path.join(dist,key);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,value);if(key.startsWith('extras'))later+=/\.(js)$/.test(key)?gzipSync(value).length:value.length;else if(!key.startsWith('detail/')&&key!=='core.geojson'&&key!=='credits.html'&&key!=='three-license.txt'&&key!=='_headers'&&!key.endsWith('.png'))bytes+=key.endsWith('jpg')?value.length:gzipSync(value).length;}
console.log({offlineBytes:Buffer.byteLength(single),webFiles:entries.size,firstLoadGzipEstimate:bytes,onlyWhenPicked:later,previewSite:site.origin,js});

// Run engine invariants on every build, including the single-file edition.
import {adaptive} from './adaptive.mjs';
import {Kit,architecturePass} from './landmark-kit.mjs';
import {Scene,PerspectiveCamera,Matrix4,MeshStandardMaterial} from 'three';
for(const hz of [30,60,90,120]){
 const b=adaptive(true);b.select('auto',0);let changes=0;
 for(let i=0;i<=hz*10;i++)if(b.sample(1000*i/hz,true))changes++;
 assert.equal(b.stats().tier,'high');assert.equal(changes,1);
 assert(b.ratio(390,844,3,4096)>2);
 b.select('light',0);for(let i=0;i<1000;i++)assert.equal(b.sample(i*10,true),false);
 assert.equal(b.stats().tier,'light');
 b.select('auto',0);for(let i=0;i<=60;i++)b.sample(i*62.5,true);
 assert.equal(b.stats().tier,'light');
}
{
 const scene=new Scene(),camera=new PerspectiveCamera(60,1,.1,100);
 const k=new Kit('test',{stone:new MeshStandardMaterial()});
 for(let i=0;i<16;i++)k.put(k.ballG,'stone',new Matrix4().makeTranslation(i%2?40:0,0,-5),[i/16,0,1]);
 const group=k.build(scene),mesh=group.children[0],prep=architecturePass([group]);
 const matrix=mesh.instanceMatrix.array.slice(),color=mesh.instanceColor.array.slice();
 prep(camera,false);assert.equal(mesh.count,8);assert.equal(mesh.instanceColor.array[3],2/16);
 camera.position.x=40;prep(camera,false);assert.equal(mesh.count,8);assert.equal(mesh.instanceColor.array[0],1/16);
 prep(camera,true);assert.equal(mesh.count,16);assert.deepEqual(mesh.instanceMatrix.array,matrix);assert.deepEqual(mesh.instanceColor.array,color);
}
// A power-mode switch during uninterrupted motion must not look like a
// performance collapse. Include occasional skipped presentations at 30 Hz.
for(const hz of [60,90,120]){
 const b=adaptive(true);b.select('auto',0);let t=0;
 for(let i=0;i<hz*4;i++)b.sample(t+=1000/hz,true);
 assert.equal(b.stats().tier,'high');
 for(let i=1;i<=1800;i++){
  b.sample(t+=(i%26?1:2)*1000/30,true);assert.equal(b.stats().tier,'high');
 }
}
