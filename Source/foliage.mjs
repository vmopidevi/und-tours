import * as T from 'three';
import {random} from './ground.mjs';
// Leaf sprays, needle sprays and the one material that lights every canopy.
const tau=2*Math.PI;
const outline=[[0,-1],[.1,-.7],[.24,-.72],[.17,-.42],[.33,-.4],[.5,-.62],[.56,-.46],[.88,-.44],[.71,-.2],[.79,-.06],[.48,.07],[.62,.29],[.35,.31],[.09,.42]];
function leafPath(c){c.beginPath();c.moveTo(0,-1);for(let i=1;i<outline.length;i++)c.lineTo(...outline[i]);for(let i=outline.length-1;i>0;i--)c.lineTo(-outline[i][0],outline[i][1]);c.closePath()}
const rgb=(...v)=>'rgb('+v.map(Math.round)+')';
// Upload our own mip chain. Alpha is rescaled per level so a distant crown
// covers the same share of sky as a near one, and hidden texels carry leaf
// colour so no dark or white fringe can bleed in.
export function coverageTexture(size,paint,cut=.45){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const c=canvas.getContext('2d',{willReadFrequently:true});paint(c,size);
 const data=new Uint8Array(c.getImageData(0,0,size,size).data);let r=0,g=0,b=0,n=0;
 for(let i=0;i<data.length;i+=16)if(data[i+3]>200){r+=data[i];g+=data[i+1];b+=data[i+2];n++}
 n=n||1;r/=n;g/=n;b/=n;
 for(let i=0;i<data.length;i+=4){const k=data[i+3]/255;if(k<.98){data[i]=data[i]*k+r*(1-k);data[i+1]=data[i+1]*k+g*(1-k);data[i+2]=data[i+2]*k+b*(1-k)}}
 const limit=cut*255;let solid=0;for(let i=3;i<data.length;i+=4)if(data[i]>limit)solid++;
 const share=solid/(size*size),mips=[{data,width:size,height:size}];
 for(let s=size,src=data;s>1;){
  const m=s>>1,out=new Uint8Array(m*m*4),bins=new Uint32Array(256);
  for(let y=0,k=0;y<m;y++)for(let x=0;x<m;x++,k+=4){const p=(y*2*s+x*2)*4,q=p+s*4;for(let j=0;j<4;j++)out[k+j]=(src[p+j]+src[p+4+j]+src[q+j]+src[q+4+j]+2)>>2;bins[out[k+3]]++}
  let left=share*m*m,t=255;while(t>8&&(left-=bins[t])>0)t--;
  // Averages chain from the unscaled level. Only the uploaded copy is scaled.
  const up=out.slice(),gain=Math.min(2.6,limit/Math.max(8,t));for(let i=3;i<up.length;i+=4)up[i]=Math.min(255,up[i]*gain);
  mips.push({data:up,width:m,height:m});src=out;s=m;
 }
 const map=new T.DataTexture(data,size,size,T.RGBAFormat);map.mipmaps=mips;map.colorSpace=T.SRGBColorSpace;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.generateMipmaps=false;map.needsUpdate=true;return map;
}
// One atlas for every crown, so a block of trees is one draw. Three maple
// sprays grow from the bottom edge of their cells, 512px each, stand for about 1.7 m of twig. A leaf is 28 to 42 px,
// that is 10 to 14 cm, the size of a sugar maple leaf. The last quarter holds
// two blue spruce and two arborvitae sprays, 256px each.
export function sprays(){const R=random(517);return coverageTexture(1024,c=>{
 for(let q=0;q<3;q++){
  c.save();c.beginPath();c.rect((q%2)*512+2,(q>>1)*512+2,508,508);c.clip();c.translate((q%2)*512+256,(q>>1)*512+6);
  const twigs=[],leaves=[],fit=(x,y)=>Math.abs(x)<226&&y>12&&y<484;
  // One crooked twig from the foot of the cell with side shoots in turn. Leaves
  // hang in clusters at the joints, and sky shows between the shoots.
  const grow=(x,y,h,L,w,n,thick)=>{for(let j=0;j<n;j++){
    const u=x+Math.sin(h)*L/n,v=y+Math.cos(h)*L/n;twigs.push([x,y,u,v,w*(1-.6*j/n)]);x=u;y=v;h+=(R()-.5)*.42;
    if(thick&&j<n-1){const s=(j+q)%2?1:-1;grow(x,y,h+s*(.62+R()*.5),(196-10*j)*(.66+R()*.46),2.6,4,false)}
    for(let k=0,m=thick?7:j?13:6;k<m;k++){const b=R()*tau,d=9+R()*31,X=x+Math.cos(b)*d,Y=y+Math.sin(b)*d;if(fit(X,Y))leaves.push([X,Y,14.5+R()*7,b+Math.PI/2+(R()-.5)*1.2,R()])}
  }};
  grow(0,0,(R()-.5)*.2,410,5,8,true);
  c.lineCap='round';for(const [x,y,u,v,w] of twigs){c.strokeStyle='#5d4d3e';c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  leaves.sort((a,b)=>a[4]-b[4]);
  for(const [x,y,s,a,d] of leaves){
   if(Math.hypot(x,y)>232)continue;
   const g=(.5+.5*d)*(.86+R()*.14)*255,hue=R();
   c.save();c.translate(x,y);c.rotate(a);c.scale(s*(.62+R()*.38),s);
   c.fillStyle=rgb(g,g*(.86+hue*.14),g*(.7+hue*.24));leafPath(c);c.fill();
   // One half of the blade tips away from the light. The veins stay pale.
   c.fillStyle='rgba(20,14,0,.17)';c.beginPath();c.moveTo(0,-1);for(const [u,v] of outline.slice(1))c.lineTo(u,v);c.lineTo(0,.4);c.fill();
   c.strokeStyle='rgba(255,246,205,.36)';c.lineWidth=.06;c.beginPath();c.moveTo(0,.8);c.lineTo(0,-.85);c.moveTo(0,.32);c.lineTo(.68,-.36);c.moveTo(0,.32);c.lineTo(-.68,-.36);c.stroke();
   c.restore();
  }
  c.restore();
 }
 needles(c,random(690));
})}
// Every needle spray grows from the bottom edge of its cell toward the top.
function needles(c,R){
 c.lineCap='round';
 const cell=(i,draw)=>{c.save();c.beginPath();c.rect(512+i%2*256+3,512+(i>>1)*256+3,250,250);c.clip();c.translate(512+i%2*256+128,512+(i>>1)*256+8);draw();c.restore()};
 const stroke=(x,y,a,l,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.sin(a)*l,y+Math.cos(a)*l);c.stroke()};
 // Blue spruce: stiff separate needles all round each shoot, sky between the
 // shoots, palest at the new tips.
 function shoot(x,y,a,L){
  stroke(x,y,a,L,2.6,'#5a4a3c');
  for(const back of [1,0])for(let i=0,n=Math.ceil(L/2.1);i<n;i++){
   const f=i/n,u=x+Math.sin(a)*L*f,v=y+Math.cos(a)*L*f,s=i%2?1:-1,g=(back?62:122)+(back?30:84)*f+R()*50;
   stroke(u,v,a+s*(back?.8+R()*.5:.15+R()*.6),(back?13:11)+R()*7-f*4,1.35,rgb(g*.95,g,g));
  }
 }
 for(const i of [0,1])cell(i,()=>{
  for(let j=0;j<6;j++)for(const s of [-1,1]){const y=12+j*31+R()*16,L=(104-j*12)*(.55+R()*.5),a=s*(.62+R()*.4);shoot(0,y,a,L);
   if(L>52)for(const q of [-1,1])shoot(Math.sin(a)*L*.42,y+Math.cos(a)*L*.42,a+q*(.5+R()*.25),L*(.3+R()*.22))}
  shoot(0,2,(R()-.5)*.08,212);
 });
 // Arborvitae: fine flat fans of scale leaves with ragged, open tips.
 for(const i of [2,3])cell(i,()=>{
  const fan=(x,y,a,L,w,d)=>{const n=Math.ceil(L/6),bend=(R()-.5)*.03;for(let k=0;k<n;k++){const f=k/n,u=x,v=y,g=76+96*f+R()*56+(2-d)*8;a+=bend;x+=Math.sin(a)*L/n;y+=Math.cos(a)*L/n;stroke(u,v,a,L/n+1.5,w*(1-f*.4),rgb(g,g,g*.84));
   if(d&&k&&R()<.86)fan(x,y,a+(k%2?1:-1)*(.38+R()*.34),L*(d>1?.46:.3)*(1-f*.55)*(.6+R()*.7),w*.78,d-1)}};
  for(let k=0;k<6;k++)fan((k-2.5)*6,3,(k-2.5)*.25+(R()-.5)*.16,118+R()*100-Math.abs(k-2.5)*14,4.2,2);
 });
}

