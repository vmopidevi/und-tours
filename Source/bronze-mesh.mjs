import * as T from 'three';
// Decoder for the two sculpted bronzes (sculpt/README.md). Cut-border
// connectivity and predicted positions behind an adaptive range coder: about
// 2 bytes a vertex, no network request, a few milliseconds at startup.
export function decode(B){
  const d=new DataView(B.buffer,B.byteOffset),n=d.getUint32(0),m=d.getUint32(4),step=d.getFloat32(8),lo=[12,16,20].map(i=>d.getInt32(i));
  let at=25,range=0xffffffff,code=0;for(let i=0;i<4;i++)code=(code<<8|B[at++])>>>0;
  const ctx={},C=k=>ctx[k]??=new Uint16Array(4096).fill(2048);
  const bit=(p,i)=>{const r=(range>>>12)*p[i];let b=0;if(code<r){range=r;p[i]+=4096-p[i]>>5}else{code=code-r>>>0;range=range-r>>>0;p[i]-=p[i]>>5;b=1}while(range<16777216){range=range<<8>>>0;code=(code<<8|B[at++])>>>0}return b};
  const tree=(p,b)=>{let x=1;for(let i=b;i--;)x=x*2|bit(p,x);return x-(1<<b)};
  const num=(p,q)=>{const l=tree(p,4);let u=l?1:0;for(let i=l-1;i-->0;)u=u*2|bit(q,l*16+i);return u&1?u+1>>1:-(u>>1)};
  const P=[0,1,2].map(a=>[C('p'+a),C('p'+a+'m')]),tp=C('t'),tm=C('tm'),op=C('o'),fp=C('f'),xp=new Uint16Array(65536).fill(2048),Q=new Int32Array(n*3),tone=new Uint8Array(n),T=new Uint16Array(m*3),node=[];
  let nv=0,nt=0,last=0;
  const vert=(p,q,o)=>{const v=nv++;for(let a=0;a<3;a++){const g=p<0?(v?Q[3*v-3+a]:0):q<0?Q[3*p+a]:o<0?Q[3*p+a]+Q[3*q+a]>>1:Q[3*p+a]+Q[3*q+a]-Q[3*o+a];Q[3*v+a]=g+num(...P[a])}tone[v]=num(tp,tm)+(p<0?16:q<0?tone[p]:tone[p]+tone[q]>>1);return v};
  const some=(p,q,o)=>bit(fp,0)?tree(xp,16):vert(p,q,o),tri=(a,b,c)=>{T[nt++]=a;T[nt++]=b;T[nt++]=c};
  while(nt<m*3){last=0;const a=some(-1,-1,-1),b=some(a,-1,-1),c=some(a,b,-1);tri(a,b,c);
    const A={v:a,o:b},E={v:b,o:c},F={v:c,o:a};node[a]=A;node[b]=E;node[c]=F;A.n=F;F.n=E;E.n=A;A.p=E;E.p=F;F.p=A;const stack=[A,E,F];
    for(let h=0;h<stack.length;){const g=stack[h++];if(g.x)continue;const u=g.v,w=g.n.v;
      if(!bit(op,1+last*16)){last=0;const c=vert(u,w,g.o),k={v:c,o:u,n:g.n,p:g};tri(u,w,c);node[c]=k;g.n.p=k;g.n=k;g.o=w;stack.push(g,k)}
      else if(!bit(op,3+last*16)){last=1;const e=g.n;tri(u,w,e.n.v);e.x=1;g.n=e.n;e.n.p=g;g.o=w;stack.push(g)}
      else if(!bit(op,7+last*16)){last=2;const p=g.p;tri(u,w,p.v);g.x=1;p.n=g.n;g.n.p=p;p.o=u;if(node[u]===g)node[u]=null;stack.push(p)}
      else if(!bit(op,15+last*16)){last=3;const c=tree(xp,16),r=node[c];tri(u,w,c);
        if(r&&!r.x){const k={v:c,o:u,n:g.n,p:r.p};r.p.n=k;g.n.p=k;g.n=r;r.p=g;g.o=w;stack.push(g,k)}
        else{const k={v:c,o:u,n:g.n,p:g};node[c]=k;g.n.p=k;g.n=k;g.o=w;stack.push(g,k)}}
      else{g.x=1;continue}
      for(const q of [g,g.n,g.p])if(q.n.n===q)q.x=q.n.x=1;
    }}
  return {position:Float32Array.from(Q,(v,i)=>(v+lo[i%3])*step),tone,index:T};
}
const mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// Patina follows form: dark sheltered recesses, grey-green rain runs on upper
// planes, thinly rubbed ridges. look = {deep,mid,pale,rub,rain}, linear rgb.
export function patina(p,n,tone,look,out=new Float32Array(p.length)){
  const {deep,mid,pale,rub,rain}=look;
  for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2],up=n[i+1],t=tone[i/3]/31;
    const run=.5+.5*Math.sin(23*x+5*Math.sin(3.1*y+9*z))*Math.sin(19*z+4*Math.sin(2.3*y-7*x)),blot=.5+.5*Math.sin(8.3*x+3*Math.sin(5*y))*Math.sin(6.1*y+4*Math.sin(9*z))*Math.sin(7*z+2);
    const open=step(.20,.84,t),wash=Math.min(1,rain*(step(-.15,.75,up)*.75+.45*run*open+.35*blot-.15)*open),worn=rub*step(.80,1,t);
    const s=.22+.78*open;for(let c=0;c<3;c++)out[i+c]=mix(mix(mix(deep[c],mid[c],open),pale[c],Math.max(0,wash)),pale[c]*1.18,worn)*s;}
  return out;
}
export const LOOKS={
  heart:{deep:[.012,.017,.014],mid:[.068,.087,.075],pale:[.165,.202,.178],rub:.50,rain:.50},
  sorin:{deep:[.011,.017,.015],mid:[.064,.087,.078],pale:[.185,.243,.217],rub:.45,rain:.80}
};
// One indexed geometry: the sculpted cast plus small crisp fittings from the
// kit, whose red vertex channel carries their tone.
export function cast(text,look,fittings){
  const raw=atob(text),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const D=decode(bytes),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(D.position,3));g.setIndex(new T.BufferAttribute(D.index,1));g.computeVertexNormals();
  const n=D.position.length/3,f=fittings.attributes,m=f.position.count,join=(a,b)=>{const o=new Float32Array(3*(n+m));o.set(a);o.set(b,3*n);return o};
  const tone=new Uint8Array(n+m);tone.set(D.tone);for(let i=0;i<m;i++)tone[n+i]=Math.min(31,f.color.getX(i)*31);
  const p=join(D.position,f.position.array),N=join(g.attributes.normal.array,f.normal.array),index=new Uint32Array(D.index.length+m);index.set(D.index);for(let i=0;i<m;i++)index[D.index.length+i]=n+i;
  for(const [k,v] of [['position',p],['normal',N],['color',patina(p,N,tone,look)]])g.setAttribute(k,new T.BufferAttribute(v,3));
  g.setIndex(new T.BufferAttribute(n+m>65535?index:Uint16Array.from(index),1));fittings.dispose();return g;
}
