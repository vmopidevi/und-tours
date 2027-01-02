import {MAIN,BASILICA,memorialApproach,landmarkBlocked,landmarkSurface} from './landmark-plan.mjs';
import {wallEdges} from './navigation-geometry.mjs';
export const floor=landmarkSurface;
const levels=[2.1,3.6,5];
// Coordinates match campus.mjs: X east, Z south, heading clockwise from north.
// This module is deliberately independent of the DOM, camera and renderer.
export const eye=1.68, radius=.42;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const bounds={west:-150,east:102,north:-47,south:278};
// West of the old edge only the way down to the Grotto is open.
const lane={west:-111,south:20};
export const outside=(x,z)=>x<bounds.west||x>bounds.east||z<bounds.north||z>bounds.south||x<lane.west&&z>lane.south;
// Dragging takes hold of the scene, so the view turns the other way: pull right
// to look left, pull down to look up. A camera behind a ride or facing the
// visitor (lens) turns by the same rule. Keys and sticks don't come through here.
export function pull(p,lens,across,down){
  if(lens)lens.turn(-across,down);
  else{p.yaw-=across;p.pitch=clamp(p.pitch+down,-1.49,1.49)}
}
function directed(label,x,z,y,yaw,pitch){
  return [label,x,z,x+100*Math.sin(yaw),(y||eye)+100*Math.tan(pitch),z-100*Math.cos(yaw),y];
}
export const places=[
  // label, east, south, target east, target height, target south, altitude (optional)
  ['God Quad',5.6,112,2,13.2,30],
  directed('Main Building',16,56,0,-.24,.36),
  ['Basilica',-38,124,-61.7,27.2,69.6],
  directed('Above God Quad',9,204,83,-.112,-.349),
  directed('Dome & Basilica',42,141,44,-.565,-.105),
  ['Sacred Heart statue',0,147,5.85,5.7,122.2],
  ['War Memorial',-32.8,BASILICA.memorial.axisZ,BASILICA.memorial.faceX,3.4,BASILICA.memorial.axisZ]
];
// Where each number sits on the map: on the landmark, not where you stand.
export const pins=[[3.5,92],[2,30],[-61.7,86],[9,204],[42,141],[5.85,126],[-37,BASILICA.memorial.axisZ]];
// A phone held upright is too narrow for the dome and spire from the usual
// spot, so that view steps back to where both fit side by side.
const tall=directed('Dome & Basilica',22,232,60,-.285,-.10);
// And the first view starts a few steps on, clear of the flower bed behind.
const upright={0:['God Quad',5.44,108.3,2,13.2,30],4:tall};
// The camera is straight behind you, so at these stops you stand a step to the
// right of the line to the door or statue: otherwise you would hide it. pose(6)
// itself is the middle of the ramp, which the carving and the walk up measure from.
const aside={2:1.5,5:1.5,6:1.2};
const main='Main Building',basilica='Basilica of the Sacred Heart';
export function flyMin(x,z){
  // Avoid pop-through of spires, domes, roofs and tree crowns at low altitude.
  return Math.max(35,66-Math.max(0,Math.hypot(x-MAIN.dome[0],z-MAIN.dome[1])-5)*1.55,
    70-Math.max(0,Math.hypot(x-BASILICA.axis,z-BASILICA.towerZ)-5)*1.65);
}
const {west,east,north,south}=bounds;
const limitX=x=>clamp(x,west,east),limitZ=z=>clamp(z,north,south);
function polygon(x,z,rings){
  let inside=false;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [u,v]=ring[i],[a,b]=ring[j],dx=a-u,dz=b-v;
    if((v>z)!=(b>z)&&x<u+(z-v)*dx/dz)inside=!inside;
    // Exact disc-to-edge test including oblique walls and convex corners.
    const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1),0,1);
    if((x-u-t*dx)**2+(z-v-t*dz)**2<.82**2)return true;
  }
  return inside;
}
export function navigation(land,trees,architecture=[]){
  const cells=new Map();
  const cell=x=>Math.floor(x/8),key=(i,j)=>i+1024*j;
  function add(b,margin=radius){
    if(b.x1<west-margin||b.z1<north-margin||b.x0>east+margin||b.z0>south+margin)return;
    for(let i=cell(b.x0-margin);i<=cell(b.x1+margin);i++)for(let j=cell(b.z0-margin);j<=cell(b.z1+margin);j++){
      const id=key(i,j); if(!cells.has(id))cells.set(id,[]);cells.get(id).push(b);
    }
  }
  function circle(x,z,r,tall=0){add({x,z,tall,r2:(r+radius)**2,x0:x-r,x1:x+r,z0:z-r,z1:z+r})}
  // From a stair, landing or porch a camera sees over the steps and rails but
  // not through a jamb, so it has slices of its own at head height up there.
  const raised=new Map();
  function raise(b){
    if(![[MAIN.axis,22],[BASILICA.axis,70],[-41,BASILICA.memorial.axisZ]].some(([x,z])=>Math.abs(b.x-x)<20&&Math.abs(b.z-z)<14))return;
    for(let i=cell(b.x0-.3);i<=cell(b.x1+.3);i++)for(let j=cell(b.z0-.3);j<=cell(b.z1+.3);j++){const id=key(i,j);if(!raised.has(id))raised.set(id,[]);raised.get(id).push(b)}
  }
  wallEdges(architecture,b=>b.h<2?add(b):raise(b),[.68,1.66,...levels]);
  const posts=MAIN.porchPosts.map(([c,v])=>[MAIN.axis+c,v]),post=(x,z,r)=>x>MAIN.porch.x0-1&&x<MAIN.porch.x1+1&&z<MAIN.porch.z1+1&&posts.some(([u,v])=>(x-u)**2+(z-v)**2<r*r);
  for(const b of land.blocks)add(b,.82);
  for(const [x,z,h] of trees)circle(x,z,Math.max(.42,(h||16)*.027+.14),(h||16)*.016+.12);
  for(const [x,z,r] of land.solids?.length?land.solids:[[5.85,122.2,1.75],[10.9,232.1,1.75]])circle(x,z,r);
  // Projecting turrets and entry porches on the context buildings.
  for(const [x,z] of [[-96.4,105.3],[-95.1,143.2],[-71.8,142.1],[-73.2,104.3]])circle(x,z,3.24);
  for(const z of [100.08,119.72])circle(79,z,1.46);
  function blocked(x,z){
    if(!Number.isFinite(x+z)||outside(x,z)||land.wet(x,z))return true;
    const custom=landmarkBlocked(x,z);
    if(custom!==null)return custom;
    const group=cells.get(key(cell(x),cell(z)));
    if(!group)return false;
    for(const b of group){
      if(b.r2!==undefined){if((x-b.x)**2+(z-b.z)**2<b.r2)return true;continue}
      if(b.ll){
        const t=clamp(((x-b.x)*b.dx+(z-b.z)*b.dz)/b.ll,0,1);
        if((x-b.x-t*b.dx)**2+(z-b.z-t*b.dz)**2<radius**2)return true;
        continue;
      }
      if(b.rings){
        // The mapped church outline includes the staircase. At its entrance
        // retain mesh/prop collisions and let visitors reach the inset doors.
        if(b.name===basilica&&Math.abs(x-BASILICA.axis)<2.25&&z>68.78&&z<BASILICA.steps.z1+.8)continue;
        if(polygon(x,z,b.rings))return true;continue
      }
      if((x-clamp(x,b.x0,b.x1))**2+(z-clamp(z,b.z0,b.z1))**2<radius**2)return true;
    }
    return false;
  }
  // Only what stands taller than a person: a camera behind the visitor may
  // pass over a hedge or a bench but never through a wall.
  function walled(x,z,up=0){
    if(up>.2){
      // A porch column hides the visitor like a trunk does. It is no wall.
      const h=levels.find(l=>l>=up+1.2)??levels.at(-1);if(h>4&&post(x,z,.75))return false;
      return !!raised.get(key(cell(x),cell(z)))?.some(b=>{if(b.h!==h)return false;const t=clamp(((x-b.x)*b.dx+(z-b.z)*b.dz)/b.ll,0,1);return (x-b.x-t*b.dx)**2+(z-b.z-t*b.dz)**2<.09});
    }
    const group=cells.get(key(cell(x),cell(z)));
    if(group)for(const b of group){
      if(b.r2!==undefined)continue;
      if(b.ll){const t=clamp(((x-b.x)*b.dx+(z-b.z)*b.dz)/b.ll,0,1);if((x-b.x-t*b.dx)**2+(z-b.z-t*b.dz)**2<.09)return true}
      else if(b.rings&&b.name!==basilica&&polygon(x,z,b.rings))return true;
    }
    return false;
  }
  // A tree trunk hides a visitor just as well, but is no wall: see chase.mjs.
  // So does a tall shrub.
  function trunk(x,z,up=0){
    if(up>2.2&&post(x,z,.5))return true;
    if(up<.6&&land.leafy)for(const [u,v,r] of land.leafy)if((x-u)**2+(z-v)**2<r*r)return true;
    const group=cells.get(key(cell(x),cell(z)));
    return !!group?.some(b=>b.tall&&(x-b.x)**2+(z-b.z)**2<b.tall**2);
  }
  function safe(x,z){
    if(!Number.isFinite(x+z))return places[0].slice(1,3);
    x=limitX(x);z=limitZ(z);if(outside(x,z))x=lane.west;
    if(!blocked(x,z))return [x,z];
    if(memorialApproach(x,z)){
      const {footX,axisZ}=BASILICA.memorial;
      if(!blocked(footX+1.8,axisZ))return [footX+1.8,axisZ];
    }
    // From a roof land at its entrance, not in a service gap behind it.
    for(const b of land.blocks)if((b.name===main||b.name===basilica)&&polygon(x,z,b.rings)){
      [x,z]=b.name===main?[MAIN.axis,32]:[BASILICA.axis,76]; break;
    }
    // Search locally, including open lawn. Never teleport to a distant end
    // of a sidewalk segment. Prefer an area with room to turn and walk away.
    for(let r=0;r<=56;r+=.5){
      const n=Math.max(1,Math.ceil(r*6));
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n,u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
        if(!blocked(u,v)&&!blocked(u+.5,v)&&!blocked(u-.5,v)&&!blocked(u,v+.5)&&!blocked(u,v-.5))return [u,v];
      }
    }
    return places[0].slice(1,3);
  }
  // Slip around a round hedge, trunk or lamp instead of stopping against it.
  // Only the part of the step along the obstacle counts, so a square-on wall
  // still stops a visitor and nobody is carried sideways off a stair.
  function glance(p,dx,dz,free){
    if(landmarkBlocked(p.x+dx,p.z+dz)!==null||floor(p.x,p.z)>0)return false;
    for(const a of [.35,.7,1.05,1.3,1.5])for(const s of [-1,1]){
      const c=Math.cos(a),n=Math.sin(a)*s,k=Math.max(.25,c),u=(dx*c-dz*n)*k,v=(dx*n+dz*c)*k;
      if(free(p.x+u,p.z+v)){p.x+=u;p.z+=v;return true}
    }
    return false;
  }
  // The memorial ramp narrows toward the door. Walking up it into a rail slides
  // in toward the middle; it never carries anyone the other way, through a rail.
  function funnel(p,dx,free){
    const m=BASILICA.memorial,off=m.axisZ-p.z;
    if(dx>=0||p.x<m.stopX+.12||p.x>m.footX+.5||Math.abs(off)<.05||Math.abs(off)>2.4)return false;
    const z=p.z+Math.sign(off)*Math.min(Math.abs(off),-dx*.7);
    for(const k of [.7,.3,0])if(free(p.x+dx*k,z)){p.x+=dx*k;p.z=z;return true}
    return false;
  }
  // Small sweeps plus sliding along free axes. Never use a frame-size delta
  // as a penetration allowance. Test order is independent of the render rate.
  function move(p,dx,dz){
    const n=Math.ceil(Math.hypot(dx,dz)/.115);dx/=n||1;dz/=n||1;
    const free=(x,z)=>!blocked(x,z)&&Math.abs(floor(x,z)-floor(p.x,p.z))<.14;
    for(let i=0;i<n;i++){
      const x=p.x+dx,z=p.z+dz;
      if(free(x,z)){p.x=x;p.z=z}
      else if(!glance(p,dx,dz,free)){
        if(funnel(p,dx,free));
        else if(dx&&free(x,p.z))p.x=x;
        else if(dz&&free(p.x,z))p.z=z;
        else break;
      }
    }
    p.y=eye+floor(p.x,p.z);return p;
  }
  return {blocked,safe,move,walled,trunk};
}
// Where a numbered stop or link puts you.
export function standAt(i,portrait=false){
  const p=pose(i,portrait),d=aside[i];if(!d)return p;
  const x=p.x+Math.cos(p.yaw)*d,z=p.z+Math.sin(p.yaw)*d;return {...p,x,z,y:eye+floor(x,z)};
}
export function pose(i,portrait=false){
  const [,x,z,u,h,v,alt]=portrait&&upright[i]||places[i],y=alt||eye+floor(x,z);
  return {x,y,z,yaw:Math.atan2(u-x,z-v),pitch:Math.atan2(h-y,Math.hypot(x-u,z-v)),flying:!!alt};
}
// Rise over the quad with the landmarks ahead, not over a roof facing away.
export function rise(p){
  const crowded=p.z<75||p.x<-31;
  const x=crowded?clamp(p.x*.3+8,-20,35):p.x,z=crowded?p.z+95:p.z;
  const q={x,z,y:Math.max(crowded?64:51,flyMin(x,z)),yaw:p.yaw,pitch:-.5,flying:true};
  // Facing the Main Building, keep the statue on the Dome inside the frame.
  if(Math.cos(p.yaw-Math.atan2(MAIN.dome[0]-x,z-MAIN.dome[1]))>.75)q.pitch=-.185;
  if(crowded){q.yaw=Math.atan2(MAIN.dome[0]-x,z-MAIN.dome[1]);q.pitch=-.27}
  return q;
}
// Face the wanted landmark if the way is open, otherwise the most open side.
export function openHeading(nav,x,z,wanted){
  const room=a=>{let r=.5;while(r<42&&!nav.blocked(x+Math.sin(a)*r,z-Math.cos(a)*r))r+=.5;return r};
  if(room(wanted)>=14)return wanted;
  let best=wanted,score=-Infinity;
  for(let i=0;i<24;i++){const a=wanted+i*Math.PI/12,r=room(a),s=r+12*Math.cos(a-wanted)-(r<9?60-6*r:0);if(s>score){score=s;best=a}}
  return best;
}
export function landAt(p,nav,x,z){
  [p.x,p.z]=nav.safe(x,z);p.y=eye+floor(p.x,p.z);p.flying=false;
}
// Speeds in m/s on foot and in the air. The on-screen pace is exactly 1x or 2x.
// Shift is a held extra on either pace, capped so collisions stay comfortable.
export const speed={walk:3.2,fly:17,shift:2.35,most:3.5};
export const paceFactor=(pace=1,fast=false)=>Math.min(speed.most,pace*(fast?speed.shift:1));
// Ease the controls, not the camera: about a tenth of a second to start or stop.
// Returns the exact average over dt, so every frame rate covers the same ground.
export function glide(state,input,dt,ease=true){
  const out={};
  for(const k of ['forward','side','turn','look','lift']){
    const goal=input[k]||0,from=state[k]||0;
    if(!ease||dt<=0){state[k]=out[k]=goal;continue}
    const tau=goal===0?.075:k==='turn'||k==='look'?.06:.11,decay=Math.exp(-dt/tau);
    let end=goal+(from-goal)*decay;if(Math.abs(end-goal)<.004)end=goal;
    out[k]=goal+(from-goal)*(1-decay)*tau/dt;state[k]=end;
  }
  return out;
}
export function advance(p,nav,input,dt){
  const {forward=0,side=0,turn=0,look=0,lift=0,fast=false,pace=1}=input;
  const da=turn*1.52*dt,heading=p.yaw+da/2;
  p.yaw+=da;p.pitch=clamp(p.pitch+look*1.23*dt,-1.49,1.49);
  const d=(p.flying?speed.fly:speed.walk)*paceFactor(pace,fast)*dt/Math.max(1,Math.hypot(forward,side));
  const dx=(forward*Math.sin(heading)+side*Math.cos(heading))*d;
  const dz=(-forward*Math.cos(heading)+side*Math.sin(heading))*d;
  if(p.flying){
    p.x=limitX(p.x+dx);p.z=limitZ(p.z+dz);
    p.y=clamp(p.y+lift*d,flyMin(p.x,p.z),180);
  }else if(dx||dz)nav.move(p,dx,dz);
  return p;
}
// One invertible, north-up transform shared by marker drawing and picking.
export const mapPoint=(x,z)=>[301+2*(x+4.5),350+2*(z-115.5)];
export const worldPoint=(u,v)=>[(u-301)/2-4.5,(v-350)/2+115.5];

export function placeLabel(p){
  // Between buildings, name the one in front of the visitor.
  const facing=(x,z)=>Number.isFinite(p.yaw)?Math.cos(p.yaw-Math.atan2(x-p.x,p.z-z)):0;
  if(p.flying)return [places[4],tall].some(v=>Math.hypot(p.x-v[1],p.z-v[2])<14)?'Dome & Basilica':'God Quad';
  if(memorialApproach(p.x,p.z))return 'War Memorial';
  if(Math.hypot(p.x-5.85,p.z-122.2)<29&&p.z>117)return 'Sacred Heart';
  if(p.x<-110&&p.z>-25&&p.z<-4)return 'The Grotto';
  if(p.x<-93&&p.z<20)return 'Path to the Grotto';
  if(p.x< -31&&p.z<133)return p.z<75&&facing(2,-5)>.85&&facing(-61.7,45)<.3?'Main Building':'Basilica';
  if(p.z<65&&p.x< -6&&facing(-55,42)>.8&&facing(2,-5)<.7)return 'Basilica';
  if(p.z<65&&p.x>=-31&&p.x<44)return p.z<32&&Math.abs(p.x-2)<12?'Main steps':'Main Building';
  return 'God Quad';
}