// Shared by every canopy batch and written once per frame by trees.update.
// keepAt(c) is the share of sprays drawn for a crown at c. A spray grows from
// nothing when its rank comes inside that share, and the survivors widen to
// hold the crown's cover, so there is no level to pop between.
export const lod={reach:{value:20},share:{value:1}};
export const spread=1.35;
export const lodGLSL=`uniform float reach,share;
float keepAt(vec3 c){return share*min(1.,reach/max(1.,distance(cameraPosition,c)));}
float growAt(float keep,float rank){return clamp((keep*1.35-rank)/(keep*.35),0.,1.);}
`;
// Air between the visitor and far crowns lifts their darks and takes their
// colour down, before fog alone would. Nothing changes inside 170 m.
export const haze='#include <fog_fragment>\n#ifdef USE_FOG\n float air=smoothstep(170.,780.,vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11))),air*.26);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,air*.34);\n#endif';
// pick 0 to 2 is a maple spray, 3 to 6 a needle spray.
export function canopyMaterial(map,wind){
 const m=new T.MeshLambertMaterial({map,alphaTest:.45,side:T.DoubleSide});m.userData.canopy=true;
 m.customProgramCacheKey=()=>'canopy';
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{breeze:wind,reach:lod.reach,share:lod.share});
  s.vertexShader='uniform float breeze;attribute vec4 crown;attribute float pick;varying vec3 vOff,vCard;varying float vNeedle;\n'+lodGLSL+s.vertexShader
   .replace('#include <uv_vertex>',`#include <uv_vertex>
    vNeedle=step(2.5,pick);float k=pick-3.*vNeedle,size=mix(.5,.25,vNeedle);
    // Every other spray is mirrored, so neighbours never repeat.
    vec2 st=vec2(fract(crown.w*613.7)>.5?1.-uv.x:uv.x,uv.y);
    vMapUv=vec2(.5)*vNeedle+(st+vec2(mod(k,2.),floor(k*.5+.01)))*size;`)
   .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
    vec3 seat=instanceMatrix[3].xyz,off=seat-crown.xyz,face=normalize(instanceMatrix[2].xyz);
    vOff=mat3(viewMatrix)*off;vCard=mat3(viewMatrix)*face;
    transformedNormal=mat3(viewMatrix)*normalize(normalize(off+vec3(0.,.6,0.))*.7+face*.5);`)
   .replace('#include <project_vertex>',`
    float keep=keepAt(crown.xyz),grown=growAt(keep,crown.w);
    if(grown<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
    // Leaves turn to show their blades: each spray leans up to 50 degrees off
    // the line of sight and never beyond, so none is ever a streak. A needle
    // spray rolls about its own twig, and one aimed at the eye bends aside. Both are smooth in the camera.
    float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz);
    vec3 A=instanceMatrix[1].xyz/sy,toEye=normalize(cameraPosition-seat);float aim=dot(toEye,A);
    A=normalize(A-toEye*aim*.6+face*aim*aim*.6);vec3 across=toEye-A*dot(toEye,A);
    vec3 N=normalize(mix(toEye+face*.76,across+face*.12,vNeedle)),W=cross(A,N);
    float open=length(W);W/=max(open,.001);vec3 H=cross(N,W);
    float grow=grown*pow(keep,-.46)*smoothstep(.10,.36,mix(1.,length(across)*1.2,vNeedle));
    float gust=breeze*1.4+.54*seat.x+.33*seat.z;
    vec2 spot=position.xy+vec2(.007*sin(gust+position.y*3.1),.005*cos(gust*.94+position.x*2.1));
    // A leaf spray stays fixed at its foot, on the twig that carries it.
    float hang=1.-vNeedle;vec3 foot=seat-.5*hang*instanceMatrix[1].xyz;
    vec4 mvPosition=viewMatrix*vec4(foot+grow*(W*spot.x*sx+H*(spot.y+.5*hang)*sy+N*position.z*sx),1.);
    gl_Position=projectionMatrix*mvPosition;`)
   // Shadows are read where the spray grows, not where it turns to, so light
   // on a crown stays still while the visitor moves.
   .replace('#include <worldpos_vertex>','vec4 worldPosition=instanceMatrix*vec4(position,1.);');
  s.fragmentShader='#define LIT_THROUGH\nvarying vec3 vOff,vCard;varying float vNeedle;\n'+s.fragmentShader
   .replace('#include <map_fragment>','diffuseColor*=texture2D(map,vMapUv,.85);').replace('#include <fog_fragment>',haze)
   .replace('#include <alphatest_fragment>',`
    float leafA=diffuseColor.a;
    diffuseColor.a=clamp((leafA-.45)/max(fwidth(leafA)*2.1,.10)+.5,0.,1.);
    if(diffuseColor.a<.06)discard;`)
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')
   // One filtered read is enough inside a crown. The full kernel stays on
   // every other surface.
   .replace('#include <shadowmap_pars_fragment>',T.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \([\s\S]*?\) \* 0\.0625;/,'shadow = texture(shadowMap,vec3(shadowCoord.xy,shadowCoord.z));'))
   .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace('saturate( dot( geometryNormal, directLight.direction ) )','saturate(mix(dot(geometryNormal,directLight.direction),1.,mix(.28,.12,vNeedle)))'))
   // Shaded leaves still receive a share of sun through their neighbours. A
   // far crown takes its lit and dark flank from its shape, because leaf-on-
   // leaf shadows there are about a pixel wide and would crawl on a walk.
   .replace('#include <lights_fragment_begin>',`float calm=smoothstep(14.,58.,length(vViewPosition))*.78,flank=smoothstep(-5.,5.5,dot(vOff,directionalLights[0].direction));`+T.ShaderChunk.lights_fragment_begin.replaceAll('directLight.color *= ( directLight.visible && receiveShadow ) ? ','directLight.color *= ( directLight.visible && receiveShadow ) ? .26+.74*calm*flank+.74*(1.-calm)*'))
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    // Light that has passed through the blade. Strongest toward the sun and on
    // the sunlit side of the crown. The sky does the same job overhead.
    vec3 toSun=directionalLights[0].direction,look=normalize(-vViewPosition);
    float toward=max(0.,dot(look,toSun)),depth=smoothstep(-6.,5.,dot(vOff,toSun)),glow=RECIPROCAL_PI*mix(1.,.22,vNeedle);
    float through=depth*(.20+.52*toward*toward+.85*pow(toward,7.))*(.35+.65*abs(dot(normalize(vCard),toSun)));
    vec3 blade=pow(diffuseColor.rgb,vec3(.86))*mix(vec3(1.16,1.06,.62),vec3(1.),vNeedle);
    float overhead=max(0.,dot(look,mat3(viewMatrix)*vec3(0.,1.,0.)));
    reflectedLight.directDiffuse+=blade*directionalLights[0].color*(glow*through);
    reflectedLight.indirectDiffuse+=blade*(hemisphereLights[0].skyColor*.55+directionalLights[0].color*.20)*(glow*(.55+1.6*overhead));`);
 };
 return m;
}
