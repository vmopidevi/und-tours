import * as T from 'three';
import {V,TAU,kit} from './sacred-heart-kit.mjs';
import {cast,LOOKS} from './bronze-mesh.mjs';
import {heart as data} from './bronze-data.mjs';
// Robert Cassiani's bronze, dedicated 1893. The figure is one continuous
// surface sculpted offline as a distance field (sculpt/heart.mjs) from frontal,
// rear and profile photographs; see References/Sacred Heart/SOURCES.md. Feet
// are at y=0 and the crown near 2.27 m. An interpretation, not a scan.
export function figure(material){
  const k=kit(),{rod,tube,add,ball}=k,tone=v=>new T.Color(v,v,v),dark=tone(.56),mid=tone(.72),pale=tone(.94);
  // The Sacred Heart: unequal bundles of blunt rays, thorn band, flame and cross.
  const c=V(.004,1.705,.226),on=(x,y,z=0)=>V(c.x+x,c.y+y,c.z+z-.10*Math.abs(x)-.16*Math.max(0,y));
  for(const [a,l,n] of [[-.70,.128,3],[-1.35,.118,3],[-2.02,.122,3],[.66,.124,3],[1.30,.120,3],[1.98,.128,3]])for(let i=0;i<n;i++){
    const q=a+(i-(n-1)/2)*.17,r=l*(i===1?1.06:.92-.05*i),s=Math.sin(q),t=Math.cos(q);rod(on(s*.035,t*.035,.004),on(s*r,t*r,.012),.0058,.0122,i%2?pale:mid,6);
  }
  for(let i=0;i<15;i++){const a=Math.PI+(i-7)*.17,r=.070+.006*(i%2);rod(on(Math.sin(a)*.03,Math.cos(a)*.03,.004),on(Math.sin(a)*r,Math.cos(a)*r,.004),.0045,.0105,i%2?mid:pale,5)}
  const s=new T.Shape();s.moveTo(0,-.050);s.bezierCurveTo(-.020,-.030,-.050,-.012,-.047,.018);s.bezierCurveTo(-.044,.046,-.010,.045,0,.020);s.bezierCurveTo(.010,.045,.044,.046,.047,.018);s.bezierCurveTo(.050,-.012,.020,-.030,0,-.050);
  add(new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelSize:.012,bevelThickness:.022,bevelSegments:4,curveSegments:7}).scale(.80,.84,1).translate(c.x,c.y,c.z+.008),pale);
  for(const e of [-1,1])tube(Array.from({length:7},(_,i)=>{const a=(i/6-.5)*2.5;return on(.047*Math.sin(a),-.004+e*.005*Math.sin(i*2.1),.006+.034*Math.cos(a))}),.0030,e>0?mid:dark,16,4);
  for(const [x,h] of [[-.018,.030],[-.006,.046],[.008,.050],[.019,.032]])rod(on(x*.6,.034,.014),on(x*1.5,.036+h,.018),.0095,.002,mid,5);
  // Crown of thorns with the nails crossed inside it, and the scourge beside it.
  // All are named in the Smithsonian survey; the scourge's layout is inferred.
  const at=V(.045,-.125,.332),N=V(.05,.44,.90).normalize(),ex=V(1,0,-.05).normalize(),ey=N.clone().cross(ex).normalize(),P=(x,y,z)=>at.clone().addScaledVector(ex,x).addScaledVector(ey,y).addScaledVector(N,z);
  for(let j=0;j<4;j++)tube(Array.from({length:20},(_,i)=>{const a=i/20*TAU,b=a*(j%2?4:5)+j*TAU/4,r=.126+.016*Math.cos(b)+.004*Math.sin(3*a+j);return P(Math.cos(a)*r,Math.sin(a)*r*.90,.018+.014*Math.sin(b))}),.0074,j%2?mid:dark,52,5,true);
  for(let i=0;i<24;i++){const a=i/24*TAU+.1,b=(i%3-1)*.6;rod(P(Math.cos(a)*.128,Math.sin(a)*.115,.022),P(Math.cos(a+b*.2)*(.162-.066*(i%2)),Math.sin(a+b*.2)*(.146-.06*(i%2)),.044),.0056,.0008,pale,4,false)}
  for(const [a,x,y] of [[.72,0,.012],[2.35,-.012,.0],[.60,.022,-.040]]){const u=Math.cos(a)*.070,v=Math.sin(a)*.070;rod(P(x-u,y-v,.012),P(x+u,y+v,.026),.0038,.0088,pale,6);rod(P(x+u,y+v,.022),P(x+u*1.12,y+v*1.12,.029),.016,.015,mid,6)}
  tube([P(.13,.05,.03),P(.18,.02,.03),P(.205,-.05,.01),P(.20,-.13,-.01)],.0085,mid,14,5);tube([P(.13,.05,.03),P(.165,-.02,.04),P(.172,-.09,.02)],.006,dark,12,5);
  // Corner-cut bronze plate, cast with the figure and seated on the cornice.
  k.course([[.385,-.455,.14],[.385,-.322,.14],[.372,-.312,.135]],mid);
  const m=new T.Mesh(cast(data,LOOKS.heart,k.mesh(null,'').geometry),material);m.name='Sacred Heart · bronze';m.castShadow=m.receiveShadow=true;return m;
}
