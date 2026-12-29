// World War I Memorial Door, east transept of the Basilica (Kervick & Fagan, 1924).
// "God, Country, Notre Dame". Original procedural model scaled from photographs,
// not surveyed. Local wall frame: u north, y up, d out from the transept (east).
// As photographed today: carved oak doors, 1944 statues, sloped walk, no steps.
import * as THREE from "three";
import {Kit,archLine,band,quadLine,circle,rect,ngon,slab,geometryOf,turned,
  stone,plain} from "./landmark-kit.mjs";
import {agedBrick,compact,lamplit,lamps,agedSlate,release} from "./basilica-finish.mjs";
import {BASILICA} from "./landmark-plan.mjs";

const SITE={wallX:-46.01,axisZ:32,doorX:-43.6,faceX:-42.65,landingX:-41.6,footX:-35.5,rise:.32,
  halfWidth:1.36,doorHalf:.85,flareX:-41.4,railEndX:-38.6,endHalfWidth:2.03,...BASILICA.memorial};
const {sqrt,abs,min,max,sin,cos,PI}=Math;
const hypot=(a,b,c=0)=>sqrt(a*a+b*b+c*c);              // Math.hypot is about 10x slower
const clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{ const t=clamp((v-a)/(b-a)); return t*t*(3-2*t); };
const hash=(x,y)=>{ const s=sin(x*12.9898+y*78.233)*43758.5453; return s-Math.floor(s); };
const walkHalf=x=>SITE.halfWidth+(SITE.endHalfWidth-SITE.halfWidth)*
  clamp((min(x,SITE.railEndX)-SITE.flareX)/(SITE.railEndX-SITE.flareX))**2;
const walkY=x=>SITE.rise*clamp((SITE.footX-x)/(SITE.footX-SITE.landingX));

/* ------------------------------------------------------------- lettering */
// Carved uncials drawn from the door itself: crescents, flared feet that touch
// the edge of the field, curled terminals. [advance, stroke, stroke...]; a
// stroke is x,y,width triples on a unit cap height, joined by a smooth curve.
const STEM=(x,top=1,foot=.2)=>[x,top,.2,x,top-.13,.13,x,.14,.13,x,0,foot];
const RING=(x,w,t,b=0)=>[[x,t,.05,x-w*.72,t*.84,.14,x-w,t*.5,.2,x-w*.72,t*.16,.14,x,b,.05],[x,t,.05,x+w*.72,t*.84,.14,x+w,t*.5,.2,x+w*.72,t*.16,.14,x,b,.05]];
const ARM=[.18,.94,.1,.38,.97,.07,.62,1,.12];
const GLYPH={
  O:[.86,...RING(.43,.34,1),[.43,1.02,.2,.43,.95,.04],[.43,.05,.04,.43,-.02,.2]],
  U:[.84,[.34,1,.15,.18,.88,.08,.08,.52,.19,.16,.17,.17,.38,.03,.08,.62,.14,.05],STEM(.70)],
  R:[.86,STEM(.13),[.03,.97,.08,.36,.98,.08,.58,.86,.15,.57,.67,.15,.36,.54,.07,.16,.53,.05],[.33,.53,.07,.5,.3,.16,.68,.07,.13,.88,.05,.09]],
  G:[.86,[.80,.90,.18,.62,.98,.08,.34,.93,.12,.10,.62,.2,.11,.3,.19,.34,.04,.10,.62,.07,.13,.74,.27,.16,.64,.44,.10,.46,.42,.07,.42,.31,.09]],
  A:[.82,ARM,STEM(.66),[.40,.96,.05,.25,.66,.14,.21,.3,.14,.13,.06,.10,.02,.12,.09],[.2,.45,.05,.66,.45,.06]],
  L:[.70,STEM(.14),[.12,.03,.06,.32,.02,.07,.52,.05,.12],[.54,.02,.14,.55,.22,.11,.52,.40,.09,.42,.50,.1]],
  N:[.88,[.0,.9,.07,.1,.99,.12,.15,.8,.13,.15,.14,.13,.15,0,.2],[.15,.76,.05,.36,.97,.08,.62,.9,.15,.68,.6,.17,.61,.25,.14,.68,.05,.1,.86,.07,.1]],
  T:[.78,[.03,.82,.1,.12,.96,.08,.38,.95,.09,.62,.97,.08,.75,.85,.1,.68,.75,.08],[.38,.95,.11,.38,.8,.13,.38,.14,.13,.38,0,.2]],
  D:[.88,STEM(.21),[.02,.95,.1,.3,.98,.07,.62,.88,.13,.79,.5,.2,.62,.12,.13,.3,.02,.07,.02,.05,.1]],
  E:[.76,[.70,.86,.17,.52,.98,.08,.3,.93,.12,.09,.5,.2,.3,.07,.12,.52,.02,.08,.70,.14,.17],[.1,.5,.05,.42,.5,.06,.54,.5,.15]],
  I:[.32,[.0,.9,.07,.12,.99,.12,.17,.8,.13,.17,.14,.13,.17,0,.2]],
  S:[.70,[.62,.84,.17,.46,.98,.08,.2,.92,.12,.14,.7,.15,.34,.53,.15,.55,.34,.16,.48,.08,.12,.24,.02,.08,.06,.18,.17]],
  Y:[.82,[.03,.97,.14,.15,.86,.12,.22,.62,.13,.42,.48,.08,.62,.56,.05],[.74,1,.2,.68,.8,.12,.62,.4,.13,.4,.06,.1,.18,.05,.13]],
  V:[.82,[.3,1,.14,.13,.84,.1,.09,.5,.19,.2,.16,.14,.42,-.02,.07],[.42,-.02,.07,.62,.3,.12,.69,.7,.13,.68,1,.2]],
  C:[.84,[.78,.84,.17,.60,.98,.08,.34,.93,.12,.10,.5,.2,.32,.07,.12,.58,.02,.08,.78,.16,.16]],
  J:[.56,[.12,.94,.08,.34,.99,.14,.38,.8,.13,.37,.2,.13,.22,.02,.08,.03,.12,.12]],
  M:[1.06,...RING(.33,.26,1).slice(0,1),[.33,1,.05,.5,.84,.12,.53,.4,.14,.52,0,.18],[.53,.8,.05,.72,.98,.08,.92,.8,.15,.95,.4,.16,.84,.02,.1]],
  o:[.60,...RING(.29,.23,.63)],
  d:[.64,...RING(.29,.23,.60),[.34,.97,.08,.5,.95,.11,.54,.7,.12,.54,.1,.11,.62,-.01,.09]],
  u:[.66,[.02,.6,.08,.1,.55,.12,.11,.17,.13,.26,.02,.08,.5,.17,.04],[.52,.65,.15,.52,.5,.11,.52,.1,.11,.62,-.01,.09]],
  n:[.66,[.01,.56,.07,.1,.61,.12,.12,.1,.11,.12,-.01,.16],[.12,.46,.04,.3,.63,.07,.5,.5,.13,.51,.14,.12,.6,-.01,.09]],
  t:[.48,[.24,.94,.07,.18,.6,.12,.17,.2,.13,.28,.01,.08,.44,.1,.08],[.0,.60,.09,.44,.62,.07]],
  r:[.48,[.01,.56,.07,.1,.61,.12,.12,.1,.11,.12,-.01,.16],[.12,.44,.04,.27,.62,.07,.43,.53,.15]],
  y:[.62,[.0,.6,.09,.09,.5,.13,.11,.2,.13,.27,.05,.07,.5,.18,.04],[.52,.65,.15,.52,.4,.11,.5,-.1,.11,.28,-.28,.07,.0,-.2,.14]],
  a:[.62,[.1,.56,.11,.27,.64,.06,.47,.55,.12,.48,.1,.12,.6,-.01,.09],[.48,.36,.04,.2,.34,.09,.07,.17,.14,.2,.01,.08,.46,.13,.04]],
  m:[.96,...RING(.29,.23,.63).slice(0,1),[.29,.63,.05,.46,.5,.11,.46,.0,.15],[.46,.46,.04,.64,.64,.07,.84,.45,.14,.83,.12,.13,.7,-.02,.09]],
  e:[.58,[.08,.31,.04,.47,.34,.07,.47,.52,.11,.29,.64,.05,.09,.46,.14,.07,.2,.15,.29,.0,.07,.52,.1,.1]],
  i:[.28,[.02,.56,.07,.12,.61,.12,.14,.1,.12,.2,-.01,.1],[.13,.8,.13,.14,.86,.13]],
  c:[.54,[.48,.52,.15,.3,.64,.06,.1,.5,.13,.06,.3,.16,.14,.06,.12,.3,0,.06,.5,.1,.12]],
  h:[.66,[.0,.93,.07,.1,.99,.12,.12,.1,.12,.12,-.01,.16],[.12,.46,.04,.3,.63,.07,.5,.5,.13,.51,.14,.12,.44,-.1,.09]],
  l:[.30,[.0,.93,.07,.1,.99,.12,.12,.2,.12,.24,.0,.09]],
  f:[.46,[.44,.86,.13,.3,.98,.07,.17,.84,.13,.17,.1,.12,.17,-.02,.16],[.0,.60,.08,.40,.62,.07]],
  // spurred capitals, used only on the ribbon
  "1":[.92,[.84,.84,.13,.62,.98,.08,.36,.92,.12,.15,.6,.18,.18,.24,.17,.44,.02,.09,.72,.1,.12,.76,.34,.15,.66,.46,.09,.5,.42,.1],[.16,.52,.05,.06,.60,.07,-.03,.52,.09]],
  "2":[.88,[.80,.82,.15,.62,.98,.08,.36,.92,.12,.15,.5,.18,.36,.07,.12,.60,.02,.08,.82,.18,.13],[.16,.50,.05,.06,.60,.07,-.03,.52,.09]],
  "3":[.98,[-.02,.80,.10,.10,.97,.08,.24,.86,.13,.25,.4,.13,.2,.1,.12,.04,.02,.12],[.25,.72,.05,.48,.98,.08,.72,.84,.15,.76,.4,.15,.70,.08,.11,.86,-.02,.07,.98,.1,.10]],
  "4":[.92,[.24,.96,.12,.25,.5,.13,.24,.04,.12],[-.03,.84,.09,.10,.98,.08,.40,.97,.08,.70,.82,.13,.82,.48,.18,.68,.12,.13,.40,.01,.08,.12,.03,.07,-.02,.14,.09]],
  "·":[.40,[.10,.5,.05,.2,.5,.2,.3,.5,.05]], " ":[.34]
};
// Fit text between x0 and x1 on a baseline. Pixels, y down. weight thins the nib.
function letter(g,text,x0,x1,base,size,{weight=1,air=.05}={}){
  const all=[...text], total=all.reduce((s,c)=>s+GLYPH[c][0]+air,-air), sx=(x1-x0)/total, W=.5*weight*min(size,(sx+size)/2); let x=0;
  for(const ch of all){
    const [w,...strokes]=GLYPH[ch];
    for(const s of strokes){
      const n=s.length/3, at=(i,q)=>s[3*clamp(i,0,n-1)+q], P=[];
      for(let i=0;i<n-1;i++) for(let j=i?1:0;j<=6;j++){ const t=j/6;
        P.push([0,1,2].map(q=>{ const a=at(i-1,q),b=at(i,q),c=at(i+1,q),d=at(i+2,q); return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t); })); }
      const A=[],B=[];
      P.forEach((p,i)=>{ const a=P[max(0,i-1)],b=P[min(P.length-1,i+1)]; let X=(b[0]-a[0])*sx,Y=-(b[1]-a[1])*size; const l=hypot(X,Y)||1,r=W*p[2]/l,u=x0+(x+p[0])*sx,v=base-p[1]*size; A.push([u-Y*r,v+X*r]); B.push([u+Y*r,v-X*r]); });
      g.beginPath(); [...A,...B.reverse()].forEach(([u,v],i)=>g[i?"lineTo":"moveTo"](u,v)); g.closePath(); g.fill();
    }
    x+=w+air;
  }
}

