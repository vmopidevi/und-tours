// Small geometry and material kit for the two hand-modeled landmarks.
// Everything is original and procedural: no textures, UV sets or downloads.
import * as THREE from "three";

/* ---------------------------------------------------------------- outlines */
// Arch polylines run right foot -> crown -> left foot, so closing them is CCW.
export function archLine(cx,y0,hw,spring,rise=hw,n=10){
  const out=[[cx+hw,y0]];
  if(rise>hw*1.001){                                   // pointed
    const R=(hw*hw+rise*rise)/(2*hw), a=Math.asin(Math.min(1,rise/R)), c=hw-R;
    for(let i=0;i<=n;i++) out.push([cx+c+R*Math.cos(a*i/n),spring+R*Math.sin(a*i/n)]);
    for(let i=n-1;i>=0;i--) out.push([cx-c-R*Math.cos(a*i/n),spring+R*Math.sin(a*i/n)]);
  }else{                                               // round or segmental
    const R=(hw*hw+rise*rise)/(2*rise), a=Math.asin(Math.min(1,hw/R)), c=spring+rise-R;
    for(let i=0;i<=2*n;i++){
      const t=a*(1-i/n); out.push([cx+R*Math.sin(t),c+R*Math.cos(t)]);
    }
  }
  out.push([cx-hw,y0]);
  return out;
}
export const band=(outer,inner)=>[...outer,...inner.slice().reverse()];
export const quadLine=(u0,u1,y0,y1)=>[[u0,y0],[u1,y0],[u1,y1],[u0,y1]];
export function circle(cx,cy,r,n=28,a0=0){
  return Array.from({length:n},(_,i)=>{
    const a=a0+i*2*Math.PI/n; return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
  });
}
const area=p=>p.reduce((s,[x,y],i)=>{
  const [u,v]=p[(i+1)%p.length]; return s+x*v-u*y;},0)/2;
const clean=p=>p.filter(([x,y],i)=>{
  const [u,v]=p[(i+p.length-1)%p.length]; return Math.abs(x-u)+Math.abs(y-v)>1e-5;});
const ccw=p=>area(p)<0?p.slice().reverse():p;

// Plan polygons run south side west->east first, so outward is (-ez, ex).
export const rect=(x0,x1,z0,z1)=>[[x0,z1],[x1,z1],[x1,z0],[x0,z0]];
export const ngon=(x,z,apothem,n=8)=>Array.from({length:n},(_,i)=>{
  const a=(2*i-1)*Math.PI/n, r=apothem/Math.cos(Math.PI/n);
  return [x+r*Math.sin(a),z+r*Math.cos(a)];
});
export function offset(poly,d){
  const n=poly.length, N=poly.map(([x,z],i)=>{
    const [u,v]=poly[(i+1)%n], l=Math.hypot(u-x,v-z); return [-(v-z)/l,(u-x)/l];
  });
  return poly.map(([x,z],i)=>{
    const [a,b]=N[(i+n-1)%n],[c,e]=N[i], k=d/(1+a*c+b*e);
    return [x+(a+c)*k,z+(b+e)*k];
  });
}

