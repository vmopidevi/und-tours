import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random,mapTexture} from './ground.mjs';
import {V,TAU,kit} from './sacred-heart-kit.mjs';
import {figure} from './sacred-heart-figure.mjs';
import {plaza,RING} from './sacred-heart-plaza.mjs';
// Sacred Heart of Jesus, Robert Cassiani, dedicated 1893. Position unchanged.
const x0=5.85,z0=122.2,base=.36,seat=2.86;
const grey=0xaaa79f,mid=0x8f8d88,pale=0xc6c1b6,buff=0xcbb9a2,rose=0xbd7561,brown=0x94705f;
function granite(){
  return mapTexture(256,(c,n)=>{
    const R=random(771);c.fillStyle='#e6e4e0';c.fillRect(0,0,n,n);
    for(let i=0;i<9000;i++){const v=R();c.fillStyle=v<.4?'#77747066':v<.75?'#ffffff88':'#b3a49a66';c.fillRect(R()*n,R()*n,1+R()*2,1+R()*2)}
  });
}
// Front lettering and IHS roundel share one small texture and one draw call.
function carving(){
  return mapTexture(1024,(c,n)=>{
    const R=random(88);c.fillStyle='#97958f';c.fillRect(0,0,n,n);
    for(let i=0;i<30000;i++){const v=R();c.fillStyle=v<.5?'#5f5d5a55':v<.8?'#d8d5cf55':'#8a746866';c.fillRect(R()*n,R()*n,2+R()*2,2+R()*2)}
    c.textAlign='center';c.textBaseline='middle';
    const letter=(t,x,y,size,angle=0)=>{c.save();c.translate(x,y);c.rotate(angle);c.font=`600 ${size}px Copperplate, "Copperplate Gothic Light", Georgia, serif`;c.fillStyle='#45423e';c.fillText(t,3,4);c.fillStyle='#e2ddd1';c.fillText(t,0,0);c.restore()};
    // Tablet occupies the left 640 px. VENITE is set on an arch, OMNES has a stop.
    [...'VENITE'].forEach((t,i)=>{const a=(i-2.5)*.148;letter(t,320+Math.sin(a)*560,860-Math.cos(a)*560,92,a)});
    [...'AD ME'].forEach((t,i)=>letter(t,320+(i-2)*82,492,92));[...'OMNES.'].forEach((t,i)=>letter(t,326+(i-2.5)*82,664,92));
    c.strokeStyle='#d8d2c4';c.lineWidth=7;for(const r of [170,146]){c.beginPath();c.arc(832,192,r,0,TAU);c.stroke()}
    letter('IHS',832,206,148);c.beginPath();c.moveTo(832,58);c.lineTo(832,126);c.moveTo(806,82);c.lineTo(858,82);c.stroke();
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(832,330);c.lineTo(832+(i-1)*32,282);c.stroke()}
  });
}
function pedestal(material){
  const k=kit(1.7),{course,box,lathe,add,ball}=k;
  // Two broad battered courses, then a third with projecting corner blocks.
  course([[1.06,-.12],[1.055,.0],[.955,.46],[.93,.50]],grey);
  course([[.86,.49],[.86,.80],[.80,.875],[.78,.90]],grey);course([[.863,.785],[.863,.803],[.80,.88],[.78,.905]],pale);
  course([[.61,.88],[.61,1.24],[.55,1.35]],mid);
  for(const x of [-1,1])for(const z of [-1,1]){
    const u=x*.515,v=z*.515;
    course([[.195,.89],[.195,1.20],[.182,1.215],[.182,1.25],[.166,1.262],[.166,1.33],[.15,1.35]],grey,u,v);
    // Moulded foot, polished rose shaft, necking and foliate capital.
    lathe([[.15,1.35],[.15,1.40],[.128,1.415],[.136,1.445],[.108,1.475],[.118,1.50],[.093,1.525]],brown,u,v,16);
    lathe([[.0915,1.52],[.0905,2.05]],rose,u,v,18);
    lathe([[.093,2.045],[.112,2.06],[.112,2.085],[.092,2.10],[.10,2.15],[.142,2.215],[.15,2.225]],brown,u,v,16);
    for(let i=0;i<8;i++){const a=i*TAU/8+TAU/16;ball([u+Math.sin(a)*.128,2.185,v+Math.cos(a)*.128],[.032,.038,.032],i%2?brown:0xa17c67,null,7,5)}
    course([[.158,2.22],[.168,2.24],[.168,2.275]],brown,u,v);
    // Entablature blocks step out above each column and slope to the cornice.
    course([[.155,2.27],[.155,2.375]],mid,u,v);course([[.182,2.37],[.182,2.565],[.165,2.595]],grey,u,v);
  }
  course([[.44,1.30],[.44,2.40]],mid);course([[.555,2.30],[.555,2.56]],mid);
  course([[.50,2.555],[.665,2.562],[.665,2.59],[.49,2.715]],grey);
  // Corner-cut buff cornice below the bronze plate.
  course([[.47,2.68,.17],[.47,2.73,.17],[.505,2.755,.18],[.505,2.79,.18],[.475,2.80,.17],[.44,2.845,.16],[.425,seat,.155]],buff);
  const shield=new T.Shape();for(const [i,p] of [[-.275,-.075],[-.10,-.085],[0,-.17],[.10,-.085],[.275,-.075],[.275,.12],[.215,.165],[.19,.155],[.11,.205],[-.11,.205],[-.19,.155],[-.215,.165],[-.275,.12]].entries())shield[i?'lineTo':'moveTo'](...p);
  for(let i=0;i<4;i++){
    const a=i*TAU/4;
    box(.57,.86,.13,grey,0,1.835,.505,a);          // plain die panels, inscribed at the front
    const sill=new T.BoxGeometry(.64,.17,.06).rotateX(-.92).translate(0,1.315,.615).rotateY(a);add(sill,pale);
    add(new T.ExtrudeGeometry(shield,{depth:.055,bevelEnabled:false}).translate(0,2.475,.645).rotateY(a),grey);
  }
  return k.mesh(material,'Sacred Heart · pedestal');
}
// The real monument is uplit at dusk. Two analytic lamps in the material avoid
// adding scene lights (and their cost) to every surface on the quad.
function uplight(material,night){
  material.onBeforeCompile=s=>{
    s.uniforms.heartNight=night;
    s.vertexShader='varying vec3 heartP,heartN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nheartP=(modelMatrix*vec4(position,1.)).xyz;heartN=mat3(modelMatrix)*normal;');
    s.fragmentShader='uniform float heartNight;varying vec3 heartP,heartN;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(heartNight>.0){vec3 hn=normalize(heartN)*(gl_FrontFacing?1.:-1.);float glow=0.;
      for(int i=0;i<2;i++){vec3 l=vec3(${x0.toFixed(2)},.55,${z0.toFixed(2)}+(i==0?-4.4:4.6))-heartP;float d=length(l);glow+=max(0.,dot(hn,l/d))*(i==0?1.:.8)*9./(9.+d*d);}
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.36)*glow*heartNight;}`);
  };
  material.customProgramCacheKey=()=>'sacred-heart-uplight';return material;
}
export function sacredHeart(scene,land){
  // The seat wall now bounds the planting, so visitors walk around it.
  land?.solids?.push([RING.x,RING.z,RING.wall]);
  const night={value:0},stone=uplight(new T.MeshStandardMaterial({map:granite(),vertexColors:true,roughness:.7}),night);
  const metal=uplight(new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.28}),night);
  const group=new T.Group();group.name='Sacred Heart · monument';group.position.set(x0,base,z0);group.rotation.y=Math.PI;
  const plinth=pedestal(stone),statue=figure(metal);statue.position.y=seat+.455;group.add(plinth,statue);
  const tablet=new T.PlaneGeometry(.565,.855).translate(0,1.835,.5735),disc=new T.CircleGeometry(.118,32).translate(0,2.49,.7025);
  const face=(g,x,y,w,h)=>{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*w)/1024,1-(y+(1-uv.getY(i))*h)/1024)};
  face(tablet,0,28,640,968);face(disc,656,16,352,352);
  const text=new T.Mesh(mergeGeometries([tablet,disc],false),uplight(new T.MeshStandardMaterial({map:carving(),roughness:.75}),night));tablet.dispose();disc.dispose();
  text.name='Sacred Heart · inscription';text.receiveShadow=true;group.add(text);
  // Follow the existing dusk lamps without changing detail.mjs.
  let lamps;plinth.onBeforeRender=()=>{lamps??=scene.getObjectByName('Dusk · bronze lamps');night.value=lamps?.visible?3.4:0};
  scene.add(group);plaza(scene,[x0,z0],stone,mergeGeometries,land);
}