function canvas(w,h,paint){
  if(typeof document==="undefined") return null;
  const c=document.createElement("canvas"); c.width=w; c.height=h;
  const g=c.getContext("2d"); if(!g) return null;
  paint(g,w,h); return c;
}
function texture(c,color=true){
  if(!c) return null;
  const t=new THREE.CanvasTexture(c); if(color) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
const painted=(c,options)=>{ const map=texture(c); return new THREE.MeshStandardMaterial({roughness:.88,...options,...(map?{map}:{})}); };
function grit(g,w,h,n,dark="rgba(60,48,34,.10)",light="rgba(255,250,236,.12)"){
  for(let i=0;i<n;i++){ g.fillStyle=i%2?dark:light; const r=.6+2.4*hash(i,1); g.fillRect(hash(i,2)*w,hash(i,3)*h,r,r); }
}
// One canvas is both color and height: pale stone is proud, dark is cut back.
function carved(w,h,W,paint){
  const c=canvas(W,Math.round(W*h/w),paint);
  const m=painted(c,{color:0xb3a690,roughness:.9});
  if(c){ m.bumpMap=texture(c,false); m.bumpScale=.022; }
  return m;
}
function raised(g,w,h,text,x0,x1,base,size,o){               // letters left standing in a cut field
  g.fillStyle="#fff"; g.fillRect(0,0,w,h);
  const p=size*.05, y0=base-size+size*.015, H=size*.97; g.fillStyle="#e2dacb"; g.fillRect(x0-p,y0,x1-x0+2*p,H);
  g.save(); g.beginPath(); g.rect(x0-p,y0,x1-x0+2*p,H); g.clip();
  for(let i=0;i<w*.9;i++){ g.fillStyle=i%2?"rgba(92,78,58,.13)":"rgba(255,250,238,.22)";
    g.fillRect(x0-p+hash(i,5)*(x1-x0+2*p),y0+hash(i,6)*H,2+hash(i,7)*5,2+hash(i,8)*4); }
  g.lineWidth=size*.05; g.strokeStyle="rgba(66,54,40,.34)"; g.strokeRect(x0-p,y0,x1-x0+2*p,H);
  g.shadowColor="rgba(52,41,28,.85)"; g.shadowBlur=size*.05; g.shadowOffsetY=size*.03; g.fillStyle="#fbf8f1"; letter(g,text,x0,x1,base,size,o); g.restore();
  g.fillStyle="#fbf8f1"; letter(g,text,x0,x1,base,size,o); grit(g,w,h,w*.6);
}

/* --------------------------------------------------------- bronze and brass */
const LEFT=["D·A·L· ALDERMAN","PAUL BLUM","LESTER BURRELL","PHILIP CALLERY","GEORGE CAMPBELL","GERALD CLEMENTS","WALLACE COKER","WILLIAM CONNOR","WILLIAM CONWAY","JAMES DESMOND","WILLIAM EAGAN","STEPHAN FITZGERALD","JASPER FFRENCH","ARTHUR FUNKE","EDWARD GAYETTE","FRANK GOYER","GEORGE GUILFOYLE","GILBERT HAND","LE·GRAND HAMMOND","ARTHUR HAYES","LAURENCE HUBBELL","A·S· JAMES","JOSEPH KINSELLA","CLARENCE KORN","FRANCIS LOGUE","CASIMER LISZEWSKI","CHARLES LAWRENCE","CHARLES MURPHY"];
const RIGHT=["JEREMIAH MURPHY","DONALD MILLER","GERALD McADAMS","HARRY McCAUSLAND","ARNOLD McINERNY","WILLIAM McCANN","GROVER McCARTHY","GERALD McKINNIE","RAYMOND McPHEE","PAUL NOWERS","GEORGE OLSEN","FRANK O'ROURKE","DESMOND O'BOYLE","GEORGE O'LAUGHLIN","EUGENE PARKER","CHARLES REEVE","GEORGE RYAN","CLOVIS SMITH","CHARLES SMITH","JAMES SHANAHAN","CHARLES STEVENS","MELVILLE SULLIVAN","SIMON TWINING","FREDERICK TRUSCOTT","ROBERT WAGNER","EDWARD VEASY","CARL WILMES","PETER WOJTALEWICZ"];
function tablet(names,seed){
  const draw=(g,W,H,relief)=>{
    const u=W/1000, edge=relief?"#fff":"#66756b", face=relief?"#fff":"#38332c";
    g.fillStyle=relief?"#777":"#2f2c27"; g.fillRect(0,0,W,H);
    if(!relief) for(let i=0;i<260;i++){                       // verdigris, heavier toward the foot
      const x=hash(i,seed)*W,y=H*sqrt(hash(i,seed+2)),r=(24+110*hash(i,seed+3))*u,a=g.createRadialGradient(x,y,0,x,y,r);
      a.addColorStop(0,i%3?"rgba(92,126,120,.17)":"rgba(112,70,52,.2)"); a.addColorStop(1,"rgba(90,120,115,0)");
      g.fillStyle=a; g.fillRect(x-r,y-r,2*r,2*r);
    }
    g.strokeStyle=relief?"#bbb":"#4d5c54"; g.lineWidth=10*u; g.strokeRect(9*u,9*u,W-18*u,H-18*u);
    const shape=(path,w=5)=>{ g.beginPath(); path(); g.fillStyle=face; g.fill(); g.strokeStyle=edge; g.lineWidth=w*u; g.stroke(); };
    const oak=(x,y,s,r)=>{ g.save(); g.translate(x,y); g.rotate(r); g.scale(s,s);
      shape(()=>{ g.moveTo(-60,0); for(const q of [-1,1]) for(let j=0;j<4;j++){ const i=q<0?j:3-j,a=-45+i*30;
        g.quadraticCurveTo(a-q*-14,q*(34-abs(i-1.4)*5),a+(q<0?16:-2),q*11); } g.closePath(); },4);
      g.beginPath(); g.moveTo(-70,0); g.lineTo(58,0); g.stroke(); g.restore(); };
    const seal=(x,y,s,kind)=>{ shape(()=>{ g.moveTo(x-s,y-s); g.lineTo(x+s,y-s); g.lineTo(x+s,y+s*.35); g.quadraticCurveTo(x+s*.7,y+s,x,y+s*1.4); g.quadraticCurveTo(x-s*.7,y+s,x-s,y+s*.35); g.closePath(); },7);
      shape(()=>{ g.moveTo(x-s*.7,y-s*.5); g.quadraticCurveTo(x-s*.2,y-s*.1,x,y-s*.6); g.quadraticCurveTo(x+s*.2,y-s*.1,x+s*.7,y-s*.5); g.quadraticCurveTo(x+s*.5,y+s*.2,x,y+s*.35); g.quadraticCurveTo(x-s*.5,y+s*.2,x-s*.7,y-s*.5); },4);
      if(kind) shape(()=>g.arc(x,y+s*.45,s*.32,0,7),4); };
    for(const y of [118,1668]) for(let i=0;i<8;i++) if(y<999||abs(i-3.5)>.1)
      oak((110+i*111)*u,(y+(i%2?16:-14))*u,1.02*u,(i%2?.5:-.45)+(i>3?PI:0));
    seal(500*u,112*u,78*u,0); seal(410*u,1660*u,66*u,1); seal(612*u,1660*u,66*u,2);
    g.textBaseline="alphabetic"; g.font=`500 ${46*u}px "Gill Sans","Avenir Next",Optima,"Century Gothic","Segoe UI",sans-serif`;
    names.forEach((name,i)=>{
      const y=(262+i*47.3)*u, cut=name.indexOf(" ",2), parts=[name.slice(0,cut),name.slice(cut+1)]; let x=66*u;
      const write=t=>{ for(const ch of t){ g.lineWidth=7*u; g.strokeStyle=edge; g.lineJoin="round"; g.strokeText(ch,x,y);
        g.fillStyle=relief?"#fff":"#6d625a"; g.fillText(ch,x,y); x+=(g.measureText(ch).width||20)+5*u; } };
      const dot=X=>shape(()=>g.arc(X,y-15*u,5*u,0,7),3);
      write(parts[0]); x+=26*u; dot(x); x+=34*u; write(parts[1]); x+=26*u;
      for(let X=934*u;X>x;X-=84*u) dot(X);
    });
  };
  const c=canvas(1000,1800,(g,w,h)=>draw(g,w,h,false));
  const m=painted(c,{color:0xffffff,roughness:.5,metalness:.42});
  const b=canvas(500,900,(g,w,h)=>draw(g,w,h,true)); if(b){ m.bumpMap=texture(b,false); m.bumpScale=.006; }
  return m;
}
const welcome=()=>painted(canvas(1024,850,(g,w,h)=>{
  g.fillStyle="#8d713c"; g.fillRect(0,0,w,h); grit(g,w,h,2600,"rgba(50,34,10,.10)","rgba(255,228,160,.10)");
  g.fillStyle=g.strokeStyle="#2b2420"; g.lineWidth=5; g.lineCap="round";
  for(const [x,y] of [[52,52],[972,52],[52,798],[972,798]]){ g.beginPath(); g.arc(x,y,9,0,7); g.fill(); }
  const line=(font,text,x,y)=>{ g.font=font; g.fillText(text,x,y); }, serif="Georgia,'Times New Roman',serif";
  line("italic 118px 'Snell Roundhand','Brush Script MT',cursive","Welcome",262,146);
  line("27px "+serif,"TO ALL WHO ENTER THIS BASILICA",384,196); line("27px "+serif,"Bear in mind it is the House of God",386,272);
  line("italic 52px 'Snell Roundhand','Brush Script MT',cursive","Silence is Requested",352,332);
  ["Visitors are requested to conduct","themselves in a manner in keeping","with the sacred character of this place"].forEach((t,i)=>line("26px "+serif,t,392,412+i*37));
  line("27px "+serif,"To preserve an Atmosphere of Reverence:",362,562);
  for(const [x,y,X,Y] of [[205,140,205,320],[186,340,204,210],[224,340,206,210],[182,340,176,480],[228,340,238,480],[160,480,160,800],[250,480,250,800],[176,640,206,500],[236,640,206,500],[176,640,176,800],[236,640,236,800],[192,184,218,184],[182,340,228,340]]){ g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); g.stroke(); }
}),{roughness:.42,metalness:.55});
// The little lights in the doors: a Tudor rose (south leaf) and a poppy (north).
function flower(poppy){
  const c=canvas(128,256,(g,w,h)=>{
    g.fillStyle="#1a3f86"; g.fillRect(0,0,w,h); g.fillStyle="#c9ccbe"; g.fillRect(20,18,88,220);
    g.fillStyle="#28702f"; g.beginPath(); g.moveTo(64,216); g.quadraticCurveTo(16,150,26,122); g.quadraticCurveTo(54,132,64,168); g.quadraticCurveTo(74,132,102,122); g.quadraticCurveTo(112,150,64,216); g.fill();
    g.fillStyle=poppy?"#c3183c":"#b5381e"; g.beginPath();
    if(poppy){ g.moveTo(26,66); g.quadraticCurveTo(64,38,102,66); g.quadraticCurveTo(94,128,64,132); g.quadraticCurveTo(34,128,26,66); } else g.arc(64,84,36,0,7);
    g.fill(); if(!poppy) for(let i=0;i<6;i++){ g.fillStyle=i?"#d9702a":"#e8b64c"; g.beginPath(); g.arc(64+(i&&19*cos(i*1.257)),84+(i&&19*sin(i*1.257)),i?10:8,0,7); g.fill(); }
    g.strokeStyle="#8d969a"; g.lineWidth=5; g.strokeRect(20,18,88,220); g.beginPath();
    for(const [a,b,x,y] of [[64,18,64,46],[64,132,64,238],[20,150,44,132],[108,150,84,132],[0,90,20,90],[108,90,128,90],[0,170,20,170],[108,170,128,170]]){ g.moveTo(a,b); g.lineTo(x,y); } g.stroke();
  });
  const m=painted(c,{color:0x70757a,roughness:.22,metalness:.2,emissive:0});
  if(m.map) m.emissiveMap=m.map; return m;
}
// Oak: straight pores plus slow cathedral figure. Reuses the kit's coordinates.
function oak(color,across=false){
  const m=plain(color,.42), old=m.onBeforeCompile;
  m.customProgramCacheKey=()=>"memorial oak"+across;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader.replace("diffuseColor.rgb*=.94+.11*aNz(gQ*5.);",`{
  vec2 q=${across?"gQ.yx":"gQ"};float fine=1.-smoothstep(.001,.006,max(gW.x,gW.y));
  float bend=aNz(q*vec2(5.,1.1))*1.5+aNz(q*vec2(1.7,.35)+9.)*2.2,ring=.5+.5*sin((q.x*19.+bend)*6.283);
  float pore=aNz(vec2(q.x*330.,q.y*9.)),band=aNz(vec2(q.x*62.,q.y*1.7));
  diffuseColor.rgb*=vec3(.86,.83,.78)+.20*band+.10*(aNz(q*1.3)-.5);
  diffuseColor.rgb*=1.-(.20*pow(ring,3.)+.26*smoothstep(.62,.9,pore))*fine;gRough=.10*pore*fine;}`); };
  return m;
}

