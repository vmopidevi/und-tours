// The character on foot, on the scooter and in the cart. Hands must stay on
// the bar or the wheel and shoes on the deck, for both bodies, all the way
// through a turn. Bundled and run by check.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Three from 'three';
import {visitor} from './people/visitor.mjs';
import {bodies,skins,outfits,tidy,starting} from './people/looks.mjs';
import {wear} from './people/outfits.mjs';
import {scooter} from './rides/scooter.mjs';
import {cart} from './rides/cart.mjs';
import {rides} from './rides/drive.mjs';
import {setPose} from './extras/pose.mjs';
import {chase} from './extras/chase.mjs';
import {open as enter} from './extras/entry.mjs';
import {pull} from './navigation.mjs';
import {modes,modeOf,pick,driving,mph} from './modes.mjs';
class TextureLoader{async loadAsync(){const t=new Three.Texture();t.image={width:4,height:4};return t}}
const T={...Three,TextureLoader},pen=new Proxy({getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(200)})},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}}),canvas=(width,height)=>({width,height,getContext:()=>pen});
const at0=o=>new Three.Vector3().setFromMatrixPosition(o.matrixWorld);
export async function run(only=['man','woman']){
  // Choices: whatever is stored or missing, the visitor ends up with a whole look.
  for(const junk of [{},{body:'x',skin:9,hair:null,number:'123',tee:'pink'},{number:'<b>'},{hair:'short',body:'woman'},{hair:'braid',hairColor:'blond',body:'woman',skin:'s6'},{hair:'curls',hairColor:'gray',body:'man'}]){
    const v=tidy(junk);assert(bodies.some(b=>b.id===v.body)&&skins.some(s=>s.id===v.skin)&&/^\d{1,2}$/.test(v.number)&&['green','navy'].includes(v.tee));
    // One brown style each, whatever an earlier version saved.
    assert.equal(v.hair,v.body==='man'?'short':'ponytail');assert.equal(v.hairColor,'brown');assert.deepEqual(tidy(v),v);
  }
  assert(outfits.length===3&&outfits.every(o=>wear[o.id]));assert.equal(starting.skin,skins[2].id);assert.equal(tidy({body:'woman'}).skin,'s3');assert.equal(tidy({skin:'s6'}).skin,'s6');assert.equal(tidy({number:'07'}).number,'07');
  // Getting on and off by key: the same key steps off, any other swaps.
  assert.equal(pick('scooter','walk'),'scooter');assert.equal(pick('scooter','scooter'),'walk');assert.equal(pick('cart','scooter'),'cart');assert.equal(pick('aerial','cart'),'aerial');
  assert.equal(modeOf({ride:'cart'}),'cart');assert.equal(modeOf({ride:''}),'walk');assert(modes.filter(m=>m.ride).every(m=>rides[m.id]));
  assert.deepEqual(driving({forward:1,side:0}),{throttle:1,steer:0,brake:0,boost:0});assert(driving({side:1}).steer===1&&driving({turn:-1}).steer===-1&&driving({forward:.75,side:.75}).throttle===1);
  // A thumb that wanders a few pixels still rides straight; a full push still turns fully.
  assert(driving({thumb:.07}).steer===0&&driving({thumb:-.15}).steer>-.03&&driving({thumb:1}).steer===1&&driving({thumb:-1}).steer===-1);
  assert.equal(driving({pace:2}).boost,1);assert.equal(mph(7.2),16);

  // The camera: open ground, a wall close behind, and a trunk in between.
  const still={yaw:0,x:0,z:0},lensAt=(nav,ride=null)=>{const cam=new T.PerspectiveCamera(50,1.6),lens=chase({nav:{walled:()=>false,trunk:()=>false,...nav},floor:()=>0,calm:{matches:true}}),p={x:0,y:1.68,z:0,yaw:0,pitch:0};lens.reset(ride,p);for(let i=0;i<120;i++)lens.view(cam,ride,p,still,1/30);return cam.position};
  assert(lensAt({}).z>3.8);
  const squeezed=lensAt({walled:(x,z)=>z>.9});assert(squeezed.z<.9&&squeezed.y>2.2,'Camera inside the visitor beside a wall');
  const behind=lensAt({trunk:(x,z)=>Math.hypot(x,z-2.6)<.5});assert(behind.z<2.2,'A trunk hides the visitor');
  // Halfway up a stair the steps behind are floor, not a wall.
  const stairs={walled:(x,z,up)=>!up,trunk:()=>false},cam=new T.PerspectiveCamera(50,1.6),lens=chase({nav:stairs,floor:()=>1.5,calm:{matches:true}}),up={x:0,y:3.18,z:0,yaw:0,pitch:0};lens.reset(null,up);for(let i=0;i<120;i++)lens.view(cam,null,up,still,1/30);assert(cam.position.z>3.8,'The steps hide the visitor');
  const kart={id:'cart',x:0,y:0,z:0,yaw:0,v:0,hit:0,bump:0,lean:0,roll:0};assert(lensAt({walled:(x,z)=>z>2},kart).y>2.6,'Camera inside the cart');

  // The visitor stays in the middle of the picture: moving straight, beside a
  // wall or behind a trunk, on every shape of screen. A ride may trail a turn, then settles
  // back without swinging past.
  for(const aspect of [1.78,.565,2.14])for(const id of ['walk','scooter','cart'])for(const [where,nav] of Object.entries({open:{},wall:{walled:x=>x>.9},trunk:{trunk:(x,z)=>Math.hypot(x-.2,((z%9)+9)%9-3)<.4}})){
    const cam=new T.PerspectiveCamera(50,aspect),lens=chase({nav:{walled:()=>false,trunk:()=>false,...nav},floor:()=>0,calm:{matches:false}}),p={x:0,y:1.68,z:0,yaw:0,pitch:.1};
    const ride=id==='walk'?null:{id,x:0,y:0,z:0,yaw:0,v:rides[id].top??5,hit:0,bump:0,lean:0,roll:0},speed=ride?ride.v:2.8;lens.reset(ride,p);
    const across=()=>{const m=ride??p;lens.view(cam,ride,p,{yaw:p.yaw,v:speed},1/60);cam.updateMatrixWorld(true);return new T.Vector3(m.x,1.2,m.z).project(cam).x};
    const go=turn=>{const m=ride??p;m.yaw+=turn/60;m.x+=Math.sin(m.yaw)*speed/60;m.z-=Math.cos(m.yaw)*speed/60;return across()};
    for(let i=0;i<240;i++)assert(Math.abs(go(0))<1e-6,`${id} is off centre going straight, ${where}, ${aspect}`);
    if(where!=='open')continue;
    let widest=0;for(let i=0;i<90;i++)widest=Math.max(widest,Math.abs(go(.8)));assert(widest<.02,`${id} slides aside in a turn: ${widest}`);
    // Where the camera itself points, against where the visitor is heading.
    const trail=()=>Math.atan2(Math.sin(-cam.rotation.y-(ride??p).yaw),Math.cos(-cam.rotation.y-(ride??p).yaw));
    let last=trail();assert(Math.abs(last)<.36,id+' trails too far');
    for(let i=0;i<150;i++){go(0);const now=trail();assert(Math.abs(now)<=Math.abs(last)+1e-9&&now*last>=0,id+' sways after a turn');last=now}
    assert(Math.abs(last)<.01,`${id} never settles: ${last}`);
  }

  // Dragging: whatever is ahead must move on screen the way the pointer went.
  const bike={id:'scooter',x:0,y:0,z:0,yaw:0,v:0,hit:0,bump:0,lean:0,roll:0},open={walled:()=>false,trunk:()=>false};
  for(const [name,ride,mode] of [['walking',null,'eyes'],['flying',null,'eyes'],['yourself',null,'chase'],['scooter',bike,'chase'],['cart',kart,'chase'],['character panel',null,'mirror'],['character panel on a ride',bike,'mirror']]){
    const shift=(across,down)=>{
      const cam=new T.PerspectiveCamera(50,1.6),p={x:0,y:name==='flying'?51:1.68,z:0,yaw:0,pitch:0},lens=chase({nav:open,floor:()=>0,calm:{matches:true}});
      const see=()=>{if(mode==='eyes'){cam.position.set(p.x,p.y,p.z);cam.rotation.set(p.pitch,-p.yaw,0,'YXZ')}else for(let i=0;i<90;i++)lens.view(cam,ride,p,still,1/60);cam.updateMatrixWorld(true)};
      lens.reset(ride,p);if(mode==='mirror')lens.mirror(true);see();
      const mark=cam.localToWorld(new T.Vector3(0,0,-4000)),before=mark.clone().project(cam);
      pull(p,ride||mode==='mirror'?lens:null,across,down);see();
      const after=mark.project(cam);return [after.x-before.x,after.y-before.y];
    };
    assert(shift(.1,0)[0]>.05,name+': drag right must carry the scene right');assert(shift(-.1,0)[0]<-.05,name+': drag left must carry the scene left');
    // The panel's camera stays level.
    if(mode!=='mirror'){assert(shift(0,.1)[1]<-.05,name+': drag down must carry the scene down');assert(shift(0,-.1)[1]>.05,name+': drag up must carry the scene up')}
  }
  // Keys keep their own direction, and the pointer handler passes its movement on as it is.
  const world=fs.readFileSync('world.mjs','utf8');
  assert(world.includes('pull(p,p.ride||closetOpen()?extras.lens:null,across,dy*mult)')&&world.includes('across=dx*mult*')&&world.includes('dx=e.clientX-drag.x,dy=e.clientY-drag.y'));
  assert(world.includes("lx=down('KeyL')-down('KeyJ'),ly=down('KeyI')-down('KeyK');if(lx||ly)extras.lens.turn(lx*1.9*dt,ly*1.2*dt)"));

  { // Behind the visitor by default. First person is exactly their own eyes, and
    // the camera travels between the two without a jump.
    const lens=chase({nav:{blocked:()=>false,walled:()=>false},floor:()=>0,calm:{matches:false}}),p={x:4,y:1.68,z:9,yaw:.6,pitch:.1};
    for(const aspect of [1.6,.46]){
      const cam=new T.PerspectiveCamera(60,aspect);lens.eyes(false,true);lens.reset(null,p);
      const step=()=>{lens.view(cam,null,p,{yaw:p.yaw,v:0},1/60);return cam.position.clone()};
      let from=step();assert(lens.out===1&&lens.away>4,'starts behind the visitor');
      lens.eyes(true);for(let i=0;i<90;i++){const to=step();assert(to.distanceTo(from)<.35,'jump while stepping in');from=to}
      assert(lens.out===0&&from.distanceTo(new T.Vector3(p.x,p.y,p.z))<1e-6&&Math.abs(cam.rotation.y+p.yaw)<1e-6&&Math.abs(cam.rotation.x-p.pitch)<1e-6,'first person is their own eyes');
      lens.eyes(false);for(let i=0;i<90;i++){const to=step();assert(to.distanceTo(from)<.35,'jump while stepping out');from=to}
      assert(lens.out===1&&lens.away>4);
      // Closing the panel into first person leaves nothing easing, so the walk can rest.
      lens.eyes(true,true);lens.mirror(true);for(let i=0;i<60;i++)step();lens.mirror(false);lens.rest();assert(!lens.busy,'keeps drawing after the panel closes');
    }
    // Sideways, the whole figure stands clear of the panel.
    for(const [w,h,left] of [[734,343,327],[568,320,208],[844,390,425]])for(const [id,wide] of [[null,.42],['cart',.7]]){
      const cam=new T.PerspectiveCamera(50,w/h),ndc=left/w*2-1,lens=chase({nav:{blocked:()=>false,walled:()=>false},floor:()=>0,calm:{matches:true},edge:()=>ndc}),p={x:0,y:1.68,z:0,yaw:0,pitch:0},ride=id&&{id,x:0,y:0,z:0,yaw:0,v:0,hit:0,bump:0,lean:0,roll:0};
      lens.reset(ride,p);lens.mirror(true);for(let i=0;i<120;i++)lens.view(cam,ride,p,{yaw:0,v:0},1/60);cam.updateMatrixWorld(true);
      const right=new T.Vector3(wide,0,0).applyQuaternion(cam.quaternion);for(const k of [-1,1]){const x=new T.Vector3(right.x*k,1.2,right.z*k).project(cam).x;assert(x<ndc&&x>-1,`${id??'figure'} behind the panel at ${w} x ${h}: ${x.toFixed(2)} against ${ndc.toFixed(2)}`)}
    }
  }

  // What is drawn on every frame is the finished pose. The campus scene never
  // updates its own matrices, so read them as they are and don't refresh first.
  for(const body of only){
    const me=await visitor(T,{canvas,maxAnisotropy:1});await me.dress({body});
    const quiet=new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:quiet,set:()=>true,apply:()=>quiet});
    globalThis.document={createElement:()=>quiet};
    const renderer={shadowMap:{},getRenderTarget:()=>null,getClearAlpha:()=>1,getClearColor(){},setRenderTarget(){},setClearColor(){},clear(){},render(){}};
    const scene=new T.Scene(),nav={walled:()=>false,trunk:()=>false,blocked:()=>false},cam=new T.PerspectiveCamera(50,1.6),p={x:0,y:1.68,z:0,yaw:0,pitch:0};
    const x=await enter({T,scene,cam,renderer,nav,floor:()=>0,onPath:()=>true,calm:{matches:true},panel:quiet,changed(){},closed(){},arriving:me});delete globalThis.document;
    x.walk(true,p);
    for(const v of [0,1,3.2,6.4])for(let i=0;i<60;i++){
      p.z-=v/60;x.step(p,{},1/60);x.update(p,1/60);
      const drawn=Object.values(me.bones).map(b=>b.matrixWorld.clone());me.root.updateMatrixWorld(true);
      Object.values(me.bones).forEach((b,k)=>{const off=new T.Vector3().setFromMatrixPosition(drawn[k]).distanceTo(at0(b));assert(off<.001,`${body} ${b.name} is drawn ${(off*100).toFixed(1)} cm out of place at ${v} m/s, frame ${i}`)});
    }
  }

  const me=await visitor(T,{canvas,maxAnisotropy:1}),stage=new T.Group();stage.add(me.root);
  const models={scooter:scooter(T),cart:cart(T)},at=o=>o.getWorldPosition(new T.Vector3());
  for(const m of Object.values(models)){stage.add(m.root);setPose.prepare(T,m)}
  let worst=0;
  for(const body of only){
    await me.dress({body});
    const bones={};me.root.traverse(o=>{if(o.isBone)bones[o.name]=o});
    const lowest=()=>{me.root.updateMatrixWorld(true);return Math.min(at(bones['foot.l']).y,at(bones['foot.r']).y)};
    for(const v of [0,1.2,2.6,3.9,7.2])for(let i=0;i<40;i++){me.stroll({x:3,y:0,z:4,yaw:1,v,turn:0},1/30);if(i>20)assert(lowest()>.03&&lowest()<(v>2?.32:.2),`${body} feet at ${lowest()} m, ${v} m/s`)}
    // A foot on the ground stays where it was put, at every speed, and 1x is
    // an upright jog, not a lunge. 2x takes clearly longer, higher strides.
    const stride={};
    for(const [v,limit] of [[1,.12],[1.8,.12],[3.2,.05],[6.4,.05],[11.2,.05]]){
      let z=0,down=0,steps=0,high=0,hips=[9,0];const last={},dt=1/60;
      for(let i=0;i<360;i++){
        z-=v*dt;me.stroll({x:0,y:0,z,yaw:0,v,turn:0},dt);if(i<120)continue;me.root.updateMatrixWorld(true);
        const h=at(bones.hips).y;hips=[Math.min(hips[0],h),Math.max(hips[1],h)];
        for(const s of ['l','r']){
          const sole=me.soles[s],foot=at(bones['foot.'+s]),turned=bones['foot.'+s].getWorldQuaternion(new T.Quaternion());high=Math.max(high,foot.y);
          const point=sole.contact==='ball'?at(bones['toe.'+s]):new T.Vector3(0,-.095,.05).applyQuaternion(turned).add(foot);
          if(sole.down){if(last[s]?.on===sole.contact){const slip=Math.hypot(point.x-last[s].point.x,point.z-last[s].point.z)/dt;assert(slip<limit,`${body} ${s} foot slides ${slip.toFixed(2)} m/s at ${v} m/s`);down++}else if(!last[s])steps++}
          last[s]=sole.down?{on:sole.contact,point}:null;
        }
      }
      assert(down>30&&steps>5,`${body} never lands at ${v} m/s`);assert(hips[1]-hips[0]<.16,`${body} hips dip ${(hips[1]-hips[0]).toFixed(2)} m at ${v} m/s`);
      stride[v]={long:v*4/steps,high};
    }
    assert(stride[6.4].long>stride[3.2].long*1.4&&stride[6.4].high>stride[3.2].high+.05,body+': 2x must read as a run beside 1x');
    // Standing still is upright with the feet under the hips, not a crouch.
    for(let i=0;i<40;i++)me.stroll({x:0,y:0,z:0,yaw:0,v:0,turn:0},1/30);lowest();
    const leg=['thigh.l','calf.l','foot.l'].map(n=>at(bones[n])),bend=leg[0].distanceTo(leg[2])/(leg[0].distanceTo(leg[1])+leg[1].distanceTo(leg[2]));
    const apart=Math.abs(at(bones['foot.l']).x-at(bones['foot.r']).x);assert(bend>.965&&apart<.3,`${body} stands bent ${bend}, feet ${apart} m apart`);
    for(const [id,m] of Object.entries(models))for(let k=0;k<=24;k++){
      const s=k/12-1,r={id,x:2,z:9,y:0,yaw:.7,v:rides[id].top*(1-Math.abs(s)*.4),steer:s*rides[id].lock,lean:id==='scooter'?s*.4:0,roll:id==='cart'?-s*.085:0,pitch:k%5*.02-.04,bump:k%2,hit:0,slip:0,spin:k};
      setPose(T,m,r);
      for(let n=0;n<3;n++)me.ride(r,m,1/60);
      me.root.updateMatrixWorld(true);
      for(const side of ['l','r']){
        const grip=at(m.anchors[(id==='scooter'?'grip':'wheel')+side.toUpperCase()]),knuckle=at(bones['fingersA.'+side]),wrist=at(bones['hand.'+side]);
        const d=Math.min(grip.distanceTo(knuckle),grip.distanceTo(wrist.lerp(knuckle,.75)));worst=Math.max(worst,d);
        assert(d<.075,`${body} ${side} hand is ${d.toFixed(3)} m off the ${id}, steer ${s.toFixed(2)}`);
        const shoe=at(m.anchors[id==='scooter'?(side==='l'?'footFront':'footRear'):(side==='l'?'floor':'pedal')]),toe=at(bones['toe.'+side]),ankle=at(bones['foot.'+side]);
        assert(shoe.distanceTo(toe.lerp(ankle,.5))<.12,`${body} ${side} shoe is off the ${id}`);
        const hip=at(bones['thigh.'+side]),knee=at(bones['calf.'+side]);
        assert(knee.distanceTo(hip)>.25&&[hip,knee,ankle].every(p=>p.toArray().every(Number.isFinite)));
      }
    }
  }
  console.log(`Visitor passed: looks, getting on and off, both bodies riding both rides, hands within ${(worst*100).toFixed(1)} cm.`);
}