/* ------------------------------------------------- triangles in (u,y,depth) */
export function slab(outline,d0,d1,holes=[],back=false){
  const tris=[], o=ccw(clean(outline)), hs=holes.map(h=>ccw(clean(h)).reverse());
  const all=[o,...hs].flat(), V=a=>a.map(([x,y])=>new THREE.Vector2(x,y));
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(V(o),hs.map(V))){
    const A=all[a],B=all[b],C=all[c];
    tris.push([...A,d1],[...B,d1],[...C,d1]);
    if(back) tris.push([...C,d0],[...B,d0],[...A,d0]);
  }
  if(d0!==d1) for(const r of [o,...hs]) for(let i=0;i<r.length;i++){
    const A=r[i],B=r[(i+1)%r.length];
    tris.push([...A,d0],[...B,d0],[...B,d1],[...A,d0],[...B,d1],[...A,d1]);
  }
  return tris;
}
export function geometryOf(tris){
  const g=new THREE.BufferGeometry(), us=tris.map(p=>p[0]), ys=tris.map(p=>p[1]);
  const span=a=>[a.reduce((s,v)=>Math.min(s,v),1e9),a.reduce((s,v)=>Math.max(s,v),-1e9)];
  const [a,b]=span(us),[c,d]=span(ys);
  g.setAttribute("position",new THREE.Float32BufferAttribute(tris.flat(),3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(
    tris.flatMap(p=>[(p[0]-a)/(b-a||1),(p[1]-c)/(d-c||1)]),2));
  g.computeVertexNormals();
  return g;
}
// Turned profile: [radius, y] pairs, y in final units, radius scaled by caller.
export const turned=(profile,n=16)=>new THREE.LatheGeometry(
  profile.map(([r,y])=>new THREE.Vector2(r,y)),n);

/* ----------------------------------------------------------------- builder */
export class Kit{
  constructor(name,materials){
    this.name=name; this.mats=materials; this.inst=new Map(); this.soup=new Map();
    this.memo=new Map();
    this.boxG=new THREE.BoxGeometry();
    this.cylG=new THREE.CylinderGeometry(1,1,1,18);
    this.ballG=new THREE.SphereGeometry(1,14,10);
  }
  geo(key,make){
    if(!this.memo.has(key)) this.memo.set(key,make());
    return this.memo.get(key);
  }
  need(m){ if(!this.mats[m]) throw new Error(this.name+": no material "+m); }
  put(g,m,matrix,tint){
    this.need(m);
    const key=g.uuid+m;
    if(!this.inst.has(key)) this.inst.set(key,{g,m,list:[]});
    this.inst.get(key).list.push([matrix,tint]);
  }
  tri(m,a,b,c,uv){
    this.need(m);
    if(!this.soup.has(m)) this.soup.set(m,{p:[],uv:[]});
    const s=this.soup.get(m); s.p.push(...a,...b,...c);
    s.uv.push(...(uv||[0,0,0,0,0,0]));
  }
  quad(m,a,b,c,d,uv){
    this.tri(m,a,b,c,uv&&[...uv[0],...uv[1],...uv[2]]);
    this.tri(m,a,c,d,uv&&[...uv[0],...uv[2],...uv[3]]);
  }
  // Frame on a wall: u right as seen from outside, y up, d outward.
  frame(x,z,nx,nz,y0=0){
    const k=this, P=(u,y,d=0)=>[x+nz*u+nx*d,y0+y,z-nx*u+nz*d];
    const f={P,
      at:(u,d=0)=>k.frame(x+nz*u+nx*d,z-nx*u+nz*d,nx,nz,y0),
      put(g,m,u,y,d,sx=1,sy=1,sz=1,roll=0,tint){
        const c=Math.cos(roll),s=Math.sin(roll),[X,Y,Z]=P(u,y,d);
        k.put(typeof g==="string"?k[g+"G"]:g,m,new THREE.Matrix4().set(
          nz*c*sx,-nz*s*sy,nx*sz,X,
          s*sx,c*sy,0,Y,
          -nx*c*sx,nx*s*sy,nz*sz,Z,
          0,0,0,1),tint);
      },
      box(m,u0,u1,y0,y1,d0,d1,tint){
        f.put("box",m,(u0+u1)/2,(y0+y1)/2,(d0+d1)/2,u1-u0,y1-y0,d1-d0,0,tint);
      },
      col(m,u,y0,y1,d,r,r2=r){ f.put("cyl",m,u,(y0+y1)/2,d,r,y1-y0,r2); },
      // straight bar in the wall plane
      bar(m,u,y,uu,yy,w,d0,d1){
        f.put("box",m,(u+uu)/2,(y+yy)/2,(d0+d1)/2,Math.hypot(uu-u,yy-y),w,d1-d0,
          Math.atan2(yy-y,uu-u));
      },
      add(m,tris){ for(let i=0;i<tris.length;i+=3)
        k.tri(m,P(...tris[i]),P(...tris[i+1]),P(...tris[i+2])); },
      // wall skin with true openings and lined reveals
      wall(m,outline,holes,reveal=.3,lining=m){
        f.add(m,slab(outline,0,0,holes));
        for(const h of holes){
          const r=ccw(clean(h));
          r.forEach((a,i)=>{ const b=r[(i+1)%r.length];
            k.quad(lining,P(...a,0),P(...b,0),P(...b,-reveal),P(...a,-reveal)); });
        }
      }};
    return f;
  }
  edges(poly,y0=0){
    return poly.map(([x,z],i)=>{
      const [u,v]=poly[(i+1)%poly.length], l=Math.hypot(u-x,v-z);
      const f=this.frame((x+u)/2,(z+v)/2,-(v-z)/l,(u-x)/l,y0); f.len=l; return f;
    });
  }
  // Mitred moulding: profile is [out, y] running up the outside.
  sweep(m,poly,profile){
    const rings=profile.map(([o,y])=>offset(poly,o).map(([x,z])=>[x,y,z]));
    for(let j=1;j<rings.length;j++) for(let i=0;i<poly.length;i++){
      const n=(i+1)%poly.length;
      this.quad(m,rings[j-1][i],rings[j-1][n],rings[j][n],rings[j][i]);
    }
  }
  cap(m,poly,y){
    for(let i=1;i<poly.length-1;i++) this.tri(m,...[0,i,i+1].map(j=>[poly[j][0],y,poly[j][1]]));
  }
  hip(m,poly,y,inset,rise){
    this.sweep(m,poly,[[0,y],[-inset,y+rise]]); this.cap(m,offset(poly,-inset),y+rise);
  }
  spire(m,poly,y,h,x,z){
    poly.forEach(([a,b],i)=>{ const [c,d]=poly[(i+1)%poly.length];
      this.tri(m,[a,y,b],[c,y,d],[x,y+h,z]); });
  }
  // round bar between two world points
  rod(m,a,b,r,g=this.cylG,r2=r){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),l=v.length();
    this.put(g,m,new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()),
      new THREE.Vector3(r,l,r2)));
  }
  build(scene){
    const group=new THREE.Group(); group.name=this.name;
    const finish=(mesh,m)=>{
      mesh.name=this.name+" / "+m; mesh.castShadow=!this.mats[m].userData.noShadow;
      mesh.receiveShadow=true; mesh.matrixAutoUpdate=false; group.add(mesh);
    };
    for(const [m,s] of this.soup){
      const g=new THREE.BufferGeometry();
      g.setAttribute("position",new THREE.Float32BufferAttribute(s.p,3));
      g.setAttribute("uv",new THREE.Float32BufferAttribute(s.uv,2));
      g.computeVertexNormals(); g.computeBoundingSphere();
      finish(new THREE.Mesh(g,this.mats[m]),m);
    }
    const tint=new THREE.Color();
    for(const {g,m,list} of this.inst.values()){
      const mesh=new THREE.InstancedMesh(g,this.mats[m],list.length), tinted=list.some(e=>e[1]);
      list.forEach(([x,t],i)=>{ mesh.setMatrixAt(i,x);
        if(tinted) mesh.setColorAt(i,t?tint.setRGB(...t):tint.setRGB(1,1,1)); });
      mesh.userData.kitBatch=true; mesh.computeBoundingSphere(); finish(mesh,m);
    }
    this.inst.clear(); this.soup.clear(); this.memo.clear();
    scene.add(group); return group;
  }
}

