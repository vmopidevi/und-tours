import {BASILICA,memorialHalfWidth} from './landmark-plan.mjs';
// Local metres. Estimated curb lines from overhead views; the inset arc is
// deliberately separate from the walk centreline, not a second route.
// Laid from the top down: whatever comes first keeps its full outline.
export function courts({S,KIND,strip,circle,cover,paths,hard}){
 const arc=(x,z,r,a=0,b=2*Math.PI,n=60)=>Array.from({length:n+1},(_,j)=>[x+r*Math.cos(a+(b-a)*j/n),z+r*Math.sin(a+(b-a)*j/n)]);
 const poly=(kind,pts,y)=>{S.polygon(kind,pts,y);cover.hard(pts)};
 const line=(kind,pts,w)=>{for(let i=1;i<pts.length;i++)S.lay(kind,[strip(pts[i-1],pts[i],w,0,.01)])};
 // The memorial ramp is a solid of its own. The slab runs up to the line where
 // the ramp comes out of it, and nothing else passes underneath.
 {const m=BASILICA.memorial,start=m.footX-.03/m.rise*(m.footX-m.landingX),n=8,edge=s=>Array.from({length:n+1},(_,i)=>{const x=m.wallX+(start-m.wallX)*i/n;return [x,m.axisZ+s*(memorialHalfWidth(x)+(x<-39.25?.21:.05))]});
  const a=edge(-1),b=edge(1);for(let i=0;i<n;i++)S.keep([a[i],a[i+1],b[i+1],b[i]]);cover.hard([...a,...b.slice().reverse()]);
  // Dark beds fill the angle between ramp, wall and walk on either side.
  for(const s of [-1,1])poly(KIND.mulch,[[-44.5,32+s*1.4],[-41.5,32+s*1.4],[-39.25,32+s*1.7],[-36.07,32+s*1.9],[-36.07,32+s*3.4],[-37.4,32+s*4.7],[-44.5,32+s*5.4]],.04);}
 // Basilica front. The 2020 photographs show mixed tan, rust and brown brick
 // from the steps outward, held by a pale margin with a dark soldier course.
 const inner=[[-67.6,71.9],[-52.4,71.9],[-52,82.75],[-57.35,83],...arc(-60.1,82.6,2.6,.3,2.8,16),[-67.4,83.5]],apron=[[-68.6,70.9],[-51.4,71],[-51,83.7],[-57,83.96],...arc(-60.1,82.6,3.35,.43,2.68,24),[-68.4,84.4]];
 const steps=BASILICA.steps;hard([[steps.x0+.1,68.6],[steps.x1-.1,68.6],[steps.x1-.1,71.0],[steps.x0+.1,71.0]]);
 for(let i=0;i<inner.length;i++)S.lay(KIND.soldier,[strip(inner[i],inner[(i+1)%inner.length],.21,0,.1)]);
 poly(KIND.brick,inner);poly(KIND.concrete,apron);paths.push([[-60,71.1],[-60,84],17]);
 // Roundabout: grey unit paving inside a pale kerb.
 const round=(kind,r)=>{const p=circle(-88.12,80.31,r,56);poly(kind,p)};
 round(KIND.grey,9.04);round(KIND.kerb,9.29);poly(KIND.concrete,arc(-88.12,80.31,11.25,3.61,8.37));
 poly(KIND.mulch,[[-68.53,71.5],[-68.53,77.11],[-75.4,77.19],[-76.5,73.7],[-75.6,71.5]],.045);
 poly(KIND.mulch,[[-26.8,13.5],[-25.6,13.25],[-19.8,21.9],[-20.1,23.15],[-29.1,25.32],[-30.16,24.58]],.045);
 const walk=(a,b,w)=>{paths.push([a,b,w]);const s=strip(a,b,w);poly(KIND.concrete,s.poly)};
 const turn=r=>arc(-19.2,45.3,r,Math.PI,5.32,44);
 const outside=[[-33.5,78.8],[-36,65],[-38.6,49],...turn(19.2),[-6,31],[-1,31],[4,30.2],[12,26.4]];
 const inside=[[-27.55,78.8],[-30.9,64.2],[-33.55,48.7],...turn(14.1),[-6,36.2],[0,36.35],[5.4,35],[14.4,31]];
 const foot=BASILICA.memorial.footX-.03/BASILICA.memorial.rise*(BASILICA.memorial.footX-BASILICA.memorial.landingX);
 // The forecourt of the memorial door is one slab from ramp to loop walk.
 poly(KIND.concrete,[[foot,25.6],[-30,23.4],[-22,21.8],[-12,25],[-4,27.3],[12,26.4],[11,30],[-5,34],[-19,28],[-29,32],[-34.2,37.7],[foot,37.5]]);
 paths.push([[-35.5,32],[-29,32],5.2]);
 line(KIND.soldier,inside.slice(0,-3),.21);
 poly(KIND.concrete,[...outside,...inside.slice().reverse()]);
 walk([-79.6,80.2],[-30.5,79.05],6.05);poly(KIND.concrete,circle(-30.5,79.05,3.05));walk([-67.3,65],[-67.3,74.6],4.1);
}
