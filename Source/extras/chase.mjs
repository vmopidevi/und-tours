// The camera behind a rider or walker. Pure arithmetic on numbers and a camera.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),near=a=>Math.atan2(Math.sin(a),Math.cos(a));
// back, up: where the camera sits, always straight behind. It stands above head
// height, so the way ahead is open over the visitor's head, not beside it.
// rise: how far it looks up, to keep the Dome in the picture.
// lag: how far it trails a turn, in seconds. kick: extra view angle at speed.
const rigs={
  scooter:{back:5.6,up:2.2,rise:.03,lag:.20,kick:9,top:8.6,tilt:.2},
  cart:{back:7,up:2.4,rise:.05,lag:.38,kick:5,top:7.4,tilt:.10},
  walk:{back:6,up:2.15,rise:-.035,far:1.5,nod:.9,lag:.0,kick:0,top:7,tilt:0}
};
// On an upright phone the map, stick and buttons fill the lower third. Stand
// further back and look a little lower, so the visitor is clear of the buttons
// below and stands between the map and the edge. A shorter screen looks lower.
const upright={walk:{back:7.4,up:2.15,rise:-.025,far:2.1,nod:.72},scooter:{back:6.6,up:2.3,rise:.03},cart:{back:8.3,up:2.6}};
const rigFor=(id,aspect)=>aspect<.8?{...rigs[id],...upright[id],rise:(upright[id].rise??rigs[id].rise)-(id==='walk'?clamp(aspect-.47,0,.12)*.85:0)}:rigs[id];
// Looking up at a tower, step back (far) and tilt a little less (nod) so that
// the visitor stays in the picture. world.mjs widens the lens to match.
export const lookUp=pitch=>clamp(pitch/.4,0,1);
const aim=1.3; // The height a swing of the camera turns about.
export function chase({nav,floor,calm,edge=()=>null}){
  const look={yaw:0,pitch:0,idle:9},s={yaw:0,x:0,z:0,y:0,back:3,fov:0,roll:0,shake:0,mirror:0,turn:0,side:-.42,t:0,out:1,away:9};
  let panel=null,mirrored=false,fresh=false,own=false;
  function reset(ride,p){
    // A ride pulls away from you. On foot the picture is simply there.
    look.yaw=look.pitch=0;look.idle=9;s.yaw=ride?ride.yaw:p.yaw;s.back=ride?1:99;if(ride){own=false;s.out=1}s.fov=s.roll=s.shake=0;s.y=ride?ride.y:floor(p.x,p.z);
  }
  // Right and up are positive, whatever moved it: a key or the pointer.
  function turn(yaw,pitch){look.yaw=near(look.yaw+yaw);look.pitch=clamp(look.pitch+pitch,-.75,.42);look.idle=0;s.turn+=yaw}
  // Longest clear boom from the subject outward, tested against walls only.
  function clear(x,z,dx,dz,want,step=.12){
    // On a stair or porch the risers underfoot are walls only to people below.
    const up=floor(x,z);
    for(let d=.35;d<=want;d+=step)if(nav.walled(x+dx*d,z+dz*d,up>.2?Math.max(up,floor(x+dx*d,z+dz*d)):0))return Math.max(.55,d-.3);
    return want;
  }
  // Look a little to either side as well, so that turning toward a corner
  // draws the camera in over several frames instead of all at once.
  function beside(x,z,dx,dz,want,best){
    for(const a of [.04,.08,.13,.2,.3,.4,.5])for(const s of [-1,1]){
      const more=a*9;if(more>=best-.55)continue;
      const c=Math.cos(a),n=Math.sin(a)*s;best=Math.min(best,clear(x,z,dx*c-dz*n,dx*n+dz*c,best-more,.2)+more);
    }
    return best;
  }
  // Nearest trunk standing between the visitor and the camera.
  function hidden(x,z,dx,dz,want){
    if(nav.trunk)for(let d=.6,up=floor(x,z);d<=want+.3;d+=.15)if(nav.trunk(x+dx*d,z+dz*d,up))return Math.min(want,Math.max(.55,d-.5));
    return want;
  }
  // Beside a wall there is no room in front: look from the nearest open side.
  function openSide(x,z,yaw,want){
    let best=-.42,most=0;
    for(const a of [-.42,.42,-.9,.9,-1.4,1.4,-2,2,-2.6,2.6]){
      const b=yaw+Math.PI+a,dx=-Math.sin(b),dz=Math.cos(b);let room=clear(x,z,dx,dz,want);
      // A hedge in between hides the outfit: use that side only if nothing is better.
      if(nav.blocked)for(let d=1.1;d<want-.3;d+=.3)if(nav.blocked(x+dx*d,z+dz*d)){room*=.6;break}
      if(room>=want)return a;if(room>most+.2){most=room;best=a}
    }
    return best;
  }
  // With their back to a wall there is no room for a camera behind the visitor.
  // Find the nearest spot, a step or two ahead, where there is; null if this
  // one will do. The line is the camera's own, straight back.
  function roomier(p,aspect){
    const b=p.yaw,dx=-Math.sin(b),dz=Math.cos(b),need=aspect<.8?2.7:2.3;
    const room=(x,z)=>Math.min(beside(x,z,dx,dz,need,clear(x,z,dx,dz,need,.1)),...[-.1,0,.1].map(a=>hidden(x,z,dx*Math.cos(a)-dz*Math.sin(a),dz*Math.cos(a)+dx*Math.sin(a),need)));
    let most=room(p.x,p.z)+.3,best=null;if(most>=need)return null;
    for(const a of [0,.4,-.4,.8,-.8,1.2,-1.2,1.57,-1.57,2,-2]){
      const ux=Math.sin(p.yaw+a),uz=-Math.cos(p.yaw+a);
      for(let d=.2;d<=(best?.far??3.4);d+=.2){
        const x=p.x+ux*d,z=p.z+uz*d;if(nav.blocked(x,z)||Math.abs(floor(x,z)-floor(x-ux*.2,z-uz*.2))>.3)break;
        const r=room(x,z);if(r>=need){if(!best?.far||d<best.far-.1)best={x,z,far:d};break}
        if(!best?.far&&r>most+.2){most=r;best={x,z}}
      }
    }
    return best;
  }
  function view(cam,ride,p,stride,dt){
    const rig=rigFor(ride?.id??'walk',cam.aspect),ease=k=>1-Math.exp(-dt*k);s.t+=dt;look.idle+=dt;
    const v=ride?ride.v:0,x=ride?ride.x:p.x,z=ride?ride.z:p.z,ground=ride?ride.y:p.y-1.68;
    s.mirror+=((mirrored?1:0)-s.mirror)*ease(6);
    let yaw,pitch;
    if(ride){
      // After a look around, ease back behind the ride once it is moving.
      if(look.idle>1.1&&Math.abs(v)>.8){const k=ease(1.7*clamp((look.idle-1.1)*2,0,1));look.yaw-=look.yaw*k;look.pitch-=look.pitch*k}
      s.yaw+=near(ride.yaw-s.yaw)*(rig.lag?ease(1/rig.lag):1);yaw=s.yaw+look.yaw;pitch=look.pitch;
    }else{yaw=p.yaw;pitch=clamp(p.pitch,-1.1,1)}
    if(fresh){fresh=false;s.side=openSide(x,z,ride?ride.yaw:stride.yaw,(ride?.id==='cart'?5:3.5)*(cam.aspect<.8?1.2:1)+.6)}
    if(s.mirror>.001){
      const front=(ride?ride.yaw:stride.yaw)+Math.PI+s.side+s.turn;
      yaw+=near(front-yaw)*s.mirror;pitch=pitch*(1-s.mirror)-.02*s.mirror;
    }
    // On a phone the panel covers the lower half, so the whole outfit has to fit above it.
    const tall=cam.aspect<.8,m=s.mirror,o=1-m,full=(rig.back+(ride?Math.abs(v)*.07:rig.far*lookUp(pitch)))*o+(ride?.id==='cart'?5:3.5)*(tall?1.28:1)*m,flat=full*Math.cos(pitch);
    // Only the panel's front view stands aside, to make room for the panel.
    // On a short, wide phone the panel starts near the middle: stand clear of it.
    if(m>.001)panel=edge()??panel;
    const body=ride?.id==='cart'?1:.55,clearOf=panel===null?0:body-panel*(ride?.id==='cart'?5:3.5)*Math.tan(cam.fov*Math.PI/360)*cam.aspect;
    const side=(cam.aspect>1.2?Math.max(.62,clearOf):0)*m,sx=Math.cos(yaw),sz=Math.sin(yaw);
    let dx=-Math.sin(yaw)*flat+sx*side,dz=Math.cos(yaw)*flat+sz*side;const long=Math.hypot(dx,dz)||1;dx/=long;dz/=long;
    const free=clear(x,z,dx,dz,long+.2)-.2,soon=beside(x,z,dx,dz,long+.2,free+.2)-.2;
    // Come in at once so a wall never cuts through, go back out gently.
    // A trunk is passed in a moment, so slide in front of it instead of jumping.
    const open=Math.min(soon,hidden(x,z,dx,dz,long));
    s.back=Math.min(s.back,free,Math.max(soon,s.back-26*dt));s.back+=(open-s.back)*ease(open<s.back?9:4);
    s.y+=(ground-s.y)*ease(12);
    const reach=Math.min(s.back,long),cx=x+dx*reach,cz=z+dz*reach;
    let cy=s.y+aim+((rig.up-aim)*o-.12*m)*reach/long-Math.sin(ride||pitch<0?pitch:pitch*.2)*full*reach/long;
    // Squeezed up close, look over the head or the roof, never through the shirt.
    const [far,close,over]=ride?.id==='cart'?[3.6,2.3,2.75]:[1.9,.95,ride?2.5:2.3],t=clamp((far-reach)/(far-close),0,1);
    cy+=Math.max(0,s.y+over-cy)*t*t*(3-2*t)*o;
    cy=Math.max(cy,floor(cx,cz)+.32);
    if(ride&&!calm.matches){
      s.shake+=(Math.max(ride.hit,ride.bump*.16*Math.min(1,Math.abs(v)/5))-s.shake)*ease(14);
      cy+=Math.sin(s.t*47)*.012*s.shake+Math.sin(s.t*31+1)*.010*s.shake;
      s.roll+=((ride.id==='scooter'?ride.lean:-ride.roll)*rig.tilt-s.roll)*ease(7);
    }else s.roll=0;
    s.away=Math.hypot(cx-x,cy-s.y-1.6,cz-z);
    cam.position.set(cx,cy,cz);
    const tilt=clamp((rig.rise+pitch*(ride?.92:pitch>0?rig.nod:1))*o-(tall?.36:.09)*m,-1.2,1.2);
    cam.rotation.set(tilt,-yaw,-s.roll,'YXZ');
    // Between the visitor's own eyes and the camera behind them.
    const goal=own&&!mirrored?0:1;s.out=calm.matches?goal:clamp(s.out+Math.sign(goal-s.out)*Math.min(Math.abs(goal-s.out),dt/.9),0,1);
    if(s.out<1){
      const e=s.out*s.out*(3-2*s.out);
      cam.position.set(p.x+(cx-p.x)*e,p.y+(cy-p.y)*e,p.z+(cz-p.z)*e);
      cam.rotation.set(p.pitch+(tilt-p.pitch)*e,-p.yaw-near(yaw-p.yaw)*e,-s.roll*e,'YXZ');s.away*=e;
    }
    const want=ride&&!calm.matches?rig.kick*clamp(Math.abs(v)/rig.top,0,1)**2:0;s.fov+=(want-s.fov)*ease(3);
    return s.fov;
  }
  // Look through the visitor's eyes (on) or step back out. `now` skips the move.
  function eyes(on,now){own=on;if(now)s.out=on?0:1}
  // The panel closed on someone in first person: nothing is left to ease.
  function rest(){mirrored=fresh=false;s.mirror=0;s.out=own?0:1}
  return {rest,look,lookUp,roomier,reset,turn,view,eyes,get out(){return s.out},get away(){return s.away},mirror(on){if(on){if(!mirrored)s.turn=0;fresh=!mirrored}mirrored=on},get busy(){return Math.abs(s.mirror-(mirrored?1:0))>.004||s.out!==(own&&!mirrored?0:1)}};
}
