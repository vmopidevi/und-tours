import * as T from 'three';
import {random,mapTexture} from './ground.mjs';
import {TAU,smooth,kit} from './sacred-heart-kit.mjs';
// The mapped walk forms a circle around this centre. The statue stands 1.03 m
// from it, toward the Dome. All values are local metres in world orientation.
export const RING={x:6.1,z:123.2,wall:7.2,inner:6.82,outer:11.86,top:.57};
const red=[0xc3121d,0xd61a22,0xb00d1b,0xe0322c];
let tile;
export function paverTexture(){
  // 90-degree herringbone on a 16 x 16 half-brick grid, exact tile repeat.
  return tile??=mapTexture(1024,(c,n)=>{
    const R=random(4417),s=n/16;c.fillStyle='#5d5347';c.fillRect(0,0,n,n);
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      const m=((x-y)%4+4)%4;if(m!==0&&m!==2)continue;
      const v=R(),l=140+v*26,w=m?1:2,h=m?2:1,yy=m?y-1:y,warm=R();c.fillStyle=`rgb(${l+27+warm*10|0},${l+3+R()*5|0},${l-26-warm*8+R()*8|0})`;
      for(const dx of [0,-16])for(const dy of [0,16]){const X=(x+dx)*s+2,Y=(yy+dy)*s+2,W=w*s-4,H=h*s-4;c.fillRect(X,Y,W,H);
        // Tumbled edges: a worn light arris above and a shaded one below.
        const f=c.fillStyle;c.fillStyle='rgba(255,246,228,.20)';c.fillRect(X,Y,W,2);c.fillRect(X,Y,2,H);c.fillStyle='rgba(50,36,22,.26)';c.fillRect(X,Y+H-2,W,2);c.fillRect(X+W-2,Y,2,H);c.fillStyle=f}
    }
    for(let i=0;i<26000;i++){const v=R();c.fillStyle=v<.45?'rgba(74,58,42,.20)':v<.8?'rgba(255,248,232,.17)':'rgba(150,92,60,.18)';c.fillRect(R()*n,R()*n,1+R()*2.4,1+R()*2.2)}
  });
}
// North walk: 2026 procession photographs show a running dark band on both
// sides. It stops at each crossing and widens gently into it.
export const northWalk=z=>z<77?2.3+.045*(z-39.1):4+.049*(z-76.8);
export const northHalf=z=>{const [a,b]=z<77?[42.1,75.33]:[78.38,111.82];return 1.37+.83*Math.pow(Math.max(0,1-Math.min(z-a,b-z)/3.5),2)};
export function plaza(scene,statue,stone,merge,land={}){
  const {plants,cover}=land;
  const group=new T.Group();group.name='Sacred Heart · plaza';group.position.set(RING.x,0,RING.z);
  // Curved granite seat wall. Flush coping and real vertical joints; its
  // height is estimated against the people beside it.
  const k=kit(1.1),blocks=40,step=TAU/blocks;
  for(let i=0;i<blocks;i++)for(const [r0,r1,y0,y1,color] of [[RING.inner+.03,RING.wall-.025,0,RING.top-.105,0x9c9993],[RING.inner,RING.wall,RING.top-.1,RING.top,0xbdbab2]]){
    const a=i*step+.0009,b=(i+1)*step-.0009,at=(r,q,y)=>[Math.sin(q)*r,y,Math.cos(q)*r],m=(a+b)/2,tone=.96+.075*Math.abs(Math.sin(i*12.99));
    const shade=()=>tone;
    k.grid(3,1,(u,v)=>[...at(r1,a+(b-a)*u,y0+(y1-y0)*v),shade()],color);
    k.grid(3,1,(u,v)=>[...at(r1+(r0-r1)*v,a+(b-a)*u,y1),shade()],color);
    k.grid(3,1,(u,v)=>[...at(r0,b+(a-b)*u,y0+(y1-y0)*v),shade()],color);
  }
  k.grid(120,1,(u,v)=>{const a=u*TAU;return [Math.sin(a)*(RING.wall-.05),v*(RING.top-.02),Math.cos(a)*(RING.wall-.05)]},0x45433f);
  const wall=k.mesh(stone,'Sacred Heart · seat wall');group.add(wall);
  // Planting zones in polar coordinates about the pedestal. Front is north.
  const sx=statue[0]-RING.x,sz=statue[1]-RING.z,noise=(x,z)=>.5+.25*Math.sin(x*2.3+Math.sin(z*1.7))+.25*Math.sin(z*3.1-x*1.3);
  function zone(x,z){
    const dx=x-sx,dz=z-sz,r=Math.hypot(dx,dz),a=Math.abs(Math.atan2(dx,-dz)),edge=Math.hypot(x,z);
    const n=noise(x,z)*.22+.20*Math.sin(r*2.1+a*3)-.06;
    if(a<1.52+n&&edge<6.68+n*.3&&r>1.12)return 0;       // red geraniums
    if(a<2.22+n)return 1;                                // feathery bronze-green border
    return 2;                                            // low evergreen groundcover
  }
  const height=(x,z)=>{const r=Math.hypot(x,z),q=zone(x,z);return .43+.09*smooth(6.7,3.5,r)+(q===0?.145:q===1?.11:.045)*smooth(6.86,6.6,r)+.035*noise(x*2.7,z*2.7)};
  const tones=[0x2c4a1c,0x5d5a34,0x35502a].map(c=>new T.Color(c)),c=new T.Color(),R=random(5821);
  const pts=[],colors=[],index=[],na=64,nr=12;
  for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){
    const a=i/na*TAU,r=(RING.inner+.02)*Math.sqrt(j/nr),x=Math.sin(a)*r,z=Math.cos(a)*r;
    pts.push(x,height(x,z)-.04,z);c.copy(tones[zone(x,z)]).multiplyScalar((.55+R()*.2)*(.35+.65*smooth(1.0,2.0,Math.max(Math.abs(x-sx),Math.abs(z-sz))))*(.6+.4*smooth(6.84,6.3,r)));colors.push(c.r,c.g,c.b);
    if(i&&j){const q=pts.length/3-1,p=q-na-2;index.push(p,q-1,q,p,q,p+1)}
  }
  plants.soil(RING.x,RING.z,pts,colors,index);
  // Geraniums in the crescent facing the Main Building, a feathery border,
  // then low evergreen cover, laid as leaf sprays over the dark bed.
  const clear=(x,z)=>Math.max(Math.abs(x-sx),Math.abs(z-sz))>1.17;
  // Beds are set out in overlapping drifts: each has its own red, height and
  // vigour, some are nearly spent, and foliage shows where two of them part.
  const drifts=Array.from({length:46},(_,i)=>{const a=i*2.399963+R()*.6,r=RING.inner*Math.sqrt((i+.5)/46);return [Math.sin(a)*r,Math.cos(a)*r,R(),R(),R()]});
  const drift=(x,z)=>{let p=null,q=null,d=99,e=99;const wx=x+.45*Math.sin(z*2.1+x),wz=z+.45*Math.sin(x*2.4-z);for(const c of drifts){const l=Math.hypot(wx-c[0],wz-c[1])*(.8+.5*c[4]);if(l<d){q=p;e=d;p=c;d=l}else if(l<e){q=c;e=l}}return [R()<.5-Math.min(.5,(e-d)*1.1)?q:p,e-d]};
  if(plants)for(let i=0;i<2300;i++){
    const t=i*2.399963,r=Math.sqrt((i+.5)/2300)*(RING.inner-.10),x=Math.sin(t)*r+(R()-.5)*.12,z=Math.cos(t)*r+(R()-.5)*.12;if(!clear(x,z)||Math.hypot(x,z)>RING.inner-.08)continue;
    const [[,,tall,full,tone],seam]=drift(x,z),q=zone(x,z),y=height(x,z),X=x+RING.x,Z=z+RING.z,up=.13*tall-.03;
    if(q===0){if(i%4<3)plants.low(X,y+.02+up*.6,Z,.30+.10*tall,'geranium',tone>.8?0x7a8a3a:0x5e8038,.78,.72+.5*tall);
      if(R()<(seam<.10?.45:.62+.40*full))plants.bloom(X+(R()-.5)*.16,y+.09+up+R()*.09,Z+(R()-.5)*.16,.19+R()*.15,'umbel',R()<.05+.16*(1-full)?0x7c3a22:red[(tone*4+R()*1.2|0)%4],null,.95,.62+.62*tone)}
    else if(q===1){if(i%3)plants.low(X,y+.05+up*.8,Z,.28+.18*tall,'feather',R()<.25+.4*tone?0xa5946a:0x949d72,.95,.75+.45*full)}
    else if(i%4<3)plants.low(X,y+.02+up*.3,Z,.32+.08*full,'box',tone>.6?0x74864a:0x64804a,.8,.78+.4*tone);
  }
  scene.add(group);return group;
}
