import * as T from 'three';import {mapTexture,random} from './ground.mjs';import {sink} from './slope.mjs';
// The stadium field, and the tree cover that carries the town to the horizon.
export function field(scene,land=scene.userData.land){
 const tex=mapTexture(1024,(c,s)=>{const W=48.77,L=109.73;c.scale(s/W,s/L);for(let i=0;i<24;i++){c.fillStyle=i%2?'#497941':'#447439';c.fillRect(0,i*L/24,W,L/24+.1)}c.fillStyle='#faf4df';for(let i=0;i<=20;i++){let y=(i+2)*L/24;c.fillRect(0,y-.075,W,.15);if(i%2)continue;let n=50-5*Math.abs(i-10);if(n>0)for(let j of [-1,1]){c.save();c.translate(W/2+j*15,y);c.rotate(j*Math.PI/2);c.textAlign='center';c.textBaseline='middle';c.font='bold 2.3px Arial';c.fillText(n,0,0);c.restore()}}for(let i=0;i<100;i++)for(let x of [1.2,18.1,30.6,47.5])c.fillRect(x-.22,9.145+i*.9144,.44,.083);for(let j=0;j<2;j++){c.save();c.translate(W/2,j?L-4.57:4.57);if(j)c.rotate(Math.PI);c.fillStyle='#182f4e';c.fillRect(-W/2,-4.5,W,9);c.fillStyle='#e3c588';c.textAlign='center';c.textBaseline='middle';c.font='bold 5px Georgia';c.fillText('NOTRE DAME',0,0);c.restore()}c.strokeStyle='#fffdec';c.lineWidth=.52;c.strokeRect(0,0,W,L)});
 // Turf and goal posts share one mesh. The posts sample the white sideline.
 const v=[],uv=[],col=[],nor=[],quad=(p,t,c,n)=>{for(const i of [0,1,2,0,2,3]){v.push(...p[i]);uv.push(...t[i]);col.push(...c);nor.push(...n)}},X=422,Z=501.6,W=48.77/2,L=109.73/2,line=[.002,.5];
 quad([[X-W,.14,Z+L],[X+W,.14,Z+L],[X+W,.14,Z-L],[X-W,.14,Z-L]],[[0,0],[1,0],[1,1],[0,1]],[1,1,1],[0,1,0]);
 for(const z of [446.74,556.46])for(const [x0,x1,y0,y1] of [[421.93,422.07,0,3.2],[419.18,424.82,3.07,3.21],[419.11,419.25,3.1,12.2],[424.75,424.89,3.1,12.2]])for(const s of [-1,1])quad([[x0,y0,z+s*.06],[x1,y0,z+s*.06],[x1,y1,z+s*.06],[x0,y1,z+s*.06]],[line,line,line,line],[.94,.56,.10],[0,0,s]);
 const g=new T.BufferGeometry();for(const [k,a,n] of [['position',v,3],['uv',uv,2],['color',col,3],['normal',nor,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
 const pitch=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,vertexColors:true,side:T.DoubleSide,roughness:1}));pitch.name='Stadium field';pitch.receiveShadow=true;scene.add(pitch);
 // Tree cover for everything past the quad: the same painted crowns as the
 // north woods, two crossed cards each, in one draw. They are only drawn from
 // the air; at eye level the halls and nearer trees hide them.
 const woods=scene.getObjectByName('North woods'),floor=scene.getObjectByName('Woodland floor');if(!woods)return;
 const R=random(70412),tones=[0x5a6d34,0x56702f,0x6b7a34,0x8a8630,0x6f8238,0xb08a30,0xa86c2a,0x808d34,0x486038,0x6d7d3c,0x9a4028],o=new T.Object3D(),c=new T.Color(),items=[],hum=(x,z)=>.5+.25*Math.sin(x*.013+1.7*Math.sin(z*.009))+.25*Math.sin(z*.017-x*.006+2);
 for(let i=0;i<16000&&items.length<5200;i++){
  const a=R()*2*Math.PI,d=170+940*Math.pow(R(),.66),x=Math.cos(a)*d*1.08,z=90+Math.sin(a)*d;
  if(x>-200&&x<200&&z>-150&&z<300||z<-120&&x>-740&&x<740||x>380&&x<464&&z>430&&z<572)continue; // quad, lakes and their woods, stadium
  if(R()>.14+1.35*Math.pow(hum(x,z),1.8)||land.wet(x,z)||[[0,0],[5,0],[-5,0],[0,5],[0,-5]].some(([u,w])=>land.blocked(x+u,z+w))||land.onPath(x,z,1.6))continue;
  const h=9+R()*10;items.push([x,z,h,h*(.66+R()*.5)]);
 }
 // The woods' shader reads one 'fir' flag per card (0 is the broad crown), so
 // this larger batch needs its own; a borrowed, shorter one fails to draw.
 const card=woods.geometry.clone();card.setAttribute('fir',new T.InstancedBufferAttribute(new Float32Array(items.length*2),1));
 const cards=new T.InstancedMesh(card,woods.material,items.length*2),shade=new T.InstancedMesh(floor.geometry,floor.material,items.length);
 items.forEach(([x,z,h,w],i)=>{c.set(tones[R()*tones.length|0]).multiplyScalar(.68+R()*.42);[R()*.55,1.47+R()*.55].forEach((a,k)=>{o.position.set(x,h*.47,z);o.rotation.set(-.12,a,(R()-.5)*.16,'YXZ');o.scale.set(w*1.12,h*1.16,1);o.updateMatrix();cards.setMatrixAt(2*i+k,o.matrix);cards.setColorAt(2*i+k,c)});
  o.position.set(x,.12,z);o.rotation.set(-Math.PI/2,0,0);o.scale.set(w*.86,w*.74,1);o.updateMatrix();shade.setMatrixAt(i,o.matrix)});
 for(const [m,name] of [[cards,'Distant tree cover'],[shade,'Distant tree shade']]){const full=m.count;m.name=name;sink(m).frustumCulled=false;m.onBeforeRender=(_r,_s,cam)=>{m.count=cam.position.y>14?full:0};scene.add(m)}
}
