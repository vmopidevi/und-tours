// Local east, up, south in meters. Input is always GeoJSON [longitude, latitude].
// WGS84 tangent-plane approximation suitable for the campus core, not a survey.
export const origin = [-86.23899,41.70290];
const rad=Math.PI/180, lat=origin[1]*rad, e2=0.00669437999014, a=6378137, d=1-e2*Math.sin(lat)**2;
const lonScale=rad*a*Math.cos(lat)/Math.sqrt(d),latScale=rad*a*(1-e2)/d**1.5;
export const toWorld=([lon,lat],y=0)=>[(lon-origin[0])*lonScale,y,(origin[1]-lat)*latScale];
export const toMap=([x,y,z])=>[origin[0]+x/lonScale,origin[1]-z/latScale];
export const ids={main:'relation/16131680',basilica:'relation/16131678',quad:'relation/16066802',grotto:'node/3024495722',stadium:'relation/287545',library:'relation/16109833'};
export function setup(geo){
 const byID=new Map(geo.features.map(f=>[f.properties.osm,f]));
 const find=id=>{if(!byID.has(id))throw new Error('Missing '+id);return byID.get(id)};
 const landmarks=Object.fromEntries(Object.entries(ids).map(([name,id])=>[name,find(id)]));
 const [a,b]=['way/152173998','way/1188159480'].map(id=>find(id).geometry.coordinates.slice().reverse());
 if(String(a.at(-1))!==String(b[0]))throw new Error('Check footway connection');
 const route=[...a,...b.slice(1)].map(p=>toWorld(p));
 const length=route.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-route[i][0],p[2]-route[i][2]),0);
 // Walking test only, never force motion. Replace zero elevation with the ground sampler.
 function sample(meters,ground=(x,z)=>0){let left=Math.max(0,Math.min(meters,length));for(let i=1;i<route.length;i++){
 const [x,,z]=route[i-1],dx=route[i][0]-x,dz=route[i][2]-z,l=Math.hypot(dx,dz);if(l===0)continue;
 if(left<=l||i===route.length-1){const t=Math.min(1,left/l),X=x+t*dx,Z=z+t*dz;return [X,ground(X,Z)+1.65,Z]};left-=l;
 }}
 return {landmarks,route,length,sample,spawn:sample(12),lookAt:[0,31,0]};
}
