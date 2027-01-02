import * as T from 'three';
import {tex} from './materials.mjs';
import {random} from './ground.mjs';
import {slopeUniform,slopeGLSL} from './slope.mjs';
// Turf, walks and October leaves share one description of the ground, in GLSL.
// All variation is a function of world position, so nothing swims on a turn.
const uniforms={};
const canvasTexture=(size,paint,srgb=false)=>{const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d',{willReadFrequently:true}),size);const m=new T.CanvasTexture(c);m.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;return m};
export const maple=[[0,-.98],[.05,-.52],[.4,-.6],[.35,-.42],[.86,-.3],[.7,-.12],[.98,.2],[.6,.17],[.66,.4],[.36,.3],[.3,.62],[.16,.56],[0,1],[-.16,.56],[-.3,.62],[-.36,.3],[-.66,.4],[-.6,.17],[-.98,.2],[-.7,-.12],[-.86,-.3],[-.35,-.42],[-.4,-.6],[-.05,-.52]];
function noiseTile(){
 const n=128,R=random(6177),d=new Uint8Array(n*n*4);for(let i=0;i<d.length;i++)d[i]=(R()+R())*127.5;
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
// Red: shade and veins. Green: a fixed number per leaf. Blue: coverage. The
// number decides how much leaf fall it takes before that leaf is lying there.
function leafTile(){
 return canvasTexture(1024,(c,n)=>{
  const R=random(2031);c.fillStyle='#000';c.fillRect(0,0,n,n);
  const N=190;for(let i=0;i<N;i++){
   const x=R()*n,y=R()*n,a=R()*7,s=(R()<.2?11:17)+R()*9,id=Math.round(18+225*(N-i-.5)/N),sx=s*(.62+R()*.42),lum=150+R()*70,oval=R()<.16;
   for(const u of [-n,0,n])for(const v of [-n,0,n]){
    if(x+u<-40||x+u>n+40||y+v<-40||y+v>n+40)continue;
    c.save();c.translate(x+u,y+v);c.rotate(a);c.scale(sx,s);
    const g=c.createLinearGradient(-1,-.5,1,.7);g.addColorStop(0,`rgb(${lum*.72|0},${id},255)`);g.addColorStop(.5,`rgb(${lum|0},${id},255)`);g.addColorStop(1,`rgb(${lum*.8|0},${id},255)`);
    c.fillStyle=g;c.beginPath();if(oval)c.ellipse(0,0,.5,1,0,0,7);else maple.forEach(([p,q],j)=>j?c.lineTo(p,-q):c.moveTo(p,-q));c.closePath();c.fill();
    c.strokeStyle=`rgb(${lum*.58|0},${id},255)`;c.lineWidth=.07;c.beginPath();c.moveTo(0,1.32);c.lineTo(0,-.8);if(!oval)for(const k of [-1,1]){c.moveTo(0,.42);c.lineTo(k*.72,-.12);c.moveTo(0,.42);c.lineTo(k*.55,.42)}c.stroke();c.restore();
   }}
 });
}
// Fine broom lines run across the walk, over sand and small stone.
function concreteTile(){
 return canvasTexture(512,(c,n)=>{
  const R=random(911);c.fillStyle='#bdbdbd';c.fillRect(0,0,n,n);
  for(let i=0;i<2300;i++){const y=R()*n,x=R()*n,w=60+R()*230,v=R();c.fillStyle=v<.5?'rgba(70,66,60,.10)':'rgba(255,255,255,.13)';for(const u of [0,-n])c.fillRect(x+u,y,w,.7+R()*1.2)}
  for(let i=0;i<9000;i++){const v=R();c.fillStyle=v<.45?'rgba(60,54,46,.22)':v<.8?'rgba(255,255,250,.2)':'rgba(140,110,80,.22)';c.fillRect(R()*n,R()*n,1+R()*1.6,1+R()*1.4)}
 },true);
}
// Mown turf from above: overlapping blades with dark thatch between them.
function bladeTile(){
 return canvasTexture(512,(c,n)=>{const R=random(6402);c.fillStyle='#4a4a4a';c.fillRect(0,0,n,n);c.lineCap='round';
  for(let i=0;i<8200;i++){const k=i/8200,x=R()*n,y=R()*n,a=R()*6.283,L=14+R()*30,l=58+150*k*(.45+.55*R());c.lineWidth=1.5+R()*2.1;
   for(const u of [0,-n,n])for(const v of [0,-n,n]){if(x+u<-46||x+u>n+46||y+v<-46||y+v>n+46)continue;
    const e=x+u+Math.cos(a)*L,f=y+v+Math.sin(a)*L;c.strokeStyle=`rgb(${l|0},${l|0},${l|0})`;c.beginPath();c.moveTo(x+u,y+v);c.quadraticCurveTo((x+u+e)/2+Math.sin(a)*L*.16,(y+v+f)/2-Math.cos(a)*L*.16,e,f);c.stroke()}}
 })}
export function lawnUniforms(cover){
 return Object.assign(uniforms,{coverMap:{value:cover.map},noiseMap:{value:noiseTile()},leafMap:{value:leafTile()},broomMap:{value:concreteTile()},bladeMap:{value:bladeTile()},slopeMap:slopeUniform()});
}
export const chunk=`
uniform sampler2D coverMap,noiseMap,leafMap,broomMap,bladeMap;
vec2 coverUV(vec2 p){return (vec2(p.x,-p.y)+vec2(170.,285.))/368.;}
float inMap(vec2 c){return smoothstep(0.,.05,min(min(c.x,1.-c.x),min(c.y,1.-c.y)));}
// Feature sizes in metres. The tile holds 128 samples.
vec4 cloud(vec2 p,float metres){return texture2D(noiseMap,p/(128.*metres)+metres*.137);}
vec3 autumnTone(float id){
 float k=fract(id*13.7);
 vec3 c=mix(vec3(.62,.39,.055),vec3(.60,.235,.03),smoothstep(.28,.42,k));
 c=mix(c,vec3(.40,.085,.022),smoothstep(.58,.66,k));
 c=mix(c,vec3(.27,.135,.055),smoothstep(.72,.80,k));
 return mix(c,vec3(.36,.24,.10),smoothstep(.88,.94,k));
}
// How close the nearest hard edge is, 0 to 1, over about 0.9 m.
float edgeBy(vec2 c){return clamp((1.-textureLod(coverMap,c,2.4).g)*2.1,0.,1.);}
// Leaves: deep near the trunks, raked thin in the open, blown into broken
// windrows along the kerbs. The printed and the curled leaves share this.
float litter(vec2 p,float edge,float fall){
 float a=cloud(p,.9).r*.55+cloud(p.yx,3.7).g*.45,run=smoothstep(.44,.62,cloud(p.yx,1.7).r*.6+cloud(p,4.9).b*.4);
 float under=smoothstep(.10,.66,fall);
 return under*(.20+2.5*a*a)+edge*run*(.20+.42*under)+.05*smoothstep(.52,.70,a);
}
// Feet cut the corner of a walk: thin, pressed, straw-coloured turf.
float worn(vec2 p,float edge){return edge*smoothstep(.40,.66,cloud(p,3.1).b*.62+cloud(p.yx,.8).g*.38);}
// near: turf amount at this point. walk: 0 far from a walk, 1 beside it.
vec3 turfTone(vec2 p,float walk,float fall){
 vec4 a=cloud(p,7.3),b=cloud(p.yx,2.1),c=cloud(p,.46);
 float mow=sin(dot(p,vec2(.83,.557))*2.45+(a.r-.5)*1.1);mow=smoothstep(-.5,.5,mow)-.5;
 vec3 g=vec3(.128,.178,.036)*(1.+.13*mow+.62*(a.g-.5)+.42*(b.r-.5)+.26*(c.g-.5));
 // Tired, straw-coloured turf in drifts, beside walks and in deep shade.
 float dry=smoothstep(.47,.76,a.b*.5+b.b*.34+c.b*.16+.17*walk+.10*fall);
 g=mix(g,vec3(.205,.176,.062),dry*.55);
 // Clover holds a cooler, darker green in rounded colonies.
 float clover=smoothstep(.57,.64,b.a*.62+c.a*.38);
 g=mix(g,vec3(.072,.138,.030),clover*.6);
 float bare=smoothstep(.69,.80,b.g*.55+c.r*.3+a.a*.15+.2*walk);
 return mix(g,vec3(.135,.098,.056),bare*.6);
}
`;
const flat=`
vec4 leafLayer(vec2 uv,float amount){
 vec3 t=texture2D(leafMap,uv).rgb;float cover=t.b,inv=1./max(cover,.03);
 float blur=clamp(length(fwidth(uv))*26.,.025,.6);
 float id=min(t.g*inv,1.);float on=smoothstep(id-blur,id+blur,amount+blur*.35*step(.01,amount));
 vec3 tone=mix(autumnTone(id),vec3(.47,.255,.055),smoothstep(.12,.5,blur));
 return vec4(tone*(.22+1.12*min(t.r*inv,1.)),smoothstep(.3,.75,mix(cover,cover*1.25,blur))*on);
}
vec3 fallen(vec3 base,vec2 p,float amount){
 vec2 u=p/2.5,v=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8)/3.05+.37;
 vec3 st=texture2D(leafMap,u+vec2(.0045,.0035)).rgb;float s=st.b*step(st.g/max(st.b,.03),amount);
 vec4 low=leafLayer(v,amount*.72),top=leafLayer(u,amount);
 base*=1.-.45*s*(1.-top.a);
 return mix(mix(base,low.rgb*.8,low.a),top.rgb,top.a);
}
`;
// Beyond the campus the ground turns to town: tree cover, yards, fields and
// a loose grid of streets, then haze that meets the sky before the edge.
const hazed='#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(430.,1120.,vFogDepth));\n#endif';
const distance_=`
vec3 beyond(vec2 p,vec3 near){
 float d=length((p-vec2(0.,90.))*vec2(.92,1.)),on=smoothstep(330.,470.,d);if(on<=0.)return near;
 vec4 a=cloud(p,58.),b=cloud(p.yx,17.),c=cloud(p,3.6);
 float trees=smoothstep(.36,.60,a.r*.55+b.g*.45);
 vec3 open=mix(vec3(.118,.142,.040),vec3(.215,.185,.082),smoothstep(.48,.62,a.b));
 vec3 wood=mix(vec3(.060,.076,.022),vec3(.125,.092,.026),smoothstep(.42,.66,b.r))*(.55+.9*c.r);
 vec2 st=vec2(p.x*.998-p.y*.06,p.x*.06+p.y*.998)/vec2(148.,112.)+.06*(a.ga-.5);vec2 e=abs(fract(st)-.5)*vec2(148.,112.);float px=length(fwidth(p));
 float street=smoothstep(5.+px,5.-px*.5,min(74.-e.x,56.-e.y))*min(1.,9./max(px,1.));
 vec2 lot=floor(p/vec2(17.,24.));vec2 q=abs(fract(p/vec2(17.,24.))-.5)*vec2(17.,24.);float h=fract(sin(dot(lot,vec2(12.98,78.23)))*43758.5);
 float roof=step(.60,h)*smoothstep(5.2+px*.5,5.2-px*.5,max(q.x,q.y*.75))*(1.-trees)*min(1.,6./max(px,1.));
 vec3 town=mix(open,wood,trees);town=mix(town,vec3(.20,.19,.175),street*.75*(1.-.6*trees));town=mix(town,mix(vec3(.13,.12,.115),vec3(.30,.27,.24),fract(h*7.)),roof);
 return mix(near,town,on);
}
`;
const vary='varying vec2 posXZ;\n';
function patch(mat,key,vertex,fragment,extra={}){
 mat.customProgramCacheKey=()=>'ground-'+key;
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,extra);
  s.vertexShader=vary+vertex.head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 groundAt=vec4(position,1.);\n#ifdef USE_INSTANCING\ngroundAt=instanceMatrix*groundAt;\n#endif\nposXZ=(modelMatrix*groundAt).xz;'+vertex.body);
  s.fragmentShader=vary+chunk+flat+fragment.head+s.fragmentShader.replace('#include <map_fragment>',fragment.body);
 if(fragment.haze)s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',hazed);
 };return mat;
}
const cover=`
 vec2 cuv=coverUV(posXZ);float within=inMap(cuv);
 vec4 land=mix(vec4(1.),texture2D(coverMap,cuv),within),wide=mix(vec4(1.),textureLod(coverMap,cuv,3.6),within);
 float walk=clamp((1.-wide.g)*2.2,0.,1.),fall=1.-wide.b,edgeIn=edgeBy(cuv)*within;
 float patchy=cloud(posXZ,.9).r*.55+cloud(posXZ.yx,3.7).g*.45;
`;
export function turf(){
 const m=new T.MeshStandardMaterial({map:tex('grass',1),normalMap:tex('grassN',2400/2.2),roughness:1});m.normalScale.set(.55,.55);
 // World-sized tile: 2.2 m close up, and a turned 9 m copy to break repeats.
 m.polygonOffset=true;m.polygonOffsetFactor=.35;m.polygonOffsetUnits=5; // stay clear of the paving from the air
 return patch(m,'turf',{head:'',body:''},{head:distance_,haze:true,body:cover+`
 float far=smoothstep(5.,34.,vViewPosition.z);
 vec2 g1=posXZ/2.2,g2=vec2(posXZ.x*.6+posXZ.y*.8,posXZ.y*.6-posXZ.x*.8)/7.9;
 vec3 blades=mix(texture2D(map,g1).rgb,texture2D(map,g2).rgb,.25+.5*far)/textureLod(map,g1,12.).rgb;
 float sward=texture2D(bladeMap,posXZ/.74).r/.42;
 float lum=dot(blades,vec3(.3,.55,.15))*mix(sward,1.,smoothstep(3.,11.,vViewPosition.z)*.85);
 vec3 lawn=turfTone(posXZ,walk,fall)*mix(vec3(lum),blades,.35)*mix(1.,lum,.35);
 // Litter: heavy below the canopies, a line of leaves against every edge.
 float wear=worn(posXZ,edgeIn);lawn=mix(lawn,vec3(.172,.140,.078)*(.55+.45*lum),wear*.62);
 float drift=litter(posXZ,edgeIn,fall);
 diffuseColor.rgb=fallen(lawn,posXZ,clamp(drift,0.,.96)*within);
 diffuseColor.rgb*=1.-min(.8,(1.-land.r)*1.15);
 diffuseColor.rgb=beyond(posXZ,diffuseColor.rgb);`});
}
// ---- every hard surface ----------------------------------------------------
export const KIND={concrete:0,paver:1,brick:2,asphalt:3,verge:4,mulch:5,soldier:6,kerb:7,grey:8,flag:9};
// lane.x along the walk, lane.y across it, lane.z half its width, lane.w the
// kind of surface. A negative width marks an open court on the world grid.
export function surfaces(herringbone){
 const m=new T.MeshStandardMaterial({roughness:.95}),extra={paverMap:{value:herringbone},brickMap:{value:mixedBrick()},barkMap:{value:mulch().map}};
 return patch(m,'sheet',{head:'attribute vec4 lane;varying vec3 vLane;flat varying float vKind;\n',body:'\nvLane=lane.xyz;vKind=lane.w;'},{head:'varying vec3 vLane;flat varying float vKind;uniform sampler2D paverMap,brickMap,barkMap;\n',body:cover+`
 vec3 col;float px=max(length(fwidth(posXZ)),.0004);
 float half_=abs(vLane.z),open=step(vLane.z,-.001),rim=mix(half_-abs(vLane.y),9.,open);
 bool walked=vKind<2.5||vKind>5.5;
 vec4 mid=cloud(posXZ,1.3),fine=cloud(posXZ.yx,.21),grit=cloud(posXZ,.052);
 if(vKind>8.5){
  // Stone slabs in mixed sizes, mostly cream and warm grey, with some pink,
  // a few blue-grey and now and then a rusty one, as laid in 2019.
  vec2 g=posXZ/vec2(1.9,1.5),c=floor(g),f=fract(g);float h=fract(sin(dot(c,vec2(12.98,78.2)))*43758.5),s=.36+.28*h;
  float l=step(s,f.x),t=.34+.32*fract(h*(7.+6.*l)),r=step(t,f.y);
  vec2 lo=vec2(l*s,r*t),hi=vec2(mix(s,1.,l),mix(t,1.,r)),e=min(f-lo,hi-f)*vec2(1.9,1.5);float k=fract(h*31.+l*.37+r*.61),d=min(e.x,e.y);
  col=k<.42?vec3(.415,.372,.300):k<.62?vec3(.375,.345,.295):k<.78?vec3(.405,.342,.285):k<.88?vec3(.530,.485,.400):k<.985?vec3(.315,.318,.300):vec3(.400,.300,.195);
  col*=(.88+.24*fract(k*17.))*(1.+.30*(mid.b-.5)+.26*(fine.g-.5))*(.92+.16*grit.r);
  col=mix(col,vec3(.13,.115,.095),(1.-smoothstep(.006,.011+px,d))*min(1.,.016/px)*.85);
 }else if(vKind<.5||vKind>6.5){
  // Broomed concrete with tooled joints. Kerb and grey court are the same mix.
  vec2 st=vec2((vLane.x+36.072*open)/mix(1.55,2.9,open),mix(.5+.5*vLane.y/max(half_,.01),(vLane.y-32.)/2.9,open)); // register with the ramp
  vec2 cell=vec2(floor(st.x),open*floor(st.y));
  float tone=fract(sin(dot(cell,vec2(12.98,78.2))+floor(vLane.z*61.))*43758.5);
  float d1=abs(fract(st.x+.5)-.5)*mix(1.55,2.9,open),d2=mix(9.,abs(fract(st.y+.5)-.5)*2.9,open),d=min(d1,d2);
  float groove=(1.-smoothstep(.0035,.0055+px,d))*min(1.,.009/px),lip=(1.-smoothstep(.012,.034+px,d))*min(1.,.05/px);
  vec3 broom=texture2D(broomMap,vec2(vLane.y,vLane.x)/.62).rgb/.52;
  col=vec3(.400,.366,.314)*mix(vec3(1.),broom,.62*(1.-smoothstep(.004,.03,px)*.8))*(.95+.10*tone)*(1.+.16*(mid.b-.5)+.14*(cloud(posXZ,5.1).r-.5));
  col*=mix(vec3(1.),vec3(1.03,.995,.95),fract(tone*7.));
  if(vKind>7.5)col*=vec3(.80,.84,.86);else if(vKind>6.5)col*=1.06;
  col*=1.-.10*lip;col=mix(col,col*.36,groove*.9);
 }else if(vKind<1.5){
  // Tan herringbone field, one dark soldier course, pale concrete edging.
  float band=smoothstep(.345+px*.5,.345-px*.5,rim)*smoothstep(.105-px*.5,.105+px*.5,rim),kerb=smoothstep(.105+px*.5,.105-px*.5,rim);
  vec3 brick=texture2D(paverMap,posXZ/1.63).rgb;
  float soldier=(1.-smoothstep(.003,.006+px,abs(fract(vLane.x/.105+.5)-.5)*.105))*min(1.,.007/px);
  vec3 dark=vec3(.118,.103,.092)*(.74+.5*fract(sin(floor(vLane.x/.105+.5)*12.9)*437.5))*(.86+.3*grit.b)*(1.-.5*soldier);
  col=mix(brick*(1.+.22*(mid.b-.5)),dark,band);col=mix(col,vec3(.315,.288,.25)*(.8+.4*grit.a),kerb);
 }else if(vKind<2.5){
  // Tumbled brick in three sizes. A slow drift of tone hides the repeat.
  col=texture2D(brickMap,vec2(posXZ.x,-posXZ.y)/2.88).rgb*(1.+.30*(mid.b-.5)+.24*(cloud(posXZ,4.3).g-.5))*(.93+.14*grit.r);
 }else if(vKind<3.5){
  col=vec3(.168,.160,.148)*(.84+.32*grit.r)*(1.+.22*(cloud(posXZ,3.1).g-.5));
 }else if(vKind<4.5){
  float sward=texture2D(bladeMap,posXZ/.74).r/.42;
  col=mix(vec3(.050,.040,.024),turfTone(posXZ,walk,fall)*sward,smoothstep(.55,1.05,sward))*.86*(1.-min(.8,(1.-land.r)*1.15));
 }else if(vKind<5.5){
  col=texture2D(barkMap,posXZ/1.35).rgb*(.80+.5*cloud(posXZ,.7).r);
  col=fallen(col,posXZ,clamp((fall*.5+.10)*(.3+1.1*patchy),0.,.8)*within)*(1.-min(.80,(1.-land.r)*1.05));
 }else{
  // A single course of dark brick set on edge.
  float s=(1.-smoothstep(.003,.006+px,abs(fract(vLane.x/.105+.5)-.5)*.105))*min(1.,.007/px),end=smoothstep(.006+px,.001,half_-abs(vLane.y));
  col=vec3(.150,.122,.100)*(.76+.46*fract(sin(floor(vLane.x/.105+.5)*12.9)*437.5))*(.86+.3*grit.b)*(1.-.5*max(s,end*.8));
 }
 diffuseColor.rgb=col;
 if(walked){
  // Dust, tea-coloured prints of old leaves, and turf creeping over the edge.
  col*=1.-.17*smoothstep(.46,.78,mid.r*.55+fine.g*.3+grit.r*.15);
  col*=mix(vec3(1.),vec3(.80,.71,.60),texture2D(leafMap,posXZ/2.9+.21).b*smoothstep(.45,.62,mid.g)*(1.-smoothstep(.02,.09,px))*.55);
  float sward=texture2D(bladeMap,posXZ/.56).r/.42,reachIn=.004+.085*smoothstep(.70,1.7,sward)*smoothstep(.30,.68,fine.r*.5+mid.g*.5);
  float lawnBy=vKind>5.5&&vKind<6.5?0.:smoothstep(.10,.34,textureLod(coverMap,cuv,1.5).g);
  float creep=smoothstep(reachIn+px*.5,reachIn-px*.5-.002,rim)*lawnBy;
  col=mix(col,turfTone(posXZ,.6,.2)*(.25+.75*sward),creep);
  // Washed soil and thatch stain the last hand's width of the paving.
  col=mix(col,vec3(.150,.120,.078),lawnBy*smoothstep(.24,.0,rim)*(.16+.50*smoothstep(.40,.68,mid.a*.6+grit.g*.4)));
  float edge=smoothstep(.75,.05,rim)*lawnBy,drift=litter(posXZ,edge*.75,fall)*.55;
  diffuseColor.rgb=fallen(col,posXZ,clamp(drift,0.,.8)*within)*(1.-min(.7,(1.-land.r)*.8));
 }`},extra);
}
// Sable, biscuit and tan brick on a 48 cm module, from the 2020 photographs of
// the Basilica doors: courses 12 cm deep, bricks 12, 18 or 24 cm long.
function mixedBrick(){
 return canvasTexture(1024,(c,n)=>{
  const R=random(20205),rows=24,s=n/rows,unit=n/48;c.fillStyle='#6d5f50';c.fillRect(0,0,n,n);
  const tones=[[190,164,134],[178,150,121],[199,177,149],[168,136,108],[150,114,90],[184,152,126],[136,102,82],[205,186,160],[160,122,96],[173,146,120]];
  for(let j=0;j<rows;j++){let left=48,x=(R()*48|0);const cuts=[];while(left){let w=[2,3,4,4,3][R()*5|0];if(left-w===1)w=left>3?w+1>4?w-1:w+1:left;w=Math.min(w,left);cuts.push(w);left-=w}
   for(const w of cuts){const [r,g,b]=tones[R()*tones.length|0],l=.93+R()*.13;
    for(const o of [0,-n]){const X=x*unit+o+2,Y=j*s+2,W=w*unit-3.6,H=s-3.6;if(X>n||X+W<0)continue;
     c.fillStyle=`rgb(${r*l|0},${g*l|0},${b*l|0})`;c.beginPath();c.roundRect(X,Y,W,H,4);c.fill();
     c.fillStyle='rgba(255,244,226,.13)';c.fillRect(X+3,Y+1,W-6,2);c.fillRect(X+1,Y+3,2,H-6);c.fillStyle='rgba(44,28,16,.24)';c.fillRect(X+3,Y+H-3,W-6,2.4);c.fillRect(X+W-3,Y+3,2.4,H-6)}
    x+=w;if(x>=48)x-=48}}
  for(let i=0;i<30000;i++){const v=R();c.fillStyle=v<.5?'rgba(66,46,30,.20)':v<.85?'rgba(255,246,230,.15)':'rgba(140,74,44,.20)';c.fillRect(R()*n,R()*n,1+R()*2.6,1+R()*2.2)}
 },true);
}
// Shredded bark: ragged strands over dark soil, with leaves caught on top.
let bark;export function mulch(){
 if(bark)return bark;const map=canvasTexture(512,(c,n)=>{const R=random(3340);c.fillStyle='#2a1c12';c.fillRect(0,0,n,n);c.lineCap='round';
  for(let i=0;i<9500;i++){const x=R()*n,y=R()*n,t=R()*6.28,d=4+R()*15,k=i/9500,l=.35+.65*k*(.55+.45*R());c.lineWidth=1.2+R()*2.8;const red=R();c.strokeStyle=`rgb(${(118+34*red)*l|0},${(76+16*red)*l|0},${(50-6*red)*l|0})`;for(const u of [0,-n,n]){if(x+u<-20||x+u>n+20)continue;c.beginPath();c.moveTo(x+u,y);c.lineTo(x+u+d*Math.cos(t),y+d*Math.sin(t));c.stroke()}}},true);
 bark=patch(new T.MeshStandardMaterial({map,roughness:1}),'mulch',{head:'',body:''},{head:'',body:cover+`
 vec3 col=texture2D(map,posXZ/1.35).rgb*(.80+.5*cloud(posXZ,.7).r);
 diffuseColor.rgb=fallen(col,posXZ,clamp((fall*.5+.10)*(.3+1.1*patchy),0.,.8)*within)*(1.-min(.75,(1.-land.r)*.95));`});return bark;
}
// ---- close to the visitor ------------------------------------------------
// A square of grass that wraps around the visitor. Blades keep their world
// position while they are in range and shrink to nothing before they leave it.
const wrap=`
uniform vec2 centre;uniform float span,reach;
vec2 tile(vec2 seed){return seed+span*floor((centre-seed)/span+.5);}
`;
const coarse=()=>globalThis.matchMedia?.('(any-pointer:coarse)').matches??false;
function follow(mesh,U,reach){
 const full=mesh.geometry.instanceCount,ahead=new T.Vector3();
 mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;
 mesh.onBeforeRender=(_r,_s,camera)=>{
  // No need for blades behind the head. Turning only moves the hidden rim.
  camera.getWorldDirection(ahead);const l=Math.hypot(ahead.x,ahead.z)||1;
  U.centre.value.set(camera.position.x+ahead.x/l*reach*.5,camera.position.z+ahead.z/l*reach*.5);
  mesh.geometry.instanceCount=camera.position.y>7.5?0:full;
 };
}
export function meadow(scene){
 const phone=coarse(),group=new T.Group();group.name='Lawn · close detail';scene.add(group);
 {
  const reach=phone?4.4:5.6,span=reach*1.5,count=phone?2400:5400,blades=phone?7:8,R=random(4099);
  const g=new T.InstancedBufferGeometry(),v=[],tip=[],nrm=[];
  for(let i=0;i<blades;i++){
   const a=R()*7,d=Math.sqrt(R())*.1,x=Math.cos(a)*d,z=Math.sin(a)*d,b=R()*7,w=.0030+R()*.0028,h=.6+R()*.6,lean=.35+R()*.85,q=R()*7;
   v.push(x-Math.cos(b)*w,0,z-Math.sin(b)*w,x+Math.cos(b)*w,0,z+Math.sin(b)*w,x+Math.cos(q)*lean*.05,h*.047,z+Math.sin(q)*lean*.05);
   tip.push(0,0,1);for(let k=0;k<3;k++)nrm.push(Math.cos(q)*.3,1,Math.sin(q)*.3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));g.setAttribute('tip',new T.Float32BufferAttribute(tip,1));
  // A jittered lattice keeps the cover even without visible rows.
  const seeds=[],n=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++)seeds.push(((i%n)+R()*1.3)*span/n,((i/n|0)+R()*1.3)*span/n,R()*6.283,R());
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));g.instanceCount=count;
  const U={centre:{value:new T.Vector2()},span:{value:span},reach:{value:reach}};
  const m=new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide});m.customProgramCacheKey=()=>'ground-blades';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,U);
   s.vertexShader='attribute vec4 seed;attribute float tip;varying vec3 blade;\n'+chunk+slopeGLSL+wrap+s.vertexShader.replace('#include <beginnormal_vertex>',`
    vec3 objectNormal=normalize(normal);
    float turn=seed.z,ca=cos(turn),sa=sin(turn);objectNormal.xz=mat2(ca,sa,-sa,ca)*objectNormal.xz;`).replace('#include <begin_vertex>',`
    vec2 at=tile(seed.xy);float away=distance(at,cameraPosition.xz)/reach,gone=.5+.5*seed.w;
    // Out of reach: no blade, so no need to work out its colour.
    if(away>=gone){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 cuv=coverUV(at);float within=inMap(cuv);
    vec4 land=textureLod(coverMap,cuv,0.),wide=textureLod(coverMap,cuv,3.6);
    float walk=clamp((1.-wide.g)*2.2,0.,1.),fall=1.-wide.b;
    float grow=(1.-smoothstep(gone*.62,gone,away))*step(.5,mix(1.,land.g,within)+(seed.w-.5)*.5)*(1.-.62*worn(at,edgeBy(cuv)*within));
    grow*=.62+.5*cloud(at,1.1).b+.35*fract(seed.w*17.);
    vec3 transformed=vec3(position);transformed.xz=mat2(ca,sa,-sa,ca)*transformed.xz;
    transformed*=vec3(mix(.6,1.,step(.01,grow)),grow,mix(.6,1.,step(.01,grow)));transformed*=step(.01,grow);
    // Widen very slightly with distance: a blade never falls below a pixel.
    transformed.xz*=1.+.35*away;
    transformed.xz+=at;transformed.y+=slopeAt(at);
    vec3 hue=turfTone(at,walk,fall);float r=fract(seed.w*31.+position.x*90.);
    hue=mix(hue,hue*vec3(1.35,1.16,.8),step(.86,r));
    blade=hue*mix(mix(.50,.9,away),mix(1.75,1.12,away),tip)*(.78+.46*r)*(1.-min(.8,(1.-land.r)*1.15*within));`);
   s.fragmentShader='varying vec3 blade;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=blade;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  const mesh=new T.Mesh(g,m);mesh.name='Lawn · blades';follow(mesh,U,reach);group.add(mesh);
 }
 {
  // Curled leaves stand proud of the printed ones in the last few metres.
  const reach=phone?7:9.5,span=reach*1.5,count=phone?420:950,R=random(7431),shape=new T.Shape();
  maple.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));const flatLeaf=new T.ShapeGeometry(shape),p=flatLeaf.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*(1-.12*x*x),.10+.34*x*x+.20*y*y*(y>0?1:.4)-.12*Math.abs(x)*(y+.4),y)}
  flatLeaf.computeVertexNormals();
  const g=new T.InstancedBufferGeometry();g.index=flatLeaf.index;g.setAttribute('position',p);g.setAttribute('normal',flatLeaf.attributes.normal);
  const seeds=[];for(let i=0;i<count;i++)seeds.push(R()*span,R()*span,R()*6.283,.03+.95*(i+R())/count);
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));g.instanceCount=count;
  const U={centre:{value:new T.Vector2()},span:{value:span},reach:{value:reach}};
  const m=new T.MeshStandardMaterial({roughness:.82,side:T.DoubleSide});m.customProgramCacheKey=()=>'ground-curled';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms,U);
   s.vertexShader='attribute vec4 seed;varying vec3 blade;\n'+chunk+slopeGLSL+wrap+s.vertexShader.replace('#include <beginnormal_vertex>',`
    float turn=seed.z,ca=cos(turn),sa=sin(turn),r2=fract(seed.w*57.3),side=r2<.5?1.:-1.,pitch=(fract(seed.w*91.7)-.5)*.7;
    mat3 lie=mat3(ca,0.,sa,0.,1.,0.,-sa,0.,ca)*mat3(1.,0.,0.,0.,cos(pitch),sin(pitch),0.,-sin(pitch),cos(pitch));
    vec3 objectNormal=lie*normal;if(objectNormal.y<0.)objectNormal=-objectNormal;`).replace('#include <begin_vertex>',`
    vec2 at=tile(seed.xy);if(distance(at,cameraPosition.xz)>=reach){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 cuv=coverUV(at);float within=inMap(cuv);
    vec4 land=mix(vec4(1.),textureLod(coverMap,cuv,0.),within),wide=mix(vec4(1.),textureLod(coverMap,cuv,3.6),within);
    float walk=clamp((1.-wide.g)*2.2,0.,1.),fall=1.-wide.b;
    float amount=litter(at,edgeBy(cuv)*within,fall)*mix(.5,1.,land.g);
    float on=smoothstep(seed.w,seed.w+.03,amount)*(1.-smoothstep(.6,1.,distance(at,cameraPosition.xz)/reach));
    float size=(.046+.03*fract(seed.w*23.1))*on;
    vec3 transformed=lie*(position*vec3(1.,.55+.6*r2,1.))*size;
    transformed.y+=mix(.060,.030,land.g)+.012*on+slopeAt(at);transformed.xz+=at;
    blade=autumnTone(fract(seed.w*3.3+r2))*(.72+.5*fract(seed.w*77.))*mix(.72,1.12,clamp(length(position.xz),0.,1.));`);
   s.fragmentShader='varying vec3 blade;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=blade;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  const mesh=new T.Mesh(g,m);mesh.name='Lawn · curled leaves';follow(mesh,U,reach);group.add(mesh);
 }
 return group;
}

