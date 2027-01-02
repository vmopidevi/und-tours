import {MAIN,BASILICA,landmarkSurface as floor} from '../landmark-plan.mjs';
import {stairAt} from '../terrain.mjs';

// Origin halfway between axles. Probes are [right, forward] in metres.
// The walker's .42 m circles cover the corners as well as the sides.
// Dimensions and handling are estimates. Rates in SI, angles in radians.
const scooter={
  length:1.22,width:.56,wheelbase:.95,wheelRadius:.125,
  probes:[[0,.33],[0,-.33],[0,0]],
  top:7.2,boost:8.6,reverse:1.25,pull:4.9,brake:7.8,coast:.86,grass:.73,
  lock:.98,steerTime:.078,spring:16,damping:.64
};
const cart={
  length:2.78,width:1.2,wheelbase:1.68,wheelRadius:.23,
  probes:[[0,1.17],[0,-1.17],[0,0]],top:6.2,boost:7.4,reverse:2.2,pull:2.65,brake:5,coast:.42,grass:.89,
  // Rear axle describes a 3 m circle. Softer, underdamped suspension.
  lock:Math.atan(1.68/3),steerTime:.21,spring:10,damping:.51
};
for(const f of [1.09,-1.09,.545,-.545,0])for(const u of [-.316,.316])cart.probes.push([u,f]);
export const rides={scooter,cart};

const m=BASILICA.memorial,steps=BASILICA.steps,stair=MAIN.stair,porch=MAIN.porch;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// Stair treads are walkable in nav. Expand their plan by one probe radius,
// including the bowed bottom riser and the cart's exclusion from the ramp.
function raised(s,x,z){
  if(stairAt(x,z,.42))return true; // no ride takes the steps to the Grotto
  if(z<stair.z1+.42&&z>porch.z0-.62&&x>porch.x0-.42&&x<porch.x1+.42)
    return z<porch.z1+.42||(x>stair.x0-.44&&x<stair.x1+.44);
  if(z<steps.z1+.42&&z>68.4-.42&&x>steps.x0-.42&&x<steps.x1+.42){
    const u=Math.max(0,Math.abs(x-BASILICA.axis)-.42)/((steps.x1-steps.x0)/2);
    return z<steps.z1+.42-steps.bow*u*u;
  }
  return s===cart&&x<m.footX+.42&&x>m.doorX-.52&&Math.abs(z-m.axisZ)<m.endHalfWidth+m.curb+.42;
}
function solid(s,nav,x,z){
  return raised(s,x,z)||nav.blocked(x,z);
}
// Return the first obstructed probe so the contact solver can sample the
// surface there without repeating a sweep or constructing contact objects.
function obstruction(s,nav,x,z,sn,cs){
  const p=s.probes;
  for(let i=0;i<p.length;i++){
    const u=p[i][0],f=p[i][1];
    if(solid(s,nav,x+cs*u+sn*f,z+sn*u-cs*f))return i;
  }
  return -1;
}
export function fits(id,nav,x,z,yaw){
  return obstruction(rides[id],nav,x,z,Math.sin(yaw),Math.cos(yaw))<0;
}

