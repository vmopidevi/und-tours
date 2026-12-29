import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit} from './sacred-heart-kit.mjs';
import {cast,LOOKS} from './bronze-mesh.mjs';
import {sorin as data,fit} from './bronze-data.mjs';

// Biondi's Father Sorin. Local +Z is the inscribed front. Dimensions apart from
// the eight-foot figure are photo interpretations; see References/Sorin/SOURCES.md.
export function addSorin(scene, land) {
  const X=10.9, Z=232.1, yaw=.044, pi=Math.PI, tau=2*pi, {sin,cos}=Math;
  land?.solids?.push([X,Z,1.75]);
  const root=new T.Group(); root.name='Edward Sorin, C.S.C. · Main Quad';
  root.position.set(X,0,Z); root.rotation.y=yaw;
  const stone=[], V=(...p)=>new T.Vector3(...p);
  let seed=19060503;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function put(g,color,batch) {
    const p=g.attributes.position,rgb=new T.Color(color),colors=new Float32Array(p.count*3);
    if (!g.index) g.setIndex(Array.from({length:p.count},(_,i)=>i));
    if (!g.attributes.normal) g.computeVertexNormals();
    for (let i=0;i<p.count;i++) colors.set([rgb.r,rgb.g,rgb.b],3*i);
    g.setAttribute('color',new T.BufferAttribute(colors,3)); batch.push(g);
  }
  function finish(parts,mat,name,y=0) {
    const m=new T.Mesh(mergeGeometries(parts,false),new T.MeshStandardMaterial({vertexColors:true,...mat}));
    m.position.y=y; m.castShadow=m.receiveShadow=true; m.name=name; root.add(m);
    for (const g of parts) g.dispose();
  }
  // One grayscale granite atlas: the left half is the inscription, the right
  // half a continuous grain field for the courses, facets and side tablets.
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'); c.fillStyle='#dfdfdf'; c.fillRect(0,0,1024,1024);
  for (let i=0;i<38000;i++) {
    c.fillStyle=i%3?'#ffffff94':'#34343445'; c.fillRect(rand()*1024,rand()*1024,1+rand()*2,1+rand()*2);
  }
  // Weathering for the plain stone only: runs below each ledge, a damp foot and
  // broad lichen-grey clouds. Every course maps the tile upright, so stains fall.
  for(let i=0;i<34;i++){const x=540+rand()*470,y=rand()*1024,r=50+rand()*120,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3?'#6d64511f':'#f3efe52e');g.addColorStop(1,'#80786600');c.fillStyle=g;c.fillRect(512,y-r,512,2*r)}
  for(let i=0;i<120;i++){const x=516+rand()*504,h=30+rand()*rand()*520,w=2+rand()*rand()*16,g=c.createLinearGradient(0,0,0,h),a=16+Math.floor(rand()*28);g.addColorStop(0,'#54452f'+a.toString(16));g.addColorStop(1,'#54452f00');c.fillStyle=g;c.fillRect(x,0,w,h)}
  c.textAlign='center'; c.textBaseline='middle';
  const lines=['D·O·M·','HOC IN MEMORIAM','EDVARDI SORIN','SVP· GEN· C·S·C·',
    'NOSTRAE DOMINAE VNIVERSITATIS','FVNDATORIS','QVI APOSTOLICIS VIRTVTIBVS CLARVS',
    'CATHOLICAE AMERICANAE','EDVCATIONIS STVDIOSISSIMVS','VIII ID· FEB· A·D· MDCCCXIV NATVS',
    'A· LXXVIII ·M·X· VIXIT','DISCIPVLI ALVMNI AMICI','VENERATIONIS GRATITVDINIS','PIGNVS POSVERE','AN· SAL· REP· MCMV·'];
  lines.forEach((t,i)=>{
    const x=i===14?321:256, y=159+49*i, maxWidth=354+5*i;
    c.font=(i===2?'bold 36px':'32px')+' Georgia,serif';
    c.fillStyle='#686866'; c.fillText(t,x+1,y+2,maxWidth); c.fillStyle='#fffdf3'; c.fillText(t,x,y,maxWidth);
  });
  const granite=new T.CanvasTexture(canvas); granite.colorSpace=T.SRGBColorSpace; granite.anisotropy=4;
  const buff=0xc6bdab, base=0xa2947b, light=0xd8d1c1, shade=0x897e6e, step=0xb09f82;
  function face(a,b,d,e,col,letter=false) {
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...e],3));
    // Keep type undistorted across the diagonal of the tapered tablet.
    // Plain stone is mapped by position, so grain and stains keep one scale
    // and hang plumb. Sloping weatherings use the unstained foot of the tile.
    const rise=e[1]-a[1],slant=Math.hypot(Math.abs(a[0]-e[0])*(a[2]===b[2]?0:1),rise,Math.max(Math.abs(a[0]),Math.abs(a[2]))-Math.max(Math.abs(e[0]),Math.abs(e[2])));
    const slope=rise<slant*.8,v1=slope?.05+Math.min(.5,slant*.32):.985,v0=v1-Math.min(.93,slant*.32),across=a[2]===b[2]?0:2,shift=.75+(rand()-.5)*.02;
    const u=letter?.01:0,w=.49,inset=.24*(1-.343/.475),s=p=>shift+p[across]*.158;
    g.setAttribute('uv',new T.Float32BufferAttribute(letter?[u,.01,w,.01,w-inset,.99,u+inset,.99]:[s(a),v0,s(b),v0,s(d),v1,s(e),v1],2));
    g.setIndex([0,1,2,0,2,3]); put(g,col,stone);
  }
  const corner=(r,h,i)=>[[ -r,h,r],[r,h,r],[r,h,-r],[-r,h,-r]][i%4];
  function course(y,r,Y,R,col) {
    for (let i=0;i<4;i++) face(corner(r,y,i),corner(r,y,i+1),corner(R,Y,i+1),corner(R,Y,i),col);
  }
  let r=1.42,y=-.03;
  for (const [Y,R,col] of [
    [.300,1.42,base],[.312,1.405,light],[.340,1.062,buff],[.55,1.062,step],[.56,1.052,light],
    [.56,.805,buff],[.77,.805,buff],[.78,.774,shade],[.805,.806,buff],[.844,.817,light],
    [.882,.808,buff],[.915,.775,buff],[.915,.737,light],[.946,.727,buff],[.97,.684,buff],
    [1.026,.632,buff],[1.084,.613,buff],[1.12,.607,buff],[1.12,.621,shade],[1.177,.621,buff],
    [1.19,.596,light],[1.22,.58,buff],[2.93,.433,buff],[2.97,.454,buff],[2.97,.49,shade],
    [3.01,.49,buff],[3.01,.52,shade],[3.04,.52,light],[3.058,.502,base],[3.08,.537,buff],
    [3.118,.544,buff],[3.118,.568,shade],[3.16,.568,buff],[3.24,.628,buff],[3.24,.664,shade],
    [3.32,.664,light],[3.56,.401,buff],[3.56,0,buff]]) {
    course(y,r,Y,R,col); y=Y; r=R;
  }
  // Four darker polished fields follow the batter. Only the front carries text.
  for(let i=0;i<4;i++) {
    const p=(u,h)=>{const v=.586-(h-1.22)*.147/1.71;return [[u,h,v],[v,h,-u],[-u,h,-v],[-v,h,u]][i]};
    face(p(-.475,1.337),p(.475,1.337),p(.343,2.81),p(-.343,2.81),0x9fa3a3,i===0);
  }
  // Actual raised strokes, so the name remains legible in low raking light.
  const letters=[[[.72,.83],[.61,.96],[.25,.96],[.09,.82],[.11,.63],[.29,.52],[.58,.44],[.73,.32],[.7,.15],[.56,.04],[.21,.04],[.07,.17]],
    Array.from({length:21},(_,i)=>[.4+.326*sin(i*pi/10),.5+.462*cos(i*pi/10)]),
    [[.12,0],[.12,.96],[.54,.96],[.71,.82],[.71,.63],[.56,.49],[.12,.49],[.42,.49],[.72,0]],
    [[.4,0],[.4,1]],[[.1,0],[.1,1],[.71,0],[.71,1]]];
  letters.forEach((points,i)=>{
    const curve=new T.CurvePath(); let prev;
    for (const [x,h] of points) {
      const next=V((i-2)*.12+(x-.4)*.116,.604+h*.131,.811);
      if(prev) curve.add(new T.LineCurve3(prev,next)); prev=next;
    }
    const g=new T.TubeGeometry(curve,i===3?1:28,.0092,6,false);
    for (let j=0;j<g.attributes.uv.count;j++) g.attributes.uv.setX(j,.55+.4*g.attributes.uv.getX(j));
    put(g,light,stone);
  });
  finish(stone,{map:granite,roughness:.86},'Vermont granite · dedication');

  // The cast is one surface sculpted offline (sculpt/sorin.mjs) from the
  // photographs; buttons, cord and tassels are small enough to add here.
  const k=kit(),tone=v=>new T.Color(v,v,v),dark=tone(.36),mid=tone(.62),pale=tone(.92);
  for(const [i,z] of fit.button.entries())k.ball([.082,1.175-i*.0565,z+.002],[.0085,.0085,.0075],i%3?pale:mid,null,6,4);
  k.tube(fit.placket.map((z,i)=>V(.056,1.19-i*.05,z+.0005)),.0040,mid,46,4);
  const cord=fit.cord;
  for(const [dx,dz,drop] of [[0,0,0],[.026,-.022,.085]]){
    k.tube([...cord.map(([x,y,z])=>V(x+dx*.5+.004,y,z+dz)),V(.326+dx,.36-drop,.126+dz)],.0075,mid,18,5);
    const x=.328+dx,y=.36-drop,z=.126+dz;for(const [h,r] of [[0,.017],[-.027,.020],[-.054,.018]])k.ball([x,y+h,z],[r,.013,r],pale,null,8,5);
    k.rod(V(x,y-.066,z),V(x+.004,y-.150,z),.015,.026,mid,9);
  }
  const statue=new T.Mesh(cast(data,LOOKS.sorin,k.mesh(null,'').geometry),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.26}));
  statue.position.y=3.674;statue.castShadow=statue.receiveShadow=true;statue.name='Biondi · bronze study';root.add(statue);

  // Pines and chrysanthemums: gardens.mjs, with the rest of the planting.
  scene.add(root);
}
