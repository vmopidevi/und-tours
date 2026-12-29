import * as T from 'three';
import {random} from './ground.mjs';
// Each leaf follows an anchored, looping drop under a particular tree.
// Never move the camera, and respect the visitor's reduced-motion preference.
export function autumn(scene,trees){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const leaf=new T.Shape();leaf.moveTo(0,-.98);for(let [x,y] of [[.08,-.5],[.55,-.56],[.49,-.28],[.94,.08],[.53,.17],[.59,.6],[.21,.37],[0,1],[-.21,.37],[-.59,.6],[-.53,.17],[-.94,.08],[-.49,-.28],[-.55,-.56],[-.08,-.5]])leaf.lineTo(x,y);leaf.closePath();
 // Light passes through a falling leaf, so it never turns to a black speck.
 const blade=new T.MeshLambertMaterial({side:T.DoubleSide});blade.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*hemisphereLights[0].skyColor*.3;')};
 const R=random(11944),particles=[];for(let [x,z,h,r] of trees){if(x< -93||x>70||z<26||z>212||h<9)continue;for(let i=0;i<3;i++){let a=R()*6.28;const q=r*(.25+.4*R());particles.push([x+Math.sin(a)*q,z+Math.cos(a)*q,Math.min(5,h*.34),R(),.07+R()*.05,.045+R()*.042,R()*6.28])}}
 const drops=new T.InstancedMesh(new T.ShapeGeometry(leaf),blade,particles.length);drops.name='October breeze';drops.frustumCulled=false;drops.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(drops);
 const shades=[0xc86818,0xb74111,0xe0ab43,0x9b5621,0xb88628].map(c=>new T.Color(c));particles.forEach((a,i)=>drops.setColorAt(i,shades[i%5]));
 const o=new T.Object3D(),sway=scene.userData.canopyWind;let t=0,last=0,until=0;
 return function wind(now,active,visitor){
  if(reduced.matches||document.hidden||visitor.y>26){drops.visible=false;last=now;return false}
  if(active)until=now+11000;
  if(now>=until||!active&&now-last<40)return false;
  let dt=Math.min(.052,(now-last)*.001);last=now;t+=dt*(Math.min(1,(until-now)/2500));if(sway)sway.value=t;
  drops.visible=true;let shown=0;for(let i=0;i<particles.length;i++){
   const [x,z,h,f,r,s,a]=particles[i],u=(t*r+f)%1,y=(1-u)*h;
   if(Math.hypot(x-visitor.x,z-visitor.z)>27)continue;
   o.position.set(x+u*3.5+Math.cos(t*1.49+a)*.81,y+.052,z+1.55*u+.41*Math.sin(a+t*1.08));
   o.rotation.set(a+t*2.38,t*1.3+a,Math.sin(t*1.21+i)*1.15);
   const distance=o.position.distanceTo(visitor);
   o.scale.setScalar(s*Math.max(0,Math.min(1,(distance-4)/4,(23-distance)/9,u*9,(1-u)*14)));o.updateMatrix();drops.setColorAt(shown,shades[i%5]);drops.setMatrixAt(shown++,o.matrix);
  }drops.count=shown;drops.instanceColor.needsUpdate=true;drops.instanceMatrix.needsUpdate=true;return true
 }
}