// Trace a walker-width corridor from the current pose. Never use nav.safe:
// it may relocate someone to the other side of the building.
function corridor(nav,x,z,dx,dz){
  const n=Math.ceil(Math.hypot(dx,dz)/.11);
  let h=floor(x,z);
  for(let i=1;i<=n;i++){
    const u=x+dx*i/n,v=z+dz*i/n,y=floor(u,v);
    if(nav.blocked(u,v)||Math.abs(y-h)>=.14)return false;
    h=y;
  }
  return true;
}
function departure(s,nav,x,z,yaw){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  if(obstruction(s,nav,x,z,sn,cs)>=0)return false;
  for(let i=1;i<=5;i++)if(obstruction(s,nav,x+sn*i*.15,z-cs*i*.15,sn,cs)>=0)return false;
  return true;
}
export function mount(id,nav,{x,z,yaw}){
  const s=rides[id];
  if(nav.blocked(x,z)||raised(s,x,z)&&(floor(x,z)>0||stairAt(x,z)))return null;
  // Score changes of heading as distance travelled by the nose. Give an
  // exact fit first refusal, including at a dead end with a clear reverse.
  if(departure(s,nav,x,z,yaw)||departure(s,nav,x,z,yaw+Math.PI))return {x,z,yaw};
  let best=null,cost=Infinity;
  for(let ring=0;ring<=6&&ring*.32<cost;ring++){
    const d=ring*.32,n=Math.max(1,ring*6);
    for(let i=0;i<n;i++){
      const a=yaw+i*2*Math.PI/n,dx=d*Math.sin(a),dz=-d*Math.cos(a);
      if(ring&&!corridor(nav,x,z,dx,dz))continue;
      for(let k=0;k<=24;k++){
        const turn=Math.ceil(k/2)*Math.PI/12,score=d+turn*s.length*.5;
        if(score>=cost)break;
        const heading=yaw+(k%2?turn:-turn);
        if(departure(s,nav,x+dx,z+dz,heading)){
          best={x:x+dx,z:z+dz,yaw:heading};cost=score;break;
        }
      }
    }
  }
  return best;
}
export function dismount(r,nav){
  const {x,z,yaw}=r,s=rides[r.id],sn=Math.sin(yaw),cs=Math.cos(yaw);
  for(let i=0;i<4;i++){
    const u=i<2?(i?1:-1)*(s.width*.5+.5):0,f=i>=2?(i===2?-1:1)*(s.length*.5+.5):0;
    const dx=cs*u+sn*f,dz=sn*u-cs*f;
    if(corridor(nav,x,z,dx,dz))return {x:x+dx,z:z+dz,yaw};
  }
  // In a tight gap the ride disappears. Its centre is a tested probe.
  return {x,z,yaw};
}

// Keep integrator history off the public pose. Fractional display frames
// are predicted from the last complete tick and never compound rounding.
const motion=new WeakMap(),tick=1/60;
function copy(to,from){
  to.x=from.x;to.z=from.z;to.y=from.y;to.yaw=from.yaw;to.v=from.v;
  to.steer=from.steer;to.lean=from.lean;to.pitch=from.pitch;to.roll=from.roll;
  to.spin=from.spin;to.hit=from.hit;to.bump=from.bump;to.slip=from.slip;
}
export function newRide(id,{x,z,yaw}){
  const r={id,x,z,y:floor(x,z),yaw,v:0,steer:0,lean:0,pitch:0,roll:0,spin:0,hit:0,bump:0,slip:0};
  motion.set(r,{time:0,base:{...r},lean:0,pitch:0,roll:0,held:0});
  return r;
}

// nav has no edge tag. An open-ended strip of blocked terrain across the
// travel axis and extending well beyond it distinguishes the map limit from
// individual props. This affects braking only. All poses still need to fit.
function fringe(nav,x,z,dx,dz){
  if(!nav.safe||!nav.blocked(x,z))return false;
  return nav.blocked(x+dz*6,z-dx*6)&&nav.blocked(x-dz*6,z+dx*6)&&
    nav.blocked(x+dx*14,z+dz*14)&&nav.blocked(x+dz*32,z-dx*32)&&
    nav.blocked(x-dz*32,z+dx*32)&&nav.blocked(x+dx*42,z+dz*42);
}
function edgeLimit(nav,s,r,sn,cs){
  const dir=Math.sign(r.v),ux=dir*sn,uz=-dir*cs;
  let limit=Infinity;
  for(let axis=0;axis<2;axis++){
    const speed=Math.abs(axis?uz:ux);
    if(speed<.08)continue;
    const dx=axis?0:Math.sign(ux),dz=axis?Math.sign(uz):0;
    const reach=s===cart?1.09:.33;
    const end=Math.max(speed*reach+(s===cart?.316:0)*Math.abs(axis?ux:uz),speed*s.probes[0][1]);
    const x=r.x+dx*end,z=r.z+dz*end;
    let lo=0,hi=3.5*speed;
    if(!fringe(nav,x+hi*dx,z+hi*dz,dx,dz))continue;
    for(let i=0;i<6;i++){
      const t=(lo+hi)/2;
      if(nav.blocked(x+t*dx,z+t*dz))hi=t;else lo=t;
    }
    limit=Math.min(limit,2.55*lo/speed);
  }
  return limit;
}

