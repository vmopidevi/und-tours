import * as T from 'three';
import {random} from './ground.mjs';
import {sink} from './slope.mjs';
import {coverageTexture,haze} from './foliage.mjs';
// Silhouettes outside the walkable quad. Keep the far side of the lake wooded
// without loading textured geometry for each background tree. The woods are
// split into blocks so a phone only draws the ones ahead of it.
const BLOCK=760;
// Nothing flat stands within 60 m of anywhere a visitor can walk. The belt in
// grove.mjs fills that ground with whole trees.
const near=(x,z)=>x>-233&&x<215&&z>-138&&z<350;
export function treeline(scene,land){const R=random(3094),m=new T.Object3D(),blocks=new Map();
 // Left half: a broad crown, boughs painted from the back forward, each lit on
 // top and dark beneath. Right half: a conifer, whorl over whorl.
 const crown=coverageTexture(512,(c,S)=>{
  c.save();c.scale(.5,1);
  const boughs=[];for(let i=0;i<150;i++){const a=R()*Math.PI*2,q=Math.sqrt(R()),wide=168+20*Math.sin(a*5)+14*Math.cos(a*9);boughs.push([256+q*wide*Math.sin(a),262+q*wide*1.18*Math.cos(a),q])}
  boughs.sort((a,b)=>b[1]-a[1]+(a[2]-b[2])*60);
  for(const [x,y] of boughs){const s=22+R()*22,base=(.42+.5*(1-y/S))*(.8+R()*.34);
   for(let j=0;j<150;j++){const h=R()*6.28,r=Math.sqrt(R())*s,u=x+r*1.25*Math.sin(h),v=y+r*.8*Math.cos(h),k=Math.min(255,255*(base+.30*(y-v)/s+(R()-.5)*.20));c.fillStyle='rgb('+[k,k*(.94+R()*.06),k*.9].map(Math.round)+')';c.fillRect(u,v,4+R()*5,2+R()*4)}}
  c.restore();
  for(let j=0;j<30;j++){const f=j/29,y=492-f*468,w=8+104*Math.pow(1-f,.9)*(.82+R()*.3);
   for(let i=0;i<360;i++){const s=(R()*2-1),d=Math.abs(s),k=Math.min(255,255*((.40+.42*f)*(.72+R()*.4)+.12*d));c.fillStyle='rgb('+[k*.94,k,k*.92].map(Math.round)+')';c.fillRect(384+s*w,y+d*d*20-R()*20*(1.1-d),2+R()*3,2+R()*4)}}
 },.5);
 // Slow swells of age and soil, so the skyline rises and dips.
 const swell=(x,z)=>.5+.27*Math.sin(x*.021+1.3*Math.sin(z*.013))+.23*Math.sin(x*.047+z*.031+2.1);
 function place(x,z,h,w,col){
  const fir=R()<.14?1:0,tip=R();h*=(.62+.62*swell(x,z))*(tip>.93?1.34:tip<.2?.74:1);if(fir){h*=1.08;w=h*(.52+R()*.2);col=firs[~~(R()*firs.length)]}else w*=.8+R()*.5;
  const key=Math.floor(x/BLOCK)+','+Math.floor(z/BLOCK);let b=blocks.get(key);if(!b)blocks.set(key,b={items:[],dark:[]});
  const c=new T.Color(col).multiplyScalar(.66+R()*.44);for(let a of [R()*.55,1.47+R()*.55]){m.position.set(x,h*(fir?.53:.47),z);m.rotation.set(fir?0:-.12,a,(R()-.5)*(fir?.04:.2),'YXZ');m.scale.set(w*1.12,h*1.16,1);m.updateMatrix();b.items.push([m.matrix.clone(),c,fir])}m.position.set(x,.1,z);m.rotation.set(-Math.PI/2,0,0);m.scale.set(w*.82,w*.7,1);m.updateMatrix();b.dark.push([m.matrix.clone()])}
 // Mostly olive, green and old gold with few reds, as in quad-aerial.jpg.
 const firs=[0x4a6350,0x536c50,0x445c4c,0x5e7a72];
 const colors=[0x5a6d34,0x56702f,0x6b7a34,0x8a8630,0x6f8238,0xb08a30,0xb3742a,0x808d34,0x486038,0x6d7d3c,0xc08a2c,0xa8482a];
 for(let i=0;i<6500;i++){
  const x=-730+R()*1460,z=-735+R()*1370;if(near(x,z))continue;
  if(land.wet(x,z)||land.blocked(x,z))continue;
  let h=10+R()*12;place(x,z,h,h*(.62+R()*.57),colors[~~(R()*colors.length)]);
 }
 for(let i=0;i<550;i++){let x=R()*625-322,z=R()*156-207;if(!near(x,z)&&!land.wet(x,z)&&!land.blocked(x,z)&&!land.onPath(x,z,.5))place(x,z,12+R()*12,13+R()*8,colors[~~(R()*colors.length)])}
 const g=new T.PlaneGeometry();g.attributes.uv.array.set([0,0,1,0,0,1,1,1]); // the crown map is stored top row first
 const mat=new T.MeshLambertMaterial({map:crown,side:T.DoubleSide,alphaTest:.5});mat.userData.canopy=true;mat.customProgramCacheKey=()=>'woods';
 // Lit as one mass from above, so the woods follow the light mode.
 mat.onBeforeCompile=s=>{s.vertexShader='attribute float fir;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x=vMapUv.x*.5+fir*.5;');s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',haze).replace('#include <normal_fragment_begin>','vec3 normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.55*normalize(vViewPosition)),nonPerturbedNormal=normal;')
  .replace('#include <alphatest_fragment>','diffuseColor.a=clamp((diffuseColor.a-.5)/max(fwidth(diffuseColor.a),.06)+.5,0.,1.);if(diffuseColor.a<.06)discard;')};
 const floor=new T.MeshBasicMaterial({map:crown,color:0x2f3921,alphaTest:.63}),shades=[];
 const patch=g.clone();for(let i=0,a=patch.attributes.uv.array;i<8;i+=2)a[i]*=.5;
 function inst(material,items,name){const s=material===floor?patch:g.clone();if(s!==patch)s.setAttribute('fir',new T.InstancedBufferAttribute(new Float32Array(items.map(a=>a[2])),1));const n=new T.InstancedMesh(s,material,items.length);items.forEach(([mx,c],i)=>{n.setMatrixAt(i,mx);if(c)n.setColorAt(i,c)});n.name=name;sink(n).computeBoundingSphere();scene.add(n);return n}
 for(const b of blocks.values()){inst(mat,b.items,'North woods');shades.push(inst(floor,b.dark,'Woodland floor'))}
 // The woodland floor can only be seen from the air.
 return eye=>{for(const s of shades)s.visible=eye.y>14};
}
