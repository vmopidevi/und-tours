import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Small modeling kit for the Sacred Heart monument only. Local metres, Y up,
// the figure faces +Z; memorial.mjs turns the finished group toward the Dome.
export const V=(x,y,z)=>new T.Vector3(x,y,z);
export const TAU=Math.PI*2;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
// Measured silhouette values are easier to audit as [height, value] pairs.
export const curve=keys=>y=>{
  if(y<=keys[0][0])return keys[0][1];
  for(let i=1;i<keys.length;i++)if(y<=keys[i][0]){
    const [a,u]=keys[i-1],[b,v]=keys[i];return u+(v-u)*smooth(a,b,y);
  }
  return keys.at(-1)[1];
};
export function kit(uvScale=0){
  const parts=[],rgb=new T.Color();
  function add(g,color,shade){
    if(uvScale===0)g.deleteAttribute('uv');
    if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat}
    const p=g.attributes.position,n=g.attributes.normal,colors=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      rgb.set(color).multiplyScalar(shade?shade[i]:1).toArray(colors,i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    if(uvScale){
      const uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){
        const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
        uv[i*2]=(x>z&&x>y?p.getZ(i):p.getX(i))*uvScale;
        uv[i*2+1]=(y>x&&y>z?p.getZ(i):p.getY(i))*uvScale;
      }
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    parts.push(g);return g;
  }
  // fn(u,v) => [x,y,z,shade]. Counterclockwise as u runs right and v runs up.
  function grid(nu,nv,fn,color){
    const pts=[],tone=[],index=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const [x,y,z,s=1]=fn(i/nu,j/nv);pts.push(x,y,z);tone.push(s);
      if(i&&j){const a=pts.length/3-1,q=a-nu-2;index.push(q,q+1,a,q,a,a-1)}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(index);g.computeVertexNormals();
    if(uvScale)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));
    return add(g,color,index.map(i=>tone[i]));
  }
  function ball(p,s,color,rot,nu=12,nv=8){
    const g=new T.SphereGeometry(1,nu,nv).scale(...s);if(rot)g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
    return add(g.translate(...p),color);
  }
  function rod(a,b,r,s,color,n=8,cap=true){
    const d=b.clone().sub(a),g=new T.CylinderGeometry(s,r,d.length(),n,1,!cap);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));
    return add(g.translate(...a.clone().lerp(b,.5)),color);
  }
  function tube(points,r,color,n=24,m=6,closed=false){
    return add(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),n,r,m,closed),color);
  }
  // Stack of square (or corner-cut) stone courses, crisp arrises. Rows are
  // [half width, y, optional corner cut].
  function course(rows,color,x=0,z=0){
    const ring=([h,y,c=0])=>c?[[h,h-c],[h-c,h],[c-h,h],[-h,h-c],[-h,c-h],[c-h,-h],[h-c,-h],[h,c-h]].map(([a,b])=>[x+a,y,z+b])
      :[[h,h],[-h,h],[-h,-h],[h,-h]].map(([a,b])=>[x+a,y,z+b]);
    const pts=[],rings=rows.map(ring);
    for(let j=1;j<rings.length;j++){const a=rings[j-1],b=rings[j],n=a.length;
      for(let i=0;i<n;i++){const k=(i+1)%n;pts.push(...a[k],...a[i],...b[i],...a[k],...b[i],...b[k])}
    }
    const top=rings.at(-1);for(let i=2;i<top.length;i++)pts.push(...top[0],...top[i],...top[i-1]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));g.computeVertexNormals();
    return add(g,color);
  }
  function box(w,h,d,color,x,y,z,ry=0){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);if(ry)g.rotateY(ry);return add(g,color)}
  function lathe(profile,color,x,z,n=14){return add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n).translate(x,0,z),color)}
  function mesh(material,name){
    const g=mergeGeometries(parts,false);for(const p of parts)p.dispose();parts.length=0;
    const m=new T.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;return m;
  }
  return {add,grid,ball,rod,tube,course,box,lathe,mesh};
}
