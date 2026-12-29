// Basilica of the Sacred Heart. Original procedural model from photographs,
// set inside its mapped footprint. South is +z, tower axis x=-61.7. Not surveyed.
import {thinUprights} from './stability.mjs';
import * as THREE from "three";
import {Kit,archLine,band,quadLine,circle,rect,ngon,offset,slab,geometryOf,
  turned,stone,gold,plain} from "./landmark-kit.mjs";
import {agedBrick,agedStone,agedSlate,archBrick,voussoir,louvre,pictorial,ringGeo,mouldGeo,mosaicMaterial,sheetGeo,timber,turnedStone,compact,release} from "./basilica-finish.mjs";
import {BASILICA} from "./landmark-plan.mjs";
import {addWarMemorial} from "./war-memorial.mjs";

const {min,max}=Math;
// {memorial:false} lets the caller build the porch itself, one frame later.
export {addWarMemorial};
export function addBasilica(scene,{memorial=true}={}){
  const k=new Kit("Basilica",{
    brick:agedBrick(), eave:agedBrick({eave:12.7}), ring:archBrick(), cap:agedStone(0xb5a484,{noise:.24}),
    base:agedStone(0xb9ac93,{joints:.4}), sand:agedStone(0xa08463,{joints:.44,noise:.26}), arch:voussoir(0xc6b594), mould:turnedStone(0xbdac8f,{noise:.16}),
    paint:stone(0xc3a997,{noise:.18,rough:.8}), frame:stone(0x89746a,{noise:.16,rough:.8}),
    roof:agedSlate(0x5d525b), spire:agedSlate(0x504e58), lead:plain(0x3f4145,.5,.3),
    copper:stone(0x7f9a90,{noise:.2}), louver:plain(0xa78e80,.8), slat:louvre(), dark:plain(0x1d1b1b,.95),
    glass:pictorial(), door:timber(0x8a4d22), rail:timber(0x432513,.6), wood:timber(0x5f3417), under:plain(0x2a2422,.95), mosaic:mosaicMaterial(), brass:plain(0x7d6a42,.45,.5),
    iron:plain(0x24262a,.5,.4), dial:plain(0xf1e9da,.6), gold:gold(0xffbf49,.27)
  });
  const X=BASILICA.axis, C=BASILICA.core, TZ=BASILICA.towerZ, HALF=BASILICA.naveHalf, ZS=BASILICA.naveSouth;
  const EAVE=12.7, RIDGE=23.7;
  const boxes=list=>list.flatMap(([a,b,c,d,e,g])=>slab(quadLine(a,b,c,d),e,g));

  /* -------------------------------------------------------- pointed windows */
  // Tracery sits on the springing line (y=0) and reaches down h meters.
  function lights(hw,h,rise,n){
    const t=hw/1.5, v=rise/2.6, holes=[];
    if(n===1) return [archLine(0,-h+.06,hw-.1,0,rise-.14,9)];
    const lance=(c,w,top)=>archLine(c*t,-h+.07,w*t,-.05*v,top*v,7);
    if(n===3){
      for(const c of [-.98,0,.98]) holes.push(lance(c,.42,.62));
      holes.push(circle(0,1.40*v,.60*Math.min(t,v),22));
      for(const s of [-1,1]) holes.push(circle(s*.78*t,.86*v,.21*Math.min(t,v),14));
    }else{
      for(const c of [-.73,.73]) holes.push(lance(c,.62,.98));
      holes.push(circle(0,1.42*v,.55*Math.min(t,v),22));
    }
    return holes;
  }
  let bay=0;
  function gothic(f,u,sill,hw,h,rise,{n=2,fill="glass",deep=.42,frame="cap",label=true,crown=false}={}){
    const key=[hw,h,rise,n].join(), spring=sill+h, full=archLine(0,-h,hw,0,rise,10), v=rise/2.6, t=hw/1.5;
    if(fill==="mosaic") f.put(k.geo("mosaic"+(u>0),()=>sheetGeo(full,u>0?0:.375,u>0?.375:.75,0,1)),"mosaic",u,spring,-deep+.12);
    else{
      f.put(k.geo("tr"+key,()=>geometryOf(slab(full,0,.17,lights(hw,h,rise,n)))),"frame",u,spring,-deep+.05);
      bay++; const tone=(bay*.6180339)%1;
      f.put(k.geo("fill"+key,()=>{ const g=geometryOf(slab(full,0,0)),q=g.attributes.uv; for(let i=0;i<q.count;i++) q.setX(i,q.getX(i)+2*n); return g; }),
        fill==="glass"?"glass":"dark",u,spring,-deep-(fill==="glass"?0:.3),1,1,1,0,fill==="glass"?[tone,tone,tone]:undefined);
    }
    if(fill==="louver"){
      const slat=k.geo("scallop",()=>{ const g=new THREE.PlaneGeometry(1,.30),p=g.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,p.getY(i)>0?-.06:.06); g.computeVertexNormals(); return g; });
      for(let y=.13;y<h+rise*.30;y+=.27) f.put(slat,"slat",u,sill+y,-deep-.1,y<h?2*hw-.1:2*hw*.94,1,1);
      f.box("frame",u-hw,u+hw,sill+h*.5-.07,sill+h*.5+.07,-deep,-deep+.24);
      for(let i=-1;i<=1;i++){ const R=.6*Math.min(t,v),l=Math.sqrt(R*R-(i*R*.5)**2),y=spring+1.4*v;
        f.box("frame",u+i*R*.5-.02,u+i*R*.5+.02,y-l,y+l,-deep-.02,-deep+.06); f.box("frame",u-l,u+l,y+i*R*.5-.02,y+i*R*.5+.02,-deep-.02,-deep+.06); }
    }else if(h>2.6&&fill==="glass"){                       // saddle bars
      for(let y=1;y<h;y+=1.05) f.box("iron",u-hw,u+hw,sill+y-.012,sill+y+.012,-deep+.01,-deep+.05);
    }
    // Brick orders, as on the building: a gauged ring on the wall face and one
    // stepped order inside it, with stone only at the imposts, key and sill.
    f.put(k.geo("order"+key,()=>ringGeo([hw-.10,rise-.13],[hw+.01,rise+.01],-h,-.13,.24)),"ring",u,spring,0);
    if(label){
      const w=hw>1?.36:.24;
      f.put(k.geo("ring"+key,()=>ringGeo([hw,rise],[hw+w,rise+w*1.15],-.01,.028,.03)),"ring",u,spring,0);
      f.put(k.geo("key"+key+crown,()=>geometryOf(slab(crown?[[-.19,rise-.08],[0,rise+.02],[.19,rise-.08],[.39,rise+.22],[0,rise+.46],[-.39,rise+.22]]:[[-.13,rise-.03],[.13,rise-.03],[.25,rise+w*1.15+.02],[0,rise+w*1.15+.24],[-.25,rise+w*1.15+.02]],-.1,.06))),frame,u,spring,0);
      for(const y of h>3.4?[0,-h*.47]:[0]) for(const s of [-1,1]){ const c=u+s*(hw+.17); f.box(frame,c-.2,c+.2,spring+y-.17,spring+y+.15,-.12,.05); }
    }
    f.box(frame,u-hw-.2,u+hw+.2,sill-.2,sill-.05,-.3,.19); f.box(frame,u-hw-.12,u+hw+.12,sill-.05,sill,-.3,.1);
    return archLine(u,sill,hw,spring,rise,10);
  }
  // Blind arcade cut into a stone band, under the tower's west and south lights.
  function niches(f,u0,u1,y0,y1){
    const n=Math.round((u1-u0)/.392),p=(u1-u0)/n;        // 13 slim niches, as counted on the front
    f.add("cap",slab(quadLine(u0,u1,y0,y1),0,.14,Array.from({length:n},(_,i)=>archLine(u0+(i+.5)*p,y0+.07,.078,y0+(y1-y0)*.60,.13,3))));
    f.box("base",u0,u1,y0,y1,0,.03); f.box("cap",u0,u1,y1,y1+.14,0,.24); f.box("cap",u0,u1,y0-.13,y0,0,.2);
  }
  // Arcaded corbel table, the small rhythm that runs under every eave.
  function corbels(f,u0,u1,y,m="brick",w=.62){
    const n=Math.max(1,Math.round((u1-u0)/w)), g=k.geo("corbel",()=>geometryOf(slab(band(
      [[.31,.0],[.31,.86],[-.31,.86],[-.31,0]],archLine(0,0,.2,.36,.3,5)),0,.2)));
    for(let i=0;i<n;i++) f.put(g,m,u0+(i+.5)*(u1-u0)/n,y,0,(u1-u0)/n/.62,1,1);
    f.box("cap",u0,u1,y+.84,y+1.02,0,.27);
  }

  /* --------------------------------------------- buttresses and pinnacles */
  function weather(f,u,w,y,out,inn,h,m="cap"){           // sloped set-off
    const a=u-w/2-.05,b=u+w/2+.05,o=out+.07;
    f.box(m,a,b,y-.14,y,inn-.05,o);
    k.quad(m,f.P(a,y,o),f.P(b,y,o),f.P(b,y+h,inn),f.P(a,y+h,inn));
    for(const s of [a,b]) k.tri(m,f.P(s,y,o),f.P(s,y+h,inn),f.P(s,y,inn));
  }
  function gablet(f,u,w,y,d,h=w*.95,m="cap"){              // tiny gable on a pier face
    f.add(m,slab([[u-w/2-.07,y],[u+w/2+.07,y],[u,y+h]],d-.5,d+.1));
    f.add("brick",slab([[u-w/2+.16,y+.1],[u+w/2-.16,y+.1],[u,y+h-.28]],d+.1,d+.115));
  }
  function buttress(f,u,w,stages,mat="brick"){
    stages.forEach(([y0,y1,d,gab],i)=>{
      const next=stages[i+1]?.[2]??-.02;
      f.box(mat,u-w/2,u+w/2,y0,y1,-.25,d);
      weather(f,u,w,y1,d,next,(d-next)*1.2+.1);
      if(gab) gablet(f,u,w,y1-.25,d,w*.9);
    });
    f.box("base",u-w/2-.09,u+w/2+.09,0,.8,-.2,stages[0][2]+.09);
  }
  function fleuron(x,z,y,s=1,m="paint"){
    const f=k.frame(x,z,0,1); f.col(m,0,y-.15*s,y+.62*s,0,.045*s);
    f.box(m,-.2*s,.2*s,y+.22*s,y+.33*s,-.06*s,.06*s); f.box(m,-.06*s,.06*s,y+.22*s,y+.33*s,-.2*s,.2*s);
    for(const [a,b,c] of [[-.2,.32,0],[.2,.32,0],[0,.32,.2],[0,.32,-.2],[0,.62,0],[0,.02,0]])
      f.put("ball",m,a*s,y+b*s,c*s,.085*s,.1*s,.085*s);
  }
  function needle(m,x,z,y,h,a0,a1,n=8){                    // truncated octagonal spire
    k.sweep(m,ngon(x,z,1,n),[[a0-1,y],[a1-1,y+h]]);
  }
  function pinnacle(x,z,y,w,shaft,h,{base="brick"}={}){
    const o=ngon(x,z,w/2); k.sweep(base,o,[[0,y],[0,y+shaft]]);
    const t=y+shaft;
    k.sweep("paint",o,[[-.02,t-.12],[.09,t],[.15,t+.16],[.15,t+.3],[-.02,t+.42]]);
    for(const f of k.edges(offset(o,.02))) f.add("paint",slab([[-w*.21,t+.3],[w*.21,t+.3],[0,t+.3+w*.62]],-w*.2,.05));
    needle("paint",x,z,t+.35,h,w*.44,.045); fleuron(x,z,t+h+.2,Math.min(1,w*.8));
  }
  function goldCross(x,z,y,h,m="gold"){
    const f=k.frame(x,z,0,1), w=h*.034;
    f.box(m,-w,w,y,y+h,-w,w); f.box(m,-h*.29,h*.29,y+h*.62,y+h*.62+2*w,-w,w);
    f.put("ball",m,0,y,0,w*2,w*2,w*2);
  }

  /* ----------------------------------------------------------------- tower */
  const square=rect(X-C,X+C,TZ-C,TZ+C), tower=k.edges(square), GT=34.7, PT=31.9;
  tower.forEach((f,i)=>{
    const front=i===0, back=i===2, gh=y=>2.95*(GT-y)/(GT-30.3), holes=[];
    if(!back) holes.push(gothic(f,0,8.95,1.42,3.95,2.65,{n:3,fill:"louver",deep:.5}));
    holes.push(gothic(f,0,19.95,1.5,5.0,3.0,{n:3,fill:"louver",deep:.5}));
    if(front) holes.push(archLine(0,.48,2.05,3.45,3.0,12));
    else if(!back) holes.push(gothic(f,0,2.6,.62,2.3,1.25,{n:1}));
    f.wall("brick",[[-C,0],[C,0],[C,PT],[gh(PT),PT],[0,GT],[-gh(PT),PT],[-C,PT]],holes,.55);
    k.quad("cap",f.P(-gh(PT),PT,-.35),f.P(gh(PT),PT,-.35),f.P(0,GT,-.35),f.P(0,GT,-.35));
    // steep raked gable around the bell stage: dark weathering over pale coping
    for(const s of [-1,1]){
      f.bar("cap",s*3.02,30.2,0,GT-.02,.34,-.35,.42); f.bar("lead",s*3.12,30.48,0,GT+.28,.13,-.4,.5);
      f.bar("mould",s*2.62,30.0,0,GT-.72,.44,-.02,.13); f.box("mould",s*2.75-.3,s*2.75+.3,29.72,30.12,-.02,.13);
      f.box("cap",s*2.95-.24,s*2.95+.24,29.85,30.3,-.05,.42);
      f.add("dark",slab([[s*2.0,31.65],[s*2.72,31.65],[s*2.72,30.95]],.0,.03));
      f.bar("paint",s*1.95,31.7,s*2.78,31.7,.1,0,.12);f.bar("paint",s*2.76,31.7,s*2.76,30.85,.1,0,.12);
      f.bar("paint",s*1.92,31.7,s*2.78,30.85,.1,0,.12);
      // corner piers, stepping back as they rise
      buttress(f,s*(C-.34),1.72,[[0,11.6,.98],[11.6,18.9,.84,true],[18.9,26.6,.58],[26.6,PT-.4,.42]]);
    }
    corbels(f,-C+1.2,C-1.2,18.15);
    if(front) niches(f,-C+1.2,C-1.2,8.04,8.58); else if(!back) corbels(f,-C+1.2,C-1.2,7.7);
    // low gabled piers at the foot of every buttress
    if(!back) for(const s of [-1,1]){ const u=s*(C-.34),w=front?1.22:1.4,d=1.5;
      f.box("brick",u-w/2,u+w/2,0,4.35,.5,d); f.box("base",u-w/2-.1,u+w/2+.1,0,.82,.5,d+.1);
      f.add("mould",slab([[u-w/2-.09,4.28],[u+w/2+.09,4.28],[u+w/2+.09,4.42],[u,5.62],[u-w/2-.09,4.42]],.6,d+.03));
      for(const q of [-1,1]) f.bar("cap",u+q*(w/2+.13),4.36,u,5.72,.17,.55,d+.14);
      f.put("ball","cap",u,5.74,d-.02,.13,.15,.2); }
    for(const s of [-1,1]) f.box("cap",min(s*2,s*C),max(s*2,s*C),PT-.05,PT+.12,-.2,.16);
  });
  tower.forEach((f,i)=>{ for(const [a,b] of i?[[-C,C]]:[[-C,-2.6],[2.6,C]]) f.box("base",a,b,0,1,-.1,.12); });
  k.sweep("paint",square,[[.12,PT+.1],[-.75,PT+1.25],[-.95,PT+1.3]]); k.cap("lead",offset(square,-.95),PT+1.3);
  for(const f of k.edges(offset(square,-.1))){             // open parapet between the pinnacles
    for(const y of [.35,1.12]) f.box("paint",-2.5,2.5,PT+y,PT+y+.12,-.08,.08);
    for(let i=-6;i<=6;i++) f.box("paint",i*.4-.055,i*.4+.055,PT+.4,PT+1.15,-.05,.05);
  }
  for(const a of [-1,1]) for(const b of [-1,1]){
    const x=X+a*(C-.12),z=TZ+b*(C-.12);
    k.sweep("brick",rect(x-.72,x+.72,z-.72,z+.72),[[0,PT-1.2],[0,PT+.42]]);
    k.sweep("paint",rect(x-.72,x+.72,z-.72,z+.72),[[0,PT+.35],[.1,PT+.42],[.1,PT+.56],[-.2,PT+.9]]);
    for(const f of k.edges(rect(x-.72,x+.72,z-.72,z+.72))) gablet(f,0,1.3,PT-.15,.1,1.05,"paint");
    pinnacle(x,z,PT+.5,1.16,2.55,3.55);
  }

  /* South portal, from the 2013 straight-on photograph: brown sandstone gable,
     a flush ring of pale voussoirs, three moulded orders on foliate capitals. */
  {
    const f=tower[0], S0=3.45, RT=1.46, oak=(hw,y0=.48)=>archLine(0,y0,hw,S0,hw*RT,14), FD=.74;
    f.add("sand",slab([[-2.62,.40],[2.62,.40],[2.62,6.1],[0,8.38],[-2.62,6.1]],0,FD,[oak(2.42,.42)]));
    f.put(k.geo("vous",()=>ringGeo([2.13,2.13*RT],[2.44,2.44*RT],-.0,0,.4,14)),"arch",0,S0,FD+.03);
    for(const s of [-1,1]){
      f.box("base",min(s*2.13,s*2.6),max(s*2.13,s*2.6),.48,S0-.12,0,FD+.02);
      f.box("cap",min(s*2.12,s*2.66),max(s*2.12,s*2.66),S0-.14,S0+.03,0,FD+.09);
      f.bar("cap",s*2.5,6.2,0,8.54,.27,-.02,FD+.22); f.bar("cap",s*2.36,6.12,0,8.24,.09,.4,FD+.12);
      f.box("cap",s*2.52-.18,s*2.52+.18,6.03,6.32,-.02,FD+.22);
    }
    f.put("ball","cap",0,8.62,FD-.1,.17,.2,.26);
    // Six orders: a capped shaft then a finer roll, three times over, each in its own
    // quirk with a hollow behind. Profile runs from the flat ring in to the timber.
    const prof=[[2.13,FD+.03],[2.128,FD-.045]], W=.25, DD=.395, orders=[0,1,2].map(o=>[2.13-o*W,FD-.02-o*DD]);
    const roll=(h,d,r,a,b,n)=>{ prof.push(prof.at(-1)); const e=prof.length; for(let i=0;i<=n;i++){ const t=(a+(b-a)*i/n)*Math.PI/180; prof.push([h+r*Math.cos(t),d+r*Math.sin(t)]); } prof.splice(e,0,prof[e]); prof.push(prof.at(-1)); };   // doubled points keep the quirks sharp
    for(const [h,d] of orders){
      roll(h-.068,d-.088,.060,25,222,8); prof.push([h-.122,d-.150],[h-.126,d-.186]);
      roll(h-.152,d-.214,.026,75,235,4); prof.push([h-.172,d-.262],[h-.196,d-.306],[h-.228,d-.326],[h-.246,d-.326],[h-W+.001,d-DD+.02]);
    }
    prof.push([1.352,FD-3*DD],[1.35,-.64]);
    f.put(k.geo("orders",()=>mouldGeo(prof,.46-S0,RT,14)),"mould",0,S0,0);
    const capital=k.geo("capital",()=>turned([[.088,0],[.12,.03],[.12,.055],[.085,.075],[.095,.17],[.13,.27],[.165,.31],[.165,.36]],12));
    for(let o=0;o<3;o++) for(const s of [-1,1]){
      const u=s*(orders[o][0]-.068),d=orders[o][1]-.088;
      f.put(capital,"mould",u,S0-.29,d,.66,.84,.66); f.put(k.geo("abacus",()=>turned([[.09,0],[.108,.012],[.108,.035],[.098,.05],[.06,.056]],12)),"mould",u,S0-.005,d);
      for(let i=0;i<7;i++){ const a=i/7*6.283; f.put("ball","mould",u+Math.sin(a)*.078,S0-.11+(i%2)*.045,d+Math.cos(a)*.078,.024,.046,.024); }
      f.box("mould",u-.085,u+.085,.48,.72,d-.09,d+.085); f.put(k.geo("foot",()=>turned([[.14,0],[.14,.04],[.115,.07],[.125,.1],[.09,.14]],12)),"mould",u,.72,d,.62,.8,.62);
    }
    // timber: frame, intersecting tracery over clear leaded glass, carved rail
    const G=-.72;
    f.add("dark",slab(oak(1.4),G-.35,G-.35)); f.add("glass",slab(oak(1.28,3.4),G-.05,G-.05));
    f.add("wood",slab(band(oak(1.36),oak(1.19)),G-.1,G+.2));
    const bow=(c,y,r=.62)=>f.add("wood",slab(band(archLine(c,y,.405,y,r,6),archLine(c,y,.355,y,r-.065,6)),G-.02,G+.09));
    for(const c of [-.8,0,.8]) bow(c,S0+.08); for(const c of [-.4,.4]) bow(c,S0+.70,.7);
    f.box("wood",-1.22,1.22,3.0,3.5,G-.1,G+.12); f.box("rail",-1.16,1.16,3.09,3.38,G+.1,G+.125);
    for(let i=-6;i<=6;i++) f.put("box","door",i*.18,3.235,G+.13,.12,.12,.02,Math.PI/4);
    f.box("door",-1.2,1.2,3.43,3.5,G+.1,G+.17); f.box("door",-1.2,1.2,2.98,3.05,G+.1,G+.17);
    const D=G+.04;
    for(const s of [-1,1]){
      f.box("door",min(s*.012,s*1.19),max(s*.012,s*1.19),.5,2.98,D-.08,D);
      const p=(m,o,a,b)=>f.add(m,slab(o.map(([x,y])=>[s*x,y]),D+a,D+b)), inset=o=>{ p("rail",o,0,.006); };
      inset([[.13,2.62],[1.07,2.36],[1.07,2.62],[.13,2.88]].map(([x,y])=>[x,y]));
      f.bar("wood",s*.13,2.9,s*1.07,2.64,.035,D,D+.03); f.bar("wood",s*.13,2.6,s*1.07,2.34,.035,D,D+.03);
      for(const c of [.36,.84]){ inset(archLine(c,1.3,.155,2.0,.28,6)); f.add("wood",slab(band(archLine(s*c,1.27,.19,2.0,.34,6),archLine(s*c,1.27,.15,2.0,.275,6)),D,D+.035));
        f.box("wood",s*c-.19,s*c+.19,1.24,1.29,D,D+.035); }
      for(const [x,y] of [[-.05,0],[.05,0],[0,.055],[0,-.055]]) f.put("ball","rail",s*.6+x,1.08+y,D,.045,.045,.018);
      inset([[.14,.92],[.5,.92],[.14,.66]]); inset([[1.06,.92],[.7,.92],[1.06,.66]]); inset([[.24,.58],[.96,.58],[.6,.86]]);
      f.bar("wood",s*.14,.62,s*.56,.95,.04,D,D+.03); f.bar("wood",s*1.06,.62,s*.64,.95,.04,D,D+.03); f.box("iron",s*.09-.02,s*.09+.02,1.32,1.75,D+.02,D+.07);
      f.box("iron",min(s*.04,s*1.17),max(s*.04,s*1.17),.52,.62,D,D+.012);
    }
    f.box("rail",-.012,.012,.5,2.98,D-.02,D+.004);
    // hanging lantern under the crown, wrought iron around pale glass
    { const d=.05,y=4.15; f.col("iron",0,y+.72,5.35,d,.012); f.put(k.geo("lamp",()=>new THREE.CylinderGeometry(.125,.105,.5,6)),"glass",0,y+.32,d);
      for(let i=0;i<6;i++){ const a=i*Math.PI/3+Math.PI/6; f.col("iron",Math.sin(a)*.135,y+.02,y+.66,d+Math.cos(a)*.135,.013); }
      for(const [h,r] of [[.05,.145],[.23,.135],[.41,.14],[.6,.155]]) f.put(k.geo("hoop",()=>new THREE.CylinderGeometry(1,1,1,6,1,true)),"iron",0,y+h,d,r,.035,r);
      f.put(k.geo("lid",()=>new THREE.ConeGeometry(.17,.2,6)),"iron",0,y+.72,d); }
    // papal tiara over crossed keys, the sign of a basilica
    { const d=FD+.05,y=7.28; f.put(k.geo("tiara",()=>turned([[.085,0],[.1,.03],[.12,.1],[.125,.17],[.1,.27],[.05,.35],[.0,.39]],12)),"iron",0,y+.12,d,1,1,.55);
      for(const h of [.15,.25,.35]) f.box("iron",-.13+(h>.3?.03:0),.13-(h>.3?.03:0),y+h-.012,y+h+.012,d-.02,d+.085);
      f.put("ball","iron",0,y+.55,d,.026,.04,.026);
      for(const s of [-1,1]){ f.bar("iron",s*-.2,y-.2,s*.27,y+.24,.045,d-.02,d+.03); f.box("iron",s*.25-.07,s*.25+.07,y+.2,y+.33,d-.02,d+.025);
        f.put(k.geo("bow",()=>new THREE.TorusGeometry(.075,.022,6,14)),"iron",s*-.24,y-.25,d); } }
    // Bronze plaques on the front piers: seen in the 2013 photograph but not legible
    // there, so they stay blank.
    const pf=1.5; f.box("brass",-3.41-.24,-3.41+.24,1.55,1.92,pf,pf+.03); f.box("brass",3.41-.24,3.41+.24,1.55,1.92,pf,pf+.03);
    // The cornerstone, from Nheyob's close view (REFERENCES.md): 18, a cross over two
    // crossed anchors in an oval, 71. It is as wide as its pier and sits on the base.
    { const y=.82,H=.56,D=pf+.032,oval=(a,b,n=28)=>Array.from({length:n},(_,i)=>{ const t=i*2*Math.PI/n; return [3.41+a*Math.cos(t),y+H*.49+b*Math.sin(t)]; });
      const cx=3.41,cy=y+H*.49, at=(m,o,a,b)=>f.add(m,slab(o.map(([p,q])=>[cx+p,cy+q]),D+a,D+b));
      f.add("cap",slab(quadLine(cx-.623,cx+.623,y,y+H),.9,D,[oval(.188,.222)])); f.add("sand",slab(oval(.19,.224),D-.05,D-.027));
      f.add("cap",slab(band(oval(.186,.22).concat([oval(.186,.22)[0]]),oval(.160,.193).concat([oval(.160,.193)[0]])),D-.0275,D+.006));
      for(const s of [-1,1]){                              // anchors: ring, stock, shank, arms
        const [ax,ay,bx,by]=[s*.103,.092,-s*.078,-.098], l=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/l,uy=(by-ay)/l;
        f.bar("cap",cx+ax,cy+ay,cx+bx,cy+by,.024,D-.0275,D-.008+s*.004);
        f.put(k.geo("anchorRing",()=>new THREE.TorusGeometry(.021,.008,5,12)),"cap",cx+ax-ux*.018,cy+ay-uy*.018,D-.018);
        f.bar("cap",cx+ax+ux*.05-uy*.036,cy+ay+uy*.05+ux*.036,cx+ax+ux*.05+uy*.036,cy+ay+uy*.05-ux*.036,.021,D-.0275,D-.006);
        const arc=r=>Array.from({length:9},(_,i)=>{ const t=(-62+124*i/8)*Math.PI/180,c=Math.cos(t),q=Math.sin(t); return [bx-ux*.066+r*(ux*c-uy*q),by-uy*.066+r*(uy*c+ux*q)]; });
        at("cap",band(arc(.078),arc(.056)),-.0275,-.010);
        for(const e of [0,8]){ const [p,q]=arc(.067)[e]; at("cap",[[p-ux*.034,q-uy*.034],[p+uy*.022,q-ux*.022],[p-uy*.022,q+ux*.022]],-.0275,-.006); }
      }
      f.box("cap",cx-.020,cx+.020,cy-.165,cy+.165,D-.0275,D+.004); f.box("cap",cx-.086,cx+.086,cy+.062,cy+.104,D-.0275,D+.0035);
      const cut=(p,q,P,Q)=>{ f.bar("sand",cx+p,cy+q,cx+P,cy+Q,.013,D,D+.001); f.bar("under",cx+p-.002,cy+q+.002,cx+P-.002,cy+Q+.002,.005,D,D+.002); };
      cut(-.466,.068,-.466,-.066); cut(-.478,.062,-.462,.068);                                    // 1
      for(const [a,b] of [[.062,.006],[-.006,-.066]]){ cut(-.404,a,-.338,a); cut(-.404,b,-.338,b); cut(-.402,a,-.402,b); cut(-.340,a,-.340,b); }   // 8
      cut(.322,.064,.412,.064); cut(.408,.064,.334,-.078); cut(.450,.066,.450,-.080);              // 71
    }
    f.add("lead",slab([[-3.61,.98],[-3.41,.92],[-3.21,.98],[-3.21,1.3],[-3.33,1.36],[-3.41,1.46],[-3.49,1.36],[-3.61,1.3]],pf,pf+.03));
    k.mats.uprights=thinUprights(k.mats.iron);
    // bowed steps and their wrought rails
    const S=BASILICA.steps, hw=(S.x1-S.x0)/2, face=S.z1-TZ-C, run=(S.z1-S.z0)/S.count;
    for(let i=0;i<S.count;i++){
      const y0=i*S.rise,y1=(i+1)*S.rise,front=face-i*run,q=Array.from({length:17},(_,j)=>{ const u=hw*(j/8-1); return [u,front-S.bow*(u/hw)**2]; });
      for(let j=1;j<17;j++){ const [a,c]=q[j-1],[b,e]=q[j];
        k.quad("base",f.P(a,y0,c),f.P(b,y0,e),f.P(b,y1,e),f.P(a,y1,c)); k.quad("mould",f.P(a,y1,c),f.P(b,y1,e),f.P(b,y1,-.75),f.P(a,y1,-.75)); }
      for(const s of [-1,1]) k.quad("base",f.P(s*hw,y0,front-S.bow),f.P(s*hw,y0,0),f.P(s*hw,y1,0),f.P(s*hw,y1,front-S.bow));
    }
    k.quad("mould",f.P(-2.05,.486,.72),f.P(2.05,.486,.72),f.P(2.05,.486,-.74),f.P(-2.05,.486,-.74));
    for(const s of [-1,1]){
      const at=t=>[S.rail[0]+(S.rail[2]-S.rail[0])*t,S.rail[1]+(S.rail[3]-S.rail[1])*t], floor=t=>{ const [u,z]=at(t); return S.rise*Math.max(0,Math.min(S.count,(S.z1-z-S.bow*(u/hw)**2)/run)); };
      const W=(t,y)=>{ const [u,z]=at(t); return f.P(s*u,y,z-TZ-C); }, top=t=>.95+.48*(1-t);
      for(const t of [0,1]) k.rod("iron",W(t,floor(t)),W(t,top(t)),.022);
      k.rod("iron",W(0,top(0)),W(1,top(1)),.024); k.rod("iron",W(0,top(0)-.82),W(1,top(1)-.82),.014);
      for(let i=1;i<14;i++) k.rod("uprights",W(i/14,top(i/14)-.82),W(i/14,top(i/14)),.0085,k.boxG);
      k.rod("iron",W(1,top(1)),W(1.09,top(1)-.03),.024); k.rod("iron",W(1.09,top(1)-.03),W(1.09,top(1)-.22),.02);
    }
  }

  /* clock stage: painted octagon with four gabled clock faces */
  const oct=a=>ngon(X,TZ,a), CB=PT+1.2, CT=39.1;
  k.sweep("paint",oct(2.62),[[.2,CB-.2],[.2,CB+.5],[.05,CB+.62],[.05,CT-.5],[.2,CT-.35],[.28,CT-.1],[.28,CT+.08],[-.1,CT+.3]]);
  k.edges(oct(2.67)).forEach((f,i)=>{
    if(i%2){                                              // diagonal faces: slim louvered lancet
      f.add("dark",slab(archLine(0,34.7,.5,37,1,8),0,.02));
      for(let y=34.9;y<37.7;y+=.28) f.box("slat",-.44,.44,y,y+.2,.02,.07);
      f.add("paint",slab(band(archLine(0,34.6,.66,37,1.22,8),archLine(0,34.6,.48,37,.98,8)),0,.16));
      return;
    }
    const g=f.at(0,.42), hw=1.42, base=38.75, top=42.35;
    const holes=[[-.56,0],[.56,0]].map(([u])=>archLine(u,34.55,.42,36.25,.72,7));
    g.wall("paint",[[-hw,CB-.2],[hw,CB-.2],[hw,base],[0,top],[-hw,base]],[archLine(0,34.35,1.13,37.55,1.75,10)],.24);
    g.add("paint",slab(archLine(0,34.35,1.13,37.55,1.75,10),-.4,-.24,holes));
    for(const u of [-.56,.56]){ g.box("dark",u-.45,u+.45,34.5,37.1,-.6,-.58);
      for(let y=35.35;y<36.85;y+=.235) g.put("box","slat",u,y,-.36,.8,.2,.05);
      f.box("frame",u-.42,u+.42,34.5,35.2,.42-.42,.42-.3); for(const [a,b] of [[-.11,0],[.11,0],[0,.12],[0,-.12]]) for(const q of [-.2,.2]) g.add("dark",slab(circle(u+q+a*.7,34.86+b*.8,.07,7),-.225,-.22)); }
    g.add("paint",slab(band(archLine(0,34.2,1.32,37.55,2.0,10),archLine(0,34.2,1.12,37.55,1.74,10)),0,.14));
    for(const u of [-.75,0,.75]) g.add("dark",slab(circle(u,33.75,.17,10),0,.015));
    for(const s of [-1,1]){
      k.quad("paint",g.P(s*hw,CB-.2,0),g.P(s*hw,CB-.2,-1.8),g.P(s*hw,base,-1.8),g.P(s*hw,base,0));
      k.quad("spire",g.P(s*(hw+.08),base+.05,.05),g.P(s*(hw+.08),base+.05,-2.6),g.P(0,top+.1,-2.6),g.P(0,top+.1,.05));
      g.bar("paint",s*(hw+.12),base-.12,0,top+.12,.2,-.2,.2);
    }
    { const [x,,z]=g.P(0,0,.02); fleuron(x,z,top+.15,.85); }
    // dial
    const cy=37.98; g.add("iron",slab(circle(0,cy,.93,40),-.24,-.13)); g.add("dial",slab(circle(0,cy,.84,40),-.13,-.115));
    for(let j=0;j<12;j++){ const a=j*Math.PI/6,s=Math.sin(a),c=Math.cos(a);
      g.bar("iron",.60*s,cy+.60*c,.76*s,cy+.76*c,j%3?.045:.075,-.12,-.10); }
    g.bar("iron",-.07,cy-.05,.34,cy+.24,.07,-.11,-.085); g.bar("iron",.02,cy-.12,-.1,cy+.66,.045,-.1,-.075);
  });
  oct(2.98).forEach(([x,z])=>{                             // slender pinnacles beside each dial
    const p=rect(x-.21,x+.21,z-.21,z+.21);
    k.sweep("paint",p,[[.1,CB-.2],[.1,CB+1.6],[0,CB+1.8],[0,CT+.55],[.09,CT+.65],[.09,CT+.85],[0,CT+.95]]);
    for(const f of k.edges(offset(p,.02))) f.add("paint",slab([[-.24,CT+.6],[.24,CT+.6],[0,CT+1.15]],-.1,.05));
    needle("paint",x,z,CT+.8,2.75,.21,.03,4); fleuron(x,z,CT+3.5,.62);
  });

  /* two-part slate spire with pale ribs and an arcaded collar */
  function ribs(y0,y1,a0,a1,r){ const e=ngon(X,TZ,a0),t=ngon(X,TZ,a1); e.forEach(([x,z],i)=>k.rod("paint",[x,y0,z],[t[i][0],y1,t[i][1]],r)); }
  needle("spire",X,TZ,CT+.1,11.3,2.72,1.44); ribs(CT+.1,CT+11.4,2.74,1.46,.075);
  const one=oct(1), at=list=>list.map(([r,y])=>[r-1,y]), Q=50.35;
  k.sweep("paint",one,at([[1.4,Q-.15],[1.82,Q+.22],[1.82,Q+.42],[1.62,Q+.5],[1.62,Q+1.58],[1.78,Q+1.66],[1.86,Q+1.84],[1.86,Q+2.0],[1.36,Q+2.25]]));
  for(const f of k.edges(oct(1.62))){ f.add("dark",slab(archLine(0,Q+.6,.34,Q+.98,.42,7),0,.012));
    f.add("paint",slab(band(archLine(0,Q+.55,.46,Q+.98,.56,7),archLine(0,Q+.55,.33,Q+.98,.41,7)),0,.1));
    f.box("paint",-.03,.03,Q+.6,Q+1.35,0,.06); }
  needle("spire",X,TZ,Q+2.15,8.35,1.34,.42); ribs(Q+2.15,Q+10.5,1.36,.43,.06);
  k.sweep("paint",one,at([[.4,60.7],[.74,61.05],[.80,61.2],[.80,61.36],[.54,61.5],[.5,62.05],[.6,62.15],[.6,62.28],[.3,62.55],[.12,63.05],[0,63.1]]));
  for(const f of k.edges(oct(.5))) f.add("paint",slab([[-.21,61.4],[.21,61.4],[0,62.0]],0,.12));
  goldCross(X,TZ,62.95,66.4-62.95);

  /* ------------------------------------------------- roofs and long walls */
  const gz=(x,z,nx,nz)=>k.frame(x,z,nx,nz);
  function ridgeRoof(f,half,eave,ridge,a,b,over=.62){      // f looks along the ridge; a..b are depths
    const drop=over*(ridge-eave)/half;
    for(const s of [-1,1]) k.quad("roof",f.P(s*(half+over),eave-drop+.32,a),f.P(s*(half+over),eave-drop+.32,b),
      f.P(0,ridge+.32,b),f.P(0,ridge+.32,a));
    // A single sheet that casts on itself shimmers, so a hidden one below casts.
    for(const s of [-1,1]) k.quad("under",f.P(s*(half+.1),eave-.06,a),f.P(s*(half+.1),eave-.06,b),f.P(0,ridge-.12,b),f.P(0,ridge-.12,a));
    f.box("lead",-.13,.13,ridge+.24,ridge+.44,a,b);
    for(const s of [-1,1]) f.box("lead",s*(half+over)-.09,s*(half+over)+.09,eave-drop+.13,eave-drop+.33,a,b);
  }
  function coping(f,half,eave,ridge,cross=1.5){
    for(const s of [-1,1]){
      f.bar("cap",s*(half+.5),eave-.05,0,ridge+.62,.42,-.55,.26); 
      f.box("cap",s*half-.42,s*half+.42,eave-.75,eave+.12,-.55,.4);
      f.bar("brick",s*(half-.3),eave-.7,0,ridge-.75,.24,0,.1);
    }
    const [x,,z]=f.P(0,0,-.1); fleuron(x,z,ridge+.85,cross);
  }
  const nave=gz(X,0,0,1);
  ridgeRoof(nave,HALF,EAVE,RIDGE,8.4,ZS-.15);

  // south gable either side of the tower
  {
    const f=gz(X,ZS,0,1), holes=[];
    for(const s of [-1,1]){
      holes.push(gothic(f,s*6.35,4.65,.72,2.1,1.35,{n:1,fill:"mosaic"})); holes.push(gothic(f,s*6.35,1.05,.62,1.0,1.05,{n:1}));
      holes.push(circle(s*6.35,10.1,.62,20));
      f.add("glass",slab(circle(s*6.35,10.1,.64,20),-.3,-.3));
      f.add("cap",slab(circle(s*6.35,10.1,.86,22),0,.13,[circle(s*6.35,10.1,.6,22)]));
      f.add("frame",slab(circle(s*6.35,10.1,.63,24),-.28,-.18,[circle(s*6.35,10.1,.15,8),...Array.from({length:8},(_,i)=>circle(s*6.35+.38*Math.cos(i*Math.PI/4),10.1+.38*Math.sin(i*Math.PI/4),.125,8))]));
      // stepped arcade that climbs the rake
      for(let i=0;i<6;i++){ const u=s*(HALF-1.2-i*.66), y=EAVE-.12+(i+.35)*.66*(RIDGE-EAVE)/HALF;
        f.add("brick",slab(band([[u+.33,y],[u+.33,y+1.15],[u-.33,y+1.15],[u-.33,y]],archLine(u,y,.2,y+.45,.3,5)),0,.17)); }
    }
    f.wall("brick",[[-HALF,0],[HALF,0],[HALF,EAVE],[0,RIDGE],[-HALF,EAVE]],holes,.36);
    coping(f,HALF,EAVE,RIDGE,.6); f.box("base",-HALF,HALF,0,.9,0,.12); 
    for(const s of [-1,1]) f.box("cap",s*4.2,s*8.3,4.1,4.28,0,.12);
  }

  /* octagonal corner turrets */
  for(const s of [-1,1]){
    const x=X+s*(HALF+.05),z=ZS-.25,o=ngon(x,z,1.12);
    k.edges(o).forEach((f,i)=>{
      const slit=[[3.2,1.0],[7.3,1.1],[14.9,1.1],[17.6,.9]].filter((_,j)=>(i+j)%2===0||i===0);
      f.wall("brick",quadLine(-f.len/2,f.len/2,0,20),slit.map(([y,h])=>archLine(0,y,.17,y+h,.3,5)),.22);
      f.add("glass",slab(quadLine(-.3,.3,2.5,19.5),-.2,-.2));
      f.add("dark",slab(archLine(0,20.6,.27,21.7,.5,6),.06,.07));
      f.add("paint",slab(band(archLine(0,20.55,.44,21.7,.72,6),archLine(0,20.55,.26,21.7,.48,6)),.02,.15));
      f.add("paint",slab([[-.52,22.05],[.52,22.05],[0,23.45]],-.35,.17));
      f.add("dark",slab(circle(0,22.5,.13,10),.17,.18));
    });
    k.sweep("base",o,[[.12,0],[.12,.9],[0,1.05]]);
    for(const y of [4.15,12.35,16.6]) k.sweep("cap",o,[[0,y-.1],[.12,y],[.12,y+.16],[0,y+.3]]);
    k.sweep("paint",o,[[0,19.6],[.2,19.95],[.34,20.05],[.34,20.25],[.1,20.4],[.02,20.45],[.02,22.2],[.18,22.3]]);
    ngon(x,z,1.2).forEach(([a,b])=>{ k.rod("paint",[a,20.4,b],[a,22.2,b],.075); k.rod("paint",[a,22.1,b],[a,23.35,b],.055); fleuron(a,b,23.25,.34); });
    needle("spire",x,z,22.5,7.0,1.08,.13); ngon(x,z,1.09).forEach(([a,b],i)=>k.rod("paint",[a,22.5,b],[x+(a-x)*.12,29.5,z+(b-z)*.12],.04));
    k.sweep("paint",ngon(x,z,.1),[[.02,29.2],[.17,29.45],[.17,29.65],[.04,29.85],[0,30.6]]); fleuron(x,z,30.75,1.35);
  }

  // long walls: tall two-light windows between stepped buttresses, corbelled eave
  const step=[[0,4.4,1.12],[4.4,10.1,.72]];
  function flank(s,z0,z1,n,half,skip=[]){
    const mid=(z0+z1)/2,len=z1-z0,f=gz(X+s*half,mid,s,0),p=len/n,holes=[];
    for(let i=0;i<n;i++) if(!skip.includes(i)) holes.push(gothic(f,(i+.5-n/2)*p,3.1,1.18,4.7,2.15,{n:2}));
    f.wall("eave",quadLine(-len/2,len/2,0,EAVE),holes,.42);
    for(let i=0;i<=n;i++) buttress(f,(i-n/2)*p*(i===0||i===n?.985:1),.86,step,"eave");
    corbels(f,-len/2,len/2,EAVE-1.35,"eave"); f.box("cap",-len/2,len/2,EAVE-.35,EAVE-.02,0,.45);
    for(let i=1;i<n;i+=3){ const u=(i-n/2)*p+.56; f.col("lead",u,.25,EAVE-.3,.1,.055); for(const y of [2.4,5.6,8.8]) f.box("lead",u-.09,u+.09,y,y+.07,0,.17); }
    f.box("base",-len/2,len/2,0,.9,0,.1); f.box("cap",-len/2,len/2,2.62,2.8,0,.12);
  }
  for(const s of [-1,1]){
    flank(s,37.9,ZS-1.1,5,HALF); flank(s,6.5,26,4,HALF+.3,s>0?[1,2,3]:[1,2,3]);
    // triangular roof vents, one over each of the five bays on either slope
    const slope=(RIDGE-EAVE)/HALF;
    for(const z of [0,1,2,3,4].map(i=>37.9+(ZS-39)*(i+.5)/5)){
      const u=s*5.7,y=RIDGE-5.7*slope+.35, f=gz(X+u,z,s,0);
      f.add("dark",slab([[-.62,y+.18],[.62,y+.18],[0,y+1.35]],.02,.06));
      for(const t of [-1,1]){ f.bar("copper",t*.86,y+.02,0,y+1.6,.17,-.1,.26);
        k.tri("copper",f.P(t*.9,y,.24),f.P(0,y+1.66,.24),f.P(0,y+1.66,-1.45)); }
      f.box("copper",-.85,.85,y-.06,y+.12,-.2,.24);
      for(let j=1;j<4;j++) f.box("louver",-.55+j*.14,.55-j*.14,y+j*.26,y+j*.26+.08,.03,.14);
    }
  }

  /* -------------------------------------------------------------- transept */
  const TH=5.72,TC=32,TR=23.1;                          // buttresses leave a 10.0 m bay
  for(const s of [-1,1]){
    const TX=s>0?BASILICA.memorial.wallX-X:17.15, f=gz(X+s*TX,TC,s,0);
    ridgeRoof(f,TH,EAVE,TR,-TX,-.1,.55);
    // The east front carries the 1924 War Memorial porch, so its great window
    // starts above a blind arcade and two lancets flank the porch.
    const east=s>0, rose=circle(0,17.6,1.15,28);
    const holes=[east?gothic(f,0,10.56,1.95,2.2,3.0,{n:3,deep:.55}):gothic(f,0,4.3,2.25,5.4,3.9,{n:3,deep:.55}),rose];
    for(const u of east?[-3.22,3.22]:[-4.05,4.05]) holes.push(east?gothic(f,u,4.0,.84,2.75,1.5,{n:2,crown:true}):gothic(f,u,3.1,.6,2.9,1.15,{n:1}));
    f.wall("brick",[[-TH,0],[TH,0],[TH,EAVE],[0,TR],[-TH,EAVE]],holes,.45);
    const petals=Array.from({length:8},(_,i)=>circle(.70*Math.cos(i*Math.PI/4),17.6+.70*Math.sin(i*Math.PI/4),.23,12));
    f.add("glass",slab(rose,-.4,-.4)); f.add("paint",slab(rose,-.38,-.22,[...petals,circle(0,17.6,.3,14)]));
    f.add("cap",slab(circle(0,17.6,1.46,30),0,.16,[circle(0,17.6,1.12,30)]));
    
    if(!east) f.box("cap",-TH,TH,3.6-.9,3.6-.7,0,.12); f.box("base",-TH,TH,0,.9,0,.12);
    coping(f,TH,EAVE,TR,1.5);
    for(const u of [-TH+.15,TH-.15]){
      buttress(f,u,1.15,[[0,5,1.05,true],[5,11.4,.72]]);
      const [x,,z]=f.P(u,0,.05); k.sweep("brick",rect(x-.6,x+.6,z-.6,z+.6),[[0,EAVE-2],[0,EAVE+.5]]);
      pinnacle(x,z,EAVE+.4,1.12,1.5,3.1);
    }
    for(const t of [-1,1]){
      const w=TX-HALF, g=gz(X+s*(HALF+w/2),TC+t*TH,0,t);
      g.wall("eave",quadLine(-w/2,w/2,0,EAVE),[gothic(g,0,3.1,1.05,4.7,2.0,{n:2})],.42);
      corbels(g,-w/2,w/2,EAVE-1.35,"eave"); g.box("cap",-w/2,w/2,EAVE-.35,EAVE-.02,0,.42);
      g.box("base",-w/2,w/2,0,.9,0,.1); buttress(g,s*t*(w/2-.5),1.0,step,"eave");
    }
  }

  /* ------------------------------------- choir, chapels and the north apse */
  {
    const W=HALF+.3, end=[[X+W,6.6],[X+5.2,1.2],[X-5.2,1.2],[X-W,6.6]], apex=[X,RIDGE+.32,8.4];
    for(let i=0;i<3;i++){
      const [a,b]=end[i],[c,d]=end[i+1],l=Math.hypot(c-a,d-b),f=gz((a+c)/2,(b+d)/2,-(d-b)/l,(c-a)/l);
      f.wall("eave",quadLine(-l/2,l/2,0,EAVE),(i===1?[-2.6,2.6]:[0]).map(u=>gothic(f,u,8.0,.8,1.9,1.4,{n:1})),.4);
      corbels(f,-l/2,l/2,EAVE-1.35,"eave"); f.box("cap",-l/2,l/2,EAVE-.35,EAVE-.02,0,.42);
      k.tri("roof",f.P(-l/2-.3,EAVE-.35,.6),f.P(l/2+.3,EAVE-.35,.6),apex);
    }
    for(const s of [-1,1]) k.tri("roof",[X+s*(W+.6),EAVE-.4,9],[X+s*(W+.6),EAVE-.4,6.3],apex);
    const chapel=(x,z,a,h,r)=>{
      const o=ngon(x,z,a);
      for(const f of k.edges(o)){
        f.wall("brick",quadLine(-f.len/2,f.len/2,0,h),[gothic(f,0,2.6,.62,h-5.0,1.05,{n:1})],.36);
        corbels(f,-f.len/2,f.len/2,h-1.05,"brick",.5);
      }
      k.sweep("base",o,[[.1,0],[.1,.9],[0,1]]); k.sweep("cap",o,[[.2,h-.05],[.4,h],[.4,h+.2],[.2,h+.3]]);
      k.spire("roof",offset(o,.36),h+.2,r,x,z); fleuron(x,z,h+r+.1,1);
      o.forEach(([u,v])=>k.rod("cap",[u,0,v],[u,h-.2,v],.2));
    };
    for(const s of [-1,1]) for(const z of [8.0,17.4]) chapel(X+s*(HALF+1.5),z,3.05,7.2,4.6);
    chapel(X-1.4,-2.6,4.1,8.4,5.6);
  }
  const group=k.build(scene);
  for(const m of group.children) if(m.name==="Basilica / roof"&&!m.isInstancedMesh) m.castShadow=false;
  release(compact(group));
  if(memorial) addWarMemorial(scene);
  return group;
}
