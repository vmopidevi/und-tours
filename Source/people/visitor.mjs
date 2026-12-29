// The visitor's own character: loads a body, dresses it, and moves it.
import {decode,assemble} from './person-data.mjs';
import {skins,hairColors,tidy} from './looks.mjs';
import {wear,shirt,socks,shoe} from './outfits.mjs';
import man from '../assets/people/man.bin';
import woman from '../assets/people/woman.bin';
import skinManLight from '../assets/people/skin-man-light.webp';
import skinManDark from '../assets/people/skin-man-dark.webp';
import skinWomanLight from '../assets/people/skin-woman-light.webp';
import skinWomanDark from '../assets/people/skin-woman-dark.webp';
import hairShort from '../assets/people/hair-short.webp';
import hairSide from '../assets/people/hair-side.webp';
import hairCurls from '../assets/people/hair-curls.webp';
import hairPonytail from '../assets/people/hair-ponytail.webp';
import hairBob from '../assets/people/hair-bob.webp';
import hairBraid from '../assets/people/hair-braid.webp';
import eye from '../assets/people/face-eye.webp';
import brow from '../assets/people/face-brow.webp';
import lash from '../assets/people/face-lash.webp';
import clothManNormal from '../assets/people/cloth-man-normal.webp';
import clothManAo from '../assets/people/cloth-man-ao.webp';
import clothManColor from '../assets/people/cloth-man-color.webp';
import clothWomanNormal from '../assets/people/cloth-woman-normal.webp';
import clothWomanAo from '../assets/people/cloth-woman-ao.webp';
import clothWomanColor from '../assets/people/cloth-woman-color.webp';

const files={
  man:{pack:man,light:skinManLight,dark:skinManDark,normal:clothManNormal,ao:clothManAo,color:clothManColor},
  woman:{pack:woman,light:skinWomanLight,dark:skinWomanDark,normal:clothWomanNormal,ao:clothWomanAo,color:clothWomanColor}
};
const hairPart={short:['short02',hairShort],side:['short04',hairSide],curls:['afro01',hairCurls],ponytail:['ponytail01',hairPonytail],bob:['bob01',hairBob],braid:['braid01',hairBraid]};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};

// Speed in m/s against leg reach. For the jog: metres per cycle, leg reach, how
// high a foot swings, and how much of the walk's quiet upper body to keep.
// At 1x (3.2 m/s) no one can walk without a lunge, so it is a light, upright jog.
export const GAIT={change:[2,2.6],walk:[[0,1],[1,1],[2.4,1.42],[3.2,1.55]],jog:[[2,1.9,.6,.5,.7],[3.2,2.5,.75,.5,.6],[6.4,4.3,1.12,1.05,0],[11.2,5.6,1.15,1.1,0]]};

