// Only pixel density changes. Never vary PCF, MSAA or current-frame resolve.
const tiers=['light','balanced','standard','high'];
export function adaptive(mobile){
  const budgets=mobile?[350000,620000,980000,1460000]:[780000,1230000,1890000,2600000];
  const densities=mobile?[1,1.45,1.8,2.25]:[1,1.4,2,2.5];
  let mode='auto',tier=2,fps=null,previous=null,elapsed=0,frames=0,fast=0,settle=0;
  let short=0,long=0,regular=0,crawl=0,cadence=60,probe=false;
  // Two stretches of four seconds each, for a pace too close to 30 fps to tell sooner.
  let half=null,run={frames:0,elapsed:0};
  const recent=[],failed=tiers.map(()=>0),retry=tiers.map(()=>0);
  function clear(){
    elapsed=frames=fast=short=long=regular=crawl=recent.length=0;cadence=60;half=null;run={frames:0,elapsed:0};
  }
  function reset(now){
    previous=null;clear();settle=now+300;
  }
  function select(value,now){
    if(!['auto','light','high'].includes(value))return;
    mode=value;tier=mode==='light'?0:mode==='high'?3:2;fps=null;reset(now);
    probe=false;failed.fill(0);retry.fill(0);
  }
  function ratio(w,h,dpr,maxSize){
    return Math.min(dpr*[.68,.84,1,1][tier],densities[tier],Math.sqrt(budgets[tier]/(w*h)),maxSize/Math.max(w,h));
  }
  // At 32 fps on a 60 Hz screen about four gaps per second are a single
  // tick. Require that evidence in both halves of the walk. A clean 33 ms
  // train could be Low Power even if we saw 60 Hz just before it.
  function slow(a,b){
    const n=a.frames+b.frames,rate=1000*n/(a.elapsed+b.elapsed);
    return (rate>31.4||a.long+b.long>=n/4)&&rate<(cadence===60?56.5:cadence*.70);
  }
  function lower(now){
    if(probe)failed[tier]++;
    retry[tier]=now+[75000,240000,Infinity][failed[tier]];
    probe=false;tier--;reset(now);return true;
  }
  function sample(now,moving){
    const dt=previous===null?0:now-previous;
    previous=moving?now:null;
    if(!moving||now<settle||dt<=0||dt>250){
      if(dt>250||!moving)clear();
      return false;
    }
    elapsed+=dt;frames++;run.elapsed+=dt;run.frames++;
    if(dt<29){short++;regular=0}
    else if(dt>42){long++;regular=0}
    // A third of a second at 30 Hz breaks a streak of early callbacks.
    else if(++regular>=10)recent.length=0;
    // Sustained gaps beyond even a 30 Hz tick need a quicker escape.
    crawl=dt>42?crawl+dt:0;
    if(mode==='auto'&&tier>0&&crawl>=1350)return lower(now);
    // A real cap averages 30 even when some frames come early. A phone held just
    // above it does not, however evenly its frames are spaced.
    if(run.elapsed>=4000){
      const near=r=>r&&r.frames/r.elapsed>.0317&&r.frames/r.elapsed<.036,held=near(half)&&near(run);
      half=run;run={frames:0,elapsed:0};
      if(mode==='auto'&&tier>0&&held)return lower(now);
    }
    if(elapsed<600||frames<4)return false;
    fps=Math.round(10000*frames/elapsed)/10;
    const capped=short<2&&long<frames/4&&fps<=31.4;
    recent.push({frames,elapsed,long,capped,fps});
    if(recent.length>4)recent.shift();
    frames=elapsed=short=long=0;
    if(mode!=='auto')return false;
    const [a,b,c,d]=recent;
    cadence=capped?60:Math.max(cadence,fps>=105?120:fps>=77?90:60);
    // Require four slow windows. A one-second turn can straddle three.
    if(tier>0&&d&&recent.every(w=>!w.capped&&w.fps<cadence*.98)&&slow(a,b)&&slow(c,d))return lower(now);
    const target=capped?30:cadence;
    fast=fps>=target*(target===60?.98:.93)&&fps<target*1.09?fast+1:0;
    if(fast>=15)probe=false;
    if(fast<5||probe||tier===3||now<retry[tier+1])return false;
    probe=true;tier++;reset(now);return true;
  }
  return {reset,select,ratio,sample,stats:()=>({quality:mode,tier:tiers[tier],pixelBudget:budgets[tier],fps,mobile})};
}
