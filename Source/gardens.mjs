import * as T from 'three';
import {random} from './ground.mjs';
import {KIND} from './lawn.mjs';
import {northWalk,northHalf} from './sacred-heart-plaza.mjs';
// Autumn planting, set out from the walk centre lines. Distances are estimates.
// Species follow the photographs: clipped yew globes behind a lime hosta border
// on the north walk, geraniums at the doors, pine and mums around Sorin.
export function gardens(scene,put,{solids,plants,cover,sheet}){
 const R=random(228),beds=[];
 // A bark bed with a raised crown and a wandering spade edge.
 function bed(from,to,inner,outer,step=.8){
  const n=Math.ceil((to-from)/step),rows=[];
  for(let i=0;i<=n;i++){const z=from+(to-from)*i/n,a=inner(z),b=outer(z),end=Math.min(i,n-i)?1:0,wob=k=>.035*Math.sin(z*2.3+k)+.03*Math.sin(z*5.1+2*k);
   rows.push([0,.12,.5,.88,1].map((f,k)=>[a[0]+(b[0]-a[0])*f+(k===4?wob(1):k===0?wob(4)*.3:0),[.022,.055,.085,.055,.020][k]*(end?1:.35),a[1]+(b[1]-a[1])*f]))}
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const [p,q,r,s]=[rows[i][k],rows[i][k+1],rows[i+1][k],rows[i+1][k+1]];
   const up=(r[2]-p[2])*(q[0]-p[0])-(r[0]-p[0])*(q[2]-p[2])>0;for(const t of up?[p,r,q,q,r,s]:[p,q,r,q,s,r]){beds.push(t)}}
  cover.hard([...rows.map(r=>[r[0][0],r[0][2]]),...rows.map(r=>[r[4][0],r[4][2]]).reverse()]);
 }
 const mound=(x,z,w,l)=>bed(z-l/2,z+l/2,q=>[x-w/2*Math.sqrt(Math.max(.02,1-((q-z)/(l/2))**2)),q],q=>[x+w/2*Math.sqrt(Math.max(.02,1-((q-z)/(l/2))**2)),q],.3);
 const rowBed=(from,to,s)=>bed(from,to,z=>[northWalk(z)+s*(northHalf(z)+.05),z],z=>[northWalk(z)+s*(northHalf(z)+1.72-Math.max(0,northHalf(z)-1.37)*.6-Math.max(0,45.2-z)*.7),z]);
 // Plant and its collision go together: what is refused a place blocks nobody.
 const shrub=(x,z,r,h,o,solid=.97)=>{if(plants.shrub(x,z,r,h,o))solids.push([x,z,r*solid])};
 const mums=(n,at,hues,r=.27)=>{for(let i=0;i<n;i++){if(R()<.05)continue;const [x,z]=at(i),k=R();plants.mum(x+(R()-.5)*.13,z+(R()-.5)*.13,r*(.74+.5*k),hues(i),{tall:.8+.42*R(),gain:.78+.4*R(),bare:R()<.12?.45:.06})}};
 // ---- North walk. The pairs stay paired; each plant has its own history.
 const lime=[0x9aa95a,0x8f9f51,0xa5ae64,0x84954c,0xaab46c];
 for(const s of [-1,1]){
  const rows=[[44.35,74.05,[44.86,...[0,1,2,3,4].map(i=>46.25+i*6.48),73.64]],[80.55,109.6,[0,1,2,3,4].map(j=>81.7+6.88*j)]];
  for(const [a,b,globes] of rows){
   const offset=a<70?.045:.049,x0=a<70?z=>2.3+.045*(z-39.1)+s*2.35:z=>4+.049*(z-76.8)+s*2.41,size=new Map();
   rowBed(a,b,s);
   // Bark right up to the kerb, cut exactly to the paving.
   for(let i=0;i<20;i++){const p=a+(b-a)*i/20,q=a+(b-a)*(i+1)/20,k=(z,o)=>[northWalk(z)+s*(northHalf(z)+o),z];sheet.lay(KIND.mulch,[{poly:[k(p,-.12),k(p,.3),k(q,.3),k(q,-.12)]}],[],.017)}
   globes.forEach((z,i)=>{
    // One yew on each side was lost and replaced by a smaller one.
    const small=a<70&&(z===44.86||z===73.64),young=!small&&i===(a<70?(s<0?4:-1):(s>0?2:-1)),r=small?.38+R()*.10:young?.43:.57+R()*.13,tired=!young&&R()<.22;size.set(z,r);
    plants.globe(x0(z),z,r,{y:.03,flat:young?1.02:.80+R()*.20,lean:[(R()-.5)*.13,(R()-.5)*.15],worn:tired?1:R()*.4,dense:tired?1.18:1.40,hue:tired?0x6b7040:[0x5b6f42,0x566b40,0x627548][R()*3|0]});
    if(!small)solids.push([x0(z),z,young?.40:a<70?.5:.53])});
   // Two loose ranks of hosta, divided at different times: drifts of big old
   // crowns, gaps with a few young ones, and some already going over.
   for(const [gap,off,big] of [[.37,.45,.37],[.47,.98,.47]])for(let z=a+.35+R()*.3;z<b-.3;z+=gap*(.70+R()*.62)){
    const vigour=.5+.5*Math.sin(z*.83+s*1.7+off*3)*Math.sin(z*.31+off*5+s),chance=R();if(chance<.06)continue;
    const age=Math.min(1,Math.max(0,vigour*.8+R()*.35-.1)),r=big*(.66+.40*age)*(.90+R()*.2),x=northWalk(z)+s*(northHalf(z)+(off<.5?r*1.33+.03:Math.max(off,r*1.33))+(off>.5?(R()-.5)*.3:R()*.05));
    if(globes.some(g=>Math.hypot(x-x0(g),z-g)<size.get(g)*.86+r*.45))continue;
    plants.hosta(x,z,r,lime[R()*5|0],{age,tired:chance>.90?.7+.3*R():chance>.78?.25:0});
   }
  }
 }
 // ---- World War I memorial: geraniums inside the rail and, behind them, the
 // loose leatherleaf viburnum that stands against the wall in photograph 01.
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){const x=-43.1+j*1.5,z=32+s*(3.7+R()*.44),r=1.0-.075*j;if(plants.shrub(x,z,r,2.45-.34*j+R()*.2,{hue:j%2?0x6a7850:0x5f7046})){solids.push([x,z,r*.97]);if(j<3)solids.push([x+.75,z,r*.97]);
   // The strip of mulch between them and the ramp is nowhere to stand.
   for(const k of [0,.5])solids.push([x+1.5*k,32+s*3,.82])}}
  for(let j=0;j<34;j++){const t=j/33,x=-42.2+5.2*t,z=32+s*(2.02+.86*t*t+R()*.10);plants.low(x,.17,z,.32,'geranium',0x5b7d33,.6);
   for(let k=0;k<2;k++)if(R()<.86)plants.bloom(x+(R()-.5)*.24,.24+R()*.09+.06*Math.sin(j*.9),z+s*R()*.34-s*.05,.18+R()*.14,'umbel',[0xd3131c,0xe0232a,0xc20f1c][R()*3|0],null,.8,.7+.45*R())}
  for(let j=0;j<8;j++){const x=-41.9+j*.66;if(R()>.12)plants.hosta(x+(R()-.5)*.2,32+s*(2.62+.13*j)+(R()-.5)*.14,.20+R()*.15,R()<.3?0x86904a:0x6f8a48,{age:R(),tired:R()<.2?.7:0})}
 }
 // ---- Main Building steps
 for(const s of [-1,1])mums(15,j=>[2+s*(5.95+.255*j),(j%2?25.32:24.86)-.035*j],j=>(j*7+(s>0?2:0))%5>1?0xa8152c:(j%4?0xc2342a:0xd86a24),.27);
 for(const s of [-1,1])bed(24.05,25.85,z=>[2+s*5.45,z],z=>[2+s*9.5,z],.6);
 // ---- Lawn-edge specimens and the bed by the west walk
 for(const [x,z,r] of [[-26.15,16,.84],[-25.8,20,1.7],[-28.65,23.4,.73],[-21.7,22.15,.7],[-74.5,74.3,1.14],[-72.6,73.5,.73],[-49.22,73.2,.86]])
  r>1?plants.shrub(x,z,r,r*1.45,{hue:0x66733f}):plants.globe(x,z,r,{flat:.78+R()*.3,lean:[(R()-.5)*.14,(R()-.5)*.14],worn:R()});
 solids.push([-25.8,20,1.4]);
 mums(17,j=>[-28.95+j*.5,24.42-.129*j-(j%3?0:.28)],j=>(j*5)%7>2?0xf0b41c:0xe07c18,.25);
 for(const [x,z,r] of [[-50.55,76,.42],[-50,75.5,.58],[-50.32,74.74,.34]]){put('rock',0x9d9384,x,.12,z,r*1.24,r*.92,r*.91,R()*3,.2);cover.shade(x,z,r*1.8,.55);solids.push([x,z,r*.85])}
 mums(10,j=>[-49.7+.09*j,72.45+j*.23],j=>j%4?0x8c5480:0xe9dcc9);
 mums(19,i=>[-75+i*.32,76.16+Math.sin(i*.46)*.12-(i%3===1?.24:0)],i=>[0xad3438,0xad3438,0xd98a24,0x8c2334,0xe8b352][(i*3+(i>>2))%5],.25);
 for(let i=0;i<10;i++)if(i!==7)plants.globe(-75.3+.62*i+(R()-.5)*.2,72.3+.28*Math.sin(i),.26+R()*.27,{flat:.8+R()*.35,lean:[(R()-.5)*.2,(R()-.5)*.2],worn:R()});
 // ---- Foundation beds of the Main Building: hedge behind, geraniums before.
 for(const s of [-1,1]){
  const x=1.65+s*13.36;bed(17.95,20.5,z=>[x-3.7,z],z=>[x+3.7,z],.6);plants.hedge(x,18.65,6.9,1.1,.87);plants.geraniums(x,19.85,6.9,.85,[0xd9203a,0xc3132c,0xe23a50]);
  mound(2+s*7.36,24.6,1.7,1.1);plants.hedge(2+s*7.36,23.4,1.0,2.3,.6);
  // The west one lies beyond the mapped side walk, which passes the tower.
  const zf=s>0?65.9:68.3;bed(zf-.8,zf+.8,z=>[-61.7+s*11.5-2.2,z],z=>[-61.7+s*11.5+(s>0?1.9:2.2),z],.55);plants.geraniums(-61.8+s*11.5,zf,3.7,1.15,[0xd9203a,0xc3132c,0xe0566c]);
  // Clear the raised wing porches and their stairs.
  for(const [x,w] of s>0?[[23.78,1.85],[33.15,5.95]]:[[-30.85,4.5]])plants.hedge(x,-.22,w,1.5,.95,{size:.36});
 }
 // ---- East side of the Basilica, after the April photograph: dark beds along
 // the plinth, viburnum masses, clipped yews between the buttresses, a purple
 // Japanese maple by the turret and two small trees in the lawn.
 {
  const wall=-50.1,edge=z=>-46.9+.55*Math.sin(z*.42)+.30*Math.sin(z*1.1);
  bed(41.2,62.4,z=>[wall,z],z=>[edge(z),z],.7);
  for(const [x,z,r,h,hue] of [[-48.2,60.6,1.55,2.35,0x62703f],[-48.5,57.5,1.45,2.05,0x586a3c],[-48.4,54.9,1.30,1.75,0x687344],[-48.6,47.6,1.50,2.10,0x5a6b40],[-48.3,44.8,1.35,1.80,0x66713f]])shrub(x,z,r,h,{hue});
  // Behind and between them is bark against the wall, not a place to stand.
  for(let z=43;z<62.5;z+=1.2)solids.push([-49.5,z,.95]);
  for(const z of [52.3,50.2,42.4]){plants.globe(-49.0,z,.54+R()*.12,{flat:1.35+R()*.35,y:.04,lean:[(R()-.5)*.08,(R()-.5)*.08],worn:R()*.6});solids.push([-49.0,z,.5])}
  plants.tree(-47.8,62.9,4.1,1.6,{hue:0x93302c});solids.push([-47.8,62.9,1.2]);
  plants.tree(-44.4,53.1,5.2,2.0,{hue:0x9c8a35,cell:'ivy',clear:.34,size:.54,dense:2.5});solids.push([-44.4,53.1,1.5]);mound(-44.4,53.1,1.7,1.7);
  plants.tree(-42.45,44.6,4.9,1.95,{hue:0xa07c30,cell:'ivy',clear:.34,size:.54,dense:2.5});solids.push([-42.45,44.6,1.46]);mound(-42.45,44.6,1.7,1.7);
  // The great flowering viburnum where the walks part, southeast of the door.
  mound(-41.9,68.0,3.6,3.3);shrub(-41.9,68.0,1.95,2.75,{hue:0x6b7646});
  for(let i=0;i<30;i++){const z=42+i*.68;if(i%7!==3)plants.hosta(edge(z)-.50+R()*.2,z+(R()-.5)*.24,.20+R()*.18,[0x8a9a4c,0x7c9048,0x9aa556][R()*3|0],{age:R(),tired:R()<.2?.8:0})}
  // North of the memorial, the same viburnum carries on along the transept.
  bed(20.9,25.0,z=>[-50.8,z],z=>[-46.6,z],.7);
  for(const [x,z,r,h] of [[-48.9,23.6,1.3,1.8],[-47.9,21.9,1.0,1.4]])shrub(x,z,r,h);
  solids.push([-47.75,23.6,1.1]);
 }
 // ---- Father Sorin. Soft pines flank the granite; mums line its south foot.
 {
  const X=10.9,Z=232.1,c=Math.cos(.044),s=Math.sin(.044),at=(x,z)=>[X+x*c+z*s,Z-x*s+z*c];
  for(const side of [-1,1]){const [x,z]=at(side*2.48,-.18);const r=side<0?1.12:1.20;if(plants.pine(x,z,r,side<0?1.62:1.80))solids.push([x,z,r*.95])}
  // A raised oval of bark around the foundation, clear of both walks.
  bed(-1,1,t=>[X-4*Math.sqrt(Math.max(.0004,1-t*t)),Z+2.56*t],t=>[X+4*Math.sqrt(Math.max(.0004,1-t*t)),Z+2.56*t],.1);
  const hues=[0xe7bd2e,0x7d1f30,0xf0ece0,0x932a36,0x7a3a72,0x8c2130,0xa8412a];
  // Bought by the flat and planted in loose handfuls that run into each other.
  for(const [u,w,n,hue,r,tall] of [[-1.75,1.86,4,hues[0],.21,.95],[-1.05,2.12,4,hues[1],.24,.85],[-.38,1.86,4,hues[2],.19,1.15],[.22,2.14,5,hues[3],.23,.9],[.92,1.88,3,hues[4],.22,1.2],[1.40,2.06,4,hues[6],.20,.9],[1.98,1.76,3,hues[5],.24,1.05]])
   for(let i=0;i<n;i++){const a=i*2.4+u,d=.27*Math.sqrt(i),[x,z]=at(u+Math.cos(a)*d*1.35,Math.max(1.70,w+Math.sin(a)*d*.8));plants.mum(x,z,r*(.70+.52*R()),R()<.12?hues[(i+3)%7]:hue,{tall:tall*(.78+.44*R()),gain:.74+.46*R(),bare:R()<.15?.5:.04})}
 }
 // ---- Crescents at the walk junctions, after the overhead photograph
 // (Furniture/quad-overhead.jpg): red ones in the wedges west and east of the
 // central walk, thinner rust-coloured planting on bark at the north landing.
 // Each lies on an arc about its hub and is cut to the walks beside it.
 function crescent(cx,cz,x,z,depth,kind,avoid=()=>false){
  const mid=Math.hypot(x-cx,z-cz),a0=Math.atan2(z-cz,x-cx),ok=(X,Z)=>sheet.clear(X,Z,.4)>.11&&!avoid(X,Z),rows=[];
  for(let i=0;i<=5;i++){let r=mid+(i/5-.5)*depth,c=null;const p=a=>[cx+Math.cos(a)*r,cz+Math.sin(a)*r];
   // Begin on open lawn: near the point of a wedge the middle may be paved.
   for(;c===null&&r<mid+depth;r+=c===null?.05:0)for(let q=0;q<50;q++){const t=a0+(q%2?1:-1)*(q+1>>1)*.012;if(ok(...p(t))){c=t;break}}
   let a=c??a0,b=a;while(a>a0-.75&&ok(...p(a-.012)))a-=.012;while(b<a0+.75&&ok(...p(b+.012)))b+=.012;
   const inset=[.02,0,0,.03,.08,.16][i]*(b-a);a+=inset;b-=inset;
   rows.push(Array.from({length:13},(_,k)=>{const t=k/12,q=p(a+(b-a)*t),w=i===5?.06*Math.sin(k*.75+x):0;return [q[0]+Math.cos(a0)*w,(i===0||i===5||k===0||k===12?.021:.06+.03*Math.sin(Math.PI*i/5))+.01*Math.sin(k*2.3+i),q[1]+Math.sin(a0)*w]}))}
  let area=0;for(let i=0;i<5;i++)for(let k=0;k<12;k++){const [p,q,r,s]=[rows[i][k],rows[i][k+1],rows[i+1][k],rows[i+1][k+1]];area+=Math.abs((q[0]-p[0])*(r[2]-p[2])-(r[0]-p[0])*(q[2]-p[2]));const up=(r[2]-p[2])*(q[0]-p[0])-(r[0]-p[0])*(q[2]-p[2])>0;for(const t of up?[p,r,q,q,r,s]:[p,q,r,q,s,r])beds.push(t)}
  const rim=[...rows[0],...rows.slice(1,5).map(r=>r[12]),...rows[5].slice().reverse(),...rows.slice(1,5).reverse().map(r=>r[0])].map(p=>[p[0],p[2]]);cover.hard(rim);cover.foot(rim,.22,.35);
  const spot=(f,t)=>{const i=Math.min(4,f*5|0),k=Math.min(11,t*12|0),u=f*5-i,v=t*12-k,m=(p,q,s)=>p.map((n,j)=>n+(q[j]-n)*s);return m(m(rows[i][k],rows[i][k+1],v),m(rows[i+1][k],rows[i+1][k+1],v),u)};
  if(kind==='rust'){for(let i=0;i<area*2.6;i++){const [X,,Z]=spot(.14+.72*((i*.7548777+.2)%1),.07+.86*((i*.5698403+.3)%1));plants.mum(X,Z,.13+R()*.12,[0xa8412a,0x9a2f2a,0xc05a34][R()*3|0],{tall:.7+R()*.5,gain:.7+R()*.4,bare:R()*.3})}return}
  const phase=x*.7+z;
  for(let i=0;i<area*23;i++){const f=(i*.7548777)%1,t=(i*.5698403)%1,[X,y,Z]=spot(.06+.88*f,.02+.96*t),n=.5+.3*Math.sin(X*2.9+phase+Math.sin(Z*2.2))+.2*Math.sin(Z*4.1-X*1.7),up=.10*n;
   plants.low(X,y+.09+up*.5,Z,.27+.08*R(),'geranium',R()<.15?0x7a8a3a:0x5a7a36,.75,.75+.4*n);
   if(R()<.60+.38*n)plants.bloom(X+(R()-.5)*.12,y+.17+up+R()*.06,Z+(R()-.5)*.12,.18+R()*.14,'umbel',R()<.07?0x7c3a22:[0xc3121d,0xd61a22,0xb00d1b,0xe0322c][n*3+R()|0],null,.85,.68+.5*n)}
 }
 crescent(-30.4,78.8,-28.3,72.5,2.4,'red');crescent(-30.4,78.8,-25.4,75.9,2.3,'red');
 crescent(40.3,75.4,39.1,70.4,2.3,'red');crescent(40.3,75.4,35.3,73.4,2.3,'red');crescent(40.3,75.4,39.85,80.7,2.2,'red');
 const besideRow=(x,z)=>z>44&&Math.abs(x-northWalk(z))<northHalf(z)+1.95;
 crescent(2.3,38.9,-1.45,47.6,2.1,'rust',besideRow);crescent(2.3,38.9,6.9,47.2,2.1,'rust',besideRow);
 // At the north landing bark fills each wedge from its point out to the arc.
 for(const [a,b] of [[.763,1.571],[1.571,2.26]]){
  const n=10,p=(i,q)=>{const t=a+(b-a)*i/n;return [2.3+Math.cos(t)*q,38.9+Math.sin(t)*q]},reach=i=>10.0+.16*Math.sin(i*1.1+a*3);
  for(let i=0;i<n;i++){const wedge=[[2.3,38.9],p(i,reach(i)),p(i+1,reach(i+1))];sheet.lay(KIND.mulch,[{poly:wedge}],[],.016)}
  const lip=Array.from({length:n+1},(_,i)=>p(i,reach(i)));cover.hard([p(0,3.4),...lip,p(n,3.4)]);
  for(let i=0;i<60;i++){const [x,z]=p(R()*n,5.2+R()*2.7);if(i%6||besideRow(x,z)||sheet.clear(x,z,.4)<.32)continue;plants.mum(x,z,.13+R()*.09,[0xa8412a,0x9a2f2a,0xc05a34][R()*3|0],{tall:.7+R()*.5,gain:.7+R()*.4,bare:R()*.3})}
 }
 sheet.raw(KIND.mulch,beds);
 sign(scene,put,solids);
}
// Painted iron panel, pierced scrollwork, and tiny cross and anchor escutcheon.
function sign(scene,put,solids){
 const yaw=.46,x=-70.8,z=74.4,c=Math.cos(yaw),s=Math.sin(yaw),iron=0x182521;
 const bar=(u,y,w,h,d,angle=0)=>put('box',iron,x+c*u,y,z-s*u,w,h,d,yaw,angle);
 for(let side of [-1,1]){
  let u=side*1.05;bar(u,.92,.065,1.84,.07);bar(u,.18,.116,.35,.116);
  put('ball',iron,x+c*u,1.862,z-s*u,.065,.09,.065);solids.push([x+c*u,z-s*u,.1]);
  for(let j=0;j<2;j++)for(let i=0;i<18;i++){
   const pt=k=>{let a=k*.31,r=.233-k*.011;return [side*(.54+r*Math.cos(a)),1.524+(j?1:-1)*r*Math.sin(a)]};
   let [a,b]=pt(i),[e,f]=pt(i+1);bar((a+e)/2,(b+f)/2,Math.hypot(e-a,f-b)+.012,.029,.03,Math.atan2(f-b,e-a));
  }
 }
 bar(0,.97,2.06,.674,.06);bar(0,1.754,2.08,.039,.048);bar(0,1.52,.32,.47,.061);solids.push([x,z,.47]);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=600;const g=canvas.getContext('2d');g.fillStyle='#d6bc83';g.textAlign='center';g.font='75px Georgia,serif';g.fillText('Basilica of the',512,382);g.font='85px Georgia,serif';g.fillText('Sacred Heart',512,488);g.strokeStyle='#d6bc83';g.lineWidth=4;g.strokeRect(18,290,988,286);
 g.beginPath();g.moveTo(444,64);g.lineTo(580,64);g.lineTo(580,214);g.quadraticCurveTo(518,277,444,214);g.closePath();g.stroke();g.fillRect(504,79,16,157);g.fillRect(471,111,82,15);
 for(let d of [-1,1]){g.beginPath();g.moveTo(512-d*34,145);g.lineTo(512+d*40,212);g.quadraticCurveTo(512+d*49,206,512+d*53,179);g.moveTo(512+d*40,212);g.lineTo(512+d*15,216);g.stroke()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const panel=new T.Mesh(new T.PlaneGeometry(2.06,1.207),new T.MeshStandardMaterial({map,alphaTest:.35,roughness:.79}));panel.position.set(x+s*.034,1.237,z+c*.034);panel.rotation.y=yaw;panel.receiveShadow=true;scene.add(panel);
}

