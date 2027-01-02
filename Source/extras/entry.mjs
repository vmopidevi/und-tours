// Everything that loads only when someone picks a ride or the character.
import {drive,newRide,mount,dismount} from '../rides/drive.mjs';
import {scooter} from '../rides/scooter.mjs';
import {cart} from '../rides/cart.mjs';
import {visitor} from '../people/visitor.mjs';
import {groundShadow} from './shadow.mjs';
import {setPose} from './pose.mjs';
import {chase} from './chase.mjs';
import {wardrobe} from './wardrobe.mjs';
// The body itself needs nothing from the campus, so it can load during the
// launch screen. `open` then puts it in the scene.
export const arrive=(T,renderer)=>visitor(T,{canvas:(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),maxAnisotropy:renderer.capabilities.getMaxAnisotropy()});
export async function open({T,scene,cam,renderer,nav,floor,onPath,calm,panel,changed,closed,arriving}){
  const makers={scooter,cart},built={};
  const me=await (arriving??arrive(T,renderer)),stage=new T.Group();stage.name='Visitor';scene.add(stage);stage.add(me.root);me.root.visible=false;
  // Where the character panel begins, from -1 at the left of the screen to 1.
  const edge=()=>{const b=panel.getBoundingClientRect?.();return b?.width&&b.left>innerWidth*.2?b.left/innerWidth*2-1:null};
  const shadow=groundShadow(T,renderer,scene,floor),lens=chase({nav,floor,calm,edge});
  let ride=null,model=null,walking=false,leaving=false,light=0,since=0,outline=false,stride={x:0,z:0,yaw:0,v:0,turn:0},closet=false;
  // Where to step to when the visitor stops with no room behind them.
  let rest=0,goal,faced=0;
  function build(id){
    if(built[id])return built[id];
    const m=makers[id](T);m.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true});m.root.visible=false;stage.add(m.root);m.lights?.(light===2);
    setPose.prepare(T,m);
    return built[id]=m;
  }
  function show(){
    for(const [id,m] of Object.entries(built))m.root.visible=ride?.id===id;
    // Never draw the inside of the visitor's own head.
    me.root.visible=!!ride||closet||walking&&lens.away>.85;
    if(!ride)me.root.position.y=0;
    shadow.visible(!!ride||closet||walking);
  }
  const place=(p)=>{p.x=ride.x;p.z=ride.z;p.y=1.68+ride.y;p.yaw=ride.yaw};
  // A cart fills most of a path: set it down in the middle, not against a bed.
  function centred({x,z,yaw}){
    const c=Math.cos(yaw),n=Math.sin(yaw),at=(s,f)=>onPath(x+c*s+n*f,z+n*s-c*f);
    if(!at(0,0))return null;
    let l=0,r=0;while(l<3&&at(-l-.1,0))l+=.1;while(r<3&&at(r+.1,0))r+=.1;
    // An open plaza has no middle worth moving to.
    if(l>=3||r>=3)return null;
    const s=(r-l)/2;return {x:x+c*s,z:z+n*s,yaw};
  }
  // Look for room a little further out when the visitor stands somewhere tight.
  function room(id,p){
    const middle=id==='cart'&&centred(p),here=middle&&!nav.walled(middle.x,middle.z)&&mount(id,nav,middle)||mount(id,nav,p);if(here)return here;
    for(let r=2;r<=26;r+=2)for(let i=0;i<12;i++){
      const a=p.yaw+i*Math.PI/6,x=p.x+Math.sin(a)*r,z=p.z-Math.cos(a)*r;
      if(nav.blocked(x,z)||floor(x,z)>0)continue;
      const spot=mount(id,nav,{x,z,yaw:p.yaw});if(spot)return spot;
    }
    return null;
  }
  // Compile and upload before the first appearance, so it costs no hitch.
  async function warm(){
    try{
      const kept=me.root.visible;me.root.visible=true;
      await renderer.compileAsync(stage,cam,scene);me.root.visible=kept;
      stage.traverse(o=>{const m=o.material;if(o.visible&&m)for(const k of ['map','normalMap','aoMap'])if(m[k]?.image)renderer.initTexture(m[k])});
    }catch{/* It will compile when first drawn instead. */}
  }
  const closetPanel=wardrobe(panel,me,{changed(){since=0;changed()},closed});
  return {
    wardrobe:closetPanel,warm,
    get riding(){return ride?.id??null},
    get visible(){return !!ride||walking||closet},
    get speed(){return ride?Math.abs(ride.v):0},
    get state(){return ride},
    me,lens,
    enter(id,p){
      const spot=room(id,p);if(!spot)return false;
      model=build(id);ride=newRide(id,spot);place(p);lens.reset(ride,p);since=0;me.pose(id,model);show();this.settle();return true;
    },
    leave(p){
      if(!ride)return;
      const out=dismount(ride,nav);Object.assign(p,{x:out.x,z:out.z,y:1.68+floor(out.x,out.z),yaw:ride.yaw+lens.look.yaw,pitch:.06});
      // Parked nose to a wall, step off facing the open instead of the bricks.
      const ahead=a=>{let d=.4;while(d<3&&!nav.blocked(p.x+Math.sin(p.yaw+a)*d,p.z-Math.cos(p.yaw+a)*d))d+=.2;return d};
      if(ahead(0)<1.8){let best=0,most=ahead(0);for(const a of [.8,-.8,1.57,-1.57,2.4,-2.4,Math.PI]){const d=ahead(a);if(d>most+.3){most=d;best=a}}p.yaw+=best}
      ride=model=null;stride={x:p.x,z:p.z,yaw:p.yaw,v:0,turn:0};me.pose('walk');show();lens.reset(null,p);
    },
    // Show the visitor on foot, or go back to their own eyes. With `ease` the
    // camera travels between the two; otherwise it is a cut.
    walk(on,p,ease=false){
      const was=walking;
      if(on||!ease){if(!was||!ease){stride={x:p.x,z:p.z,yaw:p.yaw,v:0,turn:0};if(!ride)me.pose('walk')}}
      if(!ease){walking=on;leaving=false;lens.eyes(!on,true);if(on)lens.reset(null,p)}
      else{if(on&&!was){lens.reset(null,p);lens.eyes(true,true)}walking=on||was;leaving=!on&&was;lens.eyes(!on)}
      since=0;show();
    },
    closet(on,p){closet=on;if(on&&!ride&&!walking){stride={x:p.x,z:p.z,yaw:p.yaw,v:0,turn:0};me.pose('walk')}lens.mirror(on,ride?ride.yaw:stride.yaw);me.lit(on);if(!on&&!ride&&!walking)lens.rest();show()},
    light(i){light=i;outline=false;shadow.light(i);for(const m of Object.values(built))m.lights?.(i===2)},
    // Returns true while something is still moving, so an idle walk can rest.
    step(p,input,dt){
      since+=dt;
      if(ride){
        drive(ride,nav,input,dt,onPath);place(p);
        if(Math.abs(ride.v)>.02||input.throttle||input.steer||ride.hit>.01)since=0;
      }else{
        if(Math.hypot(p.x-stride.x,p.z-stride.z)>.0005||p.yaw!==faced||closet||!walking||leaving||lens.out<1){rest=0;goal=undefined}
        else if((rest+=dt)>.15){
          if(goal===undefined)goal=lens.roomier(p,cam.aspect);
          if(goal){
            const gx=goal.x-p.x,gz=goal.z-p.z,far=Math.hypot(gx,gz),go=Math.min(far,2*dt),x=p.x,z=p.z;
            if(far>.02)nav.move(p,gx/far*go,gz/far*go);
            if(far<=.02||Math.hypot(p.x-x,p.z-z)<go*.3)goal=null;
          }
        }
        faced=p.yaw;
        const dx=p.x-stride.x,dz=p.z-stride.z,d=Math.hypot(dx,dz),v=dt>0?d/dt:0;
        stride.v+=(v-stride.v)*Math.min(1,dt*10);stride.x=p.x;stride.z=p.z;
        // The body turns toward where it is going, by the shorter way round.
        const want=d>.002?Math.atan2(dx,-dz):stride.yaw,turn=Math.atan2(Math.sin(want-stride.yaw),Math.cos(want-stride.yaw));
        stride.yaw+=turn*Math.min(1,dt*9);stride.turn=turn;
        if(d>.0005)since=0;
      }
      return since<9;
    },
    update(p,dt){
      if(!this.visible)return;
      if(ride){
        setPose(T,model,ride);
        me.ride(ride,model,dt);
      }else me.stroll({x:p.x,y:p.y-1.68,z:p.z,yaw:stride.yaw,v:stride.v,turn:stride.turn},dt);
      // The campus never updates its own matrices, so settle the whole body here,
      // every frame: posing leaves the lower legs half done.
      stage.updateMatrixWorld(true);
      // On foot the outline is redrawn every second frame and moves with the body.
      outline=!outline||!!ride||closet;
      shadow.draw(ride?ride:{x:p.x,y:p.y-1.68,z:p.z,yaw:stride.yaw,id:'walk'},stage,outline);
    },
    camera(cam,p,dt){
      const fov=lens.view(cam,ride,p,stride,dt);
      if(leaving&&lens.out===0){walking=leaving=false}
      if(walking||leaving)show();
      const dx=cam.position.x-p.x,dz=cam.position.z-p.z,yaw=ride?ride.yaw:stride.yaw;
      me.face(closet||dx*Math.sin(yaw)-dz*Math.cos(yaw)>-.42*Math.hypot(dx,dz));
      return fov;
    },
    settle(){since=0}
  };
}
