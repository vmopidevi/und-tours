import {mapPoint,pins,places} from './navigation.mjs';
// One painter for the full map and the round one, so they always agree.
// Both are north-up: x east is right, z south is down, yaw turns clockwise.
const LANDMARKS=['Main Building','Basilica of the Sacred Heart'];
const near=(x,z,b,pad)=>!b||(x>b[0]-pad&&x<b[2]+pad&&z>b[1]-pad&&z<b[3]+pad);
export function paint(c,land,trees,box,quiet){
  // The caller has set a transform so that one unit is one metre.
  c.lineCap=c.lineJoin='round';
  c.fillStyle=quiet?'#3a5a4a':'#42624f';c.beginPath();
  for(const [x,z,,r] of trees)if(near(x,z,box,8)){c.moveTo(x+(r||4)*.5,z);c.arc(x,z,(r||4)*.5,0,Math.PI*2)}
  c.fill();
  c.strokeStyle=quiet?'#9da492':'#bdbba3';c.lineWidth=1.7;c.beginPath();
  for(const [a,b] of land.paths){
    if(box&&(Math.max(a[0],b[0])<box[0]||Math.min(a[0],b[0])>box[2]||Math.max(a[1],b[1])<box[1]||Math.min(a[1],b[1])>box[3]))continue;
    c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);
  }
  c.stroke();
  for(const {name,rings} of land.blocks){
    if(box&&!rings[0].some(([x,z])=>near(x,z,box,60)))continue;
    c.beginPath();for(const ring of rings){ring.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](x,z));c.closePath()}
    c.fillStyle=LANDMARKS.includes(name)?'#e9c882':'#8c9b8f';c.fill('evenodd');
  }
  // The front steps of the Main Building.
  c.fillStyle='#e9c882';c.fillRect(-1,22,7,8);
}
export function inside(x,z,rings){
  let hit=false;for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const [u,v]=r[i],[a,b]=r[j];if((v>z)!==(b>z)&&x<u+(z-v)*(a-u)/(b-v))hit=!hit}
  return hit;
}
export const MAP=[464,700],SHARP=2;
const lawn='#304d41';
export function drawPlan(c,land,trees,p,names=true){
  c.setTransform(SHARP,0,0,SHARP,0,0);c.fillStyle=lawn;c.fillRect(0,0,...MAP);
  const [u,v]=mapPoint(0,0);c.save();c.translate(u,v);c.scale(2,2);paint(c,land,trees);c.restore();
  c.fillStyle='#fff6da';c.textAlign='center';c.font='bold 22px system-ui';c.fillText('↑ N',416,40);
  c.font='600 17px system-ui';c.lineWidth=5;c.strokeStyle='#17352ce6';
  // Too small to read on a phone, where the list beside the map names them.
  if(names)for(const [text,x,z] of [['Main Building',2,-7],['Basilica',-61.7,14]]){const at=mapPoint(x,z);c.strokeText(text,...at);c.fillText(text,...at)}
  c.font='bold 22px system-ui';
  for(const [i,[x,z]] of pins.entries()){
    // Filled numbers are places to stand. Ringed ones are views from the air.
    const [u,v]=mapPoint(x,z),air=!!places[i][6];c.beginPath();c.arc(u,v,air?19:21,0,Math.PI*2);c.fillStyle=air?'#17352c':'#ffefc3';c.fill();if(air){c.lineWidth=3.5;c.strokeStyle='#ffefc3';c.stroke()}
    c.fillStyle=air?'#ffefc3':'#0b3024';c.fillText(i+1,u,v+8);
  }
  c.save();c.translate(...mapPoint(p.x,p.z));c.rotate(p.yaw);
  c.strokeStyle='#0d2520';c.lineWidth=6;c.lineJoin='round';c.fillStyle='#fff';c.beginPath();c.moveTo(0,-20);c.lineTo(15,15);c.lineTo(0,9);c.lineTo(-15,15);c.closePath();c.stroke();c.fill();c.restore();
}
// --- The round map ---------------------------------------------------------
export const reach=flying=>flying?125:62;   // metres from the centre to the ring
// Where a place shows on the round map, in ring radii. Places out of reach
// wait on the ring, in the direction you would walk to find them.
export function onDial(p,[x,z],range,edge=1){
  const u=(x-p.x)/range,v=(z-p.z)/range,d=Math.hypot(u,v);
  return d<=edge?{u,v,inside:true}:{u:u/d,v:v/d,inside:false};
}
// Degrees clockwise from north for the arrow, whatever the yaw has wound up to.
export const bearing=yaw=>((yaw*180/Math.PI)%360+360)%360;
const points=['north','northeast','east','southeast','south','southwest','west','northwest'];
export const facing=yaw=>points[Math.round(bearing(yaw)/45)%8];
export function dial(root,land,trees){
  const face=root.querySelector('.face'),tile=root.querySelector('canvas'),arrow=root.querySelector('.you'),c=tile.getContext('2d');
  const marks=pins.map((at,i)=>{const b=document.createElement('b');b.textContent=i+1;if(places[i][6])b.className='air';root.querySelector('.marks').append(b);return {b,at,inside:null,here:null}});
  let r=0,home=null,range=0,said='',lastX=NaN,lastZ=NaN,lastYaw=NaN;
  // The picture covers a little more than the ring and slides under it. It is
  // redrawn around the visitor every 30 m, so it does not care how big campus is.
  const spare=1.55,slack=()=>range*(spare-1)*.92;
  function redraw(p){
    const k=r/range,half=r*spare,dpr=Math.min(3,devicePixelRatio||1),size=Math.ceil(half*2*dpr);
    if(tile.width!==size){tile.width=tile.height=size;tile.style.width=tile.style.height=half*2+'px';tile.style.left=tile.style.top=r-half+'px'}
    home=[p.x,p.z];const m=range*spare;
    c.setTransform(1,0,0,1,0,0);c.fillStyle=lawn;c.fillRect(0,0,size,size);
    c.setTransform(k*dpr,0,0,k*dpr,half*dpr-p.x*k*dpr,half*dpr-p.z*k*dpr);
    paint(c,land,trees,[p.x-m,p.z-m,p.x+m,p.z+m],true);
  }
  function measure(){r=face.clientWidth/2;home=null;lastX=NaN}
  function update(p){
    if(!r){measure();if(!r)return}
    const want=reach(p.flying);
    if(want!==range){range=want;home=null;lastX=NaN}
    // Steps too small to see on a map this size are not worth a repaint.
    if(!(Math.abs(p.yaw-lastYaw)<.012)){
      lastYaw=p.yaw;arrow.style.transform=`rotate(${bearing(p.yaw).toFixed(1)}deg)`;
      const word=facing(p.yaw);if(word!==said){said=word;root.setAttribute('aria-label',`Open the map. You are facing ${word}.`)}
    }
    if(Math.hypot(p.x-lastX,p.z-lastZ)<.25)return;
    lastX=p.x;lastZ=p.z;
    if(!home||Math.hypot(p.x-home[0],p.z-home[1])>slack())redraw(p);
    const k=r/range;
    tile.style.transform=`translate(${((home[0]-p.x)*k).toFixed(2)}px,${((home[1]-p.z)*k).toFixed(2)}px)`;
    for(const m of marks){
      const q=onDial(p,m.at,range,1-11/r),s=r*(q.inside?1:.925);
      if(q.inside!==m.inside){m.inside=q.inside;m.b.classList.toggle('far',!q.inside)}
      // The arrow stands for you: a number underneath it only gets in the way.
      const here=q.inside&&Math.hypot(q.u,q.v)*r<22;if(here!==m.here){m.here=here;m.b.classList.toggle('here',here)}
      m.b.style.transform=`translate(${(q.u*s).toFixed(2)}px,${(q.v*s).toFixed(2)}px)`;
    }
  }
  return {update,measure};
}