const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
function move(r,s,nav,ds,da){
  const a=r.yaw,b=a+da,sn=Math.sin(b),cs=Math.cos(b);
  const half=s.wheelbase*.5,mid=a+da*.5-r.slip;
  // Advance the rear axle, then swing the centre about it. Positive slip
  // lets the rear drift left in a right-hand turn.
  const dx=ds*Math.sin(mid)+half*(sn-Math.sin(a)),dz=-ds*Math.cos(mid)-half*(cs-Math.cos(a));
  const i=obstruction(s,nav,r.x+dx,r.z+dz,sn,cs);
  if(i<0){r.x+=dx;r.z+=dz;r.yaw=b;return true}
  const p=s.probes[i],px=r.x+dx+cs*p[0]+sn*p[1],pz=r.z+dz+sn*p[0]-cs*p[1];
  // Estimate the outward normal using the open arc around the contact.
  let nx=0,nz=0;
  for(let j=0;j<directions.length;j++){
    const u=directions[j][0],v=directions[j][1];
    if(!solid(s,nav,px+.28*u,pz+.28*v)){nx+=u;nz+=v}
  }
  const length=Math.hypot(nx,nz);
  if(length>0){
    nx/=length;nz/=length;
    // Project the displacement of the touching corner, including rotation.
    // Give the corner a little clearance so shallow contacts separate.
    const dot=nx*(px-r.x-Math.cos(a)*p[0]-Math.sin(a)*p[1])+
      nz*(pz-r.z-Math.sin(a)*p[0]+Math.cos(a)*p[1]);
    const side=dx*nz-dz*nx;
    if(Math.abs(side)>.17*Math.abs(ds)||Math.abs(da)>.05*Math.abs(ds)){
      const push=Math.max(0,-dot)+.12*Math.abs(ds);
      const x=r.x+dx+push*nx,z=r.z+dz+push*nz;
      if(obstruction(s,nav,x,z,sn,cs)<0){
        r.x=x;r.z=z;r.yaw=b;r.v*=.96;return true;
      }
      // At a second contact, drop rotation before dropping translation.
      if(Math.abs(side)>.17*Math.abs(ds)){
        const x=r.x+side*nz+nx*.12*Math.abs(ds),z=r.z-side*nx+nz*.12*Math.abs(ds);
        if(fits(r.id,nav,x,z,a)){r.x=x;r.z=z;r.v*=.95;return true}
      }
    }
  }
  // A nearly square clip of a round object can catch between probes.
  // Feel for the open side of the post. Trade forward travel for a short
  // sideways step, yielding a little if a second probe touches the curve.
  const rightX=Math.cos(a),rightZ=Math.sin(a);
  const left=!solid(s,nav,px-.61*rightX,pz-.61*rightZ);
  const right=!solid(s,nav,px+.61*rightX,pz+.61*rightZ);
  if(left||right){
    const sign=left&&right?(p[0]? -Math.sign(p[0]):Math.sign(nx*rightX+nz*rightZ)||1):right?1:-1;
    const slide=sign*.61*Math.abs(ds);
    for(let yieldBy=0;yieldBy<=.4;yieldBy+=.2){
      const x=r.x+slide*rightX-yieldBy*ds*rightZ,z=r.z+slide*rightZ+yieldBy*ds*rightX;
      if(fits(r.id,nav,x,z,a)){r.x=x;r.z=z;r.v*=.96;return true}
    }
  }
  const x=r.x+ds*Math.sin(a),z=r.z-ds*Math.cos(a);
  if(da&&fits(r.id,nav,x,z,a)){r.x=x;r.z=z;r.v*=.98;return true}
  return false;
}

