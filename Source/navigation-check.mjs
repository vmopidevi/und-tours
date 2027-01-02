import {treeline} from './treeline.mjs';import {field} from './field.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ground} from './ground.mjs';
import {water} from './water.mjs';
import {grove} from './grove.mjs';
import {details} from './detail.mjs';
import {addMain} from './main.mjs';
import {addHalls} from "./halls.mjs";
import {addBasilica} from './basilica.mjs';
import {setup} from './campus.mjs';
import {BASILICA,MAIN,memorialHalfWidth} from './landmark-plan.mjs';
import {chase} from './extras/chase.mjs';
import {run as rideTests} from './rides-check.mjs';
import {grade,flights,half,stairAt} from './terrain.mjs';
import {world,fence,G} from './grotto-plan.mjs';
import {navigation,pose,standAt,placeLabel,landAt,advance,glide,speed,eye,floor,places,mapPoint,worldPoint,flyMin,rise,openHeading,pins,outside} from './navigation.mjs';
// Canvas paint is irrelevant, but call the actual generators so seeded draws,
// tree rejection, props and model transforms are identical to the browser.
const brush=new Proxy({getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createRadialGradient:()=>brush,createLinearGradient:()=>brush,measureText:()=>({width:20})},
  {get:(o,k)=>o[k]??(()=>{})});
