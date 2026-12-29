import * as T from 'three';
// One painted map of the walkable ground, 368 m square. Red: contact shade.
// Green: living turf (0 on walks, beds and buildings). Blue: 1 minus leaf fall.
// Everything is drawn before the first frame; nothing is updated while walking.
export function shadeGround(blocks,paths){
 const n=2048,lo=-148,south=285,meters=368,s=n/meters;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,n,n);ctx.scale(s,s);ctx.translate(-lo,meters-south);
 ctx.globalCompositeOperation='multiply';ctx.lineCap='round';
 const trace=r=>{r.forEach(([x,z],i)=>{if(i)ctx.lineTo(x,z);else ctx.moveTo(x,z)});ctx.closePath()};
 for(const b of blocks){if(b.x0>220||b.x1<lo||b.z1<south-meters||b.z0>south)continue;
  ctx.beginPath();b.rings.forEach(trace);ctx.fillStyle='#b700ff';ctx.shadowColor='#13ffffee';ctx.shadowBlur=3.8*s;ctx.fill('evenodd');ctx.shadowBlur=1.2*s;ctx.fill('evenodd');ctx.shadowBlur=0}
 for(const [[a,b],[c,d],w] of paths){if(Math.abs(a)>160||b>south+9||b<-92)continue;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineCap='butt';ctx.strokeStyle='#f000ff';ctx.lineWidth=w+.06;ctx.stroke()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.NoColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 const spot=(x,z,r,c0,c1)=>{const g=ctx.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,c0);g.addColorStop(.45,c1);g.addColorStop(1,'#fff');ctx.fillStyle=g;ctx.fillRect(x-r,z-r,2*r,2*r)};
 const hex=v=>Math.round(255*Math.max(0,Math.min(1,v))).toString(16).padStart(2,'0');
 return {map,
  hard(points){ctx.beginPath();trace(points);ctx.fillStyle='#ff00ff';ctx.fill();map.needsUpdate=true},
  disc(x,z,r){ctx.beginPath();ctx.arc(x,z,r,0,7);ctx.fillStyle='#ff00ff';ctx.fill();map.needsUpdate=true},
  // Soft shade where a plant or a seat meets the ground.
  shade(x,z,r,k=.5){spot(x,z,r,'#'+hex(1-k)+'ffff','#'+hex(1-k*.62)+'ffff')},
  // The same for a wall, plinth or stair: a tight dark line and a wider haze.
  foot(points,k=.6,wide=.9){ctx.beginPath();trace(points);const c='#'+hex(1-k)+'ffff';ctx.fillStyle=c;ctx.shadowColor=c;for(const b of [wide,wide*.3]){ctx.shadowBlur=b*s;ctx.fill()}ctx.shadowBlur=0},
  // Leaves gather close to the trunk side of a canopy and thin past the drip line.
  leaves(x,z,r,k){spot(x,z,r,'#ffff'+hex(1-k),'#ffff'+hex(1-k*.72))}
 };
}
