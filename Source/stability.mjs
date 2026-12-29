import {ShaderChunk} from 'three';
// Three r188 rotates the directional PCF kernel per SCREEN pixel. On a pan
// that changes which pieces of a leaf cast a shadow at a fixed world point.
// A constant separable kernel follows the light instead. The shadow map lives
// at one fixed world origin for the whole walk. Never refresh it on a move.
export function stableShadows(){
 const src=ShaderChunk.shadowmap_pars_fragment;
 const start=src.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy )');
 const end=src.indexOf(') * 0.2;',start);
 if(start<0||end<=start)return false;
 const samples=[];
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  const weight=(i?1:2)*(j?1:2);
  samples.push(`${weight}.0 * texture(shadowMap, vec3(shadowCoord.xy + vec2(${i}.0,${j}.0)*radius, shadowCoord.z))`);
 }
 onlyWhatIsLit();
 ShaderChunk.shadowmap_pars_fragment=src.slice(0,start)+`
   shadow = (${samples.join('+\n')}) * 0.0625;
   vec2 border = min(shadowCoord.xy,1.0-shadowCoord.xy);
   shadow=mix(1.0,shadow,smoothstep(0.0,0.055,min(border.x,border.y)));
 `+src.slice(end+') * 0.2;'.length);
}
// Lights that add nothing still ran the whole highlight calculation, and the
// sun nine shadow reads, on every pixel: walls facing away from the sun, and
// the two porch lamps by day or out of reach. Skip those. The sum is the same.
// Leaves that glow from behind say LIT_THROUGH.
function onlyWhatIsLit(){
 const src=ShaderChunk.lights_fragment_begin,call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
 const point=src.indexOf('getPointLightInfo( pointLight'),sun=src.indexOf('getDirectionalLightInfo( directionalLight, directLight );');
 const a=src.indexOf(call,point),b=src.indexOf(call,sun),open=sun+'getDirectionalLightInfo( directionalLight, directLight );'.length;
 if(point<0||sun<0||a<0||b<0||a>sun)return false;
 ShaderChunk.lights_fragment_begin=`
#if ! defined( LIT_THROUGH ) && ! defined( USE_CLEARCOAT ) && ! defined( USE_SHEEN )
 #define FACES_LIGHT ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 )
#else
 #define FACES_LIGHT ( directLight.visible )
#endif
`+src.slice(0,a)+'if ( FACES_LIGHT ) '+src.slice(a,open)+'\nif ( FACES_LIGHT ) {'+src.slice(open,b)+call+'}'+src.slice(b+call.length);
 return true;
}
// Use partial sample coverage rather than switching a whole pixel on and off.
// Center the transition on the old cutout so small leaf clusters survive.
export function softenFoliage(scene){
 let foliageOrder=-10,horizonOrder=-20;

 const seen=new Set();scene.traverse(o=>{
  const m=o.material;
  // Tree crowns resolve through MSAA coverage in the opaque pass. Blended
  // edges wrote depth first and let bright sky show through the leaves behind
  // them. Sample coverage has no draw order, so nothing can swap on a turn.
  if(m?.userData.canopy){m.transparent=false;m.alphaToCoverage=true;return}
  if(!m||m.isMeshStandardMaterial||!m.alphaTest||!m.map)return;
  // A camera turn must never reorder entire batches of translucent leaves.
  o.renderOrder=m.isMeshBasicMaterial?horizonOrder++:foliageOrder++;
  if(seen.has(m))return;seen.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.transparent=true;m.forceSinglePass=true;m.depthWrite=true;m.alphaToCoverage=false;m.customProgramCacheKey=()=>key+'-coverage';
  m.onBeforeCompile=(s,r)=>{previous.call(m,s,r);
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map,vMapUv,0.38);').replace('#include <alphatest_fragment>',`
      float edgeWidth=clamp(fwidth(diffuseColor.a)*0.58,0.15,0.34);
      diffuseColor.a=smoothstep(alphaTest-edgeWidth,alphaTest+edgeWidth,diffuseColor.a);
      if(diffuseColor.a<0.14) discard;
    `);
  };
 });
}

import {Vector2,WebGLRenderTarget,NearestFilter,FramebufferTexture,Mesh,PlaneGeometry,ShaderMaterial,Scene,OrthographicCamera} from 'three';
// Resolve tiny specular highlights and foliage gaps in display space, after
// MSAA. Read only the current frame: no history bleeding after turns or jumps.
export function resolveFrame(renderer){
 const size=new Vector2(),screen=new Scene(),lens=new OrthographicCamera(-1,1,1,-1,0,2);
 const gl=renderer.getContext();let bypass=false,probe=true;
 // Draw the walk into a picture of our own, so the antialiasing is worked out
 // once. Reading it back off the screen made a phone do it twice, and carry the
 // unresolved picture through memory in between.
 const samples=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),sheet=samples>1?new WebGLRenderTarget(1,1,{samples,resolveDepthBuffer:false,generateMipmaps:false,minFilter:NearestFilter,magFilter:NearestFilter}):null;
 // Same colours as the screen itself: tone mapped and encoded as they are drawn.
 if(sheet){sheet.isXRRenderTarget=true;sheet.texture.internalFormat='RGBA8';sheet.texture.colorSpace=renderer.outputColorSpace}
 const src={value:null},px={value:new Vector2()};
 const filter=new ShaderMaterial({uniforms:{src,px},depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D src;uniform vec2 px;
    void main(){
     vec2 uv=gl_FragCoord.xy*px;
     vec3 c=texture2D(src,uv).rgb;
     vec3 l=texture2D(src,uv-vec2(px.x,0.)).rgb,r=texture2D(src,uv+vec2(px.x,0.)).rgb;
     vec3 b=texture2D(src,uv-vec2(0.,px.y)).rgb,t=texture2D(src,uv+vec2(0.,px.y)).rgb;
     vec3 mean=(l+r+t+b)*.25;
     // Keep the larger building edges crisp. Isolated light/dark spikes
     // have a small first derivative but a large second derivative.
     vec3 w=vec3(.21,.72,.07);
     float slope=abs(dot(l-r,w))+abs(dot(b-t,w));
     float spike=abs(dot(c-mean,w));
     float mixK=.40+.22*smoothstep(.025,.18,spike)-.20*smoothstep(.13,.54,slope);
     gl_FragColor=vec4(mix(c,mean,mixK),1.);
    }`});
 const quad=new Mesh(new PlaneGeometry(2,2),filter);quad.frustumCulled=false;screen.add(quad);
 // Call before drawing the scene. The first frame checks that this works.
 let own=!!sheet;
 function begin(){
  if(!own)return;
  renderer.getDrawingBufferSize(size);if(size.x<1||size.y<1)return;
  if(sheet.width!==size.x||sheet.height!==size.y){sheet.setSize(size.x,size.y);probe=true}
  px.value.set(1/size.x,1/size.y);src.value=sheet.texture;
  renderer.setRenderTarget(sheet);
  if(probe){probe=false;if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){own=false;probe=true;src.value=null;renderer.setRenderTarget(null);sheet.dispose()}}
 }
 function end(){
  if(own&&renderer.getRenderTarget()===sheet){renderer.setRenderTarget(null);renderer.render(screen,lens);return}
  if(bypass)return;
  renderer.getDrawingBufferSize(size);if(size.x<1||size.y<1)return;
  if(!src.value||size.x!==src.value.image.width||size.y!==src.value.image.height){
   probe=true;src.value?.dispose();src.value=new FramebufferTexture(size.x,size.y);px.value.set(1/size.x,1/size.y);
  }
  // If the device doesn't support this framebuffer copy, leave the original
  // scene on screen. Only check on initialization/resize, not every frame.
  // Clear older errors first, so only this copy can switch the filter off.
  if(probe)for(let i=0;i<8&&gl.getError()!==gl.NO_ERROR;i++);
  // Depth is finished with, and the filter covers every pixel. Saying so spares
  // a phone from storing and reloading the whole antialiased picture.
  gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.DEPTH]);
  renderer.copyFramebufferToTexture(src.value);
  if(probe){probe=false;if(gl.getError()!==gl.NO_ERROR){bypass=true;return;}}
  renderer.render(screen,lens);
 }
 return {begin,end};
}

