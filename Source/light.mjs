import * as T from 'three';
import {tex} from './materials.mjs';
export function light(renderer,scene){
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),bounce=new T.DirectionalLight(0xffe0bd,.105);
 bounce.position.set(75,48,-120);scene.add(sun,sun.target,hemi,bounce);sun.castShadow=true;
 const size=Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer:coarse)').matches?2048:4096);
 sun.shadow.mapSize.set(size,size);Object.assign(sun.shadow.camera,{left:-206,right:184,bottom:-158,top:158,near:2,far:840});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.042;sun.shadow.bias=-.00008;sun.shadow.radius=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=T.ACESFilmicToneMapping;
 scene.fog=new T.FogExp2(0xf4e4cf,.00205);
 const U={pano:{value:tex('sky')},haze:{value:new T.Color()},zenith:{value:new T.Color()},rim:{value:new T.Color()},far:{value:new T.Color()},sunDir:{value:new T.Vector3()},mixSky:{value:1},env:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(1050,42,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 dir;uniform sampler2D pano;uniform vec3 zenith,rim,far,sunDir,haze;uniform float mixSky,env;
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y);float a=max(0.,dot(d,sunDir));
 float phi=atan(d.z,d.x)-atan(sunDir.z,sunDir.x);vec2 uv=vec2(phi/6.283185+.596,.5+asin(clamp(h,0.,1.))/3.14159);
 vec3 photo=textureLod(pano,uv,0.).rgb;float l=dot(photo,vec3(.24,.66,.1));
 // The horizon is warm toward the sun and cool behind the visitor.
 float west=.5+.5*dot(normalize(d.xz+vec2(1e-5)),normalize(sunDir.xz));west=west*west*(3.-2.*west);
 vec3 edge=mix(far,rim,west);vec3 grad=mix(edge,zenith,pow(min(1.,h*1.3),.61));vec3 clouds=mix(grad,vec3(1.25,1.23,1.22)*mix(edge,vec3(1.),.55*smoothstep(.1,.5,dot(zenith,vec3(.4))+.25)),smoothstep(.25,.87,l)*mixSky);
 vec3 b=mix(clouds,photo,.29*mixSky*smoothstep(.0,.25,h));b+=vec3(1.,.66,.32)*(.22*pow(a,9.)+1.12*pow(a,120.)+55.*pow(a,1350.)+345.*smoothstep(.99975,.99996,a));
 if(env>.5){b=mix(b,vec3(.026,.022,.014),1.-smoothstep(-.34,.015,d.y));b+=vec3(.45,.32,.13)*pow(max(0.,dot(d,normalize(vec3(.3,.18,1.)))),22.);}
 gl_FragColor=vec4(b,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(env<.5)gl_FragColor.rgb=mix(haze,gl_FragColor.rgb,smoothstep(-.025,.092,d.y));
 }`}));sky.renderOrder=999;scene.add(sky);
 const pm=new T.PMREMGenerator(renderer),envScene=new T.Scene(),mirror=sky.clone();mirror.scale.setScalar(.05);envScene.add(mirror);let env;const skies=[];
 // name, zenith, horizon by the sun, sun, power, sky fill, ground bounce, fill power, sun x y z, exposure, cloud, fog, horizon away from the sun
 const modes=[['Golden hour',0x2a69b0,0xf3dcb6,0xffd69c,3.45,0xc4d8f0,0xa8916a,.86,-150,148,175,.97,.64,0xe6e3da,0xb4d3ea],['Midday',0x1b66a8,0xd3edff,0xfff6e4,2.76,0xcde7ff,0xe3c49e,1.21,125,257,159,1.04,.86,0xd9e8ee,0xd3edff],['Twilight',0x16305e,0xf2a36b,0xff9a5c,1.05,0x9db8ee,0x6f6468,1.18,-245,39,70,.88,.3,0x8f9ab0,0x8a9cc4]];
 // Sunlit trees and lawn throw warm light back onto walls facing away from the
 // low sun. A probe lights only matte surfaces, so it leaves no glare in glass.
 const probe=new T.LightProbe(),warm=new T.Color(0xffe0bd),away=new T.Vector3(150,34,-62).normalize();scene.add(probe);
 function glow(k){const c=probe.sh.coefficients;c.forEach(v=>v.set(0,0,0));const put=(n,w)=>c[n].set(warm.r,warm.g,warm.b).multiplyScalar(w*k);put(0,.3/.886227);put(1,.7*away.y/1.023328);put(2,.7*away.z/1.023328);put(3,.7*away.x/1.023328)}
 const center=new T.Vector3(-6,12,98),offset=new T.Vector3();function position(x,z){center.set(x,12,z);sun.position.copy(center).add(offset);sun.target.position.copy(center);renderer.shadowMap.needsUpdate=true}
 function change(i){let [name,top,edge,s,p,h,g,j,x,y,z,e,cover,fog,cool]=modes[i];U.far.value.set(cool);U.zenith.value.set(top);U.rim.value.set(edge);U.sunDir.value.set(x,y,z).normalize();U.mixSky.value=cover;offset.set(x,y,z);sun.color.set(s);sun.intensity=p;hemi.color.set(h);hemi.groundColor.set(g);hemi.intensity=j;
  glow(i===0?.72:0);
  scene.fog.color.set(fog);U.haze.value.copy(scene.fog.color).convertLinearToSRGB();scene.fog.density=i===2?.0024:.00122;renderer.toneMappingExposure=e;position(center.x,center.z);
 // Kept once made: remaking it cost several frames on every change of light.
 env=skies[i];if(!env){U.env.value=1;env=skies[i]=pm.fromScene(envScene,0,.1,100,{size:128});U.env.value=0}
 scene.environment=env.texture;scene.environmentIntensity=i===2?.23:.52;return name}
 change(0);return {change,follow(pos){sky.position.copy(pos)}}
}