export async function visitor(T,{canvas,maxAnisotropy}){
  const root=new T.Group(),loader=new T.TextureLoader(),pictures=new Map(),people={};
  let look=tidy(read()),now=null,turn=0,glow=0;
  function read(){try{return JSON.parse(localStorage.getItem('visitor'))??{}}catch{return {}}}
  function picture(url,color=true){
    const key=url+color;
    if(!pictures.has(key))pictures.set(key,loader.loadAsync(url).then(t=>{if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,maxAnisotropy);return t}));
    return pictures.get(key);
  }
  async function person(id){
    if(people[id])return people[id];
    const f=files[id],reply=await fetch(f.pack);if(!reply.ok)throw Error('Character did not load');
    const data=await decode(await reply.arrayBuffer()),who={...assemble(T,data),data,id};
    const [normal,ao,color,eyes,browMap,lashMap]=await Promise.all([picture(f.normal,false),picture(f.ao,false),picture(f.color),picture(eye),picture(brow),picture(lash)]);
    const p=who.parts,m=(part,props)=>{if(p[part])Object.assign(p[part].material,{envMapIntensity:1.2,...props});return p[part]?.material};
    for(const mesh of Object.values(p)){mesh.receiveShadow=true;mesh.castShadow=false;mesh.material.side=T.FrontSide}
    m('body',{roughness:.58});m('eyes',{map:eyes,roughness:.18});
    const fine={transparent:true,depthWrite:false,roughness:.8,side:T.DoubleSide};
    m('eyebrows',{map:browMap,...fine});m('lashes',{map:lashMap,...fine});
    m('shoes',{roughness:.55});m('jeans',{map:color,normalMap:normal,roughness:.86});
    for(const part of ['top','jersey']){
      const g=p[part].geometry;g.setAttribute('uv1',g.getAttribute('print'));g.deleteAttribute('print');
      m(part,{normalMap:normal,aoMap:ao,roughness:part==='jersey'?.72:.9,side:T.DoubleSide});
    }
    m('knickers',{roughness:.66,side:T.DoubleSide});m('socks',{roughness:.92,side:T.DoubleSide});
    const g=p.socks.geometry,at=g.getAttribute('position'),v=new Float32Array(at.count*2);
    for(let i=0;i<at.count;i++){v[i*2]=.5;v[i*2+1]=at.getY(i)/.6}
    g.setAttribute('uv1',new T.BufferAttribute(v,2));
    who.knee=kneeHeight(data);who.rig=rig(who);level(who);return people[id]=who;
  }
  // Lowering the arms from the pose a shirt was cut in drags the chest up.
  // Measure the tee where it hangs, so that its stripe stays level.
  function level(who){
    const mesh=who.parts.top,g=mesh.geometry,uv=g.getAttribute('uv1'),at=g.getAttribute('position'),{metresPerUnit:unit,hemY}=who.data.print,p=new T.Vector3(),found=[];
    who.rig.walk(0,.1);who.root.updateMatrixWorld(true);mesh.skeleton.update();let shift=0;
    for(let i=0;i<at.count;i++){
      if(Math.abs(uv.getY(i)-(at.getY(i)-hemY)/unit)>.02)continue;
      mesh.getVertexPosition(i,p);found.push([i,p.y]);shift+=p.y-at.getY(i);
    }
    shift/=found.length||1;for(const [i,y] of found)uv.setY(i,(y-shift-hemY)/unit);
    uv.needsUpdate=true;
  }
  const kneeHeight=data=>{const up={};for(const b of data.bones)up[b.name]=(b.parent?up[b.parent]:0)+b.position[1];return up['calf.r']};
  // The free hair pictures come in different browns. Keep only their strands,
  // evened out, so the chosen colour is the colour that shows.
  const strands=new Map();
  function neutral(url){
    if(!strands.has(url))strands.set(url,picture(url).then(source=>{
      const {width:w,height:h}=source.image,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source.image,0,0);
      const d=g.getImageData(0,0,w,h),a=d.data,lum=i=>.3*a[i]+.59*a[i+1]+.11*a[i+2];const W=w+1,sum=new Float64Array(W*(h+1)),many=new Float64Array(W*(h+1));
      for(let y=0;y<h;y++)for(let x=0,s=0,m=0;x<w;x++){
        const i=(y*w+x)*4,j=(y+1)*W+x+1;if(a[i+3]>90){s+=lum(i);m++}
        sum[j]=sum[j-W]+s;many[j]=many[j-W]+m;
      }
      // Judge each strand against its surroundings: a fringe and a braid can
      // be drawn in quite different browns within one picture.
      const over=(t,x0,y0,x1,y1)=>t[y1*W+x1]-t[y0*W+x1]-t[y1*W+x0]+t[y0*W+x0];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,box=[Math.max(0,x-26),Math.max(0,y-26),Math.min(w,x+27),Math.min(h,y+27)],near=over(sum,...box)/(over(many,...box)||1)||1;
        a[i]=a[i+1]=a[i+2]=a[i+3]>40?Math.min(215,150*(.5+.5*lum(i)/near)):150;
      }
      g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=source.flipY;t.anisotropy=source.anisotropy;return t;
    }));
    return strands.get(url);
  }
  const paint=(c,old,channel=1)=>{old?.dispose();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.channel=channel;t.anisotropy=Math.min(8,maxAnisotropy);return t};
  // The newest choice wins if several arrive while files are still loading.
  async function dress(next){
    const mine=++turn;next=tidy(next);look=next;
    const [part,hairURL]=hairPart[next.hair],skin=skins.find(s=>s.id===next.skin),shade=hairColors.find(h=>h.id===next.hairColor).color;
    const [who,skinMap,hairMap]=await Promise.all([person(next.body),picture(files[next.body][skin.map]),neutral(hairURL)]);
    if(mine!==turn)return;
    const p=who.parts,o=wear[next.outfit];
    for(const name of who.data.hair)p[name].visible=name===part;
    p.top.visible=o.top==='top';p.jersey.visible=o.top==='jersey';p.jeans.visible=!!o.jeans;p.knickers.visible=p.socks.visible=!o.jeans;
    p.body.material.map=skinMap;Array.isArray(skin.tone)?p.body.material.color.setRGB(...skin.tone):p.body.material.color.set(skin.tone);
    Object.assign(p[part].material,{map:hairMap,alphaTest:.32,roughness:.62,side:T.DoubleSide});p[part].material.color.set(shade).multiplyScalar(2.4);
    p.eyebrows.material.color.set(shade).multiplyScalar(.7);p.lashes.material.color.set('#14100e');
    p.shoes.material.map=paint(shoe(canvas,o.shoes),p.shoes.material.map,0);
    const cloth=p[o.top].material;cloth.map=paint(shirt(canvas,who.data,next),cloth.map);
    if(!o.jeans){p.knickers.material.color.set(o.pants);p.socks.material.map=paint(socks(canvas,next,who.knee),p.socks.material.map)}
    // The closet adds a soft light of its own: each part glows by its own picture.
    for(const mesh of Object.values(p)){const m=mesh.material;m.emissiveMap=m.map;m.emissive.copy(m.color);m.emissiveIntensity=glow;m.needsUpdate=true}
    if(now!==who){if(now)root.remove(now.root);root.add(who.root);now=who}
  }

  // --- Moving ------------------------------------------------------------
  const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),mat=new T.Matrix4(),one=new T.Vector3(1,1,1);
  function rig(who){
    const {bones,data}=who,n=data.bones.length,blank=()=>({hips:new Float32Array(3),quaternions:new Float32Array(n*4)});
    const list=data.bones.map(b=>bones[b.name]),hip=bones.hips.position.clone(),clip=who.clips,a=blank(),b=blank(),c=blank(),mix=blank();
    const upper=data.bones.flatMap((b,i)=>/^(thigh|calf|foot|toe)/.test(b.name)?[]:[i]);
    let phase=0,clock=0,gait=0;
    // Mix poses by weight. Quaternions share a hemisphere with the first.
    function blend(parts){
      mix.hips.fill(0);mix.quaternions.fill(0);
      for(const [pose,w] of parts){
        if(w<=0)continue;
        for(let i=0;i<3;i++)mix.hips[i]+=pose.hips[i]*w;
        for(let i=0;i<n*4;i+=4){
          let d=0;for(let k=0;k<4;k++)d+=mix.quaternions[i+k]*pose.quaternions[i+k];
          const s=d<0?-w:w;for(let k=0;k<4;k++)mix.quaternions[i+k]+=pose.quaternions[i+k]*s;
        }
      }
      for(let i=0;i<n;i++)list[i].quaternion.fromArray(mix.quaternions,i*4).normalize();
      bones.hips.position.set(hip.x+mix.hips[0],hip.y+mix.hips[1],hip.z+mix.hips[2]);
    }
    // How a step looks at a given speed: metres per cycle, how far the legs
    // reach compared with the clip, and the share of a cycle a foot is down.
    const size=hip.y/.969,jogSweep=clip.jog.speed*clip.jog.duration*.245;
    const between=(v,points)=>{let i=1;while(i<points.length-1&&v>points[i][0])i++;const [a,b]=[points[i-1],points[i]],t=clamp((v-a[0])/(b[0]-a[0]));return a.slice(1).map((x,k)=>x+(b[k+1]-x)*t)};
    function gaitAt(v){
      const walkLong=clip.walk.speed*clip.walk.duration,[reachW]=between(v,GAIT.walk),[long,reachJ,lift,calm]=between(v,GAIT.jog);
      return {walk:{long:walkLong*reachW,reach:reachW},jog:{long:long*size,reach:reachJ,lift,calm,down:clamp(jogSweep*reachJ/(long*size),.1,.245)}};
    }
    // Squeeze or stretch the part of the jog clip in which a foot is down.
    const warp=(t,down)=>{const h=(t*2)%1,a=.49,b=down*2,u=h<b?h*a/b:a+(h-b)*(1-a)/(1-b);return (Math.floor(t*2)%2+u)/2};
    function walk(v,dt){
      clock+=dt;gait+=(v-gait)*Math.min(1,dt*9);
      const run=smooth(...GAIT.change,gait),move=smooth(.08,.7,gait),g=gaitAt(gait),long=g.walk.long*(1-run)+g.jog.long*run;
      phase=(phase+v*dt/long)%1;
      if(move<1)clip.idle.sample(clock,a);if(run<1||g.jog.calm)clip.walk.sample(phase*clip.walk.duration,b);if(run)clip.jog.sample(warp(phase,g.jog.down)*clip.jog.duration,c);
      blend([[a,1-move],[b,move*(1-run)],[c,move*run]]);stand(1-move);
      for(const i of upper)list[i].quaternion.slerp(q1.fromArray(b.quaternions,i*4),g.jog.calm*run*move);
      // The free clips cock the wrists back sharply. Let them follow the forearm.
      for(const s of ['l','r'])bones['hand.'+s].quaternion.slerp(q1.identity(),.7*move);
      if(move>.02)tread(dt,1+(g.walk.reach*(1-run)+g.jog.reach*run-1)*move,move,v/long,.6*(1-run)+g.jog.down*run,1+(g.jog.lift-1)*run*move);
      else for(const s of ['l','r'])soles[s].seen=false;
    }
    // Plant the feet. While a heel or ball is on the ground, whatever it would
    // slide is taken back out of the leg; the difference is made up in the air.
    const soles={},points=['heel','ball'];
    for(const s of ['l','r'])soles[s]={off:new T.Vector3(),seen:false,down:false,heel:new T.Vector3(),ball:new T.Vector3(),wasHeel:new T.Vector3(),wasBall:new T.Vector3(),p:new T.Vector3(),q:new T.Quaternion(),pole:new T.Vector3(),pt:null};
    const toeUp=(()=>{let y=0;for(let o=bones['toe.l'];o;o=o.parent)y+=o.position.y;return y})(),ankleUp=(()=>{let y=0;for(let o=bones['foot.l'];o;o=o.parent)y+=o.position.y;return y})(),w1=new T.Vector3();
    function tread(dt,scale,move,rate,share,lift){
      fresh();let drop=0;
      for(const s of ['l','r']){
        const f=soles[s],foot=bones['foot.'+s];
        at(foot,f.p);facing(foot,f.q);at(bones['thigh.'+s],A);at(bones['calf.'+s],B);
        f.pole.copy(B).sub(C.copy(A).add(f.p).multiplyScalar(.5));if(f.pole.length()<.02)f.pole.set(0,0,-1);f.pole.z-=.05;
        const wide=f.p.z*(scale-1);f.p.z+=wide;
        f.heel.set(0,-ankleUp,.05).applyQuaternion(f.q).add(f.p);at(bones['toe.'+s],f.ball);f.ball.z+=wide;f.ball.y-=toeUp;
        const low=f.heel.y<f.ball.y?'heel':'ball',down=move<.6?f[low].y<.022:(phase+(s==='l'?0:.5))%1<share;
        for(const k of points)f[k].applyMatrix4(who.root.matrixWorld);
        const was=low==='heel'?f.wasHeel:f.wasBall,slip=w1.copy(f[low]).sub(was);slip.y=0;
        if(!f.seen||slip.length()>1)f.off.set(0,0,0);
        else if(down)f.off.sub(slip).clampLength(0,.3);
        if(!down||move<.6)f.off.multiplyScalar(Math.exp(-dt*(down?7:Math.max(9,rate*11))));
        f.seen=true;f.down=down;f.wasHeel.copy(f.heel);f.wasBall.copy(f.ball);
        f.contact=low;
        f.p.add(w1.copy(f.off).applyQuaternion(q3.copy(who.root.getWorldQuaternion(q3)).invert()));
        // Bring the foot through lower and flatter on an easy jog.
        const swing=((phase+(s==='l'?0:.5))%1-share)/(1-share),air=swing>0?Math.sin(swing*Math.PI):0;
        f.p.y+=(f.p.y-ankleUp)*(lift-1)*air;if(lift<1)f.q.slerp(q3.identity(),(1-lift)*.8*air);
        // Lower the hips when a leg would have to be longer than it is.
        const long=(bones['calf.'+s].position.length()+foot.position.length())*.992,flat=(A.x-f.p.x)**2+(A.z-f.p.z)**2;
        drop=Math.max(drop,A.y-f.p.y-Math.sqrt(Math.max(.05,long*long-flat)));
      }
      if(drop){bones.hips.position.y-=drop;fresh()}
      for(const s of ['l','r']){const f=soles[s];reach(bones['thigh.'+s],bones['calf.'+s],bones['foot.'+s],f.p,f.pole,true);face(bones['foot.'+s],f.q)}
    }
    // The free idle clip stands in a wide crouch. Bring the feet in and rise.
    const feet={l:{p:new T.Vector3(),q:new T.Quaternion()},r:{p:new T.Vector3(),q:new T.Quaternion()}},ahead=new T.Vector3();
    function stand(w){
      if(w<.01)return;
      fresh();let lift=1;
      for(const s of ['l','r']){
        const f=feet[s];at(bones['foot.'+s],f.p);facing(bones['foot.'+s],f.q);
        const top=at(bones['thigh.'+s],A).clone(),mid=at(bones['calf.'+s],B),long=(top.distanceTo(mid)+mid.distanceTo(f.p))*.988;
        f.p.x*=1-.5*w;f.p.z*=1-.35*w;
        lift=Math.min(lift,Math.sqrt(Math.max(0,long*long-(top.x-f.p.x)**2-(top.z-f.p.z)**2))-(top.y-f.p.y));
      }
      bones.hips.position.y+=Math.max(0,lift)*w;
      for(const s of ['l','r']){reach(bones['thigh.'+s],bones['calf.'+s],bones['foot.'+s],feet[s].p,ahead.set(s==='l'?-.12:.12,0,-1));face(bones['foot.'+s],feet[s].q)}
    }
    function hold(name,dt){clock+=dt;clip[name].sample(clock,a);blend([[a,1]])}

    // --- Reaching. Everything below is in the space of who.root.
    const at=(bone,out)=>out.setFromMatrixPosition(mat.multiplyMatrices(toRoot,bone.matrixWorld)),toRoot=new T.Matrix4();
    const facing=(bone,out)=>{out.identity();for(let o=bone;o&&o!==who.root;o=o.parent)out.premultiply(o.quaternion);return out};
    const fresh=()=>{who.root.updateMatrixWorld(true);toRoot.copy(who.root.matrixWorld).invert()};
    // Turn a bone so that direction `from` becomes `to`.
    function swing(bone,from,to){
      q1.setFromUnitVectors(from.normalize(),to.normalize());facing(bone,q2);q3.copy(facing(bone.parent,q3)).invert();
      bone.quaternion.copy(q3.multiply(q1).multiply(q2));
    }
    const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),M=new T.Vector3();
    // `current` says nothing above the limb has moved since the last update.
    function reach(upper,mid,end,target,pole,current){
      if(!current)fresh();at(upper,A);at(mid,B);at(end,C);
      const l1=A.distanceTo(B),l2=B.distanceTo(C),d=clamp(A.distanceTo(target),Math.abs(l1-l2)+.01,(l1+l2)*.995);
      v1.copy(target).sub(A).normalize();v2.copy(pole).addScaledVector(v1,-pole.dot(v1)).normalize();
      const along=(l1*l1-l2*l2+d*d)/(2*d),off=Math.sqrt(Math.max(0,l1*l1-along*along));
      M.copy(A).addScaledVector(v1,along).addScaledVector(v2,off);
      const goal=v3.copy(A).addScaledVector(v1,d).clone();
      swing(upper,B.clone().sub(A),M.clone().sub(A));upper.updateMatrixWorld(true);at(mid,B);at(end,C);
      swing(mid,C.sub(B),goal.sub(B));
    }
    function face(bone,world){q3.copy(facing(bone.parent,q3)).invert();bone.quaternion.copy(q3.multiply(world))}
    const basis=(d,s,out)=>{const x=d.clone().normalize(),y=s.clone().addScaledVector(x,-s.dot(x)).normalize();return out.setFromRotationMatrix(mat.makeBasis(x,y,x.clone().cross(y)))};
    const hands={};
    for(const side of ['l','r']){
      const f=bones['fingersA.'+side].position.clone(),t=bones['thumbA.'+side].position.clone(),d=f.clone().normalize();
      const s=t.addScaledVector(d,-t.dot(d)).normalize(),palm=d.clone().cross(s).multiplyScalar(side==='r'?-1:1);
      hands[side]={rest:basis(d,s,new T.Quaternion()).invert(),length:f.length(),curl:d.clone().cross(palm).normalize(),side};
    }
    // Close a hand on a bar: fingers point along `d` over it, thumb along `s`.
    function grip(side,point,d,s,elbow,close=1){
      const h=hands[side],q=basis(d,s,new T.Quaternion()),palm=d.clone().normalize().cross(s.clone().normalize()).multiplyScalar(side==='r'?-1:1);
      const wrist=point.clone().addScaledVector(d.clone().normalize(),-h.length*.86).addScaledVector(palm,-.034);
      bones['twist.'+side].quaternion.identity();
      reach(bones['upperarm.'+side],bones['forearm.'+side],bones['hand.'+side],wrist,elbow);
      face(bones['hand.'+side],q.multiply(h.rest));
      for(const [part,angle] of [['fingersA',1.12],['fingersB',1.35]])bones[part+'.'+side].quaternion.setFromAxisAngle(h.curl,angle*close);
      bones['thumbA.'+side].quaternion.setFromAxisAngle(h.curl,.45*close);bones['thumbB.'+side].quaternion.setFromAxisAngle(h.curl,.5*close);
    }
    // Put a shoe flat on a surface with its middle on `point`.
    const sole=bones['foot.l'],height=(()=>{let y=0;for(let o=sole;o;o=o.parent)y+=o.position.y;return y})();
    function plant(side,point,turnOut,pitch,knee){
      const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,turnOut,0,'YXZ')),up=v2.set(0,height,.052).applyQuaternion(q).clone();
      reach(bones['thigh.'+side],bones['calf.'+side],bones['foot.'+side],point.clone().add(up),knee);
      face(bones['foot.'+side],q);bones['toe.'+side].quaternion.identity();
    }
    const nod=(bone,x,y=0,z=0)=>bone.quaternion.premultiply(q1.setFromEuler(new T.Euler(x,y,z,'YXZ')));
    return {walk,hold,grip,plant,nod,bones,hip,soles};
  }
  const local=(m,name)=>{const o=m.anchors[name];o.getWorldPosition(v1);return root.worldToLocal(v1).clone()};
  const axis=(m,name)=>{const d=new T.Vector3(0,1,0).applyQuaternion(m.anchors[name].getWorldQuaternion(q1));return d.applyQuaternion(root.getWorldQuaternion(q1).invert())};
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  let sway={steer:0,push:0,knee:0};
  const riders={
    // Standing on the deck, one shoe ahead of the other, both hands on the bar.
    scooter(g,r,m,dt){
      const {bones,hip,nod}=g,k=Math.min(1,dt*7);
      sway.steer+=(clamp(r.lean/.42,-1,1)-sway.steer)*k;sway.push+=(clamp(r.pitch*2.4,-.16,.16)-sway.push)*k;sway.knee+=(Math.max(r.bump*.35,r.hit)-sway.knee)*k;
      g.hold('idle',dt);
      const front=local(m,'footFront'),rear=local(m,'footRear'),fast=smooth(1,7,Math.abs(r.v));
      bones.hips.position.set((front.x+rear.x)/2-sway.steer*.035,front.y+hip.y*(.948-.03*fast-.05*sway.knee),(front.z+rear.z)/2+.055+sway.push*.35);
      nod(bones.hips,-.05-.05*fast,-.2);nod(bones.spine1,-.03-.05*fast-sway.push*.4,.07);nod(bones.spine2,-.03,.08);nod(bones.head,.1+.05*fast,.06,sway.steer*.16);
      g.plant('l',front,-.12,0,V(-.18,0,-1));g.plant('r',rear,-.62,0,V(.34,0,-1));
      for(const s of ['l','r']){const x=s==='l'?-1:1;g.grip(s,local(m,s==='l'?'gripL':'gripR'),V(-x*.12,-.42,-1),V(-x,.02,-.12),V(x*.42,-1,.4))}
    },
    // Seated on the left of the bench. Hands follow the wheel, right foot works the pedal.
    cart(g,r,m,dt){
      const {bones,nod}=g,k=Math.min(1,dt*6);
      sway.steer+=(clamp(-r.roll/.085,-1,1)-sway.steer)*k;sway.push+=(clamp(r.v/6,0,1)-sway.push)*k;
      g.hold('drive',dt);
      const seat=local(m,'seat');// A shorter driver sits further forward, as anyone would.
      const near=now.id==='woman'?1:0;bones.hips.position.set(seat.x,seat.y+.085,seat.z-.035-near*.06);
      nod(bones.spine1,-.13-near*.05,0,-sway.steer*.05);nod(bones.spine2,-.08-near*.04);nod(bones.neck,.12+near*.05);nod(bones.head,0,-r.steer*.5,sway.steer*.06);
      const floor=local(m,'floor'),pedal=local(m,'pedal');
      g.plant('l',floor,.16,.12,V(-.22,1,-.6));g.plant('r',pedal,-.05,.58-.1*sway.push,V(.12,1,-.6));
      for(const s of ['l','r']){const x=s==='l'?-1:1,name=s==='l'?'wheelL':'wheelR',t=axis(m,name);if(t.y<0)t.negate();g.grip(s,local(m,name),V(-x*.3,-.25,-1),t,V(x*.6,-1,.25),.95)}
    }
  };
  await dress(look);
  return {root,dress,GAIT,get soles(){return now.rig.soles},get bones(){return now.rig.bones},
    get look(){return look},
    // Eyes, brows and lashes are three more things to draw. Skip them from behind.
    face(on){for(const part of ['eyes','eyebrows','lashes'])if(now.parts[part])now.parts[part].visible=on},
    lit(on){glow=on?.3:0;for(const who of Object.values(people))for(const mesh of Object.values(who.parts))mesh.material.emissiveIntensity=glow},
    pose(){sway={steer:0,push:0,knee:0}},
    stroll({x,y,z,yaw,v,turn:t},dt){
      root.position.set(x,y,z);root.rotation.set(0,-yaw,0,'YXZ');now.rig.walk(v,dt);
      if(v>1)now.rig.nod(now.rig.bones.spine1,0,0,clamp(-t,-.4,.4)*.18);
    },
    ride(r,m,dt){
      m.body.getWorldPosition(root.position);m.body.getWorldQuaternion(root.quaternion);root.updateMatrixWorld(true);
      riders[r.id](now.rig,r,m,dt);
    }};
}
