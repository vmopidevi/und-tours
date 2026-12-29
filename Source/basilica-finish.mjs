// Surface finishes for the Basilica and its memorial porch. They extend the
// shared landmark materials without changing them for the Main Building.
import * as THREE from "three";
import {brick,slate,plain,stone,archLine} from "./landmark-kit.mjs";
import {BASILICA} from "./landmark-plan.mjs";

function dress(m,code,{swap=[],light=""}={}){
  const old=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+code+light+swap.join();
  m.onBeforeCompile=(s,r)=>{ old(s,r); let f=s.fragmentShader;
    for(const [a,b] of swap) f=f.replaceAll(a,b);
    s.fragmentShader=f.replace("#include <color_fragment>","#include <color_fragment>\n"+code)
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+light); };
  return m;
}
// Lantern light on the memorial porch, worked out in the stone's own shader so
// that dusk costs no extra lights. It follows the lantern glass and is off by day.
export const lamps={source:null};
const LX=(BASILICA.memorial.faceX+.245).toFixed(3),LZ=BASILICA.memorial.axisZ.toFixed(1);
export function lamplit(m){
  if(m.userData.lamplit) return m; m.userData.lamplit=true;
  const old=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.customProgramCacheKey=()=>key.call(m)+"lamplit";
  m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.uniforms.uLamp={get value(){ return lamps.source?lamps.source.emissiveIntensity:0; },set value(v){}};
    s.fragmentShader="uniform float uLamp;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 if(uLamp>0.){vec3 W=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,N=(vec4(normal,0.)*viewMatrix).xyz;W.z-=${LZ};float g=0.;
  for(int i=0;i<2;i++){vec3 v=vec3(${LX},3.16,i==0?-1.765:1.765)-W;float d=dot(v,v);g+=(.30+.70*clamp(dot(N,v)/sqrt(d)+.12,0.,1.))/(.17+d);}
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.60,.27)*uLamp*g*.56;}`); };
  return m;
}
// Rain runs, soot and slow colour drift: broad enough never to read as a tile.
const AGE=`{float run=aNz(vec2(gQ.x*1.9,gQ.y*.10)+11.),blot=aNz(gQ*vec2(.52,.37)+3.),drift=aNz(gQ*vec2(.27,.19)+40.);
 diffuseColor.rgb*=1.-.26*smoothstep(.52,.86,run*.62+blot*.46);
 diffuseColor.rgb*=mix(vec3(1.05,1.03,.98),vec3(.95,.91,.82),smoothstep(.3,.75,drift));}`;
// Campus brick: each one lemon, buff or grey-buff, hand-struck with soft arrises
// and a rippled face. One extra noise lookup shapes edge, tilt and tone together.
const CALM=[["id=floor(b),f=fract(b);","id=floor(b),f=fract(b);float hand=.5,lean=.5;if(near>0.){hand=aNz(gQ*vec2(29.,63.)+id.y*1.7);lean=aH(id+33.1);f=clamp(f+(hand-.5)*vec2(.045,-.17)*step(.07,f)*step(f,vec2(.93)),0.,1.);}"],
 ["col*=mix(1.,.76+.42*r,near)","col*=mix(vec3(1.),(lean<.34?vec3(1.05,1.07,.94):lean<.60?vec3(1.03,1.01,.97):lean<.95?vec3(.93,.98,1.07):vec3(.74,.78,.87))*(.90+.18*r)*(.88+.24*hand),near)"],
 ["step(.8,r2)*near*.55","step(.90,r2)*near*.40"],["vec3(1.02,.86,.70)","vec3(1.,.90,.79)"],
 ["gTiltA=(r-.5)*.09*near;gTiltB=(r2-.5)*.10*near","gTiltA=((r-.5)*.10+(hand-.5)*.30)*near;gTiltB=((r2-.5)*.12+(hand-.5)*.34)*near"]];
export const agedBrick=o=>lamplit(dress(brick(0xddbd8b,{mortar:0x93735a,...o}),AGE,{swap:CALM}));
export const agedStone=(c,o)=>dress(stone(c,o),AGE);
// On rolls and shafts the wall tangent spins, so grain is projected instead.
export const turnedStone=(c,o)=>dress(stone(c,o),AGE,{swap:[["vec2 gQ=vec2(dot(aP.xz,gT),gH>.16?aP.y/gH:dot(aP.xz,vec2(0.,1.)));","vec2 gQ=vec2(aP.x+aP.z*.62,aP.y+aP.z*.3);"]]});
// Slates 235 mm wide, 200 mm to the weather, counted on the porch roof in photo 06.
// Butts and joints are box-filtered exactly, so they settle to a mean, never moire.
export const agedSlate=c=>dress(slate(c),`{float run=aNz(vec2(gQ.x*1.3,gQ.y*.12)+5.);
 diffuseColor.rgb*=.95+.09*run;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.23,.19),.07*smoothstep(.58,.85,aNz(gQ*vec2(.7,.45)+21.)));}`,
 {swap:[["vec2 s=vec2(.29,.2)","vec2 s=vec2(.235,.2)"],["smoothstep(.16,.48,max(w.x*.7,w.y))","smoothstep(.34,.95,max(w.x*.7,w.y))"],
  ["col*=.86+.24*aNz(gQ*vec2(.9,2.2))+.10*aNz(gQ*.17);","col*=.93+.10*aNz(gQ*vec2(.9,2.2))+.08*aNz(gQ*.17);"],
  ["col*=mix(.94,(.80+.38*r)*(1.-.34*(1.-smoothstep(.05,.05+w.y+.09,f.y)))*(1.-.3*(1.-smoothstep(.02,.03+w.x,f.x))),n);",`
  #define PULSE(x,d) (floor(x)*(d)+min(fract(x),d))
  vec2 bw=w*1.5+.001;float r3=aH(floor(q)+57.),
   butt=(PULSE(q.y+bw.y*.5,.13)-PULSE(q.y-bw.y*.5,.13))/bw.y,joint=(PULSE(q.x+bw.x*.5,.045)-PULSE(q.x-bw.x*.5,.045))/bw.x;
  joint=mix(.045,joint,n);butt=mix(.13,butt,1.-smoothstep(.6,1.1,w.y));
  // Runs of like slates stay visible after single ones fall below a pixel.
  float lot=(aNz(q*vec2(.42,.55)+9.)-.5)*(1.-smoothstep(.7,1.6,max(w.x*.7,w.y))),bed=(aNz(q*vec2(.13,.24)+61.)-.5)*(1.-smoothstep(1.6,3.6,max(w.x*.7,w.y)));
  col*=mix(vec3(1.),vec3(1.05,1.,.95),bed*2.)*(1.+lot*mix(.30,.12,n)+bed*.22);
  col*=mix(vec3(1.),(.88+.24*r)*mix(vec3(1.05,.98,.955),vec3(.955,1.,1.05),r3),n);
  col*=(1.+.10*smoothstep(.13,.4,f.y)*(1.-f.y)*n)*(1.-.62*butt)*(1.-.55*joint);`]]});
// Gauged brick arches. UVs carry metres along and across the ring.
export const archBrick=()=>dress(plain(0xd0ac7a,.92),`{vec2 v=aUv/vec2(.076,.118),q=fract(v),w=fwidth(v);
 float n=1.-smoothstep(.25,.85,w.x),b=aH(floor(v)),j=max(1.-smoothstep(.07,.15+w.x,min(q.x,1.-q.x)),1.-smoothstep(.05,.11+w.y,min(q.y,1.-q.y)));
 diffuseColor.rgb*=mix(.88,(.84+.26*b)*(1.-.36*j),n);}`+AGE);
// Large cut voussoirs, one joint about every 0.6 m.
export const voussoir=c=>dress(stone(c,{noise:.2}),`{float v=aUv.x/.61,q=fract(v),w=fwidth(v);
 diffuseColor.rgb*=(.9+.17*aH(vec2(floor(v),4.)))*(1.-.42*(1.-smoothstep(.008,.02+w,min(q,1.-q))));}`+AGE);
// Bell louvres: scalloped lower edge with a drilled hole in each lobe.
export const louvre=()=>dress(plain(0xa78e80,.82),`{float p=.168;vec2 q=vec2(fract(gQ.x/p)-.5,aUv.y*.30/p);float w=max(fwidth(gQ.x)/p,.02);
 float edge=q.y-(.5-sqrt(max(0.,.25-q.x*q.x))),hole=length(q-vec2(0.,.52))-.15,far=1.-smoothstep(.3,1.,w);
 float open=max(1.-smoothstep(-w,w,edge),1.-smoothstep(-w,w,hole));
 diffuseColor.rgb*=1.-.86*mix(.16*step(aUv.y,.4),open,far);diffuseColor.rgb*=.8+.26*aUv.y;}`);
// Quarter-sawn oak: grain follows the tall direction of each member.
export const timber=(c,r=.5)=>dress(plain(c,r),`{float g=aNz(vec2(gQ.x*95.,gQ.y*2.6)),h=aNz(vec2(gQ.x*23.+2.*aNz(gQ*vec2(3.,1.1)),gQ.y*.9)),far=1.-smoothstep(.004,.02,gW.x);
 diffuseColor.rgb*=.80+.34*h+.26*(g-.5)*far;gRough=.14*(g-.5)*far;}`);
// Painted glass in the manner of the nave windows: stacked figures on a deep
// ground under pale canopies. By day it is dark and only catches the sky; at
// dusk every window burns at its own strength. uv.x = 2*lights + position.
export function pictorial(){
  const m=dress(plain(0x39434c,.2,.24),`
 float gn=floor(aUv.x*.5+.001);vec2 gu=vec2(aUv.x-2.*gn,aUv.y);float wid=.41;
 #ifdef USE_COLOR
  wid=vColor.r;
 #endif
 vec2 gp=fwidth(gQ);float gf=1.-smoothstep(.025,.09,max(gp.x,gp.y));
 vec2 gd=vec2(gQ.x+gQ.y*.72,gQ.x-gQ.y*.72)/.19,gc=floor(gd),gr=fract(gd),gg=fwidth(gd);
 float gh=aH(gc+wid*31.),lead=1.-smoothstep(.015,.05+max(gg.x,gg.y),min(min(gr.x,1.-gr.x),min(gr.y,1.-gr.y)));
 vec3 hue=vec3(.44,.42,.35)*(.8+.4*gh);
 if(gn>.5){
  float li=floor(gu.x*gn),lx=fract(gu.x*gn),ex=abs(lx-.5)*2.,ti=gu.y*(gn>2.5?1.9:2.35)+wid*.12,st=floor(ti),ty=fract(ti);
  float pick=aH(vec2(wid*57.+li*3.1,st+2.)),pk=aH(vec2(wid*23.+li*7.3,st+9.)),aa=max(fwidth(lx)*2.,.02),ab=max(fwidth(ty),.01);
  vec3 blue=vec3(.035,.085,.36),red=vec3(.42,.04,.035),green=vec3(.06,.25,.13),gold=vec3(.62,.38,.09),pale=vec3(.52,.49,.40);
  vec3 ground=pick<.62?blue:red*.8,robe=pk<.30?(pick<.62?red:blue):pk<.6?green:pk<.8?pale*.8:gold*.75;
  hue=ground*(.65+.7*gh);
  float fold=aNz(vec2(lx*15.+ty*3.,ty*4.+st*9.+wid*40.)),turn=(pk-.5)*.16,cx=lx-.5-turn*(ty-.4);
  float bx=abs(cx)*2.,kind=aH(vec2(wid*91.+li*5.7,st+4.));
  if(kind<.62){                                        // a standing or seated figure
   float w=mix(.62,.30,smoothstep(.0,.42,ty))+.17*smoothstep(.40,.54,ty)-.42*smoothstep(.56,.66,ty);
   float body=(1.-smoothstep(-aa,aa,bx-w))*(1.-smoothstep(.65,.65+ab*2.,ty));
   vec3 under=mix(pale*.75,ground*1.1,step(.5,kind*1.6));
   hue=mix(hue,mix(under,robe,smoothstep(-.1,.1,cx*3.*(kind<.3?1.:-1.)+.22-.5*abs(ty-.42)))*(.45+1.1*fold),body);
   hue=mix(hue,vec3(.46,.29,.19)*.9,(1.-smoothstep(.05,.05+aa,length(vec2(cx,(ty-.47)*1.5)-vec2(turn,0.))))*body);
   vec2 hd=vec2((cx-turn*.2)*2.,(ty-.72)*2.7);float hr=length(hd);
   hue=mix(hue,gold,1.-smoothstep(.30-aa,.30+aa,hr));hue=mix(hue,vec3(.44,.28,.19),1.-smoothstep(.17-aa,.17+aa,length(hd*vec2(1.12,.86))));
  }else{                                               // a leaf-filled roundel
   vec2 rd=vec2((lx-.5)*2.,(ty-.46)*2.35);float rr=length(rd),an=atan(rd.y,rd.x);
   vec3 inner=mix(robe,ground.brg*.9+.03,step(.5,fract(an*.955)));
   hue=mix(hue,inner*(.55+.8*fold),1.-smoothstep(.62-aa,.62+aa,rr));
   hue=mix(hue,gold*.95,(1.-smoothstep(.05,.05+aa,abs(rr-.66)))+(1.-smoothstep(.12,.12+aa,rr)));
  }
  hue=mix(hue,mix(pale,gold,.4)*(.6+.6*aNz(vec2(lx*22.,ty*30.))),smoothstep(.87,.87+ab*2.,ty+.1*(1.-ex)*0.+.09*ex*ex));
  float bd=floor(gQ.y/.15);vec3 rim=mod(bd,3.)<1.?red:mod(bd,3.)<2.?blue*1.2:gold;
  hue=mix(hue,rim,smoothstep(.80-aa,.80+aa,ex));
  lead=max(lead*.75,1.-smoothstep(.0,.03+aa,abs(ex-.80)));
 }else if(aP.y>9.){hue=gh<.45?vec3(.05,.11,.38):gh<.75?vec3(.42,.06,.05):vec3(.55,.36,.1);}
 lead*=mix(.35,1.,gf);
 diffuseColor.rgb=(mix(hue,vec3(dot(hue,vec3(.33))),.45)*.17+vec3(.010,.012,.015))*(1.-.55*lead);
 gTiltA=(gh-.5)*.10*gf;gTiltB=(aH(gc+5.)-.5)*.10*gf;gRough=.25*lead*gf+.08*(1.-gf);`,
 {light:`{float on=totalEmissiveRadiance.r;float bay=.35+1.0*fract(wid*7.7),fall=mix(1.12,.62,abs(gu.y-.45)*1.6);
  totalEmissiveRadiance=on*pow(hue,vec3(.86))*vec3(1.18,1.,.80)*1.0*bay*fall*(.75+.5*gh)*(1.-.88*lead);}`});
  m.emissive=new THREE.Color(0); m.userData.noShadow=true; return m;
}
// Strip following an arch, uv in metres. a,b: [half width, rise]; spring y=0.
export function ringGeo(a,b,y0,d,back=.1,n=10){
  const A=archLine(0,y0,a[0],0,a[1],n),B=archLine(0,y0,b[0],0,b[1],n),p=[],uv=[],w=Math.abs(b[0]-a[0]); let s=0;
  const quad=(P,Q,R,S,U)=>{ p.push(...P,...Q,...R,...P,...R,...S); uv.push(...U[0],...U[1],...U[2],...U[0],...U[2],...U[3]); };
  for(let i=1;i<Math.min(A.length,B.length);i++){
    const l=Math.hypot(B[i][0]-B[i-1][0],B[i][1]-B[i-1][1]),t=s+l,u=[[s,0],[s,w],[t,w],[t,0]];
    quad([...A[i-1],d],[...B[i-1],d],[...B[i],d],[...A[i],d],u);
    quad([...B[i-1],d],[...B[i-1],d-back],[...B[i],d-back],[...B[i],d],u); quad([...A[i-1],d-back],[...A[i-1],d],[...A[i],d],[...A[i],d-back],u); s=t;
  }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g;
}
// Continuous moulding around an arch, jambs included: profile [half width, depth].
export function mouldGeo(profile,y0,ratio,n=12){
  const p=[],uv=[],ix=[],rows=profile.map(([hw,d])=>({l:archLine(0,y0,hw,0,hw*ratio,n),d})),m=rows[0].l.length;
  rows.forEach(({l,d},j)=>{ let s=0; l.forEach(([x,y],i)=>{ if(i) s+=Math.hypot(x-l[i-1][0],y-l[i-1][1]); p.push(x,y,d); uv.push(s,j/rows.length);
    if(i&&j){ const a=j*m+i; ix.push(a-m-1,a-m,a,a-m-1,a,a-1); } }); });
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// The two mosaics that flank the tower share a sheet.
// Figures follow the massing and colours in public photographs, not a copy.
export function mosaicMaterial(){
  const m=new THREE.MeshStandardMaterial({roughness:.62,side:THREE.DoubleSide});
  if(typeof document==="undefined") return m;
  const c=document.createElement("canvas"); c.width=512; c.height=512; const g=c.getContext("2d");
  const R=(a,b)=>{ const s=Math.sin(a*12.9898+b*78.233)*43758.5453; return s-Math.floor(s); };
  [["#a9493c","#8f9b9f"],["#b08a3e","#5c7391"]].forEach(([robe,tunic],i)=>{
    const P=(pts,f)=>{ g.beginPath(); pts.forEach(([x,y],j)=>g[j?"lineTo":"moveTo"](i*192+x,y)); g.closePath(); g.fillStyle=f; g.fill(); };
    g.fillStyle="#b99a5b"; g.fillRect(i*192,0,192,512); P([[0,455],[192,455],[192,512],[0,512]],"#8a5a3c");
    g.beginPath(); g.arc(i*192+96,150,40,0,7); g.fillStyle="#d9bd74"; g.fill();
    P([[62,205],[130,205],[140,470],[52,470]],tunic); P([[54,215],[104,192],[146,214],[156,330],[132,415],[58,398],[92,330]],robe);
    P([[74,232],[92,300],[70,330],[48,300]],tunic); P([[80,140],[112,140],[110,178],[96,204],[82,178]],"#b98a68");
    P([[74,150],[80,122],[112,122],[118,150],[112,138],[80,138]],"#776a5e"); P([[82,170],[110,170],[104,206],[96,216],[88,206]],"#8b7f72");
    g.fillStyle="#d8c9a0"; g.fillRect(i*192+118,252,30,40);
    for(let j=0;j<9;j++){ g.strokeStyle="rgba(50,24,20,.28)"; g.lineWidth=2; g.beginPath(); g.moveTo(i*192+66+j*9,240+R(j,i)*50); g.lineTo(i*192+58+j*10,440-R(j,3)*30); g.stroke(); }
  });
  for(let y=0;y<512;y+=5) for(let x=0;x<384;x+=5){ g.fillStyle=R(x,y)>.5?"rgba(255,240,205,.10)":"rgba(30,18,14,.13)"; g.fillRect(x,y,4,4); }
  m.map=new THREE.CanvasTexture(c); m.map.colorSpace=THREE.SRGBColorSpace; m.map.anisotropy=8; return m;
}
export function sheetGeo(outline,u0,u1,v0,v1){
  const s=new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)))),p=s.attributes.position,uv=s.attributes.uv;
  s.computeBoundingBox(); const {min:a,max:b}=s.boundingBox;
  for(let i=0;i<p.count;i++) uv.setXY(i,u0+(u1-u0)*(p.getX(i)-a.x)/(b.x-a.x),v0+(v1-v0)*(p.getY(i)-a.y)/(b.y-a.y));
  return s;
}
// Bake small instanced pieces into one mesh per material: far fewer draw calls
// for the same triangles. Large repeats (bars, boxes) stay instanced.
export function compact(group,limit=4000){
  const by=new Map();
  for(const m of [...group.children]){
    const g=m.geometry,n=g.index?g.index.count:g.attributes.position.count;
    if(m.isInstancedMesh&&n/3*m.count>limit) continue;
    const key=m.material.uuid; if(!by.has(key)) by.set(key,[]); by.get(key).push(m);
  }
  const p=new THREE.Vector3(),I=new THREE.Matrix4(),N=new THREE.Matrix3();
  for(const list of by.values()){
    if(list.length<2) continue;
    const tinted=list.some(m=>m.instanceColor), size=list.reduce((s,m)=>s+(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)*(m.isInstancedMesh?m.count:1),0);
    const P=new Float32Array(size*3),Q=new Float32Array(size*3),U=new Float32Array(size*2),C=tinted?new Float32Array(size*3).fill(.41):null; let o=0;
    for(const m of list){
      const g=m.geometry,a=g.attributes.position.array,b=g.attributes.normal.array,u=g.attributes.uv?.array,ix=g.index?.array,n=ix?ix.length:a.length/3;
      for(let c=0;c<(m.isInstancedMesh?m.count:1);c++){
        if(m.isInstancedMesh) m.getMatrixAt(c,I); else I.identity(); N.getNormalMatrix(I); const flip=I.determinant()<0;
        for(let i=0;i<n;i++,o++){
          const q=flip?i-i%3+[0,2,1][i%3]:i,v=ix?ix[q]:q;
          p.set(a[3*v],a[3*v+1],a[3*v+2]).applyMatrix4(I).toArray(P,3*o); p.set(b[3*v],b[3*v+1],b[3*v+2]).applyMatrix3(N).normalize().toArray(Q,3*o);
          if(u){ U[2*o]=u[2*v]; U[2*o+1]=u[2*v+1]; } if(C&&m.instanceColor) C.set(m.instanceColor.array.subarray(3*c,3*c+3),3*o);
        }
      }
    }
    const g=new THREE.BufferGeometry(),first=list[0]; g.setAttribute("position",new THREE.BufferAttribute(P,3)); g.setAttribute("normal",new THREE.BufferAttribute(Q,3)); g.setAttribute("uv",new THREE.BufferAttribute(U,2));
    if(C){ g.setAttribute("color",new THREE.BufferAttribute(C,3)); first.material.vertexColors=true; }
    g.computeBoundingSphere(); const mesh=new THREE.Mesh(g,first.material); mesh.name=first.name; mesh.castShadow=first.castShadow; mesh.receiveShadow=true; mesh.matrixAutoUpdate=false;
    for(const m of list){ group.remove(m); if(m.isInstancedMesh) m.dispose(); } group.add(mesh);
  }
  return group;
}
// Hand each large array to the graphics card, then let the page's copy go. Collision
// and culling read geometry before the first draw, and a lost context asks for a reload.
export function release(group){
  const drop=function(){ this.array=null; };
  for(const m of group.children){
    if(m.isInstancedMesh) continue; const g=m.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); if(!g.boundingBox) g.computeBoundingBox();
    for(const a of [...Object.values(g.attributes),g.index]) if(a&&!a.isInterleavedBufferAttribute) a.onUpload(drop);
    for(const t of [m.material.map,m.material.normalMap]) if(t?.isDataTexture) t.onUpdate=()=>{ t.image.data=null; };
  }
  return group;
}
