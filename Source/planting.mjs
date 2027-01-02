import * as T from 'three';
import {random} from './ground.mjs';
import {grade} from './terrain.mjs';
// Every shrub and flower on the quad is built from one 1024 px leaf atlas and
// one material. Plants are written into square plots, so most of the garden is
// culled and a view needs only a few draw calls.
// The bottom row of the atlas (mass, viburnum, twigs, maple) also casts shadow.
const names=['yew','yew2','box','pine','hosta','hosta2','mum','mumleaf','umbel','geranium','feather','ivy','mass','vib','twig','acer'],TAU=Math.PI*2,SIDE=256;
function atlas(){
 const canvas=document.createElement('canvas');const N=globalThis.matchMedia?.('(any-pointer:coarse)').matches?1024:2048;canvas.width=canvas.height=N;const c=canvas.getContext('2d',{willReadFrequently:true}),R=random(80211);c.scale(N/1024,N/1024);
 const ink=(l,warm=0)=>`rgb(${Math.min(255,l*(1+.10*warm))|0},${Math.min(255,l)|0},${Math.min(255,l*(.90-.26*warm))|0})`;
 const cell=(name,paint)=>{const i=names.indexOf(name);c.save();c.beginPath();c.rect(i%4*SIDE,(i>>2)*SIDE,SIDE,SIDE);c.clip();c.translate((i%4+.5)*SIDE,((i>>2)+.5)*SIDE);paint();c.restore()};
 const spot=max=>{const a=R()*TAU,r=Math.sqrt(R())*max;return [Math.cos(a)*r,Math.sin(a)*r,a,r]};
 // A point on one of eleven branchlets fanning from the middle of a spray.
 const frond=(max,t)=>{const arm=R()*11|0,a=arm*TAU/11+.35*Math.sin(arm*7.1),f=Math.pow(R(),.62),d=max*(.80+.20*Math.sin(arm*5.3))*f*(1.12-.22*t),w=(R()+R()-1)*(9+20*f*(1-.45*f)),e=a+.5*(f-.4);return [Math.cos(e)*d-Math.sin(e)*w,Math.sin(e)*d+Math.cos(e)*w,e]};
 const oval=(x,y,a,l,w,fill)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,l,w,a,0,TAU);c.fill()};
 // Yew: short shoots, each with two ranks of narrow needles. The deep ones are
 // nearly black, so the gaps between shoots stay dark at arm's length.
 const yew=(count,max,full)=>{c.lineCap='round';for(let i=0;i<count;i++){
  const t=i/count,[x,y,a]=full?[(R()-.5)*300,(R()-.5)*300,R()*TAU]:frond(max,t),b=a+(R()-.5)*2.3,L=9+R()*9,l=full?46+150*t*R():34+215*Math.pow(t,1.5)*(.55+.45*R());
  for(const s of [-1,1]){c.strokeStyle=ink(l*(s>0?1:.72),t*.7);c.lineWidth=1.15;c.beginPath();
   for(let j=0;j<8;j++){const f=j/8,u=x+Math.cos(b)*L*f,v=y+Math.sin(b)*L*f,q=(5.2-2.6*f)*(.8+R()*.4),e=b+s*(1.08-.4*f);c.moveTo(u,v);c.lineTo(u+Math.cos(e)*q,v+Math.sin(e)*q)}c.stroke()}
  if(t>.7&&!full){c.fillStyle=ink(l*1.12,.9);c.beginPath();c.arc(x+Math.cos(b)*L,y+Math.sin(b)*L,1.1,0,TAU);c.fill()}
 }};
 cell('yew',()=>yew(1750,108));cell('yew2',()=>yew(1600,106));
 cell('box',()=>{for(let i=0;i<2300;i++){const t=i/2300,[x,y,a]=frond(114,t),l=34+215*Math.pow(t,1.5)*(.55+.45*R());oval(x,y,a+(R()-.5)*2,4.5,2.6,ink(l,t));if(t>.6){c.strokeStyle=ink(Math.min(255,l*1.2),t);c.lineWidth=.5;c.beginPath();c.moveTo(x-Math.cos(a)*3,y-Math.sin(a)*3);c.lineTo(x+Math.cos(a)*3,y+Math.sin(a)*3);c.stroke()}}});
 // White pine: one leading shoot, soft needles as long as a hand fanning up it.
 cell('pine',()=>{c.lineCap='round';const stem=[[0,122,0,-34],[0,66,-46,4],[0,58,48,-4],[0,24,-22,-22]];for(let i=0;i<760;i++){
  const t=i/760,[x0,y0,x1,y1]=stem[i%7<4?0:i%7-3],f=Math.pow(R(),.72),x=x0+(x1-x0)*f,y=y0+(y1-y0)*f,ax=Math.atan2(y1-y0,x1-x0),b=ax+(R()+R()-1)*(1.12-.35*f),L=(46+R()*30)*(.72+.28*f),l=34+215*Math.pow(t,1.35)*(.55+.45*R()),k=(R()-.5)*12;
  const u=x+Math.cos(b)*L,v=y+Math.sin(b)*L,m=[(x+u)/2-Math.sin(b)*k,(y+v)/2+Math.cos(b)*k];if(Math.max(Math.abs(u),Math.abs(v))>126)continue;
  const g=c.createLinearGradient(x,y,u,v);g.addColorStop(0,ink(l*.42,.5));g.addColorStop(.4,ink(l*.82,.1));g.addColorStop(1,ink(l,.35));c.strokeStyle=g;c.lineWidth=1.05;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(...m,u,v);c.stroke()}});
 // Leatherleaf viburnum: long ribbed blades hanging in pairs from arching twigs.
 cell('vib',()=>{const twigs=[];for(let i=0;i<9;i++){const a=-1.57+(i-4)*.36+(R()-.5)*.2,L=84+R()*34;twigs.push([a,L])}
  c.lineCap='round';for(const [a,L] of twigs){c.strokeStyle='#6d5a44';c.lineWidth=2.1;c.beginPath();c.moveTo(0,112);c.quadraticCurveTo(Math.cos(a)*L*.4,40,Math.cos(a)*L*1.02,100+Math.sin(a)*L*1.75);c.stroke()}
  for(let i=0;i<430;i++){const t=i/430,[a,L]=twigs[R()*9|0],f=.16+.84*R(),q=1-f,x=2*q*f*Math.cos(a)*L*.4+f*f*Math.cos(a)*L*1.02+(R()-.5)*8,y=q*q*112+2*q*f*40+f*f*(100+Math.sin(a)*L*1.75)+(R()-.5)*8,e=(R()<.5?.35:2.79)+(R()-.5)*1.1,l=36+205*Math.pow(t,1.25)*(.55+.45*R()),len=15+R()*10,w=len*(.30+R()*.09);
   c.save();c.translate(x,y);c.rotate(e);const g=c.createLinearGradient(0,-w,0,w);g.addColorStop(0,ink(l,.25));g.addColorStop(.48,ink(l*.94,.2));g.addColorStop(.52,ink(l*.66));g.addColorStop(1,ink(l*.80,.1));c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.5,-w*1.5,len*1.5,0);c.quadraticCurveTo(len*.5,w*1.5,0,0);c.fill();
   c.strokeStyle=ink(Math.min(255,l*1.22),.5);c.lineWidth=.7;c.beginPath();c.moveTo(0,0);c.lineTo(len*1.4,0);c.stroke();c.restore()}});
 // Bare inner branches, the part of a hedge you see from above and below.
 cell('twig',()=>{c.lineCap='round';const grow=(x,y,a,L,w)=>{const u=x+Math.cos(a)*L,v=y+Math.sin(a)*L,l=88+R()*62;c.strokeStyle=ink(l,1);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2+(R()-.5)*L*.3,(y+v)/2,u,v);c.stroke();if(w>.9)for(let k=0;k<3;k++)grow(x+(u-x)*(.55+.45*R()),y+(v-y)*(.55+.45*R()),a+(R()-.5)*1.5,L*(.5+.25*R()),w*.58)};for(let i=0;i<8;i++)grow((R()-.5)*40,124,-1.57+(i-3.5)*.2,62+R()*26,5.2)});
 // Japanese maple: small, deeply cut leaves on fine twigs.
 cell('acer',()=>{for(let i=0;i<210;i++){const t=i/210,[x,y,a]=spot(104),r=11+R()*6,l=44+200*Math.pow(t,1.2)*(.6+.4*R());c.fillStyle=ink(l,.2);c.beginPath();for(let k=0;k<7;k++){const e=a+(k-3)*.62,q=r*(1-.10*Math.abs(k-3));c.lineTo(x+Math.cos(e-.31)*r*.24,y+Math.sin(e-.31)*r*.24);c.lineTo(x+Math.cos(e)*q,y+Math.sin(e)*q)}c.lineTo(x+Math.cos(a+2.17)*r*.24,y+Math.sin(a+2.17)*r*.24);c.closePath();c.fill()}});
 // One hosta blade per cell, stalk at the bottom. Sunken parallel veins.
 const hosta=(tired)=>{const outline=()=>{c.beginPath();c.moveTo(0,124);c.bezierCurveTo(-18,96,-78,64,-82,8);c.bezierCurveTo(-84,-46,-34,-92,0,-124);c.bezierCurveTo(34,-92,84,-46,82,8);c.bezierCurveTo(78,64,18,96,0,124);c.closePath()};c.save();outline();c.clip();const g=c.createLinearGradient(-90,0,90,0);g.addColorStop(0,ink(176,.4));g.addColorStop(.48,ink(214,.3));g.addColorStop(.5,ink(150));g.addColorStop(.54,ink(204,.25));g.addColorStop(1,ink(158,.2));c.fillStyle=g;c.fillRect(-90,-128,180,256);
  for(let k=-7;k<=7;k++){if(!k)continue;c.strokeStyle='rgba(48,64,24,.17)';c.lineWidth=3;c.beginPath();c.moveTo(k*1.5,120);c.bezierCurveTo(k*15,60,k*13.5,-40,k*1.2,-122);c.stroke();c.strokeStyle='rgba(255,255,226,.13)';c.lineWidth=2.4;c.beginPath();c.moveTo(k*1.5+2,120);c.bezierCurveTo(k*15+3.4,60,k*13.5+3.4,-40,k*1.2+1,-122);c.stroke()}
  if(tired){c.strokeStyle='rgba(255,226,140,.55)';c.lineWidth=17;outline();c.stroke();for(let i=0;i<34;i++){const [x,y]=spot(110);c.fillStyle='rgba(120,74,24,.35)';c.beginPath();c.arc(x,y,1+R()*4.6,0,TAU);c.fill()}}c.restore()};
 cell('hosta',()=>hosta(false));cell('hosta2',()=>hosta(true));
 // Garden mums: layered petals around a small gold eye.
 cell('mum',()=>{const seen=[];for(let i=0;i<900&&seen.length<31;i++){const [x,y]=spot(102);if(seen.some(([u,v])=>Math.hypot(u-x,v-y)<20))continue;seen.push([x,y]);const r=17+R()*6,l=.72+.28*R();
  c.fillStyle=ink(70*l);c.beginPath();c.arc(x,y,r*.93,0,TAU);c.fill();for(let k=0;k<4;k++){const n=15-k*3;for(let j=0;j<n;j++){const a=(j+R()*.4)/n*TAU+k,d=r*(.70-.17*k);oval(x+Math.cos(a)*d,y+Math.sin(a)*d,a,r*.32,r*.125,ink((132+34*k+R()*32)*l))}}oval(x,y,0,r*.15,r*.15,ink(214,1))}});
 const lobed=(x,y,a,r,l,cuts)=>{c.save();c.translate(x,y);c.rotate(a);const g=c.createRadialGradient(0,r*.3,1,0,0,r*1.1);g.addColorStop(0,ink(l*1.12,.4));g.addColorStop(.62,ink(l*.74));g.addColorStop(1,ink(l,.3));c.fillStyle=g;c.beginPath();for(let k=0;k<=40;k++){const t=k/40*TAU,q=r*(.80+.20*Math.cos(t*cuts))*(1-.22*Math.cos(t-1.57));k?c.lineTo(Math.cos(t)*q,Math.sin(t)*q):c.moveTo(Math.cos(t)*q,Math.sin(t)*q)}c.fill();c.strokeStyle=ink(l*1.3,.3);c.lineWidth=1;for(let k=0;k<5;k++){c.beginPath();c.moveTo(0,r*.6);c.lineTo(Math.cos(k*.7-2.97)*r*.75,Math.sin(k*.7-2.97)*r*.6);c.stroke()}c.restore()};
 cell('mumleaf',()=>{for(let i=0;i<150;i++){const t=i/150,[x,y,a]=spot(100);lobed(x,y,a,15+R()*6,40+165*t*(.65+.35*R()),5)}});
 cell('geranium',()=>{for(let i=0;i<74;i++){const t=i/74,[x,y,a]=spot(94);lobed(x,y,a,21+R()*9,42+165*t*(.65+.35*R()),7)}});
 cell('umbel',()=>{for(let i=0;i<7;i++){const a=i*2.4,d=i?70*Math.sqrt(i/6.2):0,x=Math.cos(a)*d+R()*8,y=Math.sin(a)*d+R()*8,r=29+R()*8;for(let j=0;j<46;j++){const t=j/46,b=R()*TAU,q=r*Math.sqrt(R())*(1-.25*t),u=x+Math.cos(b)*q,v=y+Math.sin(b)*q,l=78+165*t*(.7+.3*R());for(let k=0;k<5;k++){const e=k*1.257+b;oval(u+Math.cos(e)*4.3,v+Math.sin(e)*4.3,e,4.4,3.1,ink(l*(.84+.16*R())))}}}});
 cell('feather',()=>{for(let i=0;i<210;i++){const t=i/210,x=(R()-.5)*170,a=(R()-.5)*.9+x*.004,L=110+R()*110,l=50+185*t*(.6+.4*R());c.strokeStyle=ink(l,.35);c.lineWidth=1.5;c.beginPath();c.moveTo(x*.6,122);c.quadraticCurveTo(x*.7,60,x*.6+Math.sin(a)*L,122-Math.cos(a)*L);c.stroke();for(let k=2;k<9;k++){const f=k/9,u=x*.65+Math.sin(a)*L*f*.95,v=122-Math.cos(a)*L*f;for(const s of [-1,1]){c.beginPath();c.moveTo(u,v);c.lineTo(u+s*7,v-7);c.stroke()}}}});
 // A loose sprig for small trees: forked twig, separate leaves, ragged edge.
 cell('ivy',()=>{c.lineCap='round';const tips=[];for(let i=0;i<9;i++){const a=-1.57+(i-4)*.40+(R()-.5)*.25,L=92+R()*58;tips.push([a,L]);c.strokeStyle='#6b573f';c.lineWidth=2;c.beginPath();c.moveTo(0,118);c.quadraticCurveTo(Math.cos(a)*L*.25,64,Math.cos(a)*L*.76,88+Math.sin(a)*L*1.28);c.stroke()}
  for(let i=0;i<118;i++){const t=i/118,[a,L]=tips[i%9],f=.22+.80*((i*.618034)%1),q=1-f,x=2*q*f*Math.cos(a)*L*.25+f*f*Math.cos(a)*L*.76+(R()-.5)*24,y=q*q*118+2*q*f*64+f*f*(88+Math.sin(a)*L*1.28)+(R()-.5)*24,e=a+(R()-.5)*2.4,l=112+138*t*(.6+.4*R()),r=10+R()*5;if(Math.max(Math.abs(x),Math.abs(y))>112)continue;
   c.save();c.translate(x,y);c.rotate(e);for(const s of [-1,1]){c.fillStyle=ink(l*(s>0?1:.84),.25);c.beginPath();c.moveTo(-r*.7,0);c.bezierCurveTo(-r*.3,s*r*.85,r*.5,s*r*.70,r*1.25,0);c.closePath();c.fill()}c.restore()}});
 cell('mass',()=>{c.fillStyle='#262d1e';c.fillRect(-128,-128,256,256);yew(2000,0,true)});
 // Fill the clear texels with each cell's own colour: no dark rims in mips.
 const im=c.getImageData(0,0,N,N),d=im.data,P=N/4;
 for(let i=0;i<16;i++){let r=0,g=0,b=0,n=0;const each=f=>{for(let y=(i>>2)*P;y<((i>>2)+1)*P;y++)for(let k=(y*N+i%4*P)*4,e=k+P*4;k<e;k+=4)f(k)};each(k=>{if(d[k+3]>200){r+=d[k];g+=d[k+1];b+=d[k+2];n++}});if(!n)continue;each(k=>{if(d[k+3]<24){d[k]=r/n;d[k+1]=g/n;d[k+2]=b/n}})}
 const t=new T.DataTexture(new Uint8Array(d.buffer),N,N);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;
}
// One mesh and one draw per plot: solid cores first, then the leaves.
const PLOT=52;
export function planting(scene,cover,land){
 // Nothing is planted where its full-grown spread would reach the paving.
 // A check can ask for the list of what was planted and what was refused.
 const room=(kind,x,z,r)=>{const ok=!land?.sheet||land.sheet.clear(x,z,r+.01)>=r;land?.planted?.push([kind,x,z,r,ok]);return ok};
 // What stands taller than a person's chest can fill a camera's view.
 const leafy=(x,z,r,h)=>{if(land&&h>1.4)(land.leafy??=[]).push([x,z,r*.88])};
 const R=random(50101),plots=new Map(),V=T.Vector3,n=new V(),u=new V(),v=new V(),m=new V(),q=new V(),col=new T.Color();
 function plot(x,z,kind){if(x>-32&&x<44&&z>44&&z<102){x=0;z=70} // the junction beds travel with the central rows
  const k=Math.floor((x+26)/PLOT)+','+Math.floor((z+8)/PLOT);let p=plots.get(k);if(!p)plots.set(k,p={leaf:layer(),core:layer()});return p[kind]}
 const layer=()=>({pos:[],nor:[],uv:[],col:[],idx:[]});
 const rect=(name,flip=false)=>{const i=names.indexOf(name),a=(i%4+.012)/4,b=(i%4+.988)/4,t=((i>>2)+.012)/4,e=((i>>2)+.988)/4;return flip?[b,t,a,e]:[a,t,b,e]};
 function vert(p,x,y,z,nx,ny,nz,s,t,c,k){p.pos.push(x,y+grade(x,z),z);p.nor.push(nx,ny,nz);p.uv.push(s,t);p.col.push(c.r*k,c.g*k,c.b*k);return p.pos.length/3-1}
 // A card centred on (x,y,z) with plane normal m, top direction u. The light
 // sees the smooth plant (n), bent a little toward each corner.
 function card(p,x,y,z,w,h,name,c,base=1,top=1,puff=.42){
  const [s0,t0,s1,t1]=rect(name,R()<.5);v.crossVectors(u,m).normalize();u.crossVectors(m,v).normalize();const i=p.pos.length/3;
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){q.copy(n).addScaledVector(v,a*puff).addScaledVector(u,b*puff).normalize();
   vert(p,x+v.x*a*w/2+u.x*b*h/2,y+v.y*a*w/2+u.y*b*h/2,z+v.z*a*w/2+u.z*b*h/2,q.x,q.y,q.z,a<0?s0:s1,b<0?t1:t0,c,b<0?base:top)}
  p.idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 const jitter=k=>new V((R()-.5)*k,(R()-.5)*k,(R()-.5)*k);
 // Lay sprays over any closed form. place(i) returns a point and its normal.
 function clothe(X,Z,count,place,size,sprays,hue,{low=0,high=1,tilt=.85,lift=.25,young=.16,gain=1.9,foot=.20}={}){
  const p=plot(X,Z,'leaf');
  for(let i=0;i<count;i++){
   const [x,y,z,nx,ny,nz]=place(i),s=size*(.78+R()*.5),t=Math.max(0,Math.min(1,(y-low)/(high-low)));
   n.set(nx,ny,nz);m.copy(n).addScaledVector(jitter(2),tilt).normalize();if(m.dot(n)<.5)m.addScaledVector(n,.7).normalize();u.copy(jitter(2)).addScaledVector(n,.5);u.y+=.55;
   n.y+=lift;n.normalize();col.set(hue).multiplyScalar(gain*(foot+(1.06-foot)*Math.pow(t,.62))*(.86+.28*R()));if(R()<young*(.3+t)){col.r*=1.26;col.g*=1.14;col.b*=.94}
   card(p,x,y,z,s,s,sprays[i%sprays.length],col,.86,1.08);
  }
 }
 function shell(X,Z,rows,cols,at,hue,k=1.15){
  const p=plot(X,Z,'core'),[s0,t0,s1,t1]=rect('mass'),c=col.set(hue).clone(),first=p.pos.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const [x,y,z,nx,ny,nz,shade=1]=at(i/cols,j/rows);vert(p,x,y,z,nx,ny,nz,s0+(s1-s0)*(i%2?.98:.02),t0+(t1-t0)*(j%2?.98:.02),c,2.3*k*shade)}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=first+j*(cols+1)+i,b=a+cols+1;p.idx.push(a,b,a+1,b,b+1,a+1)}
 }
 const smooth=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
 // A tapering cane or trunk: three flat sides, brown, part of the solid core.
 function cane(x,y,z,X,Y,Z,r0,r1){
  const p=plot(x,z,'core'),[s0,t0,s1,t1]=rect('mass'),c=new T.Color(0x9a7a5c),d=new V(X-x,Y-y,Z-z).normalize(),a=new V().crossVectors(d,new V(.3,.1,.9)).normalize(),b=new V().crossVectors(d,a),first=p.pos.length/3;
  for(const [f,r] of [[0,r0],[.5,(r0+r1)/2],[1,r1]])for(let i=0;i<=3;i++){const t=i/3*TAU,nx=a.x*Math.cos(t)+b.x*Math.sin(t),ny=a.y*Math.cos(t)+b.y*Math.sin(t),nz=a.z*Math.cos(t)+b.z*Math.sin(t),bow=.10*Math.sin(f*Math.PI);
   vert(p,x+(X-x)*(f-bow*.6)+nx*r,y+(Y-y)*(f+bow)+ny*r,z+(Z-z)*(f-bow*.6)+nz*r,nx,ny,nz,s0+(s1-s0)*(i/3*.3+.1),t0+(t1-t0)*(.1+.8*f),c,2.5)}
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){const q=first+j*4+i;p.idx.push(q,q+4,q+1,q+1,q+4,q+5)}
 }
 // One woody twig, two rings of three sides.
 function twig(a,b,r0,r1){const p=plot(a[0],a[2],'core'),[s0,t0,s1,t1]=rect('mass'),c=new T.Color(0x7d6650),d=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),e=new V().crossVectors(d,new V(.3,.2,.9)).normalize(),f=new V().crossVectors(d,e),first=p.pos.length/3;
  for(const [o,r] of [[a,r0],[b,r1]])for(let i=0;i<3;i++){const t=i/3*TAU,k=Math.cos(t),l=Math.sin(t),nx=e.x*k+f.x*l,ny=e.y*k+f.y*l,nz=e.z*k+f.z*l;vert(p,o[0]+nx*r,o[1]+ny*r,o[2]+nz*r,nx,ny,nz,s0+(s1-s0)*(.1+.1*i),t0+(t1-t0)*(o===a?.1:.9),c,2.1)}
  for(let i=0;i<3;i++){const j=(i+1)%3;p.idx.push(first+i,first+3+i,first+j,first+j,first+3+i,first+3+j)}}
 // Twiggy inner branches standing under the leaves.
 function stems(x,y,z,r,h,count){const p=plot(x,z,'leaf'),c=new T.Color(0x75665a);for(let i=0;i<count;i++){const a=i*2.4+R(),d=r*(.35+.65*R());n.set(Math.cos(a),.5,Math.sin(a)).normalize();m.set(Math.cos(a),.05,Math.sin(a));u.set(Math.cos(a)*.35,1,Math.sin(a)*.35);card(p,x+Math.cos(a)*d,y+h*.46,z+Math.sin(a)*d,h*1.1,h,'twig',c,.42,.75,.2)}}
 const api={
  // Clipped yew. The skirt reaches the mulch; the outline is never a circle.
  globe(x,z,r,{hue=0x5b6f42,sprays=['yew','yew2'],flat=.88,size=.30,y=0,dense=1.40,tilt=.50,lean=[0,0],worn=0}={}){
   if(!room('globe',x,z,r*1.2))return false;
   const o=R()*9,side=R()*TAU,lump=(a,t)=>1+.055*Math.cos(a-side)*Math.sin(t)-worn*.30*Math.pow(Math.max(0,Math.cos(a-side-2)*Math.sin(t)),3)+.045*Math.sin(3*a+o)+.05*Math.sin(5*a+2.2*t+o*2)+.03*Math.sin(9*a-5*t+o),cy=y+r*flat*.90;
   const at=(a,t,k)=>{const e=Math.cos(t)>=0?1:.90,l=r*lump(a,t)*k,s=Math.pow(Math.sin(t),.95),Y=cy+Math.cos(t)*l*flat*e;return [x+Math.cos(a)*s*l+lean[0]*(Y-y),Y,z+Math.sin(a)*s*l+lean[1]*(Y-y)]};
   // The core draws in under the skirt, where the bare stems come up.
   shell(x,z,7,12,(a,b)=>{const t=.02+b*2.86,h=a*TAU,[X,Y,Z]=at(h,t,.90-.34*Math.max(0,b-.62)/.38);return [X,Y,Z,Math.cos(h)*Math.sin(t),Math.cos(t)*.9+.12,Math.sin(h)*Math.sin(t),(.95+.4*Math.max(0,Math.cos(t)))*(1-.80*smooth(.45,.85,b))]},hue);
   const count=Math.round(dense*4.6*Math.PI*r*r*1.72*Math.sqrt(flat)/(size*size*r));
   clothe(x,z,count,i=>{const c=1-1.74*(i+.5)/count,t=Math.acos(c),a=i*2.399963+R()*.3,[X,Y,Z]=at(a,t,.94+R()*.06);return [X,Y,Z,Math.cos(a)*Math.sin(t),c,Math.sin(a)*Math.sin(t)]},size*Math.sqrt(r),sprays,hue,{low:y,high:y+r*flat*1.8,tilt});
   stems(x,y,z,r*.62,r*flat*.62,Math.round(4+5*r));cover?.shade(x,z,r*1.6,.92);return true;
  },
  // An unclipped shrub: canes from one crown, each ending in a head of twigs.
  // Every spray is centred on a twig, so no leaf can hang in the air, and the
  // whole plant stays inside r. Leatherleaf viburnum unless told otherwise.
  shrub(x,z,r,h,{hue=0x5c6b41,cell='vib',size=.42,dense=1}={}){
   if(!room('shrub',x,z,r))return false;leafy(x,z,r,h);
   const o=R()*9,arms=7+(R()*3|0),most=r-size*.52,twigs=[];
   for(let i=0;i<arms;i++){
    const a=o+i*TAU/arms+(R()-.5)*.7,outer=i%3,d=r*(outer?.40+R()*.18:.08+R()*.16),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d,Y=h*(outer?.34+R()*.26:.60+R()*.12),q=r*(.40+R()*.14);
    cane(x+(X-x)*.18,.02,z+(Z-z)*.18,X,Y,Z,.026,.012);
    for(let j=0;j<6;j++){const c=.96-1.36*(j+.5)/6,b=o*3+i+j*2.399963+R()*.5,s=Math.sqrt(1-c*c),k=q*(.78+R()*.40);let ex=X+Math.cos(b)*s*k-x,ez=Z+Math.sin(b)*s*k-z;const w=Math.hypot(ex,ez),f=Math.min(1,most/(w||1));
     const e=[x+ex*f,Math.min(h-size*.3,Math.max(.16*h+R()*.1,Y+c*k*1.12)),z+ez*f];twig([X,Y,Z],e,.011,.005);twigs.push([[X,Y,Z],e])}
   }
   const N=twigs.length,at=(i,f,k)=>{const [a,b]=twigs[i%N],p=[0,1,2].map(j=>a[j]+(b[j]-a[j])*f+(R()-.5)*size*k),nx=p[0]-x,ny=(p[1]-h*.32)*.9,nz=p[2]-z,l=Math.hypot(nx,ny,nz)||1,w=Math.hypot(nx,nz),g=Math.min(1,most/(w||1));return [x+nx*g,p[1],z+nz*g,nx/l,ny/l,nz/l]};
   const count=Math.round(dense*12*r*h/(size*size));
   clothe(x,z,count,i=>at(i,.42+.60*R(),.42),size,[cell],hue,{low:.05,high:h,tilt:.95,young:.12,foot:.46,gain:2.15,lift:.5});
   // Shaded leaves fill the middle. A solid core would show as a dark ball.
   clothe(x,z,Math.round(count*.34),i=>at(i,R()*.45,.5),size*1.1,[cell],hue,{low:.05,high:h,tilt:1.5,young:0,foot:.36,gain:1.2,lift:.5});
   stems(x,.02,z,r*.42,h*.36,5);cover?.shade(x,z,r*1.35,.88);return true;
  },
  // Dwarf white pine: loose tufts of long needles on rising boughs.
  pine(x,z,r,h,hue=0x7d9a78){
   if(!room('pine',x,z,r*1.3))return false;leafy(x,z,r,h);
   const o=R()*9,at=(a,c,k)=>{const s=Math.sqrt(Math.max(0,1-c*c)),l=(1+.13*Math.sin(3*a+o)+.12*Math.sin(5*a+c*4+2*o))*k;return [x+Math.cos(a)*s*r*l,.10+h*(.30+.60*c*l),z+Math.sin(a)*s*r*l]};
   shell(x,z,6,11,(a,b)=>{const c=Math.cos(.05+b*2.7),k=a*TAU,p=at(k,c,.64);return [p[0],Math.max(.09,p[1]),p[2],Math.cos(k)*(1-c*c),c+.2,Math.sin(k)*(1-c*c),.34+.30*Math.max(0,c+.2)]},hue);
   for(let i=0;i<9;i++){const a=o+i*.7,p=at(a,.1+R()*.5,.8);cane(x+(R()-.5)*.2,.03,z+(R()-.5)*.2,...p,.032,.012)}
   const p=plot(x,z,'leaf'),tips=Math.round(225*r*r/1.2);
   for(let i=0;i<tips;i++){const c=1-1.30*(i+.5)/tips,a=i*2.399963+R()*.4,k=.80+R()*.27,q0=at(a,c,k),s=Math.sqrt(Math.max(0,1-c*c)),t=Math.max(0,Math.min(1,q0[1]/h));
    const dir=new V(Math.cos(a)*s,c*.8+.62,Math.sin(a)*s).addScaledVector(jitter(1),.65).normalize(),side=new V().crossVectors(dir,jitter(2)).normalize(),w=.36+R()*.12;
    col.set(hue).multiplyScalar(2.05*(.22+.80*Math.pow(t,.7))*(.62+.55*(k-.8)/.27)*(.82+.36*R()));
    for(let e=0;e<2;e++){n.set(Math.cos(a)*s,c+.45,Math.sin(a)*s).normalize();m.copy(side);if(e)m.crossVectors(dir,side);m.normalize();u.copy(dir);card(p,q0[0],q0[1],q0[2],w,w*1.16,'pine',col,.62,1.12,.30)}
   }
   cover?.shade(x,z,r*1.55,.9);return true;
  },
  // Small ornamental tree with several stems from the ground.
  tree(x,z,h,r,{hue=0x8f2b24,cell='acer',size=.46,clear=.27,dense=1.35}={}){
   if(!room('tree',x,z,r*1.3))return false;leafy(x,z,r*.8,h);
   const o=R()*9,lobes=[];for(let i=0;i<4;i++){const a=o+i*1.62+R()*.4,top=h*(.60+R()*.12),kx=x+Math.cos(a)*r*.22,kz=z+Math.sin(a)*r*.22,ky=h*(clear+.04);cane(x+Math.cos(a)*.07,.0,z+Math.sin(a)*.07,kx,ky,kz,.055,.038);
    for(let j=0;j<3;j++){const b=a+(j-1)*.95+R()*.3,d=r*(.44+R()*.26),X=x+Math.cos(b)*d,Z=z+Math.sin(b)*d,Y=j===1?top+h*.10:h*(clear+.20+R()*.18);cane(kx,ky,kz,X,Y,Z,.034,.012);lobes.push([X,Y,Z,r*(.34+R()*.14)])}}
   lobes.push([x,h*.80,z,r*.42]);const N=lobes.length,count=Math.round(dense*34*r*r/(size*size)*.55);
   clothe(x,z,count,i=>{const [X,Y,Z,q]=lobes[i%N],c=1-2*R(),a=R()*TAU,s=Math.sqrt(1-c*c),k=q*Math.pow(R(),.4)*1.12,p=[X+Math.cos(a)*s*k*1.25,Y+c*k*.62,Z+Math.sin(a)*s*k*1.25],nx=p[0]-x,ny=(p[1]-h*.5),nz=p[2]-z,l=Math.hypot(nx,ny,nz)||1,w=Math.hypot(nx,nz),q2=Math.min(1,(r*1.3-size*.5)/(w||1));p[0]=x+nx*q2;p[2]=z+nz*q2;return [...p,nx/l,ny/l,nz/l]},size,[cell],hue,{low:h*clear,high:h,tilt:1.3,young:.22,foot:.42});
   cover?.shade(x,z,r*.8,.5);cover?.shade(x,z,.5,.7);return true;
  },
  // Clipped hedge with softened shoulders, slightly wavy along its length.
  hedge(x,z,w,d,h,{hue=0x61774a,size=.27,sprays=['box','yew'],along=w>d}={}){
   const span=Math.max(w,d)/2,thick=Math.min(w,d)/2;let free=true;for(let k=-1;k<=1;k+=.125)free=room('hedge',x+(along?k*(span-thick):0),z+(along?0:k*(span-thick)),thick+.06)&&free;if(!free)return false;
   const L=along?w:d,W=(along?d:w)/2,o=R()*9,peri=2*h+2*W;
   const at=(f,s,k)=>{const e=(f-.5)*L,q=s*peri,wav=.03*Math.sin(e*1.7+o)+.022*Math.sin(e*4.3+2*o);let a,y,na,ny;
    if(q<h){a=-W;y=q;na=-1;ny=.1}else if(q<h+2*W){a=q-h-W;y=h;na=a/W*.4;ny=1}else{a=W;y=h-(q-h-2*W);na=1;ny=.1}
    const cor=Math.max(0,Math.abs(a)/W+y/h-1.62);a*=1-.16*cor-(1-k);y=y*(1-.13*cor)*(k-.02)+wav*(y/h);const c=Math.hypot(na,ny);na/=c;ny/=c;return along?[x+e,y,z+a+wav,0,ny,na]:[x+a+wav,y,z+e,na,ny,0]};
   const n=Math.max(2,Math.round(L/1.2));
   shell(x,z,n,8,(s,f)=>{const g=at(f,s,.90);return [...g,.12+.95*Math.min(1,g[1]/h)]},hue);
   for(const f of [0,1])shell(x,z,1,2,(a,b)=>{const p=at(f,b?h/peri:0,.90),q=at(f,b?(h+2*W)/peri:1,.90);return [p[0]+(q[0]-p[0])*a,b?h*.9:0,p[2]+(q[2]-p[2])*a,along?f*2-1:0,.1,along?0:f*2-1,.12+.8*b]},hue);
   const area=L*peri+4*W*h,count=Math.round(area*1.95/(size*size)),ends=Math.round(count*4*W*h/area);
   clothe(x,z,count,i=>{if(i<ends){const f=i%2,p=at(f,(.02+.96*R()),.55+.4*R());p[along?0:2]+=(f*2-1)*.02;p[3]=along?f*2-1:0;p[5]=along?0:f*2-1;p[4]=.15;return p}return at(((i-ends)*.6180339)%1,(i-ends+.5)/(count-ends),.985+R()*.03)},size,sprays,hue,{low:0,high:h,tilt:.55});
   for(let i=0;i<=n;i++){const e=(i/n-.5)*L;cover?.shade(x+(along?e:0),z+(along?0:e),W+.75,.7);for(const s of [-1,1])stems(x+(along?e:s*W*.72),0,z+(along?s*W*.72:e),.16,h*.5,1)}
  },
  // One arching hosta crown. Folded blades, four triangles each. Young crowns
  // stand up in a few small blades; old ones sprawl, lean and yellow.
  hosta(x,z,r,hue=0x9bb545,{age=.5,tired=0}={}){
   if(!room('hosta',x,z,r*1.30))return false;
   const p=plot(x,z,'leaf'),N=Math.round(6+age*7+R()*2),o=R()*TAU,face=R()*TAU,gold=new T.Color(0xc9a640);
   for(let i=0;i<N;i++){
    const inner=i%5<2,a=o+i*2.399963+(R()-.5)*.7,sun=1+.13*Math.cos(a-face),l=r*sun*(inner?.52+R()*.18:.76+R()*.28),w=l*(.50+R()*.26),ca=Math.cos(a),sa=Math.sin(a),flop=tired*(.3+.5*R()),h=r*(inner?.86-.2*age+R()*.2:.62-.26*age+R()*.24)*(1-flop),roll=(R()-.5)*.9,name=R()<.14+.6*tired?'hosta2':'hosta',[s0,t0,s1,t1]=rect(name,R()<.5),i0=p.pos.length/3,bend=(R()-.5)*.34*l;
    col.set(hue);if(R()<.10+.75*tired)col.lerp(gold,.35+.5*R());col.multiplyScalar((inner?1.10:.84)*(.74+.50*R()));
    // Stalk, shoulder, nodding tip. The normals lean with the arch so each
    // blade catches the light on its shoulder and turns away at the point.
    for(const [f,d,y,g,k] of [[0,.14,.12*r,.30,.30],[.34,.50,h*.86,.12,.82],[.68,.88,h,.34,1.0],[1,1.10,h*(inner?.80:.50-.3*flop),.80,1.07]])for(const s of [-1,1]){const u=ca*d*l-sa*(s*w*.5+bend*f*f),v=sa*d*l+ca*(s*w*.5+bend*f*f);vert(p,x+u,Math.max(.03,y+s*roll*w*.5*(f?1:0)),z+v,ca*g*(f?1:-1)-sa*s*.34-sa*roll,1,sa*g*(f?1:-1)+ca*s*.34+ca*roll,s<0?s0:s1,t1+(t0-t1)*f,col,k)}
    for(const e of [0,2,4])p.idx.push(i0+e,i0+e+1,i0+e+3,i0+e,i0+e+3,i0+e+2);
   }
   cover?.shade(x,z,r*1.25,.42);return true;
  },
  // Ground sprays and blooms, facing mostly up.
  low(x,y,z,s,name,hue,stand=.42,gain=1){
   if(land?.sheet&&land.sheet.clear(x,z,s*.5)<s*.45)return;
   const p=plot(x,z,'leaf');n.set((R()-.5)*.5,1,(R()-.5)*.5).normalize();const a=R()*TAU;
   if(stand>.8){m.set(Math.cos(a),.35,Math.sin(a)).normalize();u.set(0,1,0)}else{m.copy(n).addScaledVector(jitter(2),stand).normalize();u.set(Math.cos(a),0,Math.sin(a))}
   col.set(hue).multiplyScalar(gain*(.72+.5*R()));card(p,x,y,z,s,s,name,col,stand>.8?.5:.95,1.05,.3);
  },
  bloom(x,y,z,s,name,hue,out=null,loose=.34,gain=1){
   if(!out&&land?.sheet&&land.sheet.clear(x,z,s*.5)<s*.45)return;
   const p=plot(x,z,'leaf');if(out)n.copy(out);else n.set((R()-.5)*.5,1,(R()-.5)*.5);n.normalize();m.copy(n).addScaledVector(jitter(2),loose).normalize();const a=R()*TAU;u.set(Math.cos(a),.1,Math.sin(a));
   col.set(hue).multiplyScalar(gain*(.80+.42*R()));card(p,x,y,z,s,s,name,col,.92,1.06,.3);
  },
  // Potted-size chrysanthemum set in the bed: a leafy dome under its flowers.
  mum(x,z,r,hue,{tall=1,gain=1,bare=0}={}){
   if(!room('mum',x,z,r*1.38))return false;
   const h=r*1.02*tall,y0=.05,dir=new V();
   shell(x,z,2,6,(a,b)=>{const t=b*1.5,k=a*TAU,s=Math.sin(t)*r*.80;return [x+Math.cos(k)*s,y0+Math.cos(t)*h*.80,z+Math.sin(k)*s,Math.cos(k)*Math.sin(t),Math.cos(t),Math.sin(k)*Math.sin(t),.7]},0x3d5426);
   for(let i=0;i<8;i++){const a=i*.785+R()*.4;n.set(Math.cos(a),.5,Math.sin(a)).normalize();m.copy(n).addScaledVector(jitter(2),.4).normalize();u.set(0,1,0);col.set(0x5a7434).multiplyScalar(.6+.35*R());card(plot(x,z,'leaf'),x+Math.cos(a)*r*.88,y0+h*.30,z+Math.sin(a)*r*.88,r*.92,r*.78,'mumleaf',col,.55,1)}
   for(let i=0;i<17;i++){if(R()<bare)continue;const c=1-.80*(i+.5)/17,t=Math.acos(c),a=i*2.399963,s=Math.sin(t);dir.set(Math.cos(a)*s,c*1.05+.1,Math.sin(a)*s);api.bloom(x+Math.cos(a)*s*r*.96,y0+c*h*.98,z+Math.sin(a)*s*r*.96,r*(.66+.18*R()),'mum',hue,dir,.34,gain)}
   cover?.shade(x,z,r*1.7,.62);return true;
  },
  // A drift of bedding geraniums between two points.
  geraniums(x,z,w,l,hues){
   const count=Math.round(w*l*20);for(let i=0;i<count;i++){const X=x+(((i*.7548777)%1)-.5)*w,Z=z+(((i*.5698403)%1)-.5)*l,k=.5+.3*Math.sin(X*2.6+Z)+.2*Math.sin(X*5.3-Z*3.1),y=.12+.07*k+R()*.05;api.low(X,y,Z,.27+.09*R(),'geranium',R()<.12?0x7a8a3a:0x5e8038,.75,.76+.38*k);if(R()<.52+.42*k)api.bloom(X+(R()-.5)*.14,y+.08+R()*.07,Z+(R()-.5)*.14,.18+R()*.15,'umbel',hues[k*hues.length+R()*.8|0]??hues[0],null,.85,.70+.45*k)}
  },
  // Any lit surface of its own, such as the crowned soil of a raised bed.
  soil(x,z,points,colors,index){const p=plot(x,z,'core'),g=new T.BufferGeometry(),first=p.pos.length/3,[s0,t0,s1,t1]=rect('mass');g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(index);g.computeVertexNormals();const q=g.attributes.normal.array;
   for(let i=0;i<points.length;i+=3){const f=k=>.02+.96*Math.abs(((k*.9)%2+2)%2-1);p.pos.push(points[i]+x,points[i+1],points[i+2]+z);p.nor.push(q[i],q[i+1],q[i+2]);p.uv.push(s0+(s1-s0)*f(points[i]),t0+(t1-t0)*f(points[i+2]));p.col.push(colors[i]*7,colors[i+1]*7,colors[i+2]*7)}for(const i of index)p.idx.push(first+i);g.dispose()},
  finish(){
   const map=atlas(),mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.42});mat.customProgramCacheKey=()=>'planting';
   // Foliage is lit as a soft volume: no black undersides, some glow from
   // sun passing through the thin outer leaves.
   mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // A spray seen edge on would show as a loose splinter: let it fade out.
   // Solid cores and the modelled hosta blades keep their outlines.
   if(!(vMapUv.y>.75&&vMapUv.x<.25)&&!(vMapUv.y>.25&&vMapUv.y<.5&&vMapUv.x<.5)){vec3 across=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.07,.26,abs(dot(across,normalize(vViewPosition))));}`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.085,.09,.05);')};
   // Clipped plants cast from their solid cores, loose ones leaf by leaf.
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.42,side:T.DoubleSide});depth.customProgramCacheKey=()=>'planting-shadow';
   depth.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n if(uv.y<.75)gl_Position=vec4(2.,2.,2.,1.);')};
   const group=new T.Group();group.name='Gardens';
   for(const {core,leaf} of plots.values()){
    const g=new T.BufferGeometry(),n0=core.pos.length/3,join=(k)=>{const a=new Float32Array(core[k].length+leaf[k].length);a.set(core[k]);a.set(leaf[k],core[k].length);return a};
    g.setAttribute('position',new T.BufferAttribute(join('pos'),3));g.setAttribute('normal',new T.BufferAttribute(join('nor'),3));g.normalizeNormals();g.setAttribute('uv',new T.BufferAttribute(join('uv'),2));g.setAttribute('color',new T.BufferAttribute(join('col'),3));
    const idx=new Uint32Array(core.idx.length+leaf.idx.length);idx.set(core.idx);leaf.idx.forEach((v,i)=>{idx[core.idx.length+i]=v+n0});g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
    const mesh=new T.Mesh(g,mat);mesh.customDepthMaterial=depth;mesh.name='Garden · plants';mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;group.add(mesh);
   }
   plots.clear();scene.add(group);return group;
  }
 };
 return api;
}
