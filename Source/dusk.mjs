import * as T from 'three';import {mapTexture} from './ground.mjs';import {grade} from './terrain.mjs';
// Emissive cones are baked to transparent radial pools rather than dozens of
// real-time lights. Billboard halos and pools are off outside of dusk mode.
// A light with no height, like the Grotto's candles, lights the ground only.
export function dusk(scene,heads){
 const make=(points)=>mapTexture(128,(ctx)=>{let g=ctx.createRadialGradient(64,64,0,64,64,64);points.forEach(([k,col])=>g.addColorStop(k,col));ctx.fillStyle=g;ctx.fillRect(0,0,128,128)});
 const haze=make([[0,'#fff2baed'],[.06,'#ffdb89bc'],[.21,'#ffc47536'],[.5,'#ffa8430b'],[1,'#ffaf3c00']]);
 const halo=new T.SpriteMaterial({map:haze,transparent:true,opacity:.74,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 let group=new T.Group(),obj=new T.Object3D();group.name='Dusk · bronze lamps';
 const shade=make([[0,'#ffcf889a'],[.18,'#ffd29c79'],[.49,'#ffb9612f'],[1,'#ffb96100']]);
 const pool=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shade,blending:T.AdditiveBlending,transparent:true,opacity:.51,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.7}),heads.length);
 for(let [i,[x,y,z,cluster]] of heads.entries()){
  if(y!==null){const sp=new T.Sprite(halo);sp.position.set(x,y,z);sp.scale.setScalar(cluster?4.7:3.2);group.add(sp)}obj.position.set(x,.069+grade(x,z),z);obj.rotation.set(-Math.PI/2,0,0);obj.scale.setScalar(cluster?9:8.7);obj.updateMatrix();pool.setMatrixAt(i,obj.matrix)
 }
 group.add(pool);group.visible=false;scene.add(group);return i=>{group.visible=i===2}
}
