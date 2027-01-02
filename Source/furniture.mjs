import * as T from 'three';

// Local metres. These are visual registrations, not surveyed positions.
// See References/Furniture/SOURCES.md for the evidence and inferred repeats.
const iron=0x332e29, bronze=0x51473b, zinc=0x979996, concrete=0xb7ada0;
const lathe=(points,n=12)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n);
export function furniture(put,shapes,solids,heads){
  // One instance per turned profile. The lens widens toward its metal crown.
  shapes.lamp=lathe([[.115,-.235],[.153,-.19],[.205,.16],[.196,.23]],8);
  shapes.lid=lathe([[.11,0],[.18,0],[.213,.025],[.222,.061],[.185,.065],[.163,.107],[.047,.159],[.035,.219],[0,.247]],8);
  shapes.standard=lathe([[.185,0],[.185,.11],[.155,.15],[.129,.29],[.105,.79],[.131,.82],[.131,.87],[.084,.95],[.061,2.95],[.091,2.99],[.091,3.045],[.061,3.1],[.061,3.17],[0,3.17]]);
  function lens(x,y,z,cap){
    put('lamp',0xe9e5d9,x,y,z,1,1,1);
    put('lid',cap,x,y+.211,z,1,1,1);
    put('post',cap,x,y-.239,z,.134,.062,.134);
    put('ball',cap,x,y-.285,z,.099,.089,.099);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4;
      put('box',cap,x+.174*Math.cos(a),y,z-.174*Math.sin(a),.022,.451,.024,a,-.15);
    }
  }
  function light(x,z,cluster=false){
    solids.push([x,z,.22]);
    put('post',concrete,x,.054,z,.226,.108,.226);
    put('standard',iron,x,.098,z,1,1,1);
    if(cluster){
      // High center light with a lower pendant-ended arm on either side.
      put('post',iron,x,3.52,z,.062,.65,.062);
      for(const s of [-1,1]){
        put('box',iron,x+s*.148,3.008,z,.359,.086,.084,0,s*.54);
        put('box',iron,x+s*.381,3.113,z,.272,.059,.073,0,s*.16);
        put('post',iron,x+s*.5,3.105,z,.038,.442,.038);
        put('ball',bronze,x+s*.5,2.88,z,.051,.082,.051);
        lens(x+s*.5,3.65,z,zinc);
      }
    }
    const y=cluster?4.17:3.58;
    lens(x,y,z,cluster?zinc:iron);
    heads.push([x,(cluster?3.93:y)+put.base,z,cluster]);
  }
  light(-7.52,24.04,true);light(11.52,24.04,true);
  // Outer shoulders only: leave the hedge-lined central vista, east transept,
  // Basilica apron, statue rings and step approaches unobstructed.
  for(const [x,z] of [
    [-31.4,49.1],[-38.95,65.15],[-22.1,73.8],[30.9,72.1],
    [-72.7,84.85],[-62.5,95.8],[-82.5,63.3],[-30,115.4],
    [44.1,104],[-34.1,148.5],[49.8,155.7],
    [-5.5,149.1],[19.8,147.3],[-3.9,177.8],[21.1,178.7],
    [-2.4,208.2],[22.45,208.9],[-12.3,237.2],[24,230.1]
  ])light(x,z);

  // Align each seat with the walk tangent. Local +x points behind the seat;
  // four overlapping circles cover the full seat and both cast end frames.
  function bench(x,z,yaw,dark=false){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const part=(k,col,u,y,v,w,h,d,tilt=0)=>put(k,col,x+u*c+v*s,y,z-u*s+v*c,w,h,d,yaw,tilt);
    for(const v of [-.72,-.24,.24,.72])solids.push([x+v*s,z+v*c,.39]);
    part('box',concrete,-.074,.024,0,1.02,.048,2.29);
    const boards=dark?[0x373833,0x43443d]:[0x945d36,0xa66a40];
    for(let i=0;i<6;i++)part('box',boards[i%2],-.232+.089*i,.482,0,.078,.042,1.97);
    for(let i=0;i<5;i++)part('box',boards[i%2],.214+.019*i,.567+.084*i,0,.044,.074,1.97,-.22);
    for(const v of [-.846,.846]){
      for(const side of [-1,1]){
        part('box',iron,.206*side,.251,v,.056,.43,.07,side*.21);
        part('box',iron,.247*side,.071,v,.151,.054,.092);
      }
      part('box',iron,0,.427,v,.571,.077,.077);
      part('box',iron,.294,.667,v,.055,.573,.067,-.22);
      part('box',iron,.04,.719,v,.54,.049,.064,-.046);
      part('box',iron,-.232,.63,v,.05,.19,.063,.115);
      part('ball',iron,-.242,.722,v,.051,.042,.04);
    }
  }
  // Diagonals toward the steps; cross walks; Sorin Hall; south pair of walks.
  bench(-15.33,57.2,Math.PI-.69);bench(22.36,55.26,.807);
  bench(-12.78,79.91,-Math.PI/2+.056);bench(-18.12,138.36,-.755);
  bench(-62.14,93.9,Math.PI+.038,true);
  bench(-4.51,143.4,Math.PI+.014);bench(18.8,145,.075);
  bench(-3.21,180.4,Math.PI+.052);bench(20.68,186.1,.04);
  bench(-1.4,215.9,Math.PI+.052);bench(21.95,217.6,.04);

  function bin(x,z){
    solids.push([x,z,.36]);
    put('post',concrete,x,.029,z,.409,.058,.409);
    put('post',0x181c19,x,.458,z,.297,.812,.297);
    for(let j=0;j<22;j++){
      const a=2*Math.PI*j/22;
      put('box',iron,x+.306*Math.cos(a),.46,z-.306*Math.sin(a),.029,.68,.062,a);
    }
    for(const y of [.115,.804])put('post',bronze,x,y,z,.33,.069,.33);
    for(const s of [-1,1])put('box',iron,x+.29*s,.914,z,.047,.221,.107);
    put('post',iron,x,1.019,z,.348,.046,.348);
    put('ball',iron,x,1.04,z,.337,.088,.337);
  }
  for(const [x,z] of [[-73.85,76.1],[-48.85,75.48],[-61.65,101.38],[-24,81.64],[33.25,78.45]])bin(x,z);

  function hydrant(x,z,yaw){
    const red=0xb32e22, edge=0x82221f;
    solids.push([x,z,.266]);
    put('post',red,x,.387,z,.126,.774,.126);
    for(const y of [.105,.738])put('post',edge,x,y,z,.17,.059,.17);
    put('ball',red,x,.774,z,.15,.112,.15);
    put('post',zinc,x,.895,z,.048,.077,.048);
    for(let i=0;i<3;i++){
      const a=yaw+i*Math.PI/2,r=i===1?.1:.076;
      for(const [d,w,h,col] of [[.147,r,.139,red],[.219,r+.014,.044,zinc],[.253,.035,.04,bronze]])
        put('post',col,x+d*Math.cos(a),.504,z-d*Math.sin(a),w,h,w,a,-Math.PI/2);
    }
  }
  hydrant(-24.45,35.8,.25);hydrant(-50.07,89.2,.04);hydrant(53.65,106.5,1.45);
  for(const [x,z] of [[-81,74.1],[-80,76.2],[-79.5,78.2]]){
    solids.push([x,z,.106]);
    put('post',iron,x,.5,z,.079,1,.079);
    put('post',bronze,x,.117,z,.103,.174,.103);
    put('post',zinc,x,.884,z,.081,.045,.081);
    put('ball',iron,x,1,z,.079,.059,.079);
  }
  return {light,bench};
}