/* -------------------------------------------------- tympanum: carved relief */
const TY={hw:.85,h:1.29};
function relief(){
  // rounded bar: height fades to zero at radius r (r may taper to r2)
  const bar=(x,y,a,b,c,d,r,r2,h)=>{ const X=c-a,Y=d-b,t=clamp(((x-a)*X+(y-b)*Y)/(X*X+Y*Y)),q=hypot(x-a-t*X,y-b-t*Y)/mix(r,r2,t);
    return q<1?h*(.45+.55*sqrt(1-q*q)):0; };
  const dome=(x,y,a,b,r,s,h)=>{ const q=((x-a)/r)**2+((y-b)/s)**2; return q<1?h*sqrt(1-q):0; };
  const feather=(x,y,a,b,c,d,r,h)=>{ const X=c-a,Y=d-b,L=hypot(X,Y),t=((x-a)*X+(y-b)*Y)/L/L; if(t<0||t>1) return 0;
    const s=((x-a)*Y-(y-b)*X)/L, w=r*min(1,.55+t*1.4)*sqrt(clamp((1-t)*7)); if(abs(s)>=w) return 0;
    const q=abs(s)/w; return h*(.80+.20*sqrt(1-q*q)-.05*(1-smooth(.04,.10,q)))+.013*s/w+.0011*sin(t*L*170-abs(s)*150)*(1-q); };
  const scale=(x,y,s)=>{ let best=0; for(let j=0;j<2;j++){ const r=Math.floor(y/s)+j, o=(r&1)*.5, c=Math.floor(x/s-o)+.5+o, q=hypot((x/s-c)*1.25,(y/s-r-.25)*.95);
    best=max(best,q<.86?(1-.55*q)*(1-j*.25):0); } return best; };
  // Each feather only touches the pixels it covers, and the pair is mirrored.
  // Hunched birds: shoulders level with the crown, heads thrown outward in
  // profile, a shaggy mane, feathered shanks, claws hooked over the ribbon.
  function eagles(E,W,N,px,py){
    const M=W>>1, X=i=>-TY.hw+i*px, paint=(x0,x1,y0,y1,fn)=>{
      const i0=max(M,Math.ceil((max(x0,.1200001)+TY.hw)/px)),i1=min(W-1,Math.floor((x1+TY.hw)/px)),j0=max(0,Math.ceil(max(y0,.1500001)/py)),j1=min(N-1,Math.floor(y1/py));
      for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const v=fn(X(i),j*py),k=j*W+i; if(v>E[k]) E[k]=v; } };
    const seg=(fn,a,b,c,d,r)=>paint(min(a,c)-r,max(a,c)+r,min(b,d)-r,max(b,d)+r,fn);
    const F=(...q)=>seg((x,y)=>feather(x,y,...q),q[0],q[1],q[2],q[3],q[4]), B=(...q)=>seg((x,y)=>bar(x,y,...q),q[0],q[1],q[2],q[3],max(q[4],q[5])), O=(...q)=>paint(q[0]-q[2],q[0]+q[2],q[1]-q[3],q[1]+q[3],(x,y)=>dome(x,y,...q));
    const fan=(n,f)=>{ for(let i=0;i<n;i++) f(i/(n-1),i); };
    // far wing, swept up behind the head to the Chi-Rho
    B(.34,.84,.165,1.03,.05,.022,.052); fan(7,q=>F(.36-.17*q,.90+.135*q,.27-.15*q,.80+.10*q,.030,.066+.003*q));
    // near wing: rolled leading edge, three storeys of feathers
    B(.555,.83,.665,.66,.050,.034,.085); B(.665,.66,.735,.42,.034,.026,.075); B(.735,.42,.775,.255,.026,.034,.07); O(.772,.247,.046,.036,.085);
    fan(6,(q,i)=>F(.46+.17*q,.50+.13*q,.490+.250*q,.228+.035*q+.018*(i%2),.047,.074+.004*q));
    fan(6,(q,i)=>F(.46+.15*q,.61+.09*q,.480+.200*q,.395+.060*q+.022*(i%2),.043,.110+.002*q));
    fan(5,(q,i)=>F(.46+.115*q,.70+.065*q,.485+.150*q,.520+.050*q+.02*(i%2),.040,.138));
    paint(.42,.66,.60,.86,(x,y)=>{ const b=dome(x,y,.548,.735,.112,.118,.150); return b?b-.012+.034*scale(x+.3*y,y,.042):0; });
    // breast in deep scallops
    paint(.21,.49,.36,.80,(x,y)=>{ const b=dome(x,y,.352,.570,.135,.205,.165); return b?b-.030+.046*scale(x+.012*sin(y*37),y,.050):0; });
    // mane: long locks from the crown down over the breast
    B(.385,.795,.325,.610,.066,.092,.150);
    fan(6,(q,i)=>F(.345+.070*q,.80-.02*q,.236+.215*q,.585-.045*sin(PI*q)+.03*(i%2),.034,.176+.006*(i%2)));
    fan(6,(q,i)=>F(.340+.080*q,.825-.03*q,.258+.165*q,.665-.030*sin(PI*q)+.028*(i%2),.028,.194+.006*(i%2)));
    fan(5,(q,i)=>F(.340+.070*q,.848-.03*q,.285+.112*q,.745-.012*(i%2),.022,.212));
    // shanks in split plumes, then toes and claws
    for(const [a,k] of [[.282,-1],[.447,1]]){
      seg((x,y)=>{ const l=bar(x,y,a,.45,a+.004*k,.29,.056,.040,.172); return l?l-.018+.028*scale(x,y,.030):0; },a,.45,a+.004*k,.29,.056);
      for(const o of [-1.6,-.8,0,.8,1.6]) F(a+o*.017,.375,a+o*.030,.236+.012*abs(o),.0165,.196);
      for(const o of [-1,0,1]){ B(a+o*.014,.262,a+o*.042,.226,.019,.017,.176); B(a+o*.042,.226,a+o*.049,.196,.0175,.012,.168); B(a+o*.049,.198,a+o*.047,.176,.011,.004,.150); }
    }
    // head in profile: flat crown, heavy brow, hooked beak
    O(.398,.822,.062,.045,.220); B(.330,.842,.300,.800,.026,.012,.17); B(.352,.858,.446,.846,.017,.015,.240); B(.300,.862,.352,.858,.007,.016,.19);
    B(.430,.823,.476,.812,.024,.016,.226); B(.476,.812,.482,.782,.0145,.004,.216); B(.420,.786,.462,.785,.012,.006,.196);
    const cut=(a,b,r,s,v,k)=>{ for(let j=Math.max(0,Math.floor((b-s)/py));j<(b+s)/py;j++) for(let i=Math.floor((a-r+TY.hw)/px);i<(a+r+TY.hw)/px;i++){ const q=((X(i)-a)/r)**2+((j*py-b)/s)**2; if(q<1){ const e=j*W+i,t=min(1,(1-q)*2.4); E[e]=E[e]*(1-k*t)-v*t; } } };
    cut(.424,.829,.0125,.0085,.055,0); cut(.445,.799,.032,.0050,.034,0); cut(.428,.742,.026,.040,0,.62);  // eye, gape, hollow under the jaw
    // oak sprig at the foot of the shield
    F(.262,.262,.150,.200,.024,.10); F(.250,.225,.170,.155,.022,.105); for(const [a,b] of [[.205,.290],[.232,.272],[.222,.312]]) O(a,b,.017,.017,.11);
    for(let j=0;j<N;j++) for(let i=M;i<W;i++) E[j*W+W-1-i]=E[j*W+i];
  }
  // The shield and Chi-Rho are drawn on their own grid, then sized to the photo.
  const inShield=(u,y)=>y<.864&&y>.165&&abs(u)<.213*(y>.50?1:sqrt(max(0,1-((.50-y)/.335)**1.8)));
  const centre=(U,V)=>{
    const top=V>.864, u=U*(top?.80:.892), y=top?.735+(V-.864)*.755:.165+(V-.17)*.8314;
    const x=abs(u); let h=0;
    const sw=y>.44?.19:.19*sqrt(max(0,1-((.44-y)/.285)**1.8));
    if(y<.742&&y>.165&&x<sw){
      const rim=min(sw-x,.742-y); let s=.118+.018*(1-(x/.19)**2)-.012*(1-smooth(0,.012,rim));
      if(x<.043||abs(y-.575)<.043) s+=.017;
      const A=max(bar(u,y,-.125,.505,.132,.302,.017,.017,.045),bar(-u,y,-.125,.505,.132,.302,.017,.017,.040),bar(x,y,.158,.372,.142,.30,.008,.018,.042),bar(x,y,.142,.30,.055,.262,.018,.018,.042),bar(x,y,.055,.262,0,.292,.018,.014,.042),bar(x,y,.10,.545,.155,.475,.011,.011,.034));
      if(A) s=max(s,.128+A); if(abs(hypot(x-.13,y-.515)-.024)<.0085) s+=.026;
      if(abs(y-.578)<.024&&x<.034){                                 // IHS
        const L=max(bar(u,y,-.026,.598,-.026,.558,.005,.005,1),bar(u,y,-.010,.600,-.010,.558,.005,.005,1),bar(u,y,-.010,.578,.006,.578,.005,.005,1),bar(u,y,.006,.580,.006,.558,.005,.005,1),bar(u,y,.030,.592,.018,.586,.005,.005,1),bar(u,y,.018,.584,.030,.572,.005,.005,1),bar(u,y,.030,.570,.018,.562,.005,.005,1));
        s-=.012*min(1,L); }
      h=max(h,s);
    }
    if(y>.735&&x<.14){                                              // Chi-Rho
      h=max(h,dome(u,y,.02,.86,.12,.12,.06)*.8,bar(u,y,0,.735,0,.955,.015,.015,.142),bar(u,y,-.088,.765,.075,.915,.015,.012,.138),bar(u,y,.088,.765,-.082,.915,.015,.012,.136));
      const r=abs(hypot((u-.052)*.95,y-.905)-.046); if(r<.014&&u>-.005) h=max(h,.14*sqrt(1-(r/.014)**2*.6));
    }
    return h;
  };
  return {eagles,centre,inShield};
}
function reliefMesh(f,d,y0,color){
  const {eagles,centre,inShield}=relief(), W=448, N=344, h=new Float32Array(W*N), b=new Float32Array(W*N), t=new Float32Array(W*N);
  const px=2*TY.hw/(W-1), py=TY.h/(N-1);
  eagles(h,W,N,px,py);
  for(let j=0;j<N;j++) for(let i=0;i<W;i++){ const u=-TY.hw+i*px,y=j*py,k=j*W+i,n=.0014*hash(Math.round(u*260),Math.round(y*260)); if(h[k]<n) h[k]=n;
    if(abs(u)<.215){ const v=centre(u,y); if(v>h[k]||inShield(u,y)) h[k]=v; } }
  const blur=(from,to,r)=>{                                          // separable box, for shade in the hollows
    for(let j=0;j<N;j++){ let s=0; for(let i=-r;i<W+r;i++){ s+=from[j*W+min(W-1,i+r)]??0; if(i-r-1>=-r) s-=from[j*W+max(0,i-r-1)]; if(i>=0&&i<W) t[j*W+i]=s/(2*r+1); } }
    const s=new Float64Array(W), row=j=>min(N-1,max(0,j))*W;           // running column sums
    for(let k=-r;k<=r;k++){ const q=row(k); for(let i=0;i<W;i++) s[i]+=t[q+i]; }
    for(let j=0;j<N;j++){ const o=j*W,a=row(j+r+1),b=row(j-r); for(let i=0;i<W;i++){ to[o+i]=s[i]/(2*r+1); s[i]+=t[a+i]-t[b+i]; } }
  };
  blur(h,b,7); const wide=new Float32Array(W*N); blur(h,wide,19);      // two scales: feather gaps, then the lee of whole forms
  const nrm=new Uint8Array(W*N*4), tone=new Uint8Array(W*N*4);
  for(let j=0;j<N;j++) for(let i=0;i<W;i++){
    const k=j*W+i, x=(h[j*W+min(W-1,i+1)]-h[j*W+max(0,i-1)])/(2*px), y=(h[min(N-1,j+1)*W+i]-h[max(0,j-1)*W+i])/(2*py), l=1/hypot(x,y,1);
    nrm[4*k]=127.5-127.5*x*l; nrm[4*k+1]=127.5-127.5*y*l; nrm[4*k+2]=127.5+127.5*l; nrm[4*k+3]=255;
    const lee=wide[min(N-1,j+17)*W+i]-h[k], a=clamp(1-max(0,b[k]-h[k])*15-max(0,wide[k]-h[k])*4-max(0,lee)*4+max(0,h[k]-b[k])*5,.60,1.05)*(.94+.06*hash(i,j));
    tone[4*k]=min(255,250*a); tone[4*k+1]=min(255,246*a**1.03); tone[4*k+2]=min(255,238*a**1.09); tone[4*k+3]=255;
  }
  blur(h,b,4);
  const data=(a,srgb)=>{ const q=new THREE.DataTexture(a,W,N,THREE.RGBAFormat); q.magFilter=THREE.LinearFilter; q.minFilter=THREE.LinearMipmapLinearFilter; q.generateMipmaps=true; q.anisotropy=8; if(srgb) q.colorSpace=THREE.SRGBColorSpace; q.needsUpdate=true; return q; };
  const R=(TY.hw**2+TY.h**2)/(2*TY.hw), half=y=>max(.001,TY.hw-R+sqrt(max(0,R*R-y*y)));
  const g=grid(84,104,(i,j)=>{ const y=TY.h*i/84, u=(2*j/104-1)*half(y), k=Math.round(y/py)*W+clamp(Math.round((u+TY.hw)/px),0,W-1);
    return {p:f.P(u,y0+y,d+b[k]),uv:[(u+TY.hw)/(2*TY.hw),y/TY.h]}; });
  const n=g.getAttribute("position").count, N3=new Float32Array(n*3); for(let i=0;i<n;i++) N3[3*i]=1; g.setAttribute("normal",new THREE.BufferAttribute(N3,3));
  const T4=new Float32Array(n*4); for(let i=0;i<n;i++){ T4[4*i+2]=-1; T4[4*i+3]=1; } g.setAttribute("tangent",new THREE.BufferAttribute(T4,4));   // constant frame: no facets
  return [g,new THREE.MeshStandardMaterial({color,roughness:.9,map:data(tone,true),normalMap:data(nrm)})];
}
// Smooth indexed sheet. Rows must run up while columns run right seen from outside.
function grid(rows,cols,fn){
  const p=[],uv=[],c=[],ix=[];
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){ const v=fn(i,j); p.push(...v.p); uv.push(...(v.uv||[j/cols,i/rows])); if(v.c!==undefined) c.push(v.c,v.c,v.c); }
  for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){ const a=i*(cols+1)+j,b=a+cols+1; ix.push(a,a+1,b+1,a,b+1,b); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  if(c.length) g.setAttribute("color",new THREE.Float32BufferAttribute(c,3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* -------------------------------------------------- figures: field to surface */
const ball=(x,y,z,a,b,c)=>{ const k=hypot(x/a,y/b,z/c), l=hypot(x/a/a,y/b/b,z/c/c); return l?k*(k-1)/l:-min(a,b,c); };
const limb=(x,y,z,a,b,c,A,B,C,r,s=r)=>{ const X=A-a,Y=B-b,Z=C-c,t=clamp(((x-a)*X+(y-b)*Y+(z-c)*Z)/(X*X+Y*Y+Z*Z)); return hypot(x-a-t*X,y-b-t*Y,z-c-t*Z)-mix(r,s,t); };
const block=(x,y,z,a,b,c,r)=>{ const X=abs(x)-a+r,Y=abs(y)-b+r,Z=abs(z)-c+r; return hypot(max(X,0),max(Y,0),max(Z,0))+min(max(X,Y,Z),0)-r; };
const join=(a,b,k=.018)=>{ const h=max(k-abs(a-b),0)/k; return min(a,b)-h*h*k/4; };
// Naive surface nets: one vertex per crossed cell, gradients for normals.
function carve(sdf,lo,hi,s,place){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1), [A,B,C]=n, v=new Float32Array(A*B*C), id=new Int32Array(A*B*C).fill(-1), I=(i,j,k)=>i+A*(j+B*k);
  // Test a 4x4x4 block at its centre first: far from the surface only the sign matters.
  const S=4, reach=(S-1)*s*.866*2.1;
  for(let K=0;K<C;K+=S) for(let J=0;J<B;J+=S) for(let L=0;L<A;L+=S){
    const d=sdf(lo[0]+(L+1.5)*s,lo[1]+(J+1.5)*s,lo[2]+(K+1.5)*s), far=abs(d)>reach;
    for(let k=K;k<min(C,K+S);k++) for(let j=J;j<min(B,J+S);j++) for(let i=L;i<min(A,L+S);i++) v[I(i,j,k)]=far?d:sdf(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
  }
  const q=new Float32Array(8),P=[],p=[],nr=[],ix=[], E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<C-1;k++) for(let j=0;j<B-1;j++) for(let i=0;i<A-1;i++){
    const o=I(i,j,k); let m=0; for(let c=0;c<8;c++) if((q[c]=v[o+(c&1)+A*((c>>1&1)+B*(c>>2))])<0) m++;
    if(!m||m===8) continue; let x=0,y=0,z=0,w=0;
    for(const [a,b] of E) if(q[a]<0!==q[b]<0){ const t=q[a]/(q[a]-q[b]); x+=mix(a&1,b&1,t); y+=mix(a>>1&1,b>>1&1,t); z+=mix(a>>2,b>>2,t); w++; }
    x/=w; y/=w; z/=w; const X=lo[0]+(i+x)*s,Y=lo[1]+(j+y)*s,Z=lo[2]+(k+z)*s;
    // gradient of the trilinear cell: same span as the old central difference, no new samples
    const gx=mix(mix(q[1]-q[0],q[3]-q[2],y),mix(q[5]-q[4],q[7]-q[6],y),z),gy=mix(mix(q[2]-q[0],q[3]-q[1],x),mix(q[6]-q[4],q[7]-q[5],x),z),gz=mix(mix(q[4]-q[0],q[5]-q[1],x),mix(q[6]-q[2],q[7]-q[3],x),y),l=hypot(gx,gy,gz)||1;
    id[I(i,j,k)]=P.length; P.push([X,Y,Z,gx/l,gy/l,gz/l]);
  }
  const face=(a,b,c,d)=>{ if(min(a,b,c,d)<0) return; const [q,r,t]=[P[a],P[b],P[c]],U=[r[0]-q[0],r[1]-q[1],r[2]-q[2]],V=[t[0]-q[0],t[1]-q[1],t[2]-q[2]];
    const out=(U[1]*V[2]-U[2]*V[1])*q[3]+(U[2]*V[0]-U[0]*V[2])*q[4]+(U[0]*V[1]-U[1]*V[0])*q[5]; ix.push(...(out>0?[a,b,c,a,c,d]:[a,c,b,a,d,c])); };
  for(let k=1;k<C-1;k++) for(let j=1;j<B-1;j++) for(let i=1;i<A-1;i++){ const a=v[I(i,j,k)]<0;
    if(a!==v[I(i+1,j,k)]<0) face(id[I(i,j,k)],id[I(i,j-1,k)],id[I(i,j-1,k-1)],id[I(i,j,k-1)]);
    if(a!==v[I(i,j+1,k)]<0) face(id[I(i,j,k)],id[I(i-1,j,k)],id[I(i-1,j,k-1)],id[I(i,j,k-1)]);
    if(a!==v[I(i,j,k+1)]<0) face(id[I(i,j,k)],id[I(i-1,j,k)],id[I(i-1,j-1,k)],id[I(i,j-1,k)]); }
  return {P,ix};
}
function carved3(shape,place){
  const {P,ix}=shape,p=[],nr=[],O=place(0,0,0);
  for(const q of P){ p.push(...place(q[0],q[1],q[2])); const w=place(q[3],q[4],q[5]); nr.push(w[0]-O[0],w[1]-O[1],w[2]-O[2]); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(p,3)); g.setAttribute("normal",new THREE.Float32BufferAttribute(nr,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(new Float32Array(P.length*2),2)); g.setIndex(ix); return g;
}
const head=(x,y,z,Y)=>{                                             // face with brow, nose and chin
  let q=join(ball(x,y-Y,z,.040,.053,.045),ball(x,y-Y+.030,z-.012,.026,.026,.028),.02);
  q=join(q,limb(x,y,z,0,Y+.012,.043,0,Y-.010,.052,.006,.009),.010); q=max(q,-ball(abs(x)-.017,y-Y-.004,z-.046,.010,.007,.010));
  return max(q,-block(x,y-Y+.026,z-.046,.013,.0022,.008,.002));
};
function legs(x,y,z,o=0){
  const X=abs(x); let q=limb(X,y,z,.052,.47,0,.053,.31,.006,.050,.037);
  q=join(q,limb(X,y,z,.053,.31,.004,.054,.10,-.004,.037,.026),.02); q=join(q,ball(X-.053,y-.31,z-.018,.036,.040,.034),.008);
  q=join(q,ball(X-.053,y-.215,z+.004,.041,.075,.040),.012); return join(q,limb(X,y,z,.054,.098,.0,.062,.094,.058,.025,.018),.012);
}
function joan(x,y,z){
  const X=abs(x); let q=block(x,y-.035,z,.135,.042,.10,.008); q=min(q,legs(x,y,z));
  const t=clamp((.63-y)/.20), hem=mix(.080,.122,t)+.0035*sin(y*170); let s=max(hypot(x,z*1.18)-hem,abs(y-.525)-.105)*.86; s=max(s,-(hypot(x,y-.415,max(0,z-.02)*.2)-.034));
  q=join(q,s,.012); q=join(q,ball(x,y-.685,z-.006,.094,.125,.072),.02); q=join(q,ball(X-.098,y-.765,z,.046,.044,.046),.022);
  q=join(q,limb(X,y,z,.118,.75,-.004,.138,.635,.026,.040,.031),.014); q=join(q,limb(X,y,z,.138,.632,.03,.022,.690,.094,.031,.020),.012);
  q=join(q,ball(x,y-.700,z-.098,.036,.026,.018),.012); q=join(q,limb(x,y,z,0,.79,0,0,.84,0,.028,.026),.014);
  const hair=max(ball(x,y-.875,z+.010,.056,.068,.056),-ball(x,y-.868,z-.062,.036,.056,.040));
  q=min(q,head(x,y,z,.875)); q=join(q,hair,.006); q=join(q,limb(X,y,z,.040,.86,-.012,.052,.775,.022,.022,.015),.012);
  return min(q,max(hypot(x,y-.885)-.112,abs(z+.050)-.010)-.002);
}
function michael(x,y,z){
  const X=abs(x); let q=block(x,y-.03,z,.13,.036,.095,.01);
  q=join(q,ball(x+.055,y-.085,z-.03,.075,.055,.065)+.004*sin(x*150)*sin(z*130+y*90),.03);
  q=min(q,limb(x,y,z,.055,.47,0,.06,.30,.008,.050,.037)); q=join(q,limb(x,y,z,.06,.30,.006,.062,.095,-.004,.038,.026),.02);
  q=join(q,limb(x,y,z,-.055,.47,0,-.062,.33,.045,.050,.038),.02); q=join(q,limb(x,y,z,-.062,.33,.045,-.055,.145,.028,.037,.026),.02);
  for(const [a,b,c] of [[.06,.31,.024],[-.062,.335,.062]]) q=join(q,ball(x-a,y-b,z-c,.036,.038,.030),.008);
  q=join(q,limb(x,y,z,.062,.09,0,.072,.088,.056,.024,.017),.01); q=join(q,limb(x,y,z,-.055,.14,.03,-.066,.135,.082,.024,.017),.01);
  const t=clamp((.62-y)/.18); q=join(q,max(hypot(x,z*1.15)-mix(.078,.116,t)-.004*abs(sin(Math.atan2(z,x)*7)),abs(y-.525)-.095)*.86,.012);
  q=join(q,ball(x,y-.690,z-.008,.098,.125,.076),.02); q=min(q,hypot(hypot(x,z*1.15)-.084,y-.612)-.010);
  q=join(q,ball(X-.104,y-.765,z,.048,.044,.047),.02); q=join(q,limb(x,y,z,.122,.75,0,.142,.64,.03,.039,.031),.014); q=join(q,limb(x,y,z,.142,.64,.03,.045,.625,.098,.030,.021),.012);
  q=join(q,limb(x,y,z,-.122,.75,0,-.140,.635,.022,.039,.031),.014); q=join(q,limb(x,y,z,-.14,.635,.022,-.05,.70,.094,.030,.021),.012);
  q=min(q,limb(x,y,z,.02,.63,.108,-.03,.70,.108,.013,.013),limb(x,y,z,.045,.655,.108,-.005,.62,.108,.008,.008),limb(x,y,z,.02,.628,.108,.105,.30,.085,.011,.006));
  q=join(q,limb(x,y,z,0,.79,0,0,.84,0,.029,.026),.014); q=min(q,head(x,y,z,.868)); q=join(q,max(ball(x,y-.880,z+.012,.054,.058,.054),-ball(x,y-.858,z-.062,.038,.050,.040))+.0025*sin(x*190)*sin(y*170),.006);
  const w=max(((X-.146)/.064)**2+((y-.745-(X-.146)*1.6)/.19)**2-1,0), rib=.004*sin((y*1.1-X*.9)*150);
  return min(q,(w>0?sqrt(w)*.03:0)+abs(z+.058)-.013-rib);
}
// The four corbels under the tablets: soldiers' heads, one leaning on his arms.
const soldier=(helmet)=>(x,y,z)=>{
  let q=head(x*1.0,y,z-.055,.03); q=join(q,ball(x,y+.055,z,.066,.045,.075),.03);
  q=join(q,helmet?min(ball(x,y-.066,z-.045,.056,.038,.062),max(hypot(x/.082,(z-.052)/.085)-1,0)*.07+abs(y-.058)-.004):ball(x,y-.068,z-.045,.049,.028,.056),.008);
  if(helmet){ const X=abs(x); q=join(q,limb(X,y,z,.085,-.045,.02,.012,-.046,.100,.024,.018),.012); } else q=join(q,limb(abs(x),y,z,.036,.05,.04,.045,-.04,.035,.017,.014),.012);
  return q;
};

/* ============================================================== the porch */
export function addWarMemorial(scene){
  const LIME=0xb7aa93;
  const k=new Kit("War Memorial",{
    brick:agedBrick(), lime:stone(LIME,{noise:.14}), block:stone(0xa79c82,{noise:.26,joints:.42}), shade:stone(0x9b907c,{noise:.2}), cement:stone(0xc9c6bc,{noise:.1,rough:.8}),
    slate:agedSlate(0x665961), copper:stone(0x32413b,{noise:.6,rough:.62,metal:.35}), rust:stone(0x4e3a34,{noise:.5,rough:.6,metal:.35}),
    walk:stone(0xbfb8a6,{noise:.1,rough:.94}), seam:plain(0x57524a,.95), iron:plain(0x191b1d,.42,.5), bronze:plain(0x596877,.46,.4), gilt:plain(0x8a7038,.45,.55),
    oak:oak(0x8c5420), oakAcross:oak(0x79451a,true), honey:oak(0xa66d22), walnut:oak(0x3b1d10), dark:plain(0x141312,.95), leaded:plain(0x2f3a46,.5,.35)
  });
  // f: the porch, d measured from a datum 1.9 m behind the pier faces. h: the same,
  // lowered, for the niche stage. w: the transept wall itself.
  const DATUM=SITE.faceX-1.9, BACK=SITE.wallX-DATUM, LOW=-.47;
  const f=k.frame(DATUM,SITE.axisZ,1,0), h=k.frame(DATUM,SITE.axisZ,1,0,LOW), wall=k.frame(SITE.wallX,SITE.axisZ,1,0);
  const ROOF=7.39, F=SITE.rise, D0=SITE.doorX-DATUM, D1=SITE.faceX-DATUM, DP=D1-.10, extra=[], glow=[];
  const add=(g,m,name)=>extra.push([g,m,name]);
  const sheet=(P,u0,u1,y0,y1,d,m,name)=>add(grid(1,1,(i,j)=>({p:P(j?u1:u0,i?y1:y0,d),uv:[j,i]})),m,name);

  /* splayed jambs and the moulded arch, one continuous sheet of cut stone */
  const DH=SITE.doorHalf, OUT={hw:1.30,spring:3.23,rise:1.53}, IN={hw:DH,spring:2.96,rise:TY.h}, TOP=2.72;
  {
    const joints=[.74,1.10,1.48,1.90,2.32], cols=[], fold=(at,push)=>{ for(const e of [-.016,-.006,.006,.016]) push(at+e*.55,abs(e)<.01); };
    cols.push({y:F}); for(const j of joints) fold(j,(y,cut)=>cols.push({y,cut}));
    cols.push({y:2.6},{up:.3},{up:.65});
    const arc=[]; for(const j of [.075,.20,.325,.44]) for(const m of [j,1-j]) fold(m,(a,cut)=>arc.push({a:m+(a-m)*.28,cut}));
    for(let i=0;i<=56;i++) if(!arc.some(e=>e.cut!==undefined&&abs(e.a-i/56)<.012)) arc.push({a:i/56});
    arc.push({a:.493},{a:.507}); arc.sort((p,q)=>p.a-q.a);
    const right=cols.slice(), all=[...right.map(c=>({...c,s:1})),...arc,...right.slice().reverse().map(c=>({...c,s:-1}))];
    const block=[]; let b=0; all.forEach((c,i)=>{ if(c.cut&&!all[i-1].cut) b++; block[i]=b; });
    const T=60, L=hypot(OUT.hw-IN.hw,DP-D0), inw=(DP-D0)/L, fwd=(OUT.hw-IN.hw)/L;
    add(grid(T,all.length-1,(i,j)=>{
      const t=i/T, c=all[j], w=clamp((t-.05)/.92), lobe=(q,v)=>sqrt(max(0,1-((w-q)/v)**2)), roll=max(lobe(.10,.09),lobe(.38,.115),lobe(.655,.10),lobe(.90,.085),.30+.12*cos(w*22)), edge=smooth(0,.05,t)*(1-smooth(.96,1,t));
      const grow=c.a===undefined?(c.up?.25*c.up:0):smooth(-.06,.13,min(c.a,1-c.a)), r=(.085*roll-.030)*edge*grow-(c.cut?.012:0);
      const hw=mix(OUT.hw,IN.hw,t)-r*inw, rise=mix(OUT.rise,IN.rise,t)-r*inw*1.15, spring=mix(OUT.spring,IN.spring,t), d=mix(DP,D0,t)+r*fwd;
      let u,y; if(c.a===undefined){ u=c.s*hw; y=c.up?mix(2.6,spring,c.up):c.y; }
      else{ const R=(hw*hw+rise*rise)/(2*hw), s=c.a<.5?1:-1, th=Math.asin(min(1,rise/R))*(1-abs(1-2*c.a)); u=s*(hw-R+R*cos(th)); y=spring+R*sin(th); }
      return {p:f.P(u,y,d),c:(c.cut?.6:.94+.12*hash(block[j],3))*mix(1,.70+.32*roll,edge*grow)*mix(1,.92,t)};
    }),Object.assign(stone(LIME,{noise:.12}),{vertexColors:true}),"arch");
  }
  // face of the porch around the arch, then the frieze: OUR GALLANT DEAD
  {
    const arch=archLine(0,OUT.spring,OUT.hw,OUT.spring,OUT.rise,24).slice(1,-1).reverse();
    f.add("lime",slab([[-1.34,3.2],[-OUT.hw,OUT.spring],...arch,[OUT.hw,OUT.spring],[1.34,3.2],[1.34,5.30],[-1.34,5.30]],DP-.05,DP));
    const seam=(a,b,c,d)=>f.bar("seam",a,b,c,d,.011,DP-.01,DP+.0015);
    for(const s of [-1,1]){ seam(s*.36,4.64,s*.44,4.85); seam(s*.80,4.37,s*1.0,4.51); seam(s*1.0,4.51,s*1.0,4.85); seam(s*1.13,3.93,s*1.34,4.03); }
    seam(-1.34,4.85,1.34,4.85);
    sheet(f.P,-1.27,1.27,4.862,5.262,DP+.004,carved(2.54,.40,2048,(g,w,h)=>raised(g,w,h,"OUR·GALLANT·DEAD",w*.035,w*.965,h*.86,h*.72,{weight:1.42,air:.03})),"frieze");
    f.box("shade",-DH,DH,F,IN.spring+.02,D0-.3,D0-.12);
    sheet(f.P,-DH,DH,TOP,IN.spring,D0,carved(1.7,.24,2048,(g,w,h)=>raised(g,w,h,"IN·GLORY·EVERLASTING",w*.018,w*.982,h*.86,h*.72,{weight:1.42,air:.03})),"lintel");
  }
  { const [g,m]=reliefMesh(f,D0+.004,IN.spring,LIME); add(g,m,"eagles"); }
  // the ribbon the eagles hold: God | Country | Notre | Dame
  {
    const folds=[-.752,-.446,.004,.372,.716], a=folds[0], b=folds[4], y0=IN.spring+.035, h=.195, us=[];
    for(let i=0;i<4;i++) us.push([folds[i],.012],[folds[i]+.012,.050],[folds[i]+.022,.057],[folds[i+1]-.022,.057],[folds[i+1]-.012,.050]); us.push([b,.012]);
    const m=carved(b-a,h,2048,(g,w,H)=>{
      g.fillStyle="#fff"; g.fillRect(0,0,w,H); grit(g,w,H,2400); const X=u=>(u-a)/(b-a)*w;
      ["1od","2ountry","3otre","4ame"].forEach((t,i)=>{ const m=[66,58,56,60][i];
        for(const [c,e] of [["#fffaf0",3],["#7c6f59",0]]){ g.fillStyle=c; letter(g,t,X(folds[i])+m,X(folds[i+1])-m+e,H*.80+e,H*.50,{weight:.66,air:.07}); } });
    });
    add(grid(1,us.length-1,(i,j)=>({p:f.P(us[j][0],y0+(i?h:.012*sin(j)),D0+us[j][1]),uv:[(us[j][0]-a)/(b-a),i]})),m,"ribbon");
    for(const u of folds) f.put("ball","lime",u,y0+.002,D0+.04,.022,.02,.026);
    for(const s of [-1,1]){ f.box("lime",s*.78-.03,s*.78+.03,y0-.01,y0+.15,D0,D0+.022); f.put("ball","lime",s*.792,y0-.002,D0+.03,.036,.027,.03); }
  }

  /* oak doors: joined rails and stiles, dark carved tracery, wrought iron */
  {
    const d=D0-.055, top=TOP;
    for(const s of [-1,1]) f.box("oak",s*(DH-.028)-.028,s*(DH-.028)+.028,F,top,d-.06,D0+.012);
    f.box("oakAcross",-DH,DH,top-.055,top,d-.06,D0+.012); f.box("walnut",-DH+.056,DH-.056,top-.068,top-.055,d-.05,D0-.01);
    f.box("shade",-DH,DH,F-.02,F+.018,d-.05,D0+.03);
    for(const s of [-1,1]){
      const g=f.at(s*.3975,d), W=.392, y=v=>F+.02+v, m=.252, tri=(a,b,c,e,q)=>[[a,y(b)],[a+c,y(b)],[a,y(b+e)]].map(([U,V])=>[U*q,V]);
      const inner=-s, A=(hw,r=0)=>archLine(0,y(1.235),hw,y(1.70),.545-r,12);
      g.box("walnut",-W,W,y(0),y(2.36),-.045,-.03);
      g.box(s<0?"honey":"oak",min(inner*W,inner*m),max(inner*W,inner*m),y(0),y(2.36),-.045,0);
      g.box("oak",min(s*W,s*m),max(s*W,s*m),y(0),y(2.36),-.045,0);
      g.add("oakAcross",slab(quadLine(-m,m,y(0),y(2.36)),-.045,0,[A(.236)]));
      for(const e of [-m,m]) g.box("walnut",e-.0015,e+.0015,y(0),y(2.36),-.001,.0008);
      for(const v of [.40,.935]) g.box("walnut",-m,m,y(v)-.0015,y(v)+.0015,-.001,.0008);
      g.add("oak",slab(A(.232),-.03,-.022));
      g.add("walnut",slab(band(A(.244,-.01),A(.214,.03)),-.03,.026)); g.add("walnut",slab(band(A(.216,.028),A(.186,.07)),-.03,.008));
      for(const q of [-1,1]){
        g.box("walnut",q*.066-.013,q*.066+.013,y(1.235),y(2.04),-.03,.006); g.bar("walnut",q*.066,y(2.03),q*.012,y(2.17),.026,-.03,.006);
        for(const v of [1.36,1.76]) g.put("ball","walnut",q*.180,y(v),-.004,.024,.018,.014);
        g.put("ball","walnut",q*.046,y(2.0),-.006,.018,.018,.014);
      }
      g.box("walnut",-.079,.079,y(1.655),y(1.945),-.03,.022); g.box("walnut",-.088,.088,y(1.940),y(1.962),-.02,.034); g.box("walnut",-.088,.088,y(1.64),y(1.662),-.02,.034);
      sheet(g.P,-.050,.050,y(1.685),y(1.915),.0235,flower(s>0),"Basilica / glass");
      g.box("walnut",-.285,.285,y(1.205),y(1.238),-.02,.062); g.box("walnut",-.265,.265,y(1.185),y(1.206),-.02,.036);
      for(const q of [-1,1]){
        g.add("walnut",slab(tri(-.246,2.255,.135,-.20,q),-.01,.022)); g.add("oak",slab(tri(-.226,2.235,.075,-.115,q),.022,.0225));
        for(const [b,e] of [[.905,-.205],[.415,.205]]){ g.add("walnut",slab(tri(-.246,b,.205,e,q),-.01,.024)); g.add("oakAcross",slab(tri(-.222,b+(e<0?-.024:.024),.115,e*.56,q),.024,.0245)); }
      }
      const dia=r=>[[r,y(.66)],[0,y(.66+r)],[-r,y(.66)],[0,y(.66-r)]];
      g.add("walnut",slab(dia(.205),-.01,.03,[dia(.165)])); g.add("walnut",slab(dia(.17),-.01,.008));
      for(const [a,b] of [[.05,0],[-.05,0],[0,.05],[0,-.05]]) g.add("oak",slab(circle(a,y(.66)+b,.034,14),.008,.0125)); g.box("oak",-.03,.03,y(.63),y(.69),.006,.0128);
      // handles with pierced scrolled plates, and three pinned butts
      const H=inner*.345; g.box("iron",H-.017,H+.017,y(.985),y(1.42),0,.010);
      for(const [v,r] of [[.985,.026],[1.02,.034],[1.055,.022],[1.25,.030],[1.30,.045],[1.345,.036],[1.385,.024],[1.425,.017]]) g.put("ball","iron",H,y(v),.008,r,r*.8,.008);
      for(const q of [-1,1]) for(const v of [1.265,1.325]) g.put("ball","iron",H+q*.036,y(v),.008,.013,.02,.008);
      k.rod("iron",g.P(H,y(1.05),.055),g.P(H,y(1.21),.055),.0105); k.rod("iron",g.P(H,y(1.05),.055),g.P(H,y(1.035),.005),.010); k.rod("iron",g.P(H,y(1.21),.055),g.P(H,y(1.235),.005),.010);
      for(const v of [.30,1.20,2.09]){ g.col("iron",s*(W+.004),y(v)-.1,y(v)+.1,.010,.0125); for(const e of [-.112,.112]) g.put("ball","iron",s*(W+.004),y(v)+e,.010,.014,.02,.014); }
    }
    f.box("walnut",-.005,.005,F+.02,2.70,d-.02,d+.012); f.box("oak",-.022,.004,F+.02,2.70,d,d+.014);
  }

  /* bronze tablets and soldier corbels on the splays */
  const heads=[];
  for(const s of [-1,1]){
    const l=hypot(OUT.hw-DH,DP-D0), nu=-s*(DP-D0)/l, nd=(OUT.hw-DH)/l, mid=f.P(s*(OUT.hw+DH)/2,0,(DP+D0)/2), g=k.frame(mid[0],mid[2],nd,-nu,-.115);
    g.box("rust",-.335,.335,1.60,2.80,-.01,.014); sheet(g.P,-.33,.33,1.605,2.795,.0155,tablet(s<0?LEFT:RIGHT,s<0?3:19),"tablet");
    for(const u of [-.27,.27]){ const helmet=(u*s)>0, turn=(helmet?0:.75)*-1*Math.sign(u), c=cos(turn), n=sin(turn);
      add(carved3(heads[+helmet]??=carve(soldier(helmet),[-.115,-.11,-.05],[.115,.12,.135],.0072),(x,y,z)=>g.P(u+x*c+z*n,1.46+y,z*c-x*n)),k.mats.lime,"soldier"); }
  }

  /* buttress piers, ledges, niches and pinnacles */
  const shield=(c,y,hw,h)=>[[c+hw,y+h],[c-hw,y+h],[c-hw,y+h*.45],[c-hw*.78,y+h*.22],[c,y],[c+hw*.78,y+h*.22],[c+hw,y+h*.45]];
  const both=(c,o)=>[1,-1].map(q=>o.map(([x,y])=>[c+q*x,y]));
  const turn=(cx,cy,r,a,b,n)=>[...Array(n+1)].map((_,i)=>{ const t=(a+(b-a)*i/n)*PI/180; return [cx+r*cos(t),cy+r*sin(t)]; });
  for(const s of [-1,1]){
    const c=s*1.765, a=c-(s>0?.465:.44), b=c+(s>0?.44:.465), o=(p,q)=>[min(s*p,s*q),max(s*p,s*q)];
    f.box("brick",a,b,0,3.70,BACK,D1-.02); f.box("lime",a-.02,b+.02,0,.34,BACK,D1+.015);
    for(let i=0;i<6;i++){ const [p,q]=o(1.295,1.30+[.44,.66][i%2]); f.box("lime",p,q,.345+i*.397,.737+i*.397,D0,D1); }
    f.box("lime",a-.004,b+.004,2.73,2.965,.2,D1+.004);
    // ledge, carved name and shield
    h.box("lime",a-.02,b+.02,4.15,4.50,.4,D1+.03);
    k.quad("lime",h.P(a-.02,4.5,D1+.03),h.P(b+.02,4.5,D1+.03),h.P(b+.02,4.66,1.62),h.P(a-.02,4.66,1.62));
    for(const e of [a-.02,b+.02]) k.tri("lime",h.P(e,4.5,D1+.03),h.P(e,4.66,1.62),h.P(e,4.5,1.62));
    h.add("lime",slab(shield(c,4.20,.125,.40),D1-.2,D1+.085)); h.add("shade",slab(shield(c,4.235,.100,.345),D1+.085,D1+.0855)); 
    const g=h.at(c,D1+.085);
    if(s<0){ g.put("ball","lime",0,4.47,0,.026,.09,.018); for(const q of [-1,1]){ g.bar("lime",q*.018,4.40,q*.055,4.49,.024,0,.014); g.put("ball","lime",q*.066,4.485,.004,.020,.034,.014); g.bar("lime",q*.02,4.375,q*.045,4.33,.018,0,.012); } g.box("lime",-.045,.045,4.385,4.41,0,.018); g.put("ball","lime",0,4.34,0,.02,.05,.014); }
    else{ g.box("lime",-.011,.011,4.27,4.56,0,.016); g.box("lime",-.05,.05,4.485,4.508,0,.018); g.put("ball","lime",0,4.57,.004,.018,.018,.014); for(const v of [4.34,4.40]) g.box("lime",-.035,.035,v,v+.013,0,.012); }
    const words=s<0?["St·Joan","of·Arc"]:["St·Mi","chael"];
    [[a+.03,c-.145],[c+.145,b-.03]].forEach(([p,q],i)=>sheet(h.P,p,q,4.20,4.44,D1+.0315,carved(q-p,.24,768,(G,w,h)=>raised(G,w,h,words[i].replace("·"," "),w*.06,w*.94,h*.78,h*.62,{weight:1.15})),"name"));
    // niche stage
    const up=[c-.425,c+.425], N=4.62, Y=6.12, front=1.66;
    h.box("brick",up[0],up[1],4.1,5.62,BACK,.8); h.box("brick",up[0],up[1],4.4,Y,.8,1.32); h.box("shade",c-.2,c+.2,N,Y,1.30,1.34);
    for(const q of [-1,1]){
      const e=c+q*.435,i=c+q*.29, [p,r]=[min(e,i),max(e,i)]; h.box("brick",p,r,N,5.52,1.3,front-.02); h.box("lime",p-.003,r+.003,5.52,Y,1.3,front);
      const j=c+q*.235; h.add("lime",slab([[j-.052,N],[j+.052,N],[j+.052,Y],[j-.052,Y]],front-.02,front+.035)); k.rod("lime",h.P(j-q*.052,N,front+.03),h.P(j-q*.052,Y,front+.03),.022);
      h.box("lime",j-.066,j+.066,Y-.03,Y+.06,front,front+.075); h.add("lime",slab([[j-.066,Y+.06],[j+.066,Y+.06],[j,Y+.19]],front-.1,front+.07));
    }
    // canopy: pierced panel (two mouchettes either side of a mullion, eyelet between),
    // over a cinquefoil-cusped arch, measured off photo 01 at 217 px to the metre
    const half=[[.172,N],[.172,5.475],...turn(.122,5.535,.050,-50,200,8)], cusps=[...half,...turn(0,5.565,.078,-37,217,10),...half.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[c+x,y]);
    h.add("lime",slab(quadLine(c-.29,c+.29,N,Y),1.34,front-.09,[archLine(c,N,.172,5.535,.16,8)])); h.add("shade",slab(quadLine(c-.165,c+.165,5.70,6.02),front-.09,front-.088));
    h.add("lime",slab(quadLine(c-.29,c+.29,N,Y),front-.09,front,[cusps,[[c,5.812],[c-.021,5.760],[c+.021,5.760]],
      ...both(c,[[.017,5.988],[.050,5.977],[.085,5.958],[.115,5.932],[.134,5.902],[.138,5.882],[.122,5.868],[.119,5.856],[.136,5.850],[.152,5.834],[.158,5.808],[.158,5.722],[.128,5.738],[.098,5.764],[.092,5.784],[.099,5.804],[.080,5.814],[.064,5.808],[.044,5.836],[.028,5.866],[.017,5.905]]),
      ...both(c,[[.088,6.008],[.158,6.008],[.158,5.935],[.128,5.966]]),...both(c,[[.066,5.652],[.120,5.612],[.090,5.603]])]));
    { const hood=v=>[...Array(11)].map((_,i)=>{ const u=-.182+i*.0364; return [c+u,v-.085*(u/.182)**2]; }); h.add("lime",slab(band(hood(5.700),hood(5.682)),front-.01,front+.022)); }
    h.add("lime",slab([0,1,2,3].flatMap(i=>[[.008,.008],[.021,.038],[0,.030],[-.021,.038]].map(([p,q])=>{ const a=i*PI/2; return [c+p*cos(a)-q*sin(a),6.128+p*sin(a)+q*cos(a)]; })),front+.047,front+.085));
    const x=d=>DATUM+d, z=u=>SITE.axisZ-u;
    k.sweep("lime",rect(x(.80),x(front+.01),z(up[1]),z(up[0])),[[0,-.02],[.035,.02],[.035,.06],[-.055,.23],[-.048,.24],[-.165,.52],[-.156,.53],[-.285,.82],[-.276,.83],[-.420,1.17]].map(([e,v])=>[e,Y+LOW+v]));
    h.box("lime",up[0]+.0,up[1]-.0,Y-.02,Y+.14,.8,front+.012);
    h.box("shade",c-.185,c+.185,6.06,6.20,front,front+.047); for(const v of [6.060,6.176]) h.box("lime",c-.185,c+.185,v,v+.022,front,front+.075);
    add(carved3(carve(s<0?joan:michael,[-.225,-.02,-.12],[.225,1.02,.16],.0111),(X,V,Q)=>h.P(c+X*.84,4.69+V*.84,1.65+Q*.84)),k.mats.cement,s<0?"St Joan of Arc":"St Michael");
    // each figure stands on a white plinth over the bracket that carries the shield
    h.box("cement",c-.132,c+.132,4.52,4.757,1.40,1.81); h.box("lime",c-.148,c+.148,4.48,4.60,1.40,D1+.062);
    // weathered stubs of the older piers, seen above the porch roof
    { const e=s*1.732, q=.354; wall.box("brick",e-q,e+q,5.0,7.72,-.1,.90); wall.box("lime",min(s*1.33,s*2.20),max(s*1.33,s*2.20),5.12,5.21,0,2.3); wall.box("brick",min(s*2.2,s*5.05),max(s*2.2,s*5.05),0,.07,0,1.55); wall.box("lime",e-q-.01,e+q+.01,7.68,7.90,-.1,.92);
      [.99,.77,.55,.33].forEach((d,i)=>{ const v=7.885+i*.33, n=d-.22, A=e-q-.03, B=e+q+.03; wall.box("lime",A,B,v,v+.10,-.05,d); k.quad("lime",wall.P(A,v+.10,d),wall.P(B,v+.10,d),wall.P(B,v+.335,n),wall.P(A,v+.335,n));
        for(const t of [A,B]) k.tri("lime",wall.P(t,v+.10,d),wall.P(t,v+.335,n),wall.P(t,v+.10,n)); wall.box("lime",A,B,v+.10,v+.335,-.05,n); }); }
    // vestibule lancet in the flank
    const side=k.frame(DATUM-.1,SITE.axisZ-b*(s>0?1:0)-a*(s<0?1:0),0,-s);
    side.add("lime",slab(band(archLine(0,1.9,.26,3.0,.42,8),archLine(0,1.98,.15,3.0,.27,8)),-.05,.03)); side.add("leaded",slab(archLine(0,1.98,.16,3.0,.28,8),0,.004));
    // copper leader head, scroll bracket and downpipe
    const L=s*1.10, L0=k.frame(DATUM,SITE.axisZ,1,0,-.535); L0.box("rust",L-.135,L+.135,5.02,5.31,DP,DP+.21); L0.box("copper",L-.155,L+.155,5.30,5.345,DP,DP+.235); L0.box("copper",L-.15,L+.15,5.005,5.03,DP,DP+.225);
    for(const e of [-.1,0,.1]) L0.box("copper",L+e-.016,L+e+.016,5.345,5.375,DP+.19,DP+.232);
    L0.box("copper",L-.013,L+.013,5.09,5.25,DP+.21,DP+.22); L0.box("copper",L-.062,L+.062,5.157,5.183,DP+.21,DP+.22); for(const [p,q] of [[.062,0],[-.062,0],[0,.08],[0,-.08]]) L0.put("ball","copper",L+p,5.17+q,DP+.215,.022,.022,.008);
    L0.add("rust",slab([[L+s*.14,5.01],[L-s*.13,5.01],[L+s*.09,4.86],[L+s*.125,4.70]],DP,DP+.17)); k.rod("rust",f.P(s*1.283,2.66,D1-.02),f.P(s*1.283,4.3,D1-.02),.008); k.rod("dark",f.P(s*1.283,F+.02,D1-.02),f.P(s*1.283,2.66,D1-.02),.0035);   // a slim lead, then only the joint
    L0.put(k.geo("scroll",()=>{ const pts=[...Array(26)].map((_,i)=>{ const t=i/25,r=.075*(1-.72*t); return new THREE.Vector3(r*cos(t*8.2-1.2)-.02,r*sin(t*8.2-1.2),0); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.012,5); }),"copper",L-s*.21,5.14,DP+.1,-s,1,1);
    L0.put(k.geo("scroll"),"copper",L-s*.19,5.03,DP+.1,-s*.6,-.6,1);
    for(const v of [1.35,2.64]) f.box("rust",s*1.283-.032,s*1.283+.032,v,v+.045,D1-.05,D1+.006);

    /* lantern: six pierced iron sides over milk glass, domed cap */
    const Q=k.frame(x(D1+.245),z(c),1,0), hex=ngon(x(D1+.245),z(c),.142,6), y0=2.86;
    // four quatrefoils to a side, as in photo 01: each a slim bent bar with a bud in every angle
    const lattice=k.geo("lattice",()=>{ const tris=[], loop=(C,R,y)=>[...Array(25)].map((_,j)=>{ const a=PI*j/12,q=((a+PI/4)%(PI/2))-PI/4,r=C*cos(q)+sqrt(R*R-(C*sin(q))**2); return [r*cos(a),y+r*sin(a)]; });
      for(let i=0;i<4;i++){ const y=.07+i*.14; tris.push(...slab(band(loop(.036,.0325,y),loop(.0335,.0245,y)),0,.012));
        for(let j=0;j<4;j++){ const a=PI/4+j*PI/2,c=cos(a),n=sin(a),p=(r,t)=>[r*c-t*n,y+r*n+t*c]; tris.push(...slab([p(.043,0),p(.053,-.0065),p(.066,0),p(.053,.0065)],0,.012)); } }
      return geometryOf(tris); });
    k.edges(hex,y0).forEach(e=>{ e.put(lattice,"iron",0,0,0); e.box("iron",-.092,.092,-.045,.012,-.012,.020); e.box("iron",-.092,.092,.55,.60,-.012,.022);
      for(const q of [-.055,0,.055]){ e.put("ball","iron",q,-.055,.006,.017,.022,.008); e.put("ball","iron",q,.612,.006,.017,.022,.008); } });
    hex.forEach(([X,Z],i)=>{ const [nx,nz]=hex[(i+1)%6]; k.rod("iron",[X,y0-.05,Z],[X,y0+.66,Z],.0095); k.put(k.ballG,"iron",new THREE.Matrix4().makeTranslation(X,y0+.675,Z).scale(new THREE.Vector3(.014,.035,.014)));
      const m=(p,q)=>[mix(X,x(D1+.245),.07)*(1-p)+mix(nx,x(D1+.245),.07)*p,y0+q,mix(Z,z(c),.07)*(1-p)+mix(nz,z(c),.07)*p]; glow.push(m(0,0),m(1,0),m(1,.56),m(0,0),m(1,.56),m(0,.56)); });
    k.put(k.geo("cap",()=>turned([[.158,0],[.150,.03],[.142,.07],[.118,.125],[.080,.165],[.034,.19],[.020,.215],[.036,.235],[.046,.262],[.020,.272],[.011,.30],[.018,.322],[0,.355]],12)),"iron",new THREE.Matrix4().makeTranslation(x(D1+.245),y0+.595,z(c)));
    k.put(k.geo("pan",()=>turned([[0,-.05],[.10,-.05],[.150,-.03],[.150,0]],12)),"iron",new THREE.Matrix4().makeTranslation(x(D1+.245),y0,z(c)));
    for(const v of [3.0,3.36]) f.box("iron",c-.022,c+.022,v,v+.05,D1-.02,D1+.12);
  }
  // roof, copper gutter and lead flashing between the pinnacles
  k.quad("slate",f.P(-1.40,5.375,D1+.05),f.P(1.40,5.375,D1+.05),f.P(1.40,ROOF,BACK),f.P(-1.40,ROOF,BACK)); f.box("lime",-1.32,1.32,5.22,5.29,1,DP+.03);
  for(const s of [-1,1]) k.tri("brick",f.P(s*1.385,5.15,BACK),f.P(s*1.385,ROOF,BACK),f.P(s*1.385,5.15,D1-.2));
  f.box("copper",-1.31,1.31,5.285,5.38,DP-.02,D1+.10); f.box("rust",-1.31,1.31,5.255,5.29,DP,D1+.05); wall.box("slate",-1.40,1.40,ROOF-.05,ROOF+.09,0,.04);
  // parish plaque (canopy, cross and keys) and the brass welcome plate
  {
    const g=f.at(-1.775,D1+.004), U=x=>(x-279)*.00192, V=y=>2.037-(y-57)*.001815, L=(...q)=>q.map(([x,y])=>[U(x),V(y)]), m="bronze";
    const half=[[285,57],[306,62],[322,84],[332,112],[350,138],[385,163],[383,290],[380,392],[368,420],[340,436],[292,440],[279,453]], out=L(...half,...half.slice(1,-1).reverse().map(([x,y])=>[564-x,y])).reverse(), mid=[279,275];
    g.add(m,slab(out,-.02,.016,[out.map(([x,y])=>[x*.93+U(mid[0])*.07,y*.955+V(mid[1])*.045])])); g.add("leaded",slab(out,-.02,.006));
    // canopy: ribbed tent over a scalloped valance, a small cross above it
    for(let i=0;i<5;i++){ const a=mix(200,358,i/5),b=mix(200,358,(i+1)/5); g.add(m,slab(L([a+1,190],[b-1,190],[mix(279,b,.10),112],[mix(279,a,.10),112]),.004,.012+.005*(i%2))); }
    g.add(m,slab(L([190,190],[190,206],...[...Array(37)].map((_,i)=>{ const t=i/36; return [mix(190,368,t),206+15*sqrt(abs(sin(t*6*PI)))]; }),[368,206],[368,190]),.004,.021));
    g.box(m,U(276),U(290),V(104),V(72),.004,.017); g.box(m,U(270),U(296),V(91),V(82),.004,.017);
    // crossed anchors behind a Latin cross
    for(const q of [-1,1]){ const X=x=>U(279)+q*x*.00192; g.bar(m,X(-30),V(322),X(66),V(398),.016,.004,.018); g.bar(m,X(-44),V(346),X(-14),V(312),.010,.004,.018);
      for(let i=0;i<8;i++){ const r=t=>[X(66+30*cos(t)-22),V(372+34*sin(t))], a=-.55+i*.26, [p,v]=r(a),[P,W]=r(a+.28); g.bar(m,p,v,P,W,.013,.004,.017); }
      g.add(m,slab(circle(X(-38),V(312),.020,14),.004,.017,[circle(X(-38),V(312),.010,10)])); }
    g.box(m,U(263),U(289),V(420),V(230),.004,.030); g.box(m,U(226),U(326),V(299),V(272),.004,.030);
    sheet(f.P,1.61,2.18,1.275,1.735,D1+.014,welcome(),"welcome"); f.box("gilt",1.608,2.182,1.273,1.737,D1-.03,D1+.013);
  }
  // blind arcade across the transept, directly under the great window
  {
    const e=5.0, n=18, p=.533, y=9.20;
    wall.box("block",-e,e,y-.02,y+.07,0,.20); wall.box("block",-e,e,y+.07,y+.14,0,.14); wall.box("block",-e,e,y+.90,y+1.0,0,.16); wall.box("block",-e,e,y+1.0,y+1.13,0,.29); wall.box("block",-e,e,y+.1,y+.92,0,.012);
    wall.add("block",slab(quadLine(-e,e,y+.14,y+.91),.01,.13,[...Array(n)].map((_,i)=>archLine((i+.5-n/2)*p,y+.26,.125,y+.66,.21,5))));
  }

  /* the walk: pale concrete with a center seam, falling to grade. No steps. */
  {
    const stops=[SITE.doorX-.04,-42.35,-40.9,-39.45,-38.0,-36.75,SITE.footX], P=(x,u,y)=>[x,y,SITE.axisZ-u];
    for(let i=0;i<stops.length-1;i++) for(const s of [-1,1]){
      const n=5, a=stops[i]+(i?.006:0), b=stops[i+1]-(i<stops.length-2?.006:0), wide=x=>x<SITE.faceX+.02?mix(DH,OUT.hw,clamp((x-SITE.doorX)/(DP-D0)))+.01:walkHalf(x)+.05;
      for(let j=0;j<n;j++){ const p=mix(a,b,j/n),q=mix(a,b,(j+1)/n),U=[P(p,s*.005,walkY(p)),P(q,s*.005,walkY(q)),P(q,s*wide(q),walkY(q)),P(p,s*wide(p),walkY(p))];
        k.quad("walk",...(s>0?U:U.slice().reverse())); k.quad("seam",...(s>0?U:U.slice().reverse()).map(([X,Y,Z])=>[X,max(.002,Y-.014),SITE.axisZ+(abs(Z-SITE.axisZ)<.01?0:(Z-SITE.axisZ))]));
        k.quad("walk",P(p,s*wide(p),0),P(q,s*wide(q),0),P(q,s*wide(q),walkY(q)),P(p,s*wide(p),walkY(p))); }
    }
    for(const s of [-1,1]){
      const xs=[...Array(12)].map((_,i)=>mix(SITE.faceX+.04,-39.3,i/11)), edge=(x,e)=>s*(walkHalf(x)+.05+e), T=x=>walkY(x)+.17-.05*smooth(-40.4,-39.3,x);
      for(let i=0;i<11;i++){ const p=xs[i]+(i%4?0:.006),q=xs[i+1]-(i%4===3?.006:0);
        k.quad("lime",P(p,edge(p,0),T(p)),P(q,edge(q,0),T(q)),P(q,edge(q,.16),T(q)),P(p,edge(p,.16),T(p)));
        for(const e of [0,.16]) k.quad("lime",P(p,edge(p,e),0),P(q,edge(q,e),0),P(q,edge(q,e),T(q)),P(p,edge(p,e),T(p))); }
      for(const x of [xs[0],xs[11]]) k.quad("lime",P(x,edge(x,0),0),P(x,edge(x,.16),0),P(x,edge(x,.16),T(x)),P(x,edge(x,0),T(x)));
      // wrought railings: twisted bars, scrollwork beside the posts, molded cap
      const line=(h,r,sides)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(14)].map((_,i)=>{ const x=mix(-42.52,SITE.railEndX,i/13); return new THREE.Vector3(...P(x,s*walkHalf(x),walkY(x)+h)); })),30,r,sides),k.mats.iron,"rail");
      line(.93,.024,8); line(.895,.013,5); line(.11,.012,5);
      const twist=k.geo("twist",()=>{ const g=new THREE.BoxGeometry(.0145,1,.0145,1,12,1),p=g.getAttribute("position"); for(let i=0;i<p.count;i++){ const a=max(0,min(1,(p.getY(i)+.32)/.64))*PI*3,x=p.getX(i),q=p.getZ(i); p.setXYZ(i,x*cos(a)-q*sin(a),p.getY(i),x*sin(a)+q*cos(a)); } g.computeVertexNormals(); return g; });
      const curl=k.geo("curl",()=>{ const p=[]; for(let i=0;i<=22;i++){ const t=i/22,r=.052*(.30+.70*t),a=7.6*(1-t); p.push(new THREE.Vector3(.052-r*cos(a),.115+r*sin(a),0)); } for(let i=22;i>=0;i--){ const q=p[i]; p.push(new THREE.Vector3(-q.x*.92,-q.y,0)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),52,.0065,5); });
      const N=33, posts=new Set([0,11,22,33]), open=new Set([2,3,13,14,24,25]);
      for(let i=0;i<=N;i++){
        const x=mix(-42.5,SITE.railEndX,i/N), u=s*walkHalf(x), y=walkY(x), e=.02, du=s*(walkHalf(x+e)-walkHalf(x-e)), l=hypot(2*e,du), g=k.frame(x,SITE.axisZ-u,-du/l*-1*s*s,2*e/l,y);
        if(posts.has(i)){ g.box("iron",-.018,.018,0,.92,-.018,.018); g.box("iron",-.045,.045,0,.018,-.045,.045); g.box("iron",-.027,.027,.018,.06,-.027,.027); }
        else if(open.has(i)){ if(!open.has(i-1)){ const X=mix(-42.5,SITE.railEndX,(i+.5)/N),h=k.frame(X,SITE.axisZ-s*walkHalf(X),g.P(0,0,1)[0]-g.P(0,0,0)[0],g.P(0,0,1)[2]-g.P(0,0,0)[2],walkY(X)); h.put(curl,"iron",0,.68,0,1.05,1.05,1); h.put(curl,"iron",0,.33,0,-1.05,1.05,1); } }
        else g.put(twist,"iron",0,.50,0,1,.80,1);
      }
    }
  }
  const lamp=new THREE.BufferGeometry(); lamp.setAttribute("position",new THREE.Float32BufferAttribute(glow.flat(),3)); lamp.computeVertexNormals();
  add(lamp,lamps.source=new THREE.MeshStandardMaterial({color:0xc8cac5,roughness:.5,emissive:0,emissiveIntensity:0,side:THREE.DoubleSide}),"Basilica / glass");

  for(const m of ['brick','lime','block','shade','cement','walk','walnut','oak','oakAcross','honey']) lamplit(k.mats[m]);
  for(const [,m,name] of extra) if(!name.includes('/')) lamplit(m);
  const group=k.build(scene), small=/^(rail|soldier)$/;            // these join their material's mesh
  for(const [g,m,name] of extra) if(small.test(name)) group.add(new THREE.Mesh(g,m));
  compact(group);
  for(const [g,m,name] of extra) if(!small.test(name)){
    const mesh=new THREE.Mesh(g,m); mesh.name=name.includes("/")?name:"War Memorial / "+name; mesh.castShadow=!/glass|name|welcome|tablet|frieze|lintel|ribbon/.test(name); mesh.receiveShadow=true; mesh.matrixAutoUpdate=false; group.add(mesh);
  }
  return release(group);
}