// A graphics chip finishes a material the first time it is drawn, and stops
// everything while it does. Draw one of each behind the launch screen, a few at
// a time, so that turning around for the first time has nothing left to finish.
export async function rehearse(renderer,scene,cam,resolve,pause){
 const one=new Map(),lights=[],hidden=[];
 scene.traverse(o=>{if(o.isLight)lights.push(o);const m=o.material;if((o.isMesh||o.isSprite)&&m?.isMaterial&&!one.has(m))one.set(m,o)});
 for(const o of one.values())for(let p=o;p&&p!==scene;p=p.parent)if(!p.visible){p.visible=true;hidden.push(p)}
 const eye=cam.clone(),bake=renderer.shadowMap.needsUpdate,list=[...one.values()],kept=list.map(o=>[o.frustumCulled,o.layers.mask,o.count,o.boundingSphere]),before=scene.onBeforeRender;
 // Layer 7 holds the few being drawn. One pixel is enough.
 eye.layers.set(7);lights.forEach(l=>l.layers.enable(7));renderer.shadowMap.needsUpdate=false;scene.onBeforeRender=()=>{};
 try{
  for(let i=0;i<list.length;i+=8){
   const few=list.slice(i,i+8);for(const o of few){o.frustumCulled=false;o.layers.enable(7);if(o.isInstancedMesh)o.count=Math.min(1,o.instanceMatrix.count)}
   resolve.begin();renderer.setScissorTest(true);renderer.setScissor(0,0,1,1);renderer.render(scene,eye);renderer.setScissorTest(false);resolve.end();
   for(const o of few)o.layers.disable(7);
   await pause((i+8)/list.length);
  }
 }finally{
  renderer.setScissorTest(false);lights.forEach(l=>l.layers.disable(7));hidden.forEach(o=>{o.visible=false});scene.onBeforeRender=before;renderer.shadowMap.needsUpdate=bake;
  // Bounds worked out while only one copy counted would cull the rest later.
  list.forEach((o,i)=>{o.frustumCulled=kept[i][0];o.layers.mask=kept[i][1];if(o.isInstancedMesh){o.count=kept[i][2];o.boundingSphere=kept[i][3]}});
 }
}

