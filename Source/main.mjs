import {compact,agedBrick} from './basilica-finish.mjs';
// Main Building and Golden Dome. Modeled from photographs around the axis x=2.
// Not surveyed: heights are photo-derived. Drum, vault and statue follow the
// proportions in References/Photos/autumn.jpg, a long-lens view on the axis.
import * as THREE from "three";
import {Kit,archLine,band,quadLine,circle,rect,ngon,offset,slab,geometryOf,turned,
  stone,slate,plain} from "./landmark-kit.mjs";
import {MAIN} from "./landmark-plan.mjs";
import {portal,portalHole,portalVoid,doorNotch,dateStone,gableCross,pendant,stairRail,goldLeaf,sashGlass,sootRun,paintedStone,fuse,raised,varnished,broadHood} from "./main-details.mjs";

const EAVE=19;
export function addMain(scene){
  const cream=agedBrick(); cream.color.set(0xdac69c);    // same program as the Basilica walls
  const k=new Kit("Main Building",{
    brick:cream, brickHigh:cream, stain:sootRun(), stone:stone(0xcdbea4,{joints:.42}),
    roof:slate(0x4b4758,0x6c7f7c), panel:stone(0x787b80,{joints:.46,rough:.8}), glass:sashGlass(),
    gold:goldLeaf({cell:.40,base:45}), gilt:goldLeaf({rough:.36})
  });
  // Painted stone, timber and iron differ only by colour, so each family is
  // written under its own name here and fused into one material at the end.
  const FAMILY={
    stone:{cap:0xcfc3ad,post:0xbeb4a1,rail:0x918b80,trim:0xb59c84,hood:0x4b393a,frieze:0x6d625f,drum:0xa48676,
      lantern:0x9c7f70,date:0xd9dcd2,granite:0xa8a59d,step:0x8b8e90,header:0xc9a772,sash:0xb8a78e,etch:0x9c9a88,
      recess:0x2a2422,soffit:0x8a5834},
    timber:{oak:0x4c2719,door:0x9c4c26,leaf:0x703820},
    iron:{iron:0x202326,lead:0x464149}
  };
  for(const set of Object.values(FAMILY)) for(const m in set) k.mats[m]={userData:{}};
  let seed=1879; const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const X=MAIN.axis, [CX,CZ]=MAIN.dome;
  const pane=(f,g,u,y,d,tint)=>f.put(g,"glass",u,y,d,1,1,1,0,tint||[rnd(),rnd()<.4?.16+rnd()*.42:0,1]);
  const boxes=list=>list.flatMap(([a,b,c,d,e,g])=>slab(quadLine(a,b,c,d),e,g));

  /* ---------------------------------------------------------------- windows */
  // Round-headed sash set deep in the brick under a dark pointed hood.
  const REVEAL=.46;
  function sash(f,u,y,hw,h,rise,deep=.38){
    const key=[hw,h,rise].join();
    const line=(r,b=0)=>archLine(0,b,hw-r,h,Math.max(.03,rise-r),7), top=h+rise;
    pane(f,k.geo("pane"+key,()=>geometryOf(slab(line(0),0,0))),u,y,-deep);
    f.put(k.geo("sash"+key,()=>geometryOf([
      ...slab(band(line(-.02),line(.085,.09)),0,.1),
      ...boxes([[-hw,hw,0,.10,0,.11],[-hw,hw,top*.5-.045,top*.5+.045,0,.09],
        [-.026,.026,.05,top-.03,0,.055],
        [-hw,hw,top*.25-.018,top*.25+.018,0,.045],[-hw,hw,top*.76-.018,top*.76+.018,0,.045]])
    ])),"sash",u,y,-deep);
    f.put("box","cap",u,y-.09,.21-(deep+.2)/2,hw*2+.34,.18,deep+.2);
    if(y>3&&hw>.45) f.put(k.geo("run",()=>geometryOf(slab(quadLine(-.5,.5,-1,0),0,0))),"stain",u,y-.18,.012,hw*2+.5,1.15,1);
    return archLine(u,y,hw,y+h,rise,7);
  }
  function hood(f,u,y,hw,h,rise,out=.91,peak=1.44,leg=.78){
    f.put(k.geo(["hood",hw,h,rise,out,peak].join(),()=>geometryOf([
      ...slab(band(archLine(0,h-leg,out,h,peak,9),archLine(0,h-leg,hw+.015,h,rise+.015,7)),0,.17),
      ...slab(band(archLine(0,h-leg+.1,out+.07,h,peak+.09,9),archLine(0,h-leg+.1,out-.13,h,peak-.17,9)),.1,.29),
      ...boxes([[-out-.10,-hw+.02,h-leg-.14,h-leg+.05,0,.27],[hw-.02,out+.10,h-leg-.14,h-leg+.05,0,.27]])
    ])),"hood",u,y,0);
  }
  const floors=[[4.6,2.42],[9.55,2.4],[14.02,2.36]];
  function column(f,u,list=floors,bare=false){
    const holes=[];
    if(u.rows){ for(const [y,h,w,r] of u.rows) holes.push(sash(f,u.u,y,w,h,r,.2)); return holes; }
    if((list===floors||list.base)&&!bare){
      holes.push(sash(f,u,1.0,.62,1.5,.17));
      f.put(k.geo("lintel",()=>geometryOf(slab(band(archLine(0,1.5,.80,1.5,.36,6),
        archLine(0,1.5,.62,1.5,.17,6)),0,.05))),"cap",u,1,0);
    }
    for(const [y,h] of list){ holes.push(sash(f,u,y,.6,h,bare?.72:.55)); if(!bare) hood(f,u,y,.6,h,.55); }
    return holes;
  }

  /* ----------------------------------------------------------------- masses */
  const bracket=k.geo("bracket",()=>geometryOf(boxes([
    [-.1,.1,-.88,-.62,0,.17],[-.115,.115,-.64,-.34,0,.34],[-.125,.125,-.36,0,0,.62]])));
  // skip: index of an edge the moulding must not cross.
  function run(m,poly,profile,skip=-1){
    if(skip<0) return k.sweep(m,poly,profile);
    const rings=profile.map(([o,y])=>offset(poly,o).map(([x,z])=>[x,y,z]));
    for(let j=1;j<rings.length;j++) for(let i=0;i<poly.length;i++){ const n=(i+1)%poly.length;
      if(i!==skip) k.quad(m,rings[j-1][i],rings[j-1][n],rings[j][n],rings[j][i]); }
  }
  // the roof plane behind that gap starts at the gable wall (t0 up the slope)
  function hipGap(poly,y,inset,rise,skip,t0){
    const a=offset(poly,.86),b=offset(poly,.86-inset),L=(i,t)=>[a[i][0]+(b[i][0]-a[i][0])*t,y+rise*t,a[i][1]+(b[i][1]-a[i][1])*t];
    poly.forEach((_,i)=>{ const n=(i+1)%poly.length,t=i===skip?t0:0; k.quad("roof",L(i,t),L(n,t),L(n,1),L(i,1)); });
    k.cap("roof",b,y+rise);
  }
  const split=([a,b,c,d],x,half)=>[a,[x-half,a[1]],[x+half,a[1]],b,c,d];
  function cornice(poly,E,deep=1.5,skip=-1){
    const sweep=(m,p,q)=>run(m,p,q,skip);
    sweep("trim",poly,[[0,E-deep-.34],[.1,E-deep-.3],[.13,E-deep-.12],[.04,E-deep-.06]]);
    sweep("frieze",poly,[[.04,E-deep-.07],[.04,E-.45]]);
    sweep("trim",poly,[[.04,E-.56],[.16,E-.52],[.16,E-.42]]);
    sweep("hood",poly,[[.02,E-.44],[.72,E-.44],[.76,E-.3],[.93,E-.12],[.97,E+.06],[.80,E+.1]]);
    for(const [e,f] of k.edges(poly).entries()){
      if(e===skip) continue;
      const n=Math.max(1,Math.round((f.len-.3)/.94));
      for(let i=0;i<=n;i++) f.put(bracket,"trim",(i/n-.5)*(f.len-.3),E-.44,.04);
    }
  }
  // spec(nx,nz,len) returns window offsets along that face, or null to leave it blank.
  function mass(poly,spec,{eave=EAVE,roof=[6,5.1],m="brick",rows=floors,strings=true,course=poly,voids=[],gap=null,bare=false}={}){
    for(const f of k.edges(poly)){
      const [a,,c]=f.P(0,0,1),[b,,d]=f.P(0,0,0), us=spec(a-b,c-d,f.len,b,d)||[];
      f.wall(m,quadLine(-f.len/2,f.len/2,0,eave),[...us.flatMap(u=>column(f,u,rows,bare&&c-d<-.9)),...(c-d>.9?voids:[])],REVEAL);
    }
    k.sweep("stone",course,[[.0,3.28],[.13,3.34],[.13,3.66],[.05,3.76],[0,3.78]]);
    k.sweep("stone",poly,[[.07,0],[.07,.34],[0,.42]]);
    if(strings) k.sweep("cap",poly,[[0,13.56],[.055,13.58],[.055,13.76],[0,13.8]]);
    const cut=gap?split(poly,gap[0],gap[1]):poly;         // gap: centre, half width, wall face in front
    cornice(cut,eave,1.5,gap?1:-1);
    if(roof&&gap) hipGap(cut,eave+.08,roof[0],roof[1],1,(.86-(gap[2]-poly[0][1])+.05)/roof[0]);
    else if(roof) k.hip("roof",offset(poly,.86),eave+.08,roof[0],roof[1]);
  }
  const mirror=(poly,s)=>s>0?poly:poly.map(([x,z])=>[2*X-x,z]).reverse();
  const near=(v,w)=>Math.abs(v-w)<.1;

  /* ------------------------------------------------- roof and iron furniture */
  const fleur=k.geo("fleur",()=>{ const t=[],bar=(a,b,c,d,w=.011)=>{ const l=Math.hypot(c-a,d-b),x=-(d-b)/l*w,y=(c-a)/l*w;
      t.push(...slab([[a-x,b-y],[c-x,d-y],[c+x,d+y],[a+x,b+y]],0,0)); };
    const leaf=(x,y,a,b)=>t.push(...slab([[x+a,y],[x,y+b],[x-a,y],[x,y-b]],0,0));
    bar(-.21,.03,.21,.03,.014); bar(-.21,.20,.21,.20,.009); bar(0,.03,0,.40,.013);
    for(const s of [-1,1]){ bar(s*.21,.03,s*.21,.27,.011); leaf(s*.21,.30,.030,.045);
      bar(0,.20,s*.13,.06); bar(s*.13,.06,s*.21,.17); bar(0,.31,s*.075,.26); bar(s*.075,.26,s*.10,.33); }
    leaf(0,.42,.040,.075); leaf(-.055,.375,.028,.032); leaf(.055,.375,.028,.032); return geometryOf(t); });
  function crest(f,u0,u1,y,d,s=1){
    const n=Math.max(1,Math.round((u1-u0)/(.42*s)));
    for(let i=0;i<n;i++) f.put(fleur,"iron",u0+(i+.5)*(u1-u0)/n,y,d,(u1-u0)/n/.42,s,s);
  }
  const crestLoop=(poly,y,s)=>k.edges(poly).forEach(f=>crest(f,-f.len/2,f.len/2,y,0,s));
  function finial(x,z,y,h=1.75){
    const f=k.frame(x,z,0,1);
    f.col("iron",0,y-.3,y+h,0,.035); f.put("ball","iron",0,y+.1,0,.13,.16,.13);
    f.put("ball","iron",0,y+.42,0,.075,.1,.075);
    f.box("iron",-h*.24,h*.24,y+h*.70,y+h*.70+.07,-.03,.03);
    for(const [u,v] of [[-h*.24,h*.72],[h*.24,h*.72],[0,h]]) f.put("ball","iron",u,y+v,0,.07,.07,.07);
  }
  function dormer(f,u,y,wide=1){
    const w=.82*wide, F=f.at(u,0), [x,,z]=F.P(0,0,-1.05);
    F.wall("trim",quadLine(-w,w,y,y+2.75),wide>1.2
      ?[-.5,.5].map(c=>sash(F,c*w,y+.42,.4,1.55,.05,.12)):[sash(F,0,y+.42,.5,1.62,.05,.12)],.14);
    for(const s of [-1,1]){
      F.box("roof",s>0?w-.02:-w,s>0?w:-w+.02,y,y+2.75,-3.4,0);
      F.box("trim",s*w-.13,s*w+.13,y-.1,y+.32,-.1,.16);
      F.box("trim",s*w-.10,s*w+.10,y+.3,y+2.6,-.1,.09);
    }
    F.box("trim",-w-.12,w+.12,y+.2,y+.38,-.1,.2);
    const [nx,nz]=[F.P(0,0,1)[0]-F.P(0,0,0)[0],F.P(0,0,1)[2]-F.P(0,0,0)[2]];
    const P=(a,d)=>{const p=F.P(a,0,d);return [p[0],p[2]];};
    const lid=[P(-w-.22,.24),P(w+.22,.24),P(w+.22,-3.2),P(-w-.22,-3.2)];
    k.sweep("hood",lid,[[-.2,y+2.62],[0,y+2.66],[.05,y+2.88],[-.03,y+2.94]]);
    const top=F.P(0,y+2.9+1.75*Math.min(1.25,wide),-1.15);
    lid.forEach((p,i)=>{const q=lid[(i+1)%4];k.tri("roof",[p[0],y+2.92,p[1]],[q[0],y+2.92,q[1]],top);});
    F.add("hood",slab([[-w*.52,y+2.86],[w*.52,y+2.86],[0,y+3.55]],.0,.3));
    F.put("ball","iron",0,y+2.95+1.75*Math.min(1.25,wide),-1.15,.07,.2,.07);
  }

  /* --------------------------------------------------------- front pavilion */
  mass(rect(X-16.5,X+16.5,3.5,MAIN.faceOuter),(nx,nz)=>
    nz>.9?[-13.35,-9.9,9.9,13.35]:nz<-.9?[-13.2,13.2]:[nx*-5.05,nx*5.3],{roof:[5.4,5.2],gap:[X,8.2,MAIN.faceMid]});
  for(const s of [-1,1])
    mass(mirror([[X+14,13.7],[X+16.5,13.7],[X+18.2,12],[X+18.2,8],[X+16.5,6.3],[X+14,6.3]],s),
      (nx,nz,len)=>nx*s>.9?[-.92,.92]:nx*s>.5?[0]:null,{roof:[2.2,3.6]});
  const midRows=[[4.6,2.42],[9.55,2.45],[14.25,2.85]]; midRows.base=true;
  const mid=rect(X-8.2,X+8.2,5.2,MAIN.faceMid), ME=20.45;
  mass(mid,(nx,nz)=>nz>.9?[-5.75,5.75]:null,{eave:ME,roof:null,m:"brickHigh",rows:midRows,
    course:doorNotch(mid,X),voids:[portalVoid],gap:[X,3.6,MAIN.faceGable]});
  { const o=offset(mid,.86),y=ME+.08,top=[X,ME+8.38,10.6],z=o[0][1],t=(z-MAIN.faceGable+.05)/(z-10.6);
    const at=(x,t=0)=>[x,y+8.3*t,z+(10.6-z)*t],T=(a,b)=>k.tri("roof",a,b,top);
    T(at(o[0][0]),at(X-3.6)); T(at(X-3.6,t),at(X+3.6,t)); T(at(X+3.6),at(o[1][0]));
    for(let i=1;i<4;i++){ const [a,b]=o[i],[c,d]=o[(i+1)%4]; T([a,y,b],[c,y,d]); } }
  finial(X,10.6,ME+8.2,2);

  // The narrow gabled bay that carries the date stone.
  const g=k.frame(X,MAIN.faceGable,0,1), GW=3.6, GS=21.7, GA=26.05;
  {
    const holes=[portalHole];
    for(const u of [-.86,.86]){
      holes.push(sash(g,u,9.55,.6,2.45,.55)); hood(g,u,9.55,.6,2.45,.55,.85,1.26);
      holes.push(sash(g,u,14.05,.62,2.7,.56));
      holes.push(sash(g,u*.6,21.35,.33,1.12,.03,.2));
      holes.push(sash(g,u,.95,.6,1.5,.17));
    }
    g.wall("brickHigh",[[-GW,0],[GW,0],[GW,GS],[0,GA],[-GW,GS]],holes,REVEAL);
    dateStone(k,g);                                     // paired hood, 1879 and blind arch
    g.box("stone",-GW-.03,-2.75,16.75,17.35,0,.16); g.box("stone",2.75,GW+.03,16.75,17.35,0,.16);
    g.box("stone",-.82,.82,22.55,22.83,0,.1); g.box("stone",-.8,.8,21.1,21.32,0,.14);
    g.box("cap",-.05,.05,21.3,22.6,-.1,.06);
    k.sweep("stone",rect(X-GW,X+GW,12,MAIN.faceGable),[[0,13.42],[.2,13.5],[.26,13.62],[.26,13.8],[0,13.92]]);
    k.sweep("stone",doorNotch(rect(X-GW,X+GW,12,MAIN.faceGable),X),[[0,3.24],[.1,3.3],[.1,3.54],[0,3.6]]);
    for(const s of [-1,1]){
      const f=k.frame(X+s*GW,14,s,0); f.add("brickHigh",slab(quadLine(-4.2,4.2,0,GS),0,0));
      // two roof planes, eaves returning to small stone kneelers
      const A=[s*(GW+.42),GS-.5],B=[0,GA+.07], up=.17;
      k.quad("roof",g.P(A[0],A[1]+up,.42),g.P(A[0],A[1]+up,-9),g.P(B[0],B[1]+up,-9),g.P(B[0],B[1]+up,.42));
      g.bar("hood",A[0],A[1],B[0],B[1],.34,-.05,.45); g.bar("trim",s*(GW-.05),GS-.42,0,GA-.33,.2,0,.2);
      g.bar("hood",A[0],A[1]-.02,B[0],B[1]-.02,.12,-9,-.05);
      g.box("trim",s*GW-.28,s*GW+.28,GS-.95,GS-.42,-.3,.32);
    }
    gableCross(g,GA+.12);
    portal(k,g,pane);
  }
  for(const s of [-1,1]){
    const f=k.frame(X,MAIN.faceOuter,0,1); dormer(f.at(s*12.1,-.55),0,EAVE+.55);
    k.rod("iron",[X+s*8.5,3.8,17.1],[X+s*8.5,17.4,17.1],.065);
  }
  for(const s of [-1,1]) crestLoop(rect(X+s*9.9-1.3,X+s*9.9+1.3,8.1,12.4),EAVE+5.25,.8);

  /* ---------------------------------------------------------- porch, stairs */
  {
    const p=MAIN.porch,t=MAIN.stair, f=k.frame(X,p.z1,0,1), H=p.y, half=8, deep=p.z1-p.z0;
    const vault=u=>archLine(u,0,1.62,1.75,.78,9);
    f.wall("brick",quadLine(-half,half,0,H-.3),[vault(-5.15),vault(5.15)],.55);
    for(const s of [-1,1]){
      f.add("cap",slab(band(archLine(s*5.15,1.75,1.86,1.75,1.0,9),archLine(s*5.15,1.75,1.62,1.75,.78,9)),0,.05));
      // open undercroft: brick cross wall, boarded ceiling, paving to the house wall
      k.frame(X+s*3.3,(p.z0+p.z1)/2,s,0).add("brick",slab(quadLine(-deep/2,deep/2,0,H-.3),0,0));
      { const a=s*3.3,b=s*half,l=Math.min(a,b),r=Math.max(a,b);
        k.quad("frieze",f.P(l,H-.37,-deep-.5),f.P(r,H-.37,-deep-.5),f.P(r,H-.37,0),f.P(l,H-.37,0));
        k.quad("granite",f.P(l,.015,0),f.P(r,.015,0),f.P(r,.015,-deep-.5),f.P(l,.015,-deep-.5)); }
      k.frame(X+s*half,(p.z0+p.z1)/2,s,0).wall("brick",quadLine(-deep/2,deep/2,0,H-.3),
        [archLine(0,0,1.0,1.9,.6,8)],.5);
      f.box("brick",s*half-.5,s*half+.5,0,H-.35,-.5,.12);
    }
    const deck=rect(X-half,X+half,p.z0-.6,p.z1);
    k.sweep("cap",deck,[[0,H-.36],[.12,H-.32],[.16,H-.08],[.08,H]]); k.cap("granite",deck,H);
    // steps: solid treads with a shadowed nosing
    for(let i=0;i<t.risers;i++){
      const y=H-i*t.rise, z=(i+.5)*t.tread;
      f.box("step",t.x0-X,t.x1-X,Math.max(0,y-.5),y,z-t.tread/2,z+t.tread/2);
      f.box("step",t.x0-X,t.x1-X,y-.05,y-.026,z,z+t.tread/2+.005,[.5,.5,.52]);
    }
    const run=t.z1-t.z0-.35, w=t.x1-X;
    for(const s of [-1,1]){
      // sloping cheek wall and coping, in a side-on frame (u runs down the stair)
      const c=k.frame(X+s*(w+.36),p.z1,1,0), flip=(a,y)=>[-a,y];
      c.add("brick",slab([flip(0,0),flip(run,0),flip(run,.35),flip(0,H+.05)],-.36,.36,[],true));
      const L=Math.hypot(run,H-.3), roll=Math.atan2(H-.3,run);
      c.put("box","cap",-run/2,(H+.4)/2+.08,0,L+.1,.2,.86,roll);
      // Masonry first; every rail then ends on a face taken from this list.
      const line=a=>H+.18-(H-.3)*a/run, rail=(a,h,d=0)=>c.P(-a,line(a)+h,-s*d);
      const n=f.at(s*(w+.42),0), newels=[[.42,.46,H+1.15],[3.95,.4,line(3.55)+.86]], foot=run+.45, shaftHalf=.605;
      for(const [d,a,h] of newels){
        n.box("brick",-a,a,0,h,d-a,d+a); n.box("cap",-a-.12,a+.12,h,h+.16,d-a-.12,d+a+.12);
        n.box("cap",-a-.05,a+.05,h+.16,h+.26,d-a-.05,d+a+.05); }
      const [top,mid2]=newels, posts=[[top[0]+top[1],mid2[0]-mid2[1]],[mid2[0]+mid2[1],foot-.655]]
        .flatMap(([a0,a1])=>stairRail(k,c,rail,line,roll,a0,a1));
      // inner handrail: one bent bar, returned into the brick at the top and the
      // pedestal at the foot, held by brackets on posts, newel and pedestal
      const IN=.50, OUT=.68, face=(a,half)=>half-.06, end=foot+.18;
      const bar=[rail(top[0],.76-(line(top[0])-line(.98)),face(0,top[1])-.12),rail(top[0],.76-(line(top[0])-line(.98)),IN),
        rail(.98,.76,IN),rail(6.55,.76,IN),rail(foot-.5,.76,OUT),rail(end,.76,OUT),rail(end,.76,.4)];
      bar.slice(1).forEach((q,i)=>{ k.rod("iron",bar[i],q,.023); if(i<bar.length-2) k.put(k.ballG,"iron",new THREE.Matrix4().makeScale(.025,.025,.025).setPosition(...q)); });
      const hold=(a,d0,d1)=>{ k.rod("iron",rail(a,.765,d0),rail(a,.69,d0),.011); k.rod("iron",rail(a,.69,d0),rail(a,.69,d1),.011); };
      posts.forEach((a,i)=>{ if(a<6.55&&i%2) hold(a,IN,0); });
      for(const a of [mid2[0]-.22,mid2[0]+.22]) hold(a,IN,face(a,mid2[1])-.08);
      // limestone pedestals: two-step plinth, grooved shaft, moulded cap (ref 04)
      const block=(a,y0,y1,m="post")=>n.box(m,-a,a,y0,y1,run+.45-a,run+.45+a);
      block(.76,0,.52); block(.72,.52,.60); block(.655,.60,.80); block(.605,.80,1.74,"rail");
      for(let i=0;i<7;i++) block(.65,.825+i*.129,.93+i*.129);
      block(.665,1.70,1.79); block(.70,1.79,1.84); block(.745,1.84,1.93); block(.70,1.93,1.98);
      // pierced stone balustrade between the column pairs
      const b0=s>0?3.35:-6.35, b1=s>0?6.35:-3.35, bz=MAIN.columnZ-p.z1;
      f.box("rail",b0,b1,H+.76,H+.84,bz-.17,bz+.17); f.box("rail",b0,b1,H+.68,H+.76,bz-.11,bz+.11);
      f.box("rail",b0,b1,H,H+.17,bz-.14,bz+.14);
      for(let i=0;i<8;i++){ const u=b0+(i+.5)*(b1-b0)/8;       // pointed openings between solid splats
        f.put(k.geo("pierce",()=>geometryOf(slab(quadLine(-.1875,.1875,0,.53),-.05,.05,
          [[[.115,.02],[.125,.26],[0,.44],[-.125,.26],[-.115,.02]]],true))),"rail",u,H+.16,bz); }
      const side=k.frame(X+s*(half-.35),(p.z0+p.z1)/2,s,0);
      const e0=s>0?-.32:-1.9,e1=s>0?1.9:.32;                  // stop at the corner column
      side.box("rail",e0,e1,H+.76,H+.84,-.17,.17); side.box("rail",e0,e1,H+.02,H+.76,-.05,.05);
    }
    // paired rose-brown columns
    const shaft=k.geo("shaft",()=>turned([[0,0],[.39,0],[.39,.12],[.33,.2],[.35,.27],[.295,.34],[.285,.5],[.28,1.3],
      [.315,1.34],[.325,1.42],[.29,1.5],[.262,1.55],[.24,3.44],[.29,3.5],[.24,3.58],[.26,3.66],[.38,3.92],[.38,3.98],[0,3.98]],20));
    const TOP=H+.42+3.98;
    for(const [u,v] of MAIN.porchPosts){
      const z=v-p.z1;
      f.box("trim",u-.40,u+.40,H,H+.22,z-.40,z+.40); f.box("trim",u-.37,u+.37,H+.22,H+.42,z-.37,z+.37); f.put(shaft,"trim",u,H+.42,z);
      f.box("trim",u-.42,u+.42,TOP,TOP+.17,z-.42,z+.42);
      if(v!==MAIN.columnZ)continue;
      f.box("trim",u-.17,u+.17,TOP+.1,TOP+.95,z-.1,z+.62); f.box("trim",u-.21,u+.21,TOP+.7,TOP+.95,z-.1,z+.8);
    }
    for(const s of [-1,1]){                               // round responds against the wall
      f.put(shaft,"trim",s*7.5,H+.42,-deep+.03,.78,1,.78); f.box("trim",s*7.5-.3,s*7.5+.3,H,H+.42,-deep,-deep+.3);
      f.box("trim",s*7.5-.32,s*7.5+.32,TOP,TOP+.2,-deep,-deep+.34); }
    const lid=rect(X-7.95,X+7.95,p.z0-.4,MAIN.columnZ+.34);
    k.sweep("trim",lid,[[0,TOP+.15],[0,TOP+.5],[.07,TOP+.54],[.07,TOP+.68],[.02,TOP+.7]]);
    k.sweep("frieze",lid,[[.02,TOP+.69],[.02,TOP+1.0]]);
    k.sweep("hood",lid,[[0,TOP+.95],[.72,TOP+.95],[.78,TOP+1.1],[.92,TOP+1.26],[.95,TOP+1.42],[.7,TOP+1.48]]);
    k.cap("lead",offset(lid,.72),TOP+1.46); k.cap("soffit",offset(lid,-.02),TOP+.6);
    for(let i=0;i<19;i++) f.put(bracket,"trim",(i-9)*.86,TOP+.95,MAIN.columnZ-p.z1+.34,.8,.42,.9);
    crestLoop(offset(lid,.72).map(([x,z])=>[x,Math.max(z,p.z0)]),TOP+1.47,1.05);
    for(const u of [-5.05,0,5.05]) pendant(k,f,u,TOP+.6,TOP-1.62,-2.3);
  }

  /* ------------------------------------------------- link, wings, turrets */
  mass(rect(X-9.8,X+9.8,-8,5),(nx,nz)=>nz?null:[-3.8,0,3.4],{roof:[4.4,5.1]});
  mass(rect(X-34,X+34,-26,-5.5),(nx,nz)=>nz>.9?[-12.3,12.3]
    :nz<-.9?[-1,1].flatMap(s=>[14.3,15.9,19,20.6,24.4,28.8,30.2,32.9].map(u=>s*u)):null,{roof:[6.3,5.2],bare:true});
  mass(rect(X-10.5,X+10.5,-42.5,-25),(nx,nz)=>nz<-.9?[
      ...[-1,1].map(s=>({u:s*8.3,rows:[[3.75,1.25,.5,.3],[6.2,2.9,.5,.5],[11,2.75,.5,.5],[15.7,1.15,.5,.05]]})),
      ...[-3.5,-1.25,1.25,3.5].map(u=>({u,rows:[[8.95+.95,2.55,.5,.6],[14.1,2.45,.5,.6]]})),
      ...[-3.5,3.5].map(u=>({u,rows:[[4.6,2.6,.5,.5]]}))]:nz>.9?null
    :[-6.4,-3.2,0,3.2,6.4],{roof:[6,5.1]});
  { // two-storey rear porch and the low canopies beside it
    const r=k.frame(X,-42.5,0,-1), D=3.1, F=3.15, T=8.55;
    r.box("cap",-7.3,7.3,F-.42,F,0,D); r.box("granite",-7.1,7.1,F,F+.04,0,D-.1); r.box("frieze",-7.2,7.2,F-.62,F-.42,D-.5,D-.1);
    for(const u of [-6.7,-2.6,2.6,6.7]) r.box("brick",u-.55,u+.55,0,F-.42,D-.75,D-.05);
    for(const u of [-6.95,-5.95,-2.75,-2.2,2.2,2.75,5.95,6.95]) r.col("cap",u,F,T,D-.4,.13);
    r.box("iron",-7,7,F+.9,F+.95,D-.42,D-.38); r.box("iron",-7,7,F+.12,F+.15,D-.42,D-.38);
    for(let i=0;i<=46;i++) r.box("iron",-6.9+i*.3-.012,-6.9+i*.3+.012,F+.1,F+.92,D-.41,D-.39);
    r.box("trim",-7.15,7.15,T,T+.38,0,D-.1); r.box("frieze",-7.2,7.2,T+.38,T+.72,0,D); 
    r.box("hood",-7.6,7.6,T+.72,T+1.0,0,D+.5); r.box("lead",-7.4,7.4,T+1.0,T+1.12,0,D+.3);
    for(const y of [0,F+.04]){ r.box("trim",-1.35,1.35,y,y+2.75,0,.12); for(const s of [-1,1]) r.box("door",s*.58-.54,s*.58+.54,y,y+2.3,.1,.17);
      pane(r,k.geo("rearlight",()=>geometryOf(slab(quadLine(-1.1,1.1,0,.3),0,0))),0,y+2.38,.14,[.3,0,1]); }
    for(const s of [-1,1]){ const c=k.frame(X+s*17,-26,0,-1);
      c.box("lead",-6.2,6.2,3.75,3.9,0,3.2); c.box("hood",-6.3,6.3,3.45,3.75,0,3.35); c.box("trim",-6.1,6.1,3.2,3.45,2.7,2.95);
      for(const u of [-5.9,-5.5,-.2,.2,5.5,5.9]) c.box("trim",u-.08,u+.08,0,3.2,2.75,2.91);
      c.box("trim",-.75,.75,0,2.6,0,.1); c.box("door",-.6,.6,0,2.35,.08,.14); }
    for(const s of [-1,1]){ dormer(k.frame(X+s*5.8,-42,0,-1),0,EAVE+.55,1.45); dormer(k.frame(X+s*18.8,-25.5,0,-1),0,EAVE+.55); dormer(k.frame(X+s*29.5,-25.5,0,-1),0,EAVE+.55,1.45); }
  }
  for(const s of [-1,1]){
    const wing=X+s*24.5;
    mass(rect(wing-9,wing+9,-9,-1.6),(nx,nz)=>nz>.9?[-7.4,-4.9,4.9,7.4]:nx*s>.9?[-1.6]:null,{roof:[4.2,5.2],gap:[wing,3.4,-1.1]});
    // cross gable in the middle of each wing
    const f=k.frame(wing,-1.1,0,1), W=3.4, S=20, A=24.4, holes=[];
    for(const u of [-.86,.86]){ holes.push(sash(f,u,9.55,.58,2.4,.55)); hood(f,u,9.55,.58,2.4,.55,.83,1.3);
      holes.push(sash(f,u,14.05,.60,2.62,.03)); }
    broadHood(k,f);
    holes.push(sash(f,0,19.85,.5,1.6,.5)); hood(f,0,19.85,.5,1.6,.5,.82,1.15);
    f.wall("brickHigh",[[-W,0],[W,0],[W,S],[0,A],[-W,S]],holes,REVEAL);
    k.sweep("stone",rect(wing-W,wing+W,-4,-1.1),[[0,3.28],[.13,3.34],[.13,3.66],[0,3.78]]);
    for(const t of [-1,1]){
      k.frame(wing+t*W,-2.4,t,0).add("brickHigh",slab(quadLine(-1.3,1.3,0,S),0,0));
      const a=[t*(W+.45),S-.52],b=[0,A+.06];
      k.quad("roof",f.P(a[0],a[1]+.17,.45),f.P(a[0],a[1]+.17,-9),f.P(0,b[1]+.17,-9),f.P(0,b[1]+.17,.45));
      f.bar("hood",...a,...b,.32,-.05,.48); f.bar("trim",t*(W-.05),S-.42,0,A-.32,.18,0,.2);
      f.box("trim",t*W-.26,t*W+.26,S-.9,S-.4,-.2,.3);
    }
    finial(wing,-1,A+.2,1.5);
    // Raised side entrance: gabled brick porch, timber door and a black outside stair.
    // Position from main-wide (west) and main-front (east); sizes are estimates.
    { const S0=MAIN.side, e=k.frame(wing,S0.z0,0,1), F=S0.y, w=S0.porch, E2=7.2, PK=8.95;
      const arch=r=>archLine(0,F,.98-r,5.95,.92-r,8);
      e.wall("brickHigh",[[-w,0],[w,0],[w,E2],[0,PK],[-w,E2]],[arch(0)],.42);
      e.add("trim",slab(band(arch(-.13),arch(0)),0,.07));
      e.box("door",-.98,.98,F,5.86,-.42,-.36); e.box("trim",-.98,.98,5.84,6.0,-.42,-.28);
      e.box("hood",-.02,.02,F,5.84,-.37,-.345);
      for(const t of [-1,1]) for(const [y,h] of [[F+.2,.7],[F+1.05,1.15]]) raised(k,e,"door",quadLine(t*.5-.33,t*.5+.33,y,y+h),-.36);
      pane(e,k.geo("fan",()=>geometryOf(slab(archLine(0,0,.92,.05,.86,8),0,0))),0,5.98,-.38,[.3,0,1]);
      e.box("sash",-.025,.025,6,6.8,-.38,-.32);
      k.sweep("stone",rect(wing-w,wing+w,-1.1,S0.z0),[[0,3.28],[.1,3.34],[.1,3.6],[0,3.7]]);
      for(const t of [-1,1]){ const d=S0.z0+1.1;
        k.frame(wing+t*w,(S0.z0-1.1)/2,t,0).add("brickHigh",slab(quadLine(-d/2,d/2,0,E2),0,0));
        const a=[t*(w+.36),E2-.42],b=[0,PK+.05];
        k.quad("roof",e.P(a[0],a[1]+.15,.4),e.P(a[0],a[1]+.15,-d),e.P(0,b[1]+.15,-d),e.P(0,b[1]+.15,.4));
        e.bar("hood",...a,...b,.28,-.05,.42); e.bar("trim",t*(w-.05),E2-.36,0,PK-.28,.15,0,.16);
        e.box("trim",t*w-.2,t*w+.2,E2-.72,E2-.32,-.15,.26); }
      const n=S0.risers, rise=F/n, run=(S0.z1-S0.z0)/n, hw=S0.half;
      for(let i=0;i<n;i++){ const y=F-i*rise; e.box("iron",-hw,hw,Math.max(0,y-.42),y,i*run,(i+1)*run); }
      for(const t of [-1,1]){ const at=(d,h)=>e.P(t*(hw+.04),F*(1-d/(S0.z1-S0.z0))+h,d), L=S0.z1-S0.z0-.15;
        for(const h of [.5,.95]) k.rod("iron",at(0,h),at(L,h),.025);
        for(let i=0;i<=5;i++) k.rod("iron",at(i*L/5,-.2),at(i*L/5,.97),.022); } }
    // end pavilion with canted outer corners
    mass(mirror([[X+33,-5],[X+44.9,-5],[X+47.6,-7.7],[X+47.6,-19.6],[X+44.9,-22.3],[X+33,-22.3]],s),
      (nx,nz,len)=>Math.abs(nz)>.9?[-3.9,0,3.9]:nx*s>.9?[-3.9,0,3.9]:nx*s>.5?[0]:null,{roof:[5.9,5.2]});
    dormer(k.frame(X+s*39.2,-5.55,0,1),0,EAVE+.55,1.45);
    dormer(k.frame(X+s*12.4,-6.05,0,1),0,EAVE+.55,1.45);
    crestLoop(rect(X+s*39.5-4.2,X+s*39.5+4.2,-16.4,-11),EAVE+5.27,.8);
    { const c=k.frame(X+s*24,-11,0,1); crest(c,-9,9,EAVE+5.27,0,.8); }
    // stair turret: square shaft, small gablets, needle roof
    const tx=X+s*15.7,tz=-3.7,box=rect(tx-1.8,tx+1.8,tz-1.8,tz+1.8),TE=25.4;
    const tall=[[14.02,2.36]], twin=[-.6,.6].map(u=>({u,rows:[[21.3,1.4,.43,.43]]}));
    // the brick stage stands clear of every roof, with paired round-headed lights
    mass(box,(nx,nz)=>nz>.9?[0,...twin]:Math.abs(nx)>.9?twin:null,{eave:TE,roof:null,m:"brickHigh",rows:tall});
    for(const [a,b] of [[0,1],[1,0],[-1,0]]){ const e=k.frame(tx+a*1.8,tz+b*1.8,a,b);
      for(const t of twin) hood(e,t.u,21.3,.43,1.4,.43,.585,.74,.42);
      e.box("cap",-1.3,1.3,20.98,21.12,0,.12); }
    k.sweep("roof",offset(box,.86),[[0,TE+.08],[-1.0,TE+2.3],[-1.28,TE+5]]);
    k.sweep("hood",offset(box,-.42),[[0,TE+4.96],[.16,TE+5.02],[.16,TE+5.2],[0,TE+5.3]]);
    k.spire("roof",offset(box,-.36),TE+5.2,4.6,tx,tz); finial(tx,tz,TE+9.6,1.7);
    for(const q of k.edges(offset(box,.5))) dormer(q.at(0,-.15),0,TE+.35,.62);
  }

  /* ------------------------------------------------------------- the drum */
  const oct=a=>ngon(CX,CZ,a), square=rect(CX-12.4,CX+12.4,CZ-12.4,CZ+12.4), R0=24.45;
  k.hip("roof",square,EAVE+.12,3.5,R0-EAVE-.12);
  const deckP=offset(square,-3.05);
  k.sweep("trim",deckP,[[0,R0-.2],[.18,R0-.12],[.18,R0+.1],[0,R0+.16]]); k.cap("lead",deckP,R0+.12);
  const urn=k.geo("urn",()=>turned([[0,0],[.16,0],[.12,.08],[.11,.2],[.30,.38],[.36,.56],[.30,.72],
    [.14,.8],[.10,.9],[.17,1.0],[.10,1.1],[.05,1.22],[.09,1.32],[0,1.44]],14));
  // Square plinth between the roof and the drum. autumn.jpg shows about 23 px of
  // it at 8 px per meter, with small round windows, and quad-aerial.jpg shows
  // two windows on each face. RISE lifts the drum, vault and statue together.
  // Against the gable the photograph asks for 4 to 6 m; published heights (187
  // and 197 ft) ask for none. 2.8 m sits between them and frees the lower tier.
  const RISE=2.8, PT=R0+RISE, base=rect(CX-8.6,CX+8.6,CZ-8.6,CZ+8.6);
  for(const f of k.edges(base)){
    const eyes=[-5.6,5.6];
    f.wall("panel",quadLine(-8.6,8.6,R0,PT-.8),eyes.map(u=>circle(u,R0+1.25,.34,16)),.3,"drum");
    for(const u of eyes){ pane(f,k.geo("eye",()=>geometryOf(slab(circle(0,0,.36,16),0,0))),u,R0+1.25,-.25);
      f.add("hood",slab(circle(u,R0+1.25,.52,18),0,.12,[circle(u,R0+1.25,.34,16)])); }
  }
  k.sweep("drum",base,[[.0,R0+.1],[.16,R0+.12],[.16,R0+.4],[.04,R0+.5]]);
  k.sweep("drum",base,[[0,PT-.84],[.06,PT-.8],[.06,PT-.36],[.2,PT-.26],[.2,PT-.14],[.42,PT-.06],[.42,PT+.06],[-1,PT+.1]]);
  k.cap("lead",offset(base,-.9),PT+.08);
  for(const [x,z] of offset(base,-.7)){ const f=k.frame(x,z,0,1);
    f.box("drum",-.52,.52,PT,PT+1.5,-.52,.52); f.box("drum",-.62,.62,PT+1.5,PT+1.72,-.62,.62);
    f.put(urn,"drum",0,PT+1.72,0,1.1,1.1,1.1); }

  // Everything above the roof deck is drawn at one size and enlarged together:
  // against the gable below it, autumn.jpg needs a crown 9 percent larger.
  const DRUM=1.09, before={soup:new Map([...k.soup].map(([m,q])=>[m,q.p.length])),
    inst:new Map([...k.inst].map(([m,q])=>[m,q.list.length]))};
  const shaftGeo=(name,r,h)=>k.geo(name,()=>turned([[0,0],[r*1.45,0],[r*1.45,.1],[r*1.15,.2],[r*1.22,.28],
    [r,.36],[r*.98,h*.5],[r*.9,h-.5],[r*1.1,h-.46],[r*.92,h-.38],[r*1.15,h-.2],[r*1.5,h-.06],[r*1.5,h],[0,h]],16));
  const L0=R0, L1=30.05, L2=31.35;                       // lower tier
  k.sweep("drum",oct(7.15),[[.2,L0],[.2,L0+.5],[.05,L0+.62],[.05,L0+1.2],[.16,L0+1.3],[.16,L0+1.46],[-.3,L0+1.6]]);
  const lower=[...k.edges(oct(6.8))], lowCol=shaftGeo("low",.29,L1-26.15);
  lower.forEach((f,i)=>{
    const h=f.len/2;
    if(i%2===0){
      f.wall("panel",quadLine(-h,h,L0,L1),[quadLine(-1.15,1.15,26.1,29.75)],.4,"drum");
      pane(f,k.geo("tall",()=>geometryOf(slab(quadLine(-1.15,1.15,0,3.65),0,0))),0,26.1,-.36);
      for(const u of [-1.2,0,1.2]) f.box("drum",u-.15,u+.15,25.9,30,-.36,.12);
      for(const [a,b] of [[26,26.2],[28.55,28.8],[29.7,29.95]]) f.box("drum",-1.3,1.3,a,b,-.36,.1);
      for(const u of [-.6,.6]){ f.box("sash",u-.025,u+.025,26.1,29.7,-.35,-.28);
        for(const y of [26.9,27.7,29.25]) f.box("sash",u-.5,u+.5,y-.02,y+.02,-.35,-.29); }
      for(const s of [-1,1]){
        const c=s*2.3;
        f.box("drum",c-.82,c+.82,L0,L0+1.35,0,1.35); f.box("drum",c-.9,c+.9,L0+1.35,L0+1.7,0,1.44);
        for(const e of [-.4,.4]){ f.put(lowCol,"drum",c+e,26.15,.86); f.box("drum",c+e-.24,c+e+.24,26.1,L1,0,.2); }
        f.box("drum",c-.78,c+.78,L1,L1+.52,0,1.3); f.box("drum",c-.86,c+.86,L1+.52,L1+.72,0,1.38);
        f.box("drum",c-1.02,c+1.02,L1+.72,L1+1.0,0,1.56); f.box("drum",c-1.1,c+1.1,L1+1.0,L2,0,1.66);
        f.box("drum",c-.8,c+.8,L2,L2+1.0,.2,1.3); f.box("drum",c-.9,c+.9,L2+1.0,L2+1.2,.1,1.4);
        for(const e of [-.4,.4]) f.put(urn,"drum",c+e,L2+1.2,.8,.95,.95,.95);
      }
    }else{
      f.wall("panel",quadLine(-h,h,L0,L1),[circle(0,28.6,.52,20)],.3,"drum");
      pane(f,k.geo("oculus",()=>geometryOf(slab(circle(0,0,.54,20),0,0))),0,28.6,-.25);
      f.add("hood",slab(circle(0,28.6,.78,24),0,.16,[circle(0,28.6,.52,20)]));
      f.add("hood",slab(band(archLine(0,28.35,1.0,28.6,1.0,9),archLine(0,28.35,.80,28.6,.8,9)),0,.24));
      f.box("hood",-1.0,1.0,27.55,27.78,0,.2); f.box("drum",-1.35,1.35,25.95,26.2,0,.12);
      for(const s of [-1,1]){ f.box("drum",s*(h-.42)-.36,s*(h-.42)+.36,L0+1.4,L1,0,.22);
        f.box("drum",s*(h-.42)-.44,s*(h-.42)+.44,L1-.45,L1,0,.32); }
    }
  });
  k.sweep("drum",oct(6.8),[[-.1,L1-.05],[.12,L1-.02],[.12,L1+.5],[.3,L1+.62],[.3,L1+.75],[.62,L1+.95],[.7,L1+1.15],[.7,L2],[0,L2+.06]]);
  k.sweep("drum",oct(6.75),[[.12,L2],[.12,L2+.22],[.02,L2+.28],[.02,L2+.92],[.17,L2+.98],[.17,L2+1.18],[-.55,L2+1.2]]);
  lower.forEach((f,i)=>{ for(let j=-3;j<=3;j++) if(i%2||Math.abs(j)<2)
    f.box("frieze",j*.55-.09,j*.55+.09,L2+.42,L2+.78,-.05,.0); 
    if(i%2) for(const s of [-1,1]) f.put(urn,"drum",s*(f.len/2-.55),L2+1.18,-.15,.8,.8,.8); });

  const U0=L2,U1=37.95,U2=39.55;                          // upper tier
  const upper=k.edges(oct(6.15));
  upper.forEach((f,i)=>{
    const h=f.len/2;
    const pil=(u,w)=>{ f.box("drum",u-w,u+w,U0,U1,0,.24); f.box("drum",u-w-.05,u+w+.05,U0+1.2,U0+1.5,0,.31);
      f.box("drum",u-w-.05,u+w+.05,U1-.98,U1-.86,0,.32); f.box("drum",u-w-.08,u+w+.08,U1-.25,U1,0,.38);
      for(let y=0;y<3;y++) f.box("drum",u-w-.02,u+w+.02,U1-.80+y*.19,U1-.68+y*.19,0,.28+.03*y); };
    if(i%2===0){
      const ring=(r)=>archLine(0,32.75,1.28-r,35.35,1.28-r,10);
      f.wall("panel",quadLine(-h,h,U0,U1),[ring(0)],.45,"drum");
      pane(f,k.geo("great",()=>geometryOf(slab(archLine(0,0,1.28,2.6,1.28,10),0,0))),0,32.75,-.4);
      f.add("drum",slab(band(ring(-.34),ring(-.02)),0,.2)); f.add("drum",slab(band(ring(-.36),ring(-.24)),.18,.3));
      for(const u of [-.42,.42]) f.box("sash",u-.045,u+.045,32.75,36.45,-.39,-.27);
      f.box("sash",-.06,.06,32.75,36.6,-.39,-.24);
      for(const y of [33.75,34.65,35.35]) f.box("sash",-1.28,1.28,y-.05,y+.05,-.39,-.25);
      f.add("sash",slab(circle(0,35.0,1.02,26),-.39,-.28,[circle(0,35.0,.92,26)]));
      for(const u of [-1.62,1.62]) f.box("drum",u-.2,u+.2,34.9,35.12,0,.34);
      // dark pointed hood above the arch
      f.add("hood",slab(band([[2.0,35.7],[2.0,36.25],[.85,37.1],[0,37.42],[-.85,37.1],[-2.0,36.25],[-2.0,35.7]],
        [[1.72,35.7],[1.72,36.1],[.75,36.83],[0,37.12],[-.75,36.83],[-1.72,36.1],[-1.72,35.7]]),0,.34));
      for(const s of [-1,1]) for(const u of [1.95,2.42]) pil(s*u-.0*s,.17);
    }else{
      const n=r=>archLine(0,33.35,.72+r,35.3,.72+r,8);
      f.wall("panel",quadLine(-h,h,U0,U1),[n(0)],.45,"drum");
      f.add("drum",slab(n(0),-.44,-.44)); f.add("drum",slab(band(n(.26),n(-.01)),0,.16));
      for(let j=-3;j<=3;j++){ const a=j*.4; f.bar("trim",0,35.32,.64*Math.sin(a),35.32+.64*Math.cos(a),.05,-.44,-.36); }
      f.box("drum",-.95,.95,33.1,33.36,0,.3); f.box("drum",-.72,.72,35.24,35.34,-.44,.02);
      f.add("hood",slab(band([[1.28,35.55],[1.28,36.05],[0,36.8],[-1.28,36.05],[-1.28,35.55]],
        [[1.06,35.55],[1.06,35.93],[0,36.54],[-1.06,35.93],[-1.06,35.55]]),0,.3));
      for(const s of [-1,1]) pil(s*(h-.36),.27);
    }
  });
  const attic=oct(6.15);
  k.sweep("drum",attic,[[-.1,U1-.03],[.3,U1-.02],[.3,U1+.45],[.42,U1+.5],[.42,U1+.72]]);
  k.sweep("trim",attic,[[.42,U1+.71],[.52,U1+.76],[.52,U1+.98]]);
  k.sweep("hood",attic,[[.5,U1+.96],[1.02,U1+1.0],[1.1,U1+1.14],[1.24,U1+1.32],[1.26,U1+1.5],[.1,U2+.32]]);
  for(const f of k.edges(offset(attic,.52))){ const n=Math.round(f.len/.36);
    for(let i=0;i<n;i++) f.put("box","trim",(i+.5-n/2)*f.len/n,U1+.86,.13,.17,.2,.3); }
  k.sweep("drum",attic,[[.18,U2+.1],[.18,U2+.35],[.06,U2+.4],[.06,U2+.95],[.2,U2+1.0],[.2,U2+1.18],[-.5,U2+1.2]]);
  upper.forEach((f,i)=>{
    const h=f.len/2;
    for(const s of [-1,1]){ f.box("drum",s*(h-.22)-.42,s*(h-.22)+.42,U2+.15,U2+1.28,-.2,.38);
      f.box("drum",s*(h-.22)-.5,s*(h-.22)+.5,U2+1.28,U2+1.46,-.3,.48);
      f.box("hood",s*(h-.22)-.17,s*(h-.22)+.17,U2+.62,U2+.82,.36,.4); }
    for(let j=-2;j<=2;j++) f.box("frieze",j*.62-.2,j*.62+.2,U2+.52,U2+.82,0,.08);
    if(i%2===0){                                        // pediments face the four winds
      const y=U1+1.36,w=3.05,rise=1.32,d=1.22;
      f.add("drum",slab([[-w,y],[w,y],[0,y+rise]],-.2,d-.22));
      f.add("trim",slab([[-w+.7,y+.12],[w-.7,y+.12],[0,y+rise-.3]],0,d-.16));
      for(const s of [-1,1]){ f.bar("trim",s*w,y+.02,0,y+rise,.16,.2,d-.02);
        f.bar("hood",s*(w+.14),y+.09,0,y+rise+.16,.15,-.4,d+.12); }
    }
  });

  /* ------------------------------------------------ gilded eight-sided vault */
  // Superellipse fitted to 22 outline widths in autumn.jpg (0.5 px rms on 114 px):
  // fuller at the foot and more pointed at the crown than a true ellipse.
  const DY=U2+.3, A=6.12, B=9.12, N=26, stop=.9475, P1=2.227, P2=.6456;
  const arcX=i=>stop*(1-Math.pow(1-i/N,1.5)), arcR=x=>A*Math.pow(1-Math.pow(x,P1),P2);
  {
    const pos=[],nor=[],uv=[],idx=[], T=Math.tan(Math.PI/8);
    for(let face=0;face<8;face++){
      const a=face*Math.PI/4, n=[Math.sin(a),Math.cos(a)], t=[Math.cos(a),-Math.sin(a)];
      let arc=0; const base=pos.length/3;
      for(let i=0;i<=N;i++){
        const p=arcX(i), r=arcR(p), y=DY+B*p;
        if(i) arc+=Math.hypot(r-arcR(arcX(i-1)),B*(p-arcX(i-1)));
        const e=.002,dr=arcR(Math.max(0,p-e))-arcR(p+e),l=Math.hypot(2*e*B,dr), o=2*e*B/l, up=dr/l;
        for(const s of [-1,1]){
          pos.push(CX+n[0]*r+t[0]*s*r*T,y,CZ+n[1]*r+t[1]*s*r*T);
          nor.push(n[0]*o,up,n[1]*o); uv.push(s*r*T+face*20,arc);
        }
        if(i<N){ const b=base+2*i; idx.push(b,b+1,b+3,b,b+3,b+2); }
      }
      for(let i=0;i<N;i++){                              // fine rolled seam on each hip
        const q=j=>{const p=arcX(j),r=arcR(p)/Math.cos(Math.PI/8)+.01,e=a+Math.PI/8;
          return [CX+r*Math.sin(e),DY+B*p,CZ+r*Math.cos(e)];};
        k.rod("gilt",q(i),q(i+1),.042);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx);
    k.put(geo,"gold",new THREE.Matrix4());
  }
  const D1=DY+B*stop, one=oct(1), LR=.87;                // lantern width from the same photograph
  const lan=list=>list.map(([r,y])=>[r*LR-1,D1+y]);
  k.sweep("lantern",one,lan([[1.72,-.22],[1.55,.12],[1.62,.3],[2.05,.72],[2.42,.86],[2.42,1.1],[1.78,1.2],
    [1.68,1.36],[1.68,2.05],[1.82,2.12],[1.86,2.28],[2.08,2.36],[2.08,2.56],[1.6,2.66]]));
  for(const f of k.edges(oct(1.68*LR))){
    f.box("recess",-.40,.40,D1+1.56,D1+1.92,-.1,.025); f.box("lantern",-.61,-.43,D1+1.3,D1+2.1,0,.12);
    f.box("lantern",.43,.61,D1+1.3,D1+2.1,0,.12);
    f.at(0,.1).add("lantern",slab(band(archLine(0,D1+.42,.36,D1+.44,.24,6),archLine(0,D1+.42,.26,D1+.44,.15,6)),0,.34));
  }
  k.sweep("gilt",one,lan([[1.86,2.6],[1.9,2.8],[1.62,2.92],[1.05,3.62],[1.12,3.7],[1.12,3.9],[.05,3.94]]));
  mary(k,CX,D1+3.88,CZ,57-(D1+3.88));
  for(const [m,q] of k.soup) for(let i=before.soup.get(m)||0;i<q.p.length;i+=3){
    q.p[i]=CX+(q.p[i]-CX)*DRUM; q.p[i+1]=PT+(q.p[i+1]-R0)*DRUM; q.p[i+2]=CZ+(q.p[i+2]-CZ)*DRUM; }
  { const grow=new THREE.Matrix4().makeTranslation(CX*(1-DRUM),PT-R0*DRUM,CZ*(1-DRUM)).scale(new THREE.Vector3(DRUM,DRUM,DRUM));
    for(const [m,q] of k.inst) for(let i=before.inst.get(m)||0;i<q.list.length;i++) q.list[i][0].premultiply(grow); }
  const crown=[CX,R0,CZ];
  return compact(fuse(k,scene,[["stone",FAMILY.stone,t=>paintedStone(t,crown)],
    ["timber",FAMILY.timber,()=>varnished()],["iron",FAMILY.iron,()=>plain(0xffffff,.52,.45)]]),2400);
}

// Our Lady of the University. Read from 05-mary-and-gable-cross.jpg: bare head
// with waved hair to the shoulders, a full mantle thrown back off both arms,
// right hand held well out, left hand low and open, crescent horns at the hem.
function mary(k,x,y,z,H){
  const lerp=(rows,t)=>{ let i=1; while(i<rows.length-1&&rows[i][0]<t) i++;
    const a=rows[i-1],b=rows[i]; let s=(t-a[0])/(b[0]-a[0]); s=s*s*(3-2*s);
    return a.map((v,j)=>v+(b[j]-v)*s); };
  // rows: height, half width, half depth, centre x, centre z, fold strength
  function cloth(rows,n,m,a0,a1,fold,freq,lean=0){
    const p=[],id=[],uv=[];
    for(let j=0;j<=m;j++){ const [h,rx,rz,cx,cz,amp]=lerp(rows,rows[0][0]+(rows.at(-1)[0]-rows[0][0])*j/m);
      for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n, q=a*freq+lean*h;
        // narrow ridges and wide hollows, the way heavy cloth hangs
        const ridge=2*Math.pow(Math.abs(Math.sin(q*.5)),.62)-1, w=1+amp*fold*(ridge-.45+.3*Math.sin(a*3+h*7+1));
        p.push(x+H*(cx+rx*w*Math.sin(a)),y+H*h,z+H*(cz+rz*w*Math.cos(a))); uv.push(0,10+1-(1-.5*(ridge+1))*Math.min(1,amp*1.5)); // fold depth for the finish
        if(i<n&&j<m){ const b=j*(n+1)+i; id.push(b,b+1,b+n+2,b,b+n+2,b+n+1); } } }
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); g.setIndex(id); g.computeVertexNormals();
    k.put(g,"gilt",new THREE.Matrix4());
  }
  // gown, gathered under a high girdle
  cloth([[.03,.150,.128,0,.004,1],[.2,.132,.116,0,.008,1],[.42,.122,.106,.004,.014,.85],
    [.58,.108,.094,.002,.012,.6],[.695,.098,.084,0,.008,.4],[.71,.099,.085,0,.008,.4],[.76,.116,.088,0,.004,.3],
    [.805,.098,.068,0,0,.1],[.83,.052,.048,0,.002,0],[.855,.036,.038,0,.008,0],[.88,.036,.038,0,.010,0]],72,26,0,Math.PI*2,.17,13,2.2);
  // mantle: open in front, widest at the elbows, drawn in at the hem
  cloth([[.045,.150,.142,.006,-.022,1],[.18,.168,.146,.006,-.022,1],[.36,.192,.142,.006,-.020,.95],
    [.52,.204,.132,.004,-.016,.8],[.64,.198,.114,0,-.012,.6],[.73,.176,.096,0,-.010,.35],[.785,.146,.080,0,-.010,.2],
    [.82,.098,.062,0,-.010,.05],[.838,.056,.048,0,-.012,0]],60,24,.72,Math.PI*2-.72,.15,12,3);
  const P=(a,b,c)=>[x+a*H,y+b*H,z+c*H], F=k.frame(x,z,0,1,y);
  const ball=(a,b,c,r,s=r,t=r,roll=0)=>F.put("ball","gilt",a*H,b*H,c*H,r*H,s*H,t*H,roll);
  const taper=k.geo("limb",()=>new THREE.CylinderGeometry(.72,1,1,14,1));
  const limb=(a,b,r)=>{ k.rod("gilt",P(...a),P(...b),r*H,taper); ball(...b,r*.74); };
  // head: face, waved hair swept back and falling to each shoulder
  ball(0,.918,.020,.040,.056,.044); ball(0,.905,.058,.008,.012,.010); ball(0,.940,-.006,.050,.050,.052);
  ball(0,.895,-.024,.050,.058,.040);
  for(const s of [-1,1]){ ball(s*.042,.905,.004,.018,.044,.026,s*.12); ball(s*.050,.862,-.002,.020,.036,.024,s*-.2);
    ball(s*.046,.828,.006,.018,.026,.020); }
  // right arm out and forward, palm up; left arm down with an open hand
  limb([-.118,.775,-.005],[-.205,.655,.045],.046); limb([-.205,.655,.045],[-.300,.688,.125],.034);
  ball(-.322,.695,.143,.026,.010,.022,.15); for(let i=0;i<4;i++) k.rod("gilt",P(-.332,.697,.146+i*.008-.012),P(-.366,.700+i*.002,.158+i*.009-.014),.0045*H);
  limb([.118,.775,-.005],[.196,.625,.030],.046); limb([.196,.625,.030],[.192,.545,.120],.034);
  ball(.194,.522,.136,.020,.026,.010); for(let i=0;i<4;i++) k.rod("gilt",P(.182+i*.008,.506,.138),P(.178+i*.011,.468,.144),.0045*H);
  // wide sleeves and mantle falls hanging from each forearm
  const fall=(a,b,top,bottom,w)=>{ const n=9,pos=[],id=[];
    for(let j=0;j<=5;j++) for(let i=0;i<=n;i++){ const t=i/n,v=j/5,c=a.map((q,l)=>q+(b[l]-q)*t), drop=top+(bottom-top)*(.55+.45*Math.sin(t*2.2+.5));
      const sway=w*Math.sin(t*15)*v;
      pos.push(...P(c[0]*(1-.10*v)+sway*.6,c[1]-drop*v,c[2]*(1-.18*v)+sway)); if(i<n&&j<5){const q=j*(n+1)+i;id.push(q,q+1,q+n+2,q,q+n+2,q+n+1);} }
    const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(new Array(pos.length/3*2).fill(0),2)); g.setIndex(id); g.computeVertexNormals();
    k.put(g,"gilt",new THREE.Matrix4()); };
  fall([-.150,.690,.030],[-.292,.678,.120],.20,.40,.012); fall([.150,.690,.030],[.200,.560,.115],.18,.34,.012);
  // girdle, moon, cloud and serpent
  cloth([[.700,.104,.090,0,.008,.3],[.716,.104,.090,0,.008,.3]],48,1,0,Math.PI*2,.10,13);
  ball(0,.012,.01,.18,.03,.165);
  const horn=Array.from({length:19},(_,i)=>-i*Math.PI/18), moon=(r,cy)=>horn.map(a=>[r*Math.cos(a)*H,(cy+r*Math.sin(a))*H]);
  F.add("gilt",slab([[.236*H,.115*H],...moon(.246,.055),[-.236*H,.115*H],...moon(.212,.075).reverse()],-.018*H,.018*H,[],true));
  const coil=[[-.13,.012,.13],[-.07,.03,.165],[0,.018,.172],[.06,.034,.168],[.12,.014,.14]];
  coil.slice(1).forEach((b,i)=>k.rod("gilt",P(...coil[i]),P(...b),.013*H)); ball(.035,.045,.15,.03,.02,.045);
}