/* --------------------------------------------------------------- materials */
const VERT_HEAD="varying vec3 aP;varying vec3 aN;varying vec2 aUv;\n";
const VERT=`#include <begin_vertex>
 vec4 a4=vec4(position,1.);vec3 a3=normal;
 #ifdef USE_INSTANCING
  a4=instanceMatrix*a4;a3=mat3(instanceMatrix)*a3;
 #endif
 aP=(modelMatrix*a4).xyz;aN=mat3(modelMatrix)*a3;aUv=uv;`;
const FRAG_HEAD=VERT_HEAD+`
float aH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float aNz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(aH(i),aH(i+vec2(1,0)),f.x),mix(aH(i+vec2(0,1)),aH(i+1.),f.x),f.y);}
`;
// Shared surface coordinates: along the wall, and up it (or up the slope).
const COORD=`
 vec3 gN=normalize(aN);float gH=length(gN.xz);
 vec2 gT=gH>.16?normalize(vec2(gN.z,-gN.x)):vec2(1.,0.);
 vec2 gQ=vec2(dot(aP.xz,gT),gH>.16?aP.y/gH:dot(aP.xz,vec2(0.,1.)));
 vec2 gW=fwidth(gQ);float gTiltA=0.,gTiltB=0.,gRough=0.;`;

