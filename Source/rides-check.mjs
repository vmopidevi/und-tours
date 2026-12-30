import assert from 'node:assert/strict';
import {bounds,floor} from './navigation.mjs';
import {MAIN,BASILICA} from './landmark-plan.mjs';
import {flights} from './terrain.mjs';
import {rides,newRide,drive,fits,mount,dismount} from './rides/drive.mjs';

const free={blocked:()=>false},fast={throttle:1,boost:1},back={throttle:-1};
let ids=['scooter','cart'];const m=BASILICA.memorial;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const near=(x,y,tol=.001)=>assert(Math.abs(x-y)<tol,`${x} vs ${y}`);
const start=(id,x=0,z=180,yaw=0)=>newRide(id,{x,z,yaw});

function handling(id){
  const light=id==='scooter',s=rides[id];
  for(const [input,v] of [[{throttle:1},light?7.2:6.2],[fast,light?8.6:7.4],[back,light?-1.25:-2.2]]){
    const r=start(id);
    drive(r,free,input,5);near(r.v,v);
    drive(r,free,input,2,()=>false);
    assert(Math.abs(r.v)<Math.abs(v)&&r.bump>0);
  }
  const samples=[];
  for(const hz of [15,30,60,144]){
    const r=start(id);
    for(let t=0;t<12;t++){
      const input={throttle:t<10?1:-1,steer:t<5?.88:-.7,boost:t>3,brake:t===9};
      for(let i=0;i<hz/3;i++)drive(r,free,input,1/hz);
      if(hz===15)samples.push({...r});
      else assert(distance(r,samples[t])<.05,`${id} drift at ${hz} Hz, t=${t+1}/3`);
    }
  }
  // Measure curvature at the rear axle from actual positions and headings.
  for(const dir of [1,-1]){
    const r=start(id),input={steer:1,throttle:dir*(light?.2:.6)};
    const axle=()=>({x:r.x-s.wheelbase*.5*Math.sin(r.yaw),z:r.z+s.wheelbase*.5*Math.cos(r.yaw)});
    drive(r,free,input,3);
    const a=axle(),yaw=r.yaw;
    drive(r,free,input,.5);
    const angle=r.yaw-yaw;
    assert(angle*dir>0);
    near(distance(axle(),a)/(2*Math.abs(Math.sin(angle/2))),light?.95/Math.tan(.98):3,.015);
  }
  const r=start(id);
  drive(r,free,{...fast,steer:1},4);
  if(light)assert(r.lean>.36&&r.lean<.45);
  else assert(r.roll<-.05&&r.slip>.1);
  drive(r,free,{brake:1},.4);assert(r.pitch<-.03);
  drive(r,free,{brake:1},2);assert(Math.abs(r.slip)+Math.abs(r.roll)+Math.abs(r.lean)<.005);
  const wall={blocked:(_x,z)=>z<=170};
  const square=start(id);drive(square,wall,fast,4);
  assert(square.hit>0&&Math.abs(square.v)<.01&&fits(id,wall,square.x,square.z,0));
  drive(square,wall,back,3);assert(square.z>174&&square.hit<.001);
  const glance=start(id,0,174,.98);drive(glance,wall,fast,3);
  assert(glance.x>7&&glance.v>0&&fits(id,wall,glance.x,glance.z,glance.yaw));
  drive(glance,wall,{...fast,steer:1},1);assert(glance.yaw>1.1);
  for(const offset of [-.3,.3]){
    const post={blocked:(x,z)=>x*x+(z-174)**2<1},p=start(id,offset);
    for(let i=0;i<75;i++){
      drive(p,post,fast,1/15);
      assert(fits(id,post,p.x,p.z,p.yaw));
    }
    assert(p.z<172&&Math.abs(p.x)<1.6);
  }
}

