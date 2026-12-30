// The campus shadow map is drawn once per light and never again, so whatever
// moves needs a shadow of its own. A small camera looks along the sunlight at
// the visitor only. A sheet on the ground shows that outline, softened with
// distance, and only where the campus is not already in shade.
const suns=[[-150,148,175,.62],[125,257,159,.60],[-245,39,70,.34]];
export function groundShadow(T,renderer,scene,floor=()=>0){
  const tip=new T.Vector3(),up=new T.Vector3(0,1,0),lie=new T.Quaternion();
  const size=512,target=new T.WebGLRenderTarget(size,size,{depthBuffer:true,generateMipmaps:false});
  const eye=new T.OrthographicCamera(-3,3,3,-3,.1,40),flat=new T.MeshBasicMaterial({color:0xffffff}),clear=new T.Color(),dir=new T.Vector3(),mat=new T.Matrix4();
  const U={outline:{value:target.texture},toEye:{value:mat},strength:{value:.6},spot:{value:new T.Vector4()},foot:{value:new T.Vector3(.3,.3,.5)},texel:{value:1/size}};
  const m=new T.ShadowMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader='varying vec3 onGround;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n onGround=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 onGround;uniform sampler2D outline;uniform mat4 toEye;uniform float strength,texel;uniform vec4 spot;uniform vec3 foot;\n'+s.fragmentShader.replace(/gl_FragColor = vec4\( color, opacity \* \( 1\.0 - getShadowMask\(\) \) \);/,`
      vec4 e=toEye*vec4(onGround,1.);vec2 uv=e.xy*.5+.5;
      vec2 local=onGround.xz-spot.xy;float away=length(local);
      float wide=texel*(1.2+min(9.,away*1.9)),hide=0.;
      vec2 edge=min(uv,1.-uv);
      if(min(edge.x,edge.y)>-.01)for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 o=vec2(float(i),float(j));hide+=texture2D(outline,uv+o*wide*.5).r*(3.-abs(o.x))*(3.-abs(o.y));}
      hide/=81.;
      hide*=smoothstep(0.,.03,min(edge.x,edge.y));
      // Where wheels and shoes meet the ground there is always a little shade.
      vec2 q=vec2(cos(spot.z)*local.x+sin(spot.z)*local.y,-sin(spot.z)*local.x+cos(spot.z)*local.y)/foot.xy;
      float under=foot.z*(1.-smoothstep(.35,1.25,length(q)));
      float dark=1.-(1.-(hide>0.?hide*strength*getShadowMask():0.))*(1.-under);
      gl_FragColor=vec4(vec3(.02,.03,.055),dark);`);
  };
  const sheet=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m);sheet.name='Visitor shadow';sheet.receiveShadow=true;sheet.renderOrder=450;sheet.frustumCulled=false;sheet.visible=false;scene.add(sheet);
  const only=new T.Scene();only.matrixWorldAutoUpdate=false;let tall=1;
  function light(i){const [x,y,z,k]=suns[i];dir.set(x,y,z).normalize();U.strength.value=k;tall=Math.min(3.4,Math.hypot(x,z)/y)}
  light(0);
  return {light,visible(on){sheet.visible=on},
    draw(at,stage,fresh=true){
      const h=at.id==='cart'?1.95:1.95,r=at.id==='cart'?1.75:1.05,half=r+.35,long=h*tall;
      // The outline camera: centred on the middle of the figure.
      eye.left=-half;eye.right=half;eye.top=half+.2;eye.bottom=-half-.2;eye.position.set(at.x+dir.x*12,at.y+h/2+dir.y*12,at.z+dir.z*12);eye.up.set(0,1,0);eye.lookAt(at.x,at.y+h/2,at.z);eye.updateMatrixWorld();eye.updateProjectionMatrix();
      mat.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
      if(fresh){
      const was=renderer.getRenderTarget(),parent=stage.parent,alpha=renderer.getClearAlpha();renderer.getClearColor(clear);
      const auto=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;
      only.children[0]=stage;only.overrideMaterial=flat;renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear();renderer.render(only,eye);
      only.children.length=0;stage.parent=parent;renderer.setRenderTarget(was);renderer.setClearColor(clear,alpha);renderer.shadowMap.needsUpdate=auto;
      }
      // One sheet from under the figure to the tip of its shadow.
      const sx=-dir.x/Math.hypot(dir.x,dir.z),sz=-dir.z/Math.hypot(dir.x,dir.z);
      const e=.6,gx=at.y<0?(floor(at.x+e,at.z)-floor(at.x-e,at.z))/2/e:0,gz=at.y<0?(floor(at.x,at.z+e)-floor(at.x,at.z-e))/2/e:0; // on the slope it lies along the ground
      sheet.position.set(at.x+sx*long/2,at.y+.024+(gx*sx+gz*sz)*long/2,at.z+sz*long/2);sheet.rotation.set(0,Math.atan2(sx,sz),0);if(gx||gz)sheet.quaternion.premultiply(lie.setFromUnitVectors(up,tip.set(-gx,1,-gz).normalize()));sheet.scale.set(2*half+1,1,long+2*r+1);sheet.updateMatrixWorld(true);
      U.spot.value.set(at.x,at.z,at.yaw,0);
      if(at.id==='cart')U.foot.value.set(.78,1.42,.62);else if(at.id==='scooter')U.foot.value.set(.2,.72,.45);else U.foot.value.set(.36,.33,.5);
    }};
}
