import * as THREE from 'three';
import {toWorld} from './campus.mjs';
import {grade} from './terrain.mjs';

// All lengths in metres. Geometry is batched by finish and district, not by bay.
export function addHalls(scene,geo){
 const root=new THREE.Group();root.name='University halls';scene.add(root);
 const PI=Math.PI, sin=Math.sin,cos=Math.cos,abs=Math.abs;
 let seed=1888;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grey=v=>[v,v,v];
 function tile(w,h,fn){
  const bytes=new Uint8ClampedArray(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const c=fn(i,j);bytes.set([c[0],c[1],c[2],c[3]??255],(j*w+i)*4);
  }
  const t=new THREE.DataTexture(new Uint8Array(bytes.buffer),w,h);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;
  t.generateMipmaps=true;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
 }
 function masonry(slate){
  const a=Array.from({length:512},()=>random());
  return tile(512,512,(i,j)=>{
   const h=slate?32:16,w=slate?32:512/11;
   const row=Math.floor(j/h),xx=(i+(row%2)*w/2)%512,x=xx%w,y=j%h;
   const k=a[row*16+Math.floor(xx/w)],noise=random()*13;
   if(slate)return grey((!x||y<2?122:212+28*k-y*.92)+noise);
   if(x<2||y<2)return grey(186+noise);
   const l=208+24*k+noise+(y===2?9:0);return [l,l-6+6*k,l-13+15*k];
  });
 }
 // Painted fanlight tracery and shadows deep in the reveals, shared at every LOD.
 const sash=tile(192,384,(i,j)=>{
  const x=abs(i-95.5),y=j-288,r=Math.hypot(x,Math.max(0,y)),ang=Math.atan2(y,x);
  if(r>95)return [0,0,0,0];
  if(r>80||j<12)return grey(y>0&&abs(sin(ang*10))<.065?132:212+random()*15);
  if(r>73||j<18)return grey(67);
  if(r>68||j<23||x<3||abs(y)<5||abs(j-151)<4||y>0&&(abs(sin(ang*6))*r<2||abs(r-34)<2))return [183,175,149];
  if(y<0&&(abs(x-35)<1.6||abs(j-86)<1.4||abs(j-220)<1.4))return grey(133);
  // dark room and tree line below, soft sky above; each light leans its own way
  const lean=sin(Math.floor((i-60)/36)*2.7+Math.floor(j/67)*4.1)*13;
  const l=30+72*Math.max(0,Math.min(1,(j-118)/120+.10*sin(i*.05)))+lean+7*sin(i*.09+j*.03)-(r>61||y<0&&y>-17?18:0);
  return [l*.90,l+2,l*1.06+5];
 });
 const textures={brick:masonry(false),slate:masonry(true),sash,trim:null};
 const batches=new Map(),palette=new Map();let district=0;
 function poly(mat,tint,pts,uv){
  const key=district+mat;
  if(!batches.has(key))batches.set(key,{mat,p:[],c:[],uv:[],ix:[],district});
  const b=batches.get(key),i=b.p.length/3;
  if(!palette.has(tint))palette.set(tint,new THREE.Color(tint).toArray());
  const rgb=palette.get(tint);
  for(const p of pts){b.p.push(...p);b.c.push(...rgb)}
  b.ix.push(i,i+1,i+2);if(pts.length===4)b.ix.push(i,i+2,i+3);
  if(uv)b.uv.push(...uv);
  else if(textures[mat]){
   const [x,y,z]=pts[0],dx=pts[1][0]-x,dz=pts[1][2]-z,len=Math.hypot(dx,dz)||1;
   for(const [X,Y,Z] of pts){const across=((X-x)*dx+(Z-z)*dz)/len;
    if(mat==='brick')b.uv.push(across/2.5,Y/2.32);
    else b.uv.push(across/3.6,Math.hypot(Y-y,((X-x)*dz-(Z-z)*dx)/len)/3.1);
   }
  }
 }
 // Oriented coordinate frame: +u right along wall, +d faces outdoors.
 const frame=(x,z,a=0)=>[x,z,cos(a),sin(a)];
 const pt=([x,z,c,s],u,y,d=0)=>[x+c*u-s*d,y,z+s*u+c*d];
 function at(f,u,d,angle=0){const [x,,z]=pt(f,u,0,d);return frame(x,z,Math.atan2(f[3],f[2])+angle)}
 const edge=(a,b)=>[a[0],a[1],(b[0]-a[0])/dist(a,b),(b[1]-a[1])/dist(a,b)];
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const stone=0xcbbba0,light=0xf2e6ca,shadow=0x847562,metal=0x354143,roof=0x59586a,buff=0xd6bd84;
 function panel(f,x,y,d,w,h,color,mat='trim'){
  const p=(u,v)=>pt(f,x+u,y+v,d);
  poly(mat,color,[p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],mat==='sash'?[0,0,1,0,1,1,0,1]:null);
 }
 function box(f,x,y,d,w,h,t,color,mat='trim'){
  const p=(u,v,k)=>pt(f,x+u*w/2,y+v*h,d+k*t/2);
  const a=p(-1,0,1),b=p(1,0,1),c=p(1,1,1),e=p(-1,1,1),A=p(-1,0,-1),B=p(1,0,-1),C=p(1,1,-1),E=p(-1,1,-1);
  for(const face of [[a,b,c,e],[B,A,E,C],[A,a,e,E],[b,B,C,c],[e,c,C,E],[A,B,b,a]])poly(mat,color,face);
 }
 function spindle(f,y,r,R,h,color,mat='trim',n=16){
  const p=(i,r,y)=>pt(f,r*cos(i*2*PI/n),y,r*sin(i*2*PI/n));
  for(let i=0;i<n;i++){
   const a=p(i+1,r,y),b=p(i,r,y),c=p(i,R,y+h),d=p(i+1,R,y+h);
   poly(mat,color,R?[a,b,c,d]:[a,b,c]);if(R)poly('trim',color,[d,c,pt(f,0,y+h)]);
  }
 }
 // Whole-number u offsets repeat the same picture and tell the shader how
 // brightly that room is lit after sunset (0 is dark). flat: square-headed.
 function glazed(f,x,y,d,w,h,flat=false){
  const t=random(),n=t<.62?0:t<.76?1:t<.92?2:3,a=n+.003,b=n+.997,v=flat?.735:1,p=(u,q)=>pt(f,x+u,y+q,d);
  poly('sash',[0xffffff,0xb9bdc0,0xfff2dc,0xd8dee4][Math.floor(random()*4)],[p(-w/2,0),p(w/2,0),p(w/2,h),p(-w/2,h)],[a,0,b,0,b,v,a,v]);
 }
 // Square-headed sash with a plain stone lintel and sill.
 function squareBay(f,x,y,w,h,d=0){
  glazed(f,x,y,d+.03,w,h,true);
  box(f,x,y-.13,d+.07,w+.22,.14,.24,stone);box(f,x,y+h,d+.05,w+.3,.24,.18,stone);
 }
 function windowBay(f,x,y,w,h,level,d=0){
  glazed(f,x,y,d+.061,w,h);
  if(level<1)return;
  box(f,x,y-.12,d+.105,w+.27,.14,.32,stone);
  if(level<2)return;
  const spring=y+h-w/2;
  for(const s of [-1,1])box(f,x+s*w*.46,y,d+.08,.12,spring-y,.16,stone);
  box(f,x,y+.07,d+.08,.044,spring-y,.08,light);
  box(f,x,y+h*.39,d+.08,w*.84,.052,.09,light);
  const a=(i,r,depth)=>pt(f,x+cos(PI*i/10)*r,spring+sin(PI*i/10)*r,d+depth);
  for(let i=0;i<10;i++){
   const r=w*.423,R=w*.535,face=i===4||i===5?light:stone;
   poly('trim',face,[a(i,r,.16),a(i,R,.16),a(i+1,R,.16),a(i+1,r,.16)]);
   poly('trim',shadow,[a(i,r,.06),a(i,r,.16),a(i+1,r,.16),a(i+1,r,.06)]);
  }
  box(f,x,y+h-.04,d+.105,.19,.24,.2,light);
 }
 // Pitched volumes, with a ridge along the long local axis.
 function pitch(f,y,L,W,h,hip=0,brick=buff){
  const A=L/2,B=W/2,K=Math.max(.01,A-hip),p=(x,z)=>pt(f,x,y,z);
  const a=p(-A,B),b=p(A,B),c=p(A,-B),d=p(-A,-B),l=pt(f,-K,y+h),r=pt(f,K,y+h);
  poly('slate',roof,[a,b,r,l]);poly('slate',roof,[c,d,l,r]);
  const side=hip?'slate':'brick',color=hip?roof:brick;
  poly(side,color,[d,a,l]);poly(side,color,[b,c,r]);
  box(f,0,y+h-.05,0,2*K+.15,.13,.19,metal);
 }
 function wing(x,z,angle,y,L,W,h,count=0,hip=2){
  const f=frame(x,z,angle);
  pitch(f,y,L,W,h,hip);
  for(const s of [-1,1]){
   const g=at(f,0,s*(W/2-.64),s===1?0:PI);
   for(let i=0;i<count;i++){
    const a=at(g,((i+.5)/count-.5)*(L-2*Math.max(hip,1.6)),0);
    box(a,0,y+.06,-1.15,1.68,2.21,2.3,0x837e72);
    windowBay(a,0,y+.35,1.22,1.77,1);
    pitch(at(a,0,-1.25,PI/2),y+2.26,2.97,2.08,1.12,0,stone);
    box(a,0,y+2.2,.09,1.9,.13,.23,light);
   }
  }
  if(L>24)for(const s of [-1,1]){
   const c=at(f,s*(L/2-hip-2),W*.13*s);
   box(c,0,y,0,1.25,h+1.6,.96,buff,'brick');
   for(const j of [1.03,1.52])box(c,0,y+h+j,0,1.49,.18,1.2,stone);
   for(const u of [-.32,.32])box(c,u,y+h+1.7,0,.37,.38,.42,0x785343);
  }
 }
 // Roof plane from eave a-b to ridge c-d in courses of two slates.
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function striped(a,b,c,d,n,one,two){
  for(let i=0;i<n;i++)poly('slate',i%2?two:one,[mix(a,d,i/n),mix(b,c,i/n),mix(b,c,(i+1)/n),mix(a,d,(i+1)/n)]);
 }
 // Four slopes to a flat top, optionally overhanging the wall by o.
 function flatHip(f,y,hw,hd,inset,h,n,one,two,top=metal){
  const p=(x,z,Y)=>pt(f,x,Y,z),A=[[-hw,hd],[hw,hd],[hw,-hd],[-hw,-hd]],k=q=>[q[0]-Math.sign(q[0])*inset,q[1]-Math.sign(q[1])*inset];
  A.forEach((q,i)=>{const r=A[(i+1)%4],K=k(q),Q=k(r);striped(p(...q,y),p(...r,y),p(...Q,y+h),p(...K,y+h),n,one,two)});
  if(hw>inset&&hd>inset){const K=A.map(k);poly('trim',top,K.map(q=>p(...q,y+h)));}
 }
 const fan=(f,mat,color,pts,d)=>{for(let i=1;i<pts.length-1;i++)poly(mat,color,[pts[0],pts[i],pts[i+1]].map(([u,y])=>pt(f,u,y,d)))};
 // Sloping coping between two points of a wall.
 function coping(f,u,y,U,Y,w,d0,d1,color){
  const l=Math.hypot(U-u,Y-y),a=-(Y-y)/l*w,b=(U-u)/l*w,p=(x,z,d)=>pt(f,x,z,d),q=U>u?1:-1;
  const A=[u,y],B=[U,Y],C=[U,Y+w*l/abs(U-u)],D=[u+a*q,y+b*q];
  const face=[A,B,C,D].map(v=>p(...v,d1));poly('trim',color,q>0?face:face.reverse());
  const top=[p(...D,d1),p(...C,d1),p(...C,d0),p(...D,d0)],under=[p(...A,d0),p(...B,d0),p(...B,d1),p(...A,d1)];
  poly('trim',color,q>0?top:top.reverse());poly('trim',color,q>0?under:under.reverse());
 }
 // Gabled wall bay with its own striped roof running back depth metres.
 function gable(f,hw,eave,peak,depth,n,one,two){
  panel(f,0,0,0,hw*2,eave,buff,'brick');fan(f,'brick',buff,[[-hw,eave],[hw,eave],[0,peak]],0);
  for(const q of [-1,1]){
   const g=at(f,q*hw,-depth/2,q<0?PI/2:-PI/2);panel(g,0,0,0,depth,eave,buff,'brick');
   const e=(u,y,d)=>pt(f,u,y,d),lo=eave-.3,a=[q*(hw+.3),lo],r=[e(...a,.05),e(...a,-depth),e(0,peak+.02,-depth),e(0,peak+.02,.05)];
   q>0?striped(r[0],r[1],r[2],r[3],n,one,two):striped(r[1],r[0],r[3],r[2],n,one,two);
   coping(f,q*(hw+.42),lo-.05,0,peak+.05,.3,-.35,.22,stone);box(f,q*(hw-.05),eave-.85,.02,.62,.62,.6,stone);
  }
 }
 // Round window or arch ring as flat stone segments standing proud of the wall.
 function ring(f,x,y,r,w,d,color,a0=0,a1=2*PI,n=20){
  const p=(i,R,D)=>{const a=a0+(a1-a0)*i/n;return pt(f,x+R*cos(a),y+R*sin(a),D)};
  for(let i=0;i<n;i++){poly('trim',color,[p(i,r,d),p(i,r+w,d),p(i+1,r+w,d),p(i+1,r,d)]);poly('trim',shadow,[p(i,r,0),p(i,r,d),p(i+1,r,d),p(i+1,r,0)])}
 }
 function brackets(f,len,y,step=.95){
  const n=Math.max(1,Math.round(len/step));
  for(let i=0;i<=n;i++)box(f,(i/n-.5)*(len-.3),y,.26,.2,.46,.5,0x8d7a66);
 }
 // Deep bracketed timber eave used on both Edbrooke-era halls.
 function eaves(f,len,y){
  box(f,0,y-.62,.06,len+.1,.13,.16,stone);brackets(f,len,y-.46);box(f,0,y-.02,.32,len+1.3,.2,.95,0x4a3f3c);box(f,0,y+.16,.42,len+1.6,.1,1.05,0x3a3536);
 }
 // Washington Hall, 1881. Massing, stripes, round window and tower are read
 // from public photographs; levels are estimates against the mapped plan.
 function washington(){
  const pale=0x918d86,dark=0x5d5155,o=frame(66.8,50,-.026),E=13.4,wall=(u,d,a)=>at(o,u,d,a);
  const face=(f,len,h)=>{panel(f,0,-.55,0,len,h+.55,buff,'brick');panel(f,0,-.1,.03,len,1,0xb5a589);box(f,0,3.45,.03,len+.06,.17,.16,stone);if(h>8)box(f,0,7.1,.03,len+.06,.17,.16,stone)};
  const pair=(f,x,y,w,h)=>{for(const q of [-1,1])squareBay(f,x+q*(w*.5+.16),y,w,h)};
  const hooded=(f,x,y,w,h)=>{windowBay(f,x,y,w,h,1);ring(f,x,y+h-w*.5,w*.62,.2,.16,stone,0,PI,8)};
  // auditorium block
  for(const [u,d,a,len] of [[0,10.2,0,23.7],[11.85,-1.9,-PI/2,24.2],[0,-14,PI,23.7],[-11.85,-1.9,PI/2,24.2]]){const f=wall(u,d,a);face(f,len,E);eaves(f,len,E)}
  flatHip(at(o,0,-1.9),E+.24,12.7,12.95,6.9,6.1,7,pale,dark,0x6e4a43);
  const top=at(o,0,-1.9);for(const q of [-1,1]){box(top,q*5.8,E+6.3,0,.14,.16,12.1,metal);box(top,0,E+6.3,q*6.05,11.7,.16,.14,metal)}
  // side gables, each with one great arched window
  for(const q of [-1,1]){
   const f=wall(q*12.9,-3,q<0?PI/2:-PI/2);gable(f,4.7,12.9,17.3,8.5,7,pale,dark);
   box(f,0,3.45,.03,9.4,.17,.16,stone);box(f,0,6.3,.03,9.4,.17,.16,stone);box(f,0,1,.03,9.4,.17,.12,stone);
   glazed(f,0,6.75,.04,3.1,4.9);ring(f,0,10.1,1.6,.34,.2,stone,0,PI,14);ring(f,0,11,2.65,.26,.14,stone,.42,PI-.42,12);
   for(const e of [-1,1])box(f,e*1.77,6.7,.08,.34,3.4,.18,stone);box(f,0,6.55,.12,4.1,.2,.32,stone);
   for(const e of [-1,0,1]){squareBay(f,e*1.12,1.3,.72,1.75);windowBay(f,e*1.12,3.95,.74,1.95,1)}
   poly('trim',0x3b3432,[pt(f,-.8,14.55,.03),pt(f,.8,14.55,.03),pt(f,0,15.2,.03)]);coping(f,-1,14.5,0,15.3,.13,0,.12,stone);coping(f,1,14.5,0,15.3,.13,0,.12,stone);box(f,0,14.42,.06,2.1,.13,.16,stone);
   box(f,0,17.2,0,.5,.5,.5,stone);box(f,0,17.7,0,.22,.9,.22,stone);box(f,0,18.2,0,.66,.2,.2,stone);
   // bays either side of the gable
   for(const x of [5.95,8.05]){const u=q<0?x:-x;hooded(f,u,8.6,.86,2.9);pair(f,u,4.35,.66,1.9);pair(f,u,1.35,.66,1.75)}
   const back=wall(q*11.86,-10,q<0?PI/2:-PI/2);hooded(back,q<0?-1.6:1.6,8.6,.86,2.9);
   // low annexe on the mapped projection
   const a=at(o,q*13.6,-11.25);for(const [u,d,t,len] of [[0,2.75,0,3.6],[q*1.8,0,q<0?PI/2:-PI/2,5.5],[0,-2.75,PI,3.6]]){const g=at(a,u,d,t);face(g,len,7.6);box(g,0,7.35,.1,len+.4,.3,.4,0x4a3f3c);if(len>4)for(const e of [-1.3,1.3]){squareBay(g,e,1.35,.8,1.75);squareBay(g,e,4.4,.8,1.9)}}
   flatHip(a,7.6,2.15,3.05,2,2.1,4,pale,dark);
  }
  // rear stage house
  const s=at(o,-.7,-27.7);for(const [u,d,t,len] of [[6.6,0,-PI/2,20],[0,-10,PI,13.2],[-6.6,0,PI/2,20]]){const f=at(s,u,d,t);face(f,len,10.6);eaves(f,len,10.6);for(let i=0;i<Math.floor(len/3.2);i++){const x=(i+.5)*3.2-Math.floor(len/3.2)*1.6;for(const y of [1.35,4.4])squareBay(f,x,y,.95,1.9);hooded(f,x,7.5,.86,2.1)}}
  flatHip(s,10.8,7.4,10.8,4.6,3.7,5,pale,dark);
  // entrance front: raking parapets climb to the tower
  const f=wall(-.1,13.6,0),W=8.95,T=3.05,out=10.4,join=14.1;
  panel(f,0,-.55,0,W*2,out+.55,buff,'brick');
  for(const q of [-1,1]){
   fan(f,'brick',buff,q<0?[[-W,out],[-T,out],[-T,join]]:[[T,out],[W,out],[T,join]],0);
   coping(f,q*(W+.15),out-.1,q*T,join-.05,.32,-.45,.2,stone);box(f,q*(W-.1),out-.75,0,.7,.75,.7,stone);
   const g=wall(-.1+q*W,11.9,q<0?PI/2:-PI/2);face(g,3.4,out);box(g,0,out-.4,.12,3.4,.4,.4,0x4a3f3c);pair(g,0,4.35,.62,1.9);pair(g,0,1.35,.62,1.75);
   const e=(u,y,d)=>pt(f,u,y,d),r=[e(q*(W+.2),out,-.4),e(q*(W+.2),out,-3.4),e(q*T,join-.1,-3.4),e(q*T,join-.1,-.4)];
   q>0?striped(...r,4,pale,dark):striped(r[1],r[0],r[3],r[2],4,pale,dark);
   hooded(f,q*5.9,7.7,1.05,2.6);pair(f,q*5.9,4.35,.72,1.9);pair(f,q*5.9,1.35,.72,1.75);
   box(f,q*(T+W)/2,3.45,.03,W-T,.17,.16,stone);box(f,q*(T+W)/2,7.1,.03,W-T,.17,.16,stone);panel(f,q*(T+W)/2,-.1,.03,W-T,1,0xb5a589);
  }
  // central tower
  const c=at(f,0,-T+.45),S=20.4;
  for(let i=0;i<4;i++){
   const g=at(c,0,0,i*PI/2),z=at(g,0,T);panel(z,0,-.55,0,T*2,S+.55,buff,'brick');
   for(const y of [13.9,16.6])box(z,0,y,.04,T*2+.1,.17,.18,stone);
   // lunette under a hood, then paired louvred belfry openings in a gablet
   poly('trim',0x3a3432,[pt(z,-.72,14.75,.03),pt(z,.72,14.75,.03),pt(z,.5,15.25,.03),pt(z,-.5,15.25,.03)]);ring(z,0,14.75,.72,.22,.14,stone,0,PI,10);ring(z,0,14.7,1.6,.24,.2,stone,.5,PI-.5,10);
   panel(z,0,17.2,.16,2.9,4.6,buff,'brick');for(const e of [-1,1]){panel(at(z,e*1.45,.08,-e*PI/2),0,17.2,0,.16,4.6,buff,'brick');
    panel(z,e*.55,17.7,.18,.86,2.9,0x342f2d);for(let j=0;j<9;j++)box(z,e*.55,17.78+j*.32,.22,.84,.1,.1,0x8d7a66);
    coping(z,e*1.75,21.5,0,22.95,.24,-1.6,.42,stone);box(z,e*2.45,19.3,.16,1.05,.9,.34,0x6b5c50);box(z,e*2.45,20.2,.2,1.3,.3,.5,stone);
    for(const j of [-1,0,1])box(z,e*2.45+j*.34,19.35,.36,.14,.8,.14,stone);
    const u=[pt(z,e*1.7,21.6,.2),pt(z,e*1.7,21.6,-1.6),pt(z,0,23.05,-1.6),pt(z,0,23.05,.2)];poly('slate',dark,e>0?u:[u[1],u[0],u[3],u[2]]);}
   fan(z,'brick',buff,[[-1.45,21.8],[1.45,21.8],[0,22.95]],.16);box(z,0,17.55,.22,2.3,.16,.24,stone);box(z,0,20.6,.22,2.3,.2,.2,stone);
   box(z,0,22.9,.2,.24,.7,.24,stone);box(at(z,T,0),0,20.3,0,.7,1.5,.7,stone);box(at(z,T,0),0,21.8,0,.34,.5,.34,stone);
   const p=(x,y,d)=>pt(g,x,y,d),b=3.3;striped(p(-b,S+.1,b),p(b,S+.1,b),p(.42,30,.42),p(-.42,30,.42),11,dark,pale);
  }
  box(c,0,29.9,0,1.15,.3,1.15,metal);box(c,0,30.2,0,.8,.5,.8,metal);spindle(c,30.7,.4,0,1.1,metal,'trim',4);
  box(c,0,31.6,0,.07,2,.07,metal);box(c,0,32.6,0,.9,.06,.06,metal);box(c,0,33.05,0,.5,.06,.06,metal);
  // round window with a crossed frame, and the paired doors below
  const z=at(c,0,T);ring(z,0,10.8,0,1.5,.04,0x2c3338,0,2*PI,20);ring(z,0,10.8,1.5,.38,.2,light,0,2*PI,24);
  for(const a of [PI/4,-PI/4]){const p=(r,w)=>pt(z,r*cos(a)-w*sin(a),10.8+r*sin(a)+w*cos(a),.12);for(const w of [-.16,.16])poly('trim',light,[p(-1.5,w-.05),p(1.5,w-.05),p(1.5,w+.05),p(-1.5,w+.05)])}
  for(const y of [3.9,7.1])box(z,0,y,.04,T*2+.1,.17,.18,stone);
  for(const e of [-.78,0,.78])squareBay(z,e,7.55,.55,1.35);
  for(const q of [-1,1]){glazed(z,q*1.35,.5,.05,1.7,4.6);box(z,q*1.35,.45,.1,1.5,2.5,.12,0x4e2c20);ring(z,q*1.35,4.25,.86,.24,.18,stone,0,PI,10);for(const e of [-.95,.95])box(z,q*1.35+e,.4,.1,.2,3.85,.2,stone)}
  for(let i=0;i<3;i++)box(z,0,i*.15,.9-i*.3,6,.155,1.8-i*.6,stone);
 }
 // Steep patterned mansard with small dormers and broader ones over the bays.
 function mansard(x,z,angle,y,L,W,h,count,wide=[]){
  const f=frame(x,z,angle),one=0x5d5a67,two=0x6e7d7c;flatHip(f,y,L/2+.25,W/2+.25,1.7,h,5,one,two,0x77695f);
  for(const e of [-1,1]){box(f,0,y+h-.06,e*(W/2-1.4),L-2.8,.22,.26,0x8a7060);
   const g=at(f,0,e*(W/2-.12),e>0?0:PI);
   for(let i=0;i<count;i++){const big=wide.includes(i),w=big?1.5:1.12,a=at(g,((i+.5)/count-.5)*(L-3),0),t=y+(big?3:2.55);
    box(a,0,y+.35,-.7,w+.42,t-y-.35,1.5,0xb09a82);squareBay(a,0,y+.72,w*.72,t-y-1.1,.06);
    fan(a,'trim',0xb09a82,[[-w*.72,t],[w*.72,t],[0,t+.85]],.1);for(const q of [-1,1]){coping(a,q*(w*.8),t-.02,0,t+.9,.13,-1.5,.2,0x9b8069);
     const r=[pt(a,q*w*.8,t+.05,.1),pt(a,q*w*.8,t+.05,-1.9),pt(a,0,t+.95,-1.9),pt(a,0,t+.95,.1)];poly('slate',one,q>0?r:[r[1],r[0],r[3],r[2]])}
   }}
 }
 function entrance(f,porch=false){
  for(let i=0;i<5;i++)box(f,0,i*.15,1.14-i*.15,4.9-i*.14,.155,2.4-i*.3,stone);
  windowBay(f,0,.78,2.88,3.89,2,.09);
  for(const s of [-1,1]){
   box(f,s*.6,.76,.21,1.18,2.59,.13,0x412922);
   for(const u of [-.25,.25]){
    panel(f,s*.6+u,.98,.284,.4,.76,0x71432b);
    panel(f,s*.6+u,1.91,.284,.4,1.21,0x233039);
   }
   box(f,s*.13,1.66,.31,.047,.45,.08,0xd3a251);
   box(f,s*1.69,.54,.14,.41,3.03,.49,stone);
   box(f,s*1.69,3.41,.17,.64,.22,.68,light);
   box(f,s*2.04,2.42,.26,.26,.63,.38,metal);
   panel(f,s*2.04,2.52,.458,.19,.42,0xffdf95);
  }
  if(!porch)return;
  box(f,0,.02,1,10.7,.68,2.2,stone);
  for(let i=0;i<5;i++)box(f,0,i*.14,2.83-i*.15,4.3,.15,1.57-i*.29,stone);
  for(const x of [-4.86,-3.12,-1.78,1.78,3.12,4.86]){
   const p=at(f,x,1.89);spindle(p,.7,.19,.15,3.51,light,'trim',10);
   for(const y of [.66,3.97])box(p,0,y,0,.55,.28,.55,stone);
  }
  box(f,0,4.17,1.12,11.26,.41,2.66,light);
  box(f,0,4.56,1.12,11.47,.15,2.86,metal);
  for(let i=-26;i<=26;i++)box(f,i*.205,4.69,2.35,.077,.77,.09,light);
  box(f,0,5.45,2.35,11.06,.12,.18,light);
 }
 function turret(x,z,y,r,floors=4){
  const f=frame(x,z),n=16;
  spindle(f,0,r,r,y,buff,'brick',n);
  for(let i=0;i<floors;i++){
   spindle(f,i*3.89+1,r+.12,r+.12,.17,stone);
   for(let j=0;j<n;j+=2){const g=at(f,0,0,(j+.5)*2*PI/n);windowBay(g,0,i*3.89+1.38,r*.366,2.51,1,r*.982)}
  }
  spindle(f,y-.6,r,r+.28,.56,stone);spindle(f,y-.04,r+.38,r+.38,.25,metal);
  spindle(f,y+.21,r+.42,r*.76,1.45,roof,'slate');spindle(f,y+1.66,r*.76,0,r*1.73,roof,'slate');
  spindle(f,y+1.53+r*1.73,.105,0,1.48,0xbc9952, 'trim',8);
 }
 const special=new Set(['Sorin Hall','Walsh Hall','Washington Hall','LaFortune Student Center']);
 const close=new Set(['Crowley Hall of Music','Corby Hall',"Saint Edward's Hall",'Cavanaugh Hall','Knights of Columbus Council Hall','Hayes-Healy Center','Hurley Hall']);
 function simplify(r){
  let again=true;while(again&&r.length>3){again=false;
   for(let i=0;i<r.length;i++){
    const a=r[(i+r.length-1)%r.length],b=r[i],c=r[(i+1)%r.length];
    if(dist(a,b)<.09||dist(a,b)+dist(b,c)-dist(a,c)<.004){r.splice(i,1);again=true;break}
   }
  }return r;
 }
 const S='Sorin Hall',W='Walsh Hall',A='Washington Hall',L='LaFortune Student Center';
 for(const {properties:p,geometry} of geo.features){
  const marks=new Map([...batches].map(([k,b])=>[k,b.p.length]));
  const tower=p.osm==='way/1185999646',name=p.name||'',stadium=name==='Notre Dame Stadium';
  if((p.layer!=='building'&&!tower)||['Main Building','Basilica of the Sacred Heart'].includes(name)||p.osm==='relation/16131680'||p.osm==='relation/16131678')continue;
  const rings=geometry.coordinates.map((coords,i)=>{
   const r=simplify(coords.slice(0,-1).map(q=>{const [x,,z]=toWorld(q);return [x,z]}));
   if(THREE.ShapeUtils.isClockWise(r.map(v=>new THREE.Vector2(...v)))===!!i)r.reverse();return r;
  });
  const [cx,cz]=rings[0][0]; const hero=special.has(name),near=close.has(name),rank=hero?2:near?1:0;
  district=hero?0:near?1:2+(cx>0?1:0)+(cz>300?2:0);
  if(name===A){washington();continue}
  const small=/Log Chapel|Garage|Knights|Legends/.test(name),lib=tower||name==='Hesburgh Library';
  const levels=hero?(name===L?3:4):+(p['building:levels']|| (small?1:p.building==='stadium'?6:3));
  const H=+p.height||(stadium?23:hero?levels*3.89+1.25:small?5.2:levels*4.05+1.14);
  const color=lib?0xffeed7:hero?buff:[0xd6b981,0xe0c292,0xcfa976,0xe2be89][Math.floor(random()*4)];
  const step=(H-1.25)/levels;
  for(const [idx,r] of rings.entries())for(let j=0;j<r.length;j++){
   const a=r[j],b=r[(j+1)%r.length],f=edge(a,b),len=dist(a,b),mid=at(f,len/2,0);
   if(stadium&&idx){panel(mid,0,-.55,0,len,2.22,shadow);continue}
   panel(mid,0,-.55,0,len,H+.55,color,lib?'trim':'brick');
   if(name===S&&len<2.8)continue;
   panel(mid,0,-.1,.022,len,1.14,0xb5a589);
   if(name===L&&mid[0]<79)continue;                       // front written out below
   if(rank){
    for(const [y,h,d,c] of [[1.02,.22,.23,stone],[H-.86,.12,.21,shadow],[H-.74,.39,.37,stone],[H-.36,.19,.6,light],[H-.17,.19,.72,metal]])box(mid,0,y,.03,len+d*.6,h,d,c);
    for(let k=1;k<levels;k++)box(mid,0,k*step+.82,0,len+.09,.143,.23,stone);
    if(hero&&len>3)for(let i=0;i<Math.floor(len/.55);i++)box(mid,(i+.5)*.55-len/2,H-.66,.186,.19,.22,.17,light);
   }else{
    panel(mid,0,H-.52,.054,len,.52,stone);
    for(let i=1;i<levels;i++)panel(mid,0,i*step+.72,.038,len,.11,stone);
   }
   if(stadium){if(!idx)for(let i=0;i<Math.floor(len/6);i++){const x=(i+.5)*len/Math.floor(len/6);windowBay(f,x,.15,4,8,0);windowBay(f,x,12,3.8,7,0)}continue}
   if(tower&&mid[1]>77)continue;
   const bays=Math.floor((len-.42)/(hero?2.76:near?3.04:3.5));
   if(len>4&&hero)for(const u of [-1,1]){
    const x=u*(len/2-.24);box(mid,x,1.24,0,.42,H-2.16,.29,color,'brick');
    for(let k=1;k<levels;k++)box(mid,x,k*step+.8,.04,.56,.22,.32,stone);
   }
   const door= (name===S&&mid[0]>-70&&len>8)||(name===W&&mid[0]>-79&&len>5&&len<8)||(name===A&&mid[0]<52&&len>4);
   for(let i=0;i<bays;i++){
    const x=len*((i+.5)/bays-.5);
    for(let k=0;k<levels;k++){
     if(door&&k===0&&abs(x)<2.65)continue;
     if(lib){panel(mid,x,1.64+k*step,.1,len/bays*.78,step*.66,0x465561);continue}
     const width=Math.min(len/bays*.54,hero?1.66:1.91);
     if(name===W)squareBay(mid,x,1.51+k*step,Math.min(width,1.3),step*.6);
     else windowBay(mid,x,1.51+k*step,width,step*.65,rank);
    }
   }
   if(door)entrance(mid,name===S);
  }
  const caps=stadium?[rings[0],rings[1].map(([x,z])=>[422+(x-422)*1.88,502+(z-502)*1.62])]:rings;
  const vectors=caps.map(r=>r.map(a=>new THREE.Vector2(...a))),flat=caps.flat();
  const cap=THREE.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1));
  for(const tri of cap)poly('trim',stadium?0x8b928f:metal,tri.reverse().map(i=>[flat[i][0],H-.01,flat[i][1]]));
  const N=PI/2-.042,E=-.042;
  if(name===S){
   for(const [x,z] of [[-96.4,105.3],[-95.1,143.2],[-71.8,142.1],[-73.2,104.3]])turret(x,z,H+1.42,3.12);
   for(const x of [-92.5,-76.3])wing(x,123.7,N,H,41,11,4.96,7,4.8);
   for(const [x,z] of [[-85,108.9],[-83.3,138.3]])wing(x,z,E,H+.02,26,11.4,5.01,4,4.92);
   pitch(frame(-74.3,122.96,E),H,10.2,11.6,5.4,0);
  }else if(name===W){
   const slate=0xa3a3a6;
   flatHip(frame(-86.3,210.26,N),H,36,6.7,6.2,5.5,1,slate,slate);
   for(const [x,z,w] of [[-79.55,187.4,3.3],[-78.05,210.1,3.5],[-77.75,233.6,3.3]]){
    const g=frame(x,z,-PI/2-.042),up=[[-w,H-.2],[w,H-.2],[w,H+1.9],[w-.75,H+2.2],[0,H+4.7],[.75-w,H+2.2],[-w,H+1.9]];
    fan(g,'brick',buff,[up[4],up[5],up[6],up[0],up[1],up[2],up[3]],.12);
    for(const q of [-1,1]){coping(g,q*(w+.05),H+1.85,q*(w-.8),H+2.17,.2,-.5,.3,stone);coping(g,q*(w-.75),H+2.2,0,H+4.72,.22,-.5,.3,stone);
     const r=[pt(g,q*w,H+1.7,-.3),pt(g,q*w,H+1.7,-7),pt(g,0,H+4.6,-7),pt(g,0,H+4.6,-.3)];poly('slate',slate,q>0?r:[r[1],r[0],r[3],r[2]]);panel(at(g,q*w,-3.4,-q*PI/2),0,H-.2,0,7,1.95,buff,'brick')}
    box(g,0,H+4.85,-.1,.16,1.1,.16,stone);box(g,0,H+5.35,-.1,.62,.16,.16,stone);squareBay(g,0,H+.75,1.9,1.75,.12);
   }
   for(const [x,z] of [[-80.1,194.8],[-79.75,202.3],[-79.25,217.8],[-79,226.2]]){
    const g=frame(x,z,-PI/2-.042);panel(g,0,H-.2,.12,3.4,1.9,buff,'brick');const q=Array.from({length:9},(_,i)=>[1.45*cos(PI*i/8),H+1.7+1.35*sin(PI*i/8)]);
    fan(g,'brick',buff,q,.12);ring(g,0,H+1.7,1.4,.24,.26,stone,0,PI,10);box(g,0,H+3.2,.1,.36,.36,.36,stone);squareBay(g,0,H+.55,1.35,1.5,.12);
    box(g,0,H-.2,-1.6,2.8,2.6,3.3,slate,'slate');
    // canted bay carried down the wall
    for(const [u,a,w] of [[0,0,2],[-1.55,.75,1.5],[1.55,-.75,1.5]]){const c=at(g,u,u?.45:.95,a);panel(c,0,0,0,w,H-.6,buff,'brick');for(let k=0;k<4;k++)squareBay(c,0,1.51+k*step,w*.52,step*.6);for(const y of [1,H-.75])box(c,0,y,.02,w+.05,.22,.2,stone)}
    fan(at(g,0,0),'trim',stone,[[-2,H-.6],[2,H-.6],[0,H-.59]],.9);
   }
  }else if(name===L){
   const brown=0x6d5f5b,tan=0x8a8078,f=frame(78.15,109.95,PI/2+.002);
   flatHip(frame(92.5,109.3,-.018),H,14.9,11.2,6.4,2.7,4,brown,tan,0x4a4543);
   flatHip(frame(116,108.7,-.018),H+.02,20.6,17.4,5,2.5,4,brown,tan,0x3f3f41);
   // five tall arched windows between flat piers under one broad pediment
   for(let i=0;i<5;i++){const x=(i-2)*3.75;windowBay(f,x,7.15,1.55,3.9,2);ring(f,x,10.27,1,.2,.15,stone,0,PI,10);if(i!==2)windowBay(f,x,2,1.5,3.6,1)}
   for(const x of [-10.1,-5.7,5.7,10.1])box(f,x,.4,.08,.62,H-1.2,.24,buff,'brick');
   for(const x of [-1.9,1.9])box(f,x,6.6,.05,.42,H-7.4,.18,buff,'brick');
   box(f,0,6.25,.06,21,.22,.24,stone);eaves(f,20.8,H+.05);
   fan(f,'brick',buff,[[-6,H],[6,H],[0,H+2.15]],.1);for(const q of [-1,1])coping(f,q*6.9,H-.02,0,H+2.3,.36,-3,.75,0x8d7a66);
   for(const q of [-1,1]){const r=[pt(f,q*6.7,H+.3,.6),pt(f,q*6.7,H+.3,-5),pt(f,0,H+2.62,-5),pt(f,0,H+2.62,.6)];poly('slate',brown,q>0?r:[r[1],r[0],r[3],r[2]]);
    const c=at(f,q*7.6,-3.4);box(c,0,H,0,1.05,4.1,.9,buff,'brick');box(c,0,H+4.1,0,1.35,.26,1.2,stone)}
   poly('trim',shadow,[pt(f,-2.6,H+.42,.14),pt(f,2.6,H+.42,.14),pt(f,0,H+1.35,.14)]);
   // flat-roofed porch on slim columns, doors and split stair
   box(f,0,.02,1.5,6.2,1.25,3,stone);for(const q of [-1,1]){for(let i=0;i<7;i++)box(f,q*(3.3+i*.36),0,2,.37,1.12-i*.16,1.9,stone);
    for(const u of [1.75,2.45])spindle(at(f,q*u,2.4),1.27,.17,.14,3.75,0x9a8676,'trim',10);
    box(f,q*.62,1.27,.1,1.14,2.9,.14,0x8a4a26);box(f,q*2.1,1.27,2.4,1.25,.2,.5,stone);
    for(let i=0;i<=4;i++)box(f,q*(3.2+i*.6),1.2-i*.24,2.9,.05,.95,.05,metal);coping(f,q*5.7,1.1,q*3.1,2.15,.06,2.87,2.93,metal)}
   glazed(f,0,4.2,.08,2.3,1);box(f,0,5.02,1.45,5.9,.42,2.9,0x9a8676);box(f,0,5.44,1.45,6.4,.24,3.4,0x4a3f3c);
  }else if(name.startsWith('Crowley')){
   wing(96.8,180.5,N,H,33.81,14.31,5.1,5,1.5);wing(112.2,179.95,N,H,22.93,9.91,4,3);
  }else if(name==='Corby Hall'){
   wing(-135,49,E,H,59,15.6,5.4,9);for(const x of [-154,-114])wing(x,40,N,H+.02,29,15,5.3,4);
  }else if(name.startsWith('Saint Edward')){
   mansard(54.74,-62,N,H-.1,40.4,12.86,4.1,9,[1,4,7]);mansard(71.5,-48.79,E,H-.08,42,12.5,4.1,9,[1,4,7]);
  }else if(name.startsWith('Knights'))wing(-87.24,258.4,E,H,25.66,13.77,4.22,0,4.9);
  else if(name.startsWith('Hayes-Healy'))wing(123,217.7,E,H,61.85,20.51,5.4,7,7);
  else if(name==='Cavanaugh Hall'){
   wing(126,7.9,E,H,48.8,14.82,5.2,7,5);
   wing(148.1,12.27,N,H+.05,56.82,13.89,5.31,9,5);
   wing(108.17,16.64,N,H+.1,31.81,13.86,5.22,4,4);
  }else if(name==='Hurley Hall'){
   wing(124.46,253.84,E,H,60.69,9.57,4.6,8,3);
   for(const [x,z] of [[98.9,246.66],[146.16,243.76]])wing(x,z,N,H+.08,27.77,11.54,4.93,3,3.5);
  }else if(stadium){
   // Terraces follow the surveyed inner bowl. Keep the pitch itself unobstructed.
   const ring=rings[1];
   function seat(i,t,y){const [x,z]=ring[i%ring.length];return [422+(x-422)*(1+.88*t),y,502+(z-502)*(1+.62*t)]}
   for(let j=0;j<27;j++){
    const t=1-j/27,u=t-1/27,y=H+.04-j*.794;
    for(let i=0;i<ring.length;i++){
     const a=seat(i,t,y),b=seat(i+1,t,y),c=seat(i+1,u,y),d=seat(i,u,y);
     poly('trim',j%9===0?0xccbf9f:0x819099,[d,c,b,a]);
     poly('trim',0x495765,[d,c,seat(i+1,u,y-.794),seat(i,u,y-.794)]);poly('trim',0x495765,[seat(i,u,y-.794),seat(i+1,u,y-.794),c,d]);
    }
   }
   const board=frame(421.3,613.55,PI-.009);
   box(board,0,H,0,41,13.5,2.5,0x434a4c);panel(board,0,H+.86,1.28,39,11.67,0x1a2631);
  }else if(tower){
   const g=frame(405.45,78.78,-.046);panel(g,0,8,.24,22,54,0xc3ad83);
   // Abstract stone mosaic with a raised-arm figure on the south wall.
   for(let j=0;j<24;j++)for(let i=-5;i<=5;i++){
    const robe=j>11&&j<20&&abs(i)<(20-j)*.22+1||abs(abs(i)-(j-16))<1&&j>=17&&j<=20;
    const colors=robe?[0xe5c278,0xd3a554,0xe6d4a5]:[0x967e63,0x746851,0xaaa697,0x50636a];
    panel(g,i*1.96,9+j*2.15,.29,1.98,2.16,colors[Math.floor(random()*colors.length)]);
   }
  }
  // On falling ground a hall stands level with its highest side. A plain stone
  // basement, an estimate, closes the gap down to the ground on the others.
  const drop=Math.max(...rings[0].map(([x,z])=>grade(x,z)));
  if(drop)for(const [k,b] of batches)for(let i=(marks.get(k)||0)+1;i<b.p.length;i+=3)b.p[i]+=drop;
  for(const r of rings)for(let j=0;j<r.length;j++){const a=r[j],b=r[(j+1)%r.length],f=edge(a,b),len=dist(a,b),n=Math.ceil(len/6);
   for(let i=0;i<n;i++){const u=at(f,len*i/n,0),v=at(f,len*(i+1)/n,0),y=Math.min(grade(u[0],u[1]),grade(v[0],v[1]));if(y<drop-.4)panel(at(f,len*(i+.5)/n,0),0,y-.4,.02,len/n+.02,drop-y+.4,0xbcaa84)}}
 }
 const materials={};
 for(const {mat,p,c,uv,ix,district} of batches.values()){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  if(uv.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  if(!materials[mat]){
   const m=materials[mat]=new THREE.MeshStandardMaterial({map:textures[mat],vertexColors:true,roughness:mat==='sash'?.3:.89,alphaTest:mat==='sash'?.49:0});
   // Lamplight after sunset, read from the low sun already in the light rig.
   if(mat==='sash')m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float low=1.-smoothstep(.22,.42,dot(directionalLights[0].direction,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)),room=floor(vMapUv.x);
    vec2 inside=vec2(fract(vMapUv.x),vMapUv.y);float pane=1.-smoothstep(.13,.21,sampledDiffuseColor.g);
    totalEmissiveRadiance+=low*step(.5,room)*pane*(room<1.5?.10:room<2.5?.38:.62)*(.55+.6*inside.y)*mix(vec3(1.,.56,.20),vec3(1.,.74,.42),step(2.5,room));`)};
  }
  const mesh=new THREE.Mesh(g,materials[mat]);mesh.name=`Halls ${district} · ${mat}`;
  mesh.receiveShadow=true;mesh.castShadow=district<2&&mat!=='sash';root.add(mesh);
 }
 batches.clear();palette.clear();return root;
}
