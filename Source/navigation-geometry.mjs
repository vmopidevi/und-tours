import {Matrix4,Vector3} from 'three';
// Slice only the rendered architectural shells, once. OSM handles interiors;
// these edges catch facade projections, buttresses, towers and porch trim that
// do not coincide with that footprint. No raycasts in the animation loop.
// Heights are [low, high]: a slice near the knee and one near the head.
export function wallEdges(roots,emit,heights=[.68,1.66]){
  const bottom=Math.min(...heights)-.03,top=Math.max(...heights)+.04;
  const M=new Matrix4(),a=new Vector3(),b=new Vector3(),c=new Vector3();
  function section(h){
    // Choose the lone vertex above/below the plane and interpolate both edges.
    let u=a,v=b,w=c;
    if((a.y>h)===(b.y>h)){if((a.y>h)===(c.y>h))return;u=c;w=a}
    else if((a.y>h)===(c.y>h)){u=b;v=a}
    const i=(h-u.y)/(v.y-u.y),j=(h-u.y)/(w.y-u.y);
    const x=u.x+(v.x-u.x)*i,z=u.z+(v.z-u.z)*i,s=u.x+(w.x-u.x)*j,t=u.z+(w.z-u.z)*j;
    const dx=s-x,dz=t-z,ll=dx*dx+dz*dz;if(ll<.00001)return;
    emit({x,z,dx,dz,ll,h,x0:Math.min(x,s),x1:Math.max(x,s),z0:Math.min(z,t),z1:Math.max(z,t)});
  }
  for(const root of roots){
    if(!root)continue;root.updateWorldMatrix(true,true);
    root.traverse(m=>{
      if(!m.isMesh||!m.visible)return;
      const g=m.geometry,attr=g.getAttribute('position'),index=g.index?.array,n=index?.length??attr.count;
      for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
        if(m.isInstancedMesh){m.getMatrixAt(k,M);M.premultiply(m.matrixWorld)}else M.copy(m.matrixWorld);
        if(m.isInstancedMesh){
          if(!g.boundingSphere)g.computeBoundingSphere();
          const r=g.boundingSphere.radius*M.getMaxScaleOnAxis();
          const y=a.copy(g.boundingSphere.center).applyMatrix4(M).y;
          if(y-r>top||y+r<bottom)continue;
        }
        for(let i=0;i<n;i+=3){
          a.fromBufferAttribute(attr,index?index[i]:i).applyMatrix4(M);
          b.fromBufferAttribute(attr,index?index[i+1]:i+1).applyMatrix4(M);
          c.fromBufferAttribute(attr,index?index[i+2]:i+2).applyMatrix4(M);
          for(const h of heights)section(h);
        }
      }
    });
  }
}
