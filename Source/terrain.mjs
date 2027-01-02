// How far the ground falls away north-west of the Basilica, down to the Grotto
// and Saint Mary's Lake. Pure numbers, no THREE import. Everything else on the
// quad stays at 0. Walking, rides, lawn, paving, trees and halls all ask here.
//
// Measured: USGS 3DEP elevations (public domain), sampled every 5 m in the
// corner, 20 m around the lake and 40 m past it, relative to the quad at 223.3 m.
// Estimated: the first 0.7 m of fall is eased out so the quad itself stays flat,
// the fall fades in between x -80 and -90 and out past the north edge, and the
// bank where the Grotto stands follows the bare bank beside it.
const run=(a,b,s)=>Array.from({length:(b-a)/s+1},(_,i)=>a+i*s);
const X0=[-1200,-880,...run(-840,-360,40),...run(-340,-180,20),...run(-165,-80,5),1200];
const Z0=[-1200,-160,-140,-120,-100,-80,...run(-65,70,5),80,100,120,...run(160,520,40),560,1200];
// Centimetres below the quad, two base-36 digits each, a row per Z0.
const data=`
00000000000000000000000000000000000000000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000000000000000000000000000000000000000
0000454i4q4o514y4f3m1s1b1z474a4d411y17121p3z4c4h4g4f4b4846454342403y3y3y3x3w3v3t1v0000
0000aac1lylylybiapae4q2s2z939k9o9e8u765n738d9qa19o9d9a979b9f9993908y8u8q8k8f8a843v0000
0000ewlyhhlylylygjfnb13p47boejecf1f2exe7emeiecejdvdjdodtdqdmd9cwcrcmcgcbc2btblbc5c0000
0000hmkrlylylylylyj8hc3y4ubxi0iziqiiirizi0iniohjgtgvgxh0gdfqf5ejehege8e0dqdfd1cm5v0000
0000hsjnlylylylylylyjmaia9g3k1lyl7kxl2l5kbjbj8i3hyhuhigifffpgaffebe4dsd7czcxcnc85s0000
0000hjixlylylylylylyk2cibvh8lylylylylvlpknjnizi3hmh5gbfceqflfsfhendhd6chbzbvbnbn5h0000
0000hai6l7lylylylylykieadeielylylylylylyksk3j5i2gfftexefe2dmd0cud4cvcbbdavafabaa510000
0000h1hgl2lylylylylykyfzesjklylylylylylykykjjai2g7flezeidud3ccblasa19e91978p8h84440000
0000gsgpkxlylylylylylyhpg5lylylylylylylyleknjaidhthvhjh5g4fdeldmcjaw9j84796j605l2i0000
0000gjfzkslylylylylylyjehjlylylylylylylylvksj9ioj0itiligibhih9gpg0f8caa88b6p5m4m1x0000
0000fwfwknlylylylylylyjpi2lylylylylylylylvkoj5j2iyiuijigiei7i0hrhih3g0ct8974665d260000
0000f9fukhlylylylylylylylylylylylylylylylvkkj1jfiziwikilidi7hwhshlhafrc47w6o5t5h2a0000
0000emfrkclylylylylylylylylylylylylylylylykqizjij0isioigifi8hvi2hvhdfkbh7q6c5j5f260000
0000dzfok7lylylylylylylylylylylylylylylylykwixjlizitimigi7i4i0i4hthdfkbh7q5n5p5a1w0000
0000dbfmk1lylylylylylylylylylylylylylylylykvj0jnixipifibibi0hqhphmhdfkbh7q4u5c4p1j0000
0000cmfjjwlylylylylylylylylylylylylylylylykuj3joixiai0hxhvhvhlhfhbhdfkbh7q454y4c1i0000
0000bxfhjqlylylylylylylylylylylylylylylylykoj3jqithzhdghghh5hahch3hdfkbh7q4m4s421e0000
0000b6fejllylylylylylylylylylylylylylylylykjj2jsinhqgyfyfeeuenerf0dwat826b5a4i3h1m0000
0000azeojdlylylylylylylylylylylylylylylylykeixjlich5goftexeeddcibh9w8o7l68543v320x0000
0000ardzj5lylylylylylylylylylylylylylylylyk8isjehrgtfzeze0dfcoc5ax9f7y6x5v4j38250l0000
0000akd8ixlylvlylylylylylylylylylylylylylyk1irirgofzeudpcobtbaad978e786b513q2w210d0000
0000accgiplylylylylylylylylylylylylylylylyjviqi5fre4d6ccbmaxad9c8a7k6q5s4u3l2o1e0b0000
0000a5bnihlylylylylylylylylylylylylylylylyjeiah4ehdecdb9a19p8p7p7i6m635b4x3a2614000000
00009xasi9lylylylylylylylylylylylylylylylyiyhug3dhc8b6a38s857m7f786n5m4q4p3h2e1p0h0000
00009q9xi1lylylylylylylylylylylylylylylylyidh3ffceaw9v91877q7h77796f5a4a4f3h2n2f120000
00009i91htlylylylylylylylylylylylylylylylyhsgbesb69j8f817z7i756x7269523v3c2t1g1l0g0000
00009d8pgokllylylylylylylylylylylylylylylyh2ffde8a7r7e6t6n655j5a555a463c0g000000000000
0000988dfkjblykolylylylylylylylylylylylylygcejbx6261665n5c4u4b3m3g3w3b3310000000000000
00009380efi1jbk3kglylylylylylylylylylylylvfodra23v39534f3x2i1g2p222b1a2606000000000000
00008x7odagsihjhk0lylylylylylylylylylylylvf0cy842f120o0g090300000000000000000000000000
00008s7cc2fihniwjjlylylylylylylylylylykrj5ekc17h1r190e07090000000000000000000000000000
00008n6zaqe8gsiaj2lylylylylylylylylylyjogfe3b36u1e180o0d080000010000000000000000000000
00008d6b7ybif3h4i5lylylylylylylylylyluheg6cd8a3y180z0r0j0g0d06000000000000000000000000
00009g7v889fe4gmiwlnkglylylylylylylvgzfmbp704v22110t0l0d030000000000000000000000000000
0000aj9e8i79d4g5jolfj1l6lylylylylughdm784h3i2k1n0y0p0d00000000000000000000000000000000
0000716qc5hdijikhhi2lvlylylyidg3dt923w2u1u170m0600000000000000000000000000000000000000
000069g8gyfehjjqj8iufwi9i5i8g7dwbe6y2l1g0e04000000000000000000000000000000000000000000
0000bxflg5dcfmhahwi4hgg7iuhdcr7z34281d0i0000000000000000000000000000000000000000000000
0000ckf8f59xb0c2fogkfebhegchaj6s332d1o0z0a00000000000000000000000000000000000000000000
00009mayau7s5q414i3w5xe2gs8q2v2o2i1v180m0100000000000000000000000000000000000000000000
000094aea07s7g655q332057aabb4c3e2h1600000000000000000000000000000000000000000000000000
00006v6a4p4c4d3q3b2f1p180l83an997t3t0a000000000000000000000000000000000000000000000000
00007v4c3u3r2a2u39322g21317t5x5x5x340m000000000000000000000000000000000000000000000000
00002o3t3e2c221r2x2k2j263na26e4g2l1b050000000e0000000000000000000000000000000000000000
00003q3k310o1f102t1x1d211u7b3d28151g1q0o0000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000000000000000000000000000000000000000`.replace(/\n/g,'');
const W0=X0.length,raw=(i,j)=>-parseInt(data.substr(2*(j*W0+i),2),36)/100;
// The corner is drawn on a 2.5 m lattice, curved through the 5 m samples.
const split=(v,a,b)=>v.flatMap((x,i)=>x>=a&&x<b?[[i,0],[i,.5]]:[[i,0]]);
export const corner={x:-165,z:-65,step:2.5,w:35,h:55};
const U=split(X0,-165,-80),V=split(Z0,-65,70);
export const X=U.map(([i,f])=>f?(X0[i]+X0[i+1])/2:X0[i]),Z=V.map(([j,f])=>f?(Z0[j]+Z0[j+1])/2:Z0[j]);
const mid=(f,k)=>f?(9*(k(0)+k(1))-k(-1)-k(2))/16:k(0);
const H=Float64Array.from(V.flatMap(([j,g])=>U.map(([i,f])=>Math.min(0,mid(g,b=>mid(f,a=>raw(i+a,j+b)))))));
// ---- The two flights of steps ---------------------------------------------
// The north one is mapped as steps. The south path is mapped as a footway, but
// it climbs 2.5 m in 8 m there, and photographs show steps with handrails.
// Lengths and riser counts are estimates. a is the foot, b the top.
export const half=1.3;
const flight=(a,b,ya,yb)=>({a,b,ya,yb,run:Math.hypot(b[0]-a[0],b[1]-a[1]),count:Math.round((yb-ya)/.152)});
export const flights=[flight([-112.6,-34.45],[-107.3,-36.95],-5.8,-3.42),flight([-122.4,-2.45],[-116.5,2.8],-5.95,-3.2)];
// Where a point lies on a flight: metres up it (t from 0 to 1) and across it.
export const along=(f,x,z)=>{const dx=(f.b[0]-f.a[0])/f.run,dz=(f.b[1]-f.a[1])/f.run,u=x-f.a[0],v=z-f.a[1];return {t:(u*dx+v*dz)/f.run,side:u*-dz+v*dx}};
const near=(x,z)=>x<-104&&x>-126&&z>-41&&z<7;
export function stairAt(x,z,pad=0){
 if(near(x,z))for(const f of flights){const {t,side}=along(f,x,z);if(t*f.run>-pad&&t*f.run<f.run+pad&&Math.abs(side)<half+pad)return {f,t,side}}
 return null;
}
// Handrails close the sides. Feet and tops stay open.
export function railed(x,z,r=.3){
 if(near(x,z))for(const f of flights){const {t,side}=along(f,x,z);if(t*f.run>-r&&t*f.run<f.run+r&&Math.abs(Math.abs(side)-half)<r)return true}
 return false;
}
// The bank is graded to each flight, just below the treads.
const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
X.forEach((x,i)=>Z.forEach((z,j)=>{
 if(x<-135||x>-95||z<-50||z>15)return;
 let sum=0,all=0,most=0;
 for(const f of flights){
  const {t,side}=along(f,x,z),k=Math.max(0,Math.min(1,t)),d=Math.hypot(side,(t-k)*f.run),q=ease((7.5-d)/4),s=q/(d*d+.1);if(!q)continue;
  sum+=s*(f.ya+(f.yb-f.ya)*k-.2*Math.min(1,8*k*(1-k)));all+=s;most=Math.max(most,q);
 }
 if(all)H[j*X.length+i]+=(sum/all-H[j*X.length+i])*most;
}));
// The Grotto's floor is level, from the paving in front to the back of the cave.
X.forEach((x,i)=>Z.forEach((z,j)=>{
 const q=ease((8.6-Math.abs(z+14))/2.6)*ease((14.5-Math.abs(x+121))/2.6);if(q)H[j*X.length+i]+=(-6.42-H[j*X.length+i])*q;
}));
// The ground in front of the platform beside the rock is laid nearly level too,
// so its bottom step is one step high all round. An estimate from photographs.
for(const x of [-122.5,-120,-117.5])H[Z.indexOf(-5)*X.length+X.indexOf(x)]=-6.2;
// The bank is heaped up behind the rock and on both sides of it, as photographs
// show, higher than the 5 m survey samples catch. Its height is an estimate.
X.forEach((x,i)=>Z.forEach((z,j)=>{
 const u=z+14,d=x+116,n=j*X.length+i;if(Math.abs(u)<4.2&&d<6.2)return;
 const q=ease((u<0?12.5+u:10.6-u)/5)*ease((d-.4)/3.6)*ease((17-d)/7);if(q)H[n]+=Math.max(0,-.6-H[n])*q;
}));
// ---- Height of the ground --------------------------------------------------
// Each cell is two flat triangles split from its north-west to its south-east
// corner, exactly as the lawn is drawn, so nothing sinks in or floats.
const cell=(L,v)=>{let a=0,b=L.length-2;while(a<b){const m=(a+b+1)>>1;if(L[m]<=v)a=m;else b=m-1}return a};
export const at=(i,j)=>H[j*X.length+i];
export function grade(x,z){
 if(!(x>-880&&x<-80&&z>-160&&z<560))return 0;
 const i=cell(X,x),j=cell(Z,z),u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j]),a=at(i,j),d=at(i+1,j+1),b=u>v?at(i+1,j):at(i,j+1);
 return (u>v?a+(b-a)*u+(d-b)*v:a+(b-a)*v+(d-b)*u)||0;
}
// The cells a box touches, or null where all of it lies level with the quad.
export function cells(x0,x1,z0,z1){
 if(x0>=-80||x1<=-880||z1<=-160||z0>=560)return null;
 const i0=cell(X,x0),i1=cell(X,x1),j0=cell(Z,z0),j1=cell(Z,z1);
 for(let j=j0;j<=j1+1;j++)for(let i=i0;i<=i1+1;i++)if(at(i,j))return [i0,i1,j0,j1];
 return null;
}
// Each flight starts and ends exactly on the ground as drawn.
for(const f of flights){f.ya=grade(...f.a);f.yb=grade(...f.b)}
// Upward normal, smoothed so the lawn shows no facets.
export function normal(x,z,e=1.6){
 const a=grade(x-e,z)-grade(x+e,z),b=grade(x,z-e)-grade(x,z+e),l=Math.hypot(a,2*e,b);return [a/l,2*e/l,b/l];
}
// Where feet go: up the steps in one smooth ramp, otherwise on the ground.
// Half a riser above the straight line, so shoes rest on the treads.
export function footing(x,z){const s=stairAt(x,z);if(!s)return grade(x,z);const f=s.f,t=Math.max(0,Math.min(1,s.t)),h=f.yb-f.ya;return f.ya+h*t+h/f.count*.55*Math.min(1,7*t,7*(1-t))}
export const LAKE=-7.9;