function surface(options,code,rough=""){
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...options});
  m.customProgramCacheKey=()=>"landmark"+code+rough;
  m.onBeforeCompile=s=>{
    s.vertexShader=VERT_HEAD+s.vertexShader.replace("#include <begin_vertex>",VERT);
    s.fragmentShader=FRAG_HEAD+s.fragmentShader
      .replace("#include <map_fragment>",COORD+code)
      .replace("#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+gRough,.04,1.);")
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
 normal=normalize(normal+(viewMatrix*vec4(gT.x,0.,gT.y,0.)).xyz*gTiltA+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*gTiltB);`)
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\n"+rough);
  };
  return m;
}
// eave: height of a deep cornice that should shade the wall just below it.
export function brick(color=0xd6bd84,{eave=0,mortar=0xd9cdb0}={}){
  const c=new THREE.Color(mortar), e=eave.toFixed(2);
  return surface({color,roughness:.92},`{
  vec2 s=vec2(.215,.0725);float row=floor(gQ.y/s.y);
  vec2 b=vec2(gQ.x/s.x+.5*mod(row,2.),gQ.y/s.y);
  // Single bricks and fine grain are worked out only where they can be seen.
  vec2 w=gW/s;float near=1.-smoothstep(.22,.62,max(w.x*.7,w.y)),mid=1.-smoothstep(.05,.16,max(gW.x,gW.y));
  vec2 id=floor(b),f=fract(b);
  float r=.5,r2=.5;if(near>0.){r=aH(id);r2=aH(id+91.7);}
  vec2 j=vec2(.052,.13),e=max(w,vec2(.02,.05));
  float mort=1.-smoothstep(j.x-e.x,j.x+e.x,f.x)*smoothstep(j.x-e.x,j.x+e.x,1.-f.x)*smoothstep(j.y-e.y,j.y+e.y,f.y);
  float patchy=aNz(gQ*vec2(3.1,9.7)),fine=mid>0.?aNz(gQ*vec2(8.7,27.)+3.):.5,broad=aNz(gQ*vec2(.23,.31)+7.),streak=aNz(gQ*vec2(1.9,.11));
  vec3 col=diffuseColor.rgb*(.89+.15*(patchy-.5)+.22*(fine-.5)*mid+.13*broad-.05*streak);
  col*=mix(1.,.76+.42*r,near);
  col=mix(col,col*vec3(1.02,.86,.70),step(.8,r2)*near*.55);
  col=mix(col,vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})*.82,mix(.10,mort*.62,near));
  col*=1.-.20*near*smoothstep(.0,.16,f.y-.84)*(1.-mort);
  col*=mix(.74,1.,smoothstep(-.1,1.7,aP.y+.35*aNz(gQ*vec2(.8,2.))));
  ${eave?`if(aP.y<${e})col*=mix(.63,1.,smoothstep(0.,2.1,${e}-aP.y));`:""}
  diffuseColor.rgb=col;gTiltA=(r-.5)*.09*near;gTiltB=(r2-.5)*.10*near-.12*mort*near;}`);
}
export function stone(color,{joints=0,rough=.86,metal=0,noise=.16}={}){
  return surface({color,roughness:rough,metalness:metal},`{
  float a=aNz(gQ*vec2(2.3,5.)),b=aNz(gQ*19.),far=1.-smoothstep(.02,.09,max(gW.x,gW.y));
  diffuseColor.rgb*=${(1-noise/2).toFixed(3)}+${noise.toFixed(3)}*a+.10*(b-.5)*far;
  ${joints?`vec2 s=vec2(${(joints*2.3).toFixed(3)},${joints.toFixed(3)});float row=floor(gQ.y/s.y);
  vec2 q=vec2(gQ.x/s.x+.5*mod(row,2.),gQ.y/s.y),f=fract(q),w=gW/s;
  float k=1.-smoothstep(.02,.03+w.y*1.2,min(f.y,1.-f.y))*smoothstep(.008,.014+w.x*1.2,min(f.x,1.-f.x));
  float n=1.-smoothstep(.25,.8,w.y);diffuseColor.rgb*=1.-mix(.03,.24*k,n);
  diffuseColor.rgb*=1.+(aH(floor(q))-.5)*.13*n;`:""}
  diffuseColor.rgb*=mix(.76,1.,smoothstep(-.1,1.1,aP.y));}`);
}
// Natural slate. A second color makes the Main Building's banded roofs.
export function slate(color,second=null,{period=1.62,split=.5}={}){
  const c=new THREE.Color(second??color);
  return surface({color,roughness:.8},`{
  vec2 s=vec2(.29,.2);float row=floor(gQ.y/s.y);
  vec2 q=vec2(gQ.x/s.x+.5*mod(row,2.),gQ.y/s.y),f=fract(q),w=gW/s;
  float n=1.-smoothstep(.16,.48,max(w.x*.7,w.y)),r=aH(floor(q));
  float bandv=(row+.5)*s.y/${period.toFixed(3)},p=fract(bandv),aa=max(fwidth(gQ.y)/${period.toFixed(3)},.004);
  float g=${second===null?"0.":`smoothstep(${split.toFixed(3)}-aa,${split.toFixed(3)}+aa,p)*(1.-smoothstep(1.-2.*aa,1.,p))`};
  vec3 col=mix(diffuseColor.rgb,vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)}),g);
  col*=.86+.24*aNz(gQ*vec2(.9,2.2))+.10*aNz(gQ*.17);
  col*=mix(.94,(.80+.38*r)*(1.-.34*(1.-smoothstep(.05,.05+w.y+.09,f.y)))*(1.-.3*(1.-smoothstep(.02,.03+w.x,f.x))),n);
  diffuseColor.rgb=col;gTiltA=(r-.5)*.07*n;gTiltB=(aH(floor(q)+31.)-.5)*.09*n;gRough=(r-.5)*.24*n;}`,"radiance*=vec3(.62,.54,.47);irradiance*=vec3(1.,.93,.86);");
}
// Gold leaf on lozenge shingles. Meshes carry real arc-length UVs in meters.
export function gilding(color=0xffb53f,cell=.46,rough=.27){
  return surface({color,roughness:rough,metalness:1},`{
  float s=${cell.toFixed(3)};vec2 q=vec2(aUv.x+aUv.y,aUv.x-aUv.y)/s,f=fract(q),w=fwidth(q);
  float n=1.-smoothstep(.3,1.1,max(w.x,w.y))
  ;vec2 id=floor(q);float r=aH(id),r2=aH(id+17.3);
  float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float seam=1.-smoothstep(.015,.05+max(w.x,w.y)*.8,e);
  diffuseColor.rgb*=mix(.98,(.96+.06*r)*(1.-.17*seam),n)*(.95+.08*aNz(aUv*.7));
  float drift=aNz(aUv*vec2(.55,.8));
  gTiltA=(r-.5)*.05*n+(f.x+f.y-1.)*.02*n+(drift-.5)*.07;gTiltB=(r2-.5)*.05*n+(f.x-f.y)*.02*n;gRough=(r2-.5)*.065*n+(drift-.5)*.075+.045*(1.-n);}`,
  "radiance=mix(vec3(dot(radiance,vec3(.32,.5,.18))),radiance,.3)*vec3(1.12,1.,.86)*2.05;");
}
export function gold(color=0xffb53f,rough=.3){
  return surface({color,roughness:rough,metalness:1},
    `diffuseColor.rgb*=.93+.12*aNz(gQ*7.);`,"radiance=mix(vec3(dot(radiance,vec3(.32,.5,.18))),radiance,.3)*vec3(1.12,1.,.86)*2.05;");
}
export function plain(color,rough=.8,metal=0){
  return surface({color,roughness:rough,metalness:metal},
    `diffuseColor.rgb*=.94+.11*aNz(gQ*5.);`);
}
// Clear glazing. Instance tint: r = room id 0..1, g = how far a blind is drawn.
const LIT="#include <emissivemap_fragment>\n";
export function glazing(){
  const m=surface({color:0x66757f,roughness:.21,metalness:.54},`{
  float id=vColor.r,blind=step(1.-vColor.g,aUv.y);
  vec3 room=diffuseColor.rgb*(.62+.55*fract(id*7.31));
  room=mix(room,vec3(.035,.042,.045),.35+.25*fract(id*3.7));
  diffuseColor.rgb=mix(room,vec3(.52,.49,.42)*(.82+.2*fract(id*5.3)),blind*.82);
  gRough=blind*.22+.1*smoothstep(.04,.22,max(gW.x,gW.y));gTiltA=(aNz(gQ*1.7+id*40.)-.5)*.05;gTiltB=(aNz(gQ*1.3+id*90.)-.5)*.05;}`,
  "radiance*=1.5;");
  return lit(m,"totalEmissiveRadiance*=step(.52,fract(vColor.r*13.7))*(.45+.7*fract(vColor.r*5.9))*(1.-.35*step(1.-vColor.g,aUv.y));");
}
// Leaded, painted glass. Dull outside by day, colored when lit from inside.
export function stained(){
  const m=surface({color:0x5d6672,roughness:.24,metalness:.28},`
  vec2 sg=vec2(gQ.x/.21,gQ.y/.27);sg.x+=.5*mod(floor(sg.y),2.);vec2 sf=fract(sg),sw=fwidth(sg);
  float sr=aH(floor(sg)),sn=1.-smoothstep(.35,1.1,max(sw.x,sw.y));
  vec3 hue=sr<.3?vec3(.13,.20,.42):sr<.5?vec3(.42,.13,.12):sr<.66?vec3(.46,.34,.12):sr<.82?vec3(.12,.30,.22):vec3(.40,.40,.38);
  float lead=1.-smoothstep(.04,.09+max(sw.x,sw.y),min(min(sf.x,1.-sf.x),min(sf.y,1.-sf.y)));
  hue=mix(vec3(.24,.25,.29),hue,.25+.75*sn);
  diffuseColor.rgb=mix(diffuseColor.rgb*.42,hue*.62,.34)*(1.-.6*lead*sn);
  gTiltA=(sr-.5)*.12*sn;gTiltB=(aH(floor(sg)+5.)-.5)*.12*sn;`,"radiance*=1.25;");
  return lit(m,"totalEmissiveRadiance*=mix(hue,vec3(dot(hue,vec3(.4)))*vec3(1.25,1.,.72),.45)*2.4*(1.-.8*lead*sn);");
}
function lit(m,code){
  const old=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+code; m.userData.noShadow=true;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader
    .replace("#include <color_fragment>","").replace("#include <emissivemap_fragment>",LIT+code); };
  return m;
}

// Rectangular cores inset well inside the closed walls of Main and the nave.
// For occlusion the ENTIRE box, projected part-way toward the eye, must
// fit inside one core at one common interpolation fraction. Convexity then
// guarantees every ray hits the shell first. Never apply to shadow draws.
const cores=[[-12,16,1,17,6,14],[-30,34,1,17,-24,-8],[-6,10,1,17,-40,-25],[-69,-54,1,11,12,61]];
// Inset by the maximum cached eye displacement. When the eye moves,
// every point on each occluded ray moves by at most that displacement.
const pad=.5,inner=cores.map(bounds=>bounds.map((v,i)=>v+(i%2?-pad:pad)));
function hidden(box,eye){
  const a=box.min,b=box.max;
  for(const [x0,x1,y0,y1,z0,z1] of inner){
    if((eye.x<x0&&b.x<x0)||(eye.x>x1&&a.x>x1)||(eye.z<z0&&b.z<z0)||(eye.z>z1&&a.z>z1))continue;
    // Intersect the six half-space constraints on the common fraction.
    let lo=0,hi=1;
    for(let j=0;j<3;j++){
      const e=j===0?eye.x:j===1?eye.y:eye.z,l=j===0?x0:j===1?y0:z0,h=j===0?x1:j===1?y1:z1;
      const u=(j===0?a.x:j===1?a.y:a.z)-e,v=(j===0?b.x:j===1?b.y:b.z)-e;
      if(u>0)lo=Math.max(lo,(l-e)/u);else if(u<0)hi=Math.min(hi,(l-e)/u);else if(e<l)hi=-1;
      if(v>0)hi=Math.min(hi,(h-e)/v);else if(v<0)lo=Math.max(lo,(h-e)/v);else if(e>h)hi=-1;
      if(hi<=lo)break;
    }
    if(hi>lo+.00001&&lo>.001)return true;
  }
  return false;
}
// Register AFTER collision extraction. Preserve original draw order and batch
// count: pack only visible runs into the existing dynamic buffer. No LOD or
// distance threshold, so silhouettes, tint and subpixel detail are unchanged.
// The fixed sun always gets the complete source, even after a camera jump.
export function architecturePass(roots){
  const frustum=new THREE.Frustum(), matrix=new THREE.Matrix4(), transform=new THREE.Matrix4();
  const local=new THREE.Box3(), point=new THREE.Vector3(), batches=[];
  for(const root of roots){
    root.updateWorldMatrix(true,true);
    root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry, inst=mesh.isInstancedMesh;
      if(inst?!mesh.userData.kitBatch:!(/^Halls /.test(mesh.name)&&g.index))return;
      const tris=(g.index?.count??g.attributes.position.count)/3;
      const n=inst?mesh.count:g.index.count;
      if(inst?(n<6||n*tris<2800):tris<6000)return;
      const step=inst?Math.max(1,Math.floor(280/tris)):3*240;
      const buffers=(inst?[mesh.instanceMatrix,mesh.instanceColor]:[g.index]).filter(Boolean).map(attr=>{
        attr.setUsage(THREE.DynamicDrawUsage);return {attr,source:attr.array.slice()};
      });
      if(!g.boundingBox)g.computeBoundingBox();
      const runs=[];
      for(let i=0;i<n;i+=step){
        const end=Math.min(n,i+step),box=new THREE.Box3();
        for(let j=i;j<end;j++){
          if(inst){mesh.getMatrixAt(j,transform);box.union(local.copy(g.boundingBox).applyMatrix4(transform))}
          else box.expandByPoint(point.fromBufferAttribute(g.attributes.position,g.index.array[j]));
        }
        box.applyMatrix4(mesh.matrixWorld).expandByScalar(.03);
        runs.push({i,end,box,show:true});
      }
      batches.push({mesh,g,inst,buffers,runs});
    });
  }
  // Reuse the same conservative set while the visitor walks straight.
  // A rotation, lens change or shadow refresh always invalidates it.
  const eye=new THREE.Vector3(),rotation=new THREE.Quaternion(),lens=new THREE.Matrix4();
  let valid=false;
  return (camera,full)=>{
    if(!full&&valid&&eye.distanceToSquared(camera.position)<pad*pad&&
       rotation.equals(camera.quaternion)&&lens.equals(camera.projectionMatrix))return;
    valid=!full;eye.copy(camera.position);rotation.copy(camera.quaternion);lens.copy(camera.projectionMatrix);
    camera.updateMatrixWorld();frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const plane of frustum.planes)plane.constant+=pad;
    for(const {mesh,g,inst,buffers,runs} of batches){
      let change=false;
      for(const run of runs){
        const show=full||(frustum.intersectsBox(run.box)&&!hidden(run.box,camera.position));
        if(run.show!==show){change=true;run.show=show}
      }
      if(!change)continue;
      let n=0;
      for(const {i,end,show} of runs)if(show){
        for(const {source,attr} of buffers){const k=attr.itemSize;attr.array.set(source.subarray(i*k,end*k),n*k)}
        n+=end-i;
      }
      if(inst)mesh.count=n;else g.setDrawRange(0,n);
      if(n)for(const {attr} of buffers){attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true}
    }
  };
}