function checkExit(nav,r){
  const q=dismount(r,nav);
  assert(distance(q,r)<=3&&!nav.blocked(q.x,q.z)&&q.yaw===r.yaw);
  // Independent trace from the ride to the exit, including railings.
  for(let i=1;i<6;i++)assert(!nav.blocked(r.x+(q.x-r.x)*i/6,r.z+(q.z-r.z)*i/6));
}
function clear(nav,r){
  const sn=Math.sin(r.yaw),cs=Math.cos(r.yaw);
  for(const [u,f] of rides[r.id].probes){
    const x=r.x+cs*u+sn*f,z=r.z+sn*u-cs*f;
    assert(!nav.blocked(x,z));
    if(floor(x,z)>0)assert(r.id==='scooter'&&x>=m.stopX&&x<m.footX&&Math.abs(z-m.axisZ)<2.2);
  }
  assert.equal(r.y,floor(r.x,r.z));
}
function stairs(nav,id){
  for(const [axis,foot] of [[MAIN.axis,MAIN.stair.z1],[BASILICA.axis,BASILICA.steps.z1]]){
    for(let j=0;j<40;j++){
      const a=(j-19.5)*Math.PI/48;
      let d=1.8;
      while(d<12&&!fits(id,nav,axis-d*Math.sin(a),foot+d*Math.cos(a),a))d+=.15;
      assert(d<12,'no clear approach');
      const r=start(id,axis-d*Math.sin(a),foot+d*Math.cos(a),a);
      r.v=rides[id].boost;
      for(let i=0;i<30;i++){
        drive(r,nav,fast,1/15);clear(nav,r);assert.equal(r.y,0);
        for(const side of [-1,0,1]){
          const f=rides[id].length/2,u=side*rides[id].width/2;
          assert.equal(floor(r.x+Math.sin(r.yaw)*f+Math.cos(r.yaw)*u,r.z-Math.cos(r.yaw)*f+Math.sin(r.yaw)*u),0);
        }
      }
    }
  }
  assert.equal(mount(id,nav,{x:MAIN.axis,z:26,yaw:0}),null);
  assert.equal(mount(id,nav,{x:MAIN.axis,z:20,yaw:0}),null);
}
function ramp(nav,id,pose){
  const r=newRide(id,pose(6));
  for(const input of [fast,back]){
    for(let i=0;i<(input===fast?3:9)*30;i++){
      const y=r.y;
      drive(r,nav,input,1/30);clear(nav,r);
      assert(Math.abs(y-r.y)<.017);
      if(input===back&&r.x>m.footX+1)break;
    }
    if(input===fast){
      if(id==='cart')assert(r.x>m.footX+rides.cart.length/2&&r.y===0);
      else assert(r.x<m.landingX&&r.y===m.rise);
      checkExit(nav,r);
    }
  }
  assert(r.x>m.footX&&r.y===0);
}
// The slope is open to rides. The steps on it are not, up or down.
function grotto(nav,id){
  for(const f of flights){
    const yaw=Math.atan2(f.b[0]-f.a[0],-(f.b[1]-f.a[1])),ux=Math.sin(yaw),uz=-Math.cos(yaw);
    assert.equal(mount(id,nav,{x:(f.a[0]+f.b[0])/2,z:(f.a[1]+f.b[1])/2,yaw}),null,'mounted on the steps');
    for(const [p,s] of [[f.a,1],[f.b,-1]]){
      const r=start(id,p[0]-ux*s*3.4,p[1]-uz*s*3.4,s>0?yaw:yaw+Math.PI);
      for(let i=0;i<90;i++){drive(r,nav,fast,1/30);clear(nav,r)}
      assert((r.x-p[0])*ux*s+(r.z-p[1])*uz*s<.1,'rode onto the steps');assert(r.y<0);checkExit(nav,r);
    }
  }
}
function edges(nav,id){
  const {west,east,north,south}=bounds;
  for(const [x,z,yaw] of [[west,north,-Math.PI/2],[east,north,Math.PI/2],[west,north,0],[west,south,Math.PI]]){
    const dx=Math.round(Math.sin(yaw)),dz=-Math.round(Math.cos(yaw));
    let lane;
    for(let t=5;t<(dx?south-north:east-west)-5;t+=3){
      const u=x+Math.abs(dz)*t,v=z+Math.abs(dx)*t;
      let d=7;
      for(;d>1.2;d-=.15)if(!fits(id,nav,u-dx*d,v-dz*d,yaw))break;
      if(d<=1.2){lane=start(id,u-dx*7,v-dz*7,yaw);break}
    }
    assert(lane,'edge lane');
    lane.v=rides[id].boost;
    let slowing=false;
    for(let i=0;i<60;i++){
      drive(lane,nav,fast,1/15);clear(nav,lane);
      if(lane.v>1&&lane.v<5)slowing=true;
      assert.equal(lane.hit,0);
    }
    assert(slowing&&lane.v===0&&Math.abs((lane.x-x)*dx+(lane.z-z)*dz)<1.3);
    drive(lane,nav,back,2);assert(lane.v<0);
  }
}
// Each ride can run on its own, so check-all.mjs can test them side by side.
export function run({nav,land,trees,places,pose},only){
  if(only){assert(ids.includes(only));ids=[only]}
  for(const id of ids){
    handling(id);stairs(nav,id);ramp(nav,id,pose);grotto(nav,id);edges(nav,id);
    for(let i=0;i<places.length;i++){
      const p=mount(id,nav,pose(i));
      assert(p);checkExit(nav,newRide(id,p));
    }
  }
  routes(nav,land,pose);
  randomDrives(nav,land,trees);
}

