// The Grotto in its own metres: u to the right as you face it, y up from the
// paving, d into the rock (negative is toward the visitor). Pure numbers.
// The place is mapped. Every size is an estimate read from photographs, by the
// people, railing and statue in them, and may be out by a quarter.
export const G={x:-116,z:-14,y:-6.4,deep:4.9};
export const outline=[[-7.1,-.3],[-7,2],[-6.4,3.6],[-5.3,5],[-4.3,6],[-2.6,6.45],[-.9,6.8],[.7,7.1],[2,6.95],[3.4,6.65],[5.55,6.2],[6.05,5.5],[6.2,3.6],[6.3,1.8],[6.5,-.3]];
// The mouth leans: a long slope on the left, a rounder shoulder on the right.
export const mouth=[[-3.45,-.3],[-3.35,.65],[-2.95,1.4],[-2.15,2.3],[-1.25,3.15],[-.25,3.85],[.75,4.2],[1.7,4],[2.5,3.4],[3.05,2.6],[3.35,1.75],[3.4,.9],[3.4,-.3]];
export const niche={u0:3.2,u1:4.4,y0:3.72,y1:5.75},slot={u0:4.92,u1:5.62,y0:4.6,y1:5.66};
// The railing runs straight across, with a gate standing open at each end.
// It stands about five and a half metres out, by the size of people at the rail
// and at the rock in one photograph.
export const fence=[[[-3.6,-4.8],[-3.7,-5.6],[5.5,-5.4],[5.45,-4.7]],[[-7.2,-.1],[-7.1,-4.5],[-5.5,-5.3]],[[6.4,-.1],[6.4,-2.4]]];
export const saint=[2.3,-3.75],table=[8.95,-2.3];
export const world=(u,d)=>[G.x+d,G.z+u];
const line=(p,q,[a,b],[c,e])=>{const t=Math.max(0,Math.min(1,((p-a)*(c-a)+(q-b)*(e-b))/((c-a)**2+(e-b)**2)));return Math.hypot(p-a-t*(c-a),q-b-t*(e-b))};
export function fenced(x,z,r=.36){
 const u=z-G.z,d=x-G.x;if(d>1||d< -7||Math.abs(u)>8)return false;
 return fence.some(run=>run.some((p,i)=>i&&line(u,d,run[i-1],p)<r));
}
// Solid rock, open where the cave is; and the low platform beside it.
export const rock=[[-7.1,.2],[-3.1,.2],[-2.8,2.5],[2.8,2.5],[3.1,.2],[6.4,.2],[6,5],[3.6,8],[-3.6,8],[-5.9,5]].map(p=>world(...p));
// Boulders cover the bank on each side; nobody climbs them.
export const banks=[[[-11.2,.7],[-6.8,.1],[-5.6,5.4],[-10.6,5.4]],[[6.4,.5],[10.2,1.6],[9.8,5.4],[5.2,5.4]]].map(r=>r.map(p=>world(...p)));
export const platform=[[6.95,-3.6],[10.85,-3.6],[10.85,-.3],[6.95,-.3]].map(p=>world(...p));
