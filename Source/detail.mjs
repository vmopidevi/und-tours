import {gardens} from './gardens.mjs';
import {planting} from './planting.mjs';
import {furniture} from './furniture.mjs';
import {addSorin} from './sorin.mjs';
import {sacredHeart} from './memorial.mjs';
import {dusk} from './dusk.mjs';
import {walkProps,grottoPlants} from './grotto-walk.mjs';
import {grotto} from './grotto.mjs';
import * as T from 'three';
import {random} from './ground.mjs';
// The third argument is the tree list from grove.mjs: [x,z,height,radius]. It
// decides where October's leaves have gathered.
export function details(scene,land,trees=[]){const cover=land.cover;land.plants=planting(scene,cover,land);for(const [x,z,h,r] of trees)if(Math.abs(x)<165&&z>-100&&z<300){cover.leaves(x,z,r*1.65,h>8?.80:.12);cover.shade(x,z,h>8?2.3:1.1,h>8?.62:.5)}weight(cover);const heads=[],solids=land?.solids||[];const batches={},o=new T.Object3D();const shapes={post:new T.CylinderGeometry(1,1,1,12),ball:new T.SphereGeometry(1,10,8),rock:boulder(),box:new T.BoxGeometry()};
// put.base: height of the ground a piece stands on.
put.base=0;function put(k,color,x,y,z,w,h,d,ry=0,rz=0){o.position.set(x,y+put.base,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix();(batches[k]??=[]).push([o.matrix.clone(),new T.Color(color),put.base])}
const first=solids.length;walkProps(put,solids,furniture(put,shapes,solids,heads),random);const candles=grotto(scene,{put},solids,heads,random);for(const [x,z,r] of solids.slice(first))cover.shade(x,z,r+.52,r<.3?.78:.5);gardens(scene,put,land);grottoPlants(land.plants,solids,random);
sacredHeart(scene,land);addSorin(scene,land);land.plants.finish();land.pave();
// Lamps, benches and stones become plain meshes, one per stretch of the quad,
// with a single material. The lamp glass carries its glow as an attribute.
const glow={value:0},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});mat.customProgramCacheKey=()=>'furniture';
mat.onBeforeCompile=s=>{s.uniforms.glow=glow;s.vertexShader='attribute float lit;varying float vLit;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLit=lit;');
s.fragmentShader='uniform float glow;varying float vLit;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.539,.117)*glow*vLit;')};
const stretches=new Map(),V=new T.Vector3(),N=new T.Matrix3();
for(const [k,arr] of Object.entries(batches)){const g=shapes[k],p=g.attributes.position,n=g.attributes.normal,ix=g.index?.array??Array.from({length:p.count},(_,i)=>i);
for(const [m,c,base] of arr){const id=Math.floor(m.elements[14]/95);let s=stretches.get(id);if(!s)stretches.set(id,s={position:[],normal:[],color:[],lit:[],index:[]});const first=s.lit.length;N.getNormalMatrix(m);
for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).applyMatrix4(m);s.position.push(V.x,V.y,V.z);V.fromBufferAttribute(n,i).applyMatrix3(N).normalize();s.normal.push(V.x,V.y,V.z);const low=k==='rock'?.62+.38*Math.min(1,Math.max(0,(s.position.at(-2)-base)/.30)):.50+.50*Math.min(1,Math.max(0,(s.position.at(-2)-base)/.42));s.color.push(c.r*low,c.g*low,c.b*low);s.lit.push(k==='lamp'?1:0)}for(const i of ix)s.index.push(first+i)}}
for(const s of stretches.values()){const g=new T.BufferGeometry();for(const [k,n] of [['position',3],['normal',3],['color',3],['lit',1]])g.setAttribute(k,new T.Float32BufferAttribute(s[k],n));g.setIndex(s.index);const mesh=new T.Mesh(g,mat);mesh.name='Lamps and benches';mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh)}
const pools=dusk(scene,heads);return i=>{pools(i);candles(i);glow.value=[.16,.03,3.1][i]}}
// Built things press on the ground: stairs, plinths and the ring wall.
function weight(cover){
 const box=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],c=Math.cos(.044),s=Math.sin(.044),ring=Array.from({length:72},(_,i)=>[6.1+7.2*Math.cos(i/36*Math.PI),123.2+7.2*Math.sin(i/36*Math.PI)]);
 cover.foot(box(-1.4,5.4,21.6,30.15),.55,1.1);cover.foot(box(-64.5,-58.9,69,71.35),.5,.8);cover.foot(ring,.62,.9);
 cover.foot([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[10.9+1.42*(u*c+v*s),232.1+1.42*(v*c-u*s)]),.7,.9);
}
// Fieldstone: a rounded block with a few flat breaks.
function boulder(){const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=v.x*2.1+v.z*1.3,b=v.y*2.7-v.x*1.7;v.multiplyScalar(.93+.07*Math.sin(a*1.9)+.05*Math.sin(b*2.6)+.025*Math.sin(a*6+b*5));v.y=Math.min(v.y,.62+.12*v.x);v.x=Math.max(v.x,-.78+.2*v.z);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