globalThis.document={createElement:()=>({getContext:()=>brush})};
export function run(geo,only='',which){
  // A facade protrusion not represented by a map polygon must still stop a
  // running visitor. Include both a transformed instanced column and a wall.
  const mock=new T.Group(),wall=new T.Mesh(new T.BoxGeometry(8,5,.05));
  const post=new T.InstancedMesh(new T.CylinderGeometry(.3,.3,4,12),new T.MeshBasicMaterial(),1);
  post.setMatrixAt(0,new T.Matrix4().makeTranslation(0,2,4));mock.add(wall,post);
  mock.position.set(3,0,89);
  const probe=navigation({wet:()=>false,blocks:[],solids:[]},[],[mock]);
  assert(probe.blocked(3,93));assert(probe.blocked(3,89));
  // V4: visitors slip around a round post. They must never overlap it on the
  // way, must stay close to their line, and must still be stopped by the wall.
  for(const x of [2.6,2.9,3,3.1,3.4]){
    const p={x,z:96};let widest=0;
    for(let i=0;i<400;i++){
      probe.move(p,0,-.04);widest=Math.max(widest,Math.abs(p.x-x));
      assert(Math.hypot(p.x-3,p.z-93)>=.3*Math.cos(Math.PI/12)+.42-.002,'inside the post');assert(!probe.blocked(p.x,p.z));
    }
    assert(widest<1.6,'thrown sideways');assert(p.z>89.3&&p.z<89.6,'past the post, stopped by the wall '+p.z);
  }
  assert(probe.move({x:4.5,z:96},0,-16).z>89.3);
  const scene=new T.Scene(),land=ground(scene,geo);land.wet=water(scene,geo);
  const trees=grove(scene,land);
  // Every plant is listed with its full-grown radius, and beds with their rims.
  // None may reach the paving, and none may have been refused its place.
  land.planted=[];const beds=[],raw=land.sheet.raw;land.sheet.raw=(kind,pts)=>{if(kind===5)beds.push(...pts);raw(kind,pts)};
  details(scene,land);land.sheet.raw=raw;
  assert(land.planted.length>400,'plants were not recorded');
  // Trees in the Grotto's corner are set out by hand. Evergreens beside the
  // Basilica tower do stand in paving, so only that corner is held to this.
  for(const [x,z] of trees)assert(x>-93||z>42||land.sheet.clear(x,z,1)>.1,`tree trunk in a walk at ${x.toFixed(2)},${z.toFixed(2)}`);
  for(const [kind,x,z,r,ok] of land.planted)assert(ok&&land.sheet.clear(x,z,r+.1)>=r,`${kind} of radius ${r.toFixed(2)} m grows over a walk at ${x.toFixed(2)},${z.toFixed(2)}`);
  // The path lookup grid (reach up to 4.5 m) must agree with the full scan beyond it.
  for(let x=-120;x<=120;x+=3.7)for(let z=-60;z<=260;z+=4.3)assert(Math.abs(land.sheet.clear(x,z,4)-Math.min(4,land.sheet.clear(x,z,5)))<1e-9,`path grid differs at ${x},${z}`);
  for(const [x,,z] of beds)assert(land.sheet.clear(x,z,.1)>0,`bed laid over a walk at ${x.toFixed(2)},${z.toFixed(2)}`);
  const buildings=new T.Scene();addMain(buildings);addBasilica(buildings);buildings.updateMatrixWorld(true);
  const halls=new T.Scene();addHalls(halls,geo);
  // A batch whose per-instance data is shorter than its count draws nothing.
  const far=new T.Scene();far.userData.land=land;treeline(far,land);field(far,land);let covers=0;
  for(const root of [scene,buildings,halls,far])root.traverse(o=>{if(!o.isInstancedMesh)return;covers+=o.name==='Distant tree cover';for(const [k,b] of [['instanceMatrix',o.instanceMatrix],['instanceColor',o.instanceColor],...Object.entries(o.geometry.attributes)])if(b?.isInstancedBufferAttribute)assert(b.count*(b.meshPerAttribute||1)>=o.count,`${o.name}: ${k} covers ${b.count} of ${o.count}`)});
  assert.equal(covers,1,'the distant forest is missing');
  const nav=navigation(land,trees,process.env.PLAN_ONLY?[halls]:[halls,buildings]),{move,blocked,safe}=nav;
  // The ride tests are long, so check-all.mjs runs them beside the rest.
  if(only==='rides'){rideTests({nav,land,trees,places,pose},which);return console.log(`${which??'Rides'} passed: handling, stairs, ramp, hedges, map edges, ${which?200:400} random drives, never stuck getting off.`)}
  // It is long as well, so it runs on its own, once for each shape of screen.
  if(only==='camera'){ // Turn right round at every entrance, on the stairs and beside walls. The
    // camera must see the visitor's head past the building, on any screen,
    // and must close in over several frames, not in one.
    const lost=[],sight=new T.Raycaster(),from=new T.Vector3(),to=new T.Vector3();
    // Stopped with no room behind, the visitor takes a step or two forward.
    let longest=0;const settle=(lens,p,aspect)=>{const goal=lens.roomier(p,aspect);if(!goal)return;const x=p.x,z=p.z;move(p,goal.x-x,goal.z-z);const d=Math.hypot(p.x-x,p.z-z);longest=Math.max(longest,d);assert(d<3.5&&!blocked(p.x,p.z),'stepped '+d.toFixed(2)+' m')};
    const part=which.split('-')[1],doors=part?[]:[['Basilica doors',-61.7,68.8],['Basilica landing',-60.6,69.5],['War Memorial door',-43.15,32],['War Memorial ramp',-40.5,32],['Main doors',1.63,21.5],['Main porch',7,19],['Main porch wall',2.3,18.43],['Main stairs',2,26],['Main side wall',25,6.05]];
    for(const aspect of [/phone/.test(which)?.46:1.6])for(const [name,x,z] of doors){
      const cam=new T.PerspectiveCamera(60,aspect),lens=chase({nav,floor,calm:{matches:false}}),p={x,y:eye+floor(x,z),z,yaw:0,pitch:.15};lens.reset(null,p);
      assert(!blocked(x,z),name);let last=null,far=0;
      for(let i=0;i<400;i++){
        p.yaw=i*1.9/60;lens.view(cam,null,p,{yaw:p.yaw,v:0},1/60);
        from.set(p.x,p.y,p.z);to.copy(cam.position).sub(from);const long=to.length();sight.set(from,to.normalize());sight.far=long;
        const hit=i%4?null:sight.intersectObject(buildings,true).find(h=>!posts(h.point)&&!/iron/.test(h.object.name)); // Railings and lamps can be seen past.
        assert(!hit,`${aspect} ${name}: ${hit?.object.name} hides the visitor at ${(p.yaw*57.3).toFixed(0)} degrees, ${hit?.distance.toFixed(2)} m, ${hit?.point.toArray().map(v=>v.toFixed(2))}`);
        if(last&&i>5){const step=cam.position.distanceTo(last);far=Math.max(far,step);assert(step<1,`${aspect} ${name}: the camera jumps ${step.toFixed(2)} m at ${(p.yaw*57.3).toFixed(0)} degrees`)}
        last=cam.position.clone();
      }
    }
    // A column may pass between them during a turn. It must not stay there: stop
    // at any angle on the porch and the camera comes in front of it.
    for(const [name,x,z] of doors.filter(d=>/Main (doors|porch$)/.test(d[0])))for(let k=0;k<48;k++){
      const cam=new T.PerspectiveCamera(60,/phone/.test(which)?.46:1.6),lens=chase({nav,floor,calm:{matches:false}}),p={x,y:eye+floor(x,z),z,yaw:k*Math.PI/24-.6,pitch:.15};lens.reset(null,p);
      for(let i=0;i<20;i++){p.yaw+=.03;lens.view(cam,null,p,{yaw:p.yaw,v:0},1/60)}for(let i=0;i<45;i++)lens.view(cam,null,p,{yaw:p.yaw,v:0},1/60);
      from.set(p.x,p.y,p.z);to.copy(cam.position).sub(from);const long=to.length();sight.set(from,to.normalize());sight.far=long;const hit=sight.intersectObject(buildings,true).find(h=>!/iron/.test(h.object.name));
      if(hit)lost.push(`${name}: a column stays in front at ${(p.yaw*57.3).toFixed(0)} degrees, ${hit.distance.toFixed(2)} of ${long.toFixed(2)} m`);
    }
    // With their back to a door or a wall the visitor is still in the picture:
    // head and chest inside the frame, and not so close that they fill it.
    for(const [name,x,z] of doors)for(let k=0;k<16;k++){
      const phone=/phone/.test(which),cam=new T.PerspectiveCamera(phone?65:55,phone?.46:1.6),lens=chase({nav,floor,calm:{matches:false}}),p={x,y:eye+floor(x,z),z,yaw:k*Math.PI/8,pitch:.1};lens.reset(null,p);settle(lens,p,cam.aspect);
      for(let i=0;i<90;i++)lens.view(cam,null,p,{yaw:p.yaw,v:0},1/60);cam.updateMatrixWorld(true);
      for(const h of [1.7,1.35]){const at=new T.Vector3(p.x,p.y-eye+h,p.z).project(cam);if(!(Math.abs(at.x)<.95&&Math.abs(at.y)<.95&&at.z<1))lost.push(`${name} ${k*22.5} at ${h}: ${at.x.toFixed(2)},${at.y.toFixed(2)} away ${lens.away.toFixed(2)}`)}
      if(lens.away<1)lost.push(`${name} ${k*22.5} close ${lens.away.toFixed(2)}`);
    }
    // Off the path beside tall shrubs, the leaves never fill the picture.
    // Only where someone can walk to: flood the ground from the first view.
    const step=.25,reached=new Set(),spot=(x,z)=>Math.round(x/step)+','+Math.round(z/step);
    if(part)for(const queue=[[places[0][1],places[0][2]]];queue.length;){
      const [x,z]=queue.pop(),k=spot(x,z);if(reached.has(k)||blocked(x,z))continue;reached.add(k);
      for(const [i,j] of [[step,0],[-step,0],[0,step],[0,-step]])if(Math.abs(floor(x+i,z+j)-floor(x,z))<.3)queue.push([x+i,z+j]);
    }
    const reachable=(x,z)=>[-1,0,1].some(i=>[-1,0,1].some(j=>reached.has(spot(x+i*step,z+j*step))));
    let beside=0;assert(land.leafy?.length>8,'tall shrubs are not known to the camera');
    for(const [u,v,r] of part?land.leafy:[])for(let k=0;k<8;k++){
      let d=r*.6;const a=k*Math.PI/4;while(d<r+1.2&&blocked(u+Math.sin(a)*d,v+Math.cos(a)*d))d+=.05;const x=u+Math.sin(a)*(d+.05),z=v+Math.cos(a)*(d+.05);if(blocked(x,z)||floor(x,z)>.05||!reachable(x,z))continue;beside++;
      for(let h=0;h<8;h++){
        const phone=/phone/.test(which),cam=new T.PerspectiveCamera(phone?65:55,phone?.46:1.6),lens=chase({nav,floor,calm:{matches:false}}),p={x,y:eye+floor(x,z),z,yaw:h*Math.PI/4,pitch:.1};lens.reset(null,p);settle(lens,p,cam.aspect);
        for(let i=0;i<60;i++)lens.view(cam,null,p,{yaw:p.yaw,v:0},1/60);cam.updateMatrixWorld(true);const at=new T.Vector3(p.x,p.y-eye+1.6,p.z).project(cam),c=cam.position;
        const inside=land.leafy.find(([u,v,r])=>Math.hypot(c.x-u,c.z-v)<r);
        if(inside||!(Math.abs(at.x)<.95&&Math.abs(at.y)<.95&&at.z<1))lost.push(`shrub ${u.toFixed(1)},${v.toFixed(1)} from ${(k*45)} facing ${h*45}: ${inside?'inside leaves':at.x.toFixed(2)+','+at.y.toFixed(2)} away ${lens.away.toFixed(2)}`);
      }
    }
    assert(!part||beside>20);assert(!lost.length,`${lost.length} times the visitor is out of the picture:\n`+lost.join('\n'));
    function posts(at){return MAIN.porchPosts.some(([c,v])=>Math.hypot(at.x-MAIN.axis-c,at.z-v)<.6)&&at.y>3.4}
    // The steps behind someone climbing are floor, not a wall.
    const cam=new T.PerspectiveCamera(60,1.6),lens=chase({nav,floor,calm:{matches:true}}),p={x:2,y:eye+floor(2,25),z:25,yaw:0,pitch:.1};lens.reset(null,p);for(let i=0;i<60;i++)lens.view(cam,null,p,{yaw:0,v:0},1/30);
    assert(cam.position.z-p.z>5,'the stairs crowd the camera');
    return console.log(`Camera passed (${which}): ${part?beside+' places beside tall shrubs, eight ways at each':doors.length+' places by doors, stairs and walls, a full turn at each'}; at most ${longest.toFixed(1)} m stepped to make room.`);
  }
  const ray=new T.Raycaster();ray.ray.direction.set(0,-1,0);
  function checkFloor(x,z,tolerance=.19){
    const expected=floor(x,z);ray.ray.origin.set(x,expected+eye,z);
    const hit=ray.intersectObjects(buildings.children,true)[0];
    assert(hit&&Math.abs(hit.point.y-expected)<tolerance,`no matching tread at ${x},${z}: model ${hit?.point.y}, walk ${expected}`);
  }
  const m=BASILICA.memorial;
  if(!process.env.PLAN_ONLY)for(let z=30;z>19;z-=.25)checkFloor(2,z);
  if(!process.env.PLAN_ONLY){
    for(const offset of [-.75,0,.75]){
      const z=m.axisZ+offset;
      for(let i=1;i<=10;i++)checkFloor(m.footX-i*(m.footX-m.landingX)/10,z,.055);
      checkFloor((m.faceX+m.landingX)/2,z,.055);
    }
    for(const x of [.6,3.4])for(let n=0;n<22;n++)checkFloor(x,30.1-(n+.5)*.35);
    for(const x of [-63,-61.7,-60.4])for(const z of [71,70.8,70.425,69.975,69.8])checkFloor(x,z);
  }
  assert.deepEqual(places.map((_,i)=>placeLabel(pose(i))),['God Quad','Main Building','Basilica','God Quad','Dome & Basilica','Sacred Heart','War Memorial']);
  for(const [i,[name,x,z]] of places.entries()){
    assert(!blocked(x,z),name+' spawn obstructed');
    const [u,v]=worldPoint(...mapPoint(x,z));assert(Math.hypot(x-u,z-v)<1e-8);
    assert(!pose(i).flying||pose(i).y>=flyMin(x,z));
  }
  for(const [x,z] of trees)assert(blocked(x,z),`tree ${x},${z}`);
  for(const [x,z] of land.solids||[])assert(blocked(x,z),`prop ${x},${z}`);
  for(const [x,z] of [[2,-12],[33,-14],[-46,-15],[-61.7,68.5],[-79,32],[-.15,21.75],[4.15,21.75],[-5.55,20.95],[9.55,20.95],[-.8,26],[5,26]]){
    assert(blocked(x,z),`missing solid ${x},${z}`);assert(!blocked(...safe(x,z)));
  }
  function walk(name,route){
    let [x,z]=route[0];const p={x,z};assert(!blocked(x,z),name+' blocked start');
    for(const [u,v] of route.slice(1)){
      move(p,u-p.x,v-p.z);
      assert(Math.hypot(p.x-u,p.z-v)<1e-6,`${name}: blocked from ${x},${z} to ${u},${v} at ${p.x},${p.z}`);
      assert(!blocked(p.x,p.z));x=u;z=v;
    }
    return p;
  }
  const south=setup(geo).route.map(([x,,z])=>[x,z]);
  const way=[...south,[-2.6,127.6],[-3.5,124.6],[-3.5,121.6],[-2.5,118.7],[-.3,115.9],[1.3,114.9],[3.5,114],[5.8,113.6],[4,78],[2.3,39.1],[2,22],[2,19]];
  // The walk down to the Grotto. Both paths reach the paving and come back up
  // the steps, and eye height follows the ground without a jolt.
  const foot=[[-123.2,-4.2],[-124,-9],[-124.2,-15]],southWay=[[-79,5.5],[-84.3,8.6],[-89.8,10.9],[-93.3,10.5],[-113.1,4.3],flights[1].b,flights[1].a,...foot];
  const northWay=[[-76,-37],[-95.7,-43],[-103.8,-38.8],flights[0].b,flights[0].a,[-114.1,-34],[-118.7,-32.3],[-123,-25],...foot.slice(1).reverse()];
  for(const [name,route] of [['south path to the Grotto',southWay],['north path to the Grotto',northWay]]){
    const end=walk(name,route);assert(end.y-eye<-6&&end.y-eye>-6.8,name+' ends at '+(end.y-eye));walk(name+' back',route.slice().reverse());
    assert.equal(placeLabel({...end,yaw:0}),'The Grotto');
    for(let i=1;i<route.length;i++){const [a,b]=route[i-1],[c,d]=route[i],n=Math.ceil(Math.hypot(c-a,d-b)/.1);let y=floor(a,b);
      for(let k=1;k<=n;k++){const h=floor(a+(c-a)*k/n,b+(d-b)*k/n);assert(Math.abs(h-y)<.06,`${name}: floor jumps ${(h-y).toFixed(3)} m`);y=h}}
  }
  // The Grotto: in through the gate to the candles, and nowhere else.
  walk('through the Grotto gate',[world(-4.6,-7.4),world(-4.6,-3.6),world(-2.6,-2.4),world(.8,-1.5),world(1.3,-.6)]);
  walk('through the opening at its right',[world(6.1,-7.4),world(6.1,-4.4),world(5.3,-3.6),world(3.5,-2.6),world(1.2,-1.9)]);
  for(const run of fence)for(let i=1;i<run.length;i++){const [a,b]=run[i-1],[c,d]=run[i];assert(blocked(...world((a+c)/2,(b+d)/2)),'gap in the Grotto railing')}
  for(const u of [-6,-1.5,.2,1.7,3.4]){const [x,z]=world(u,-7.6),p=move({x,z},9,0);assert(p.x<G.x-5,'walked through the Grotto railing')}
  for(const [u,d] of [[4,2],[-4,2],[0,6],[3.5,1]])assert(blocked(...world(u,d)),'soft rock');
  {const p=move({x:world(1.3,-.6)[0],z:world(1.3,-.6)[1]},12,0);assert(p.x<G.x+2.6,'walked through the back of the cave')}
  // Every part of it stays inside the ground it was given, and is finite.
  {const m=scene.getObjectByName('Grotto · rock'),a=m.geometry.attributes.position;assert(a.count<90000,'the Grotto is too heavy: '+a.count);
    for(let i=0;i<a.count;i++)assert(a.getX(i)>G.x-1&&a.getX(i)<G.x+11&&Math.abs(a.getZ(i)-G.z)<(a.getY(i)>G.y+6?8:12.4)&&a.getY(i)<G.y+8&&Number.isFinite(a.getY(i)),'a stray stone '+[a.getX(i)-G.x,a.getY(i)-G.y,a.getZ(i)-G.z])}
  {const a=scene.getObjectByName('Grotto · bed stones').geometry.attributes.position;for(let i=0;i<a.count;i++)assert(Math.abs(a.getY(i)-floor(a.getX(i),a.getZ(i)))<1.1,'a bed stone in the air')}
  // The rails stop a visitor from walking off the side of the steps, and the
  // bank never comes up through the treads.
  for(const f of flights){
    const dx=(f.b[0]-f.a[0])/f.run,dz=(f.b[1]-f.a[1])/f.run,at=(d,q)=>[f.a[0]+dx*d-dz*q,f.a[1]+dz*d+dx*q];
    for(const q of [-1,1]){assert(blocked(...at(f.run/2,q*half)),'open side on the steps');
      const p=move({x:at(f.run/2,0)[0],z:at(f.run/2,0)[1]},-dz*q*4,dx*q*4);assert(stairAt(p.x,p.z),'walked through a stair rail')}
    for(let i=0;i<f.count;i++)for(const q of [-1,-.5,0,.5,1]){const top=f.ya+(i+1)*(f.yb-f.ya)/f.count+.022,g=grade(...at((i+.5)*f.run/f.count,q));assert(g<top,`bank covers a tread by ${(g-top).toFixed(2)} m`)}
  }
  // Paving is cut to the slope: walking and drawing use the same ground.
  scene.updateMatrixWorld(true);const lawn=scene.getObjectByName('Lawn'),sheet=scene.getObjectByName('Ground · walks, courts, beds');
  for(let x=-149;x<-70;x+=5.3)for(let z=-46;z<20;z+=4.7){
    ray.ray.origin.set(x,20,z);const [l]=ray.intersectObject(lawn);assert(l&&Math.abs(l.point.y-grade(x,z))<.03,`lawn at ${x},${z}`);
    const [p]=ray.intersectObject(sheet);if(p)assert(p.point.y-l.point.y>-.001&&p.point.y-l.point.y<.12,`paving is ${(p.point.y-l.point.y).toFixed(3)} m off the lawn at ${x.toFixed(1)},${z.toFixed(1)}`);
  }
  for(let x=-80;x<=102;x+=7)for(let z=-47;z<=278;z+=7)assert.equal(grade(x,z),0,'the quad stays level');
  assert(outside(-130,30)&&!outside(-130,0)&&blocked(-130,30)&&blocked(-151,0));
  assert(!outside(...safe(-130,30)),'sent out of bounds');
  for(let x=-149;x<-105;x+=6.1)for(let z=-46;z<60;z+=5.7){const p=pose(3);landAt(p,nav,x,z);assert(!p.flying&&!blocked(p.x,p.z));assert.equal(p.y,eye+floor(p.x,p.z))}
  const portico=walk('south walk to doors',way);assert(Math.abs(portico.y-eye-3.45)<1e-5);
  walk('down steps and south',way.slice().reverse());
  const cross=[[2,19],[2,24],[2.3,39.1],[-30.4,78.8],[-35.9,79.1],[-60.4,80],[-60.7,73.8],[-61.7,70.9],[-61.7,69.1]];
  walk('main to Basilica',cross);walk('Basilica exit',cross.slice().reverse());
  const portal=walk('Basilica approach',[places[2].slice(1,3),[-61.7,70.9],[-61.7,69.1]]);
  assert(Math.abs(portal.y-eye-.48)<1e-6);
  move(portal,0,-3);assert(portal.z>=68.78&&portal.z<69.1,'Basilica doors should stop entry');
  const midX=(m.landingX+m.footX)/2;
  assert.equal(floor(m.footX,m.axisZ),0);
  assert(Math.abs(floor(midX,m.axisZ)-m.rise/2)<1e-6);
  const railX=(m.flareX+m.railEndX)/2,railWidth=memorialHalfWidth(railX);
  assert(m.halfWidth<railWidth&&railWidth<m.endHalfWidth);
  for(const sign of [-1,1]){
    assert(blocked(railX,m.axisZ+sign*railWidth),'iron rail must block side entry');
    assert(!blocked(m.footX-.5,m.axisZ+sign*1.7),'open ramp foot');
    assert(floor(m.footX-.5,m.axisZ+sign*1.7)>0,'flared slab width');
    assert(blocked(m.faceX-.15,m.axisZ+sign*(m.pierHalf-.2)),'solid porch pier');
    assert(!blocked(m.stopX+.08,m.axisZ+sign*.47),'clear door recess');
    const visitor=move({x:railX,z:m.axisZ},0,sign*5);
    assert(Math.abs(visitor.z-m.axisZ)<railWidth,'cannot cross iron rail');
  }
  const approach=[[-35.1,34.3],[m.footX+1,m.axisZ],[m.landingX,m.axisZ],[m.stopX+.12,m.axisZ]];
  const east=walk('War Memorial from the mapped walk',approach);
  assert(Math.abs(east.y-eye-m.rise)<1e-6);
  move(east,-4,0);assert(east.x>=m.stopX&&east.x<m.stopX+.12,'east door must stop entry');
  walk('War Memorial exit',approach.slice().reverse());
  assert(blocked(m.doorX,m.axisZ));
  const landing=pose(3);landAt(landing,nav,m.wallX-1,m.axisZ);
  assert(!landing.flying&&!blocked(landing.x,landing.z)&&landing.x>m.footX);
  assert.equal(placeLabel(landing),'War Memorial');
  landAt(landing,nav,m.stopX+.12,m.axisZ);assert(Math.abs(landing.y-east.y)<1e-6);
  for(const hz of [15,30,60,144]){
    const visitor=pose(6);
    for(let i=0;i<3*hz;i++){
      const before=visitor.y;
      advance(visitor,nav,{forward:1,fast:true},1/hz);
      assert(Math.abs(visitor.y-before)<.41/hz,'smooth step-free ascent');
    }
    assert(visitor.x>=m.stopX&&visitor.x<m.stopX+.12,'War Memorial preset should lead to threshold');
    assert(Math.abs(visitor.y-east.y)<1e-6);
    for(let i=0;i<2*hz;i++)advance(visitor,nav,{forward:-1,fast:true},1/hz);
    assert(visitor.x>m.footX&&visitor.y===eye);
  }
  // Holding forward at the default angle should reach the doors, not slide
  // sideways off the stair, even with coarse updates and the run modifier.
  for(const hz of [15,30,60,144]){
    const p=pose(0);let maxRise=0;
    for(let i=0;i<13*hz;i++){
      const before=p.y;advance(p,nav,{forward:1,fast:true},1/hz);
      maxRise=Math.max(maxRise,p.y-before);
    }
    assert(p.z<19&&p.z>18&&Math.abs(p.y-5.13)<1e-4);
    assert(maxRise<3.5/hz);
    for(let i=0;i<4*hz;i++)advance(p,nav,{forward:-1,fast:true},1/hz);
    assert(p.z>40&&p.y===eye);
  }
  for(const [i,x,z,h,vfov] of [[0,2,-12,57,50],[1,2,-12,57,50],[2,-61.7,65.1,66.5,57]]){
    const p=pose(i),distance=Math.hypot(p.x-x,p.z-z),half=vfov*Math.PI/360;
    assert(Math.atan2(h-p.y,distance)<p.pitch+half-.025,'tip outside view '+i);
    assert(Math.atan2(-p.y,distance)>p.pitch-half,'ground outside view '+i);
  }
  {
    const p=pose(0);move(p,150*Math.sin(p.yaw),-150*Math.cos(p.yaw));
    assert(p.z>18&&p.z<19,`arrival stopped at ${p.x},${p.z}`);
    assert(!blocked(p.x,p.z));
  }
  const lateral=move({x:2,z:26},12,0);assert(lateral.x<4.6&&lateral.x>3.5);
  const fromSide=move({x:-9,z:26},12,0);assert(fromSide.x< -.6);
  for(let x=-105;x<98;x+=6.43)for(let z=-44;z<277;z+=6.13){
    const p=pose(3);landAt(p,nav,x,z);assert(!p.flying&&!blocked(p.x,p.z));assert.equal(p.y,eye+floor(p.x,p.z));
    const [u,v]=worldPoint(...mapPoint(x,z));assert(Math.hypot(x-u,z-v)<1e-8);
  }
  for(const [x,z] of [[2,-12],[-61.7,65.1],[2,19],[2,25],[-61.7,76]]){
    const p=pose(3);p.x=x;p.z=z;
    advance(p,nav,{lift:-1},15);assert(p.y>=flyMin(x,z));
    landAt(p,nav,p.x,p.z);assert(!blocked(p.x,p.z));
    assert.equal(p.y,eye+floor(p.x,p.z));
    if(z<10)assert.deepEqual([p.x,p.z],[2,32]);
    if(z===65.1)assert.deepEqual([p.x,p.z],[-61.7,76]);
  }
  const frames=[15,30,60,144].map(hz=>{
    const p=pose(0);for(let j=0;j<2*hz;j++)advance(p,nav,{forward:1,turn:.3},1/hz);return p;
  });
  for(const p of frames)assert(Math.hypot(p.x-frames[0].x,p.z-frames[0].z)<.001);
  // The visible 2x control covers exactly twice the ground, at any frame rate,
  // and never carries a visitor through a door, stair edge, rail or trunk.
  for(const hz of [15,30,60,144]){
    const far=pace=>{const p=pose(0);for(let j=0;j<4*hz;j++)advance(p,nav,{forward:1,pace},1/hz);return Math.hypot(p.x-5.6,p.z-112)};
    assert(Math.abs(far(1)-4*speed.walk)<.01&&Math.abs(far(2)-2*far(1))<.02,'2x pace at '+hz);
    for(const fast of [false,true]){
      const door=pose(0);for(let j=0;j<16*hz;j++)advance(door,nav,{forward:1,pace:2,fast},1/hz);
      assert(door.z<19&&door.z>18&&Math.abs(door.y-5.13)<1e-4,'2x to the Main doors at '+hz);
      for(const i of [0,2,5,6])for(const tall of [false,true]){const s=standAt(i,tall);assert(!blocked(s.x,s.z)&&placeLabel(s)===placeLabel(pose(i)),`stop ${i+1} moved somewhere else`)}
      // From the phone's stop, a step to the side, straight ahead still ends at the door.
      const near=standAt(6);assert(!blocked(near.x,near.z));for(let j=0;j<6*hz;j++)advance(near,nav,{forward:1,pace:2,fast},1/hz);assert(near.x<-43&&Math.abs(near.z-32)<.75,`stopped on the ramp at ${near.x.toFixed(2)},${near.z.toFixed(2)}`);
      const ramp=pose(6);for(let j=0;j<4*hz;j++)advance(ramp,nav,{forward:1,pace:2,fast},1/hz);
      assert(ramp.x>=m.stopX&&ramp.x<m.stopX+.12,'2x to the memorial threshold');
      const [tx,tz]=trees[0],bark=pose(0);Object.assign(bark,{x:tx,z:tz+5,yaw:0});
      if(!blocked(bark.x,bark.z)){for(let j=0;j<2*hz;j++){advance(bark,nav,{forward:1,pace:2,fast},1/hz);assert(!blocked(bark.x,bark.z),'2x into a trunk')}}
    }
    // Eased starts and stops: same distance at each rate, short stop, no creep.
    const s={},p=pose(0);let at=0;
    for(let j=0;j<2*hz;j++)advance(p,nav,glide(s,{forward:1},1/hz),1/hz);
    const mid=Math.hypot(p.x-5.6,p.z-112);assert(Math.abs(mid-speed.walk*(2-.11))<.03,'eased start '+hz+' '+mid);
    for(let j=0;j<hz;j++){at=p.z;advance(p,nav,glide(s,{},1/hz),1/hz)}
    assert(at===p.z&&s.forward===0,'comes to rest');
    assert(Math.hypot(p.x-5.6,p.z-112)-mid<.3,'stops within a step');
  }
  // A clipped shrub or trunk met off-centre must not trap a visitor.
  let slid=0,tried=0;
  for(const [x,z,r] of (land.solids||[]).filter(s=>s[2]>=.45&&s[2]<.8))for(const off of [-.3,.3]){
    const p={x:x+off,z:z+3,y:eye};if(blocked(p.x,p.z)||blocked(x+off,z-3))continue;
    tried++;for(let j=0;j<90;j++){advance(Object.assign(p,{yaw:0,pitch:0}),nav,{forward:1,pace:2},1/60);assert(!blocked(p.x,p.z))}
    if(p.z<z-1)slid++;
  }
  assert(tried>6&&slid/tried>.6,`shrubs trap visitors: passed ${slid} of ${tried}`);
  // Going up from anywhere stays in bounds, clears the roofs and, from beside
  // a building, looks at the Main Building.
  for(let x=-110;x<=101;x+=13)for(let z=-46;z<=277;z+=13){
    const q=rise({x,z,y:eye,yaw:2,pitch:0});assert(q.flying&&q.y>=flyMin(q.x,q.z)&&q.x>=-111&&q.x<=102&&q.z<=278+95);
    if(z<75){const a=Math.atan2(2-q.x,q.z+12);assert(Math.abs(q.yaw-a)<.05)}
  }
  // Going up from the first view keeps the whole Dome in the picture.
  {const q=rise(pose(0)),far=Math.hypot(q.x-2,q.z+12);assert(Math.atan2(62.7-q.y,far)<q.pitch+43*Math.PI/360-.02,'statue cropped')}
  // Upright phones: dome and spire both inside a 390 x 844 frame.
  {const q=pose(4,true),half=Math.atan(Math.tan(32.5*Math.PI/180)*390/844);
   for(const [x,z] of [[2,-12],[BASILICA.axis,BASILICA.towerZ]])assert(Math.abs(Math.atan2(x-q.x,q.z-z)-q.yaw)<half-.03,'landmark outside the portrait frame')}
  // A map tap never leaves the visitor facing a wall when there is a way out.
  let faced=0,tight=0;
  for(let x=-105;x<=98;x+=11)for(let z=-44;z<=274;z+=11){
    const p={x:0,z:0};landAt(p,nav,x,z);const a=openHeading(nav,p.x,p.z,Math.atan2(2-p.x,p.z+12));faced++;
    let r=1.5;while(r<6&&!blocked(p.x+Math.sin(a)*r,p.z-Math.cos(a)*r))r+=.5;if(r<4){let most=0;for(let i=0;i<48;i++){let k=.5;const h=i*Math.PI/24;while(k<30&&!blocked(p.x+Math.sin(h)*k,p.z-Math.cos(h)*k))k+=.25;most=Math.max(most,k)}assert(most<6,`faces a wall at ${p.x},${p.z} with ${most} m open elsewhere`);tight++}
  }
  assert(faced>500&&tight<6,`${tight} of ${faced} map taps land in a tight corner`);assert.equal(pins.length,places.length);
  // Names follow what is in front of you between the two buildings.
  assert.equal(placeLabel({x:-22,z:45,yaw:-1.5}),'Basilica');assert.equal(placeLabel({x:-22,z:45,yaw:.4}),'Main Building');
  const still=pose(0);advance(still,nav,{turn:1},.5);assert.equal(still.x,5.6);assert.equal(still.z,112);
  console.log(process.env.PLAN_ONLY?'Plan only (landmark meshes excluded):':'Landmark mesh rays passed;', 'forward starts, stairs, OSM route, Basilica court and War Memorial ramp and returns, collision sweeps, safe landings, map round-trip, 15-144 Hz;',trees.length,'trees,',land.solids?.length??0,'props');
}
