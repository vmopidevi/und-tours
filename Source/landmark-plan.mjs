// Pure numbers shared by the landmark models and by walking. No THREE import.
// Local meters: X east, Y up, Z south.
import {footing,railed} from './terrain.mjs';
import {fenced} from './grotto-plan.mjs';
export const MAIN={
  axis:2, faceOuter:17, faceMid:17.6, faceGable:18.1, dome:[2,-12],
  porch:{x0:-6,x1:10,z0:18.1,z1:22.4,y:3.45},
  stair:{x0:-.6,x1:4.6,z0:22.4,z1:30.1,risers:22},
  // Raised doors on both wings, reached by a straight outside stair.
  side:{offset:24.5,z0:.5,z1:5.6,y:3.45,risers:19,half:1.15,porch:1.6},
  cheek:.72, columns:[-7.55,-6.75,-2.95,-2.15,2.15,2.95,6.75,7.55], columnZ:21.75
};
MAIN.porchPosts=[...MAIN.columns.map(u=>[u,MAIN.columnZ]),[-7.55,20.95],[7.55,20.95]];
MAIN.stair.tread=(MAIN.stair.z1-MAIN.stair.z0)/MAIN.stair.risers;
MAIN.stair.rise=MAIN.porch.y/MAIN.stair.risers;
export const BASILICA={
  axis:-61.7, core:3.75, towerZ:65.1, naveHalf:9.35, naveSouth:62.9,
  // East transept. The walk approaches from +X, not from the south. wallX is the
  // brick face: two photographs put it 3.36 m behind the porch piers, which lands
  // the buttress faces on the mapped outline (x=-44.7).
  memorial:{wallX:-46.01,axisZ:32,doorX:-43.6,faceX:-42.65,landingX:-41.6,footX:-35.5,
    height:.32,halfWidth:1.36,clearHalfWidth:1.04,curb:.16,doorHalf:.85,pierHalf:2.3,stopX:-43.15,
    flareX:-41.4,railEndX:-38.6,endHalfWidth:2.03},
  // Four bowed risers between the gabled piers. rail: |u|,z at the door then the foot.
  steps:{x0:-64.4,x1:-59,z0:69.75,z1:71.3,count:4,rise:.12,bow:.42,rail:[1.5,69.7,2.42,71.05]},
  piers:{u:3.41,half:.78,z:70.46}
};
const m=BASILICA.memorial;
m.rise=m.height;
export function memorialHalfWidth(x){
  const t=Math.max(0,Math.min(1,(x-m.flareX)/(m.railEndX-m.flareX)));
  return m.halfWidth+(m.endHalfWidth-m.halfWidth)*t*t;
}
export function memorialApproach(x,z){
  return x>m.wallX-5&&x<=-24&&Math.abs(z-m.axisZ)<8;
}
// Floor height against the quad's lawn, below 0 on the way down to the Grotto.
// Smooth ramp on the stair so eye height never jolts.
export function landmarkSurface(x,z){
  const {porch:p,stair:s}=MAIN;
  if(x>s.x0-.02&&x<s.x1+.02&&z>=s.z0&&z<s.z1) return p.y*(s.z1-z)/(s.z1-s.z0);
  if(x>p.x0&&x<p.x1&&z>p.z0-.2&&z<s.z0) return p.y;
  if(x>m.doorX-.1&&x<m.footX&&Math.abs(z-m.axisZ)<memorialHalfWidth(x)+m.curb)
    return m.rise*Math.min(1,(m.footX-x)/(m.footX-m.landingX));
  const b=BASILICA.steps;
  if(x>b.x0&&x<b.x1&&z>68.4&&z<b.z1) {
    const u=(x-BASILICA.axis)/((b.x1-b.x0)/2);
    return Math.max(0,Math.min(b.count,(b.z1-z-b.bow*u*u)/((b.z1-b.z0)/b.count)))*b.rise;
  }
  return footing(x,z);
}
// true blocks, false opens (overrides the map polygon), null uses the map polygon.
export function landmarkBlocked(x,z){
  const {porch:p,stair:s,cheek}=MAIN, r=.32;
  if(railed(x,z)||fenced(x,z))return true;
  // The step-free east ramp narrows into a splayed portal. Block the
  // piers and both sides of each rail but leave the centerline walkable.
  const across=Math.abs(z-m.axisZ);
  if(x>=m.wallX&&x<m.faceX&&across<m.pierHalf+r){
    const opening=m.doorHalf+(1.30-m.doorHalf)*(x-m.doorX)/(m.faceX-m.doorX);
    if(x<m.stopX||across>=opening-r)return true;
  }
  if(x>=m.faceX&&x<=m.railEndX){
    const width=memorialHalfWidth(x);
    if(across>=width-r&&across<width+m.curb+r)return true;
  }
  {                                                  // south portal: rails and gabled piers
    const {rail:[u0,z0,u1,z1]}=BASILICA.steps,q=BASILICA.piers,u=Math.abs(x-BASILICA.axis);
    if(z>68&&z<q.z+.1+r&&Math.abs(u-q.u)<q.half+r)return true;
    const l=(u1-u0)**2+(z1-z0)**2,t=Math.max(0,Math.min(1,((u-u0)*(u1-u0)+(z-z0)*(z1-z0))/l));
    if(z>68.4&&Math.hypot(u-u0-t*(u1-u0),z-z0-t*(z1-z0))<r)return true;
  }
  if(z>=s.z0-.35&&z<s.z1){
    if(x>s.x0+r&&x<s.x1-r) return false;
    if(x>s.x0-cheek-r&&x<s.x1+cheek+r) return true;
  }
  if(z>=s.z1-.9&&z<s.z1+.55+r)                       // newel pedestals
    for(const e of [s.x0-.55,s.x1+.55]) if(Math.abs(x-e)<.72+r) return true;
  if(x>p.x0+r&&x<p.x1-r&&z>p.z0+r&&z<p.z1){
    if(z>MAIN.columnZ-.65&&!(x>s.x0+r&&x<s.x1-r)) return true;   // balustrade line
    for(const [c,v] of MAIN.porchPosts) if((x-MAIN.axis-c)**2+(z-v)**2<.36+r*.4) return true;
    return false;
  }
  if(x>p.x0-r&&x<p.x1+r&&z>p.z0-1.2&&z<p.z1+r) return true;
  const e=MAIN.side, d=Math.abs(Math.abs(x-MAIN.axis)-e.offset);
  if(z>-1.2&&z<e.z1+r&&d<(z<e.z0+r?e.porch:e.half+.1)+r) return true;
  return null;
}
