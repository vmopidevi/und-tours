export const wanted=search=>{
  const value=new URLSearchParams(search).get('perf');
  return value===''||value==='1';
};

export function meter({now=()=>performance.now(),stats}){
  // Ten seconds at up to 400 Hz. Only sort a copy when the display needs it.
  const gaps=new Float64Array(4096),sorted=new Float64Array(gaps.length);
  let head=0,frames=0,elapsed=0,previous=null,painted=false,load=null;
  function pause(){previous=null;painted=false}
  function reset(){pause();head=frames=elapsed=0}
  function ready(t=now()){load=t/1000;reset()}
  function drop(){
    elapsed-=gaps[head];head=(head+1)%gaps.length;frames--;
  }
  function frame(t,drew){
    // A visibility change breaks the pair. Skip pauses over a second and
    // pairs of idle callbacks so standing still also stops the ten-second clock.
    const dt=previous===null?0:t-previous,active=drew||painted;
    previous=t;painted=drew;
    if(!active||dt<=0||dt>1000)return;
    if(frames===gaps.length)drop();
    gaps[(head+frames)%gaps.length]=dt;frames++;elapsed+=dt;
    // Keep gaps ending inside the window. Allow for rounding at its edge.
    while(elapsed-gaps[head]>=10000-1e-7)drop();
  }
  function read(){
    const {quality,tier,pixelRatio:ratio,resolution:[width,height]}=stats();
    for(let i=0;i<frames;i++)sorted[i]=gaps[(head+i)%gaps.length];
    sorted.subarray(0,frames).sort();
    const count=Math.ceil(frames/20);
    let slow=0;
    for(let i=frames-count;i<frames;i++)slow+=sorted[i];
    return {load,fps:frames?1000*frames/elapsed:null,low:count?1000*count/slow:null,
      worst:frames?sorted[frames-1]:null,quality:quality==='auto'?'auto '+tier:quality,
      width,height,ratio,frames};
  }
  return {frame,ready,read,pause,reset};
}

const number=n=>n===null?'–':Math.round(n);
export function readout({document,search,stats,mount}){
  if(!wanted(search))return null;
  const sample=meter({stats}),button=document.createElement('button');
  button.id='perf';button.type='button';
  button.style.cssText='position:fixed;display:block;box-sizing:border-box;width:188px;min-height:44px;padding:6px 9px;border:1px solid #f2d89d;border-radius:12px;background:#112a28e6;color:#faf7ec;font:500 11.5px/1.4 system-ui;font-variant-numeric:tabular-nums;white-space:pre;text-align:left;touch-action:manipulation;pointer-events:auto';
  button.addEventListener('click',sample.reset);
  document.addEventListener('visibilitychange',sample.pause);
  mount.append(button);
  let next=Infinity,last='';
  function update(t){
    next=t+500;
    const {load,fps,low,worst,quality,width,height,ratio}=sample.read();
    const text=`Load ${load.toFixed(2)} s  ·  Tap to reset
Avg ${number(fps)} fps · Slowest 5% ${number(low)}
Worst ${number(worst)} ms · ${quality}
${width} × ${height} at ${+ratio.toFixed(2)}×`;
    if(text===last)return;
    last=button.textContent=text;
    button.setAttribute('aria-label','Reset frame measurements. '+text);
  }
  return {
    ready(t=performance.now()){sample.ready(t);update(t)},
    frame(t,drew){
      if(document.hidden||next===Infinity)return;
      sample.frame(t,drew);
      if(t>=next)update(t);
    }
  };
}