function step(r,h,nav,input,dt,onPath,save){
  const s=rides[r.id],light=s===scooter,throttle=input.throttle||0,steer=input.steer||0;
  const before=r.v,speed=Math.abs(before),grass=r.y<=0&&onPath&&!onPath(r.x,r.z);
  const cap=(throttle<0?s.reverse:input.boost?s.boost:s.top)*(grass?s.grass:1);
  const target=input.brake?0:throttle*cap;
  const stopping=input.brake||target*before<0;
  const rate=stopping?s.brake:!target?s.coast*(grass?1.8:1):
    Math.abs(target)<speed?3.6:throttle<0?(light?9:1.59):s.pull;
  r.v+=clamp(target-before,-rate*dt,rate*dt);
  // Limit the scooter's yaw rate at speed. The cart always has the same rack.
  const lock=light?Math.min(s.lock,Math.atan(1.58/Math.max(.01,speed-.42))):s.lock;
  r.steer+=(steer*lock-r.steer)*(1-Math.exp(-dt/s.steerTime));
  const slip=!light&&input.boost&&r.v>5?clamp((r.v-5)/2,0,1)*Math.pow(r.steer/s.lock,5)*.14:0;
  r.slip+=(slip-r.slip)*(1-Math.exp(-dt/(slip?.18:.29)));
  r.hit*=Math.exp(-dt*5);
  r.bump+=((grass?Math.min(1,speed/4)*(light?1:.32):0)-r.bump)*(1-Math.exp(-dt*9));

  let held=h.held;
  if(held&&(held!==Math.sign(target)||Math.abs(steer-r.steer/lock)>.08))held=0;
  if(held)r.v=0;
  if(r.v){
    const limit=edgeLimit(nav,s,r,Math.sin(r.yaw),Math.cos(r.yaw));
    r.v=clamp(r.v,-limit,limit);
  }
  const dist=r.v*dt,angle=dist*Math.tan(r.steer)/s.wheelbase;
  // Bound travel of the furthest probe, not just travel of the origin.
  const n=Math.ceil((Math.abs(dist)+Math.abs(angle)*(light?.81:1.98))/.15);
  for(let i=0;i<n;i++){
    if(!move(r,s,nav,dist/n,angle/n)){
      r.hit=Math.max(r.hit,Math.min(1,Math.abs(r.v)/5));
      if(Math.abs(r.v)>.55)r.v*=-.115;
      else {held=Math.sign(r.v);r.v=0}
      break;
    }
    r.spin+=dist/n/s.wheelRadius;
  }
  r.y=floor(r.x,r.z);
  const lateral=r.v*r.v*Math.tan(r.steer)/s.wheelbase;
  const accel=clamp((r.v-before)/dt,-s.brake,s.brake);
  // Positive lean/roll dips right. Positive pitch lifts the nose.
  const lean=light?.416*Math.tanh(lateral/5):0;
  const roll=light?0:-.085*Math.tanh(lateral/8);
  let pitch=accel*(light?.017:.012);
  if(r.y<0||light&&r.x>m.wallX&&r.x<m.footX+1&&Math.abs(r.z-m.axisZ)<3){
    const dx=Math.sin(r.yaw)*.5*s.wheelbase,dz=-Math.cos(r.yaw)*.5*s.wheelbase;
    pitch+=Math.atan((floor(r.x+dx,r.z+dz)-floor(r.x-dx,r.z-dz))/s.wheelbase);
  }
  const k=s.spring*s.spring*dt,c=1-2*s.damping*s.spring*dt;
  const dl=c*h.lean+k*(lean-r.lean),dp=c*h.pitch+k*(pitch-r.pitch),dr=c*h.roll+k*(roll-r.roll);
  r.lean+=dl*dt;r.pitch+=dp*dt;r.roll+=dr*dt;
  if(save){h.lean=dl;h.pitch=dp;h.roll=dr;h.held=held}
}

export function drive(r,nav,input,dt,onPath){
  if(!(dt>0&&Number.isFinite(dt)))return r;
  const h=motion.get(r);
  if(h.time){copy(r,h.base);dt+=h.time}
  while(dt>=tick-1e-10){step(r,h,nav,input,tick,onPath,true);dt-=tick}
  h.time=dt>1e-10?dt:0;
  if(h.time){copy(h.base,r);step(r,h,nav,input,h.time,onPath,false)}
  return r;
}