function routes(nav,land,pose){
  // Recover the same OSM south-walk vertices as setup(geo).route from the
  // generated path segments. Follow navigation-check's remaining waypoints.
  const south=[[3.70,263.52],[3.40,251.97],[3.05,240.86],[3.03,239.93],[2.68,233.19],
    [-1.38,154.47],[-1.70,131.96],[-.81,130.05]].map(([x,z])=>{
    const p=land.paths.flatMap(([a,b])=>[a,b]).find(([u,v])=>Math.hypot(x-u,z-v)<.01);
    assert(p,'missing south walk vertex');return p;
  });
  const way=[...south,[-2.6,127.6],[-3.5,124.6],[-3.5,121.6],[-2.5,118.7],[-.3,115.9],
    [1.3,114.9],[3.5,114],[5.8,113.6],[4,78],[2.3,39.1],[2,22]];
  const cross=[[2,24],[2.3,39.1],[-30.4,78.8],[-35.9,79.1],[-60.4,80],[-60.7,73.8],[-61.7,70.9]];
  const p=pose(2),portal=[[p.x,p.z],[-61.7,70.9]];
  for(const route of [way,cross,portal])for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i],yaw=Math.atan2(u-x,z-v),n=Math.ceil(Math.hypot(u-x,v-z)/.1);
    for(let j=0;j<=n;j++){
      const X=x+(u-x)*j/n,Z=z+(v-z)*j/n;
      // Leave the leading .42 m walker disc outside the first riser.
      if((Math.abs(X-MAIN.axis)<3&&Z<MAIN.stair.z1+1.59)||
         (Math.abs(X-BASILICA.axis)<3&&Z<BASILICA.steps.z1+1.59))continue;
      assert(fits('cart',nav,X,Z,yaw),`cart blocked on route at ${X},${Z}`);
      assert(fits('cart',nav,X,Z,yaw+Math.PI));
    }
  }
  // The collidable paired shrubs flank the central walk north of the
  // statue. Clip each row from the path side at boost and get clear.
  const rows=land.solids.filter(([x,z,r])=>x>-1&&x<9&&z>44&&z<111&&[.4,.5,.53].includes(r));
  assert(rows.length>=20);
  for(const id of ids)for(const [x,z] of rows){
    const side=x<2.3+.047*(z-39.1)?1:-1;
    const r=start(id,x+side*.64,z+3);
    assert(fits(id,nav,r.x,r.z,r.yaw));r.v=rides[id].boost;
    for(let j=0;j<45;j++){
      drive(r,nav,fast,1/15);clear(nav,r);
    }
    assert(r.z<z-2,`${id} caught at shrub ${x},${z}`);
  }
}

function randomDrives(nav,land,trees){
  let state=0x15217399;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const {west,east,north,south}=bounds,points=[];
  while(points.length<500){
    const x=west+random()*(east-west),z=north+random()*(south-north);
    if(!nav.blocked(x,z))points.push({x,z,yaw:random()*2*Math.PI});
  }
  const onPath=(x,z)=>land.onPath(x,z,0);
  assert(trees.length>0);
  for(const id of ids){
    const starts=[];
    let raised=0,cramped=0,exits=0;
    for(const p of points){
      const q=mount(id,nav,p);
      if(!q){
        if(floor(p.x,p.z)>0)raised++;
        else cramped++;
        continue;
      }
      assert(distance(p,q)<=2&&fits(id,nav,q.x,q.z,q.yaw));
      for(let j=1;j<=20;j++)assert(!nav.blocked(p.x+(q.x-p.x)*j/20,p.z+(q.z-p.z)*j/20));
      starts.push(q);
    }
    assert(starts.length>=200);
    for(const p of starts.slice(0,200)){
      const r=newRide(id,p);
      for(let i=0;i<30;i++){
        const input={throttle:random()<.18?-1:1,steer:random()<.25?0:random()*2-1,
          brake:random()<.045,boost:random()<.55};
        for(let j=0;j<4;j++){
          drive(r,nav,input,.25,onPath);
          clear(nav,r);checkExit(nav,r);
        }
      }
      // Try leaving under power. Test the exit from the exact final pose
      // if the attempted departure stalls or ends in another obstacle.
      const end={...r};
      drive(r,nav,r.v<0?back:fast,r.v<0?3:2,onPath);
      clear(nav,r);
      if(distance(r,end)<3){checkExit(nav,end);exits++}
    }
    console.log(id,'500 mounts, null',raised,'raised,',cramped,'without clearance;',
      '200 × 30 s, 24000 poses and exits,',exits,'escapes by dismount');
  }
}