// Resolve narrow vertical ironwork analytically, not by softening the image.
// The actual boxes (including their shadow and collision meshes) stay intact.
// Below two pixels, pad only the raster footprint and integrate the projected
// width over one pixel. At close range render the original solid faces.
export function thinUprights(iron){
 const m=iron.clone(),size=new Vector2(),height={value:1};
 m.transparent=true;m.forceSinglePass=true;m.side=0;
 m.onBeforeRender=r=>{height.value=r.getDrawingBufferSize(size).y};
 m.customProgramCacheKey=()=>'iron-coverage-v1';
 m.onBeforeCompile=s=>{
  s.uniforms.railHeight=height;
  s.vertexShader='uniform float railHeight; varying vec3 ironLine;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 centre=instanceMatrix[3].xyz;
    vec2 radial=centre.xz-cameraPosition.xz;
    vec2 across=vec2(radial.y,-radial.x)/max(length(radial),.001);
    float pix=.5*railHeight*projectionMatrix[1][1]/max(.1,-(modelViewMatrix*vec4(centre,1.)).z);
    vec2 extent=abs(across)*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
    float width=max(.001,pix*(extent.x+extent.y));
    float thin=1.-smoothstep(1.2,2.4,width);
    vec3 transformed=position;
    transformed.xz*=1.+min(12.,thin*2.4/width);
    ironLine=vec3(dot(across,(mat3(instanceMatrix)*transformed).xz)*pix,width,thin);`);
  s.fragmentShader='varying vec3 ironLine;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float x=abs(ironLine.x),r=.5*ironLine.y;
    float coverage=clamp(min(.5,r-x)-max(-.5,-r-x),0.,1.);
    diffuseColor.a*=mix(1.,coverage,ironLine.z);
    if(diffuseColor.a<.005)discard;
    #include <opaque_fragment>`);
 };
 return m;
}

// Three r188 re-evaluates the full program key whenever one material alternates
// between instanced and ordinary geometry. Partition only AFTER compact() has
// finished baking ornament. Copies share the original textures and hooks.
export function staticPass(scene,renderer){
 const variants=new Map();let sky;
 scene.traverse(o=>{
  if(!o.isMesh)return;
  if(o.renderOrder===999&&o.material.isShaderMaterial)sky=o;
  const m=o.material;if(o.name==='Main Building / stain')m.forceSinglePass=true;
  if(!m?.isMaterial||m.isShaderMaterial)return;
  const k=(o.isInstancedMesh?1:0)+(o.instanceColor?2:0)+(o.geometry.attributes.tangent?4:0)+(o.geometry.attributes.color?.itemSize===4?8:0);
  if(!variants.has(m))variants.set(m,new Map([[k,m]]));
  const list=variants.get(m);
  if(!list.has(k)){
   const copy=m.clone();copy.customProgramCacheKey=m.customProgramCacheKey.bind(m);
   copy.onBeforeCompile=m.onBeforeCompile;copy.onBeforeRender=m.onBeforeRender;
   list.set(k,copy);
  }
  o.material=list.get(k);
 });
 // Only the sky follows the eye. Trees and falling leaves change instance
 // attributes, not object transforms. Lights change only at shadow rebakes.
 if(sky){
  scene.updateMatrixWorld(true);scene.matrixWorldAutoUpdate=false;
  scene.onBeforeRender=()=>{if(renderer.shadowMap.needsUpdate)scene.updateMatrixWorld(true);else sky.updateMatrixWorld()};
 }
 // Cache numeric sort keys once after precompilation. Keep explicit layers
 // and all transparent ordering intact. Unknown programs retain material order.
 return ()=>{
  const shader=[];
  scene.traverse(o=>{const m=o.material;if(m?.isMaterial)shader[m.id]=renderer.properties.get(m).currentProgram?.id??0});
  renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
    (shader[a.material.id]??0)-(shader[b.material.id]??0)||a.material.id-b.material.id||
    a.materialVariant-b.materialVariant||a.z-b.z||a.id-b.id);
 };
}
